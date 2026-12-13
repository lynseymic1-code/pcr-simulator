"use client";

import { useEffect, useState } from "react";
import Tutorial, { TUTO_KEY } from "./Tutorial";

export default function AppShell({ children }) {
  const [tuto, setTuto] = useState(false);
  const [theme, setTheme] = useState("auto");

  useEffect(() => {
    try {
      if (!localStorage.getItem(TUTO_KEY)) {
        const t = setTimeout(() => setTuto(true), 500);
        return () => clearTimeout(t);
      }
    } catch {}
  }, []);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "auto");
  }, []);

  const toggleTheme = () => {
    const dark =
      theme === "dark" ||
      (theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("pcr-theme", next); } catch {}
    setTheme(next);
  };

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="PCR Simulator, accueil">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M7 3c0 6 10 6 10 12s-10 6-10 6" />
              <path d="M17 3c0 6-10 6-10 12s10 6 10 6" />
              <path d="M8.5 7h7M8.5 17h7" />
            </svg>
          </span>
          PCR<span className="brand-light">Sim</span>
        </a>
        <nav className="top-actions">
          <button className="icon-btn" onClick={() => setTuto(true)} aria-label="Ouvrir le tutoriel">
            <span aria-hidden="true">?</span>
            <em>Guide</em>
          </button>
          <button className="icon-btn round" onClick={toggleTheme} aria-label="Changer de thème">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          </button>
        </nav>
      </header>
      {children}
      <Tutorial open={tuto} onClose={() => setTuto(false)} />
    </>
  );
}
