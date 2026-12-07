import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Icon, type IconName } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { copyText } from '../../../lib/clipboard';
import { BusinessReportShortcuts } from './BusinessData';
import { airaPromptGroups } from './aira-prompt-groups';
import { AiraWelcome } from './AiraWelcome';

export type AiraContext = 'home' | 'data' | 'roll-call' | 'schedule' | 'charge' | 'orders';

export type AiraV3Message =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; text: string; time: Date; rating: 'like' | 'dislike' | null };

const replyTimeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

const airaContextConfig: Record<AiraContext, {
  teaser: string;
  placeholder: string;
  greeting: string;
  promptGroups: readonly (readonly string[])[];
}> = {
  home: {
    teaser: '帮你看看今天还有哪几节课没点名',
    placeholder: '今日还有哪些课未点名',
    greeting: '你好李老师，今天有 5 节课、3 节待点名，想先处理哪一项？',
    promptGroups: [[
      '今天还有哪几节课没点名？',
      '帮我看看今天的排课安排',
      '带我去给学员点名',
      '汇总本周各班出勤与课消情况',
    ], ...airaPromptGroups.slice(1)],
  },
  data: {
    teaser: '帮你分析本周实收趋势与满班率',
    placeholder: '聊聊经营数据或报表吧 ~',
    greeting: '已为你关联经营数据看板，可以随时问我实收、课消或老师排行。',
    promptGroups: [[
      '分析本周实收与课消变化趋势',
      '哪些班级满班率低于 50%？',
      '对比各位老师的课消排行',
      '本月新签和续费各占多少？',
    ], ['帮我看看本月各校区的实收排名', '本周哪个校区课消最多？', '汇总本月的退费情况', '看看近 7 天实收最高的是哪天']],
  },
  'roll-call': {
    teaser: '帮你汇总超时未点名的班级',
    placeholder: '问问点名或出勤情况吧 ~',
    greeting: '当前正在点名上下文，需要我帮你筛选超时未点名课程吗？',
    promptGroups: [[
      '列出今天所有未点名课程',
      '查看本周出勤异常的学员',
    ], ['帮我汇总本月各班的出勤率', '昨天还有哪些班级没有完成点名？']],
  },
  schedule: {
    teaser: '帮你查找空闲教室或冲突课次',
    placeholder: '问问课表或排课吧 ~',
    greeting: '已关联课表视图，可以帮你查老师空闲时段或教室占用。',
    promptGroups: [[
      '今天下午 17:00–19:00 哪位老师有空？',
      '帮我看看明天的排课表',
    ], ['帮我查一下本周有空的教室', '今天有哪些课程临时调课？']],
  },
  charge: {
    teaser: '帮你核对今日待收款与优惠方案',
    placeholder: '问问报名收费或订单吧 ~',
    greeting: '已关联报名收费页面，需要我帮你查询课程套餐或收费记录吗？',
    promptGroups: [[
      '今天新签和续费收款各多少？',
      '查看近期未完成的缴费订单',
    ], ['看看今天各校区的收款情况', '本周还有哪些课程费用待收？']],
  },
  orders: {
    teaser: '帮你检索待确认或退费订单',
    placeholder: '问问订单明细吧 ~',
    greeting: '已关联订单管理视图，可以直接问我某位学员或订单状态。',
    promptGroups: [[
      '列出本月待处理的退费订单',
      '汇总本周课程订单实收金额',
    ], ['帮我看看今天的订单状态', '这周有多少笔订单已付款？']],
  },
};

export type AiraShortcutTarget = 'charge' | 'schedule' | 'students' | 'courses';

const airaShortcuts: readonly { id: AiraShortcutTarget; label: string; icon: IconName }[] = [
  { id: 'charge', label: '收费', icon: 'aira-shortcut-charge' },
  { id: 'schedule', label: '课表', icon: 'aira-shortcut-schedule' },
  { id: 'students', label: '学员', icon: 'aira-shortcut-students' },
  { id: 'courses', label: '课程', icon: 'aira-shortcut-courses' },
];

