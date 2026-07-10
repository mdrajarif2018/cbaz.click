import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <div className="relative inline-block">
        <div className="absolute inset-0 animate-pulse-glow rounded-full" />
        <div className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-coral-500 via-brand-500 to-sky-500 text-3xl font-extrabold text-white shadow-2xl shadow-brand-500/40">
          404
        </div>
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900">
        That link is{" "}
        <span className="rainbow-text">missing in action</span>
      </h1>
      <p className="mt-3 text-pretty text-sm text-slate-600">
        The code may have been removed, mistyped, or the link was never
        created. Try heading back to the dashboard to find what you need.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-coral-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/40 transition hover:shadow-xl hover:shadow-brand-500/50"
      >
        <span aria-hidden>←</span> Back to dashboard
      </Link>
    </div>
  );
}
