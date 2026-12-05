"use client";

import { useEffect } from "react";
import { startGame } from "./engine";
import { scoreRun } from "./score.mjs";
import "./game.css";

export type GameFonts = { mono: string };

let started = false;

/**
 * Glitch in Kochi, on /game and the public /glitch page. React renders the game's elements once; engine.js then finds
 * them by id and runs everything itself (it never asks React to re-render, so this component has no state).
 */
export default function GameScreen({ fonts, className, standalone = false }: { fonts: GameFonts; className: string; standalone?: boolean }) {
  useEffect(() => {
    // Once per page load: the game can't be stopped and started again, and development mode runs effects twice.
    if (started) return;
    started = true;
    startGame({ scoreRun, fonts, standalone });
  }, [fonts, standalone]);

  return (
    // data-lenis-prevent: the site's smooth scrolling leaves the game alone (the leaderboard list scrolls by itself).
    <div id="gik" className={className} data-lenis-prevent data-standalone={standalone ? "" : undefined}>
      <div id="rotate"><div>Rotate your phone<br /><span style={{ color: "#FBBC04" }}>↻</span><br /><small style={{ opacity: ".7" }}>Glitch in Kochi plays in landscape</small><br /><button type="button" id="fsBtn">⛶ Play fullscreen</button><button type="button" data-exit="">✕ Back to site</button></div></div>
      <div id="wrap">
        <canvas id="c" width="480" height="270" />
      
        <div id="hud">
          <div className="lv"><span className="num" id="hNum">01 / 06</span><div><b id="hName">Fort Kochi Shore</b><small className="ml" id="hMl">ഫോർട്ട് കൊച്ചി</small></div></div>
          <div className="stats">
            <span className="stat" id="stScore" title="Points"><span>★</span><span id="hScore">0</span></span>
            <span className="stat" title="Banana chips"><svg viewBox="0 0 8 8" shapeRendering="crispEdges"><rect x="2" y="1" width="4" height="6" fill="#f2c94c"/><rect x="1" y="2" width="6" height="4" fill="#f2c94c"/><rect x="3" y="3" width="2" height="2" fill="#c9962a"/></svg><span id="hChips">0</span></span>
            <span className="stat" title="Gemma gems"><svg viewBox="0 0 8 8" shapeRendering="crispEdges"><rect x="3" y="0" width="2" height="1" fill="#9cc0ff"/><rect x="2" y="1" width="4" height="1" fill="#6fa0ff"/><rect x="1" y="2" width="6" height="2" fill="#4f8cff"/><rect x="2" y="4" width="4" height="1" fill="#3a6fe0"/><rect x="3" y="5" width="2" height="2" fill="#2b55b8"/></svg><span id="hGems">0/3</span></span>
            <span className="stat" title="Deaths"><svg viewBox="0 0 8 8" shapeRendering="crispEdges"><rect x="1" y="1" width="6" height="5" fill="#e8dccb"/><rect x="2" y="3" width="1" height="1" fill="#1a1020"/><rect x="5" y="3" width="1" height="1" fill="#1a1020"/><rect x="2" y="6" width="4" height="1" fill="#e8dccb"/></svg><span id="hDeaths">0</span></span>
            <span className="stat" title="Time"><svg viewBox="0 0 8 8" shapeRendering="crispEdges"><rect x="2" y="1" width="4" height="1" fill="#e8dccb"/><rect x="1" y="2" width="6" height="5" fill="#e8dccb"/><rect x="3" y="3" width="1" height="2" fill="#1a1020"/><rect x="4" y="4" width="1" height="1" fill="#1a1020"/></svg><span id="hTime">0:00</span></span>
            <button type="button" id="pauseBtn" aria-label="Pause">II</button>
          </div>
        </div>
      
        <div id="zban"><span className="mono" id="zbNum" /><b id="zbName" /><span className="ml" id="zbMl" /></div>
        <div id="kban"><span className="mono" id="kbTag" /><b id="kbName" /><span className="badge" id="kbBadge" /></div>
      
        <div id="bubble"><span className="who">KILI</span><span id="bubbleTxt" /></div>

        {/* The public /glitch page: Google sign-in is required before a ranked run, so this is the first screen there. */}
        <div id="gate" className={`panel dimbg${standalone ? " show" : ""}`}>
          <div className="signpop-card gate-card">
            <p className="nb-kicker">GLITCH IN KOCHI · MONSOON MODE</p>
            <h2 className="nb-title">Sign in to play</h2>
            <p className="gate-copy" id="gateMsg" role="status" aria-live="polite">Checking the leaderboard…</p>
            <div id="gateBtn" hidden />
            <p className="fine" id="gateFine">Posts under your Google first name. Organisers also see your name, email and run recording. Deleted 30 days after the board closes. <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
            <button type="button" className="nb-text" data-exit>← Back to DevFest Kochi</button>
          </div>
        </div>

        <div id="title" className={`panel${standalone ? "" : " show"}`}>
          <div className="kicker"><span className="gdots"><i style={{ background: "#4285F4" }} /><i style={{ background: "#EA4335" }} /><i style={{ background: "#FBBC04" }} /><i style={{ background: "#34A853" }} /></span>GDG COCHIN · DEVFEST KOCHI 2026</div>
          <h1 className="logo"><span className="l1">GLITCH</span><span className="l2">IN KOCHI</span></h1>
          <p className="sub"><span className="ml">കൊച്ചി</span> · Sun, 6 Dec · Jain University, Infopark</p>
          <p className="blurb">The keynote demo agent went rogue and scattered six Launch Keys across Kochi. Doors open at 9:30 AM. Get them back.</p>
          <div className="modes">
            <button type="button" className="mbtn" data-mode="chaya"><b>Chaya Mode</b><small>CHECKPOINTS · NO POINTS</small></button>
            <button type="button" className="mbtn hot" data-mode="monsoon"><b>Monsoon Mode</b><small>RANKED · DEATH RESETS THE STOP</small></button>
          </div>
          <button type="button" id="cont" style={{ display: "none" }}></button>
          <div className="ctl kb">← → MOVE · SPACE JUMP · SHIFT DASH · ↓+JUMP DROP · ESC PAUSE</div>
          <div className="ctl tc" id="ctlTouch">DRAG LEFT SIDE TO RUN · TAP JUMP (HOLD = HIGHER) · DRAG DOWN + JUMP TO DROP</div>
          <p className="prize" id="prize"></p>
          <div className="links"><button type="button" data-board="">🏆 Leaderboard</button><button type="button" className="tc" id="ctrlLink">🎮 Controls</button><button type="button" data-unposted="" id="unposted" hidden>▸ Post unposted score</button><button type="button" data-exit="">✕ Back to site</button></div>
          <div className="signin" id="signin" title="Optional: sign in once and ranked scores post by themselves" hidden />
          <div className="signpop" id="signpop" role="dialog" aria-modal="true" aria-labelledby="signpopTitle" hidden>
            <div className="signpop-card">
              <button type="button" className="signpop-x" id="signpopX" aria-label="Close">✕</button>
              <h2 className="signpop-title" id="signpopTitle">Join the leaderboard</h2>
              <div className="signpop-btn" id="signpopBtn" />
              <div className="fine signpop-fine" id="signpopFine" />
              <button type="button" className="signpop-no" id="signpopNo">Continue without signing in</button>
            </div>
          </div>
        </div>
      
        <div id="story" className="panel dimbg">
          <div className="card"><div className="tag" id="storyTag">PROLOGUE</div><p id="storyTxt" style={{ marginTop: "calc(var(--u)*5)" }}></p>
            <div className="next"><span id="storyPg">1 / 4</span><span className="blink">SPACE / TAP ▸</span></div></div>
        </div>
      
        <div id="cardP" className="panel dimbg"><div className="card" id="cardBody" /></div>
      
        <div id="pause" className="panel dimbg">
          <div className="nb">
            <p className="nb-kicker" id="pauseTag">Fort Kochi Shore · Chaya</p>
            <h2 className="nb-title">Paused</h2>
            <dl className="nb-stats" id="pauseStats" />
            <div className="nb-menu">
              <button type="button" className="pri" data-act="resume">
                <svg className="nb-ic" viewBox="0 0 10 10" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M2 1h2v1h2v1h2v1h1v2H8v1H6v1H4v1H2z"/></svg>
                Resume
              </button>
              <button type="button" data-act="retry">Retry checkpoint</button>
              <button type="button" data-act="restart">Restart this stop</button>
              <button type="button" data-act="sound" id="sndBtn">Sound: on</button>
              <button type="button" data-act="ctrl" id="ctrlBtn" className="tc">Controls: joystick</button>
              <button type="button" data-act="full">Fullscreen</button>
              <button type="button" data-act="quit">Quit to title</button>
              <button type="button" data-exit="">Back to site</button>
            </div>
          </div>
        </div>

        <div id="end" className="panel dimbg"><div className="nb" id="endBody" /></div>
        <div id="share" className="panel dimbg">
          <div className="nb">
            <div className="nb-cols">
              <img id="shareImg" alt="Preview of your challenge poster" />
              <div className="nb-send">
                <h3>Your challenge poster</h3>
                <div className="nb-sizes" role="group" aria-label="Poster size">
                  <button type="button" data-size="post" aria-pressed="true">Post</button>
                  <button type="button" data-size="story" aria-pressed="false">Story</button>
                </div>
                <p className="nb-caption" id="shareCaption" />
                <button type="button" className="nb-share" id="sendBtn">Share</button>
                <button type="button" className="nb-text" id="saveBtn" hidden>Download image</button>
                <button type="button" className="nb-text" id="shareBack">Back</button>
              </div>
            </div>
          </div>
        </div>
        <div id="ctrlP" className="panel dimbg" role="dialog" aria-labelledby="ctrlTitle">
          <div className="cp">
            <p className="nb-kicker">Touch controls</p>
            <h2 className="nb-title" id="ctrlTitle">How do you want to run?</h2>
            <div className="cp-opts">
              <button type="button" className="cp-opt" data-ctrl="stick">
                <span className="cp-art cp-stick" aria-hidden="true"><i /><i /></span>
                <b>Joystick</b><small>Drag anywhere on the left side</small>
              </button>
              <button type="button" className="cp-opt" data-ctrl="arrows">
                <span className="cp-art cp-arrows" aria-hidden="true"><i>▼</i><i>◀</i><i>▶</i></span>
                <b>Arrows</b><small>Hold ◀ ▶ · slide between them</small>
              </button>
            </div>
            <p className="cp-note">You can change this any time from the pause menu.</p>
          </div>
        </div>
        <div id="board" className="panel dimbg"><div className="card"><div className="tag" id="boardTag">MONSOON MODE</div><h3 style={{ marginTop: "calc(var(--u)*3)" }}>Leaderboard</h3><div id="boardScroll"><table id="boardList" /></div><div id="boardMe" hidden><b id="meRank" /><span><span id="meName" /><small id="meGap" /></span><i id="mePoints" /></div><div id="boardMsg" className="next" /><div className="boardEnd"><button type="button" className="nb-share" id="boardShare" hidden>Challenge friends</button><div className="links"><button type="button" id="boardBack">◂ Back</button></div></div></div></div>
      
        <div id="touch">
          <div id="stick"><div id="stBase" /><div id="stKnob" /><i className="d" data-k="d">▼</i><i className="l" data-k="l">◀</i><i className="r" data-k="r">▶</i><div id="stHint">◀ DRAG ▶</div></div>
          <button type="button" id="bX" className="hide" data-k="x">DASH</button>
          <button type="button" id="bJ" data-k="j">JUMP</button>
        </div>
      </div>    </div>
  );
}
