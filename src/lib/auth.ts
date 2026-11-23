import { supabase } from "@/integrations/supabase/client";

import { ensureDemoAccounts } from "./auth.functions";
import { authPassword, employeeEmail } from "./employees";
import { stopSync } from "./store";
import type { Employee, Role } from "./types";

let cached: { userId: string; employee: Employee } | null = null;

/** Current signed-in employee (from the Cloud session), or null. */
export async function getSessionEmployee(): Promise<Employee | null> {
  if (typeof window === "undefined") return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  if (cached?.userId === uid) return cached.employee;
  const [{ data: emp }, { data: roles }] = await Promise.all([
    supabase.from("employees").select("id,name,role_label,unit").eq("user_id", uid).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", uid),
  ]);
  const role = roles?.[0]?.role as Role | undefined;
  if (!emp || !role) return null;
  const employee: Employee = { id: emp.id, name: emp.name, role, roleLabel: emp.role_label, unit: emp.unit };
  cached = { userId: uid, employee };
  return employee;
}

export async function signIn(id: string, password: string): Promise<Employee | null> {
  const creds = { email: employeeEmail(id), password: authPassword(password) };
  let res = await supabase.auth.signInWithPassword(creds);
  if (res.error) {
    // First use of a demo account: create linked accounts, then retry once.
    try {
      const { created } = await ensureDemoAccounts();
      if (created > 0) res = await supabase.auth.signInWithPassword(creds);
    } catch {
      /* fall through to invalid credentials */
    }
  }
  if (res.error) return null;
  return getSessionEmployee();
}

export async function signOut() {
  cached = null;
  stopSync();
  await supabase.auth.signOut();
}

export const homeFor = (e: Employee) => (e.role === "hrd" ? "/dashboard" : "/mentor");
