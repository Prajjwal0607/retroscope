/** Root application shell with skip link and main landmark. */
export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <h1 className="text-2xl font-bold tracking-tight">YearLens</h1>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-6 py-8">
        <p className="text-slate-700">Evidence-backed reflection for your year.</p>
      </main>
    </div>
  );
}
