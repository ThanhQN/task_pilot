"use client";

import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react";

import { LEARN_STATUSES, TASK_STATUSES } from "@/lib/constants";
import { recalculateKnowledgeProgress } from "@/lib/progress";
import { initialAppState } from "@/lib/seed-data";
import { loadAppState, saveAppState } from "@/lib/storage";
import type {
  AppState,
  KnowledgeNode,
  LearnStatus,
  ReflectEntry,
  ReflectionEntry,
  Task,
  TaskStatus,
  ViewKey,
} from "@/lib/types";
import { createId } from "@/lib/utils";

type AppAction =
  | { type: "HYDRATE"; payload: AppState }
  | { type: "SET_VIEW"; payload: ViewKey }
  | { type: "UPSERT_TASK"; payload: Task }
  | { type: "DELETE_TASK"; payload: { taskId: string } }
  | { type: "SET_TASK_STATUS"; payload: { taskId: string; status: TaskStatus } }
  | { type: "REORDER_TASK"; payload: { taskId: string; status: TaskStatus; index: number } }
  | { type: "ADD_REFLECTION"; payload: ReflectionEntry }
  | { type: "UPSERT_REFLECTION"; payload: ReflectionEntry }
  | { type: "SET_REFLECTION_STATUS"; payload: { reflectionId: string; status: LearnStatus } }
  | { type: "REORDER_REFLECTION"; payload: { reflectionId: string; status: LearnStatus; index: number } }
  | { type: "DELETE_REFLECTION"; payload: { reflectionId: string } }
  | { type: "UPSERT_REFLECT_ENTRY"; payload: ReflectEntry }
  | { type: "DELETE_REFLECT_ENTRY"; payload: { reflectEntryId: string } }
  | { type: "UPSERT_KNOWLEDGE_NODE"; payload: KnowledgeNode }
  | { type: "DELETE_KNOWLEDGE_NODE"; payload: { nodeId: string } };

const AppStateContext = createContext<AppState | undefined>(undefined);
const AppDispatchContext = createContext<React.Dispatch<AppAction> | undefined>(undefined);

type OrderedItem<TStatus extends string> = {
  id: string;
  status: TStatus;
  sortOrder: number;
  createdAt: string;
};

function deleteKnowledgeBranch(nodes: KnowledgeNode[], nodeId: string): KnowledgeNode[] {
  const childIds = new Set<string>();
  const stack = [nodeId];

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (!currentId || childIds.has(currentId)) {
      continue;
    }

    childIds.add(currentId);
    nodes.forEach((node) => {
      if (node.parentId === currentId) {
        stack.push(node.id);
      }
    });
  }

  return nodes.filter((node) => !childIds.has(node.id));
}

function sortByOrderAndDate<TItem extends { sortOrder: number; createdAt: string }>(
  left: TItem,
  right: TItem,
): number {
  return left.sortOrder - right.sortOrder || left.createdAt.localeCompare(right.createdAt);
}

function normalizeStatusSortOrder<TStatus extends string, TItem extends OrderedItem<TStatus>>(
  items: TItem[],
  statuses: readonly TStatus[],
): TItem[] {
  const counters = Object.fromEntries(statuses.map((status) => [status, 0])) as Record<TStatus, number>;

  return [...items]
    .sort((left, right) => (left.status === right.status ? sortByOrderAndDate(left, right) : 0))
    .map((item) => ({
      ...item,
      sortOrder: counters[item.status]++,
    }));
}

function upsertById<TItem extends { id: string }>(items: TItem[], nextItem: TItem): TItem[] {
  return items.find((item) => item.id === nextItem.id)
    ? items.map((item) => (item.id === nextItem.id ? nextItem : item))
    : [nextItem, ...items];
}

function moveItemToPosition<TStatus extends string, TItem extends OrderedItem<TStatus>>(
  items: TItem[],
  itemId: string,
  status: TStatus,
  index: number,
  statuses: readonly TStatus[],
): TItem[] {
  const movingItem = items.find((item) => item.id === itemId);

  if (!movingItem) {
    return items;
  }

  const destination = items
    .filter((item) => (item.status === status ? item.id !== itemId : false))
    .sort(sortByOrderAndDate);
  const insertAt = Math.max(0, Math.min(index, destination.length));
  const nextDestination = [...destination];

  nextDestination.splice(insertAt, 0, {
    ...movingItem,
    status,
    sortOrder: insertAt,
  });

  const destinationOrder = new Map(nextDestination.map((item, order) => [item.id, order]));

  return normalizeStatusSortOrder(
    items.map((item) =>
      item.id === itemId
        ? { ...movingItem, status, sortOrder: insertAt }
        : item.status === status && destinationOrder.has(item.id)
          ? { ...item, sortOrder: destinationOrder.get(item.id) ?? item.sortOrder }
          : item,
    ),
    statuses,
  );
}

