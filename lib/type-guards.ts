import {
  KNOWLEDGE_NODE_KINDS,
  LEARN_STATUSES,
  TASK_STATUSES,
  VIEW_KEYS,
} from "@/lib/constants";
import type { KnowledgeNodeKind, LearnStatus, TaskStatus, ViewKey } from "@/lib/types";

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && TASK_STATUSES.includes(value as TaskStatus);
}

export function isViewKey(value: unknown): value is ViewKey {
  return typeof value === "string" && VIEW_KEYS.includes(value as ViewKey);
}

export function isLearnStatus(value: unknown): value is LearnStatus {
  return typeof value === "string" && LEARN_STATUSES.includes(value as LearnStatus);
}

export function isKnowledgeNodeKind(value: unknown): value is KnowledgeNodeKind {
  return typeof value === "string" && KNOWLEDGE_NODE_KINDS.includes(value as KnowledgeNodeKind);
}
