CREATE OR REPLACE FUNCTION public.attendance_metrics(_id text, _today date DEFAULT (now() AT TIME ZONE 'Asia/Jakarta')::date) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH p AS (SELECT * FROM applicants WHERE id=_id), days AS (SELECT d::date AS work_date FROM p, LATERAL generate_series((p.start_date AT TIME ZONE 'Asia/Jakarta')::date, LEAST((p.end_date AT TIME ZONE 'Asia/Jakarta')::date,_today),interval '1 day') d WHERE extract(isodow FROM d)<6), summary AS (SELECT count(*)::int total, count(*) FILTER (WHERE EXISTS(SELECT 1 FROM attendance a WHERE a.applicant_id=_id AND a.date=work_date AND a.distance_m<=200))::int present, count(*) FILTER (WHERE NOT EXISTS(SELECT 1 FROM attendance a WHERE a.applicant_id=_id AND a.date=work_date AND a.distance_m<=200) AND EXISTS(SELECT 1 FROM leave_requests l WHERE l.applicant_id=_id AND work_date BETWEEN l.start_date AND l.end_date AND l.mentor_status='Disetujui' AND l.hrd_status='Disetujui'))::int excused, count(*) FILTER (WHERE EXISTS(SELECT 1 FROM attendance a WHERE a.applicant_id=_id AND a.date=work_date AND a.distance_m<=200 AND a.check_in::time>'07:15'::time))::int late FROM days)
SELECT jsonb_build_object('total',total,'present',present,'excused',excused,'alpha',total-present-excused,'late',late,'percentage',CASE WHEN total=0 THEN 0 ELSE round(100.0*(present+excused)/total,2) END,'punctuality',CASE WHEN present=0 THEN 0 ELSE round(100.0*(present-late)/present,2) END,'safety',coalesce((SELECT safety_score FROM p),0)) FROM summary $$;
REVOKE ALL ON FUNCTION public.attendance_metrics(text,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.attendance_metrics(text,date) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.validate_attendance() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE dist double precision; BEGIN
IF NEW.lat NOT BETWEEN -90 AND 90 OR NEW.lng NOT BETWEEN -180 AND 180 THEN RAISE EXCEPTION 'Koordinat tidak valid'; END IF;
dist=6371000*2*asin(sqrt(power(sin(radians(NEW.lat+7.1535)/2),2)+cos(radians(-7.1535))*cos(radians(NEW.lat))*power(sin(radians(NEW.lng-112.6451)/2),2)));
IF dist>200 THEN RAISE EXCEPTION 'Di Luar Radius Area Pabrik'; END IF;
NEW.distance_m=round(dist);
IF NEW.check_in !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR NEW.check_in::time<'07:00'::time OR NEW.check_in::time>'16:00'::time THEN RAISE EXCEPTION 'Check-in hanya 07.00 - 16.00 WIB'; END IF;
IF NEW.check_out IS NOT NULL AND (NEW.check_out !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR NEW.check_out::time<NEW.check_in::time) THEN RAISE EXCEPTION 'Jam pulang tidak valid'; END IF;
IF EXISTS(SELECT 1 FROM attendance WHERE applicant_id=NEW.applicant_id AND date=NEW.date AND id<>NEW.id) THEN RAISE EXCEPTION 'Sudah check-in hari ini'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER validate_attendance BEFORE INSERT OR UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.validate_attendance();
CREATE OR REPLACE FUNCTION public.validate_placement() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.safety_score NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'Skor K3 harus 0-100'; END IF;
IF NEW.status='Diterima' AND NEW.lifecycle='Aktif' AND (TG_OP='INSERT' OR NEW.mentor_id IS DISTINCT FROM OLD.mentor_id OR NEW.status IS DISTINCT FROM OLD.status OR NEW.lifecycle IS DISTINCT FROM OLD.lifecycle) THEN
PERFORM pg_advisory_xact_lock(hashtext('mentor-quota'));
IF NEW.mentor_id IS NULL OR NEW.unit IS NULL OR NEW.start_date IS NULL THEN RAISE EXCEPTION 'Unit, mentor dan tanggal mulai wajib diisi'; END IF;
IF (SELECT count(*) FROM applicants WHERE mentor_id=NEW.mentor_id AND status='Diterima' AND lifecycle='Aktif' AND id<>NEW.id)>=5 THEN RAISE EXCEPTION 'Kuota mentor penuh (5/5 Peserta)'; END IF;
END IF; RETURN NEW; END $$;
CREATE TRIGGER validate_placement BEFORE INSERT OR UPDATE ON public.applicants FOR EACH ROW EXECUTE FUNCTION public.validate_placement();
CREATE OR REPLACE FUNCTION public.calculate_evaluation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE m jsonb; h numeric; BEGIN
IF LEAST(NEW.teknis,NEW.disiplin,NEW.kerjasama,NEW.k3)<0 OR GREATEST(NEW.teknis,NEW.disiplin,NEW.kerjasama,NEW.k3)>100 THEN RAISE EXCEPTION 'Nilai harus 0-100'; END IF;
m=public.attendance_metrics(NEW.applicant_id); h=(m->>'percentage')::numeric*0.5+(m->>'punctuality')::numeric*0.3+(m->>'safety')::numeric*0.2;
NEW.average=round(((NEW.teknis+NEW.disiplin+NEW.kerjasama+NEW.k3)/4.0)*0.7+h*0.3,2);
NEW.predikat=CASE WHEN NEW.average>=85 THEN 'Sangat Baik' WHEN NEW.average>=70 THEN 'Baik' ELSE 'Cukup' END;
RETURN NEW; END $$;
CREATE TRIGGER calculate_evaluation BEFORE INSERT OR UPDATE ON public.evaluations FOR EACH ROW EXECUTE FUNCTION public.calculate_evaluation();
CREATE OR REPLACE FUNCTION public.certificate_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE m jsonb; BEGIN
IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'hrd') THEN RAISE EXCEPTION 'Hanya HRD menerbitkan sertifikat'; END IF;
IF NOT EXISTS(SELECT 1 FROM evaluations WHERE applicant_id=NEW.applicant_id) THEN RAISE EXCEPTION 'Peserta belum dinilai oleh mentor'; END IF;
m=public.attendance_metrics(NEW.applicant_id);
IF (m->>'percentage')::numeric<80 THEN RAISE EXCEPTION 'Kehadiran kurang dari 80%%'; END IF;
IF EXISTS(SELECT 1 FROM logbooks WHERE applicant_id=NEW.applicant_id AND status IN ('Menunggu','Revisi')) THEN RAISE EXCEPTION 'Masih ada logbook Menunggu/Revisi'; END IF;
UPDATE evaluations SET evaluated_at=evaluated_at WHERE applicant_id=NEW.applicant_id;
RETURN NEW; END $$;
CREATE TRIGGER certificate_guard BEFORE INSERT ON public.certificates FOR EACH ROW EXECUTE FUNCTION public.certificate_guard();
CREATE OR REPLACE FUNCTION public.certificate_alumni() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE applicants SET lifecycle='Selesai (Alumni)', updated_at=now() WHERE id=NEW.applicant_id; RETURN NEW; END $$;
CREATE TRIGGER certificate_alumni AFTER INSERT ON public.certificates FOR EACH ROW EXECUTE FUNCTION public.certificate_alumni();
CREATE OR REPLACE FUNCTION public.issue_internship_certificate(_id text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n int; months text[]:=ARRAY['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']; d date:=(now() AT TIME ZONE 'Asia/Jakarta')::date; BEGIN
IF NOT public.has_role(auth.uid(),'hrd') THEN RAISE EXCEPTION 'Hanya HRD menerbitkan sertifikat'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('certificate-sequence'));
IF EXISTS(SELECT 1 FROM certificates WHERE applicant_id=_id) THEN RETURN; END IF;
SELECT count(*)+1 INTO n FROM certificates;
INSERT INTO certificates(applicant_id,number,issued_by) VALUES(_id,lpad(n::text,3,'0')||'/PG-LnD/MAG/'||months[extract(month FROM d)::int]||'/'||extract(year FROM d)::text,public.current_employee_id()); END $$;
REVOKE ALL ON FUNCTION public.issue_internship_certificate(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.issue_internship_certificate(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.reset_demo_data(payload jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.has_role(auth.uid(),'hrd') THEN RAISE EXCEPTION 'Hanya HRD dapat mengembalikan data demo'; END IF;
DELETE FROM public.certificates WHERE applicant_id IS NOT NULL;
DELETE FROM public.evaluations WHERE applicant_id IS NOT NULL;
DELETE FROM public.attendance WHERE applicant_id IS NOT NULL;
DELETE FROM public.logbooks WHERE applicant_id IS NOT NULL;
DELETE FROM public.applicants WHERE id IS NOT NULL;
INSERT INTO public.applicants SELECT * FROM jsonb_populate_recordset(NULL::public.applicants,payload->'applicants');
INSERT INTO public.logbooks SELECT * FROM jsonb_populate_recordset(NULL::public.logbooks,payload->'logbooks');
INSERT INTO public.attendance SELECT * FROM jsonb_populate_recordset(NULL::public.attendance,payload->'attendance');
INSERT INTO public.leave_requests SELECT * FROM jsonb_populate_recordset(NULL::public.leave_requests,payload->'leave_requests');
INSERT INTO public.evaluations SELECT * FROM jsonb_populate_recordset(NULL::public.evaluations,payload->'evaluations');
INSERT INTO public.certificates SELECT * FROM jsonb_populate_recordset(NULL::public.certificates,payload->'certificates');
END $$;