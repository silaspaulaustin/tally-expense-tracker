/** Public Supabase settings. Fails loudly at startup instead of with a confusing network error later. */
export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

export class MissingEnvError extends Error {}

export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new MissingEnvError(
      "Supabase is not configured. Copy .env.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return { url, anonKey };
}

/** Base URL used to build links in auth emails. */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_URL;
  if (!fromEnv) return "http://localhost:3000";
  const withProtocol = fromEnv.startsWith("http") ? fromEnv : `https://${fromEnv}`;
  return withProtocol.replace(/\/+$/, "");
}
