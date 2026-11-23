ALTER TABLE public.applicants ADD COLUMN research_topic text, ADD COLUMN safety_score integer NOT NULL DEFAULT 0, ADD COLUMN lifecycle text NOT NULL DEFAULT 'Aktif';
UPDATE public.applicants SET safety_score=CASE WHEN safety_induction='Lulus' THEN 100 ELSE 0 END;
CREATE TABLE public.leave_requests (id text PRIMARY KEY, applicant_id text NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE, kind text NOT NULL, start_date date NOT NULL, end_date date NOT NULL, reason text NOT NULL, attachment jsonb, mentor_status text NOT NULL DEFAULT 'Menunggu', hrd_status text NOT NULL DEFAULT 'Menunggu', mentor_note text, hrd_note text, submitted_at timestamptz NOT NULL DEFAULT now(), mentor_reviewed_at timestamptz, hrd_reviewed_at timestamptz);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.leave_requests TO authenticated;
GRANT ALL ON public.leave_requests TO service_role;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HRD manages leave" ON public.leave_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(),'hrd')) WITH CHECK (public.has_role(auth.uid(),'hrd'));
CREATE POLICY "Mentor reads own leave" ON public.leave_requests FOR SELECT TO authenticated USING (public.is_my_participant(applicant_id));
CREATE POLICY "Mentor creates own leave" ON public.leave_requests FOR INSERT TO authenticated WITH CHECK (public.is_my_participant(applicant_id));
CREATE POLICY "Mentor reviews own leave" ON public.leave_requests FOR UPDATE TO authenticated USING (public.is_my_participant(applicant_id)) WITH CHECK (public.is_my_participant(applicant_id));
CREATE POLICY "Staff read evidence" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='leave-evidence' AND (public.has_role(auth.uid(),'hrd') OR public.is_my_participant((storage.foldername(name))[1])));
CREATE POLICY "Staff upload evidence" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='leave-evidence' AND (public.has_role(auth.uid(),'hrd') OR public.is_my_participant((storage.foldername(name))[1])));
CREATE OR REPLACE FUNCTION public.validate_leave() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.kind NOT IN ('Izin','Sakit','Dispensasi Akademik') OR NEW.end_date<NEW.start_date OR length(trim(NEW.reason))=0 THEN RAISE EXCEPTION 'Pengajuan izin tidak valid'; END IF;
IF NEW.kind IN ('Sakit','Dispensasi Akademik') AND (NEW.attachment IS NULL OR NOT (NEW.attachment ? 'path' OR NEW.attachment ? 'demo')) THEN RAISE EXCEPTION 'Bukti surat wajib dilampirkan'; END IF;
IF NEW.mentor_status NOT IN ('Menunggu','Disetujui','Ditolak') OR NEW.hrd_status NOT IN ('Menunggu','Disetujui','Ditolak') THEN RAISE EXCEPTION 'Status izin tidak valid'; END IF;
IF auth.uid() IS NOT NULL THEN
IF TG_OP='INSERT' AND (NEW.mentor_status<>'Menunggu' OR NEW.hrd_status<>'Menunggu') THEN RAISE EXCEPTION 'Pengajuan baru harus menunggu verifikasi'; END IF;
IF TG_OP='UPDATE' THEN
IF (NEW.applicant_id,NEW.kind,NEW.start_date,NEW.end_date,NEW.reason,NEW.attachment) IS DISTINCT FROM (OLD.applicant_id,OLD.kind,OLD.start_date,OLD.end_date,OLD.reason,OLD.attachment) THEN RAISE EXCEPTION 'Isi pengajuan tidak dapat diubah saat review'; END IF;
IF NEW.mentor_status IS DISTINCT FROM OLD.mentor_status THEN
IF NOT public.has_role(auth.uid(),'mentor') OR NOT public.is_my_participant(NEW.applicant_id) OR OLD.mentor_status<>'Menunggu' OR NEW.mentor_status='Menunggu' THEN RAISE EXCEPTION 'Hanya mentor penanggung jawab melakukan tahap pertama'; END IF;
NEW.mentor_reviewed_at=now(); END IF;
IF NEW.hrd_status IS DISTINCT FROM OLD.hrd_status THEN
IF NOT public.has_role(auth.uid(),'hrd') OR OLD.mentor_status<>'Disetujui' OR OLD.hrd_status<>'Menunggu' OR NEW.hrd_status='Menunggu' THEN RAISE EXCEPTION 'Menunggu persetujuan mentor'; END IF;
NEW.hrd_reviewed_at=now(); END IF;
IF NOT public.has_role(auth.uid(),'hrd') AND (NEW.hrd_note,NEW.hrd_reviewed_at) IS DISTINCT FROM (OLD.hrd_note,OLD.hrd_reviewed_at) THEN RAISE EXCEPTION 'HRD saja'; END IF;
IF public.has_role(auth.uid(),'hrd') AND (NEW.mentor_note,NEW.mentor_reviewed_at) IS DISTINCT FROM (OLD.mentor_note,OLD.mentor_reviewed_at) THEN RAISE EXCEPTION 'Mentor saja'; END IF;
END IF; END IF;
IF NEW.hrd_status='Disetujui' AND NEW.mentor_status<>'Disetujui' THEN RAISE EXCEPTION 'Menunggu persetujuan mentor'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER validate_leave BEFORE INSERT OR UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.validate_leave();