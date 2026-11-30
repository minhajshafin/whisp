import { useState } from "react";

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[11px]",
  sm: "w-7 h-7 text-xs",
  md: "w-8 h-8 text-sm",
  lg: "w-10 h-10 text-sm",
  xl: "w-12 h-12 text-lg",
  "2xl": "w-24 h-24 text-3xl",
};

const AVATAR_TONES = [
  "bg-[var(--nb-mint)]",
  "bg-[var(--nb-butter)]",
  "bg-[var(--nb-sky)]",
  "bg-[var(--nb-lavender)]",
  "bg-[var(--nb-peach)]",
  "bg-[var(--nb-coral)]",
];

function pickTone(username) {
  if (!username) return AVATAR_TONES[0];
  let sum = 0;
  for (let i = 0; i < username.length; i += 1) {
    sum += username.charCodeAt(i);
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

export default function UserAvatar({
  username,
  avatar,
  size = "md",
  className = "",
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const initial = username?.[0]?.toUpperCase() || "?";
  const toneClass = pickTone(username);

  if (avatar && !imgFailed) {
    return (
      <img
        src={avatar}
        alt={`@${username || "user"}`}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border-2 border-[var(--nb-border-color)] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full ${toneClass} text-[var(--nb-ink)] border-2 border-[var(--nb-border-color)] flex items-center justify-center font-display font-extrabold shrink-0 ${className}`}
    >
      {initial}
    </div>
  );
}