function appendToStatusEnd<TStatus extends string, TItem extends OrderedItem<TStatus>>(
  items: TItem[],
  itemId: string,
  status: TStatus,
  statuses: readonly TStatus[],
): TItem[] {
  const targetIndex = items.filter((item) => item.status === status && item.id !== itemId).length;
  return moveItemToPosition(items, itemId, status, targetIndex, statuses);
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "HYDRATE":
      return action.payload;
    case "SET_VIEW":
      return {
        ...state,
        preferences: {
          ...state.preferences,
          selectedView: action.payload,
        },
      };
    case "UPSERT_TASK": {
      return {
        ...state,
        tasks: normalizeStatusSortOrder(upsertById(state.tasks, action.payload), TASK_STATUSES),
      };
    }
    case "DELETE_TASK": {
      return {
        ...state,
        tasks: normalizeStatusSortOrder(
          state.tasks.filter((task) => task.id !== action.payload.taskId),
          TASK_STATUSES,
        ),
      };
    }
    case "SET_TASK_STATUS": {
      const task = state.tasks.find((entry) => entry.id === action.payload.taskId);
      if (!task) {
        return state;
      }

      return {
        ...state,
        tasks: appendToStatusEnd(state.tasks, task.id, action.payload.status, TASK_STATUSES),
      };
    }
    case "REORDER_TASK":
      return {
        ...state,
        tasks: moveItemToPosition(
          state.tasks,
          action.payload.taskId,
          action.payload.status,
          action.payload.index,
          TASK_STATUSES,
        ),
      };
    case "ADD_REFLECTION": {
      return {
        ...state,
        reflections: normalizeStatusSortOrder(
          [action.payload, ...state.reflections],
          LEARN_STATUSES,
        ),
      };
    }
    case "UPSERT_REFLECTION": {
      return {
        ...state,
        reflections: normalizeStatusSortOrder(
          upsertById(state.reflections, action.payload),
          LEARN_STATUSES,
        ),
      };
    }
    case "SET_REFLECTION_STATUS":
      return {
        ...state,
        reflections: appendToStatusEnd(
          state.reflections,
          action.payload.reflectionId,
          action.payload.status,
          LEARN_STATUSES,
        ),
      };
    case "REORDER_REFLECTION":
      return {
        ...state,
        reflections: moveItemToPosition(
          state.reflections,
          action.payload.reflectionId,
          action.payload.status,
          action.payload.index,
          LEARN_STATUSES,
        ),
      };
    case "DELETE_REFLECTION": {
      return {
        ...state,
        reflections: normalizeStatusSortOrder(
          state.reflections.filter((reflection) => reflection.id !== action.payload.reflectionId),
          LEARN_STATUSES,
        ),
      };
    }
    case "UPSERT_REFLECT_ENTRY": {
      return {
        ...state,
        reflectEntries: upsertById(state.reflectEntries, action.payload),
      };
    }
    case "DELETE_REFLECT_ENTRY":
      return {
        ...state,
        reflectEntries: state.reflectEntries.filter(
          (entry) => entry.id !== action.payload.reflectEntryId,
        ),
      };
    case "UPSERT_KNOWLEDGE_NODE": {
      return {
        ...state,
        knowledgeNodes: recalculateKnowledgeProgress(
          upsertById(state.knowledgeNodes, action.payload),
        ),
      };
    }
    case "DELETE_KNOWLEDGE_NODE":
      return {
        ...state,
        knowledgeNodes: recalculateKnowledgeProgress(
          deleteKnowledgeBranch(state.knowledgeNodes, action.payload.nodeId),
        ),
      };
    default:
      return state;
  }
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const hydratedRef = useRef(false);

  useEffect(() => {
    startTransition(() => {
      dispatch({
        type: "HYDRATE",
        payload: loadAppState(),
      });
    });
    hydratedRef.current = true;
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }

    saveAppState(state);
  }, [state]);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppState {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider");
  }

  return context;
}

export function useAppDispatch(): React.Dispatch<AppAction> {
  const context = useContext(AppDispatchContext);
  if (!context) {
    throw new Error("useAppDispatch must be used within AppStateProvider");
  }

  return context;
}

export function createTask(overrides: Partial<Task>): Task {
  return {
    id: overrides.id ?? createId("task"),
    title: overrides.title ?? "",
    description: overrides.description ?? "",
    status: overrides.status ?? "todo",
    createdAt: overrides.createdAt ?? new Date().toISOString(),
    sortOrder: overrides.sortOrder ?? -1,
  };
}

export function createReflection(overrides: Partial<ReflectionEntry>): ReflectionEntry {
  return {
    id: overrides.id ?? createId("reflection"),
    title: overrides.title ?? "",
    status: overrides.status ?? "to-learn",
    description: overrides.description ?? "",
    createdAt: overrides.createdAt ?? new Date().toISOString(),
    sortOrder: overrides.sortOrder ?? -1,
  };
}

export function createReflectEntry(overrides: Partial<ReflectEntry>): ReflectEntry {
  return {
    id: overrides.id ?? createId("reflect"),
    goal: overrides.goal ?? "",
    reflection: overrides.reflection ?? "",
    createdAt: overrides.createdAt ?? new Date().toISOString(),
    completedAt: overrides.completedAt ?? null,
  };
}

export function createKnowledgeNode(overrides: Partial<KnowledgeNode>): KnowledgeNode {
  return {
    id: overrides.id ?? createId(overrides.kind ?? "node"),
    kind: overrides.kind ?? "domain",
    name: overrides.name ?? "",
    description: overrides.description ?? "",
    progress: overrides.progress ?? 0,
    parentId: overrides.parentId ?? null,
    sortOrder: overrides.sortOrder ?? 0,
  };
}
