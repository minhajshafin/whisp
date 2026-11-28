import { useState, useEffect } from "react";
import { ThemeContext } from "@/context/themeContext";

const applyThemeToDOM = (value) => {
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = value === "dark" || (value === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
};

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("theme") || "system";
    }
    return "system";
  });

  const setTheme = (value) => {
    setThemeState(value);
    localStorage.setItem("theme", value);
    applyThemeToDOM(value);
  };

  useEffect(() => {
    applyThemeToDOM(theme);

    if (theme === "system") {
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyThemeToDOM("system");
      mql.addEventListener("change", handler);
      return () => mql.removeEventListener("change", handler);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
