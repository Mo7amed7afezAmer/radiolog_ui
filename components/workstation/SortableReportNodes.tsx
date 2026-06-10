'use client';
import React, { CSSProperties } from 'react';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, DragEndEvent, DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import { GripVertical, Trash2, Command } from 'lucide-react';
import { ReportNode } from '@/types';
import s from '@/styles/workstation/ReportPanel.module.css';

// ─── Sortable Item Component ──────────────────────────────────────────────────
function SortableReportNode({
  node, index, isSigned, isAbnormal, isCommandActive, isEditing,
  displayMode, reportStyle, onNodeChange, onDeleteNode, onCommandToggle,
  onEditingChange, onFocus, getBullets, RichEditorComponent,
}: {
  node: ReportNode;
  index: number;
  isSigned: boolean;
  isAbnormal: boolean;
  isCommandActive: boolean;
  isEditing: boolean;
  displayMode: 'organ' | 'findings';
  reportStyle: CSSProperties;
  onNodeChange: (id: string, text: string) => void;
  onDeleteNode: (id: string, name: string) => void;
  onCommandToggle: (id: string) => void;
  onEditingChange: (id: string | null) => void;
  onFocus: () => void;
  getBullets: (node: ReportNode) => Array<{ isAbnormal: boolean; text: string }>;
  RichEditorComponent: React.ComponentType<any>;
}) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging, isOver,
  } = useSortable({ id: node.id, disabled: isSigned });

  const isFinding = !['technique', 'impression'].includes(node.name.toLowerCase());

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        s.node,
        isAbnormal ? s.nodeAbnormal : '',
        isDragging ? s.nodeDragging : '',
        isOver ? s.nodeDragOver : '',
      ].filter(Boolean).join(' ')}
    >
      {/* Drag handle */}
      {!isSigned && (
        <div className={s.dragHandle} {...attributes} {...listeners}>
          <GripVertical size={13} />
        </div>
      )}

      {/* Header row */}
      {!isFinding ? (
        <div className={s.structHeader}>
          <div className={s.structHeaderLeft}>
            <h3 className={s.sectionTitle}>{node.name.toUpperCase()}</h3>
            {isAbnormal && <span className={s.badgeAbnormal}>abnormal</span>}
          </div>
          {!isSigned && (
            <div className={s.nodeActions}>
              <button
                className={`${s.actionBtn} ${isCommandActive ? s.actionBtnActive : ''}`}
                onClick={() => onCommandToggle(node.id)}
              >
                <Command size={11} />
              </button>
              <button
                className={`${s.actionBtn} ${s.actionBtnDanger}`}
                onClick={() => onDeleteNode(node.id, node.name)}
              >
                <Trash2 size={11} />
              </button>
            </div>
          )}
        </div>
      ) : (
        !isSigned && (
          <div className={s.findingActions}>
            <span className={s.findingName}>{node.name}</span>
            <button
              className={`${s.actionBtn} ${s.actionBtnSm} ${isCommandActive ? s.actionBtnActive : ''}`}
              onClick={() => onCommandToggle(node.id)}
            >
              <Command size={10} />
            </button>
            <button
              className={`${s.actionBtn} ${s.actionBtnSm} ${s.actionBtnDanger}`}
              onClick={() => onDeleteNode(node.id, node.name)}
            >
              <Trash2 size={10} />
            </button>
          </div>
        )
      )}

      {/* Content */}
      {isFinding ? (
        isEditing && !isSigned ? (
          <RichEditorComponent
            id={`editor-${node.id}`}
            value={node.text}
            onChange={(v: string) => onNodeChange(node.id, v)}
            onBlur={() => setTimeout(() => onEditingChange(null), 200)}
            onFocus={() => {
              onEditingChange(node.id);
              onFocus();
            }}
            style={reportStyle}
            placeholder={`Findings for ${node.name}...`}
          />
        ) : (
          <div
            className={s.findingView}
            onClick={() => !isSigned && onEditingChange(node.id)}
          >
            {getBullets(node).map((b, bi) => (
              <div key={bi} className={s.bullet} style={reportStyle}>
                <span className={s.bulletDot}>•</span>
                <div>
                  {displayMode === 'organ' ? (
                    <>
                      <strong className={s.bulletOrgan}>{node.name}:</strong>
                      <span
                        className={s.bulletText}
                        dangerouslySetInnerHTML={{ __html: '  ' + b.text }}
                      />
                    </>
                  ) : (
                    <span
                      className={s.bulletText}
                      dangerouslySetInnerHTML={{ __html: b.text }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <RichEditorComponent
          id={`editor-${node.id}`}
          value={node.text}
          onChange={(v: string) => onNodeChange(node.id, v)}
          disabled={isSigned}
          onFocus={() => {
            onEditingChange(node.id);
            onFocus();
          }}
          style={{ ...reportStyle, marginTop: 4 }}
          placeholder={`Write ${node.name}...`}
        />
      )}
    </div>
  );
}

// ─── Sortable Container ───────────────────────────────────────────────────────
export function SortableReportNodesContainer({
  nodes, isSigned, displayMode, reportStyle,
  onNodesReorder, onNodeChange, onDeleteNode, onCommandToggle,
  onEditingChange, activeCommandId, editingNodeId, onFocus,
  getBullets, RichEditorComponent,
}: {
  nodes: ReportNode[];
  isSigned: boolean;
  displayMode: 'organ' | 'findings';
  reportStyle: CSSProperties;
  onNodesReorder: (reorderedNodes: ReportNode[]) => void;
  onNodeChange: (id: string, text: string) => void;
  onDeleteNode: (id: string, name: string) => void;
  onCommandToggle: (id: string) => void;
  onEditingChange: (id: string | null) => void;
  activeCommandId: string | null;
  editingNodeId: string | null;
  onFocus: () => void;
  getBullets: (node: ReportNode) => Array<{ isAbnormal: boolean; text: string }>;
  RichEditorComponent: React.ComponentType<any>;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      distance: 8, // 8px minimum movement before drag starts
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    // Optional: Add haptic feedback or other start logic
    console.log('[v0] Drag started:', event.active.id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = nodes.findIndex((node) => node.id === active.id);
      const newIndex = nodes.findIndex((node) => node.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedNodes = arrayMove(nodes, oldIndex, newIndex);
        onNodesReorder(reorderedNodes);
        console.log('[v0] Nodes reordered:', oldIndex, '->', newIndex);
      }
    }
  };

  const nodeIds = nodes.map((node) => node.id);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={nodeIds} strategy={verticalListSortingStrategy}>
        <div className={s.nodesList}>
          {nodes.map((node, index) => {
            const isFinding = !['technique', 'impression'].includes(
              node.name.toLowerCase()
            );
            const isAbnormal = !node.isNormal;
            const isCommandActive = activeCommandId === node.id;
            const isEditing = editingNodeId === node.id || isCommandActive;

            return (
              <SortableReportNode
                key={node.id}
                node={node}
                index={index}
                isSigned={isSigned}
                isAbnormal={isAbnormal}
                isCommandActive={isCommandActive}
                isEditing={isEditing}
                displayMode={displayMode}
                reportStyle={reportStyle}
                onNodeChange={onNodeChange}
                onDeleteNode={onDeleteNode}
                onCommandToggle={onCommandToggle}
                onEditingChange={onEditingChange}
                onFocus={onFocus}
                getBullets={getBullets}
                RichEditorComponent={RichEditorComponent}
              />
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}
