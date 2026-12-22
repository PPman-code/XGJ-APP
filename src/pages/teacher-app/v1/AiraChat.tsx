import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { SideDrawer } from '../../../components/ui/SideDrawer';
import { useToast } from '../../../components/ui/useToast';
import { copyText } from '../../../lib/clipboard';
import { AiraWelcome } from './AiraWelcome';
import { AppPreviewStatus } from './AppPage';
import { airaPromptGroups as promptGroups } from './aira-prompt-groups';
import './aira-chat.css';

type ReplyRating = 'like' | 'dislike';
type AiraMessage =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; time: Date; rating: ReplyRating | null };

const replyTimeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

/** 侧栏历史对话的模拟数据；置顶的排在「置顶」分组，其余归「今天」。默认只展示前 6 条。 */
const sidebarChats: { id: string; title: string; pinned?: boolean; completed?: boolean }[] = [
  { id: 'pin-week-unmarked', title: '统计本周还没点名的课程', pinned: true },
  { id: 'pin-parent-leads', title: '整理今天家长咨询的意向学员', pinned: true },
  { id: 'today-tomorrow', title: '帮我看看明天的课表' },
  { id: 'today-room-check', title: '周四下午创意手工教室 01 有没有空', completed: true },
  { id: 'today-renewal', title: '给少儿水彩 · A 班的续费学员发提醒' },
  { id: 'today-attendance', title: '查一下三年级二班本周的出勤率' },
  { id: 'today-leads-follow', title: '给本周新增的意向学员建跟进提醒' },
  { id: 'today-charge-check', title: '上周的收费对账帮我核一下' },
  { id: 'today-parent-notice', title: '明天早上的课提醒家长别迟到' },
];
const HISTORY_PREVIEW_COUNT = 6;

function observeComposerFooter(form: HTMLFormElement | null) {
  const footer = form?.closest<HTMLElement>('.sheet-footer');
  const sheet = footer?.closest<HTMLElement>('.aira-chat');
  if (!footer || !sheet) return;

  const measure = () => sheet.style.setProperty('--aira-footer-height', `${footer.offsetHeight}px`);
  const observer = new ResizeObserver(measure);
  measure();
  observer.observe(footer, { box: 'border-box' });
  return () => {
    observer.disconnect();
    sheet.style.removeProperty('--aira-footer-height');
  };
}

function AiraVoiceButton() {
  const [holding, setHolding] = useState(false);
  const toast = useToast();
  const endHold = () => setHolding(false);

  return <Button variant="ghost" shape="round" className="aira-chat-hold"
    aria-label="按住说话" data-holding={holding || undefined}
    onPointerDown={event => { if (event.isPrimary && event.button === 0) setHolding(true); }}
    onPointerUp={endHold} onPointerLeave={endHold} onPointerCancel={endHold}
    onLostPointerCapture={endHold} onBlur={endHold}
    onKeyDown={event => { if (event.key === ' ') setHolding(true); }}
    onKeyUp={event => { if (event.key === ' ') endHold(); }}
    onContextMenu={event => event.preventDefault()}
    onClick={() => toast.showToast({ message: '语音输入暂未接入' })}>
    {holding ? <>
      <span className="aira-chat-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
      <span>松开结束</span>
      <span className="aira-chat-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
    </> : '按住说话'}
  </Button>;
}

