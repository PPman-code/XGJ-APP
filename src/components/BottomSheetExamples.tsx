import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { BottomSheet } from './ui/BottomSheet';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { Input } from './ui/Input';
import { SheetActions, SheetChoiceGroup, SheetSelectionList } from './ui/SheetContent';

const labels = { basic: '基础弹层', selection: '选择弹层', long: '长内容弹层', instant: '即时单选', multiple: '多选列表', filter: '分组筛选', editor: '填写表单', steps: '多步骤填写' };
const options = ['紧凑', '默认', '宽松'].map(value => ({ value, label: value }));

export function BottomSheetExamples() {
  const [mode, setMode] = useState<keyof typeof labels | null>(null);
  const [selected, setSelected] = useState('默认');
  const [draft, setDraft] = useState(selected);
  const [multiple, setMultiple] = useState(['默认']);
  const [multipleDraft, setMultipleDraft] = useState(multiple);
  const [filters, setFilters] = useState(['临加学员']);
  const [filterDraft, setFilterDraft] = useState(filters);
  const [saved, setSaved] = useState<{ name: string; note: string } | null>(null);
  const toggle = (values: string[], value: string) => values.includes(value) ? values.filter(item => item !== value) : [...values, value];
  const trigger = useRef<HTMLButtonElement | null>(null);
  const editorMode = mode === 'editor' || mode === 'steps' ? mode : null;
  const title = `${labels[mode ?? 'basic']}示例`;

  function openExample(value: keyof typeof labels, button: HTMLButtonElement) {
    trigger.current = button;
    setDraft(selected);
    setMultipleDraft(multiple);
    setFilterDraft(filters);
    setMode(value);
  }

  return <section className="demo-section" aria-labelledby="sheet-demo-title">
    <div className="section-heading"><h2 id="sheet-demo-title">底部弹层</h2></div>
    <div className="stack">
      <div className="demo-card stack">
        <div className="sheet-demo-scenario">
          <Button variant="soft" onClick={event => openExample('instant', event.currentTarget)}>即时单选</Button>
          <p className="sheet-demo-caption">选中即收起，也可从顶部下滑。</p>
          <p className="sheet-demo-caption">当前选择：{selected}</p>
        </div>
        <div className="sheet-demo-scenario">
          <Button variant="soft" onClick={event => openExample('editor', event.currentTarget)}>填写表单</Button>
          <p className="sheet-demo-caption">下滑时保持打开，退出时保护未保存的内容。</p>
        </div>
        <div className="sheet-demo-scenario">
          <Button variant="soft" onClick={event => openExample('steps', event.currentTarget)}>多步骤填写</Button>
          <p className="sheet-demo-caption">进入备注后，左上返回只退一层，保留表单草稿。</p>
        </div>
        {saved && <p role="status" className="sheet-demo-caption">已保存：{saved.name}{saved.note && ` · ${saved.note}`}</p>}
      </div>
      <div className="demo-card stack">
        {(['basic', 'selection', 'multiple', 'filter', 'long'] as const).map(value => <Button key={value} variant="soft" onClick={event => openExample(value, event.currentTarget)}>{labels[value]}</Button>)}
        <p className="sheet-demo-caption">多选结果：{multiple.join('、') || '无'}</p>
      </div>
    </div>
    <BottomSheet open={mode !== null && !editorMode} onOpenChange={open => { if (!open) setMode(null); }} title={title} finalFocus={trigger}
      footer={mode === 'instant' ? undefined : mode === 'selection' ? <SheetActions secondary={{ label: '取消', onClick: () => setMode(null) }} primary={{ label: '确认', onClick: () => { setSelected(draft); setMode(null); } }} />
        : mode === 'multiple' ? <SheetActions secondary={{ label: '取消', onClick: () => setMode(null) }} primary={{ label: '确认', onClick: () => { setMultiple(multipleDraft); setMode(null); } }} />
        : mode === 'filter' ? <SheetActions secondary={{ label: '重置', onClick: () => setFilterDraft([]) }} primary={{ label: '确认', onClick: () => { setFilters(filterDraft); setMode(null); } }} />
        : <SheetActions primary={{ label: '知道了', onClick: () => setMode(null) }} />}>
      {mode === 'selection' ? <SheetSelectionList label="弹层示例选项" options={options} value={draft} onChange={setDraft} indicator="dot" />
        : mode === 'instant' ? <SheetSelectionList label="即时单选示例" options={options} value={selected} onChange={value => { setSelected(value); setMode(null); }} onReselect={() => setMode(null)} />
        : mode === 'multiple' ? <SheetSelectionList multiple label="多选示例" options={options} value={multipleDraft} onToggle={value => setMultipleDraft(current => toggle(current, value))} />
        : mode === 'filter' ? <SheetChoiceGroup label="学员范围" options={['试听学员', '临加学员', '临调学员', '补课学员'].map(value => ({ value, label: value }))} value={filterDraft} onToggle={value => setFilterDraft(current => toggle(current, value))} hint="确认后提交，关闭时不提交。" />
        : mode === 'long' ? <div className="sheet-demo-rows">{Array.from({ length: 24 }, (_, i) => <p key={i}>内容条目 {i + 1} · 上下滚动查看，底部操作保持可见。</p>)}</div>
          : <p className="sheet-demo-copy">用于承载说明、选择或表单。标题和底部操作保持固定，内容区域独立滚动；关闭后回到打开弹层的按钮。</p>}
    </BottomSheet>
    <EditorExample mode={editorMode} finalFocus={trigger} onClose={() => setMode(null)} onSave={setSaved} />
  </section>;
}

