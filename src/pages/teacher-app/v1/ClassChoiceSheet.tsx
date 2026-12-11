import { useState, type RefObject } from 'react';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { SheetActions } from '../../../components/ui/SheetContent';
import { SearchSelectionSheet } from './SearchSelectionSheet';
import { CLASS_TYPES, type ClassChoiceOption, type ClassType } from './class-choice-model';

export type { ClassChoiceOption, ClassType } from './class-choice-model';

/**
 * 业务组件：选择班级。班级不再依赖先选课程，列表里直接给全部班级，选中后由调用方回填课程。
 * 搜索框右侧带筛选入口（只有图标）：班级类型 + 是否包含结业班级。
 */
export function ClassChoiceSheet({ open, onOpenChange, title = '选择班级', classes, value, onSelect, preview = false, finalFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  classes: readonly ClassChoiceOption[];
  value: string;
  onSelect: (title: string) => void;
  preview?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}) {
  // 已应用的筛选与筛选弹层里的草稿分开，弹层取消时不影响列表。
  // 班级类型是多选，空数组表示「全部」；「全部」与具体类型互斥，选中它等于清空其余选项。
  const [includeGraduated, setIncludeGraduated] = useState(false);
  const [types, setTypes] = useState<ClassType[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftGraduated, setDraftGraduated] = useState(false);
  const [draftTypes, setDraftTypes] = useState<ClassType[]>([]);

  const filtered = includeGraduated || types.length > 0;
  const visible = classes.filter(item => (includeGraduated || !item.graduated)
    && (types.length === 0 || types.includes(item.type ?? '常规班级')));

  function openFilter() {
    setDraftGraduated(includeGraduated);
    setDraftTypes([...types]);
    setFilterOpen(true);
  }

  function toggleDraftType(option: ClassType) {
    setDraftTypes(current => (current.includes(option)
      ? current.filter(item => item !== option)
      : CLASS_TYPES.filter(item => item === option || current.includes(item))));
  }

  return <>
    <SearchSelectionSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      options={visible.map(item => ({ value: item.title, label: item.title }))}
      value={value}
      onSelect={onSelect}
      searchLabel="搜索班级"
      searchPlaceholder="搜索班级名称"
      emptyText={filtered ? '没有符合筛选条件的班级' : '没有匹配的班级'}
      countUnit="个"
      preview={preview}
      finalFocus={finalFocus}
      searchAccessory={<button
        type="button"
        className="sheet-filter-trigger touch-target"
        data-active={filtered || undefined}
        aria-label="筛选班级"
        aria-haspopup="dialog"
        aria-expanded={filterOpen}
        onClick={openFilter}
      >
        <Icon name="list-filter" size="base" />
      </button>}
    />
    <BottomSheet stacked open={filterOpen} onOpenChange={setFilterOpen} title="筛选班级"
      footer={<SheetActions
        secondary={{ label: '重置', onClick: () => { setDraftGraduated(false); setDraftTypes([]); } }}
        primary={{ label: '确定', onClick: () => { setIncludeGraduated(draftGraduated); setTypes([...draftTypes]); setFilterOpen(false); } }}
      />}>
      <div className="sheet-filter-panel">
        {/* 两组都用「排课方式」那套标签规格；班级类型可多选，「全部」= 一个都不选。 */}
        <p className="sheet-filter-label">班级状态</p>
        <div className="sheet-filter-chips" data-columns="2" role="group" aria-label="班级状态">
          {[false, true].map(graduated => (
            <Button
              key={String(graduated)}
              className="sheet-choice-option"
              variant="soft"
              aria-pressed={draftGraduated === graduated}
              onClick={() => setDraftGraduated(graduated)}
            >
              {graduated ? '含结业班级' : '不含结业班级'}
            </Button>
          ))}
        </div>
        <p className="sheet-filter-label">班级类型</p>
        <div className="sheet-filter-chips" data-columns="4" role="group" aria-label="班级类型">
          <Button
            className="sheet-choice-option"
            variant="soft"
            aria-pressed={draftTypes.length === 0}
            onClick={() => setDraftTypes([])}
          >全部</Button>
          {CLASS_TYPES.map(option => (
            <Button
              key={option}
              className="sheet-choice-option"
              variant="soft"
              aria-pressed={draftTypes.includes(option)}
              onClick={() => toggleDraftType(option)}
            >
              {option}
            </Button>
          ))}
        </div>
      </div>
    </BottomSheet>
  </>;
}
