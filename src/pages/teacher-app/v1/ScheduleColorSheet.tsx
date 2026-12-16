import { useId, useState, type RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Icon } from '../../../components/ui/Icon';
import { Popover } from '../../../components/ui/Popover';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { Tabs } from '../../../components/ui/Tabs';
import {
  colorDimensionOptions,
  hasCustomScheduleColors,
  isCustomColorDimension,
  scheduleCardColor,
  scheduleCardDetails,
  scheduleCategoryColor,
  scheduleColorCategories,
  scheduleColorPhases,
  scheduleInfoOptions,
  scheduleSwatches,
  type ScheduleColorPhase,
  type ScheduleColorTab,
  type ScheduleColorValue,
  type ScheduleSwatch,
} from './schedule-color-model';
import './schedule-color.css';

const previewLesson = {
  course: '创意美术',
  instructor: '李老师',
  campus: '城东校区',
  room: '教室 02',
  students: ['陈小宇', '周子涵'],
  advisor: '吴老师',
  teachingForm: '集体班',
  openingStatus: 'started',
} as const;

export function ScheduleColorSheet({ value, finalFocus, onOpenChange, onConfirm }: {
  value: ScheduleColorValue;
  finalFocus: RefObject<HTMLButtonElement | null>;
  onOpenChange: (open: boolean) => void;
  onConfirm: (value: ScheduleColorValue) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [tab, setTab] = useState<ScheduleColorTab>('background');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const dimension = draft.dimension;
  const dimensionLabel = colorDimensionOptions.find(option => option.value === dimension)?.label;
  const customDimension = isCustomColorDimension(dimension) ? dimension : null;
  const categories: readonly { value: string; label: string }[] = customDimension ? scheduleColorCategories[customDimension] : [];
  const category = categories.find(item => item.value === activeCategory) ?? categories[0];
  const previewPhase = dimension === 'state' ? category.value as ScheduleColorPhase : 'upcoming';
  const previewColor = customDimension
    ? scheduleCategoryColor(customDimension, category.value, draft)
    : scheduleCardColor({ ...previewLesson, phase: previewPhase }, draft);
  const previewStatus = customDimension ? category.label : scheduleColorPhases[0].label;
  const editingSwatch = customDimension ? draft.swatches[customDimension]?.[category.value] : undefined;

  function restoreCurrentColors() {
    if (!customDimension) return;
    setDraft(current => {
      const swatches = { ...current.swatches };
      delete swatches[customDimension];
      return { ...current, swatches };
    });
  }

  function selectSwatch(swatch: ScheduleSwatch) {
    if (!customDimension) return;
    setDraft(current => ({
      ...current,
      swatches: {
        ...current.swatches,
        [customDimension]: { ...current.swatches[customDimension], [category.value]: swatch },
      },
    }));
  }

  const tabItems: { value: ScheduleColorTab; label: string; id: string; panelId: string }[] = [
    { value: 'background', label: '背景色', id: `${id}-tab-background`, panelId: `${id}-panel-background` },
    { value: 'info', label: '展示信息', id: `${id}-tab-info`, panelId: `${id}-panel-info` },
  ];
  const activeTab = tabItems.find(item => item.value === tab) ?? tabItems[0];

  return (
    <BottomSheet
      open
      onOpenChange={onOpenChange}
      title="周课表显示设置"
      finalFocus={finalFocus}
      className="schedule-color-sheet"
      subHeader={<div className="schedule-color-dimensions">
        <span>配色方式</span>
        <PopoverMenu
          label="配色方式"
          trigger={<button type="button" className="schedule-color-dimension-trigger" aria-label={`配色方式：${dimensionLabel}`}>
            {dimensionLabel}<Icon name="down" size="sm" />
          </button>}
          actions={colorDimensionOptions.map(option => ({
            key: option.value,
            label: option.label,
            onSelect: () => {
              if (dimension === option.value) return;
              setDraft(current => ({ ...current, dimension: option.value }));
              setActiveCategory(null);
            },
          }))}
        />
      </div>}
      footer={<div className="schedule-color-footer">
        <div className="schedule-color-sync">
          <Checkbox
            className="schedule-color-others"
            variant="square"
            label="同步到其他课表"
            checked={draft.applyToOthers}
            onChange={checked => setDraft(current => ({ ...current, applyToOthers: checked }))}
          />
          <Popover
            appearance="dark"
            placement="top-start"
            label="同步到其他课表说明"
            trigger={<button type="button" className="icon-button touch-target schedule-color-sync-help" aria-label="同步到其他课表说明">
              <Icon name="question-circle" size="sm" />
            </button>}
            content="勾选后，点击「应用」会将配色和展示信息同步到其他课表。"
          />
        </div>
        <Button className="schedule-color-apply" onClick={() => onConfirm(draft)}>应用</Button>
      </div>}
    >
      <section className="schedule-color-preview" aria-label="效果预览">
        <div className="schedule-color-preview-heading">
          <span className="schedule-color-preview-label">效果预览</span>
          {hasCustomScheduleColors(dimension, draft) && <button type="button" className="schedule-color-reset" onClick={restoreCurrentColors}>
            恢复默认
          </button>}
        </div>
        <div className="schedule-week-lesson schedule-color-preview-card" data-phase={previewPhase} {...previewColor}>
          <b>10:30–11:30</b>
          {draft.visibleInfo.includes('className') && <strong>{previewLesson.course} · A 班</strong>}
          {scheduleCardDetails(previewLesson, draft.visibleInfo).map(({ field, text }) => (
            <span key={field} className="schedule-week-detail" data-field={field}>{text}</span>
          ))}
          <span className="schedule-week-status">{previewStatus}</span>
        </div>
      </section>

      <Tabs
        className="schedule-color-tabs"
        label="周课表显示设置分类"
        layout="content"
        value={tab}
        onValueChange={setTab}
        items={tabItems}
      />

      <div className="schedule-color-panel" role="tabpanel" id={activeTab.panelId} aria-labelledby={activeTab.id}>
        {tab === 'background' && <>
          {customDimension && <div className="schedule-color-capsules" role="group" aria-label="选择配色对象">
            {categories.map(option => <button
              key={option.value}
              type="button"
              className="schedule-color-capsule"
              aria-pressed={category.value === option.value}
              onClick={() => setActiveCategory(option.value)}
            >
              <span className="schedule-color-chip" {...scheduleCategoryColor(customDimension, option.value, draft)} aria-hidden="true" />
              <span>{option.label}</span>
            </button>)}
          </div>}

          {customDimension ? <>
            <div className="schedule-color-swatch-label">选择颜色</div>
            <div className="schedule-color-swatches" role="group" aria-label="选择颜色">
              {scheduleSwatches.map(swatch => {
                const selected = editingSwatch === swatch.value;
                return <button
                  key={swatch.value}
                  type="button"
                  className="schedule-color-swatch"
                  aria-label={swatch.label}
                  aria-pressed={selected}
                  onClick={() => selectSwatch(swatch.value)}
                >
                  <span className="schedule-color-swatch-chip" style={swatch.style}>
                    {selected && <Icon name="check" size="sm" className="schedule-color-swatch-check" />}
                  </span>
                </button>;
              })}
            </div>
          </> : <p className="schedule-color-hint">
            {draft.dimension === 'instructor'
              ? '按任课老师自动分配颜色，同一老师的课节保持同一种颜色。'
              : draft.dimension === 'course'
                ? '按上课课程自动分配颜色，同一课程的课节保持同一种颜色。'
                : '按上课教室自动分配颜色，同一教室的课节保持同一种颜色。'}
          </p>}
        </>}

        {tab === 'info' && <div className="schedule-color-options">
          {scheduleInfoOptions.map(option => (
            <Checkbox
              key={option.value}
              variant="square"
              label={option.label}
              checked={draft.visibleInfo.includes(option.value)}
              onChange={checked => setDraft(current => ({
                ...current,
                visibleInfo: checked
                  ? [...current.visibleInfo, option.value]
                  : current.visibleInfo.filter(field => field !== option.value),
              }))}
            />
          ))}
        </div>}
      </div>

    </BottomSheet>
  );
}
