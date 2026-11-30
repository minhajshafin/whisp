/**
 * Bespoke vector stickers and brand marks for the neo-brutalist landing page.
 * All graphics are decorative and hidden from assistive technology.
 */

export function WhispLogoMark({ className = "" }) {
  return (
    <svg
      className={className}
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="6"
        width="28"
        height="22"
        rx="7"
        fill="var(--butter)"
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <path
        d="M11 28L7 33L17 28"
        fill="var(--butter)"
        stroke="var(--ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M10 17L26 11L20 23L16.5 18.5L10 17Z"
        fill="var(--coral)"
        stroke="var(--ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StickerStarburst({
  className = "",
  label = "NO",
  sublabel = "ADS!",
  fill = "var(--butter)",
}) {
  return (
    <svg
      className={className}
      width="108"
      height="108"
      viewBox="0 0 108 108"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M54 4L64.8 21.6L85.4 14.6L83.4 35.8L104 42.4L91.2 59.6L102 78.2L80.6 81.2L78.2 102.4L59.8 92L46.4 106L37.4 87.2L16.4 92L20.4 71.2L2 61.8L17.4 47L8 27.6L29.6 26.8L34.4 6L54 18.2L54 4Z"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <text
        x="53"
        y="51"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Space Mono, monospace"
        fontWeight="700"
        fontSize="16"
      >
        {label}
      </text>
      <text
        x="53"
        y="67"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Space Mono, monospace"
        fontWeight="700"
        fontSize="10"
        letterSpacing="1"
      >
        {sublabel}
      </text>
    </svg>
  );
}

export function StickerPaperPlane({ className = "" }) {
  return (
    <svg
      className={className}
      width="112"
      height="78"
      viewBox="0 0 112 78"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 66C20 56 26 42 40 42C52 42 48 60 62 56"
        stroke="var(--ink)"
        strokeWidth="3"
        strokeDasharray="6 6"
        strokeLinecap="round"
      />
      <g transform="translate(46 4)">
        <path
          d="M4 26L60 4L40 52L27 33L4 26Z"
          fill="var(--butter)"
          stroke="var(--ink)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M27 33L60 4L33 38L27 33Z"
          fill="var(--coral)"
          stroke="var(--ink)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function StickerSpeechZap({
  className = "",
  fill = "var(--sky)",
  boltFill = "var(--butter)",
}) {
  return (
    <svg
      className={className}
      width="92"
      height="84"
      viewBox="0 0 92 84"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="8"
        width="76"
        height="54"
        rx="14"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="3.2"
      />
      <path
        d="M24 62L18 76L38 62"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M49 18L35 37H46L41 52L58 32H47L49 18Z"
        fill={boltFill}
        stroke="var(--ink)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StickerCircleSeal({
  className = "",
  topText = "FRIENDS",
  bottomText = "ONLY ✦",
  fill = "var(--peach)",
}) {
  return (
    <svg
      className={className}
      width="104"
      height="104"
      viewBox="0 0 104 104"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="52"
        cy="52"
        r="46"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="3.2"
      />
      <circle
        cx="52"
        cy="52"
        r="36"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <text
        x="52"
        y="46"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Bricolage Grotesque, sans-serif"
        fontWeight="800"
        fontSize="13"
      >
        {topText}
      </text>
      <text
        x="52"
        y="63"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Space Mono, monospace"
        fontWeight="700"
        fontSize="11"
      >
        {bottomText}
      </text>
    </svg>
  );
}
