"use client";

import type { DragEvent } from "react";
import { useState } from "react";

import { LearnCard } from "@/features/reflections/components/LearnCard";
import type { LearnStatus, ReflectionEntry } from "@/lib/types";
import { createReflection, useAppDispatch, useAppState } from "@/state/app-state";

import styles from "./ReflectionList.module.css";

const columns: Array<{
  status: LearnStatus;
  title: string;
  accentClass: string;
}> = [
  { status: "to-learn", title: "To Learn", accentClass: "questionLane" },
  { status: "figuring-out", title: "Figuring Out", accentClass: "workingLane" },
  { status: "understood", title: "Understood", accentClass: "clearLane" },
];

export function ReflectionList() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<LearnStatus | null>(null);
  const [dropEntryId, setDropEntryId] = useState<string | null>(null);
  const [pendingFocusEntryId, setPendingFocusEntryId] = useState<string | null>(null);

  const entriesByStatus = columns.map((column) => ({
    ...column,
    entries: state.reflections
      .filter((entry) => entry.status === column.status)
      .sort((left, right) => left.sortOrder - right.sortOrder || left.createdAt.localeCompare(right.createdAt)),
  }));

  function moveEntry(entry: ReflectionEntry, status: LearnStatus, index: number) {
    const currentIndex = entriesByStatus
      .find((column) => column.status === entry.status)
      ?.entries.findIndex((item) => item.id === entry.id);

    if (entry.status === status && currentIndex === index) {
      return;
    }

    dispatch({
      type: "REORDER_REFLECTION",
      payload: {
        reflectionId: entry.id,
        status,
        index,
      },
    });
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: LearnStatus, index: number) {
    event.preventDefault();
    event.stopPropagation();
    const entryId = event.dataTransfer.getData("text/plain") || draggedId;
    const entry = state.reflections.find((item) => item.id === entryId);
    if (entry) {
      moveEntry(entry, status, index);
    }
    setDraggedId(null);
    setDropTarget(null);
    setDropEntryId(null);
  }

  function addCard(status: LearnStatus) {
    const entry = createReflection({
      title: "",
      status,
      description: "",
    });
    dispatch({
      type: "ADD_REFLECTION",
      payload: entry,
    });
    setPendingFocusEntryId(entry.id);
  }

  return (
    <section className={styles.section}>
      <div className={styles.board}>
        {entriesByStatus.map((column, index) => (
          <section
            className={`${styles.column} ${styles[column.accentClass]} ${
              dropTarget === column.status ? styles.columnActive : ""
            }`}
            key={column.status}
            onDragOver={(event) => {
              event.preventDefault();
              if (column.entries.length === 0) {
                setDropTarget(column.status);
                setDropEntryId(null);
              }
            }}
            onDragLeave={() => {
              if (dropTarget === column.status) {
                setDropTarget(null);
                setDropEntryId(null);
              }
            }}
            onDrop={(event) => {
              if (column.entries.length === 0) {
                handleDrop(event, column.status, 0);
              }
            }}
          >
            <div className={styles.columnHeader}>
              <h3 className={styles.columnTitle}>
                {column.title} <span className={styles.columnCount}>({column.entries.length})</span>
              </h3>
              {index === 0 ? (
                <button
                  className={styles.addCardButton}
                  onClick={() => addCard(column.status)}
                  type="button"
                >
                  + Add card
                </button>
              ) : null}
            </div>

            <div className={styles.columnBody}>
              {column.entries.length === 0 ? (
                <div className={styles.columnEmpty}>Drop a learning card here</div>
              ) : (
                <>
                  {column.entries.map((entry, entryIndex) => (
                    <div
                      className={`${styles.cardSlot} ${
                        dropTarget === column.status && dropEntryId === entry.id
                          ? styles.cardSlotActive
                          : ""
                      }`}
                      key={entry.id}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setDropTarget(column.status);
                        setDropEntryId(entry.id);
                      }}
                      onDrop={(event) => handleDrop(event, column.status, entryIndex)}
                    >
                      <LearnCard
                        autoFocus={pendingFocusEntryId === entry.id}
                        entry={entry}
                        onDragStart={() => setDraggedId(entry.id)}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDropTarget(null);
                          setDropEntryId(null);
                          setPendingFocusEntryId(null);
                        }}
                      />
                    </div>
                  ))}
                </>
              )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
