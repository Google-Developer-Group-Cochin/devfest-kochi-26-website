import Link from "next/link";
import { event } from "@/content/site";
import { pageMeta } from "../page-meta";

export const metadata = pageMeta({
  title: "Privacy · DevFest Kochi 2026",
  description: "What the DevFest Kochi website, the Glitch in Kochi leaderboard and the talk draw collect, why, and for how long.",
  path: "/privacy",
});

const heading = "mt-10 text-2xl font-bold tracking-tight";
const list = "mt-3 list-disc space-y-2 pl-5";
const link = "underline underline-offset-4";

/** Keep this in step with what the code stores (src/lib/leaderboard.ts, src/lib/pitch.ts) and the note on the game's end screen. */
export default function Privacy() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-12 leading-relaxed">
      <Link href="/" className={link}>
        ← DevFest Kochi
      </Link>
      <h1 className="mt-6 text-4xl font-bold tracking-tight">Privacy</h1>
      <p className="mt-4">
        This website and the game on it, Glitch in Kochi, are run by GDG Cochin for DevFest Kochi 2026. Questions, or want your details removed?
        Write to{" "}
        <a href={`mailto:${event.email}`} className={link}>
          {event.email}
        </a>
        .
      </p>

      <h2 className={heading}>Playing the game</h2>
      <p className="mt-3">
        You don&apos;t need an account to play. Your saved game and settings stay in your browser. When a ranked (Monsoon) run starts, our server
        notes the time and gives the run a random number, kept for up to 30 days.
      </p>

      <h2 className={heading}>Posting to the leaderboard</h2>
      <p className="mt-3">Posting is optional. If you sign in with Google to post a score, we receive and store:</p>
      <ul className={list}>
        <li>your Google account&apos;s ID, name and email address;</li>
        <li>the name shown on the board, normally your Google first name;</li>
        <li>your score and run details: time, deaths, items collected and when you posted;</li>
        <li>a recording of the buttons pressed in your best run, used to check that the score is real;</li>
        <li>a random code, also kept in your browser, so the leaderboard can show your own place on that device.</li>
      </ul>
      <p className="mt-3">
        <strong>Public:</strong> your board name, score, time and deaths. <strong>Organisers only:</strong> your Google name, email and run details,
        used to check results and hand out gifts. We don&apos;t see your Google password, and we don&apos;t ask for access to anything else in your
        account.
      </p>
      <p className="mt-3">
        We don&apos;t sell this information or use it for advertising, and share it with no one beyond the services that run the site.
      </p>

      <h2 className={heading}>Pitching a talk</h2>
      <p className="mt-3">At the event, a QR code on the big screen opens a form for the talk draw. If you enter, we store:</p>
      <ul className={list}>
        <li>your name and your talk&apos;s title, which are shown on the big screen and on the wheel;</li>
        <li>your pitch, which only the organisers see;</li>
        <li>a random code, also kept in your browser, so a device can enter only once.</li>
      </ul>
      <p className="mt-3">
        Organisers can remove an entry, close the draw or clear it. Everything in the draw is deleted automatically 30 days after the last entry or spin.
      </p>

      <h2 className={heading}>How long we keep it</h2>
      <p className="mt-3">
        The leaderboard and everything stored with it is deleted automatically 30 days after the board closes. If organisers remove an entry, the
        account&apos;s ID is kept until then so it can&apos;t post again.
      </p>

      <h2 className={heading}>Services we use</h2>
      <ul className={list}>
        <li>Vercel hosts the site and keeps short-term server logs.</li>
        <li>Upstash stores the leaderboard and the talk draw.</li>
        <li>
          Google provides sign-in, under{" "}
          <a href="https://policies.google.com/privacy" className={link} target="_blank" rel="noopener">
            Google&apos;s privacy policy
          </a>
          .
        </li>
        <li>Google Analytics counts visits to the website and uses cookies. Your browser settings or a content blocker can turn it off.</li>
      </ul>
      <p className="mt-3">
        To stop abuse, the server counts requests using a scrambled (hashed) form of your internet address, which expires within a day. The same scrambled address feeds an estimate of how many different people played; the estimate can&apos;t be turned back into addresses and is deleted with the leaderboard.
      </p>
    </main>
  );
}
