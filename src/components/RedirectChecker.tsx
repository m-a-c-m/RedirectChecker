"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { FiSearch, FiAlertCircle, FiCheckCircle, FiXCircle } from "react-icons/fi";

interface RedirectHop {
  url: string;
  status: number;
  statusText: string;
  ms: number;
  location?: string;
}

interface RedirectResult {
  inputUrl: string;
  finalUrl: string;
  hops: number;
  chain: RedirectHop[];
  isHttps: boolean;
  loop: boolean;
  error?: "unreachable" | "blocked" | "invalid-location" | "too-many";
}

interface ErrorResponse {
  error?: string;
}

function Row({ label, ok, value }: { label: string; ok: boolean; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/15 py-3 last:border-0">
      <div className="flex shrink-0 items-center gap-2">
        {ok ? (
          <FiCheckCircle className="shrink-0 text-green-400" aria-label="OK" />
        ) : (
          <FiXCircle className="shrink-0 text-red-400" aria-label="Problem" />
        )}
        <span className="font-semibold text-white">{label}</span>
      </div>
      <div className="min-w-0 text-right">
        <p className="break-all font-mono text-sm text-text">{value}</p>
      </div>
    </div>
  );
}

function problemText(result: RedirectResult): string | null {
  if (result.loop) return `Redirect loop: goes back to ${result.finalUrl}`;
  switch (result.error) {
    case "unreachable":
      return `No response: ${result.finalUrl}`;
    case "blocked":
      return `Blocked target (internal network): ${result.finalUrl}`;
    case "invalid-location":
      return "Invalid Location header";
    case "too-many":
      return "More than 10 hops: the chain does not end";
    default:
      return null;
  }
}

function statusClass(status: number): string {
  if (status === 0) return "bg-red-500/15 text-red-400";
  if (status < 300) return "bg-green-500/15 text-green-400";
  if (status < 400) return "bg-yellow-500/15 text-yellow-400";
  return "bg-red-500/15 text-red-400";
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border/20 bg-white/[0.02] p-4">
      <h2 className="mb-3 text-sm font-semibold text-primary">{title}</h2>
      {children}
    </div>
  );
}

export default function RedirectChecker() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RedirectResult | null>(null);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = input.trim();
    // Without a scheme, assume https. Any other scheme is sent as typed and refused by the API.
    const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      new URL(candidate);
    } catch {
      setData(null);
      setError("Enter a valid URL, for example https://example.com.");
      return;
    }

    const params = new URLSearchParams({ url: candidate });

    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await fetch(`/api/redirect?${params.toString()}`, {
        // Up to 10 hops of 8 seconds each.
        signal: AbortSignal.timeout(90_000),
      });
      const body = (await res.json()) as RedirectResult & ErrorResponse;
      if (!res.ok) {
        setError(body.error ?? "The check could not be completed.");
      } else {
        setData(body);
      }
    } catch {
      setError("The check could not be completed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const problem = data ? problemText(data) : null;

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="url" className="sr-only">URL</label>
        <input
          id="url"
          type="text"
          inputMode="url"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="https://example.com"
          autoComplete="off"
          spellCheck={false}
          maxLength={2000}
          className="flex-1 rounded-xl border border-border/40 bg-surface px-4 py-3 text-text placeholder:text-text-muted/50 focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiSearch aria-hidden="true" />
          {loading ? "Checking…" : "Check"}
        </button>
      </form>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <section aria-label="Redirect results" className="space-y-4">
          <Section title="Redirect chain">
            <ol className="space-y-0">
              {data.chain.map((hop, i) => (
                <li key={`${i}-${hop.url}`} className="flex items-center gap-2 border-b border-border/10 py-1.5 last:border-0">
                  <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-xs ${statusClass(hop.status)}`}>
                    {hop.status || "ERR"}
                  </span>
                  <span className="min-w-0 flex-1 break-all text-xs text-text-muted">{hop.url}</span>
                  <span className="shrink-0 text-xs text-text-muted/60">{hop.ms}ms</span>
                </li>
              ))}
            </ol>
          </Section>

          <div className="rounded-xl border border-border/20 bg-white/[0.02] p-4">
            <Row
              label="Final URL"
              ok={!problem}
              value={data.finalUrl}
            />
            <Row
              label="Hops"
              ok={!problem}
              value={`${data.hops} redirect${data.hops === 1 ? "" : "s"}`}
            />
            <Row
              label="HTTPS"
              ok={!problem && data.isHttps}
              value={problem ?? (data.isHttps ? "Yes" : "No — the final URL is not HTTPS")}
            />
          </div>
        </section>
      )}
    </div>
  );
}
