import { useState, useEffect } from "react";
import type { ReactElement } from "react";

type Theme = "light" | "dark";

function loadTheme(): Theme {
  try {
    const savedTheme: string | null =
      localStorage.getItem("theme");

    return savedTheme === "dark" ? "dark" : "light";
  } catch (error: unknown) {
    console.error("Failed to load theme:", error);
    return "light";
  }
}

function ThemeToggle(): ReactElement {
  const [theme, setTheme] = useState<Theme>(loadTheme);

  useEffect((): void => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    try {
      localStorage.setItem("theme", theme);
    } catch (error: unknown) {
      console.error("Failed to save theme:", error);
    }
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