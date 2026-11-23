import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

import {
  applicantFromRow,
  applicantToRow,
  attendanceFromRow,
  attendanceToRow,
  certificateFromRow,
  certificateToRow,
  dbToRows,
  evaluationFromRow,
  evaluationToRow,
  logbookFromRow,
  logbookToRow,
} from "./db-rows";
import { createSeed } from "./seed";
import type { DB } from "./types";

/**
 * Shared application database backed by Lovable Cloud.
 * The whole visible dataset (already scoped by access rules per role) is kept in memory;
 * updates are applied optimistically, then written to Cloud, and every device
 * reloads when Cloud reports a change.
 */
const EMPTY: DB = { version: 1, applicants: [], logbooks: [], attendance: [], evaluations: [], certificates: [] };
const listeners = new Set<() => void>();
let state: DB = EMPTY;
let loaded = false;
let pendingWrites = 0;
let channel: ReturnType<typeof supabase.channel> | null = null;
let reloadTimer: ReturnType<typeof setTimeout> | undefined;

function emit() {
  listeners.forEach((l) => l());
}

export function getDB(): DB {
  return state;
}

export async function loadDB() {
  const [a, l, at, e, c] = await Promise.all([
    supabase.from("applicants").select("*").order("applied_at", { ascending: false }),
    supabase.from("logbooks").select("*").order("date", { ascending: false }),
    supabase.from("attendance").select("*").order("date", { ascending: false }),
    supabase.from("evaluations").select("*"),
    supabase.from("certificates").select("*").order("issued_at"),
  ]);
  const err = a.error ?? l.error ?? at.error ?? e.error ?? c.error;
  if (err) throw new Error(err.message);
  state = {
    version: 1,
    applicants: (a.data ?? []).map(applicantFromRow),
    logbooks: (l.data ?? []).map(logbookFromRow),
    attendance: (at.data ?? []).map(attendanceFromRow),
    evaluations: (e.data ?? []).map(evaluationFromRow),
    certificates: (c.data ?? []).map(certificateFromRow),
  };
  loaded = true;
  emit();
}

export async function ensureLoaded() {
  if (!loaded) await loadDB();
  startSync();
}

function scheduleReload() {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    if (pendingWrites > 0) return scheduleReload();
    loadDB().catch(() => undefined);
  }, 350);
}

export function startSync() {
  if (channel || typeof window === "undefined") return;
  let ch = supabase.channel(`eprakerin-${Math.random().toString(36).slice(2)}`);
  for (const table of ["applicants", "logbooks", "attendance", "evaluations", "certificates"]) {
    ch = ch.on("postgres_changes", { event: "*", schema: "public", table }, scheduleReload);
  }
  channel = ch.subscribe();
}

export function stopSync() {
  if (channel) void supabase.removeChannel(channel);
  channel = null;
  loaded = false;
  state = EMPTY;
  emit();
}

type TableName = "applicants" | "logbooks" | "attendance" | "evaluations" | "certificates";
interface TableSpec {
  table: TableName;
  key: string;
  rows: (db: DB) => object[];
  keyOf: (item: never) => string;
  toRow: (item: never) => Record<string, unknown>;
}
const SPECS: TableSpec[] = [
  { table: "applicants", key: "id", rows: (d) => d.applicants, keyOf: (x: { id: string }) => x.id, toRow: applicantToRow as never },
  { table: "logbooks", key: "id", rows: (d) => d.logbooks, keyOf: (x: { id: string }) => x.id, toRow: logbookToRow as never },
  { table: "attendance", key: "id", rows: (d) => d.attendance, keyOf: (x: { id: string }) => x.id, toRow: attendanceToRow as never },
  { table: "evaluations", key: "applicant_id", rows: (d) => d.evaluations, keyOf: (x: { applicantId: string }) => x.applicantId, toRow: evaluationToRow as never },
  { table: "certificates", key: "applicant_id", rows: (d) => d.certificates, keyOf: (x: { applicantId: string }) => x.applicantId, toRow: certificateToRow as never },
];

/** Writes only rows whose object identity changed (reducers return new objects for edits). */
async function persistDiff(prev: DB, next: DB) {
  for (const s of SPECS) {
    const before = new Map(s.rows(prev).map((x) => [s.keyOf(x as never), x]));
    const after = new Map(s.rows(next).map((x) => [s.keyOf(x as never), x]));
    // Untyped access: table and row shape are paired by SPECS.
    const t = () => supabase.from(s.table) as unknown as {
      insert: (r: object) => PromiseLike<{ error: { message: string } | null }>;
      update: (r: object) => { eq: (c: string, v: string) => PromiseLike<{ error: { message: string } | null }> };
      delete: () => { eq: (c: string, v: string) => PromiseLike<{ error: { message: string } | null }> };
    };
    for (const [k, item] of after) {
      const old = before.get(k);
      if (old === item) continue;
      const row = s.toRow(item as never);
      const { error } = old ? await t().update(row).eq(s.key, k) : await t().insert(row);
      if (error) throw new Error(error.message);
    }
    for (const k of before.keys()) {
      if (after.has(k)) continue;
      const { error } = await t().delete().eq(s.key, k);
      if (error) throw new Error(error.message);
    }
  }
}

/** Apply a pure reducer; validation errors thrown by it propagate synchronously. */
export function updateDB(fn: (db: DB) => DB) {
  const prev = state;
  const next = fn(prev);
  state = next;
  emit();
  pendingWrites++;
  persistDiff(prev, next)
    .catch((err: Error) => {
      toast.error("Perubahan gagal disimpan", { description: err.message });
      return loadDB();
    })
    .finally(() => {
      pendingWrites--;
    });
}

export async function resetDB() {
  const { error } = await supabase.rpc("reset_demo_data", { payload: dbToRows(createSeed()) as unknown as Json });
  if (error) throw new Error(error.message);
  await loadDB();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, getDB, getDB);
}
