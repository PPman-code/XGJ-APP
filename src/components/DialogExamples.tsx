import { useRef, useState } from 'react';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { DialogTextarea } from './ui/DialogTextarea';
import { Input } from './ui/Input';

const examples = [
  { label: '输入框 · 有说明', variant: 'ios', paired: true, input: 'single', description: true },
  { label: '输入框 · 无说明', variant: 'ios', paired: true, input: 'single', description: false },
  { label: '三行输入框 · 字数限制', variant: 'ios', paired: true, input: 'counted', description: false },
  { label: '文字按钮 · 单按钮', variant: 'ios', paired: false, input: null, description: true },
  { label: '文字按钮 · 双按钮', variant: 'ios', paired: true, input: null, description: true },
  { label: '实底按钮 · 单按钮', variant: 'buttons', paired: false, input: null, description: true },
  { label: '实底按钮 · 双按钮', variant: 'buttons', paired: true, input: null, description: true },
] as const;

export function DialogExamples() {
  const [example, setExample] = useState<(typeof examples)[number]>();
  const [value, setValue] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);

  return <section className="demo-section" aria-labelledby="dialog-demo-title">
    <div className="section-heading"><h2 id="dialog-demo-title">对话框</h2></div>
    <div className="demo-card stack">
      {examples.map(item => <Button key={item.label} variant="soft" onClick={event => {
        trigger.current = event.currentTarget;
        setValue('');
        setExample(item);
      }}>{item.label}</Button>)}
    </div>
    <Dialog open={Boolean(example)} onOpenChange={open => { if (!open) setExample(undefined); }}
      title={example?.input === 'counted' ? '填写备注' : example?.input === 'single' ? '修改标题' : '提示'}
      variant={example?.variant} finalFocus={trigger}
      actions={example?.paired ? [{ label: '取消' }, { label: '确定' }] : [{ label: '确定' }]}>
      {example?.description && <p>{example.input ? '请输入新的标题。' : '请确认信息后继续。'}</p>}
      {example?.input === 'single' && <Input label="新标题" layout="external" hideLabel
        value={value} onValueChange={setValue} placeholder="请输入标题" />}
      {example?.input === 'counted' && <DialogTextarea label="备注" placeholder="请输入备注"
        value={value} onValueChange={setValue} maxLength={200} />}
    </Dialog>
  </section>;
}