function AiraShortcutsRow({ onShortcut }: { onShortcut: (target: AiraShortcutTarget) => void }) {
  return (
    <div className="v3-aira-shortcuts" aria-label="常用功能">
      {airaShortcuts.map(item => (
        <button key={item.id} type="button" className="v3-aira-shortcut" onClick={() => onShortcut(item.id)}>
          <span className="v3-aira-shortcut-icon" aria-hidden="true">
            <Icon name={item.icon} size="lg" />
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

function AiraComposerPill({
  placeholder,
  ariaLabel,
  responding = false,
  onStop,
  onSend,
}: {
  placeholder: string;
  ariaLabel: string;
  responding?: boolean;
  onStop?: () => void;
  onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [holding, setHolding] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || voiceMode) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [draft, voiceMode]);

  function submitDraft() {
    if (voiceMode) return;
    const text = draft.trim();
    if (!text) {
      toast.showToast({ message: '请输入消息' });
      return;
    }
    setDraft('');
    onSend(text);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    submitDraft();
  }

  return (
    <form className={voiceMode ? 'v3-aira-composer-pill is-voice' : 'v3-aira-composer-pill'} onSubmit={handleSubmit}>
      {voiceMode ? (
        <button
          type="button"
          className="v3-aira-hold-btn"
          data-holding={holding || undefined}
          onPointerDown={event => { if (event.isPrimary && event.button === 0) setHolding(true); }}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onClick={() => toast.showToast({ message: '语音输入暂未接入' })}
        >
          {holding ? '松开结束' : '按住说话'}
        </button>
      ) : (
        <textarea
          ref={textareaRef}
          rows={1}
          className="v3-aira-composer-input"
          aria-label={ariaLabel}
          placeholder={placeholder}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submitDraft();
            }
          }}
        />
      )}
      {responding ? (
        <button type="button" className="v3-aira-composer-btn is-stop" aria-label="停止生成" onClick={onStop}>
          <span aria-hidden="true" />
        </button>
      ) : !voiceMode && draft.trim() ? (
        <button type="submit" className="v3-aira-composer-btn is-send" aria-label="发送给 AIRA">
          <img src={`${import.meta.env.BASE_URL}pages/teacher-app/v1/home/nav-v3/send-ins-fill.svg`} width="16" height="16" alt="" />
        </button>
      ) : (
        <button
          type="button"
          className="v3-aira-composer-btn"
          aria-label={voiceMode ? '切换到键盘输入' : '切换到按住说话'}
          onClick={() => setVoiceMode(current => !current)}
        >
          <Icon name={voiceMode ? 'aira-keyboard' : 'aira-chat-mic'} size="base" />
        </button>
      )}
    </form>
  );
}

export function AiraBottomDock({ context, onSendPrompt, onShortcut, onReportShortcut }: {
  context: AiraContext;
  onOpenAira?: () => void;
  onSendPrompt: (text: string) => void;
  onShortcut?: (target: AiraShortcutTarget) => void;
  onReportShortcut?: () => void;
}) {
  const config = airaContextConfig[context];
  const showHomeShortcuts = context === 'home' && Boolean(onShortcut);
  const [reportsExpanded, setReportsExpanded] = useState(false);
  const [reportDrag, setReportDrag] = useState<{ height: number; stretch: number; progress: number } | null>(null);
  const latestDrag = useRef<{ height: number; stretch: number; progress: number } | null>(null);
  const gesture = useRef<{
    id: number; x: number; y: number; lastY: number; lastTime: number; velocity: number;
    height: number; maxHeight: number; dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const hasReports = Boolean(onReportShortcut);

  useEffect(() => {
    if (!hasReports || !reportsExpanded) return;
    const dashboard = dockRef.current?.parentElement?.querySelector(':scope > .product-scroll');
    if (!dashboard) return;
    const collapseReports = () => setReportsExpanded(false);
    dashboard.addEventListener('click', collapseReports, true);
    return () => dashboard.removeEventListener('click', collapseReports, true);
  }, [hasReports, reportsExpanded]);

  useEffect(() => {
    const el = dockRef.current;
    if (!el || !hasReports) return;
    const preventNativeScroll = (event: TouchEvent) => {
      if (gesture.current?.dragging) event.preventDefault();
    };
    el.addEventListener('touchmove', preventNativeScroll, { passive: false });
    return () => el.removeEventListener('touchmove', preventNativeScroll);
  }, [hasReports]);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!onReportShortcut || !event.isPrimary || event.button !== 0) return;
    const more = event.currentTarget.querySelector<HTMLElement>('.v3-data-report-more');
    if (!more) return;
    suppressClick.current = false;
    latestDrag.current = null;
    const now = performance.now();
    gesture.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, lastY: event.clientY, lastTime: now, velocity: 0,
      height: more.getBoundingClientRect().height, maxHeight: more.scrollHeight, dragging: false,
    };
  }

  function followSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const distance = start.y - event.clientY;
    if (!start.dragging) {
      const horizontal = Math.abs(start.x - event.clientX);
      if (horizontal >= 8 && horizontal > Math.abs(distance)) {
        gesture.current = null;
        return;
      }
      if (Math.abs(distance) < 6 || Math.abs(distance) <= horizontal) return;
      start.dragging = true;
      suppressClick.current = true;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on browsers that release capture implicitly.
      }
    }
    event.preventDefault();
    const now = performance.now();
    const dt = Math.max(1, now - start.lastTime);
    start.velocity = (start.lastY - event.clientY) / dt;
    start.lastY = event.clientY;
    start.lastTime = now;

    const requestedHeight = start.height + distance;
    const height = Math.max(0, Math.min(start.maxHeight, requestedHeight));
    const excess = requestedHeight - height;
    // Progressive elastic resistance: keeps following finger upward while increasing tension.
    const stretch = excess >= 0
      ? (84 * excess) / (84 + excess)
      : (36 * excess) / (72 + Math.abs(excess));
    const progress = start.maxHeight > 0 ? height / start.maxHeight : 0;
    const nextDrag = { height, stretch, progress };
    latestDrag.current = nextDrag;
    setReportDrag(nextDrag);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    if (!start.dragging) return;
    const lastHeight = latestDrag.current?.height ?? start.height;
    latestDrag.current = null;
    setReportDrag(null);
    if (cancelled) return;
    const distance = start.y - event.clientY;
    if (start.velocity > 0.25) setReportsExpanded(true);
    else if (start.velocity < -0.25) setReportsExpanded(false);
    else if (Math.abs(distance) >= 24) setReportsExpanded(distance > 0);
    else setReportsExpanded(lastHeight >= start.maxHeight * 0.45);
  }

  return (
    <div ref={dockRef} className={showHomeShortcuts || onReportShortcut ? 'v3-aira-dock' : 'v3-aira-dock v3-aira-dock--compact'}
      aria-label="AIRA 快捷对话"
      data-reports-expanded={onReportShortcut && reportsExpanded || undefined}
      data-reports-dragging={onReportShortcut && reportDrag !== null || undefined}
      style={onReportShortcut && reportDrag ? {
        '--report-dock-reveal': `${reportDrag.height}px`,
        '--report-dock-stretch': `${reportDrag.stretch}px`,
        '--report-dock-progress': `${reportDrag.progress}`,
      } as CSSProperties : undefined}
      onPointerDown={startSwipe}
      onPointerMove={followSwipe}
      onPointerUp={finishSwipe}
      onPointerCancel={event => finishSwipe(event, true)}
      onClickCapture={event => {
        if (!onReportShortcut || !suppressClick.current || event.detail === 0) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}>
      <div className="v3-aira-dock-search">
        <AiraComposerPill
          placeholder={config.placeholder}
          ariaLabel="向 AIRA 提问"
          onSend={onSendPrompt}
        />
      </div>
      {showHomeShortcuts && onShortcut && <>
        <div className="v3-aira-dock-grabber" aria-hidden="true" />
        <AiraShortcutsRow onShortcut={onShortcut} />
      </>}
      {onReportShortcut && <BusinessReportShortcuts expanded={reportsExpanded}
        onToggle={() => setReportsExpanded(value => !value)} onUnavailable={onReportShortcut} />}
    </div>
  );
}

