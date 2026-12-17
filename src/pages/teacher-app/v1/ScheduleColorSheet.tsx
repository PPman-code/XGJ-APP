import { useId, useRef, useState, type RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Icon } from '../../../components/ui/Icon';
import { Popover } from '../../../components/ui/Popover';
import { SheetSelectionList } from '../../../components/ui/SheetContent';
import { Tag } from '../../../components/ui/Tag';
import { Tabs } from '../../../components/ui/Tabs';
import {
  colorDimensionOptions,
  hasScheduleTabChanges,
  isCustomColorDimension,
  resetScheduleColorTab,
  scheduleCardColor,
  scheduleCardDetails,
  scheduleCategoryColor,
  scheduleColorCategories,
  scheduleColorPhases,
  scheduleDefaultSwatch,
  scheduleInfoOptions,
  scheduleStatusColor,
  scheduleStatusTagProps,
  scheduleSwatches,
  type ColorDimension,
  type ScheduleColorPhase,
  type ScheduleColorTab,
  type ScheduleColorValue,
  type SchedulePaletteSwatch,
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
  const dimensionTrigger = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(value);
  const [tab, setTab] = useState<ScheduleColorTab>('background');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [labelPhase, setLabelPhase] = useState<ScheduleColorPhase>('upcoming');
  const [dimensionOpen, setDimensionOpen] = useState(false);
  const editingLabels = tab === 'label';

  const dimension = draft.dimension;
  const dimensionLabel = colorDimensionOptions.find(option => option.value === dimension)?.label;
  const customDimension = isCustomColorDimension(dimension) ? dimension : null;
  const categories: readonly { value: string; label: string }[] = customDimension ? scheduleColorCategories[customDimension] : [];
  const category = categories.find(item => item.value === activeCategory) ?? categories[0];
  const previewPhase = editingLabels ? labelPhase : dimension === 'state' ? category.value as ScheduleColorPhase : 'upcoming';
  // 按任课老师 / 按课程 / 按上课教室是随机分色，预览统一用品牌色（tone-a 走课节默认的品牌浅底 + 品牌色条）。
  const previewColor = !customDimension
    ? { 'data-tone': 'tone-a' as const }
    : editingLabels
      ? scheduleCardColor({ ...previewLesson, phase: previewPhase }, draft)
      : scheduleCategoryColor(customDimension, category.value, draft);
  const previewStatus = !editingLabels && customDimension
    ? category.label
    : scheduleColorPhases.find(item => item.value === previewPhase)?.label;
  const previewStatusColor = editingLabels || !customDimension || customDimension === 'state'
    ? scheduleStatusTagProps(previewPhase, draft)
    : { tone: 'brand' as const };
  const editingSwatch = editingLabels
    ? draft.labelSwatches?.[labelPhase]
    : customDimension ? draft.swatches[customDimension]?.[category.value] : undefined;
  const defaultSwatch = scheduleDefaultSwatch(
    editingLabels ? null : customDimension,
    editingLabels ? labelPhase : category?.value ?? '',
  );
  // 默认色和下面色板重复的那一格（校管家紫 / 中性灰）只保留第一格「默认」，色板里去掉重复项。
  const paletteSwatches = scheduleSwatches.filter(swatch => swatch.value !== defaultSwatch.duplicateSwatch);

  function selectDefaultSwatch() {
    if (editingLabels) {
      // 回到默认：去掉这个状态的标签自定义色，跟随状态自带的品牌 / 中性色。
      setDraft(current => {
        if (!current.labelSwatches?.[labelPhase]) return current;
        const labelSwatches = { ...current.labelSwatches };
        delete labelSwatches[labelPhase];
        return { ...current, labelSwatches };
      });
      return;
    }
    if (!customDimension) return;
    setDraft(current => {
      const currentSwatches = current.swatches[customDimension];
      if (!currentSwatches?.[category.value]) return current;
      const dimensionSwatches = { ...currentSwatches };
      delete dimensionSwatches[category.value];
      return { ...current, swatches: { ...current.swatches, [customDimension]: dimensionSwatches } };
    });
  }

  function selectSwatch(swatch: SchedulePaletteSwatch) {
    if (editingLabels) {
      setDraft(current => ({
        ...current,
        labelSwatches: { ...current.labelSwatches, [labelPhase]: swatch },
      }));
      return;
    }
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
    { value: 'label', label: '标签颜色', id: `${id}-tab-label`, panelId: `${id}-panel-label` },
    { value: 'info', label: '展示信息', id: `${id}-tab-info`, panelId: `${id}-panel-info` },
  ];
  const activeTab = tabItems.find(item => item.value === tab) ?? tabItems[0];
  // 「恢复默认」放在「选择颜色」标题右边（展示信息页签放在选项上方右对齐），只在当前页签有改动时出现，
  // 点击只恢复当前页签下的操作，不影响其它页签和底部的同步选项。
  const resetAction = hasScheduleTabChanges(tab, draft)
    ? <Button variant="text" size="sm" icon="refresh" className="schedule-color-reset" onClick={() => setDraft(current => resetScheduleColorTab(tab, current))}>恢复默认</Button>
    : null;

  function selectDimension(value: string) {
    const next = value as ColorDimension;
    setDimensionOpen(false);
    if (next === dimension) return;
    setDraft(current => ({ ...current, dimension: next }));
    setActiveCategory(null);
  }

  return (<>
    {/* 标题下的提示：设置只对当前老师生效，不影响其他人。 */}
    <BottomSheet
      open
      onOpenChange={next => {
        if (!next && dimensionOpen) return;
        onOpenChange(next);
      }}
      title="周课表显示设置"
      finalFocus={finalFocus}
      className="schedule-color-sheet"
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
      {/* 预览区不再显示「效果预览」标题，直接展示微型课节卡；「恢复默认」按页签放在「选择颜色」标题右边（只恢复当前页签的操作）。 */}
      <section className="schedule-color-preview" aria-label="效果预览">
        {/* 设置只对当前老师生效这条提示贴近预览：放在预览卡上方、和预览卡左缘对齐。 */}
        <p className="schedule-color-preview-hint">
          <Icon name="info-circle" size="xs" />
          <span>设置的效果仅对你生效，不影响其他人，请放心修改！</span>
        </p>
        <div className="schedule-week-lesson schedule-color-preview-card" data-phase={previewPhase} {...previewColor}>
          <b>10:30–11:30</b>
          {draft.visibleInfo.includes('className') && <strong>{previewLesson.course} · A 班</strong>}
          {scheduleCardDetails(previewLesson, draft.visibleInfo).map(({ field, text }) => (
            <span key={field} className="schedule-week-detail" data-field={field}>{text}</span>
          ))}
          <Tag size="sm" className="schedule-week-status" {...previewStatusColor}>{previewStatus}</Tag>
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
        {/* 「配色方式」只属于「背景色」：控制课节卡片的底色来源，放到背景色页签的最上面（标签颜色 / 展示信息与它无关，不再常驻在页签上方）。
            左边是 14px 分组标题，右边是当前方式 + 下拉图标（和以前一样文字加下拉图标，点开二级选择弹层）。 */}
        {tab === 'background' && <div className="schedule-color-section-head">
          <span className="schedule-color-section-title">配色方式</span>
          <button
            type="button"
            ref={dimensionTrigger}
            className="schedule-color-dimension-trigger"
            aria-label={`配色方式：${dimensionLabel}`}
            aria-haspopup="dialog"
            onClick={() => setDimensionOpen(true)}
          >
            {dimensionLabel}<Icon name="down" size="sm" />
          </button>
        </div>}
        {editingLabels && <div className="schedule-color-capsules" role="group" aria-label="选择标签状态">
          {scheduleColorPhases.map(option => <button
            key={option.value}
            type="button"
            className="schedule-color-capsule"
            aria-pressed={labelPhase === option.value}
            onClick={() => setLabelPhase(option.value)}
          >
            <span className="schedule-color-chip" data-tone={option.value === 'upcoming' ? undefined : 'tone-neutral'}
              {...scheduleStatusColor(option.value, draft)} aria-hidden="true" />
            <span>{option.label}</span>
          </button>)}
        </div>}
        {tab === 'background' && customDimension && <div className="schedule-color-capsules" role="group" aria-label="选择配色对象">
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

        {(editingLabels || (tab === 'background' && customDimension)) && <>
          <div className="schedule-color-swatch-label">
            <span className="schedule-color-section-title">选择颜色</span>
            {resetAction}
          </div>
          {/* 背景色页签的色块用浅色底 + 左侧实色条（和课节卡背景一致）；标签颜色页签用实色色块。 */}
          <div
            className={`schedule-color-swatches ${editingLabels ? 'schedule-color-swatches--solid' : 'schedule-color-swatches--fill'}`}
            role="group"
            aria-label="选择颜色"
          >
            {/* 「默认」放第一格：没单独选过颜色时就是选中态，色块按当前分类展示课表默认色，下面带「默认」小字标明。 */}
            <button
              type="button"
              className="schedule-color-swatch schedule-color-swatch--default"
              aria-label="默认"
              aria-pressed={editingSwatch === undefined}
              onClick={selectDefaultSwatch}
            >
              <span
                className="schedule-color-swatch-chip"
                data-swatch={defaultSwatch.swatch}
                style={defaultSwatch.style}
              >
                {editingSwatch === undefined && <Icon name="check-circle-fill" size="sm" className="schedule-color-swatch-check" />}
                <span className="schedule-color-swatch-default-tag" aria-hidden="true">默认</span>
              </span>
            </button>
            {paletteSwatches.map(swatch => {
              const selected = editingSwatch === swatch.value;
              return <button
                key={swatch.value}
                type="button"
                className="schedule-color-swatch"
                data-swatch={swatch.value}
                aria-label={swatch.label}
                aria-pressed={selected}
                onClick={() => selectSwatch(swatch.value)}
              >
                <span className="schedule-color-swatch-chip" style={swatch.style}>
                  {selected && <Icon name="check-circle-fill" size="sm" className="schedule-color-swatch-check" />}
                </span>
              </button>;
            })}
          </div>
        </>}
        {tab === 'background' && !customDimension && <p className="schedule-color-hint">
          {draft.dimension === 'instructor'
            ? '按任课老师自动分配颜色，同一老师的课节保持同一种颜色。'
            : draft.dimension === 'course'
              ? '按上课课程自动分配颜色，同一课程的课节保持同一种颜色。'
              : '按上课教室自动分配颜色，同一教室的课节保持同一种颜色。'}
        </p>}

        {/* 展示信息页签：左边「勾选展示字段」标题 + 右边「恢复默认」（和「选择颜色」标题行一致，只恢复本页签的展示项）；
            选项和筛选弹层的平铺选项一样（无勾选图标、一行三个、选中品牌浅底 + 品牌边框文字）。 */}
        {tab === 'info' && <>
          <div className="schedule-color-swatch-label schedule-color-swatch-label--lead">
            <span className="schedule-color-section-title">勾选展示字段</span>
            {resetAction}
          </div>
          <div className="schedule-color-options sheet-filter-chips" role="group" aria-label="勾选展示字段">
            {scheduleInfoOptions.map(option => {
              const selected = draft.visibleInfo.includes(option.value);
              return <Button
                key={option.value}
                variant="soft"
                className="sheet-choice-option"
                aria-pressed={selected}
                onClick={() => setDraft(current => ({
                  ...current,
                  visibleInfo: selected
                    ? current.visibleInfo.filter(field => field !== option.value)
                    : [...current.visibleInfo, option.value],
                }))}
              >
                {option.label}
              </Button>;
            })}
          </div>
        </>}
      </div>

    </BottomSheet>
    {dimensionOpen && <BottomSheet
      open
      stacked
      stackLevel={2}
      mode="selection"
      title="配色方式"
      onOpenChange={open => { if (!open) setDimensionOpen(false); }}
      finalFocus={dimensionTrigger}
    >
      <SheetSelectionList
        label="配色方式"
        options={colorDimensionOptions.map(option => ({ value: option.value, label: option.label }))}
        value={dimension}
        onChange={selectDimension}
        onReselect={() => setDimensionOpen(false)}
      />
    </BottomSheet>}
  </>);
}
