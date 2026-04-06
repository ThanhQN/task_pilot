"use client";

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

  return (
    <header className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.brandMark}>TP</span>
        <div className={styles.brandCopy}>
          <strong className={styles.brandTitle}>Task Pilot</strong>
        </div>
      </div>

      <nav aria-label="Primary" className={styles.nav}>
        {navigationItems.map((item) => {
          const isActive = state.preferences.selectedView === item.key;
          return (
            <button
              key={item.key}
              className={classes(styles.navButton, isActive && styles.navButtonActive)}
              onClick={() => dispatch({ type: "SET_VIEW", payload: item.key })}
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
