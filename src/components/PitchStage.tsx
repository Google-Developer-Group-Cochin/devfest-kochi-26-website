"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GdgLogo } from "./shapes";

type State = { open: boolean; count: number };

const POLL_MS = 5000;

/** The screen with the QR code to send a talk pitch, and how many have come in. */
export default function PitchStage({ url, qr }: { url: string; qr: string }) {
  const [state, setState] = useState<State | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const res = await fetch("/api/pitch", { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Couldn't reach the server.");
        if (alive) {
          setState(json as State);
          setProblem("");
        }
      } catch (error) {
        if (alive) setProblem((error as Error).message);
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  const count = state?.count ?? 0;
  const open = state?.open ?? true;

  return (
    <main id="main" className="font-any-script mx-auto flex min-h-svh max-w-6xl flex-col px-4 py-6 sm:px-8">
      <Link href="/" className="flex w-fit items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
        <GdgLogo className="h-6 w-auto" />
        DevFest Kochi
      </Link>

      <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
        <section>
          <p className="font-mono text-sm uppercase tracking-widest text-ink-soft">Pitch a talk</p>
          <h1 className="mt-2 text-[clamp(3rem,7vw,6.5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">Got a talk in you?</h1>
          <p className="mt-5 max-w-[34ch] text-xl text-ink-soft sm:text-2xl">Scan the code and tell us what you&apos;d talk about. One pitch gets the open lightning slot at 4:10 pm.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <span className={`ink-border rounded-full px-5 py-1.5 text-lg font-bold ${open && state ? "bg-pastel-green" : "bg-pastel-red"}`}>
              {!state ? "Not connected" : open ? "Pitches open" : "Pitches closed"}
            </span>
            <span className="text-lg text-ink-soft" aria-live="polite">
              <span className="text-3xl font-bold text-ink tabular-nums">{count}</span> {count === 1 ? "pitch" : "pitches"} so far
            </span>
          </div>
          {problem && (
            <p role="alert" className="ink-border mt-5 inline-block rounded-2xl bg-pastel-red px-4 py-2 font-bold">
              {problem}
            </p>
          )}
        </section>

        <section className="justify-self-center text-center">
          <div className="ink-border rounded-3xl bg-white p-4">
            <img src={qr} alt="QR code to send a talk pitch" className="h-64 w-64 sm:h-80 sm:w-80 xl:h-96 xl:w-96" />
          </div>
          <p className="mt-3 font-mono text-sm break-all text-ink-soft">{url.replace(/^https?:\/\//, "")}</p>
        </section>
      </div>
    </main>
  );
}