function EditorExample({ mode, finalFocus, onClose, onSave }: {
  mode: 'editor' | 'steps' | null;
  finalFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onSave: (value: { name: string; note: string }) => void;
}) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [nameError, setNameError] = useState(false);
  const editorBody = useRef<HTMLDivElement>(null);
  const noteIntro = useRef<HTMLParagraphElement>(null);
  const noteTrigger = useRef<HTMLButtonElement>(null);
  const wasInNote = useRef(false);

  useLayoutEffect(() => {
    if (noteOpen) noteIntro.current?.focus();
    else if (wasInNote.current) noteTrigger.current?.focus();
    wasInNote.current = noteOpen;
  }, [noteOpen]);

  function close() {
    setName('');
    setNote('');
    setNameError(false);
    onClose();
  }

  function leaveCurrentStep() {
    if (noteOpen) setNoteOpen(false);
    else close();
  }

  function requestExit() {
    const dirty = noteOpen ? noteDraft !== note : name !== '' || note !== '';
    if (dirty) setDiscard(true);
    else leaveCurrentStep();
  }

  function save() {
    if (noteOpen) {
      setNote(noteDraft);
      setNoteOpen(false);
      return;
    }
    if (!name.trim()) {
      setNameError(true);
      editorBody.current?.querySelector('input')?.focus();
      return;
    }
    onSave({ name: name.trim(), note });
    close();
  }

  return <BottomSheet open={mode !== null} mode="editor" onOpenChange={open => { if (!open) close(); }} onCloseRequest={requestExit}
    title={noteOpen ? '填写备注' : mode === 'steps' ? '多步骤填写' : '填写表单'} onBack={noteOpen ? requestExit : undefined}
    className={mode === 'steps' ? 'sheet-demo-wizard' : undefined} finalFocus={finalFocus}
    footer={<SheetActions primary={{ label: noteOpen ? '保存备注' : '保存', onClick: save }} />}>
    <div ref={editorBody} className="stack">
      {noteOpen ? <>
        <p className="sheet-demo-caption" ref={noteIntro} tabIndex={-1}>备注先存到当前表单，回到上一步后仍可修改。</p>
        <Input label="备注" layout="external" multiline value={noteDraft} onValueChange={setNoteDraft} placeholder="填写备注" />
      </> : <>
        <Input label="名称" layout="external" required value={name} onValueChange={value => { setName(value); setNameError(false); }}
          placeholder="填写名称" status={nameError ? 'error' : undefined} description={nameError ? '请填写名称' : undefined} />
        {mode === 'steps' ? <>
          <Button ref={noteTrigger} variant="soft" onClick={() => { setNoteDraft(note); setNoteOpen(true); }}>填写备注</Button>
          {note && <p className="sheet-demo-caption">备注：{note}</p>}
        </> : <Input label="备注" layout="external" multiline optional value={note} onValueChange={setNote} placeholder="填写备注" />}
      </>}
    </div>
    <Dialog stacked open={discard} onOpenChange={setDiscard} title="放弃本次修改？"
      actions={[{ label: '继续编辑' }, { label: '放弃修改', danger: true, onSelect: leaveCurrentStep }]}>
      {noteOpen ? '本次未保存的备注将被丢弃。' : '本次填写的内容将被丢弃。'}
    </Dialog>
  </BottomSheet>;
}
