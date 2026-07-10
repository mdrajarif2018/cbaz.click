"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { LinkDetails, LinkSummary } from "@/lib/types";
import { formatDate, formatNumber, formatRelative, safeHostname } from "@/lib/format";

interface StatsViewProps {
  link: LinkSummary;
  analytics: {
    totalClicks: number;
    last24h: number;
    last7d: number;
    uniqueCountries: number;
    daily: { day: string; count: number }[];
    topReferers: { referer: string; count: number }[];
  };
  recentClicks: LinkDetails["recentClicks"];
}

export function StatsView({ link, analytics, recentClicks }: StatsViewProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(link.isActive);
  const [clicks, setClicks] = useState(link.clicks);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/links/${link.shortCode}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        setClicks(data.link.clicks);
      } catch {
        // ignore
      }
    }, 10_000);
    return () => clearInterval(interval);
  }, [link.shortCode]);

  const handleCopy = useCallback(async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // ignore
    }
  }, []);

  const handleToggle = useCallback(async () => {
    const res = await fetch(`/api/links/${link.shortCode}/toggle`, {
      method: "PATCH",
    });
    if (res.ok) {
      const data = await res.json();
      setIsActive(data.link.isActive);
    }
  }, [link.shortCode]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 sm:py-12">
      <Link
        href="/"
        className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/70 px-3 py-1.5 text-sm font-semibold text-slate-600 backdrop-blur transition hover:border-brand-300 hover:bg-white hover:text-brand-700"
      >
        <span
          aria-hidden
          className="transition-transform group-hover:-translate-x-0.5"
        >
          ←
        </span>
        All links
      </Link>

      <header className="animate-fade-in-1 mt-6 flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
              {link.title || safeHostname(link.originalUrl)}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isActive
                  ? "bg-mint-300/40 text-emerald-700"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isActive ? "animate-pulse bg-mint-500" : "bg-slate-400"
                }`}
              />
              {isActive ? "Live" : "Paused"}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <a
              href={link.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-2 font-mono font-bold text-white shadow-md transition hover:from-brand-700 hover:to-coral-600"
            >
              {link.shortUrl}
              <span
                aria-hidden
                className="text-brand-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              >
                ↗
              </span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy(link.shortUrl)}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {copied === link.shortUrl ? (
                <>
                  <CheckIcon /> Copied!
                </>
              ) : (
                <>
                  <CopyIcon /> Copy
                </>
              )}
            </button>
            <a
              href={`/api/links/${link.shortCode}/qr`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
            >
              <QrIcon /> QR code
            </a>
            <button
              type="button"
              onClick={handleToggle}
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                isActive
                  ? "border-slate-200 bg-white text-slate-700 hover:border-sun-400 hover:bg-sun-300/20 hover:text-amber-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-mint-400 hover:bg-mint-300/20 hover:text-emerald-700"
              }`}
            >
              {isActive ? (
                <>
                  <PauseIcon /> Pause
                </>
              ) : (
                <>
                  <PlayIcon /> Resume
                </>
              )}
            </button>
          </div>
          <p className="mt-3 break-all text-sm text-slate-500">
            <span className="font-semibold text-slate-400">→</span>{" "}
            {link.originalUrl}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Created {formatRelative(link.createdAt)}</span>
            {link.expiresAt && (
              <>
                <span>·</span>
                <span>Expires {formatRelative(link.expiresAt)}</span>
              </>
            )}
          </p>
        </div>
        <div className="gradient-border w-full max-w-[260px] shrink-0">
          <div className="rounded-2xl bg-white/90 p-4 backdrop-blur">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/links/${link.shortCode}/qr`}
                alt="QR code"
                width={84}
                height={84}
                className="h-[84px] w-[84px] flex-none rounded-xl border border-slate-200 bg-white p-1"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Scan to open
                </p>
                <p className="mt-0.5 truncate font-mono text-sm font-bold text-slate-900">
                  /{link.shortCode}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Point any camera at the QR
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="animate-fade-in-2 mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GradientStat
          label="Total clicks"
          value={formatNumber(clicks)}
          from="from-coral-500"
          via="via-coral-400"
          to="to-sun-400"
          icon={<ChartIcon />}
        />
        <GradientStat
          label="Last 24 hours"
          value={formatNumber(analytics.last24h)}
          from="from-brand-600"
          via="via-brand-500"
          to="to-sky-500"
          icon={<ClockIcon />}
        />
        <GradientStat
          label="Last 7 days"
          value={formatNumber(analytics.last7d)}
          from="from-mint-500"
          via="via-mint-400"
          to="to-sky-400"
          icon={<CalendarIcon />}
        />
        <GradientStat
          label="Countries"
          value={formatNumber(analytics.uniqueCountries)}
          from="from-sun-500"
          via="via-sun-400"
          to="to-coral-400"
          icon={<GlobeIcon />}
        />
      </section>

      <section className="animate-fade-in-3 mt-6 grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-xl shadow-brand-500/5 backdrop-blur-xl lg:col-span-2">
          <div className="border-b border-slate-100 bg-gradient-to-r from-brand-50/60 via-white to-coral-50/60 px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-brand-500 to-coral-500 text-white">
                  <ChartIcon />
                </span>
                Clicks · last 7 days
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
                UTC day buckets
              </span>
            </div>
          </div>
          <div className="px-6 py-5">
            <DailyChart data={analytics.daily} />
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-xl shadow-brand-500/5 backdrop-blur-xl">
          <div className="border-b border-slate-100 bg-gradient-to-r from-sky-50/60 via-white to-mint-50/60 px-6 py-4">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-sky-500 to-mint-500 text-white">
                <ExternalIcon />
              </span>
              Top referrers
            </h2>
          </div>
          <div className="px-6 py-5">
            {analytics.topReferers.length === 0 ? (
              <div className="grid place-items-center py-8 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                  <ExternalIcon />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-500">
                  No referrer data yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Share your link to start collecting
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {analytics.topReferers.map((r, idx) => {
                  const max = analytics.topReferers[0]?.count ?? 1;
                  const pct = Math.round((r.count / max) * 100);
                  const palette = [
                    "from-coral-500 to-sun-400",
                    "from-brand-500 to-sky-500",
                    "from-mint-500 to-sky-400",
                    "from-sun-500 to-coral-400",
                    "from-brand-600 to-coral-500",
                    "from-sky-500 to-brand-500",
                    "from-mint-400 to-brand-400",
                    "from-coral-400 to-brand-400",
                  ];
                  const grad = palette[idx % palette.length];
                  return (
                    <li key={r.referer}>
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className="truncate font-semibold text-slate-700"
                          title={r.referer}
                        >
                          <span className="mr-1 inline-block w-4 text-right font-mono text-slate-400">
                            {idx + 1}
                          </span>
                          {safeHostname(r.referer) || r.referer}
                        </span>
                        <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-700">
                          {r.count}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${grad}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="animate-fade-in-3 mt-6 overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-xl shadow-brand-500/5 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-coral-50/60 via-white to-sun-50/60 px-6 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-coral-500 to-sun-400 text-white">
              <ClockIcon />
            </span>
            Recent clicks
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
            {recentClicks.length} shown
          </span>
        </div>
        {recentClicks.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-coral-100 to-sun-100 text-coral-500">
              <ClockIcon />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-700">
              No clicks recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Activity will appear here as soon as someone visits your link.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-bold">When</th>
                  <th className="px-6 py-3 font-bold">Country</th>
                  <th className="px-6 py-3 font-bold">Referrer</th>
                  <th className="px-6 py-3 font-bold">User agent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentClicks.map((c, idx) => (
                  <tr
                    key={c.id}
                    className="transition hover:bg-gradient-to-r hover:from-brand-50/50 hover:to-coral-50/30"
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-slate-600">
                      <span className="font-semibold text-slate-700">
                        {formatDate(c.clickedAt)}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {c.country ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-sky-100 to-mint-100 px-2 py-0.5 font-mono text-xs font-bold text-sky-700">
                          {c.country}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="max-w-[260px] truncate px-6 py-3 text-slate-600">
                      {c.referer ? (
                        <span title={c.referer} className="font-medium">
                          {safeHostname(c.referer)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
                          Direct
                        </span>
                      )}
                    </td>
                    <td className="max-w-[360px] truncate px-6 py-3 font-mono text-xs text-slate-500">
                      <span className="rounded-md bg-slate-50 px-2 py-0.5">
                        {summariseUserAgent(c.userAgent)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function GradientStat({
  label,
  value,
  from,
  via,
  to,
  icon,
}: {
  label: string;
  value: string;
  from: string;
  via: string;
  to: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/60 bg-white/70 p-5 shadow-lg shadow-brand-500/5 backdrop-blur-xl transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/15">
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${from} ${via} ${to} opacity-20 blur-2xl transition-opacity group-hover:opacity-40`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p
            className={`mt-2 bg-gradient-to-br ${from} ${via} ${to} bg-clip-text text-3xl font-extrabold tabular-nums leading-none text-transparent`}
          >
            {value}
          </p>
        </div>
        <div
          className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${from} ${via} ${to} text-white shadow-lg`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function DailyChart({
  data,
}: {
  data: { day: string; count: number }[];
}) {
  const days: { day: string; count: number }[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const found = data.find((row) => row.day === key);
    days.push({ day: key, count: found?.count ?? 0 });
  }

  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    <div className="flex h-44 items-end gap-2 sm:gap-3">
      {days.map((d, idx) => {
        const pct = (d.count / max) * 100;
        return (
          <div key={d.day} className="flex flex-1 flex-col items-center">
            <span className="mb-1 text-xs font-extrabold tabular-nums text-slate-700">
              {d.count}
            </span>
            <div
              className={`relative w-full overflow-hidden rounded-t-lg transition-all hover:scale-105 ${
                d.count > 0
                  ? "bg-gradient-to-t from-brand-600 via-brand-500 to-coral-400"
                  : "bg-slate-200"
              }`}
              style={{
                height: `${Math.max(pct, d.count > 0 ? 12 : 4)}%`,
                minHeight: "4px",
              }}
              title={`${d.day}: ${d.count} clicks`}
            >
              {d.count > 0 && (
                <div className="absolute inset-0 bg-gradient-to-t from-transparent via-white/20 to-white/40" />
              )}
            </div>
            <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][idx]}
            </span>
            <span className="text-[10px] text-slate-400">
              {d.day.slice(5)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function summariseUserAgent(ua: string | null): string {
  if (!ua) return "—";
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua) || /Opera/.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  if (/curl\//.test(ua)) return "curl";
  if (/bot|spider|crawl/i.test(ua)) return "Bot";
  return ua.slice(0, 60);
}

/* Icons */
function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
      <path d="M6 4l14 8-14 8V4z" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="20" x2="4" y2="10" />
      <line x1="10" y1="20" x2="10" y2="4" />
      <line x1="16" y1="20" x2="16" y2="14" />
      <line x1="22" y1="20" x2="2" y2="20" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function ExternalIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
