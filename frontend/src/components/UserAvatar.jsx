import { useState } from "react";

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[11px]",
  sm: "w-7 h-7 text-xs",
  md: "w-8 h-8 text-sm",
  lg: "w-10 h-10 text-sm",
  xl: "w-12 h-12 text-lg",
  "2xl": "w-24 h-24 text-3xl font-bold",
};

export default function UserAvatar({
  username,
  avatar,
  size = "md",
  className = "",
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const initial = username?.[0]?.toUpperCase() || "?";

  if (avatar && !imgFailed) {
    return (
      <img
        src={avatar}
        alt={`@${username || "user"}`}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover ring-1 ring-border shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-linear-to-br from-violet-100 to-purple-100 dark:from-violet-950 dark:to-purple-950 flex items-center justify-center text-violet-700 dark:text-violet-300 font-medium ring-1 ring-violet-200 dark:ring-violet-800 shrink-0 ${className}`}
    >
      {initial}
    </div>
  );
}
