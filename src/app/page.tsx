export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col justify-between p-8 md:p-16 max-w-6xl mx-auto">
      <header className="border-b border-neutral-800 pb-8">
        <div className="flex items-center gap-3 mb-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            Attempt 2 — Isolated Workspace
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Baseline Verified
          </span>
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-2">
          Urban Company Discovery Intelligence Platform
        </h1>
        <p className="text-neutral-400 text-lg max-w-3xl">
          Product Management Fellowship graduation capstone research engine. Provides decoupled deterministic quality checks, 5-tier epistemic provenance auditing, and grounded discovery synthesis.
        </p>
      </header>

      <section className="my-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-neutral-800 bg-neutral-900/50">
          <h2 className="text-lg font-bold text-white mb-2">Workspace Isolation</h2>
          <p className="text-sm text-neutral-400 leading-relaxed mb-4">
            Independent development server running on port 3002. Completely decoupled from parent project code and deployment pipelines.
          </p>
          <div className="text-xs font-mono text-purple-400 bg-neutral-950 p-2 rounded border border-neutral-800">
            Port: 3002 | Target: Vercel Isolated
          </div>
        </div>

        <div className="p-6 rounded-xl border border-neutral-800 bg-neutral-900/50">
          <h2 className="text-lg font-bold text-white mb-2">Database Boundary</h2>
          <p className="text-sm text-neutral-400 leading-relaxed mb-4">
            Database path anchored to workspace root with boundary-escape assertions preventing access to parent databases.
          </p>
          <div className="text-xs font-mono text-emerald-400 bg-neutral-950 p-2 rounded border border-neutral-800">
            Storage: isolated prisma/dev.db
          </div>
        </div>

        <div className="p-6 rounded-xl border border-neutral-800 bg-neutral-900/50">
          <h2 className="text-lg font-bold text-white mb-2">Audit & Quality Engine</h2>
          <p className="text-sm text-neutral-400 leading-relaxed mb-4">
            Deterministic verification framework auditing record integrity, HTTPS protocols, evidence spans, and count reproducibility.
          </p>
          <div className="text-xs font-mono text-neutral-300 bg-neutral-950 p-2 rounded border border-neutral-800">
            QC-01 to QC-10 Automated Suite
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-800 pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-neutral-500 gap-4">
        <div>Urban Company Discovery Intelligence Platform — PM Fellowship Graduation Assignment</div>
        <div className="font-mono">Clean Baseline State v0.1.0</div>
      </footer>
    </main>
  );
}
