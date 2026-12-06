"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { GdgLogo } from "./shapes";

type Entrant = { id: string; name: string; title: string };
type Draw = { open: boolean; pool: Entrant[]; pitches: Record<string, string> };

const KEY_STORE = "devfest-kochi-pitch-admin-key";
const POLL_MS = 5000;

const card = "ink-border rounded-3xl bg-white p-5";
const big = "ink-border w-full rounded-full px-6 py-4 text-xl font-bold transition-transform active:scale-95 disabled:opacity-50";
const pill = "ink-border rounded-full bg-white px-4 py-2 font-bold transition-transform active:scale-95 disabled:opacity-50";
const link = "shrink-0 text-sm underline underline-offset-4 disabled:opacity-50";

const store = {
  get(name: string) {
    try {
      return localStorage.getItem(name) ?? "";
    } catch {
      return "";
    }
  },
  set(name: string, value: string) {
    try {
      if (value) localStorage.setItem(name, value);
      else localStorage.removeItem(name);
    } catch {
      // not remembered: fine
    }
  },
};

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function send(body: Record<string, unknown>): Promise<Draw> {
  const res = await fetch("/api/pitch/organiser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(json.error || "Couldn't reach the server.", res.status);
  return json as Draw;
}

/** The organisers' list of talk pitches: every entry with its pitch text, opening and closing entries, removing one and
    deleting them all. */
export default function PitchAdmin() {
  const [key, setKey] = useState("");
  const [ready, setReady] = useState(false);
  const [typedKey, setTypedKey] = useState("");
  const [draw, setDraw] = useState<Draw | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");

  // Read what this phone remembers once it is in the browser.
  useEffect(() => {
    const saved = store.get(KEY_STORE);
    const timer = setTimeout(() => {
      setKey(saved);
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const receive = useCallback((next: Draw) => {
    setDraw(next);
    setProblem("");
  }, []);

  const lock = useCallback(() => {
    store.set(KEY_STORE, "");
    setKey("");
    setDraw(null);
  }, []);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await send({ key });
        if (alive) receive(next);
      } catch (error) {
        if (!alive) return;
        if (error instanceof HttpError && error.status === 401) return lock();
        setProblem((error as Error).message);
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, receive, lock]);

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      receive(await send({ key: typedKey }));
      store.set(KEY_STORE, typedKey);
      setKey(typedKey);
      setTypedKey("");
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  async function act(extra: Record<string, unknown>, done = "") {
    setBusy(true);
    setMessage("");
    try {
      receive(await send({ key, ...extra }));
      setMessage(done);
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  const count = draw?.pool.length ?? 0;

  if (!ready) return null;

  if (!key) {
    return (
      <main id="main" className="mx-auto max-w-md px-4 py-10">
        <Link href="/" className="flex w-fit items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
          <GdgLogo className="h-6 w-auto" />
          DevFest Kochi
        </Link>
        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em]">Talk pitches</h1>
        <p className="mt-2 text-ink-soft">The pitches sent in from /pitch/join.</p>
        <form onSubmit={unlock} className="mt-6">
          <label htmlFor="organiser-key" className="block font-bold">
            Organiser key
          </label>
          <input
            id="organiser-key"
            type="password"
            required
            autoComplete="current-password"
            value={typedKey}
            onChange={(e) => setTypedKey(e.target.value)}
            className="ink-border mt-2 w-full rounded-full bg-white px-4 py-3 text-lg"
          />
          {message && <p className="mt-2 font-bold text-red">{message}</p>}
          <button disabled={busy} className={`${big} mt-4 bg-ink text-paper`}>
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main id="main" className="font-any-script mx-auto max-w-md space-y-4 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-soft">Talk pitches</p>
          <p className="text-lg font-bold">
            {count} {count === 1 ? "pitch" : "pitches"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/pitch" target="_blank" className="ink-border rounded-full bg-white px-3 py-1 text-sm font-bold">
            QR screen
          </Link>
          <button type="button" onClick={lock} className="ink-border rounded-full bg-white px-3 py-1 text-sm font-bold">
            Lock
          </button>
        </div>
      </header>

      {problem && <p className="ink-border rounded-2xl bg-pastel-red px-4 py-2 font-bold">{problem}</p>}

      <p role="status" className="min-h-6 text-center text-ink-soft">
        {message}
      </p>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Entries</h2>
            <p className={`mt-1 inline-block rounded-full px-3 text-sm font-bold ${draw?.open ? "bg-pastel-green" : "bg-pastel-red"}`}>{draw?.open ? "Open" : "Closed"}</p>
          </div>
          <button type="button" disabled={busy || !draw} onClick={() => act({ open: !draw?.open }, draw?.open ? "Entries are closed." : "Entries are open.")} className={pill}>
            {draw?.open ? "Close entries" : "Open entries"}
          </button>
        </div>
      </section>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Pitches <span className="text-ink-soft">· {count}</span>
          </h2>
        </div>
        {count === 0 ? (
          <p className="mt-3 text-ink-soft">Nobody yet.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {draw!.pool.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-3 border-t border-ink/15 pt-2">
                <div className="min-w-0">
                  <p className="font-bold">{e.name}</p>
                  <p className="text-sm text-ink-soft">{e.title}</p>
                  {draw?.pitches[e.id] && <p className="mt-1 text-sm whitespace-pre-line">{draw.pitches[e.id]}</p>}
                </div>
                <button type="button" disabled={busy} onClick={() => confirm(`Remove ${e.name}'s pitch?`) && act({ remove: e.id }, `${e.name} was removed.`)} className={link}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="pb-6 text-center">
        <button
          type="button"
          disabled={busy}
          onClick={() => confirm("Delete every pitch?") && act({ reset: true }, "All pitches deleted.")}
          className="text-sm text-red underline underline-offset-4 disabled:opacity-50"
        >
          Delete all pitches
        </button>
      </div>
    </main>
  );
}
