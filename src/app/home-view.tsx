"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { LinkSummary } from "@/lib/types";
import { formatNumber, formatRelative, safeHostname } from "@/lib/format";

interface HomeViewProps {
  initialLinks: LinkSummary[];
}

interface CreateResult {
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
}

export function HomeView({ initialLinks }: HomeViewProps) {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<CreateResult | null>(null);
  const [links, setLinks] = useState<LinkSummary[]>(initialLinks);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [expired, setExpired] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("missing")) setMissing(true);
    if (params.get("expired")) setExpired(true);
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return links;
    const q = query.toLowerCase();
    return links.filter(
      (l) =>
        l.shortCode.toLowerCase().includes(q) ||
        l.originalUrl.toLowerCase().includes(q) ||
        (l.title ?? "").toLowerCase().includes(q),
    );
  }, [links, query]);

  const totalClicks = useMemo(
    () => links.reduce((acc, l) => acc + l.clicks, 0),
    [links],
  );

  const activeLinks = useMemo(
    () => links.filter((l) => l.isActive).length,
    [links],
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) return;
      setError(null);
      setLatest(null);
      setSubmitting(true);

      try {
        const res = await fetch("/api/shorten", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            url,
            customCode: customCode || undefined,
            title: title || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error ?? "Could not shorten URL");
          return;
        }
        setLatest({
          shortCode: data.shortCode,
          shortUrl: data.shortUrl,
          originalUrl: data.originalUrl,
          title: data.title ?? null,
        });
        setLinks((prev) => [
          {
            id: data.id,
            shortCode: data.shortCode,
            shortUrl: data.shortUrl,
            originalUrl: data.originalUrl,
            title: data.title ?? null,
            clicks: 0,
            isActive: true,
            createdAt: data.createdAt,
            expiresAt: data.expiresAt ?? null,
          },
          ...prev,
        ]);
        setUrl("");
        setCustomCode("");
        setTitle("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, url, customCode, title],
  );

  const handleCopy = useCallback(async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // ignore
    }
  }, []);

  const handleDelete = useCallback(async (shortCode: string) => {
    if (!confirm(`Delete snip.ly/${shortCode}? This cannot be undone.`)) {
      return;
    }
    const res = await fetch(`/api/links/${encodeURIComponent(shortCode)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLinks((prev) => prev.filter((l) => l.shortCode !== shortCode));
    }
  }, []);

  const handleToggle = useCallback(async (shortCode: string) => {
    const res = await fetch(
      `/api/links/${encodeURIComponent(shortCode)}/toggle`,
      { method: "PATCH" },
    );
    if (res.ok) {
      const data = await res.json();
      setLinks((prev) =>
        prev.map((l) =>
          l.shortCode === shortCode
            ? { ...l, isActive: data.link.isActive }
            : l,
        ),
      );
    }
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
      {(missing || expired) && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-coral-300 bg-coral-300/20 px-4 py-3 text-sm text-rose-900 shadow-sm backdrop-blur">
          <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-coral-500 text-white">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
              <circle cx="12" cy="12" r="10" />
            </svg>
          </span>
          <div className="pt-0.5">
            {missing && (
              <p>
                <span className="font-semibold">Link not found.</span> This
                short link doesn&apos;t exist or has been removed.
              </p>
            )}
            {expired && (
              <p>
                <span className="font-semibold">Link expired.</span> This short
                link is no longer active.
              </p>
            )}
          </div>
        </div>
      )}

      <section className="mb-10 text-center">
        <div className="animate-fade-in-1 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gradient-to-r from-brand-500 to-coral-500" />
          Lightning fast link shortening
        </div>
        <h1 className="animate-fade-in-2 mt-4 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
          Turn long URLs into{" "}
          <span className="relative inline-block">
            <span className="rainbow-text">tiny links</span>
            <svg
              viewBox="0 0 300 12"
              className="absolute -bottom-1 left-0 w-full text-brand-500"
              preserveAspectRatio="none"
            >
              <path
                d="M2 9 Q 75 2, 150 6 T 298 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h1>
        <p className="animate-fade-in-3 mx-auto mt-4 max-w-2xl text-balance text-base text-slate-600 sm:text-lg">
          Paste any link, get a clean <span className="font-mono font-semibold text-brand-700">snip.ly/xxxx</span>{" "}
          alias in milliseconds. Track every click, generate QR codes, and
          customize your branding.
        </p>
      </section>

      <section className="animate-fade-in mb-8 grid gap-4 md:grid-cols-3">
        <GradientStat
          label="Short links"
          value={formatNumber(links.length)}
          hint={links.length === 1 ? "link created" : "links created"}
          from="from-coral-500"
          via="via-coral-400"
          to="to-sun-400"
          icon={<LinkIconSmall />}
        />
        <GradientStat
          label="Total clicks"
          value={formatNumber(totalClicks)}
          hint="across all links"
          from="from-brand-600"
          via="via-brand-500"
          to="to-sky-500"
          icon={<ClickIcon />}
        />
        <GradientStat
          label="Active right now"
          value={formatNumber(activeLinks)}
          hint={
            activeLinks === links.length
              ? "everything live"
              : `${links.length - activeLinks} paused`
          }
          from="from-mint-500"
          via="via-mint-400"
          to="to-sky-400"
          icon={<PulseIcon />}
        />
      </section>

      <section className="animate-fade-in-2 gradient-border shadow-2xl shadow-brand-500/10">
        <div className="gradient-border rounded-2xl">
          <div className="relative overflow-hidden rounded-2xl bg-white/85 px-6 py-8 backdrop-blur-xl md:px-10 md:py-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-brand-300/40 to-coral-300/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gradient-to-br from-sky-300/40 to-mint-300/40 blur-3xl" />

            <div className="relative">
              <div className="mb-6 flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-coral-500 text-white shadow-md">
                  <SparkIconSmall />
                </span>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Create a short link
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="grid gap-4">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <LinkIconSmall /> Destination URL
                  </span>
                  <div
                    className={`flex items-center rounded-xl border-2 bg-white shadow-sm transition-all ${
                      focusedField === "url"
                        ? "border-brand-500 shadow-lg shadow-brand-500/20"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span className="grid h-12 w-12 flex-none place-items-center text-slate-400">
                      <LinkIconSmall />
                    </span>
                    <input
                      required
                      type="text"
                      inputMode="url"
                      autoComplete="off"
                      placeholder="https://example.com/very/long/path"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onFocus={() => setFocusedField("url")}
                      onBlur={() => setFocusedField(null)}
                      className="w-full bg-transparent py-3 pr-4 text-sm outline-none placeholder:text-slate-400"
                    />
                  </div>
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <TagIcon /> Custom alias
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-normal normal-case text-slate-500">
                        optional
                      </span>
                    </span>
                    <div
                      className={`flex items-center rounded-xl border-2 bg-white shadow-sm transition-all ${
                        focusedField === "code"
                          ? "border-coral-500 shadow-lg shadow-coral-500/20"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span className="select-none bg-gradient-to-r from-brand-600 to-coral-500 bg-clip-text px-3 text-sm font-bold text-transparent">
                        snip.ly/
                      </span>
                      <input
                        type="text"
                        autoComplete="off"
                        placeholder="launch-day"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value)}
                        onFocus={() => setFocusedField("code")}
                        onBlur={() => setFocusedField(null)}
                        className="w-full bg-transparent py-3 pr-3 text-sm font-mono outline-none placeholder:text-slate-400"
                        maxLength={32}
                      />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <BookmarkIcon /> Title
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-normal normal-case text-slate-500">
                        optional
                      </span>
                    </span>
                    <div
                      className={`flex items-center rounded-xl border-2 bg-white shadow-sm transition-all ${
                        focusedField === "title"
                          ? "border-sky-500 shadow-lg shadow-sky-500/20"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span className="grid h-12 w-12 flex-none place-items-center text-slate-400">
                        <BookmarkIcon />
                      </span>
                      <input
                        type="text"
                        autoComplete="off"
                        placeholder="Black Friday campaign"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onFocus={() => setFocusedField("title")}
                        onBlur={() => setFocusedField(null)}
                        className="w-full bg-transparent py-3 pr-4 text-sm outline-none placeholder:text-slate-400"
                        maxLength={255}
                      />
                    </div>
                  </label>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <LightningIcon />
                    We&apos;ll generate a 7-character code if you skip the alias.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || !url.trim()}
                    className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br from-brand-600 via-brand-500 to-coral-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/40 transition-all hover:shadow-xl hover:shadow-brand-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <span className="relative flex items-center gap-2">
                      {submitting ? (
                        <>
                          <Spinner /> Shortening…
                        </>
                      ) : (
                        <>
                          <SparkIcon /> Shorten URL
                          <span
                            aria-hidden
                            className="transition-transform group-hover:translate-x-1"
                          >
                            →
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </form>

              {error && (
                <p className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-rose-500 text-white">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </span>
                  {error}
                </p>
              )}

              {latest && (
                <div className="mt-4 animate-fade-in relative overflow-hidden rounded-2xl border-2 border-mint-300 bg-gradient-to-br from-mint-300/30 via-white to-sky-300/20 p-5 shadow-lg shadow-mint-500/10">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-mint-400 to-sky-400 opacity-30 blur-2xl" />
                  <div className="relative">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-mint-500 text-white">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      Your short link is ready
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <a
                        href={latest.shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-2.5 font-mono text-sm font-bold text-white shadow-md transition hover:from-brand-700 hover:to-coral-600"
                      >
                        {latest.shortUrl}
                        <span
                          aria-hidden
                          className="text-brand-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        >
                          ↗
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(latest.shortUrl)}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                      >
                        {copied === latest.shortUrl ? (
                          <>
                            <CheckIcon /> Copied!
                          </>
                        ) : (
                          <>
                            <CopyIcon /> Copy
                          </>
                        )}
                      </button>
                      <Link
                        href={`/stats/${latest.shortCode}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-sky-200 bg-white px-3 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-50"
                      >
                        <ChartIcon /> View stats →
                      </Link>
                    </div>
                    <p className="mt-3 truncate text-xs text-slate-500">
                      <span className="font-semibold">→</span> {latest.originalUrl}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-b-2xl bg-white/60 px-6 py-6 backdrop-blur-xl md:px-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Your links
                <span className="ml-2 rounded-full bg-gradient-to-r from-brand-500 to-coral-500 px-2 py-0.5 text-xs font-semibold text-white">
                  {links.length}
                </span>
              </h2>
              <div className="relative w-full max-w-xs">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <SearchIcon />
                </span>
                <input
                  type="search"
                  placeholder="Search by code, URL, or title"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:shadow-lg focus:shadow-brand-500/10"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-brand-50/30 py-16 text-center">
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-coral-100 text-brand-600">
                  <LinkIconLarge />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  {links.length === 0
                    ? "No links yet — shorten one above to get started."
                    : "No links match your search."}
                </p>
                {links.length === 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    Your first snip is just a click away ✨
                  </p>
                )}
              </div>
            ) : (
              <ul className="mt-5 grid gap-3">
                {filtered.map((link, idx) => (
                  <li
                    key={link.id}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10"
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    <div
                      className={`pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${
                        link.isActive
                          ? "from-mint-400 via-brand-500 to-coral-500"
                          : "from-slate-300 to-slate-400"
                      } opacity-0 transition-opacity group-hover:opacity-100`}
                    />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={link.shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-slate-900 to-slate-800 px-2.5 py-1 font-mono text-sm font-bold text-white transition hover:from-brand-700 hover:to-coral-600"
                          >
                            /{link.shortCode}
                            <span aria-hidden className="text-brand-300">↗</span>
                          </a>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              link.isActive
                                ? "bg-mint-300/40 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                link.isActive
                                  ? "animate-pulse bg-mint-500"
                                  : "bg-slate-400"
                              }`}
                            />
                            {link.isActive ? "Live" : "Paused"}
                          </span>
                          {link.title && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-sun-300/40 to-coral-300/40 px-2 py-0.5 text-xs font-semibold text-slate-700">
                              <BookmarkIconSmall /> {link.title}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 truncate text-sm text-slate-600">
                          <span className="text-slate-400">→</span>{" "}
                          <span className="font-semibold">
                            {safeHostname(link.originalUrl)}
                          </span>
                          <span className="text-slate-400">
                            {link.originalUrl.replace(/^https?:\/\/[^/]+/, "")}
                          </span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                          <span>Created {formatRelative(link.createdAt)}</span>
                          {link.expiresAt && (
                            <>
                              <span>·</span>
                              <span>Expires {formatRelative(link.expiresAt)}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 md:justify-end">
                        <div className="rounded-xl bg-gradient-to-br from-brand-50 to-coral-50 px-3 py-1.5 text-right">
                          <p className="text-lg font-extrabold tabular-nums leading-none text-slate-900">
                            {formatNumber(link.clicks)}
                          </p>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            clicks
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <IconButton
                            label="Copy"
                            onClick={() => handleCopy(link.shortUrl)}
                            active={copied === link.shortUrl}
                            color="brand"
                          >
                            <CopyIcon />
                          </IconButton>
                          <IconButton
                            label="QR"
                            href={`/api/links/${link.shortCode}/qr`}
                            target="_blank"
                            color="sky"
                          >
                            <QrIcon />
                          </IconButton>
                          <Link
                            href={`/stats/${link.shortCode}`}
                            aria-label="Stats"
                            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                          >
                            <ChartIcon />
                          </Link>
                          <IconButton
                            label={link.isActive ? "Pause" : "Resume"}
                            onClick={() => handleToggle(link.shortCode)}
                            color={link.isActive ? "amber" : "mint"}
                          >
                            {link.isActive ? <PauseIcon /> : <PlayIcon />}
                          </IconButton>
                          <IconButton
                            label="Delete"
                            onClick={() => handleDelete(link.shortCode)}
                            color="coral"
                          >
                            <TrashIcon />
                          </IconButton>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function GradientStat({
  label,
  value,
  hint,
  from,
  via,
  to,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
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
          <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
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

function IconButton({
  children,
  label,
  onClick,
  href,
  target,
  color,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  target?: string;
  color?: "brand" | "sky" | "amber" | "mint" | "coral";
  active?: boolean;
}) {
  const colorClasses: Record<NonNullable<typeof color>, string> = {
    brand: "hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700",
    sky: "hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700",
    amber: "hover:border-sun-400 hover:bg-sun-300/20 hover:text-amber-700",
    mint: "hover:border-mint-400 hover:bg-mint-300/20 hover:text-emerald-700",
    coral: "hover:border-coral-400 hover:bg-coral-300/20 hover:text-coral-500",
  };
  const cls = `grid h-9 w-9 place-items-center rounded-lg border bg-white text-slate-500 transition ${
    active
      ? "border-mint-400 bg-mint-300/30 text-emerald-700"
      : `border-slate-200 ${color ? colorClasses[color] : ""}`
  }`;
  if (href) {
    return (
      <a href={href} target={target} rel="noreferrer" aria-label={label} className={cls}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>
      {children}
    </button>
  );
}

/* Icons */
function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M12 0l2.5 7.5L22 10l-7.5 2.5L12 20l-2.5-7.5L2 10l7.5-2.5L12 0z" />
    </svg>
  );
}
function SparkIconSmall() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
      <path d="M12 2l1.8 5.4L19 9l-5.2 1.6L12 16l-1.8-5.4L5 9l5.2-1.6L12 2z" />
    </svg>
  );
}
function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 0 1-9 9" strokeLinecap="round" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function LinkIconSmall() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
function LinkIconLarge() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
function TagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
function BookmarkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function BookmarkIconSmall() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function LightningIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-sun-500" fill="currentColor">
      <path d="M13 0L3 14h7l-1 10 10-14h-7l1-10z" />
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="20" x2="4" y2="10" />
      <line x1="10" y1="20" x2="10" y2="4" />
      <line x1="16" y1="20" x2="16" y2="14" />
      <line x1="22" y1="20" x2="2" y2="20" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M6 4l14 8-14 8V4z" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}
function ClickIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 9l3-9 7 7-9 3-2 5-2-2 3-4z" />
      <path d="M22 22l-5-5" />
    </svg>
  );
}
function PulseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}
