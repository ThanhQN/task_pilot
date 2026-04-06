"use client";

import type { DragEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Field";
import type { ReflectionEntry } from "@/lib/types";
import { formatDate, summarizeText } from "@/lib/utils";
import { useAppDispatch } from "@/state/app-state";

import styles from "./LearnCard.module.css";

export function LearnCard({
  entry,
  onDragStart,
  onDragEnd,
  autoFocus = false,
}: {
  entry: ReflectionEntry;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  autoFocus?: boolean;
}) {
  const dispatch = useAppDispatch();
  const [form, setForm] = useState({
    description: entry.description,
  });
  const [isInteracting, setIsInteracting] = useState(false);

  function saveChanges() {
    const nextDescription = form.description;
    const nextTitle = summarizeText(nextDescription);
    if (nextTitle === entry.title && nextDescription === entry.description) {
      return;
    }

    dispatch({
      type: "UPSERT_REFLECTION",
      payload: {
        ...entry,
        title: nextTitle,
        description: nextDescription,
      },
    });
  }

  return (
    <Card
      className={styles.card}
      draggable={!isInteracting}
      interactive
      onDragStart={(event: DragEvent<HTMLDivElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", entry.id);
        onDragStart?.();
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      <div className={styles.top}>
        <p className={styles.date}>{formatDate(entry.createdAt)}</p>
      </div>

      <Textarea
        autoFocus={autoFocus}
        className={styles.descriptionInput}
        onBlur={() => {
          saveChanges();
          setIsInteracting(false);
        }}
        onChange={(event) =>
          setForm((current) => ({ ...current, description: event.target.value }))
        }
        onFocus={() => setIsInteracting(true)}
        placeholder="What do you want to learn or figure out?"
        value={form.description}
      />

      <div className={styles.controls}>
        <Button
          onClick={() => dispatch({ type: "DELETE_REFLECTION", payload: { reflectionId: entry.id } })}
          size="small"
          variant="ghost"
        >
          Delete
        </Button>
      </div>
    </Card>
  );
}
