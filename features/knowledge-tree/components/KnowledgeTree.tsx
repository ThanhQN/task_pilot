"use client";

import { useDeferredValue, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Textarea } from "@/components/ui/Field";
import {
  selectKnowledgeAtlas,
  selectKnowledgeBreadcrumbs,
  selectKnowledgeChildren,
  selectKnowledgeNodeById,
  type KnowledgeAtlasDomain,
  type KnowledgeAtlasSubtopic,
  type KnowledgeAtlasTopic,
} from "@/lib/progress";
import type { KnowledgeNodeKind } from "@/lib/types";
import { clamp, percentLabel } from "@/lib/utils";
import { createKnowledgeNode, useAppDispatch, useAppState } from "@/state/app-state";

import styles from "./KnowledgeTree.module.css";

type BranchNode = KnowledgeAtlasDomain | KnowledgeAtlasTopic | KnowledgeAtlasSubtopic;

const kindLabels: Record<KnowledgeNodeKind, string> = {
  domain: "Domain",
  topic: "Topic",
  subtopic: "Subtopic",
};

function nextChildKind(kind: KnowledgeNodeKind | null): KnowledgeNodeKind | null {
  if (kind === "domain") {
    return "topic";
  }

  if (kind === "topic") {
    return "subtopic";
  }

  return kind === null ? "domain" : null;
}

function BranchCard({
  node,
  depth,
  expandedIds,
  selectedNodeId,
  onSelect,
  onToggle,
}: {
  node: BranchNode;
  depth: number;
  expandedIds: Set<string>;
  selectedNodeId: string | null;
  onSelect: (nodeId: string) => void;
  onToggle: (nodeId: string) => void;
}) {
  const hasChildren = node.kind !== "subtopic" && (node.kind === "domain" ? node.topics.length > 0 : node.subtopics.length > 0);
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedNodeId === node.id;
  const branchStyle = { "--branch-depth": depth } as React.CSSProperties;

  return (
    <div className={styles.branchRow} style={branchStyle}>
      <article
        className={`${styles.branchCard} ${styles[`branch${node.kind[0].toUpperCase()}${node.kind.slice(1)}`]} ${
          isSelected ? styles.branchCardSelected : ""
        }`}
      >
        <div className={styles.branchHeader}>
          <div className={styles.branchTitleGroup}>
            {hasChildren ? (
              <button
                aria-expanded={isExpanded}
                className={styles.branchToggle}
                onClick={() => onToggle(node.id)}
                type="button"
              >
                {isExpanded ? "▾" : "▸"}
              </button>
            ) : (
              <span aria-hidden className={styles.branchSpacer} />
            )}
            <button className={styles.branchSurface} onClick={() => onSelect(node.id)} type="button">
              <span className={styles.branchTitle}>{node.name}</span>
              <span className={styles.branchActions}>
                <strong className={styles.branchProgress}>{percentLabel(node.progress)}</strong>
              </span>
            </button>
          </div>
        </div>

        {hasChildren && isExpanded ? (
          <div className={styles.branchChildren}>
            {node.kind === "domain"
              ? node.topics.map((topic) => (
                  <BranchCard
                    depth={depth + 1}
                    expandedIds={expandedIds}
                    key={topic.id}
                    node={topic}
                    onSelect={onSelect}
                    onToggle={onToggle}
                    selectedNodeId={selectedNodeId}
                  />
                ))
              : node.subtopics.map((subtopic) => (
                  <BranchCard
                    depth={depth + 1}
                    expandedIds={expandedIds}
                    key={subtopic.id}
                    node={subtopic}
                    onSelect={onSelect}
                    onToggle={onToggle}
                    selectedNodeId={selectedNodeId}
                  />
                ))}
          </div>
        ) : null}
      </article>
    </div>
  );
}

