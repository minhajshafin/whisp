import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Code2,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ThumbsUp,
  Type,
  Users,
} from "lucide-react";
import {
  StickerStarburst,
  StickerPaperPlane,
  StickerSpeechZap,
  StickerCircleSeal,
} from "@/components/landing/LandingArtwork";
import whispMascot from "@/assets/whisp-mascot.png";
import ThemeLabSection from "@/components/landing/ThemeLabSection";
import "./Landing.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

const BENTO_FEATURES = [
  {
    id: "text-only",
    num: "01",
    title: "Short & sweet. Just words.",
    desc: "No noisy videos, no endless photo reels, no pressure to look picture-perfect. Just quick thoughts that take seconds to read.",
    tone: "bento-mint bento-span-2",
    icon: Type,
  },
  {
    id: "friends-only",
    num: "02",
    title: "Strictly your circle.",
    desc: "Only friends you add can see your posts or reply. No random strangers, no awkward lurking, no public spotlight.",
    tone: "bento-sky bento-span-2",
    icon: Lock,
  },
  {
    id: "votes",
    num: "03",
    title: "Vote on hot takes",
    desc: "Give a thumbs-up to great takes, vote down the chaotic ones, and browse by newest or top whenever you feel like it.",
    tone: "bento-butter",
    icon: ThumbsUp,
  },
  {
    id: "threads",
    num: "04",
    title: "Actual conversations",
    desc: "Reply right inside a thread without losing track of who answered what.",
    tone: "bento-lavender",
    icon: Users,
  },
  {
    id: "realtime",
    num: "05",
    title: "Private chats that feel alive",
    desc: "Message friends one-on-one in real time, see who is around, catch live typing, and know when they have read it.",
    tone: "bento-ink bento-span-2",
    icon: MessageSquare,
  },
];

const STACK_CARDS = [
  {
    id: "ready",
    num: "01",
    kicker: "READY WHEN YOU ARE",
    kickerClass: "kicker-sky",
    toneClass: "stack-tone-cream",
    title: "Log off the noise. Whisp your friends.",
    desc: "Create your account, add your real circle, and share your first thought in under a minute.",
    primaryLabel: "Create your account",
    secondaryLabel: "Sign in",
  },
  {
    id: "private",
    num: "02",
    kicker: "STRICTLY YOUR CIRCLE",
    kickerClass: "kicker-butter",
    toneClass: "stack-tone-mint",
    title: "Built for 5 real friends, not 5,000 strangers.",
    desc: "Only people you add can read, upvote, or reply inside your threads. Zero algorithms, zero public clout.",
    primaryLabel: "Start your circle",
    secondaryLabel: "Sign in",
  },
  {
    id: "realtime",
    num: "03",
    kicker: "REAL-TIME HANGOUT",
    kickerClass: "kicker-coral",
    toneClass: "stack-tone-sky",
    title: "Private chats that feel like the same couch.",
    desc: "See who is online right now, watch friends type in the moment, and get clean Seen receipts.",
    primaryLabel: "Join Whisp free",
    secondaryLabel: "Sign in",
  },
];

const STACK_SLOTS = [
  { x: 0, y: 0, rotation: 0, scale: 1, zIndex: 3 },
  { x: 14, y: 12, rotation: 2.4, scale: 0.965, zIndex: 2 },
  { x: -14, y: 22, rotation: -2.8, scale: 0.93, zIndex: 1 },
];

