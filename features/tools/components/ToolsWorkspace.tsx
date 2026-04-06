"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { normalizeAppState } from "@/lib/storage";
import { useAppDispatch, useAppState } from "@/state/app-state";

import styles from "./ToolsWorkspace.module.css";

export function ToolsWorkspace() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const fileInputId = useId();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function downloadData() {
    const snapshot = {
      ...state,
      preferences: {
        ...state.preferences,
        selectedView: "tools" as const,
      },
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `task-pilot-data-${stamp}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setError(null);
    setMessage("Downloaded the current app data as JSON.");
  }

  async function importData(file: File | null) {
    if (!file) {
      return;
    }

    try {
      const raw = await file.text();
      const importedState = normalizeAppState(JSON.parse(raw));

      dispatch({
        type: "HYDRATE",
        payload: {
          ...importedState,
          preferences: {
            ...importedState.preferences,
            selectedView: "tools",
          },
        },
      });

      setError(null);
      setMessage("Imported data from the selected JSON file.");
    } catch {
      setMessage(null);
      setError("That file could not be imported. Please choose a valid Task Pilot JSON export.");
    }
  }

  return (
    <section className={styles.section}>
      <Card className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Tools</h2>
            <p className={styles.copy}>
              Export everything you have stored in Task Pilot or import a previous JSON backup.
            </p>
          </div>
        </div>

        <div className={styles.toolList}>
          <div className={styles.toolItem}>
            <div className={styles.toolCopy}>
              <h3 className={styles.toolTitle}>Download data</h3>
              <p className={styles.toolText}>
                Save all tasks, learning cards, reflections, and knowledge data as one JSON file.
              </p>
            </div>
            <Button onClick={downloadData}>Download JSON</Button>
          </div>

          <div className={styles.toolItem}>
            <div className={styles.toolCopy}>
              <h3 className={styles.toolTitle}>Upload data</h3>
              <p className={styles.toolText}>
                Choose a previously downloaded Task Pilot JSON file and inject it into the app.
              </p>
            </div>
            <div className={styles.uploadActions}>
              <input
                accept="application/json,.json"
                className={styles.fileInput}
                id={fileInputId}
                onChange={(event) => {
                  void importData(event.target.files?.[0] ?? null);
                  event.currentTarget.value = "";
                }}
                type="file"
              />
              <label className={styles.fileButton} htmlFor={fileInputId}>
                Upload JSON
              </label>
            </div>
          </div>
        </div>

        {message ? <p className={styles.message}>{message}</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
      </Card>
    </section>
  );
}
