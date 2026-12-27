import { createClient } from "@supabase/supabase-js";
export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://x.supabase.co", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "x");
export const crc = (n) => "₡" + Number(n || 0).toLocaleString("es-CR");
export const foto = (p) => (p.foto ? db.storage.from("joyas").getPublicUrl(p.foto).data.publicUrl : "/logo-mijosca.png");
