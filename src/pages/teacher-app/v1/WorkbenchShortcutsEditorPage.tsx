import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import {
  defaultShortcutIds,
  resolveShortcutItems,
  workbenchModuleGroups,
  type WorkbenchModuleItem,
} from './workbench-shortcuts';
import './workbench-shortcuts-editor.css';

interface DragState {
  id: string;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  active: boolean;
}

function ShortcutGlyph({ item }: { item: WorkbenchModuleItem }) {
  if (item.icon) {
    return (
      <span className="workbench-feature-icon" data-tone={item.tone} aria-hidden="true">
        <Icon name={item.icon} size="lg" />
      </span>
    );
  }
  return <span className="workbench-module-placeholder shortcuts-editor-placeholder" data-tone={item.tone} aria-hidden="true" />;
}

/** 编辑首页/工作台常用功能：上方支持减号移除与拖动排序，下方支持加号加入并在满 4 个时提示替换最后一个。 */
export function WorkbenchShortcutsEditorPage({
  preview,
  shortcutIds,
  onChangeShortcuts,
  onBack,
}: {
  preview: boolean;
  shortcutIds: readonly string[];
  onChangeShortcuts: (nextIds: string[]) => void;
  onBack: () => void;
}) {
  const toast = useToast();
  const selectedItems = resolveShortcutItems(shortcutIds);
  const [pendingReplace, setPendingReplace] = useState<WorkbenchModuleItem | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTranslate, setDragTranslate] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<DragState | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    shortcutIds.forEach((id, index) => {
      if (id === draggingId) return;
      const el = slotRefs.current[index];
      const prev = prevRects.get(id);
      if (!el || !prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      void el.offsetWidth;
      el.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = '';
    });

    prevRectsRef.current = new Map();
  }, [shortcutIds, draggingId]);

  function removeShortcut(id: string) {
    onChangeShortcuts(shortcutIds.filter(itemId => itemId !== id));
  }

  function addShortcut(item: WorkbenchModuleItem) {
    if (shortcutIds.includes(item.id)) return;
    if (shortcutIds.length < 4) {
      onChangeShortcuts([...shortcutIds, item.id]);
      return;
    }
    setPendingReplace(item);
  }

  function confirmReplaceLast() {
    if (!pendingReplace) return;
    const next = [...shortcutIds.slice(0, 3), pendingReplace.id];
    onChangeShortcuts(next);
    setPendingReplace(null);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>, id: string) {
    if ((event.target as HTMLElement).closest('button')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      grabOffsetX: event.clientX - rect.left,
      grabOffsetY: event.clientY - rect.top,
      active: false,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
      drag.active = true;
      setDraggingId(drag.id);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const currentIndex = shortcutIds.indexOf(drag.id);
    if (currentIndex === -1) return;

    const currentSlot = slotRefs.current[currentIndex];
    const grid = currentSlot?.offsetParent as HTMLElement | null;
    if (!currentSlot || !grid) return;
    const gridRect = grid.getBoundingClientRect();

    // Find closest un-transformed slot center for responsive, natural swapping.
    let targetIndex = currentIndex;
    let bestDistance = Infinity;
    slotRefs.current.forEach((slot, index) => {
      if (!slot || index >= shortcutIds.length) return;
      const centerX = gridRect.left + slot.offsetLeft + slot.offsetWidth / 2;
      const centerY = gridRect.top + slot.offsetTop + slot.offsetHeight / 2;
      const dist = Math.hypot(event.clientX - centerX, event.clientY - centerY);
      if (dist < bestDistance) {
        bestDistance = dist;
        targetIndex = index;
      }
    });

    if (targetIndex !== currentIndex) {
      const rects = new Map<string, DOMRect>();
      shortcutIds.forEach((id, index) => {
        const el = slotRefs.current[index];
        if (el) rects.set(id, el.getBoundingClientRect());
      });
      prevRectsRef.current = rects;

      const targetSlot = slotRefs.current[targetIndex];
      const next = [...shortcutIds];
      const [moved] = next.splice(currentIndex, 1);
      next.splice(targetIndex, 0, moved);
      onChangeShortcuts(next);

      if (targetSlot) {
        const baseLeft = gridRect.left + targetSlot.offsetLeft;
        const baseTop = gridRect.top + targetSlot.offsetTop;
        setDragTranslate({
          x: event.clientX - baseLeft - drag.grabOffsetX,
          y: event.clientY - baseTop - drag.grabOffsetY,
        });
      }
      return;
    }

    const baseLeft = gridRect.left + currentSlot.offsetLeft;
    const baseTop = gridRect.top + currentSlot.offsetTop;
    setDragTranslate({
      x: event.clientX - baseLeft - drag.grabOffsetX,
      y: event.clientY - baseTop - drag.grabOffsetY,
    });
  }

  function handlePointerEnd() {
    dragRef.current = null;
    setDraggingId(null);
    setDragTranslate({ x: 0, y: 0 });
  }

  const lastSelected = selectedItems[selectedItems.length - 1];

  return (
    <AppPage
      title="编辑常用功能"
      preview={preview}
      backIcon="left"
      backLabel="返回工作台"
      onBack={onBack}
      actions={
        <Button
          variant="text"
          size="sm"
          className="shortcuts-editor-reset"
          onClick={() => {
            onChangeShortcuts([...defaultShortcutIds]);
            toast.showToast({ message: '已恢复默认常用功能' });
          }}
        >
          重置
        </Button>
      }
    >
      <div className="shortcuts-editor">
        <section className="home-card shortcuts-editor-card" aria-labelledby="shortcuts-selected-heading">
          <div className="home-card-heading">
            <h2 id="shortcuts-selected-heading">首页常用功能</h2>
            <span className="shortcuts-editor-hint">{selectedItems.length}/4 · 拖动排序</span>
          </div>
          {selectedItems.length > 0 ? (
            <div className="home-grid shortcuts-editor-grid">
              {selectedItems.map((item, index) => {
                const isDragging = draggingId === item.id;
                return (
                  <div
                    key={item.id}
                    ref={el => { slotRefs.current[index] = el; }}
                    data-shortcut-slot={index}
                    className={`shortcuts-editor-item shortcuts-editor-item--draggable${isDragging ? ' is-dragging' : ''}`}
                    style={isDragging ? { transform: `translate3d(${dragTranslate.x}px, ${dragTranslate.y}px, 0) scale(1.08)` } : undefined}
                    onPointerDown={event => handlePointerDown(event, item.id)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                  >
                  <div className="shortcuts-editor-tile">
                    <ShortcutGlyph item={item} />
                    <button
                      type="button"
                      className="shortcut-corner-btn shortcut-corner-btn--remove"
                      aria-label={`移除${item.label}`}
                      onClick={() => removeShortcut(item.id)}
                    >
                      <Icon name="minus-circle-fill" size="md" />
                    </button>
                  </div>
                  <span className="shortcuts-editor-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="shortcuts-editor-empty">暂未添加常用功能，点击下方图标右上角加号添加</p>
          )}
        </section>

        {workbenchModuleGroups.map((group, groupIndex) => (
          <section
            key={group.label}
            className="home-card shortcuts-editor-card"
            aria-labelledby={`shortcuts-group-${groupIndex}`}
          >
            <div className="home-card-heading">
              <h2 id={`shortcuts-group-${groupIndex}`}>{group.label}</h2>
            </div>
            <div className="home-grid shortcuts-editor-grid">
              {group.entries.map(item => {
                const added = shortcutIds.includes(item.id);
                return (
                  <div key={item.id} className={`shortcuts-editor-item${added ? ' is-added' : ''}`} aria-disabled={added || undefined}>
                    <div className="shortcuts-editor-tile">
                      <ShortcutGlyph item={item} />
                      {!added && (
                        <button
                          type="button"
                          className="shortcut-corner-btn shortcut-corner-btn--add"
                          aria-label={`添加${item.label}到常用功能`}
                          onClick={() => addShortcut(item)}
                        >
                          <Icon name="plus-circle-fill" size="md" />
                        </button>
                      )}
                    </div>
                    <span className="shortcuts-editor-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Dialog
        open={Boolean(pendingReplace)}
        onOpenChange={open => { if (!open) setPendingReplace(null); }}
        title="常用功能已满"
        actions={[
          { label: '取消' },
          { label: '替换', onSelect: confirmReplaceLast },
        ]}
      >
        {pendingReplace && lastSelected
          ? `常用功能最多 4 个，是否替换最后一个“${lastSelected.label}”？`
          : ''}
      </Dialog>
    </AppPage>
  );
}