export function AiraChat({ open, onOpenChange, preview, glassStyle = false, profileName = '李老师', profilePhoto, schoolName = '' }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preview: boolean;
  glassStyle?: boolean;
  /** 全屏侧边栏底部用户区：与「我的」共用同一份资料。 */
  profileName?: string;
  profilePhoto?: string;
  schoolName?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState({ workbench: true, im: false });
  const [chatFolder, setChatFolder] = useState<'workbench' | 'im'>('workbench');
  const [selectedChatId, setSelectedChatId] = useState<string>('today-renewal');
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [promptGroup, setPromptGroup] = useState(0);
  const [draft, setDraft] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [, setReplyJustCompleted] = useState(false);
  const [pendingReply, setPendingReply] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiraMessage[]>([]);
  const log = useRef<HTMLDivElement>(null);
  const latestMessage = useRef<HTMLLIElement>(null);
  const focusLog = useRef(false);
  const stopButton = useRef<HTMLButtonElement>(null);
  const modeButton = useRef<HTMLButtonElement>(null);
  const restoreModeFocus = useRef(false);
  const inputId = useId();
  const greetingId = useId();
  const toast = useToast();
  const canSend = !voiceMode && draft.trim().length > 0;
  const responding = pendingReply !== null;
  const messageCount = messages.length;
  const attachLatestMessage = useCallback((node: HTMLLIElement | null) => {
    latestMessage.current = node;
    if (!glassStyle || !node) return;

    const frame = requestAnimationFrame(() => {
      const scrollport = node.closest('.sheet-content');
      if (scrollport) scrollport.scrollTop = scrollport.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [glassStyle]);

  useEffect(() => {
    if (!open || messageCount === 0) return;
    if (focusLog.current) {
      log.current?.focus({ preventScroll: true });
      focusLog.current = false;
    }
    if (!glassStyle) latestMessage.current?.scrollIntoView({ block: 'nearest' });
  }, [open, messageCount, responding, glassStyle]);

  useEffect(() => {
    if (!open || pendingReply === null) return;
    const timer = window.setTimeout(() => {
      if (document.activeElement === stopButton.current) document.getElementById(inputId)?.focus();
      setMessages(current => [...current, { role: 'assistant', text: pendingReply, time: new Date(), rating: null }]);
      setPendingReply(null);
      setReplyJustCompleted(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [inputId, open, pendingReply]);

  useEffect(() => {
    if (!restoreModeFocus.current) return;
    restoreModeFocus.current = false;
    modeButton.current?.focus({ preventScroll: true });
  }, [expanded]);

  function expandChat() {
    restoreModeFocus.current = true;
    setExpanded(true);
  }

  function close() {
    setSidebarOpen(false);
    setExpanded(false);
    setVoiceMode(false);
    setPendingReply(null);
    onOpenChange(false);
  }

  // 侧边栏「新对话」：清空当前会话，保留在 AIRA 里。
  function startNewChat() {
    setReplyJustCompleted(false);
    setMessages([]);
    setDraft('');
    setPendingReply(null);
    setVoiceMode(false);
    setSidebarOpen(false);
  }

  function sendDraft() {
    if (responding) return;
    const message = draft.trim();
    if (!message) {
      toast.showToast({ message: '请输入消息' });
      document.getElementById(inputId)?.focus();
      return;
    }
    submitMessage(message);
    setDraft('');
    document.getElementById(inputId)?.focus();
  }

  function submitMessage(message: string) {
    setReplyJustCompleted(false);
    setMessages(current => [...current, { role: 'user', text: message }]);
    setPendingReply(/^(你好|您好)[！!。？?]*$/.test(message)
      ? '你好啊，有什么可以帮助你？'
      : '我可以帮你查看课表、整理待办，也可以带你去给学员点名。你想先看哪一项？');
  }

  function sendPrompt(prompt: string) {
    focusLog.current = true;
    submitMessage(prompt);
  }

  function refreshPrompts() {
    setPromptGroup(current => (current + 1) % promptGroups.length);
  }

  function rateReply(index: number, rating: ReplyRating) {
    const reply = messages[index];
    if (reply?.role !== 'assistant') return;
    const nextRating = reply.rating === rating ? null : rating;
    setMessages(current => current.map((message, messageIndex) =>
      messageIndex === index && message.role === 'assistant'
        ? { ...message, rating: nextRating }
        : message));
    if (nextRating !== null) toast.showToast({ message: '谢谢你的反馈，我们会继续努力' });
  }

  const brand = <div className="aira-chat-brand" role="img" aria-label="AIRA">
    <Icon name="aira-chat-mark" className="aira-chat-mark" />
    <Icon name="aira-chat-wordmark" className="aira-chat-wordmark" />
  </div>;
  const currentChatTitle = messages.find(message => message.role === 'user')?.text.trim();
  // 侧栏历史：置顶分组只在有置顶对话时出现；有当前会话时排在「今天」最上面。
  // 默认只展示前 6 条，其余折叠到「查看全部...」后面。
  const pinnedChats = sidebarChats.filter(chat => chat.pinned);
  const todayChats = sidebarChats.filter(chat => !chat.pinned);
  const todayRows: { id: string; title: string; current?: boolean; completed?: boolean }[] = [
    ...(chatFolder === 'workbench' && currentChatTitle !== undefined ? [{ id: 'current', title: currentChatTitle || '新对话', current: true }] : []),
    ...todayChats,
  ];
  const totalChatCount = pinnedChats.length + todayRows.length;
  const hasMoreChats = totalChatCount > HISTORY_PREVIEW_COUNT;
  const visiblePinned = historyExpanded ? pinnedChats : pinnedChats.slice(0, HISTORY_PREVIEW_COUNT);
  const todayLimit = historyExpanded ? todayRows.length : Math.max(0, HISTORY_PREVIEW_COUNT - visiblePinned.length);
  const visibleToday = todayRows.slice(0, todayLimit);
  const renderChat = (chat: { id: string; title: string; current?: boolean; pinned?: boolean; completed?: boolean }, inProgress = false) => {
    const isSelected = Boolean(chat.current || (currentChatTitle === undefined && chat.id === selectedChatId));
    return (
    <li key={chat.id}>
      <div className="aira-sidebar-chat" data-current={isSelected || undefined}>
        <button type="button" className="aira-sidebar-chat-select" onClick={() => {
          setSelectedChatId(chat.id);
          if (chat.current) setReplyJustCompleted(false);
          setSidebarOpen(false);
        }}>
          <span>{chat.title}</span>
        </button>
        {isSelected ? (
          <PopoverMenu
            placement="bottom-end"
            label="对话操作"
            trigger={
              <button type="button" className="aira-sidebar-chat-more" aria-label="对话更多操作">
                <Icon name="more-vertical" size="sm" />
              </button>
            }
            actions={[
              {
                key: 'pin',
                label: chat.pinned ? '取消置顶' : '置顶',
                icon: 'pushpin',
                onSelect: () => toast.showToast({ message: `已模拟${chat.pinned ? '取消置顶' : '置顶'}「${chat.title}」` }),
              },
              {
                key: 'archive',
                label: '归档',
                icon: 'archive',
                onSelect: () => toast.showToast({ message: `已模拟归档「${chat.title}」` }),
              },
              {
                key: 'rename',
                label: '重命名',
                icon: 'pen',
                onSelect: () => toast.showToast({ message: '重命名功能暂未接入' }),
              },
            ]}
          />
        ) : inProgress ? (
          <Icon name="aira-chat-loading" size="sm" label="对话进行中" className="aira-sidebar-chat-loading" />
        ) : chat.completed ? (
          <span className="aira-sidebar-chat-complete" role="img" aria-label="对话已完成" />
        ) : null}
      </div>
    </li>
    );
  };

  return <>
  <BottomSheet open={open} onOpenChange={next => { if (!next) close(); }}
    onCloseRequest={expanded ? close : undefined}
    title="AIRA" mode={expanded ? 'editor' : 'selection'}
    className={`aira-chat${expanded ? ' aira-chat--expanded' : ''}${glassStyle ? ' aira-chat--glass' : ''}`}
    header={expanded ? <header className="aira-chat-header aira-chat-header--page app-page-top" data-background="transparent" data-preview={preview || undefined}>
      {preview && <AppPreviewStatus />}
      <nav className="app-page-nav" aria-label="AIRA 顶部导航">
        <div className="app-page-nav-side">
          <Button ref={modeButton} variant="ghost" className="app-page-icon-button" iconOnly icon="aira-sidebar-menu" aria-label="打开侧边栏" onClick={() => setSidebarOpen(true)} />
          <Button variant="ghost" className="app-page-icon-button" iconOnly icon="message-alert-plus" aria-label="新对话" onClick={startNewChat} />
        </div>
        {brand}
        <div className="app-page-nav-side app-page-nav-actions">
          <Button variant="ghost" className="app-page-icon-button" iconOnly icon="close" aria-label="关闭对话" onClick={close} />
        </div>
      </nav>
    </header> : <div className="aira-chat-header">
      <Button variant="ghost" className="aira-chat-collapse" aria-label="收起" onClick={close}>
        <span aria-hidden="true" />
      </Button>
      {brand}
      <Button ref={modeButton} variant="ghost" className="aira-chat-expand" iconOnly icon="expand"
        aria-label="展开对话" onClick={expandChat} />
    </div>}
    footer={<form ref={observeComposerFooter} className={voiceMode ? 'aira-chat-composer aira-chat-composer--voice' : 'aira-chat-composer'} onSubmit={event => { event.preventDefault(); sendDraft(); }}>
      {voiceMode
        ? <AiraVoiceButton />
        : <Input id={inputId} label="消息" layout="external" multiline hideLabel value={draft} onValueChange={setDraft}
            placeholder={glassStyle ? '发消息或按住说话...' : '有什么事问 AIRA 吧'} autoComplete="off" enterKeyHint="enter"
            onKeyDown={event => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                event.preventDefault();
                sendDraft();
              }
            }} />}
      {responding
        ? <Button ref={stopButton} shape="round" className="aira-chat-send aira-chat-stop" aria-label="停止生成" onClick={() => {
            setPendingReply(null);
            document.getElementById(inputId)?.focus();
          }}><span aria-hidden="true" /></Button>
        : canSend
          ? <Button type="submit" size="sm" shape="round" className="aira-chat-send" iconOnly icon="aira-chat-send" aria-label="发送" />
        : <Button variant="secondary" shape="round" className="aira-chat-toggle" iconOnly icon={voiceMode ? 'aira-keyboard' : 'aira-chat-mic'}
            aria-label={voiceMode ? '切换到键盘输入' : '切换到按住说话'} onClick={() => setVoiceMode(current => !current)} />}
    </form>}>
    {glassStyle ? <AiraWelcome
      prompts={promptGroups[promptGroup]}
      groupNumber={promptGroup + 1}
      groupCount={promptGroups.length}
      useSendIcon
      disabled={responding}
      onRefresh={refreshPrompts}
      onSend={sendPrompt}
    /> : messages.length === 0 && <section className="aira-chat-suggestions" aria-labelledby={greetingId}>
      <div className="aira-chat-suggestions-heading">
        <h3 id={greetingId}>Hi&nbsp;&nbsp;我是AIRA</h3>
        <Button variant="text" size="sm" icon="refresh" onClick={refreshPrompts}>换一批</Button>
        <p>今天你想处理什么？告诉 AIRA，让工作变得更轻松。</p>
      </div>
      <ul className="aira-chat-prompts">
        {promptGroups[promptGroup].map(prompt => <li key={prompt}>
          <Button variant="ghost" onClick={() => sendPrompt(prompt)}>
            <span>{prompt}</span>
          </Button>
        </li>)}
      </ul>
    </section>}
    <div role="log" aria-label="对话消息" tabIndex={-1} ref={log}>
      <ul className="aira-chat-messages">
        {messages.map((message, index) => <li key={index}
          className={`aira-chat-message aira-chat-message--${message.role}`}
          aria-label={message.role === 'assistant' ? 'AIRA 回复' : '我的消息'}
          ref={!responding && index === messageCount - 1 ? attachLatestMessage : undefined}>
          <p className="aira-chat-bubble">{message.text}</p>
          {message.role === 'assistant' && <div className="aira-chat-message-meta">
            <time dateTime={message.time.toISOString()}>{replyTimeFormat.format(message.time)}</time>
            <Button variant="ghost" size="sm" iconOnly icon="aira-message-copy" aria-label="复制回复" onClick={async () => {
              const copied = await copyText(message.text);
              toast.showToast(copied ? { message: '复制成功' } : { message: '复制失败，请长按回复复制', type: 'error' });
            }} />
            <Button variant="ghost" size="sm" iconOnly
              icon={message.rating === 'like' ? 'aira-message-like-filled' : 'aira-message-like'}
              aria-label="赞" aria-pressed={message.rating === 'like'} onClick={() => rateReply(index, 'like')} />
            <Button variant="ghost" size="sm" iconOnly
              icon={message.rating === 'dislike' ? 'aira-message-dislike-filled' : 'aira-message-dislike'}
              aria-label="踩" aria-pressed={message.rating === 'dislike'} onClick={() => rateReply(index, 'dislike')} />
          </div>}
        </li>)}
        {responding && <li className="aira-chat-message" ref={attachLatestMessage}>
          <span className="aira-chat-think" role="status">
            <Icon name="aira-chat-thinking" size="xs" />
            <span className="aira-chat-think-text">正在思考...</span>
          </span>
        </li>}
      </ul>
    </div>
  </BottomSheet>
  {/* 全屏 AIRA 侧边栏骨架：先占位新版对话、搜索、历史会话和底部用户区，功能项后续再接。 */}
  <SideDrawer open={sidebarOpen} onOpenChange={setSidebarOpen} title="AIRA 侧边栏" side="left" hideHeader
    stacked stackLevel={2} className="aira-sidebar-drawer" finalFocus={modeButton}>
    <div className="aira-sidebar">
      {/* 预览壳的状态栏画在页面里；侧栏顶满全屏后会盖住 AIRA 顶栏那条，改由侧栏在整屏宽度上重画。 */}
      {preview && sidebarOpen && createPortal(<div className="aira-sidebar-status"><AppPreviewStatus /></div>, document.body)}
      <div className="aira-sidebar-body">
        <div className="aira-sidebar-head">
          {brand}
          <Button variant="ghost" className="aira-sidebar-search" iconOnly icon="search" aria-label="搜索对话"
            onClick={() => toast.showToast({ message: '搜索对话暂未接入' })} />
        </div>
        <nav className="aira-sidebar-history" aria-label="历史对话">
          {visiblePinned.length > 0 && <section className="aira-sidebar-group" aria-label="置顶">
            <h3>置顶</h3>
            <ul>{visiblePinned.map(chat => renderChat(chat))}</ul>
          </section>}
          <section className="aira-sidebar-group" aria-label="聊天">
            <h3>聊天</h3>
            {([
              { id: 'workbench', label: 'AIRA 工作台', count: todayRows.length },
              { id: 'im', label: 'AIRA-IM 助理', count: 2 + (chatFolder === 'im' && currentChatTitle !== undefined ? 1 : 0) },
            ] as const).map(({ id, label, count }) => (
              <div key={id}>
                <div className="aira-sidebar-folder-row">
                  <Button
                    variant="ghost"
                    className="aira-sidebar-folder-toggle"
                    icon={openFolders[id] ? 'aira-folder-open' : 'aira-folder'}
                    aria-expanded={openFolders[id]}
                    onClick={() => setOpenFolders(previous => ({ ...previous, [id]: !previous[id] }))}
                  >
                    {label} <span className="aira-sidebar-folder-count">{count}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    iconOnly
                    className="aira-sidebar-folder-new-chat"
                    icon="message-alert-plus"
                    aria-label={`${label}新对话`}
                    onClick={() => {
                      setChatFolder(id);
                      startNewChat();
                    }}
                  />
                </div>
                {openFolders[id] && (id === 'workbench' ? (
                  <div className="aira-sidebar-group aira-sidebar-folder-chats">
                    {visibleToday.length > 0
                      ? <ul>{visibleToday.map(chat => renderChat(chat, chat.current ? responding : !responding && chat.id === todayChats[0]?.id))}</ul>
                      : <EmptyState className="aira-sidebar-empty" message="暂无历史对话" />}
                    {hasMoreChats && !historyExpanded && (
                      <button type="button" className="aira-sidebar-more" onClick={() => setHistoryExpanded(true)}>查看全部...</button>
                    )}
                  </div>
                ) : (
                  <ul className="aira-sidebar-group aira-sidebar-folder-chats">
                    {chatFolder === 'im' && currentChatTitle !== undefined &&
                      renderChat({ id: 'current-im', title: currentChatTitle || '新对话', current: true }, responding)}
                    {renderChat({ id: 'im-parent-reply', title: '整理待回复的家长消息' })}
                    {renderChat({ id: 'im-class-notice', title: '起草本周上课提醒' })}
                  </ul>
                ))}
              </div>
            ))}
          </section>
        </nav>
        <div className="aira-sidebar-new-row">
          <Button variant="primary" className="aira-sidebar-new-chat" icon="message-alert-plus" onClick={() => {
            setChatFolder('workbench');
            startNewChat();
          }}>新对话</Button>
          <span className="aira-sidebar-avatar-wrap" role="img" aria-label={schoolName ? `${profileName} · ${schoolName}` : profileName}>
            <Avatar name={profileName} identity={profileName} src={profilePhoto} className="aira-sidebar-avatar" />
          </span>
        </div>
      </div>
    </div>
  </SideDrawer>
  </>;
}
