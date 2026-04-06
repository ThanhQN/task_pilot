"use client";

import type { DragEvent } from "react";
import { useState } from "react";

import { TaskItem } from "@/features/tasks/components/TaskItem";
import { createTask, useAppDispatch, useAppState } from "@/state/app-state";
import type { Task, TaskStatus } from "@/lib/types";

import styles from "./TaskList.module.css";

const statusColumns: Array<{
  status: TaskStatus;
  title: string;
  accentClass: string;
}> = [
  { status: "todo", title: "Backlog", accentClass: "todoLane" },
  {
    status: "in-progress",
    title: "In Progress",
    accentClass: "progressLane",
  },
  { status: "done", title: "Done", accentClass: "doneLane" },
];

export function TaskList() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null);
  const [dropTaskId, setDropTaskId] = useState<string | null>(null);
  const [pendingFocusTaskId, setPendingFocusTaskId] = useState<string | null>(null);

  const tasksByStatus = statusColumns.map((column) => ({
    ...column,
    tasks: state.tasks
      .filter((task) => task.status === column.status)
      .sort((left, right) => left.sortOrder - right.sortOrder || left.createdAt.localeCompare(right.createdAt)),
  }));

  function moveTask(task: Task, status: TaskStatus, index: number) {
    const currentIndex = tasksByStatus
      .find((column) => column.status === task.status)
      ?.tasks.findIndex((item) => item.id === task.id);

    if (task.status === status && currentIndex === index) {
      return;
    }

    dispatch({
      type: "REORDER_TASK",
      payload: {
        taskId: task.id,
        status,
        index,
      },
    });
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus, index: number) {
    event.preventDefault();
    event.stopPropagation();
    const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
    const task = state.tasks.find((entry) => entry.id === taskId);
    if (task) {
      moveTask(task, status, index);
    }
    setDraggedTaskId(null);
    setDropTarget(null);
    setDropTaskId(null);
  }

  function addCard(status: TaskStatus) {
    const task = createTask({
      title: "",
      description: "",
      status,
    });
    dispatch({
      type: "UPSERT_TASK",
      payload: task,
    });
    setPendingFocusTaskId(task.id);
  }

  return (
    <section className={styles.section}>
      <div className={styles.board}>
        {tasksByStatus.map((column, index) => (
          <section
            className={`${styles.column} ${styles[column.accentClass]} ${
              dropTarget === column.status ? styles.columnActive : ""
            }`}
            key={column.status}
            onDragOver={(event) => {
              event.preventDefault();
              if (column.tasks.length === 0) {
                setDropTarget(column.status);
                setDropTaskId(null);
              }
            }}
            onDragLeave={() => {
              if (dropTarget === column.status) {
                setDropTarget(null);
                setDropTaskId(null);
              }
            }}
            onDrop={(event) => {
              if (column.tasks.length === 0) {
                handleDrop(event, column.status, 0);
              }
            }}
          >
            <div className={styles.columnHeader}>
              <h3 className={styles.columnTitle}>
                {column.title} <span className={styles.columnCount}>({column.tasks.length})</span>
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
              {column.tasks.length === 0 ? (
                <div className={styles.columnEmpty}>Drop a task here</div>
              ) : (
                <>
                  {column.tasks.map((task, taskIndex) => (
                    <div
                      className={`${styles.cardSlot} ${
                        dropTarget === column.status && dropTaskId === task.id
                          ? styles.cardSlotActive
                          : ""
                      }`}
                      key={task.id}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setDropTarget(column.status);
                        setDropTaskId(task.id);
                      }}
                      onDrop={(event) => handleDrop(event, column.status, taskIndex)}
                    >
                      <TaskItem
                        autoFocus={pendingFocusTaskId === task.id}
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDropTarget(null);
                          setDropTaskId(null);
                          setPendingFocusTaskId(null);
                        }}
                        task={task}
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