export function AiraV3View({
  context,
  messages,
  responding = false,
  onSend,
  onRate,
}: {
  context: AiraContext;
  messages: readonly AiraV3Message[];
  responding?: boolean;
  onSend: (text: string) => void;
  onRate: (id: string, rating: 'like' | 'dislike') => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const config = airaContextConfig[context];
  const [promptGroup, setPromptGroup] = useState(0);
  const groupIndex = promptGroup % config.promptGroups.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length, responding]);

  return (
    <div className="v3-aira-page" aria-label="AIRA 对话">
      <div className="v3-aira-thread">
        <AiraWelcome
          prompts={config.promptGroups[groupIndex]}
          groupNumber={groupIndex + 1}
          groupCount={config.promptGroups.length}
          description={context === 'data' ? '你的智校经营数据分析伙伴' : undefined}
          onRefresh={() => setPromptGroup((groupIndex + 1) % config.promptGroups.length)}
          onSend={onSend}
        />

        {messages.map(msg => (
          <div key={msg.id} className={`v3-aira-msg v3-aira-msg--${msg.role}`}>
            <div className="v3-aira-bubble">{msg.text}</div>
            {msg.role === 'assistant' && (
              <div className="v3-aira-msg-actions">
                <time dateTime={msg.time.toISOString()}>{replyTimeFormat.format(msg.time)}</time>
                <button
                  type="button"
                  className="v3-aira-rate-btn"
                  aria-label="复制回复"
                  onClick={() => {
                    void copyText(msg.text);
                    toast.showToast({ message: '已复制' });
                  }}
                >
                  <Icon name="aira-message-copy" size="sm" />
                </button>
                <button
                  type="button"
                  className="v3-aira-rate-btn"
                  aria-label="赞同"
                  aria-pressed={msg.rating === 'like'}
                  onClick={() => onRate(msg.id, 'like')}
                >
                  <Icon name={msg.rating === 'like' ? 'aira-message-like-filled' : 'aira-message-like'} size="sm" />
                </button>
                <button
                  type="button"
                  className="v3-aira-rate-btn"
                  aria-label="踩"
                  aria-pressed={msg.rating === 'dislike'}
                  onClick={() => onRate(msg.id, 'dislike')}
                >
                  <Icon name={msg.rating === 'dislike' ? 'aira-message-dislike-filled' : 'aira-message-dislike'} size="sm" />
                </button>
              </div>
            )}
          </div>
        ))}
        {responding && (
          <div className="v3-aira-msg">
            <span className="v3-aira-think" role="status">
              <Icon name="aira-chat-thinking" size="xs" />
              <span className="v3-aira-think-text">正在思考...</span>
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

export function AiraV3Footer({ responding = false, onStop, onSend }: {
  responding?: boolean;
  onStop?: () => void;
  onSend: (text: string) => void;
}) {
  return (
    <div className="v3-aira-footer">
      <AiraComposerPill
        placeholder="发消息或按住说话..."
        ariaLabel="发消息"
        responding={responding}
        onStop={onStop}
        onSend={onSend}
      />
    </div>
  );
}
