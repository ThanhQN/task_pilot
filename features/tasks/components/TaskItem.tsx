"use client";

import type { DragEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Field";
import type { Task } from "@/lib/types";
import { useAppDispatch } from "@/state/app-state";
import { formatDate, summarizeText } from "@/lib/utils";

import styles from "./TaskItem.module.css";

export function TaskItem({
  task,
  onDragStart,
  onDragEnd,
  autoFocus = false,
}: {
  task: Task;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  autoFocus?: boolean;
}) {
  const dispatch = useAppDispatch();
  const [form, setForm] = useState({
    description: task.description,
  });
  const [isInteracting, setIsInteracting] = useState(false);

  function saveChanges() {
    const nextDescription = form.description;
    const nextTitle = summarizeText(nextDescription);
    if (nextTitle === task.title && nextDescription === task.description) {
      return;
    }

    dispatch({
      type: "UPSERT_TASK",
      payload: {
        ...task,
        title: nextTitle,
        description: nextDescription,
      },
    });
  }

  return (
    <Card
      className={styles.item}
      draggable={!isInteracting}
      interactive
      onDragStart={(event: DragEvent<HTMLDivElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", task.id);
        onDragStart?.();
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      <div className={styles.top}>
        <p className={styles.date}>{formatDate(task.createdAt)}</p>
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
        placeholder="Describe the task"
        value={form.description}
      />

      <div className={styles.controls}>
        <Button
          onClick={() => dispatch({ type: "DELETE_TASK", payload: { taskId: task.id } })}
          size="small"
          variant="ghost"
        >
          Delete
        </Button>
      </div>
    </Card>
  );
}
