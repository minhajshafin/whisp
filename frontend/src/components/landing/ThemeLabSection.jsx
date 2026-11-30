import { useState } from "react";
import { Sun, Moon, ThumbsUp, MessageCircle } from "lucide-react";

const SUPPORTS_HAS =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("selector(:has(*))");

export default function ThemeLabSection() {
  const [darkPreview, setDarkPreview] = useState(true);

  const fallbackClass =
    !SUPPORTS_HAS && darkPreview ? "is-dark-preview-fallback" : "";

  return (
    <div className={`theme-lab-card ${fallbackClass}`}>
      <div className="theme-lab-controls">
        <div className="kicker-tag kicker-butter">04 · DAYLIGHT / MIDNIGHT</div>
        <h2 className="sec-title theme-lab-heading">
          Two moods. Zero eyestrain.
        </h2>
        <p className="sec-body theme-lab-copy">
          Flip between crisp morning newsprint and cozy midnight ink. Your
          eyes deserve mercy even when your 2am thoughts don&apos;t.
        </p>

        <div className="theme-switch-row">
          <label htmlFor="theme-lab-switch" className="theme-switch-label">
            <span className="switch-state-text">
              {darkPreview ? "Midnight club" : "Daylight paper"}
            </span>
            <span className="switch-track">
              <input
                id="theme-lab-switch"
                type="checkbox"
                role="switch"
                className="theme-switch-input"
                checked={darkPreview}
                onChange={(e) => setDarkPreview(e.target.checked)}
              />
              <span className="switch-thumb" aria-hidden="true">
                {darkPreview ? <Moon size={16} /> : <Sun size={16} />}
              </span>
            </span>
          </label>
          <span className="mono-sub theme-lab-hint">
            Matches your phone or laptop theme too
          </span>
        </div>
      </div>

      <div className="theme-lab-stage" aria-live="polite">
        <div className="preview-device-frame">
          <div className="preview-device-bar">
            <span className="device-title">WHISP · YOUR FEED</span>
            <span className="device-pill">
              {darkPreview ? "DARK" : "LIGHT"}
            </span>
          </div>

          <div className="preview-whisp">
            <div className="preview-whisp-head">
              <span className="mono-handle">@tara</span>
              <span className="mono-sub">4m ago</span>
            </div>
            <p className="preview-whisp-body">
              turning off notifications for every app except my 6 actual friends
              felt illegal at first.
            </p>
            <div className="preview-whisp-meta">
              <span className="meta-chip">
                <ThumbsUp size={13} aria-hidden="true" />
                <span>+19 pts</span>
              </span>
              <span className="meta-chip">
                <MessageCircle size={13} aria-hidden="true" />
                <span>4 replies</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
