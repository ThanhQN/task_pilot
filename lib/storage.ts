import { isKnowledgeNodeKind, isLearnStatus, isTaskStatus, isViewKey } from "@/lib/type-guards";
import { recalculateKnowledgeProgress } from "@/lib/progress";
import { initialAppState } from "@/lib/seed-data";
import type {
  AppState,
  KnowledgeNode,
  Preferences,
  ReflectEntry,
  ReflectionEntry,
  Task,
} from "@/lib/types";
import { clamp } from "@/lib/utils";

const STORAGE_KEY = "task-pilot-state";

function normalizeTask(value: unknown): Task | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.title !== "string" ||
    typeof record.description !== "string" ||
    !isTaskStatus(record.status)
  ) {
    return null;
  }

  return {
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
    sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
  };
}

function normalizeReflection(value: unknown): ReflectionEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.title !== "string" ||
    typeof record.createdAt !== "string"
  ) {
    return null;
  }

  const description =
    typeof record.description === "string"
      ? record.description
      : [
          typeof record.challenge === "string" ? record.challenge : "",
          typeof record.learning === "string" ? record.learning : "",
          typeof record.notes === "string" ? record.notes : "",
        ]
          .filter(Boolean)
          .join("\n\n");

  return {
    id: record.id,
    title: record.title,
    status: isLearnStatus(record.status) ? record.status : "to-learn",
    description,
    createdAt: record.createdAt,
    sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
  };
}

function normalizeReflectEntry(value: unknown): ReflectEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.goal !== "string") {
    return null;
  }

  return {
    id: record.id,
    goal: record.goal,
    reflection: typeof record.reflection === "string" ? record.reflection : "",
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
    completedAt: typeof record.completedAt === "string" ? record.completedAt : null,
  };
}

function normalizeKnowledgeNodes(value: unknown): KnowledgeNode[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const nodes = value
    .map((entry): KnowledgeNode | null => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const record = entry as Record<string, unknown>;
      if (
        typeof record.id !== "string" ||
        !isKnowledgeNodeKind(record.kind) ||
        typeof record.name !== "string"
      ) {
        return null;
      }

      return {
        id: record.id,
        kind: record.kind,
        name: record.name,
        description: typeof record.description === "string" ? record.description : "",
        progress: typeof record.progress === "number" ? clamp(record.progress) : 0,
        parentId: typeof record.parentId === "string" ? record.parentId : null,
        sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
      };
    })
    .filter((entry): entry is KnowledgeNode => Boolean(entry));

  return recalculateKnowledgeProgress(nodes);
}

function migrateLegacyDomains(value: unknown): KnowledgeNode[] {
  if (!Array.isArray(value)) {
    return initialAppState.knowledgeNodes;
  }

  const nodes: KnowledgeNode[] = [];

  value.forEach((domain, domainIndex) => {
    if (!domain || typeof domain !== "object") {
      return;
    }

    const domainRecord = domain as Record<string, unknown>;
    const domainId = typeof domainRecord.id === "string" ? domainRecord.id : null;
    const domainName = typeof domainRecord.name === "string" ? domainRecord.name : null;

    if (!domainId || !domainName) {
      return;
    }

    nodes.push({
      id: domainId,
      kind: "domain",
      name: domainName,
      description: "",
      progress: typeof domainRecord.progress === "number" ? clamp(domainRecord.progress) : 0,
      parentId: null,
      sortOrder: domainIndex,
    });

    if (!Array.isArray(domainRecord.topics)) {
      return;
    }

    domainRecord.topics.forEach((topic, topicIndex) => {
      if (!topic || typeof topic !== "object") {
        return;
      }

      const topicRecord = topic as Record<string, unknown>;
      const topicId = typeof topicRecord.id === "string" ? topicRecord.id : null;
      const topicName = typeof topicRecord.name === "string" ? topicRecord.name : null;

      if (!topicId || !topicName) {
        return;
      }

      nodes.push({
        id: topicId,
        kind: "topic",
        name: topicName,
        description: "",
        progress: typeof topicRecord.progress === "number" ? clamp(topicRecord.progress) : 0,
        parentId: domainId,
        sortOrder: topicIndex,
      });

      if (!Array.isArray(topicRecord.subtopics)) {
        return;
      }

      topicRecord.subtopics.forEach((subtopic, subtopicIndex) => {
        if (!subtopic || typeof subtopic !== "object") {
          return;
        }

        const subtopicRecord = subtopic as Record<string, unknown>;
        const subtopicId = typeof subtopicRecord.id === "string" ? subtopicRecord.id : null;
        const subtopicName = typeof subtopicRecord.name === "string" ? subtopicRecord.name : null;

        if (!subtopicId || !subtopicName) {
          return;
        }

        nodes.push({
          id: subtopicId,
          kind: "subtopic",
          name: subtopicName,
          description: "",
          progress:
            typeof subtopicRecord.progress === "number" ? clamp(subtopicRecord.progress) : 0,
          parentId: topicId,
          sortOrder: subtopicIndex,
        });
      });
    });
  });

  return recalculateKnowledgeProgress(nodes);
}

function normalizePreferences(value: unknown): Preferences {
  if (!value || typeof value !== "object") {
    return initialAppState.preferences;
  }

  const record = value as Record<string, unknown>;

  return {
    selectedView: isViewKey(record.selectedView)
      ? record.selectedView
      : initialAppState.preferences.selectedView,
  };
}

export function normalizeAppState(value: unknown): AppState {
  const parsed = (value ?? {}) as Partial<AppState> & { domains?: unknown };
  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks
        .map(normalizeTask)
        .filter((entry): entry is Task => Boolean(entry))
        .map((task, index) => ({ ...task, sortOrder: task.sortOrder || index }))
    : initialAppState.tasks;
  const reflections = Array.isArray(parsed.reflections)
    ? parsed.reflections
        .map(normalizeReflection)
        .filter((entry): entry is ReflectionEntry => Boolean(entry))
        .map((entry, index) => ({ ...entry, sortOrder: entry.sortOrder || index }))
    : initialAppState.reflections;
  const reflectEntries = Array.isArray(parsed.reflectEntries)
    ? parsed.reflectEntries
        .map(normalizeReflectEntry)
        .filter((entry): entry is ReflectEntry => Boolean(entry))
    : initialAppState.reflectEntries;
  const knowledgeNodes =
    normalizeKnowledgeNodes(parsed.knowledgeNodes) ?? migrateLegacyDomains(parsed.domains);

  return {
    tasks,
    reflections,
    reflectEntries,
    knowledgeNodes,
    preferences: normalizePreferences(parsed.preferences),
  };
}

export function loadAppState(): AppState {
  if (typeof window === "undefined") {
    return initialAppState;
  }

  try {
    const rawState = window.localStorage.getItem(STORAGE_KEY);
    if (!rawState) {
      return initialAppState;
    }

    return normalizeAppState(JSON.parse(rawState));
  } catch {
    return initialAppState;
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or serialization issues and preserve in-memory state.
  }
}
