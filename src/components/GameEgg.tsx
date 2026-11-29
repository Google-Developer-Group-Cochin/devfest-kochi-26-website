"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { KochiArt } from "./KochiArt";

/** A second way aboard: the 404 page's own words about the ferry. */
export function FerrySign({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => dispatchEvent(new Event("gik:board"))} className={`cursor-pointer ${className}`}>
      {children}
    </button>
  );
}

/* The site's easter egg, on the 404 page: board the ferry to play Glitch in Kochi. The game is its own
   page, /game (src/game), framed here full screen; its own "Back to site" buttons ask us to close it. */
export default function GameEgg() {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const lenis = useLenis();
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const board = () => setPlaying(true);
    addEventListener("gik:board", board);
    return () => removeEventListener("gik:board", board);
  }, []);

  useEffect(() => {
    if (!playing) return;
    dialog.current?.showModal();
    lenis?.stop();
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "gik:close") dialog.current?.close();
    };
    // A history entry of our own, so a phone's back button closes the game instead of leaving the page.
    if (!history.state?.gik) history.pushState({ gik: true }, "");
    const onBack = () => dialog.current?.close();
    addEventListener("message", onMessage);
    addEventListener("popstate", onBack);
    return () => {
      removeEventListener("message", onMessage);
      removeEventListener("popstate", onBack);
    };
  }, [playing, lenis]);

  return (
    <>
      <button type="button" aria-label="Board the ferry" onClick={() => setPlaying(true)} className="block h-full cursor-pointer transition-transform active:scale-95">
        {/* The hint that there is something to board: every few seconds the ferry glitches out. */}
        <span className="ferry-glitch block h-full">
          <KochiArt id="ferry" crop={[0, 0, 1, 0.9]} className="h-full w-auto" />
        </span>
      </button>

      {/* Unmounted when closed, so the game's loop and music stop. */}
      {playing && (
        <dialog
          ref={dialog}
          aria-label="Glitch in Kochi"
          data-lenis-prevent
          onClose={() => {
            lenis?.start();
            setPlaying(false);
            setLoaded(false);
            if (history.state?.gik) history.back();
          }}
          className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#0b0812] p-0"
        >
          {/* First in the dialog, so it has the focus (and Escape works) while the game is still loading. */}
          {!loaded && (
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 font-mono text-paper">
              <p role="status">Boarding the ferry…</p>
              <button type="button" onClick={() => dialog.current?.close()} className="underline underline-offset-4">
                Cancel
              </button>
            </div>
          )}
          <iframe
            ref={frame}
            src="/game"
            title="Glitch in Kochi game"
            allow="fullscreen"
            // Keyboard play needs the focus inside the frame.
            onLoad={() => {
              setLoaded(true);
              frame.current?.contentWindow?.focus();
            }}
            className={`block size-full border-0 ${loaded ? "" : "invisible"}`}
          />
        </dialog>
      )}
    </>
  );
}
