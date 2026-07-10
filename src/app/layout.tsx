import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snip — Magical URL Shortener",
  description: "Shorten links, share them anywhere, track every click.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen text-slate-900 antialiased">
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-gradient-to-br from-brand-400/40 to-coral-400/40 blur-3xl animate-float" />
          <div className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-sky-400/35 to-brand-500/35 blur-3xl animate-float-slow" />
          <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-gradient-to-br from-sun-400/30 to-coral-400/30 blur-3xl animate-float" />
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.06]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <header className="sticky top-0 z-40">
          <div className="mx-auto max-w-6xl px-6 py-4">
            <div className="glass flex items-center justify-between rounded-2xl px-5 py-3 shadow-lg shadow-brand-500/10">
              <Link
                href="/"
                className="group flex items-center gap-2.5 text-lg font-bold tracking-tight"
              >
                <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-conic-rainbow shadow-lg shadow-brand-500/30 transition-transform group-hover:scale-110 group-hover:rotate-12">
                  <span className="absolute inset-[3px] rounded-[9px] bg-white" />
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="url(#brand-grad)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="relative h-4 w-4"
                  >
                    <defs>
                      <linearGradient id="brand-grad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#0ea5e9" />
                      </linearGradient>
                    </defs>
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </span>
                <span className="rainbow-text">Snip</span>
                <span className="ml-1 rounded-full bg-gradient-to-r from-brand-500 to-coral-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  Pro
                </span>
              </Link>
              <nav className="flex items-center gap-1 text-sm">
                <Link
                  href="/"
                  className="rounded-lg px-3 py-2 font-medium text-slate-700 transition hover:bg-white/60 hover:text-brand-700"
                >
                  Dashboard
                </Link>
                <a
                  href="/api/health"
                  className="rounded-lg px-3 py-2 font-medium text-slate-700 transition hover:bg-white/60 hover:text-brand-700"
                >
                  Health
                </a>
                <a
                  href="https://nextjs.org"
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-700 px-3.5 py-2 font-semibold text-white shadow-md shadow-brand-500/30 transition hover:shadow-lg hover:shadow-brand-500/40 sm:inline-flex"
                >
                  <span>Docs</span>
                  <span aria-hidden>→</span>
                </a>
              </nav>
            </div>
          </div>
        </header>

        <main className="relative">{children}</main>

        <footer className="relative mx-auto max-w-6xl px-6 pb-10 pt-16 text-center text-xs text-slate-500">
          <div className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gradient-to-r from-mint-400 to-mint-500" />
            Crafted with Next.js &amp; Drizzle ORM · {new Date().getFullYear()}
          </div>
        </footer>
      </body>
    </html>
  );
}
