"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import "./winners-reveal.css";

/* The closing-session reveal: Glitch in Kochi's final board, then DevQuest's, on the projector. The organiser steps
   through it with → / Space (or a clicker) and ← to go back; H shows the host's notes, F goes full screen.
   Glitch data comes from /api/organiser (behind the organiser key); DevQuest's from its public /api/final, which only
   lists names once its board is frozen. */

/** Prizes per place, shown on the reveal when filled in. Empty: no prize line. */
const PRIZES = {
  glitch: ["", "", ""],
  devquest: ["", "", ""],
  /** What the rest of the Glitch top 10 who are at the venue get. Empty: not mentioned. */
  glitchTop10: "",
};
const DEVQUEST = "https://devquest.devfestkochi.in";
/** How long a called winner has to come up before the prize can pass to the next rank. */
const CLAIM_SECONDS = 120;

type GPlayer = { rank: number; name: string; account: string; email: string; score: number; time: number; gems: number };
type GData = { closesAt: string; players: GPlayer[]; count?: number; stats?: { totals?: Record<string, number> } };
type DPlayer = { name: string; points: number; unlocked: number };
type DData = {
  frozen: boolean;
  freezeAt: number;
  count: number;
  products: number;
  top: DPlayer[];
  totals: { found: number; duels: number; spotted: number };
  tiers: { id: string; name: string; need: number; count: number }[];
};

const GC = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
const DC = ["#4285f4", "#ea4335", "#34a853", "#f9ab00"];
const num = (n: number) => Math.round(n).toLocaleString("en-IN");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const initials = (s: string) => s.trim().split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase() || "?";
const upper = (s: string) => s.toUpperCase();
const kochiTime = (ms: number) => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).toUpperCase();

/** The share poster's scattered squares, the same on every render. */
function squaresFor(seed: number) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 70 }, (_, i) => {
    const z = 8 + Math.floor(r() * 3) * 6;
    return { left: `${(r() * 100).toFixed(1)}%`, top: `${(r() * 100).toFixed(1)}%`, width: z, height: z, background: GC[i % 4] };
  });
}

function Confetti({ seed }: { seed: number }) {
  const squares = useMemo(() => squaresFor(seed), [seed]);
  return <div className="confetti">{squares.map((style, i) => <i key={i} style={style} />)}</div>;
}

function GikBack({ seed }: { seed: number }) {
  return (
    <>
      <div className="rays" />
      <Confetti seed={seed} />
    </>
  );
}

/** A name that glitches through random letters before it locks in, one letter at a time. */
function Scramble({ text }: { text: string }) {
  const [shown, setShown] = useState(text.replace(/\S/g, "#"));
  const [done, setDone] = useState(false);
  useEffect(() => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let frame = 0;
    const t = setInterval(() => {
      frame++;
      const lock = Math.floor(frame / 3);
      setShown([...text].map((c, i) => (c === " " || i < lock ? c : chars[Math.floor(Math.random() * chars.length)])).join(""));
      if (lock >= text.length) {
        clearInterval(t);
        setDone(true);
      }
    }, 55);
    return () => clearInterval(t);
  }, [text]);
  return <span className={done ? "" : "glitchy"}>{shown}</span>;
}

function DqTop({ pill, live }: { pill: string; live?: boolean }) {
  return (
    <div className="top">
      <img src="/brand/devfest-kochi.svg" alt="DevFest Kochi" />
      <b>DevQuest</b>
      <span className={`pill${live ? " live" : ""}`}>{pill}</span>
    </div>
  );
}

const Dots = ({ top }: { top: number }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center" }}>
    <span className="dots">{DC.map((c) => <i key={c} style={{ background: c }} />)}</span>
  </div>
);

type Scene = { id: string; title: string; subs: number; render: (sub: number) => ReactNode; host: { say: string; do: string[]; warn?: string; extra?: ReactNode } };

