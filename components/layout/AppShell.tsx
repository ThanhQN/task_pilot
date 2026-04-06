"use client";

import styles from "@/components/layout/AppShell.module.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { KnowledgeTree } from "@/features/knowledge-tree/components/KnowledgeTree";
import { ReflectWorkspace } from "@/features/reflect/components/ReflectWorkspace";
import { ReflectionList } from "@/features/reflections/components/ReflectionList";
import { TaskList } from "@/features/tasks/components/TaskList";
import { ToolsWorkspace } from "@/features/tools/components/ToolsWorkspace";
import { useAppState } from "@/state/app-state";

const viewContent = {
  tasks: <TaskList />,
  reflect: <ReflectWorkspace />,
  knowledge: <KnowledgeTree />,
  reflections: <ReflectionList />,
  tools: <ToolsWorkspace />,
} as const;

export function AppShell() {
  const state = useAppState();

  return (
    <div className={styles.shell}>
      <Sidebar />
      <main className={styles.content}>{viewContent[state.preferences.selectedView]}</main>
    </div>
  );
}
