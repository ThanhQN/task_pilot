"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Textarea } from "@/components/ui/Field";
import { formatDate, summarizeText } from "@/lib/utils";
import { createReflectEntry, useAppDispatch, useAppState } from "@/state/app-state";

import styles from "./ReflectWorkspace.module.css";

export function ReflectWorkspace() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [goalDraft, setGoalDraft] = useState("");
  const [goalReflectionDraft, setGoalReflectionDraft] = useState("");
  const [quickReflectionDraft, setQuickReflectionDraft] = useState("");
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [isClearingGoal, setIsClearingGoal] = useState(false);

  const entries = [...state.reflectEntries].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
  const activeEntry =
    entries.find((entry) => entry.completedAt === null && entry.goal.trim().length > 0) ?? null;
  const reviewEntries = entries.filter((entry) => entry.completedAt !== null);

  function saveDailyGoal() {
    const nextGoal = goalDraft.trim();
    if (!nextGoal) {
      return;
    }

    const entry = activeEntry
      ? {
          ...activeEntry,
          goal: nextGoal,
        }
      : createReflectEntry({
          goal: nextGoal,
        });

    dispatch({
      type: "UPSERT_REFLECT_ENTRY",
      payload: entry,
    });
    setGoalDraft(nextGoal);
    setIsEditingGoal(false);
  }

  function clearGoal() {
    if (!activeEntry || !goalReflectionDraft.trim()) {
      return;
    }

    dispatch({
      type: "UPSERT_REFLECT_ENTRY",
      payload: {
        ...activeEntry,
        reflection: goalReflectionDraft.trim(),
        completedAt: new Date().toISOString(),
      },
    });
    setGoalReflectionDraft("");
    setGoalDraft("");
    setIsClearingGoal(false);
  }

  function removeEntry(entryId: string) {
    dispatch({
      type: "DELETE_REFLECT_ENTRY",
      payload: { reflectEntryId: entryId },
    });
    if (activeEntry?.id === entryId) {
      setGoalDraft("");
      setGoalReflectionDraft("");
      setIsEditingGoal(false);
      setIsClearingGoal(false);
    }
  }

  function addQuickReflection() {
    const nextReflection = quickReflectionDraft.trim();
    if (!nextReflection) {
      return;
    }

    dispatch({
      type: "UPSERT_REFLECT_ENTRY",
      payload: createReflectEntry({
        goal: "",
        reflection: nextReflection,
        completedAt: new Date().toISOString(),
      }),
    });
    setQuickReflectionDraft("");
  }

  return (
    <section className={styles.section}>
      <Card className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Daily goal</h2>
          </div>
        </div>

        {!activeEntry || isEditingGoal ? (
          <>
            <Field label="What is your daily goal?">
              <Textarea
                onChange={(event) => setGoalDraft(event.target.value)}
                placeholder="Finish the accessibility review and capture what still feels unclear."
                rows={3}
                value={goalDraft}
              />
            </Field>
            <div className={styles.actions}>
              <Button onClick={saveDailyGoal}>
                {activeEntry ? "Save goal" : "Set daily goal"}
              </Button>
              {activeEntry ? (
                <Button
                  onClick={() => {
                    setGoalDraft(activeEntry.goal);
                    setIsEditingGoal(false);
                  }}
                  variant="ghost"
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <div className={styles.goalBlock}>
              <p className={styles.goalText}>{activeEntry.goal}</p>
              <p className={styles.meta}>Set {formatDate(activeEntry.createdAt)}</p>
            </div>
            <div className={styles.actions}>
              <Button
                onClick={() => {
                  setGoalDraft(activeEntry.goal);
                  setIsEditingGoal(true);
                }}
                variant="secondary"
              >
                Edit goal
              </Button>
              <Button onClick={() => setIsClearingGoal((current) => !current)}>
                {isClearingGoal ? "Hide reflection" : "Clear goal"}
              </Button>
            </div>
          </>
        )}

        {activeEntry && isClearingGoal ? (
          <div className={styles.inlineSection}>
            <Field
              hint="A reflection is required before the goal can be cleared."
              label="Reflection"
            >
              <Textarea
                onChange={(event) => setGoalReflectionDraft(event.target.value)}
                placeholder="What happened, what did you learn, and what should you remember?"
                rows={5}
                value={goalReflectionDraft}
              />
            </Field>
            <div className={styles.actions}>
              <Button disabled={!goalReflectionDraft.trim()} onClick={clearGoal}>
                Save reflection and clear goal
              </Button>
              <Button onClick={() => removeEntry(activeEntry.id)} variant="ghost">
                Remove goal
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Add a reflection</h2>
          </div>
        </div>

        <Field label="What do you want to capture?">
          <Textarea
            onChange={(event) => setQuickReflectionDraft(event.target.value)}
            placeholder="A quick lesson, a thought to revisit, or something you do not want to forget."
            rows={4}
            value={quickReflectionDraft}
          />
        </Field>

        <div className={styles.actions}>
          <Button disabled={!quickReflectionDraft.trim()} onClick={addQuickReflection}>
            Add reflection
          </Button>
        </div>
      </Card>

      <Card className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Saved reflections</h2>
          </div>
        </div>

        {reviewEntries.length === 0 ? (
          <EmptyState
            title="No reflections yet"
            description="Cleared daily goals and quick reflections will show up here."
          />
        ) : (
          <div className={styles.list}>
            {reviewEntries.map((entry) => (
              <article className={styles.listItem} key={entry.id}>
                <div className={styles.listTop}>
                  <span className={styles.meta}>
                    {entry.goal.trim()
                      ? `Goal cleared ${formatDate(entry.completedAt ?? entry.createdAt)}`
                      : formatDate(entry.completedAt ?? entry.createdAt)}
                  </span>
                  <button
                    className={styles.removeButton}
                    onClick={() => removeEntry(entry.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
                {entry.goal.trim() ? (
                  <p className={styles.entryGoal}>{summarizeText(entry.goal, 80)}</p>
                ) : null}
                <p className={styles.entryReflection}>{entry.reflection}</p>
              </article>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
