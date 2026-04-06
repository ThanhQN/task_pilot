import type { KnowledgeNode, KnowledgeNodeKind } from "@/lib/types";
import { average, clamp } from "@/lib/utils";

export interface KnowledgeAtlasSubtopic extends KnowledgeNode {
  kind: "subtopic";
  matchesSearch: boolean;
}

export interface KnowledgeAtlasTopic extends KnowledgeNode {
  kind: "topic";
  matchesSearch: boolean;
  subtopics: KnowledgeAtlasSubtopic[];
}

export interface KnowledgeAtlasDomain extends KnowledgeNode {
  kind: "domain";
  matchesSearch: boolean;
  topics: KnowledgeAtlasTopic[];
}

export interface KnowledgeStats {
  domainCount: number;
  topicCount: number;
  subtopicCount: number;
  averageProgress: number;
}

function sortNodes(left: KnowledgeNode, right: KnowledgeNode): number {
  if (left.sortOrder !== right.sortOrder) {
    return left.sortOrder - right.sortOrder;
  }

  return left.name.localeCompare(right.name);
}

function createChildrenMap(nodes: KnowledgeNode[]): Map<string | null, KnowledgeNode[]> {
  const map = new Map<string | null, KnowledgeNode[]>();

  nodes.forEach((node) => {
    const siblings = map.get(node.parentId) ?? [];
    siblings.push(node);
    map.set(node.parentId, siblings);
  });

  map.forEach((siblings) => siblings.sort(sortNodes));
  return map;
}

function createNodeMap(nodes: KnowledgeNode[]): Map<string, KnowledgeNode> {
  return new Map(nodes.map((node) => [node.id, node] as const));
}

function matchesNode(node: KnowledgeNode, normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }

  const haystack = `${node.name} ${node.description}`.toLocaleLowerCase();
  return haystack.includes(normalizedQuery);
}

function matchesTree(node: KnowledgeNode, childrenMap: Map<string | null, KnowledgeNode[]>, normalizedQuery: string): boolean {
  if (matchesNode(node, normalizedQuery)) {
    return true;
  }

  const children = childrenMap.get(node.id) ?? [];
  return children.some((child) => matchesTree(child, childrenMap, normalizedQuery));
}

function buildDomainAtlas(
  domain: KnowledgeNode,
  childrenMap: Map<string | null, KnowledgeNode[]>,
  normalizedQuery: string,
): KnowledgeAtlasDomain {
  const topics = (childrenMap.get(domain.id) ?? [])
    .filter((node) => node.kind === "topic")
    .filter((topic) => matchesTree(topic, childrenMap, normalizedQuery))
    .map((topic) => ({
      ...topic,
      kind: "topic" as const,
      matchesSearch: matchesNode(topic, normalizedQuery),
      subtopics: (childrenMap.get(topic.id) ?? [])
        .filter((node) => node.kind === "subtopic")
        .filter((subtopic) => matchesTree(subtopic, childrenMap, normalizedQuery))
        .map((subtopic) => ({
          ...subtopic,
          kind: "subtopic" as const,
          matchesSearch: matchesNode(subtopic, normalizedQuery),
        })),
    }));

  return {
    ...domain,
    kind: "domain",
    matchesSearch: matchesNode(domain, normalizedQuery),
    topics,
  };
}

export function recalculateKnowledgeProgress(nodes: KnowledgeNode[]): KnowledgeNode[] {
  const childrenMap = createChildrenMap(nodes);

  function calculateNodeProgress(node: KnowledgeNode): number {
    const children = childrenMap.get(node.id) ?? [];

    if (node.kind === "subtopic" || children.length === 0) {
      return clamp(node.progress);
    }

    return average(children.map(calculateNodeProgress));
  }

  return nodes.map((node) => ({
    ...node,
    progress: node.kind === "subtopic" ? clamp(node.progress) : calculateNodeProgress(node),
  }));
}

export function selectKnowledgeAtlas(
  nodes: KnowledgeNode[],
  query = "",
): KnowledgeAtlasDomain[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const childrenMap = createChildrenMap(nodes);

  return (childrenMap.get(null) ?? [])
    .filter((node) => node.kind === "domain")
    .filter((domain) => matchesTree(domain, childrenMap, normalizedQuery))
    .map((domain) => buildDomainAtlas(domain, childrenMap, normalizedQuery));
}

export function selectKnowledgeNodeById(
  nodes: KnowledgeNode[],
  nodeId: string | null,
): KnowledgeNode | null {
  if (!nodeId) {
    return null;
  }

  return createNodeMap(nodes).get(nodeId) ?? null;
}

export function selectKnowledgeChildren(
  nodes: KnowledgeNode[],
  parentId: string | null,
  kind?: KnowledgeNodeKind,
): KnowledgeNode[] {
  const children = createChildrenMap(nodes).get(parentId) ?? [];
  return kind ? children.filter((node) => node.kind === kind) : children;
}

export function selectKnowledgeBreadcrumbs(
  nodes: KnowledgeNode[],
  nodeId: string | null,
): KnowledgeNode[] {
  const nodeMap = createNodeMap(nodes);
  const breadcrumbs: KnowledgeNode[] = [];
  let currentId = nodeId;

  while (currentId) {
    const node = nodeMap.get(currentId);
    if (!node) {
      break;
    }

    breadcrumbs.unshift(node);
    currentId = node.parentId;
  }

  return breadcrumbs;
}

export function selectKnowledgeStats(nodes: KnowledgeNode[]): KnowledgeStats {
  const domains = nodes.filter((node) => node.kind === "domain");
  const topics = nodes.filter((node) => node.kind === "topic");
  const subtopics = nodes.filter((node) => node.kind === "subtopic");

  return {
    domainCount: domains.length,
    topicCount: topics.length,
    subtopicCount: subtopics.length,
    averageProgress: average(domains.map((domain) => domain.progress)),
  };
}
