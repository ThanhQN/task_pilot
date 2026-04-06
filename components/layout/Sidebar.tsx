"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/components/layout/Sidebar.module.css";
import { useAppDispatch, useAppState } from "@/state/app-state";
import { classes } from "@/lib/utils";
import type { ViewKey } from "@/lib/types";

const navigationItems: Array<{
  key: ViewKey;
  label: string;
}> = [
  { key: "tasks", label: "Do" },
  { key: "reflections", label: "Learn" },
  { key: "reflect", label: "Reflect" },
  { key: "knowledge", label: "Known" },
  { key: "tools", label: "Tools" },
];

export function Sidebar() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!sidebarRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 640) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className={styles.sidebar} ref={sidebarRef}>
      <div className={styles.brand}>
        <span className={styles.brandMark}>TP</span>
        <div className={styles.brandCopy}>
          <strong className={styles.brandTitle}>Task Pilot</strong>
        </div>
      </div>

      <button
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
        aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        className={classes(styles.menuButton, isMenuOpen && styles.menuButtonActive)}
        onClick={() => setIsMenuOpen((open) => !open)}
        type="button"
      >
        <span className={styles.menuButtonLine} />
        <span className={styles.menuButtonLine} />
        <span className={styles.menuButtonLine} />
      </button>

      <nav
        aria-label="Primary"
        className={classes(styles.nav, isMenuOpen && styles.navOpen)}
        id="primary-navigation"
      >
        {navigationItems.map((item) => {
          const isActive = state.preferences.selectedView === item.key;
          return (
            <button
              key={item.key}
              className={classes(styles.navButton, isActive && styles.navButtonActive)}
              onClick={() => {
                dispatch({ type: "SET_VIEW", payload: item.key });
                setIsMenuOpen(false);
              }}
              type="button"
            >
              <span className={styles.navLabel}>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
