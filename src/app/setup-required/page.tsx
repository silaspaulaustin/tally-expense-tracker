export const metadata = { title: "Setup required: Tally" };

export default function SetupRequiredPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <div className="card p-8">
        <p className="font-display text-xl font-bold tracking-tight">Tally</p>
        <h1 className="mt-4 font-display text-2xl font-bold">Connect a Supabase project</h1>
        <p className="mt-2 text-sm text-muted">
          The app can&apos;t find its database settings. To finish setup:
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
          <li>Copy <code className="rounded bg-canvas px-1">.env.example</code> to <code className="rounded bg-canvas px-1">.env.local</code>.</li>
          <li>
            Fill in <code className="rounded bg-canvas px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-canvas px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> from your Supabase
            project&apos;s API settings.
          </li>
          <li>Restart the dev server. On Vercel, add the same variables in Project Settings and redeploy.</li>
        </ol>
      </div>
    </main>
  );
}
