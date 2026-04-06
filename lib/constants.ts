import type { KnowledgeNodeKind, LearnStatus, TaskStatus, ViewKey } from "@/lib/types";

export const TASK_STATUSES = ["todo", "in-progress", "done"] as const satisfies ReadonlyArray<TaskStatus>;
export const LEARN_STATUSES = ["to-learn", "figuring-out", "understood"] as const satisfies ReadonlyArray<LearnStatus>;
export const VIEW_KEYS = [
  "tasks",
  "reflect",
  "knowledge",
  "reflections",
  "tools",
] as const satisfies ReadonlyArray<ViewKey>;
export const KNOWLEDGE_NODE_KINDS = [
  "domain",
  "topic",
  "subtopic",
] as const satisfies ReadonlyArray<KnowledgeNodeKind>;
