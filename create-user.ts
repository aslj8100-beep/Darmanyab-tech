import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const J = (o: unknown, s = 200) =>
    new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const srv = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = req.headers.get("Authorization") || "";
    const uc = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await uc.auth.getUser();
    if (!user) return J({ error: "unauthorized" }, 401);
    const admin = createClient(url, srv);
    const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (!me || me.role !== "admin") return J({ error: "forbidden" }, 403);
    const b = await req.json();
    const code = String(b.code || "").trim();
    const name = String(b.name || "").trim();
    const POS = ["technician", "expert", "supervisor", "chief", "manager"];
    const UN = ["utilities", "mechanical", "electrical"];
    if (!/^[A-Za-z0-9._-]{3,20}$/.test(code) || !name || name.length > 80 ||
        !POS.includes(b.job_pos) || (b.unit && !UN.includes(b.unit))) return J({ error: "invalid input" }, 400);
    const { data: cr, error: ce } = await admin.auth.admin.createUser({
      email: `${code}@nt.local`, password: "123456", email_confirm: true,
    });
    if (ce) return J({ error: ce.message }, 400);
    const uid = cr.user.id;
    const row = {
      id: uid, username: code, personnel_code: code, full_name: name,
      job_pos: b.job_pos, unit: b.unit || null, role: b.job_pos === "manager" ? "admin" : "tech",
    };
    const { error: pe } = await admin.from("profiles").upsert(row);
    if (pe) { await admin.auth.admin.deleteUser(uid); return J({ error: pe.message }, 400); }
    return J({ ok: true });
  } catch (e) {
    return J({ error: String(e) }, 500);
  }
});
