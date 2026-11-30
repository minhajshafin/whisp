import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./Landing.css";

const SAMPLE_WHISP = "cold brew is just coffee that respects your time.";

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return true;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

function RevealBlock({ children, className = "" }) {
  const [ref, visible] = useReveal();
  return (
    <div
      ref={ref}
      className={`reveal-item ${visible ? "" : "is-pending"} ${className}`}
    >
      {children}
    </div>
  );
}

export default function Landing() {
  const [motionPaused, setMotionPaused] = useState(false);

  // Compose typing demo state
  const [composeRef, composeVisible] = useReveal();
  const [typedLength, setTypedLength] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return SAMPLE_WHISP.length;
    }
    return 0;
  });
  const [postedDone, setPostedDone] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return true;
    }
    return false;
  });

  // Heart interactive demo state
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(12);

  // Dark/light preview toggle
  const [previewDark, setPreviewDark] = useState(true);

  useEffect(() => {
    if (!composeVisible || postedDone) return;

    const timer = setInterval(() => {
      setTypedLength((prev) => {
        if (prev >= SAMPLE_WHISP.length) {
          clearInterval(timer);
          setPostedDone(true);
          return prev;
        }
        return prev + 1;
      });
    }, 45);

    return () => clearInterval(timer);
  }, [composeVisible, postedDone]);

  const replayTyping = () => {
    setPostedDone(false);
    setTypedLength(0);
  };

  const toggleHeart = () => {
    setLiked((prev) => {
      const next = !prev;
      setLikeCount((c) => (next ? c + 1 : c - 1));
      return next;
    });
  };

  return (
    <div className={`whisp-landing ${motionPaused ? "is-motion-paused" : ""}`}>
      <header>
        <div className="marquee-bar">
          <div className="marquee-viewport" aria-hidden="true">
            <div className="marquee-track">
              <span>✦ NO ALGORITHM</span>
              <span>✦ NO ADS</span>
              <span>✦ FRIENDS ONLY</span>
              <span>✦ JUST TEXT &amp; VIBES</span>
              <span>✦ NO DOOMSCROLL DESIGNED BY A GROWTH TEAM</span>
              <span>✦ NO ALGORITHM</span>
              <span>✦ NO ADS</span>
              <span>✦ FRIENDS ONLY</span>
              <span>✦ JUST TEXT &amp; VIBES</span>
              <span>✦ NO DOOMSCROLL DESIGNED BY A GROWTH TEAM</span>
            </div>
          </div>
          <button
            type="button"
            className="motion-toggle"
            onClick={() => setMotionPaused((p) => !p)}
          >
            {motionPaused ? "Play" : "Pause"}
          </button>
        </div>

        <nav className="landing-topbar" aria-label="Landing">
          <Link to="/" className="landing-brand">
            <span aria-hidden="true">🕊️</span>
            <span>WHISP</span>
          </Link>
          <div className="landing-nav-actions">
            <Link to="/login" className="nav-link-btn">
              Sign in
            </Link>
            <Link to="/register" className="nav-link-btn primary">
              Join
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* HERO */}
        <section className="landing-hero">
          <span className="sticker" aria-hidden="true" style={{ top: "14%", left: "10%" }}>
            💌
          </span>
          <span className="sticker alt" aria-hidden="true" style={{ top: "20%", right: "12%" }}>
            ✨
          </span>
          <span className="sticker" aria-hidden="true" style={{ bottom: "24%", left: "8%" }}>
            🕊️
          </span>
          <span className="sticker alt" aria-hidden="true" style={{ bottom: "16%", right: "9%" }}>
            💬
          </span>
          <span className="sticker" aria-hidden="true" style={{ top: "50%", left: "4%" }}>
            ☁️
          </span>
          <span className="sticker alt" aria-hidden="true" style={{ top: "60%", right: "5%" }}>
            💫
          </span>

          <h1 className="hero-title">WHISP</h1>
          <p className="hero-tag">
            a tiny, cozy microblog where short thoughts &amp; hot takes float by
            — just your inner circle, no drama{" "}
            <span aria-hidden="true">🕊️</span>
          </p>
          <div className="hero-cta-row">
            <Link className="hero-cta" to="/register">
              start whispering →
            </Link>
            <Link className="hero-cta secondary" to="/login">
              sign in
            </Link>
          </div>
          <div className="scroll-hint" aria-hidden="true">
            SCROLL, DON&apos;T DOOMSCROLL ↓
          </div>
        </section>

        {/* INTRO */}
        <section>
          <RevealBlock className="landing-wrap">
            <span className="kicker">so... what is it</span>
            <h2 className="sec-title">The internet, before it got weird</h2>
            <p className="sec-body">
              Whisp is what happens when a microblog decides to log off the
              outrage cycle. Post a short text whisper, see what your actual
              friends are whispering back, vote on hot takes, or chat in DMs —
              no followers race, no engagement algorithm.
            </p>
          </RevealBlock>
        </section>

        <div className="satire">
          <p>
            &quot;remember when apps didn&apos;t need a{" "}
            <span className="hi">quarterly roadmap</span> to justify their
            existence?&quot;
            <br />— someone, probably, before Whisp existed
          </p>
        </div>

        {/* FEATURE: COMPOSE */}
        <section className="sec-compose">
          <div className="landing-wrap" ref={composeRef}>
            <RevealBlock>
              <span className="kicker">feature 01</span>
              <h2 className="sec-title">Whisper it to your circle</h2>
              <p className="sec-body">
                Type a short thought in plain text. Hit post. Watch it land in
                your friends&apos; timeline like a paper airplane that actually
                reaches the right people.
              </p>

              <div className="compose-card">
                <div className="compose-top">
                  <div className="landing-avatar" aria-hidden="true">
                    🐣
                  </div>
                  <div>
                    <strong>you</strong>
                    <br />
                    <span style={{ fontSize: "11px", opacity: 0.7 }}>
                      about to overshare
                    </span>
                  </div>
                </div>
                <div className="compose-text">
                  {SAMPLE_WHISP.slice(0, typedLength)}
                  {!postedDone && (
                    <span className="caret" aria-hidden="true">
                      &nbsp;
                    </span>
                  )}
                </div>
                <div className="compose-actions">
                  <span style={{ fontSize: "11px", opacity: 0.7 }}>
                    280 chars, pure text
                  </span>
                  <button
                    type="button"
                    className="whisp-btn"
                    onClick={replayTyping}
                  >
                    {postedDone ? "replay" : "whisp it"}
                  </button>
                </div>
                {postedDone && (
                  <div className="posted-flag">
                    posted ✓ zero regrets (so far)
                  </div>
                )}
              </div>
            </RevealBlock>
          </div>
        </section>

        <div className="satire">
          <p>
            a website where posting doesn&apos;t require{" "}
            <span className="hi">a personal brand strategy</span>.
            groundbreaking, we know.
          </p>
        </div>

        {/* FEATURE: FRIENDS FEED */}
        <section className="sec-explore">
          <RevealBlock className="landing-wrap">
            <span className="kicker">feature 02</span>
            <h2 className="sec-title">Just your friends&apos; chaos</h2>
            <p className="sec-body">
              A strictly friend-only timeline — no random strangers, no viral
              chasing, just the people whose 3am thoughts are somehow more
              coherent than yours.
            </p>

            <div className="feed">
              <div className="feed-card">
                <div className="feed-head">
                  <span className="dot" aria-hidden="true" /> @mia_makes_tea ·
                  2m
                </div>
                just microwaved tea. i am become chaos, destroyer of etiquette.
              </div>
              <div className="feed-card">
                <div className="feed-head">
                  <span
                    className="dot"
                    aria-hidden="true"
                    style={{ background: "var(--blue)" }}
                  />{" "}
                  @rafi.codes · 9m
                </div>
                deployed on friday. living life on hard mode.
              </div>
              <div className="feed-card">
                <div className="feed-head">
                  <span
                    className="dot"
                    aria-hidden="true"
                    style={{ background: "var(--green)" }}
                  />{" "}
                  @nafeesa · 14m
                </div>
                whisp is the only app without ads screaming at me today.
                suspicious. love it.
              </div>
            </div>
          </RevealBlock>
        </section>

        <div className="satire">
          <p>
            a microblog with <span className="hi">no trending tab</span>{" "}
            screaming at you about a celebrity feud you didn&apos;t ask about
          </p>
        </div>

        {/* FEATURE: SOCIAL */}
        <section className="sec-social">
          <RevealBlock className="landing-wrap">
            <span className="kicker">feature 03</span>
            <h2 className="sec-title">Vote. Reply. Message.</h2>
            <p className="sec-body">
              Reddit-style points, nested replies, and real-time DMs exist
              because hanging out with your circle is fun — not because a
              dashboard somewhere needs engagement metrics.
            </p>

            <div className="social-card">
              <div className="feed-head">
                <span
                  className="dot"
                  aria-hidden="true"
                  style={{ background: "var(--purple)" }}
                />{" "}
                @you · just now
              </div>
              cold brew is just coffee that respects your time.
              <div className="social-row">
                <button
                  type="button"
                  className="heart-btn"
                  aria-pressed={liked}
                  onClick={toggleHeart}
                >
                  <span aria-hidden="true">{liked ? "❤️" : "🤍"}</span>
                  <span>{likeCount} points</span>
                </button>
                <span className="bubble">&quot;literally so real&quot;</span>
              </div>
            </div>
          </RevealBlock>
        </section>

        <div className="satire">
          <p>
            your worth is{" "}
            <span className="hi">not measured by a follower count</span>. good
            news: we don&apos;t even have followers.
          </p>
        </div>

        {/* DARK MODE PREVIEW */}
        <section className={`sec-dark ${previewDark ? "" : "preview-light"}`}>
          <RevealBlock className="landing-wrap">
            <span className="kicker">feature 04</span>
            <h2 className="sec-title">Dark mode. Obviously.</h2>
            <p className="sec-body">
              Your eyes deserve mercy, even if your sleep schedule has fully
              given up.
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={previewDark}
              aria-label="Toggle dark mode preview"
              className="toggle-wrap"
              onClick={() => setPreviewDark((d) => !d)}
            >
              <span className="toggle-knob" aria-hidden="true">
                {previewDark ? "🌙" : "☀️"}
              </span>
            </button>
          </RevealBlock>
        </section>

        {/* FINAL CTA */}
        <section className="sec-final">
          <RevealBlock className="landing-wrap">
            <h2 className="final-title">Go on. Whisp something.</h2>
            <p
              className="sec-body"
              style={{ marginLeft: "auto", marginRight: "auto" }}
            >
              Create an account, invite your inner circle, and keep it simple.
            </p>
            <Link className="final-cta" to="/register">
              create your account →
            </Link>
          </RevealBlock>
        </section>
      </main>

      <footer>
        made with <span aria-hidden="true">☕</span> and mild disdain for
        algorithms · <Link to="/login">sign in</Link> ·{" "}
        <Link to="/register">register</Link>
      </footer>
    </div>
  );
}