export function KnowledgeTree() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(state.knowledgeNodes.filter((node) => node.kind === "domain").map((node) => node.id)),
  );
  const [editor, setEditor] = useState({
    nodeId: null as string | null,
    name: "",
    description: "",
    progress: 0,
  });
  const [createState, setCreateState] = useState({
    open: false,
    parentId: null as string | null,
    kind: "domain" as KnowledgeNodeKind,
    name: "",
    description: "",
    progress: 0,
  });
  const [deleteArmedFor, setDeleteArmedFor] = useState<string | null>(null);

  const atlas = selectKnowledgeAtlas(state.knowledgeNodes, deferredSearchQuery);
  const fallbackNodeId = state.knowledgeNodes.find((node) => node.kind === "domain")?.id ?? null;
  const showingRootCreate =
    createState.open && createState.kind === "domain" && createState.parentId === null;
  const effectiveSelectedNodeId =
    showingRootCreate
      ? null
      : selectedNodeId && selectKnowledgeNodeById(state.knowledgeNodes, selectedNodeId)
        ? selectedNodeId
        : fallbackNodeId;
  const selectedNode = selectKnowledgeNodeById(state.knowledgeNodes, effectiveSelectedNodeId);
  const breadcrumbs = selectKnowledgeBreadcrumbs(state.knowledgeNodes, effectiveSelectedNodeId);
  const editorState =
    selectedNode && editor.nodeId === selectedNode.id
      ? editor
      : {
          nodeId: selectedNode?.id ?? null,
          name: selectedNode?.name ?? "",
          description: selectedNode?.description ?? "",
          progress: selectedNode?.progress ?? 0,
        };
  const createKind = nextChildKind(selectedNode?.kind ?? null);
  const showingChildCreateForm =
    Boolean(selectedNode) &&
    Boolean(createKind) &&
    createState.open &&
    createState.parentId === selectedNode?.id &&
    createState.kind === createKind;

  function toggleExpanded(nodeId: string) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }

  function focusNode(nodeId: string) {
    setSelectedNodeId(nodeId);
    setCreateState((current) =>
      current.open && current.parentId === null && current.kind === "domain"
        ? { ...current, open: false }
        : current,
    );
  }

  function saveSelectedNode() {
    if (!selectedNode || !editorState.name.trim()) {
      return;
    }

    dispatch({
      type: "UPSERT_KNOWLEDGE_NODE",
      payload: {
        ...selectedNode,
        name: editorState.name.trim(),
        description: editorState.description.trim(),
        progress:
          selectedNode.kind === "subtopic" ? clamp(editorState.progress) : selectedNode.progress,
      },
    });
  }

  function createNode() {
    if (!createState.name.trim()) {
      return;
    }

    const siblings = selectKnowledgeChildren(
      state.knowledgeNodes,
      createState.kind === "domain" ? null : createState.parentId,
      createState.kind,
    );

    const node = createKnowledgeNode({
      kind: createState.kind,
      parentId: createState.kind === "domain" ? null : createState.parentId,
      name: createState.name.trim(),
      description: createState.description.trim(),
      progress: createState.kind === "subtopic" ? clamp(createState.progress) : 0,
      sortOrder: siblings.length,
    });

    dispatch({ type: "UPSERT_KNOWLEDGE_NODE", payload: node });
    focusNode(node.id);
    if (node.parentId) {
      const parentId = node.parentId;
      setExpandedIds((current) => {
        const next = new Set(current);
        next.add(parentId);
        next.add(node.id);
        return next;
      });
    }
    setCreateState({
      open: false,
      parentId: node.parentId,
      kind: node.kind,
      name: "",
      description: "",
      progress: 0,
    });
  }

  function deleteSelectedNode() {
    if (!selectedNode) {
      return;
    }

    dispatch({
      type: "DELETE_KNOWLEDGE_NODE",
      payload: { nodeId: selectedNode.id },
    });
    setSelectedNodeId(selectedNode.parentId);
    setDeleteArmedFor(null);
  }

  return (
    <section className={styles.section}>
      <div className={styles.workspace}>
        <div className={styles.treeRegion}>
          <Card className={styles.treePanel}>
            <div className={styles.treeHeader}>
              <div>
                <p className={styles.panelEyebrow}>Known</p>
                <h3 className={styles.treeTitle}>Learning tree</h3>
              </div>
              <div className={styles.treeControls}>
                <div className={styles.searchField}>
                  <Input
                    aria-label="Search the tree"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search tree"
                    value={searchQuery}
                  />
                </div>
                <Button
                  onClick={() => {
                    setSelectedNodeId(null);
                    setCreateState({
                      open: true,
                      parentId: null,
                      kind: "domain",
                      name: "",
                      description: "",
                      progress: 0,
                    });
                  }}
                  size="small"
                  variant="secondary"
                >
                  Add domain
                </Button>
              </div>
            </div>

            {atlas.length === 0 ? (
              <EmptyState
                description={
                  deferredSearchQuery
                    ? "Try a different search or create a new domain."
                    : "Create your first domain to start the learning tree."
                }
                title={deferredSearchQuery ? "Nothing matches the search" : "The tree is empty"}
              />
            ) : (
              <div className={styles.treeMap}>
                <div className={styles.rootGrid}>
                  {atlas.map((domain) => (
                    <div className={styles.rootBranch} key={domain.id}>
                      <BranchCard
                        depth={0}
                        expandedIds={expandedIds}
                        node={domain}
                        onSelect={focusNode}
                        onToggle={toggleExpanded}
                        selectedNodeId={effectiveSelectedNodeId}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        <Card className={styles.detailPanel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.panelEyebrow}>Branch inspector</p>
              <h3 className={styles.panelTitle}>
                {selectedNode ? selectedNode.name : "Create your first domain"}
              </h3>
            </div>
            {selectedNode ? <span className={styles.kindBadge}>{kindLabels[selectedNode.kind]}</span> : null}
          </div>

          {selectedNode ? (
            <>
              <div className={styles.breadcrumbs} aria-label="Knowledge breadcrumbs">
                {breadcrumbs.map((crumb) => (
                  <button
                    className={styles.breadcrumb}
                    key={crumb.id}
                    onClick={() => focusNode(crumb.id)}
                    type="button"
                  >
                    {crumb.name}
                  </button>
                ))}
              </div>

              {showingChildCreateForm ? null : (
                <>
                  <form
                    className={styles.form}
                    onSubmit={(event) => {
                      event.preventDefault();
                      saveSelectedNode();
                    }}
                  >
                    <Field label={`${kindLabels[selectedNode.kind]} name`}>
                      <Input
                        onChange={(event) =>
                          setEditor({
                            ...editorState,
                            nodeId: selectedNode.id,
                            name: event.target.value,
                          })
                        }
                        value={editorState.name}
                      />
                    </Field>

                    <Field label="Description">
                      <Textarea
                        onChange={(event) =>
                          setEditor({
                            ...editorState,
                            nodeId: selectedNode.id,
                            description: event.target.value,
                          })
                        }
                        rows={4}
                        value={editorState.description}
                      />
                    </Field>

                    {selectedNode.kind === "subtopic" ? (
                      <Field hint="Only leaves keep direct manual progress." label="Leaf progress">
                        <div className={styles.sliderField}>
                          <Input
                            className={styles.sliderInput}
                            max={100}
                            min={0}
                            onChange={(event) =>
                              setEditor({
                                ...editorState,
                                nodeId: selectedNode.id,
                                progress: Number(event.target.value) || 0,
                              })
                            }
                            type="range"
                            value={editorState.progress}
                          />
                          <span className={styles.sliderValue}>{percentLabel(editorState.progress)}</span>
                        </div>
                      </Field>
                    ) : null}

                    <div className={styles.formActions}>
                      <Button type="submit">Save branch</Button>
                      {createKind ? (
                        <Button
                          onClick={() =>
                            setCreateState((current) => ({
                              open:
                                !(
                                  current.open &&
                                  current.parentId === selectedNode.id &&
                                  current.kind === createKind
                                ),
                              parentId: selectedNode.id,
                              kind: createKind,
                              name: "",
                              description: "",
                              progress: 0,
                            }))
                          }
                          type="button"
                          variant="secondary"
                        >
                          Add {createKind}
                        </Button>
                      ) : null}
                    </div>
                  </form>
                </>
              )}

              {createState.open &&
              createState.parentId === selectedNode.id &&
              createState.kind === createKind ? (
                <div className={styles.createPanel}>
                  <p className={styles.createTitle}>Create a new {createKind}</p>
                  <div className={styles.form}>
                    <Field label={`${kindLabels[createKind]} name`}>
                      <Input
                        onChange={(event) =>
                          setCreateState((current) => ({ ...current, name: event.target.value }))
                        }
                        value={createState.name}
                      />
                    </Field>
                    <Field label="Description">
                      <Textarea
                        onChange={(event) =>
                          setCreateState((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        rows={3}
                        value={createState.description}
                      />
                    </Field>
                    {createKind === "subtopic" ? (
                      <Field label="Starting progress">
                        <Input
                          max={100}
                          min={0}
                          onChange={(event) =>
                            setCreateState((current) => ({
                              ...current,
                              progress: Number(event.target.value) || 0,
                            }))
                          }
                          type="number"
                          value={createState.progress}
                        />
                      </Field>
                    ) : null}
                    <Button onClick={createNode}>Create {createKind}</Button>
                  </div>
                </div>
              ) : null}

              {showingChildCreateForm ? null : (
                <div className={styles.deleteZone}>
                  <div className={styles.deleteActions}>
                    <Button
                      onClick={() =>
                        setDeleteArmedFor((current) => (current === selectedNode.id ? null : selectedNode.id))
                      }
                      variant={deleteArmedFor === selectedNode.id ? "secondary" : "ghost"}
                    >
                      {deleteArmedFor === selectedNode.id ? "Cancel delete" : "Delete branch…"}
                    </Button>
                    {deleteArmedFor === selectedNode.id ? (
                      <Button onClick={deleteSelectedNode} variant="danger">
                        Confirm delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <EmptyState
                description="Start with a domain, then grow topics and leaves from there."
                title="No domains yet"
              />
              <div className={styles.createPanel}>
                <p className={styles.createTitle}>Create a domain</p>
                <div className={styles.form}>
                  <Field label="Domain name">
                    <Input
                      onChange={(event) =>
                        setCreateState((current) => ({ ...current, name: event.target.value }))
                      }
                      value={createState.name}
                    />
                  </Field>
                  <Field label="Description">
                    <Textarea
                      onChange={(event) =>
                        setCreateState((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                      rows={4}
                      value={createState.description}
                    />
                  </Field>
                  <Button onClick={createNode}>Create domain</Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </section>
  );
}