export default function WinnersReveal({ className }: { className: string }) {
  const [key, setKey] = useState("");
  const [gik, setGik] = useState<GData | null>(null);
  const [dq, setDq] = useState<DData | null>(null);
  const [dqError, setDqError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [at, setAt] = useState({ scene: 0, sub: 0 });
  const [host, setHost] = useState(false);
  const [hint, setHint] = useState(true);
  const [now, setNow] = useState(0);
  const [onStage, setOnStage] = useState<number[]>([]);
  const [passed, setPassed] = useState<number[]>([]);
  const [called, setCalled] = useState<Record<number, number>>({});
  const [scale, setScale] = useState(0.5);
  const dqBase = useRef(DEVQUEST);
  const fetchedAfterFreeze = useRef(false);

  const loadGik = useCallback(async (k: string) => {
    const res = await fetch("/api/organiser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: k }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Couldn't load the Glitch in Kochi board.");
    setGik(data as GData);
  }, []);

  const loadDq = useCallback(async () => {
    try {
      const res = await fetch(`${dqBase.current}/api/final`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setDq((await res.json()) as DData);
      setDqError("");
    } catch {
      setDqError("DevQuest didn't answer. Its scenes show what was loaded last.");
    }
  }, []);

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await Promise.all([loadGik(key), loadDq()]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // ?dq= points at another DevQuest server (a local one, for testing).
  useEffect(() => {
    const dqParam = new URLSearchParams(location.search).get("dq");
    if (dqParam) dqBase.current = dqParam.replace(/\/$/, "");
  }, []);

  // Both boards are fetched again every 30 s while the reveal is open, so it shows the final numbers once they close.
  useEffect(() => {
    if (!gik) return;
    const t = setInterval(() => {
      loadGik(key).catch(() => {});
      loadDq();
    }, 30_000);
    return () => clearInterval(t);
  }, [gik, key, loadGik, loadDq]);

  // The clock for the DevQuest countdown and the claim timers.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  // DevQuest freezes itself at its time: fetch the frozen board as soon as the countdown reaches it.
  useEffect(() => {
    if (!dq || dq.frozen || !now || now < dq.freezeAt || fetchedAfterFreeze.current) return;
    fetchedAfterFreeze.current = true;
    // Not cleared when the clock ticks again: that would cancel it, and it runs only once.
    setTimeout(loadDq, 1500);
  }, [dq, now, loadDq]);

  useEffect(() => {
    const fit = () => setScale(Math.min(innerWidth / 1600, innerHeight / 900));
    fit();
    addEventListener("resize", fit);
    const t = setTimeout(() => setHint(false), 6000);
    return () => {
      removeEventListener("resize", fit);
      clearTimeout(t);
    };
  }, []);

  /* ---------------- the scenes, built from the data ---------------- */
  const g = useMemo(() => gik?.players ?? [], [gik]);
  const d = useMemo(() => dq?.top ?? [], [dq]);
  const gClosed = gik ? Date.parse(gik.closesAt) : 0;
  const gOpen = !!gik && now > 0 && now < gClosed;
  const dqLeft = dq && now ? Math.max(0, Math.ceil((dq.freezeAt - now) / 1000)) : 0;

  const scenes: Scene[] = useMemo(() => {
    if (!gik) return [];
    const list: Scene[] = [];
    const gRest = g.slice(3, 10);
    const dRest = d.slice(3, 10);
    const totals = gik.stats?.totals ?? {};

    list.push({
      id: "open",
      title: "Opening card",
      subs: 0,
      host: { say: "Two games ran at DevFest Kochi this year: one hidden on our website, and one all over this hall. Let's see who won.", do: ["Both boards close at 4:30 PM. Glitch in Kochi first, while DevQuest players finish their last scans."] },
      render: () => (
        <div className="rv-scene split">
          <div className="half gik">
            <GikBack seed={11} />
            <div className="T white" style={{ top: 150, fontSize: 80 }}>GLITCH IN</div>
            <div className="T white" style={{ top: 250, fontSize: 80 }}>KOCHI</div>
            <div className="T pink" style={{ top: 370, fontSize: 44 }}>THE HIDDEN ONE · ONLINE</div>
            <div className="floor" style={{ height: 250 }} />
            <div className="T" style={{ top: 690, fontSize: 52, color: "var(--yel)" }}>{num(gik.count ?? g.length)} PLAYERS</div>
            {totals.start ? <div className="T" style={{ top: 752, fontSize: 32, color: "#ffb38a" }}>{num(totals.start)} RUNS PLAYED</div> : null}
            <div className="strip" style={{ height: 70, gap: 70 }}><img src="/brand/gdg-kochi.svg" alt="GDG Kochi" style={{ height: 34 }} /><img className="df" src="/brand/devfest-kochi.svg" alt="DevFest Kochi" style={{ height: 30 }} /></div>
            <img className="spr" src="/reveal/ammu.svg" alt="" style={{ left: 330, bottom: 270, width: 140 }} />
            <img className="spr" src="/reveal/kili.svg" alt="" style={{ left: 560, top: 430, width: 110 }} />
            <img className="spr" src="/reveal/crab-right.svg" alt="" style={{ left: 60, bottom: 236, width: 170 }} />
          </div>
          <div className="half dq">
            <Dots top={150} />
            <h2 style={{ top: 205, fontSize: 110 }}>DevQuest</h2>
            <div style={{ position: "absolute", left: 0, right: 0, top: 350, textAlign: "center", fontSize: 30, color: "#5f6368" }}>The venue hunt · today</div>
            <div className="card" style={{ left: 140, right: 140, top: 470, height: 240, display: "flex", alignItems: "center", justifyContent: "center", gap: 28, fontSize: 26, color: "#5f6368" }}>
              <span style={{ fontFamily: "var(--gsc)", fontSize: 64, color: "#1e1e1e" }}>{dq?.products ?? 8}</span>
              <span>Google products<br />to unlock in the hall</span>
            </div>
          </div>
          <div className="vs">And the<br />winners<br />are…</div>
        </div>
      ),
    });

    list.push({
      id: "g-title",
      title: "Glitch: final board",
      subs: 0,
      host: {
        say: `Glitch in Kochi was hidden behind a ferry on our 404 page. ${num(gik.count ?? g.length)} of you found it and got on the board.`,
        do: ["Don't say or show the game's address: finding it is part of the game."],
      },
      render: () => (
        <div className="rv-scene gik">
          <GikBack seed={23} />
          <div className="T white" style={{ top: 70, fontSize: 96 }}>GLITCH IN KOCHI</div>
          <div className="T gold" style={{ top: 210, fontSize: 200 }}>FINAL BOARD</div>
          <div className="T pink" style={{ top: 450, fontSize: 56 }}>BOARD CLOSED · {kochiTime(gClosed)}</div>
          <div className="floor" style={{ height: 300 }} />
          <img className="spr" src="/reveal/ammu.svg" alt="" style={{ left: 1190, bottom: 316, width: 120 }} />
          <img className="spr" src="/reveal/kili.svg" alt="" style={{ left: 1340, top: 330, width: 100 }} />
          <img className="spr" src="/reveal/crab-right.svg" alt="" style={{ left: 80, bottom: 288, width: 220 }} />
          <img className="spr" src="/reveal/crab-left.svg" alt="" style={{ right: 90, bottom: 288, width: 200 }} />
          <div className="scorebox" style={{ bottom: 110 }}>
            <div className="big" style={{ fontSize: 64 }}>{num(gik.count ?? g.length)} ON THE BOARD</div>
            {totals.start ? <div className="meta">{num(totals.start)} RUNS PLAYED{totals.finish ? ` · ${num(totals.finish)} FINISHED` : ""}</div> : null}
          </div>
        </div>
      ),
    });

    if (gRest.length)
      list.push({
        id: "g-ranks",
        title: `Glitch: ranks ${gRest.length + 3} → 4`,
        subs: gRest.length,
        host: { say: `Ranks ${gRest.length + 3} to 4. If your name comes up and you're here, come to the help desk after.`, do: [`Each Next drops one row in, #${gRest.length + 3} first.`] },
        render: (sub) => (
          <div className="rv-scene gik">
            <GikBack seed={37} />
            <div className="T white" style={{ top: 60, fontSize: 80 }}>SO CLOSE…</div>
            <div className="board">
              <div className="ghead"><span>RANK</span><span>PLAYER</span><span>POINTS</span><span>TIME</span></div>
              {gRest.map((p, i) => (
                <div key={p.rank} className={`grow${gRest.length - 1 - i < sub ? " in" : ""}`}>
                  <span className="r">#{p.rank}</span>
                  <span className="n">{upper(p.name)}</span>
                  <span className="s">{num(p.score)}</span>
                  <span className="t">{clock(p.time)}</span>
                </div>
              ))}
            </div>
            {PRIZES.glitchTop10 && <div className="T pink" style={{ bottom: 26, fontSize: 40 }}>TOP 10 AT THE VENUE GET {upper(PRIZES.glitchTop10)} · HELP DESK</div>}
          </div>
        ),
      });

    for (const place of [3, 2, 1]) {
      const p = g[place - 1];
      if (!p) continue;
      const one = place === 1;
      const prize = PRIZES.glitch[place - 1];
      list.push({
        id: `g-${place}`,
        title: `Glitch: #${place}`,
        subs: 0,
        host: {
          say: one ? "And the first Glitch in Kochi champion is…" : place === 2 ? "Second place…" : "In third place…",
          do: ["The name glitches for about a second, then locks in.", one ? "After this, call all three up for the claim check." : "Let them stand up; the claim check comes after #1."],
          extra: <div className="who">Board name: {p.name}<br />Google account: {p.account}<br />{p.email}</div>,
        },
        render: () => (
          <div className="rv-scene gik">
            <GikBack seed={50 + place} />
            <div className="T white" style={{ top: 40, fontSize: 64 }}>GLITCH IN KOCHI</div>
            <div className="T gold" style={{ top: 120, fontSize: one ? 260 : 220 }}>#{place}</div>
            <div className="T white" style={{ top: one ? 390 : 360, fontSize: 150, ["--sh" as string]: "#ea4335" } as CSSProperties}><Scramble text={upper(p.name)} /></div>
            <div className="floor" style={{ height: 330 }} />
            <img className="spr" src="/reveal/ammu.svg" alt="" style={{ left: one ? 1230 : 1250, bottom: one ? 380 : 350, width: one ? 150 : 120 }} />
            <img className="spr" src="/reveal/kili.svg" alt="" style={{ left: 170, top: one ? 250 : 300, width: 120 }} />
            <img className="spr" src="/reveal/crab-right.svg" alt="" style={{ left: 60, bottom: 318, width: 200 }} />
            <div className="scorebox" style={{ top: 540 }}>
              <div className="big">{num(p.score)}</div>
              <div className="meta">POINTS · {clock(p.time)} · {p.gems} GEMS</div>
            </div>
            {prize ? <div className="banner" style={{ top: 785 }}><span>PRIZE: {upper(prize)}</span></div> : <div className="banner" style={{ top: 785 }}><span>COME TO THE STAGE!</span></div>}
          </div>
        ),
      });
    }

    if (g.length)
      list.push({
        id: "g-claim",
        title: "Glitch: claim on stage",
        subs: 0,
        host: {
          say: "Show us the leaderboard on your phone, signed in.",
          do: [
            "The winner opens the game's leaderboard: their own row is highlighted, signed in with Google.",
            "Check their Google account against the names below.",
            "Click a winner's row on the screen when they're on stage. If they don't come in 2 minutes, press Pass down and the next rank moves up.",
          ],
          extra: (
            <>
              <div className="who">{g.slice(0, 6).map((p) => <div key={p.rank}>#{p.rank} {p.name} · {p.account} · {p.email}</div>)}</div>
              <div className="bar">
                {claimants(g, passed).slice(0, 3).filter((p) => !onStage.includes(p.rank)).map((p) => (
                  <button key={p.rank} type="button" onClick={() => setPassed((x) => [...x, p.rank])}>Pass down #{p.rank}</button>
                ))}
                {passed.length > 0 && <button type="button" onClick={() => setPassed((x) => x.slice(0, -1))}>Undo pass</button>}
              </div>
            </>
          ),
        },
        render: () => {
          const winners = claimants(g, passed).slice(0, 3);
          const standby = claimants(g, passed)[3];
          return (
            <div className="rv-scene gik">
              <GikBack seed={71} />
              <div className="T white" style={{ top: 60, fontSize: 80, ["--sh" as string]: "#ea4335" } as CSSProperties}>SHOW YOUR PHONE</div>
              <div className="T pink" style={{ top: 160, fontSize: 44 }}>OPEN THE LEADERBOARD · YOUR ROW IS SIGNED IN AS YOU</div>
              <div className="claim">
                {winners.map((p) => {
                  const ok = onStage.includes(p.rank);
                  const since = called[p.rank] ?? now;
                  const left = Math.max(0, CLAIM_SECONDS - Math.floor((now - since) / 1000));
                  return (
                    <button key={p.rank} type="button" className="slot" onClick={() => setOnStage((x) => (ok ? x.filter((r) => r !== p.rank) : [...x, p.rank]))}>
                      <span className="n">#{p.rank}</span>
                      <span className="nm">{upper(p.name)}</span>
                      <span className={`state ${ok ? "ok" : "wait"}`}>{ok ? "ON STAGE" : `CALLING… ${clock(left)}`}</span>
                    </button>
                  );
                })}
                {standby && (
                  <div className="slot standby">
                    <span className="n">NEXT</span>
                    <span className="nm">#{standby.rank} {upper(standby.name)}</span>
                    <span className="state pass">ON STANDBY</span>
                  </div>
                )}
              </div>
              <div className="phone">
                <div style={{ color: "var(--yel)", fontSize: 20 }}>MONSOON MODE</div>
                <div style={{ fontSize: 34, margin: "8px 0 14px" }}>Leaderboard</div>
                {g.slice(0, 4).map((p) => <div key={p.rank} className="pr"><span>{p.rank} · {upper(p.name)}</span><span>{num(p.score)}</span></div>)}
                <div className="me"><span>YOUR ROW</span><span>YOU</span></div>
                <div style={{ fontSize: 24, color: "#cbb6ff", marginTop: 16, lineHeight: 1.4 }}>Signed in with Google</div>
              </div>
              <div className="T pink" style={{ bottom: 30, fontSize: 40 }}>NOT HERE IN 2 MINUTES? THE PRIZE MOVES TO THE NEXT RANK</div>
            </div>
          );
        },
      });

    const frozen = !!dq?.frozen;
    list.push({
      id: "d-freeze",
      title: "DevQuest: freeze",
      subs: 0,
      host: {
        say: frozen ? "DevQuest is closed. Let's see who won." : "DevQuest closes soon. Scan your last blueprint now!",
        do: [
          "DevQuest freezes itself at 4:30 PM: points stop changing on every phone.",
          "To close it earlier, open devquest.devfestkochi.in/admin → Freeze now.",
          "The names appear here once it's frozen.",
        ],
      },
      render: () => (
        <div className="rv-scene dq">
          <DqTop pill={frozen ? `FROZEN · ${dq ? kochiTime(dq.freezeAt) : ""}` : "● LIVE"} live={!frozen} />
          <h2 style={{ top: 170, fontSize: 64 }}>{frozen ? "Board frozen" : "Last chance to scan a blueprint"}</h2>
          <div className="countdown" style={{ color: frozen ? "#1e1e1e" : dqLeft <= 10 ? "#ea4335" : "#1e1e1e" }}>
            {frozen ? "FROZEN" : dq ? (dqLeft > 3600 ? kochiTime(dq.freezeAt) : clock(dqLeft)) : "–:––"}
          </div>
          {dq && (
            <div className="stats">
              <div className="stat"><b>{num(dq.count)}</b><span>players</span></div>
              <div className="stat"><b>{num(dq.totals.found)}</b><span>blueprints found</span></div>
              <div className="stat"><b>{num(dq.totals.duels)}</b><span>duels played</span></div>
              <div className="stat"><b>{num(dq.totals.spotted)}</b><span>people spotted</span></div>
            </div>
          )}
        </div>
      ),
    });

    if (frozen && dRest.length)
      list.push({
        id: "d-ranks",
        title: `DevQuest: ranks ${dRest.length + 3} → 4`,
        subs: dRest.length,
        host: { say: `Ranks ${dRest.length + 3} to 4 in DevQuest…`, do: [`Each Next drops one row in, #${dRest.length + 3} first.`] },
        render: (sub) => (
          <div className="rv-scene dq">
            <DqTop pill={`FROZEN · ${kochiTime(dq!.freezeAt)}`} />
            <h2 style={{ top: 130, fontSize: 56 }}>Almost on the podium</h2>
            <div className="card" style={{ left: 220, right: 220, top: 230, padding: "10px 0" }}>
              {dRest.map((p, i) => (
                <div key={i} className={`drow${dRest.length - 1 - i < sub ? " in" : ""}`}>
                  <span className="rk">#{i + 4}</span>
                  <span className="av" style={{ background: DC[(i + 3) % 4] }}>{initials(p.name)}</span>
                  <span className="n">{p.name}</span>
                  <span className="pr2">{p.unlocked}/{dq!.products} products</span>
                  <span className="pt">{num(p.points)}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      });

    if (frozen && d.length)
      list.push({
        id: "d-podium",
        title: "DevQuest: podium 3 · 2 · 1",
        subs: Math.min(3, d.length),
        host: { say: "Third… second… and your DevQuest champion!", do: ["Each Next lifts one place: #3, then #2, then #1.", "Winners come up and show the app: their name is on the Me tab."] },
        render: (sub) => {
          const shownFrom = Math.min(3, d.length) - sub + 1; // places >= this are revealed
          return (
            <div className="rv-scene dq">
              <DqTop pill={`FROZEN · ${kochiTime(dq!.freezeAt)}`} />
              <h2 style={{ top: 120, fontSize: 56 }}>{sub >= Math.min(3, d.length) ? `Your DevQuest champion: ${d[0].name}!` : "Your DevQuest champions"}</h2>
              <div className="podium">
                {([[1, 210], [0, 290], [2, 160]] as const).map(([i, h]) => {
                  const p = d[i];
                  if (!p) return <div key={i} />;
                  const prize = PRIZES.devquest[i];
                  return (
                    <div key={i} className={`pod${i + 1 >= shownFrom ? " in" : ""}`}>
                      <div className="avbig" style={{ background: DC[i] }}>{initials(p.name)}</div>
                      <div className="who">{i + 1 >= shownFrom ? p.name : "?"}</div>
                      <div className="pts">{num(p.points)} pts · {p.unlocked}/{dq!.products}</div>
                      {prize && <div className="gift">{prize}</div>}
                      <div className="blk" style={{ height: h, background: DC[i] }}>{i + 1}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      });

    if (dq?.tiers.length)
      list.push({
        id: "d-rewards",
        title: "DevQuest: everyone's rewards",
        subs: 0,
        host: { say: `Didn't make the podium? ${dq.tiers.map((t) => `Unlock ${t.need} products for the ${t.name}`).join(", ")}.`, do: ["Help Desk volunteers redeem from the player's Rewards tab with the staff PIN, one per person."] },
        render: () => (
          <div className="rv-scene dq">
            <DqTop pill="REWARDS OPEN" />
            <h2 style={{ top: 130, fontSize: 60 }}>Not on the podium? You still win.</h2>
            <div className="tiers">
              {dq.tiers.map((t, i) => (
                <div key={t.id} className="tier" style={{ ["--c" as string]: ["#34a853", "#fbbc04", "#4285f4"][i % 3] } as CSSProperties}>
                  <h3>{t.name}</h3>
                  <p>Unlocked {t.need} Google products</p>
                  <div className="n">{num(t.count)}<small>players qualify</small></div>
                </div>
              ))}
            </div>
            <div className="steps3"><div><b>1</b>Open DevQuest → Rewards</div><div><b>2</b>Show it at the Help Desk</div><div><b>3</b>A volunteer redeems it</div></div>
          </div>
        ),
      });

    if (g[0] || d[0])
      list.push({
        id: "finale",
        title: "Champions together",
        subs: 0,
        host: { say: "Give it up for all our winners!", do: ["All winners on stage for the photo.", "Leave this screen up during the photo."] },
        render: () => (
          <div className="rv-scene split">
            <div className="half gik">
              <GikBack seed={97} />
              <div className="T white" style={{ top: 70, fontSize: 56 }}>GLITCH IN KOCHI</div>
              <div className="T gold" style={{ top: 160, fontSize: 150 }}>#1</div>
              {g[0] && <div className="T white" style={{ top: 340, fontSize: 100, ["--sh" as string]: "#ea4335" } as CSSProperties}>{upper(g[0].name)}</div>}
              {g[0] && <div className="T" style={{ top: 460, fontSize: 48, color: "#ffb38a" }}>{num(g[0].score)} POINTS</div>}
              <div className="floor" style={{ height: 280 }} />
              <img className="spr" src="/reveal/ammu.svg" alt="" style={{ left: 600, bottom: 290, width: 110 }} />
              <img className="spr" src="/reveal/kili.svg" alt="" style={{ left: 110, top: 470, width: 100 }} />
              <div className="strip"><img src="/brand/gdg-kochi.svg" alt="GDG Kochi" /><img className="df" src="/brand/devfest-kochi.svg" alt="DevFest Kochi" /></div>
            </div>
            <div className="half dq">
              <Dots top={90} />
              <h2 style={{ top: 140, fontSize: 56 }}>DevQuest</h2>
              {d[0] && frozen ? (
                <>
                  <div className="avbig" style={{ position: "absolute", left: "50%", top: 250, transform: "translateX(-50%)", width: 150, height: 150, fontSize: 64, background: DC[0] }}>{initials(d[0].name)}</div>
                  <h2 style={{ top: 430, fontSize: 64 }}>{d[0].name}</h2>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center", fontFamily: "var(--gsc)", fontSize: 30, color: "#5f6368" }}>{num(d[0].points)} points · {d[0].unlocked} / {dq!.products} products</div>
                </>
              ) : (
                <div className="dqwait">The board isn&apos;t frozen yet</div>
              )}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center" }}>
                <span style={{ background: "#1e1e1e", color: "#f0f0f0", borderRadius: 999, padding: "16px 34px", fontSize: 28 }}>All winners on stage for the photo</span>
              </div>
            </div>
            <div className="vs">WELL<br />PLAYED</div>
          </div>
        ),
      });
    return list;
  }, [gik, dq, g, d, gClosed, dqLeft, now, onStage, passed, called]);

  const sceneCount = scenes.length;
  const go = useCallback(
    (dir: 1 | -1) =>
      setAt(({ scene, sub }) => {
        const cur = scenes[Math.min(scene, sceneCount - 1)];
        if (!cur) return { scene: 0, sub: 0 };
        if (dir === 1) {
          if (sub < cur.subs) return { scene, sub: sub + 1 };
          return scene + 1 < sceneCount ? { scene: scene + 1, sub: 0 } : { scene, sub };
        }
        if (sub > 0) return { scene, sub: sub - 1 };
        return scene > 0 ? { scene: scene - 1, sub: scenes[scene - 1].subs } : { scene, sub };
      }),
    [scenes, sceneCount],
  );

  useEffect(() => {
    if (!gik) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) {
        e.preventDefault();
        go(1);
      } else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        go(-1);
      } else if (e.key === "h" || e.key === "H") setHost((x) => !x);
      else if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [gik, go]);

  const index = Math.min(at.scene, Math.max(0, sceneCount - 1));
  const scene = scenes[index];
  const claimScene = scene?.id === "g-claim";

  // Start each winner's 2-minute timer when the claim screen first shows them.
  useEffect(() => {
    if (!claimScene) return;
    const waiting = claimants(g, passed).slice(0, 3).filter((p) => called[p.rank] === undefined);
    if (!waiting.length) return;
    const t = setTimeout(() => setCalled((c) => ({ ...c, ...Object.fromEntries(waiting.map((p) => [p.rank, Date.now()])) })), 0);
    return () => clearTimeout(t);
  }, [claimScene, g, passed, called]);

  if (!gik)
    return (
      <div className={`rv ${className}`}>
        <div className="rv-gate">
          <form onSubmit={unlock}>
            <h1>Winners reveal</h1>
            <p>For the projector at the closing session. Enter the organiser key. Then → or Space for next, ← for back, H for host notes, F for full screen.</p>
            <input type="password" required value={key} onChange={(e) => setKey(e.target.value)} placeholder="Organiser key" aria-label="Organiser key" autoFocus />
            <button type="submit" disabled={loading}>{loading ? "Loading…" : "Open the reveal"}</button>
            {error && <p className="err" role="alert">{error}</p>}
          </form>
        </div>
      </div>
    );

  const warn = [gOpen && `The Glitch board is still open until ${kochiTime(gClosed)}. Scores can still change.`, dqError].filter(Boolean).join(" ");
  return (
    <div className={`rv ${className}`} onClick={(e) => !(e.target as HTMLElement).closest("button,.rv-host") && go(1)}>
      <div className="rv-stage" style={{ transform: `translate(-50%,-50%) scale(${scale})` }}>{scene?.render(at.scene === index ? at.sub : 0)}</div>
      {host && scene && (
        <aside className="rv-host">
          <h2>{index + 1} / {sceneCount} · {scene.title}{scene.subs ? ` · ${at.sub}/${scene.subs}` : ""}</h2>
          {warn && <div className="warn">{warn}</div>}
          <h2>Host says</h2>
          <div className="say">{scene.host.say}</div>
          <h2>Organiser does</h2>
          <ol>{scene.host.do.map((x) => <li key={x}>{x}</li>)}</ol>
          {scene.host.extra}
          <h2>Jump to</h2>
          <div className="bar">
            {scenes.map((s, i) => (
              <button key={s.id} type="button" onClick={() => setAt({ scene: i, sub: 0 })} style={i === index ? { background: "#ffc20e", color: "#1e1e1e" } : undefined}>{s.title}</button>
            ))}
          </div>
        </aside>
      )}
      <div className={`rv-hint${hint ? "" : " off"}`}>→ next · ← back · H host notes · F full screen</div>
    </div>
  );
}

/** The top of the board, minus winners who didn't come up in time. */
function claimants(players: GPlayer[], passed: number[]) {
  return players.filter((p) => !passed.includes(p.rank));
}