export default function Landing() {
  const [dmReplySent, setDmReplySent] = useState(false);
  const [heroLiked, setHeroLiked] = useState(false);
  const [stackIndex, setStackIndex] = useState(0);

  const rootRef = useRef(null);
  const progressBarRef = useRef(null);
  const lenisRef = useRef(null);
  const heroStageRef = useRef(null);
  const stackDeckRef = useRef(null);
  const hasMountedStackRef = useRef(false);
  const stackDealtRef = useRef(false);

  // Lenis smooth scroll + GSAP ScrollTrigger sync (respecting prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersNoMotion = window.matchMedia(
      "(prefers-reduced-motion: no-preference)"
    ).matches;
    if (!prefersNoMotion) return;

    const lenis = new Lenis({
      lerp: 0.14,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Fallback scroll progress bar listener only when CSS scroll() timeline is unsupported
  useEffect(() => {
    const prefersNoMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    if (!prefersNoMotion) return;

    const supportsScrollTimeline =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("animation-timeline", "scroll()");
    if (supportsScrollTimeline) return;

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        scrollable > 0
          ? Math.min(1, Math.max(0, window.scrollY / scrollable))
          : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // GSAP Entrance Choreography & Jitter-Free Section Transitions
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Imperative active-pill toggle so scroll never triggers React re-renders
      const setNavActive = (activeId) => {
        const pills = rootRef.current?.querySelectorAll(".anchor-pill");
        if (!pills) return;
        pills.forEach((pill) => {
          const href = pill.getAttribute("href");
          pill.classList.toggle("is-active", href === `#${activeId}`);
        });
      };

      const roomIds = ["features", "realtime", "theme-lab"];
      roomIds.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 48%",
          end: "bottom 48%",
          onEnter: () => setNavActive(id),
          onEnterBack: () => setNavActive(id),
        });
      });

      ScrollTrigger.create({
        trigger: ".room-hero",
        start: "top 40%",
        end: "bottom 40%",
        onEnter: () => setNavActive(""),
        onEnterBack: () => setNavActive(""),
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Hero Entrance Choreography
        const heroTl = gsap.timeline({
          defaults: { ease: "expo.out", force3D: true },
        });

        heroTl
          .from(".eyebrow-chip", {
            y: -18,
            opacity: 0,
            rotation: -6,
            duration: 0.55,
            stagger: 0.07,
          })
          .from(
            ".hero-line-inner",
            {
              yPercent: 115,
              duration: 0.85,
              stagger: 0.1,
            },
            "-=0.32"
          )
          .from(
            ".hero-word-block",
            {
              scale: 0.72,
              y: 28,
              opacity: 0,
              rotation: (i) => (i === 0 ? -8 : 8),
              duration: 0.7,
              ease: "back.out(1.7)",
              stagger: 0.1,
            },
            "-=0.5"
          )
          .from(
            ".hero-sub, .hero-cta-row",
            {
              y: 22,
              opacity: 0,
              duration: 0.65,
              stagger: 0.08,
            },
            "-=0.45"
          )
          .from(
            ".hero-back-card, .hero-main-card, .live-typing-chip",
            {
              y: 46,
              opacity: 0,
              scale: 0.92,
              duration: 0.75,
              stagger: 0.1,
              ease: "back.out(1.4)",
            },
            "-=0.55"
          )
          .from(
            ".hero-sticker",
            {
              scale: 0,
              rotation: -25,
              opacity: 0,
              duration: 0.65,
              stagger: 0.08,
              ease: "back.out(2)",
            },
            "-=0.5"
          );

        // 2. Room 2: Bento Grid — Kinetic Headline + Neo-Brutalist Card Deal
        const bentoTl = gsap.timeline({
          defaults: { force3D: true },
          scrollTrigger: {
            trigger: ".room-bento",
            start: "top 78%",
            once: true,
          },
        });

        bentoTl
          .from(".room-bento .kicker-tag", {
            scale: 0.72,
            rotation: -6,
            opacity: 0,
            duration: 0.5,
            ease: "back.out(1.8)",
          })
          .from(
            ".room-bento .sec-title-inner",
            {
              yPercent: 115,
              duration: 0.75,
              ease: "expo.out",
            },
            "-=0.3"
          )
          .from(
            ".room-bento .sec-body",
            {
              y: 24,
              opacity: 0,
              duration: 0.65,
              ease: "expo.out",
            },
            "-=0.5"
          )
          .from(
            ".bento-card",
            {
              y: 76,
              x: (i) => (i % 2 === 0 ? -28 : 28),
              rotation: (i) => (i % 2 === 0 ? -4.5 : 4.5),
              scale: 0.9,
              opacity: 0,
              duration: 0.78,
              stagger: 0.08,
              ease: "expo.out",
              clearProps: "transform",
            },
            "-=0.4"
          )
          .from(
            ".bento-icon-box",
            {
              scale: 0.4,
              rotation: -24,
              opacity: 0,
              duration: 0.5,
              stagger: 0.07,
              ease: "back.out(2.2)",
              clearProps: "transform",
            },
            "-=0.55"
          );

        // 3. Room 3: Realtime DMs — Pop-Open Chat + Message Sequence + Stamp Card
        const dmTl = gsap.timeline({
          defaults: { force3D: true },
          scrollTrigger: {
            trigger: ".room-realtime",
            start: "top 74%",
            once: true,
          },
        });

        dmTl
          .from(".realtime-copy > *", {
            y: 34,
            opacity: 0,
            duration: 0.65,
            stagger: 0.09,
            ease: "expo.out",
          })
          .from(
            ".dm-window",
            {
              y: 52,
              scale: 0.92,
              rotation: 1.5,
              opacity: 0,
              duration: 0.75,
              ease: "back.out(1.4)",
              clearProps: "transform",
            },
            "-=0.45"
          )
          .from(
            ".dm-bubble.is-incoming, .dm-typing-row",
            {
              y: 16,
              scale: 0.94,
              opacity: 0,
              duration: 0.5,
              stagger: 0.14,
              ease: "back.out(1.6)",
              clearProps: "transform",
            },
            "-=0.35"
          )
          .from(
            ".notif-overlap-card",
            {
              x: 34,
              y: -14,
              scale: 0.82,
              rotation: 5,
              opacity: 0,
              duration: 0.6,
              ease: "back.out(1.8)",
            },
            "-=0.3"
          );

        // 5. Room 5: Theme Lab — Crisp Spotlight Elevation + Device Tilt
        const themeTl = gsap.timeline({
          defaults: { force3D: true },
          scrollTrigger: {
            trigger: ".room-theme-lab",
            start: "top 75%",
            once: true,
          },
        });

        themeTl
          .from(".theme-lab-card", {
            y: 56,
            scale: 0.94,
            opacity: 0,
            duration: 0.8,
            ease: "expo.out",
            clearProps: "transform",
          })
          .from(
            ".preview-device-frame",
            {
              x: 34,
              rotation: 2.5,
              opacity: 0,
              duration: 0.65,
              ease: "back.out(1.5)",
              clearProps: "transform",
            },
            "-=0.48"
          );

        // 6. Room 6: Final Section — Card Stack Deal + Corner Stickers
        const cards = gsap.utils.toArray(".stack-card", stackDeckRef.current);
        if (cards.length) {
          const stackTl = gsap.timeline({
            defaults: { force3D: true },
            scrollTrigger: {
              trigger: ".room-final",
              start: "top 78%",
              once: true,
              onEnter: () => {
                stackDealtRef.current = true;
              },
            },
          });

          stackTl
            .from(cards, {
              y: 72,
              x: 0,
              rotation: 0,
              scale: 0.88,
              opacity: 0,
              duration: 0.78,
              stagger: 0.1,
              ease: "expo.out",
            })
            .from(
              ".final-sticker",
              {
                scale: 0,
                rotation: (i) => (i === 0 ? -30 : 30),
                opacity: 0,
                duration: 0.55,
                stagger: 0.1,
                ease: "back.out(2)",
              },
              "-=0.4"
            );
        }
      });

      // Desktop pointer parallax on hero collage
      mm.add(
        "(prefers-reduced-motion: no-preference) and (pointer: fine)",
        () => {
          const stage = heroStageRef.current;
          if (!stage) return;

          const layers = Array.from(
            stage.querySelectorAll("[data-parallax-depth]")
          );
          const setters = layers.map((el) => ({
            depth: Number(el.getAttribute("data-parallax-depth") || "12"),
            xTo: gsap.quickTo(el, "x", { duration: 0.55, ease: "power3.out" }),
            yTo: gsap.quickTo(el, "y", { duration: 0.55, ease: "power3.out" }),
          }));

          const onMove = (e) => {
            const rect = stage.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setters.forEach(({ depth, xTo, yTo }) => {
              xTo(nx * depth);
              yTo(ny * depth);
            });
          };

          const onLeave = () => {
            setters.forEach(({ xTo, yTo }) => {
              xTo(0);
              yTo(0);
            });
          };

          stage.addEventListener("pointermove", onMove);
          stage.addEventListener("pointerleave", onLeave);
          return () => {
            stage.removeEventListener("pointermove", onMove);
            stage.removeEventListener("pointerleave", onLeave);
          };
        }
      );

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  // Interactive Card Stack Shuffle Animation when user clicks cards / deck buttons
  useGSAP(
    () => {
      if (!hasMountedStackRef.current) {
        hasMountedStackRef.current = true;
        return;
      }

      const cards = gsap.utils.toArray(".stack-card", stackDeckRef.current);
      if (!cards.length) return;

      const prefersNoMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      cards.forEach((card, idx) => {
        const rel = (idx - stackIndex + STACK_CARDS.length) % STACK_CARDS.length;
        const slot = STACK_SLOTS[rel];
        if (prefersNoMotion) {
          gsap.set(card, {
            x: slot.x,
            y: slot.y,
            rotation: slot.rotation,
            scale: slot.scale,
            zIndex: slot.zIndex,
          });
        } else {
          gsap.to(card, {
            x: slot.x,
            y: slot.y,
            rotation: slot.rotation,
            scale: slot.scale,
            zIndex: slot.zIndex,
            duration: 0.52,
            ease: "back.out(1.45)",
            force3D: true,
            overwrite: "auto",
          });
        }
      });
    },
    { scope: stackDeckRef, dependencies: [stackIndex] }
  );

  const handleAnchorClick = (e, targetId) => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    e.preventDefault();
    lenis.scrollTo(targetId, { offset: -70 });
  };

  const cycleStack = () => {
    setStackIndex((prev) => (prev + 1) % STACK_CARDS.length);
  };

  return (
    <div ref={rootRef} id="top" className="whisp-landing">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div
        ref={progressBarRef}
        className="scroll-progress-bar"
        aria-hidden="true"
      />

      {/* HEADER: Sticky Dark Navigation */}
      <header className="landing-header">
        <div className="landing-nav-shell">
          <nav className="landing-topbar" aria-label="Landing">
            <Link to="/" className="landing-brand">
              <img
                src={whispMascot}
                alt=""
                width={38}
                height={38}
                className="landing-brand-mascot"
              />
              <span>WHISP</span>
            </Link>

            <div className="landing-anchor-links">
              <a
                href="#features"
                className="anchor-pill"
                onClick={(e) => handleAnchorClick(e, "#features")}
              >
                Why Whisp
              </a>
              <a
                href="#realtime"
                className="anchor-pill"
                onClick={(e) => handleAnchorClick(e, "#realtime")}
              >
                Chats
              </a>
              <a
                href="#theme-lab"
                className="anchor-pill"
                onClick={(e) => handleAnchorClick(e, "#theme-lab")}
              >
                Themes
              </a>
            </div>

            <div className="landing-nav-actions">
              <Link to="/login" className="brutal-btn btn-cream">
                Sign in
              </Link>
              <Link to="/register" className="brutal-btn btn-mint">
                Join circle
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        {/* ROOM 1: ELECTRIC COLORFUL NEO-BRUTALIST HERO */}
        <section className="room-hero">
          <div className="hero-grid">
            <div className="hero-copy-col">
              <div className="hero-copy-inner">
                <div className="hero-eyebrow-row">
                  <span className="eyebrow-chip chip-mint">FRIENDS ONLY</span>
                  <span className="eyebrow-chip chip-coral">NO ALGORITHM</span>
                  <span className="eyebrow-chip chip-butter">TEXT FIRST</span>
                </div>

                <h1 id="main-content" tabIndex={-1} className="hero-title">
                  <span className="hero-line-clip">
                    <span className="hero-line-inner">TINY THOUGHTS.</span>
                  </span>
                  <span className="hero-sticker-words">
                    <span className="hero-word-block block-lime">LOUD</span>
                    <span className="hero-word-block block-gold">CIRCLE.</span>
                  </span>
                </h1>

                <p className="hero-sub">
                  A cozy, text-only hangout for quick thoughts, hot takes, and
                  private chats — shared only with friends you actually know.
                </p>

                <div className="hero-cta-row">
                  <Link to="/register" className="brutal-btn btn-lg btn-coral">
                    <span>Start whispering</span>
                    <ArrowRight size={19} aria-hidden="true" />
                  </Link>
                  <a
                    href="#features"
                    className="brutal-btn btn-lg btn-butter"
                    onClick={(e) => handleAnchorClick(e, "#features")}
                  >
                    <span>Explore features</span>
                  </a>
                </div>
              </div>
            </div>

            <div ref={heroStageRef} className="hero-stage-col">
              <div className="hero-collage">
                <div
                  className="hero-sticker hero-sticker-starburst"
                  data-parallax-depth="24"
                >
                  <StickerStarburst
                    className="sticker-svg"
                    label="NO"
                    sublabel="ADS!"
                    fill="var(--mint)"
                  />
                </div>

                <div
                  className="hero-sticker hero-sticker-zap"
                  data-parallax-depth="-18"
                >
                  <StickerSpeechZap
                    className="sticker-svg"
                    fill="var(--butter)"
                    boltFill="var(--coral)"
                  />
                </div>

                <div
                  className="hero-sticker hero-sticker-seal"
                  data-parallax-depth="-14"
                >
                  <StickerCircleSeal
                    className="sticker-svg"
                    topText="TEXT"
                    bottomText="ONLY ✦"
                    fill="var(--coral)"
                  />
                </div>

                <div
                  className="hero-sticker hero-sticker-plane"
                  data-parallax-depth="18"
                >
                  <StickerPaperPlane className="sticker-svg" />
                </div>

                <div className="hero-back-card" data-parallax-depth="-8">
                  <div className="hero-card-meta">
                    <span className="mono-handle">@rafi</span>
                    <span className="mono-sub">4m ago</span>
                  </div>
                  <p className="hero-card-quote">
                    &quot;remember when hanging out online didn&apos;t feel like
                    walking through a noisy mall?&quot;
                  </p>
                </div>

                <div className="hero-main-card" data-parallax-depth="10">
                  <div className="hero-card-meta">
                    <span className="hero-author-badge">
                      <span className="hero-avatar-dot" aria-hidden="true" />
                      <span className="mono-handle">@mia_makes_tea</span>
                    </span>
                    <span className="mono-sub">just now</span>
                  </div>
                  <p className="hero-card-quote">
                    iced coffee is just coffee that respects your morning
                    schedule. argue with the wall.
                  </p>
                  <div className="hero-card-pills">
                    <button
                      type="button"
                      className={`zine-pill pill-like ${
                        heroLiked ? "is-liked" : "pill-mint"
                      }`}
                      aria-pressed={heroLiked}
                      onClick={() => setHeroLiked((v) => !v)}
                    >
                      <Heart
                        size={13}
                        fill={heroLiked ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                      <span>+{heroLiked ? 15 : 14} likes</span>
                    </button>
                    <span className="zine-pill pill-butter">3 replies</span>
                    <span className="zine-pill pill-lavender">
                      friends only
                    </span>
                  </div>
                </div>

                <div className="live-typing-chip" data-parallax-depth="14">
                  <span className="live-pulse-dot" aria-hidden="true" />
                  <span>@nafeesa is typing...</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ROOM 2: COLOR-BLOCKED BENTO SPEC GRID */}
        <section id="features" className="room-bento">
          <div className="room-container">
            <div className="room-head-split">
              <div>
                <div className="kicker-tag kicker-coral">
                  01 · WHAT IT ACTUALLY DOES
                </div>
                <h2 className="sec-title">
                  <span className="sec-title-clip">
                    <span className="sec-title-inner">
                      The internet, before it got weird
                    </span>
                  </span>
                </h2>
              </div>
              <p
                className="sec-body text-ink-soft"
                style={{ marginBlockStart: 0 }}
              >
                Everything inside Whisp exists for hanging out with your real
                friends — nothing here exists to chase clicks or stranger drama.
              </p>
            </div>

            <div className="bento-grid">
              {BENTO_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.id}
                    className={`bento-card ${feat.tone}`}
                  >
                    <div className="bento-top-row">
                      <span className="bento-num">{feat.num}</span>
                      <span className="bento-icon-box" aria-hidden="true">
                        <Icon size={20} strokeWidth={2.5} />
                      </span>
                    </div>
                    <div>
                      <h3 className="bento-title">{feat.title}</h3>
                      <p className="bento-desc">{feat.desc}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ROOM 3: BROKEN-GRID PRIVATE CHATS & NOTIFICATIONS */}
        <section id="realtime" className="room-realtime">
          <div className="room-container realtime-broken-grid">
            <div className="realtime-copy">
              <div className="kicker-tag kicker-butter">02 · PRIVATE CHATS</div>
              <h2 className="sec-title">
                Catch up with your circle in real time
              </h2>
              <p className="sec-body text-ink-soft">
                See who&apos;s online right now, watch friends type back in the
                moment, and get clean <strong>Seen</strong> receipts — without
                noisy group-chat overload.
              </p>
            </div>

            <div className="realtime-stage">
              <div className="dm-window">
                <div className="dm-window-bar">
                  <div className="dm-peer">
                    <span className="dm-online-dot" aria-hidden="true" />
                    <span className="mono-handle">@rafi</span>
                  </div>
                  <span className="dm-status-badge">ONLINE NOW</span>
                </div>

                <div className="dm-thread" aria-live="polite">
                  <div className="dm-bubble is-incoming">
                    yo your iced coffee take already has 14 upvotes lol. ramen
                    after work?
                  </div>

                  {!dmReplySent ? (
                    <div className="dm-typing-row">
                      <span className="typing-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span>@rafi is typing...</span>
                    </div>
                  ) : (
                    <>
                      <div className="dm-bubble is-outgoing">
                        omw right now — saving a booth for the circle ☕
                      </div>
                      <div className="dm-receipt">
                        <CheckCheck
                          size={14}
                          aria-hidden="true"
                          style={{
                            display: "inline",
                            verticalAlign: "text-bottom",
                            marginRight: "4px",
                          }}
                        />
                        Seen just now
                      </div>
                    </>
                  )}
                </div>

                <div className="dm-controls">
                  <span className="mono-sub">Private chat · friends only</span>
                  {!dmReplySent ? (
                    <button
                      type="button"
                      className="brutal-btn btn-mint"
                      onClick={() => setDmReplySent(true)}
                    >
                      <Send size={14} aria-hidden="true" />
                      <span>Send quick reply</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="brutal-btn btn-sky"
                      onClick={() => setDmReplySent(false)}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Replay typing</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="notif-overlap-card">
                <Bell size={18} strokeWidth={2.5} aria-hidden="true" />
                <div>
                  <div className="mono-handle">@mia_makes_tea</div>
                  <div className="mono-sub">liked your whisper · 12s ago</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ROOM 5: INTERACTIVE THEME LAB */}
        <section id="theme-lab" className="room-theme-lab">
          <div className="room-container">
            <ThemeLabSection />
          </div>
        </section>

        {/* ROOM 6 + FOOTER: VIEWPORT-FITTED INTERACTIVE CARD STACK */}
        <div className="final-viewport-band">
          <section className="room-final" aria-label="Join Whisp">
            <div className="final-poster-wrap">
              <StickerStarburst
                className="final-sticker final-sticker-left"
                label="FREE"
                sublabel="FOREVER"
                fill="var(--mint)"
              />
              <StickerCircleSeal
                className="final-sticker final-sticker-right"
                topText="JOIN"
                bottomText="WHISP ✦"
                fill="var(--sky)"
              />

              <div ref={stackDeckRef} className="final-stack-deck">
                {STACK_CARDS.map((card, idx) => {
                  const rel =
                    (idx - stackIndex + STACK_CARDS.length) %
                    STACK_CARDS.length;
                  const isFront = rel === 0;
                  const slot = STACK_SLOTS[rel];

                  return (
                    <article
                      key={card.id}
                      className={`stack-card ${card.toneClass} ${
                        isFront ? "is-front" : "is-back"
                      }`}
                      style={{
                        zIndex: slot.zIndex,
                        transform: `translate3d(${slot.x}px, ${slot.y}px, 0) rotate(${slot.rotation}deg) scale(${slot.scale})`,
                      }}
                      aria-hidden={!isFront || undefined}
                      onClick={!isFront ? () => setStackIndex(idx) : undefined}
                    >
                      <div className="stack-card-top">
                        <div className={`kicker-tag ${card.kickerClass}`}>
                          {card.kicker}
                        </div>
                        <span className="stack-num-pill">{card.num} / 03</span>
                      </div>
                      <h2 className="final-title">{card.title}</h2>
                      <p className="final-sub">{card.desc}</p>
                      <div className="final-cta-row">
                        <Link
                          to="/register"
                          className="brutal-btn btn-lg btn-coral"
                          tabIndex={isFront ? undefined : -1}
                        >
                          <span>{card.primaryLabel}</span>
                          <ArrowRight size={19} aria-hidden="true" />
                        </Link>
                        <Link
                          to="/login"
                          className="brutal-btn btn-lg btn-butter"
                          tabIndex={isFront ? undefined : -1}
                        >
                          <span>{card.secondaryLabel}</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="stack-deck-controls">
                <div
                  className="stack-dots"
                  role="group"
                  aria-label="Choose card in stack"
                >
                  {STACK_CARDS.map((card, idx) => (
                    <button
                      key={card.id}
                      type="button"
                      className={`stack-dot-btn ${
                        idx === stackIndex ? "is-active" : ""
                      }`}
                      aria-pressed={idx === stackIndex}
                      onClick={() => setStackIndex(idx)}
                    >
                      {card.num}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="stack-shuffle-btn"
                  onClick={cycleStack}
                >
                  <Layers size={14} aria-hidden="true" />
                  <span>Flip card stack</span>
                </button>
              </div>
            </div>
          </section>

          <footer className="landing-footer">
            <div className="footer-inner">
              <span className="footer-tagline">
                Whisp — quiet space for tiny thoughts and your real circle.
              </span>
              <div className="footer-links">
                <a
                  href="https://github.com/minhajshafin/whisp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-repo-pill"
                >
                  <Code2 size={14} aria-hidden="true" />
                  <span>minhajshafin/whisp</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
                <a
                  href="#top"
                  className="footer-top-link"
                  onClick={(e) => handleAnchorClick(e, "#top")}
                >
                  <span>Back to top</span>
                  <ArrowUp size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
