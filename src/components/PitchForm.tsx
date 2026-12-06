"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { LIMITS } from "@/lib/pitch-rules";
import { GdgLogo } from "./shapes";

const STORE = "devfest-kochi-pitch";
type Saved = { token: string; name: string; title: string };
type Status = { open: boolean; mine?: boolean };

const field = "ink-border mt-1.5 w-full rounded-2xl bg-white px-4 py-3 text-lg";
const button = "ink-border w-full rounded-full bg-ink px-6 py-3.5 text-lg font-bold text-paper transition-transform active:scale-95 disabled:opacity-50";

/** What this device entered with, if it has entered. */
function read(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Saved | null;
    return saved && typeof saved.token === "string" && typeof saved.name === "string" && typeof saved.title === "string" ? saved : null;
  } catch {
    return null;
  }
}

function forget() {
  try {
    localStorage.removeItem(STORE);
  } catch {
    // nothing stored
  }
}

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** The form the QR code leads to. One entry per device; the pitch text goes to the organisers only. */
export default function PitchForm() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(true);
  const [problem, setProblem] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", title: "", pitch: "" });

  useEffect(() => {
    let mine = read();
    fetch("/api/pitch", { cache: "no-store", headers: mine ? { "x-pitch-token": mine.token } : undefined })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        // Only a draw that is switched off is worth hiding the form for. Anything else (a busy server, no signal)
        // leaves the form up: entering is what says for sure whether entries are open.
        if (res.status === 503) throw new Error(json.error || "The draw is offline.");
        return res.ok ? (json as Status) : null;
      })
      .then((state) => {
        if (state) setOpen(state.open);
        // The draw was cleared after this device entered: it can enter again.
        if (mine && state?.mine === false) {
          forget();
          mine = null;
        }
        setSaved(mine);
      })
      .catch((e: Error) => setProblem(e.message))
      .finally(() => setReady(true));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    // The code that tells this device apart from the others: sent with the entry, and kept here to ask about it later.
    const token = newToken();
    try {
      const res = await fetch("/api/pitch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, token }),
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Couldn't reach the server.");
      const entry: Saved = { token, name: json.entry.name, title: json.entry.title };
      try {
        localStorage.setItem(STORE, JSON.stringify(entry));
      } catch {
        // private browsing: this visit only
      }
      setSaved(entry);
    } catch (e) {
      if ((e as Error).message === "Entries are closed.") setOpen(false);
      else setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <main id="main" className="font-any-script mx-auto max-w-lg px-4 py-8 sm:py-12">
      <Link href="/" className="flex w-fit items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
        <GdgLogo className="h-6 w-auto" />
        DevFest Kochi
      </Link>

      <h1 className="mt-8 text-5xl leading-[0.95] font-bold tracking-[-0.04em]">Pitch a talk</h1>

      {!ready ? (
        <p className="mt-4 text-lg text-ink-soft" role="status">
          Loading…
        </p>
      ) : saved ? (
        <section className="ink-border mt-6 rounded-3xl bg-pastel-green p-6">
          <p className="font-mono text-sm uppercase tracking-widest text-ink-soft">Thanks, you&apos;re in</p>
          <p className="mt-2 text-3xl font-bold">{saved.name}</p>
          <p className="mt-1 text-lg">{saved.title}</p>
          <p className="mt-4">We&apos;ve got your pitch. The organisers will take it from here.</p>
        </section>
      ) : problem ? (
        <section className="ink-border mt-6 rounded-3xl bg-pastel-red p-6">
          <p className="text-xl font-bold">Pitches aren&apos;t open right now.</p>
          <p className="mt-2">{problem}</p>
        </section>
      ) : !open ? (
        <section className="ink-border mt-6 rounded-3xl bg-white p-6">
          <p className="text-xl font-bold">Entries are closed.</p>
          <p className="mt-2 text-ink-soft">Thanks for your interest. Catch an organiser if you still want to pitch.</p>
        </section>
      ) : (
        <>
          <p className="mt-4 text-lg text-ink-soft">Tell us what you&apos;d talk about. The organisers will pick from the pitches.</p>
          <form onSubmit={submit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="name" className="font-bold">
                Your name
              </label>
              <input
                id="name"
                required
                autoComplete="name"
                maxLength={LIMITS.name}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="title" className="font-bold">
                Talk title
              </label>
              <input
                id="title"
                required
                maxLength={LIMITS.title}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="pitch" className="font-bold">
                Your pitch
              </label>
              <textarea
                id="pitch"
                required
                rows={4}
                maxLength={LIMITS.pitch}
                value={form.pitch}
                onChange={(e) => setForm({ ...form, pitch: e.target.value })}
                className={field}
              />
              <p className="mt-1 text-sm text-ink-soft">Two or three sentences is enough.</p>
            </div>
            {error && (
              <p role="alert" className="font-bold text-red">
                {error}
              </p>
            )}
            <button disabled={busy} className={button}>
              {busy ? "Sending…" : "Send my pitch"}
            </button>
          </form>
          <p className="mt-6 text-sm text-ink-soft">
            Your name and talk title are shown on the big screen. Only the organisers see your pitch.{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              Privacy
            </Link>
            .
          </p>
        </>
      )}
    </main>
  );
}
