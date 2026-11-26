import { supabaseServer } from "@/lib/supabase/server";

export function studioEnabled() { return process.env.OKD_STUDIO_ENABLED === "true"; }
export async function studioAccess(): Promise<200 | 401 | 403 | 404 | 503> {
  if (!studioEnabled()) return 404;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return 503;
  try {
    const client = await supabaseServer();
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return 401;
    const invited = new Set((process.env.OKD_STUDIO_BETA_USER_IDS ?? "").split(",").map(x => x.trim()).filter(Boolean));
    if (!invited.has(data.user.id)) return 403;
    const { data: profile, error: profileError } = await client.from("profiles").select("is_active").eq("id", data.user.id).single();
    return !profileError && profile?.is_active === true ? 200 : 403;
  } catch { return 503; }
}
