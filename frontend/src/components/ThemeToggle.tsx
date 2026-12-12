import { useState, useEffect } from "react";
import type { ReactElement } from "react";

type Theme = "light" | "dark";

function ThemeToggle(): ReactElement {
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme: string | null =
      localStorage.getItem("theme");

    return savedTheme === "dark" ? "dark" : "light";
  });

  useEffect((): void => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    localStorage.setItem("theme", theme);
  }, [theme]);

  function toggleTheme(): void {
    setTheme((previousTheme: Theme) =>
      previousTheme === "light" ? "dark" : "light"
    );
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={
        theme === "light"
          ? "Switch to dark mode"
          : "Switch to light mode"
      }
    >
      {theme === "light" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}

export default ThemeToggle;