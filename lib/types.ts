export type TaskStatus = "todo" | "in-progress" | "done";
export type LearnStatus = "to-learn" | "figuring-out" | "understood";
export type ViewKey =
  | "tasks"
  | "reflect"
  | "knowledge"
  | "reflections"
  | "tools";
export type KnowledgeNodeKind = "domain" | "topic" | "subtopic";

export interface ReflectionEntry {
  id: string;
  title: string;
  status: LearnStatus;
  description: string;
  createdAt: string;
  sortOrder: number;
}

export interface ReflectEntry {
  id: string;
  goal: string;
  reflection: string;
  createdAt: string;
  completedAt: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: string;
  sortOrder: number;
}

export interface KnowledgeNode {
  id: string;
  kind: KnowledgeNodeKind;
  name: string;
  description: string;
  progress: number;
  parentId: string | null;
  sortOrder: number;
}

export interface Preferences {
  selectedView: ViewKey;
}

export interface AppState {
  tasks: Task[];
  reflections: ReflectionEntry[];
  reflectEntries: ReflectEntry[];
  knowledgeNodes: KnowledgeNode[];
  preferences: Preferences;
}
