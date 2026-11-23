import { createServerFn } from "@tanstack/react-start";

import { authPassword, employeeEmail } from "./employees";

/**
 * Creates the Cloud auth accounts for demo employees that are not linked yet
 * (initial password "123"). Idempotent: linked employees are skipped.
 */
export const ensureDemoAccounts = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pending, error } = await supabaseAdmin.from("employees").select("id").is("user_id", null);
  if (error) throw new Error(error.message);
  let created = 0;
  for (const emp of pending ?? []) {
    const email = employeeEmail(emp.id);
    let userId: string | undefined;
    const res = await supabaseAdmin.auth.admin.createUser({
      email,
      password: authPassword("123"),
      email_confirm: true,
    });
    if (res.data.user) userId = res.data.user.id;
    else {
      const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
      userId = list?.users.find((u) => u.email === email)?.id;
    }
    if (!userId) continue;
    const role = emp.id.startsWith("HRD") ? "hrd" : "mentor";
    await supabaseAdmin.from("employees").update({ user_id: userId }).eq("id", emp.id);
    await supabaseAdmin.from("user_roles").upsert({ user_id: userId, role }, { onConflict: "user_id,role" });
    created++;
  }
  return { created };
});
