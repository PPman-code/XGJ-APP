import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../../../components/ui/Avatar';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { PopoverMenu } from '../../../components/ui/PopoverMenu';
import { SideDrawer } from '../../../components/ui/SideDrawer';
import { ThemeScopeProvider } from '../../../components/ui/ThemeScopeProvider';
import { useToast } from '../../../components/ui/useToast';
import { copyText } from '../../../lib/clipboard';
import { defaultBrandName, previewBrands } from '../../../theme-preview';
import { AiraRecommendations, AiraWelcome } from './AiraWelcome';
import { AppPreviewStatus } from './AppPage';
import { airaRecommendationGroups } from './aira-recommendations';
import './aira-chat.css';

type ReplyRating = 'like' | 'dislike';
type AiraMessage =
  | { role: 'user'; text: string; attachments: string[] }
  | { role: 'assistant'; text: string; time: Date; rating: ReplyRating | null; followUps?: readonly string[] };

const replyTimeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

/** 侧栏历史对话的模拟数据；置顶的排在「置顶」分组，其余归「今天」。默认只展示前 6 条。 */
const sidebarChats: { id: string; title: string; pinned?: boolean; completed?: boolean }[] = [
  { id: 'pin-week-unmarked', title: '统计本周还没点名的课程', pinned: true },
  { id: 'pin-parent-leads', title: '整理今天家长咨询的意向学员', pinned: true },
  { id: 'today-mock-data', title: '模拟数据' },
  { id: 'today-tomorrow', title: '帮我看看明天的课表' },
  { id: 'today-room-check', title: '周四下午创意手工教室 01 有没有空', completed: true },
  { id: 'today-renewal', title: '给少儿水彩 · A 班的续费学员发提醒' },
  { id: 'today-attendance', title: '查一下三年级二班本周的出勤率' },
  { id: 'today-leads-follow', title: '给本周新增的意向学员建跟进提醒' },
  { id: 'today-charge-check', title: '上周的收费对账帮我核一下' },
  { id: 'today-parent-notice', title: '明天早上的课提醒家长别迟到' },
];

const defaultReplyFollowUps = [
  '查看本周课表安排',
  '统计还没点名的班级',
  '生成学员续费跟进话术',
] as const;

const mockDataMessages: AiraMessage[] = [
  { role: 'user', text: '帮我汇总一下本周还没点名的课程，按校区列出来', attachments: [] },
  {
    role: 'assistant',
    text: '好的，本周共有 3 个班次尚未完成点名：城东校区「少儿水彩 · A 班」（周三 16:00）、城东校区「创意手工 · 提高班」（周四 18:30）、西溪校区「硬笔书法 · 启蒙班」（周五 17:00）。',
    time: new Date(Date.now() - 8 * 60 * 1000),
    rating: null,
  },
  { role: 'user', text: '城东校区这两个班的任课老师是谁？顺便看下有没有需要重点回访的续费学员', attachments: [] },
  {
    role: 'assistant',
    text: '城东校区「少儿水彩 · A 班」由林夕老师授课，「创意手工 · 提高班」由陈默老师授课。目前这两个班共有 4 位学员剩余课时不足 3 节，建议本周课后优先沟通续费。',
    time: new Date(Date.now() - 3 * 60 * 1000),
    rating: null,
    followUps: [
      '给林夕、陈默发送点名提醒',
      '生成这 4 位学员的续费跟进话术',
      '导出本周未点名与续费明细',
    ],
  },
];
const imChats: { id: string; title: string }[] = [
  { id: 'im-parent-reply', title: '整理待回复的家长消息' },
  { id: 'im-class-notice', title: '起草本周上课提醒' },
  { id: 'im-leave-confirm', title: '回复三年级张子涵的请假消息' },
  { id: 'im-homework-tip', title: '发送今日书法作业点评通知' },
  { id: 'im-trial-invite', title: '跟进意向家长周末试听预约' },
  { id: 'im-makeup-schedule', title: '通知李乐言补课时间调整' },
  { id: 'im-renewal-remind', title: '起草少儿美术班续费沟通话术' },
  { id: 'im-photo-share', title: '整理本节课课堂照片发送文案' },
  { id: 'im-teacher-sync', title: '同步助教老师下周排班变更' },
  { id: 'im-rain-notice', title: '发布雨天接送安全温馨提示' },
  { id: 'im-holiday-plan', title: '起草节假日调休停课通知' },
  { id: 'im-checkin-remind', title: '提醒未签到家长确认到校情况' },
  { id: 'im-new-student', title: '生成新学员入班欢迎消息' },
  { id: 'im-feedback-collect', title: '收集家长对公开课的满意度' },
  { id: 'im-supply-list', title: '通知学员下次课携带绘画工具' },
  { id: 'im-exam-notice', title: '发送考级报名截止时间提醒' },
  { id: 'im-class-swap', title: '沟通两位学员临时换班事宜' },
  { id: 'im-birthday-wish', title: '起草本周过生日学员祝福语' },
  { id: 'im-group-rules', title: '整理班级群公告与沟通规范' },
  { id: 'im-weekly-summary', title: '汇总本周班级学习反馈发给家长' },
];
const HISTORY_PREVIEW_COUNT = 6;

const airaSkills = [
  { id: 'parent-talk', category: 'user' as const, icon: 'aira-composer-skill' as const, name: '家长沟通话术', description: '根据学员近期课堂表现，生成得体且有温度的家长沟通话术。' },
  { id: 'class-weekly', category: 'user' as const, icon: 'aira-composer-skill' as const, name: '班级周报生成', description: '自动汇总本周考勤、课堂点评与作业完成情况，生成班级周报。' },
  { id: 'custom-app', category: 'system' as const, icon: 'aira-composer-skill' as const, emoji: '🧩', name: '自定义应用创建', description: '把日常管理需求做成可操作的应用，按流程一步步执行。' },
  { id: 'security-audit', category: 'system' as const, icon: 'aira-composer-skill' as const, emoji: '🛡️', name: '安全行为检查', description: '查看谁导出了什么数据、发生过哪些业务操作记录。' },
  { id: 'growth-archive', category: 'system' as const, icon: 'aira-composer-skill' as const, emoji: '🌱', name: '学员成长档案', description: '把课堂作品、老师点评、照片、视频和成长轨迹整理成册。' },
  { id: 'learning-report', category: 'system' as const, icon: 'aira-composer-skill' as const, emoji: '📝', name: '学员学情报告', description: '把成绩、作业、课堂表现和答题情况整理成学情报告。' },
  { id: 'visual-report', category: 'system' as const, icon: 'aira-composer-skill' as const, emoji: '📊', name: '可视化分析报告', description: '把一段时间的业务数据整理成图表与分析报告。' },
] as const;

const airaSkillGroups = [
  { key: 'user' as const, title: '用户技能', items: airaSkills.filter(skill => skill.category === 'user') },
  { key: 'system' as const, title: '系统技能', items: airaSkills.filter(skill => skill.category === 'system') },
];

const airaAssistants = [
  { id: 'workbench', avatar: 'aira-composer-assistant.png', name: 'AIRA工作台', description: 'AIRA工作台助理，通用业务助手' },
  { id: 'scheduler', avatar: 'aira-assistant-scheduler.png', name: '教务排课官', description: '专注教学排程的数字员工：查课表课次、排课调课补课、点名提醒、学员班级调转等。' },
  { id: 'renewal', avatar: 'aira-assistant-renewal.png', name: '续费管家', description: '专注续费业务的数字员工：盯欠费、低课时、未回访名单，配跟进话术，可按周跟进续费转化。' },
] as const;

const pageMentionPrompts: Record<string, string> = {
  课表: '帮我排课',
  点名: '查看今日未点名班级',
  收费: '查询今日实收明细',
  收款: '核对今日收款记录',
  订单: '查看待处理订单',
  经营数据: '分析今日经营数据',
};

function serializeComposer(root: HTMLElement): string {
  let result = '';
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      result += child.textContent ?? '';
    } else if (child instanceof HTMLElement) {
      if (child.classList.contains('aira-composer-skill-chip')) {
        result += child.dataset.mentionName ? `@${child.dataset.mentionName}` : `「${child.dataset.skillName ?? ''}」`;
      } else if (child.tagName === 'BR') {
        result += '\n';
      } else {
        const inner = serializeComposer(child);
        if ((child.tagName === 'DIV' || child.tagName === 'P') && result && !result.endsWith('\n')) {
          result += '\n';
        }
        result += inner;
      }
    }
  }
  return result;
}

function observeComposerFooter(form: HTMLElement | null) {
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

export function AiraChat({ open, onOpenChange, preview, glassStyle = false, initialPageMention = null, profileName = '李老师', profilePhoto, schoolName = '' }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preview: boolean;
  glassStyle?: boolean;
  /** 从业务页面悬浮球进入时默认带入的 `@页面名称`。 */
  initialPageMention?: string | null;
  /** 全屏侧边栏底部用户区：与「我的」共用同一份资料。 */
  profileName?: string;
  profilePhoto?: string;
  schoolName?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [popupPermission, setPopupPermission] = useState(true);
  const canUseChat = expanded || popupPermission;
  useEffect(() => {
    if (!preview || window.parent === window) return;
    function onPermissionMessage(event: MessageEvent) {
      if (event.origin === window.location.origin && event.source === window.parent &&
          event.data?.type === 'ssx-aira-popup-permission' && typeof event.data.enabled === 'boolean') {
        setPopupPermission(event.data.enabled);
      }
    }
    window.addEventListener('message', onPermissionMessage);
    return () => window.removeEventListener('message', onPermissionMessage);
  }, [preview]);

  useEffect(() => {
    if (!preview || window.parent === window) return;
    window.parent.postMessage({ type: 'ssx-aira-popup-context', active: open && !expanded }, window.location.origin);
    return () => {
      if (open && !expanded) {
        window.parent.postMessage({ type: 'ssx-aira-popup-context', active: false }, window.location.origin);
      }
    };
  }, [preview, open, expanded]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [composerPanel, setComposerPanel] = useState<'skills' | 'assistants' | null>(null);
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>(airaAssistants[0].id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [airaBrandName, setAiraBrandName] = useState<string>(defaultBrandName);
  const [openFolders, setOpenFolders] = useState({ workbench: true, im: false });
  const [chatFolder, setChatFolder] = useState<'workbench' | 'im'>('workbench');
  const [selectedChatId, setSelectedChatId] = useState<string>('today-renewal');
  const [chatTitles, setChatTitles] = useState<Record<string, string>>({});
  const [renamingChat, setRenamingChat] = useState<{ id: string; title: string } | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [promptGroup, setPromptGroup] = useState(0);
  const [draft, setDraft] = useState('');
  const composerRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const attachmentInput = useRef<HTMLInputElement>(null);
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
  const canSend = draft.trim().length > 0;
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
      setMessages(current => [...current, { role: 'assistant', text: pendingReply, time: new Date(), rating: null, followUps: defaultReplyFollowUps }]);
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
    setPendingReply(null);
    onOpenChange(false);
  }

  function syncComposer() {
    const editor = composerRef.current;
    if (!editor) return;
    if (editor.innerHTML === '<br>') editor.innerHTML = '';
    setDraft(serializeComposer(editor));
  }

  function saveComposerSelection() {
    const editor = composerRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }

  function clearComposer() {
    if (composerRef.current) composerRef.current.innerHTML = '';
    savedRangeRef.current = null;
    setDraft('');
  }

  function setComposerPlainText(text: string) {
    const editor = composerRef.current;
    if (editor) {
      editor.textContent = text;
      editor.focus();
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
        savedRangeRef.current = range.cloneRange();
      }
    }
    setDraft(text);
  }

  const insertComposerChip = useCallback((chip: HTMLElement, trailingText = ' ', focusEditor = true) => {
    const editor = composerRef.current;
    if (!editor) return;
    if (focusEditor) editor.focus({ preventScroll: true });

    let range = savedRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }
    range.deleteContents();
    range.insertNode(chip);

    const spacer = document.createTextNode(trailingText);
    chip.after(spacer);
    const nextRange = document.createRange();
    nextRange.setStart(spacer, spacer.length);
    nextRange.collapse(true);
    if (focusEditor) {
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(nextRange);
      }
    }
    savedRangeRef.current = nextRange.cloneRange();
    if (editor.innerHTML === '<br>') editor.innerHTML = '';
    setDraft(serializeComposer(editor));
  }, []);

  function insertSkillChip(skill: (typeof airaSkills)[number]) {
    const chip = document.createElement('span');
    chip.className = 'aira-composer-skill-chip';
    chip.contentEditable = 'false';
    chip.dataset.skillId = skill.id;
    chip.dataset.skillName = skill.name;

    if ('emoji' in skill && skill.emoji) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'aira-composer-skill-emoji';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = skill.emoji;
      chip.appendChild(iconSpan);
    } else {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'aira-composer-skill-svg';
      iconSpan.setAttribute('aria-hidden', 'true');
      chip.appendChild(iconSpan);
    }

    const nameSpan = document.createElement('span');
    nameSpan.textContent = skill.name;
    chip.appendChild(nameSpan);

    insertComposerChip(chip);
  }

  useEffect(() => {
    if (!open || !initialPageMention || !canUseChat) return;
    const frame = requestAnimationFrame(() => {
      const editor = composerRef.current;
      if (!editor || editor.childNodes.length > 0) return;
      const chip = document.createElement('span');
      chip.className = 'aira-composer-skill-chip';
      chip.contentEditable = 'false';
      chip.dataset.mentionName = initialPageMention;
      chip.textContent = `@${initialPageMention}`;
      const defaultPrompt = pageMentionPrompts[initialPageMention] ?? '';
      insertComposerChip(chip, defaultPrompt ? ` ${defaultPrompt}` : ' ', false);
    });
    return () => cancelAnimationFrame(frame);
  }, [canUseChat, initialPageMention, insertComposerChip, open]);

  // 侧栏「新对话」：清空当前会话，保留在 AIRA 里。
  function startNewChat() {
    setReplyJustCompleted(false);
    setSelectedChatId('current');
    setMessages([]);
    setAttachments([]);
    clearComposer();
    setPendingReply(null);
    setSidebarOpen(false);
  }

  function sendDraft() {
    if (responding) return;
    const message = draft.trim();
    if (!message) {
      toast.showToast({ message: '请输入消息' });
      composerRef.current?.focus();
      return;
    }
    submitMessage(message, attachments.map(file => file.name));
    setAttachments([]);
    clearComposer();
    composerRef.current?.focus();
  }

  function submitMessage(message: string, attachments: string[] = []) {
    setReplyJustCompleted(false);
    setMessages(current => [...current, { role: 'user', text: message, attachments }]);
    setPendingReply(/^(你好|您好)[！!。？?]*$/.test(message)
      ? '你好啊，有什么可以帮助你？'
      : '我可以帮你查看课表、整理待办，也可以带你去给学员点名。你想先看哪一项？');
  }

  function sendPrompt(prompt: string) {
    focusLog.current = true;
    submitMessage(prompt);
  }

  function refreshPrompts() {
    setPromptGroup(current => (current + 1) % airaRecommendationGroups.length);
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
  const hasUnsavedCurrentChat = currentChatTitle !== undefined && selectedChatId !== 'today-mock-data';
  // 侧栏历史：置顶分组只在有置顶对话时出现；有当前会话时排在「今天」最上面。
  // 默认只展示前 6 条，其余折叠到「查看全部...」后面。
  const pinnedChats = sidebarChats.filter(chat => chat.pinned);
  const todayChats = sidebarChats.filter(chat => !chat.pinned);
  const todayRows: { id: string; title: string; current?: boolean; completed?: boolean }[] = [
    ...(chatFolder === 'workbench' && hasUnsavedCurrentChat ? [{ id: 'current', title: currentChatTitle || '新对话', current: true }] : []),
    ...todayChats,
  ];
  const totalChatCount = pinnedChats.length + todayRows.length;
  const hasMoreChats = totalChatCount > HISTORY_PREVIEW_COUNT;
  const visiblePinned = historyExpanded ? pinnedChats : pinnedChats.slice(0, HISTORY_PREVIEW_COUNT);
  const todayLimit = historyExpanded ? todayRows.length : Math.max(0, HISTORY_PREVIEW_COUNT - visiblePinned.length);
  const visibleToday = todayRows.slice(0, todayLimit);
  const buildChatActions = (chat: { id: string; title: string; pinned?: boolean }) => {
    const displayTitle = chatTitles[chat.id] ?? chat.title;
    return [
      {
        key: 'pin',
        label: chat.pinned ? '取消置顶' : '置顶',
        icon: 'pushpin' as const,
        onSelect: () => toast.showToast({ message: `已模拟${chat.pinned ? '取消置顶' : '置顶'}「${displayTitle}」` }),
      },
      {
        key: 'archive',
        label: '归档',
        icon: 'archive' as const,
        onSelect: () => toast.showToast({ message: `已模拟归档「${displayTitle}」` }),
      },
      {
        key: 'rename',
        label: '重命名',
        icon: 'pen' as const,
        onSelect: () => {
          setRenamingChat({ id: chat.id, title: displayTitle });
          setRenameDraft(displayTitle);
        },
      },
    ];
  };

  const activeChat: { id: string; title: string; pinned?: boolean } = hasUnsavedCurrentChat
    ? { id: chatFolder === 'im' ? 'current-im' : 'current', title: currentChatTitle || '新对话' }
    : ([...sidebarChats, ...imChats].find(chat => chat.id === selectedChatId) ?? { id: selectedChatId, title: '当前对话' });

  const renderChat = (chat: { id: string; title: string; current?: boolean; pinned?: boolean; completed?: boolean }, inProgress = false) => {
    const isSelected = Boolean(chat.current || (!hasUnsavedCurrentChat && chat.id === selectedChatId));
    const displayTitle = chatTitles[chat.id] ?? chat.title;
    return (
    <li key={chat.id}>
      <div className="aira-sidebar-chat" data-current={isSelected || undefined}>
        <button type="button" className="aira-sidebar-chat-select" onClick={() => {
          setSelectedChatId(chat.id);
          if (chat.current) setReplyJustCompleted(false);
          if (!chat.current) {
            setReplyJustCompleted(false);
            setPendingReply(null);
            setAttachments([]);
            clearComposer();
            setMessages(chat.id === 'today-mock-data' ? mockDataMessages : []);
          }
          setSidebarOpen(false);
        }}>
          <span>{displayTitle}</span>
        </button>
        {isSelected ? (
          <PopoverMenu
            appearance="light"
            arrow={false}
            placement="bottom-end"
            label="对话操作"
            trigger={
              <button type="button" className="aira-sidebar-chat-more" aria-label="对话更多操作">
                <Icon name="more-vertical" size="sm" />
              </button>
            }
            actions={buildChatActions(chat)}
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

  return <ThemeScopeProvider scope="aira" brandName={airaBrandName}>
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
          <PopoverMenu
            appearance="light"
            arrow={false}
            placement="bottom-end"
            label="对话操作"
            trigger={<Button variant="ghost" className="app-page-icon-button" iconOnly icon="more" aria-label="对话更多操作" />}
            actions={buildChatActions(activeChat)}
          />
          <Button variant="ghost" className="app-page-icon-button" iconOnly icon="close" aria-label="关闭对话" onClick={close} />
        </div>
      </nav>
    </header> : <div className="aira-chat-header">
      <Button variant="ghost" className="aira-chat-collapse" aria-label="收起" onClick={close}>
        <span aria-hidden="true" />
      </Button>
      {brand}
      {canUseChat && <Button ref={modeButton} variant="ghost" className="aira-chat-expand" iconOnly icon="expand"
        aria-label="展开对话" onClick={expandChat} />}
    </div>}
    footer={canUseChat ? <div className="aira-composer-stack">
      {composerPanel && (
        <section className="aira-skill-panel" aria-label={composerPanel === 'skills' ? '技能列表' : '助手列表'}>
          <header className="aira-skill-panel-header">
            <h3 className="aira-skill-panel-title">{composerPanel === 'skills' ? '技能' : '助手'}</h3>
            <Button
              variant="ghost"
              shape="round"
              iconOnly
              icon="close"
              className="aira-skill-panel-close"
              aria-label={composerPanel === 'skills' ? '关闭技能列表' : '关闭助手列表'}
              onClick={() => setComposerPanel(null)}
            />
          </header>
          <ul className="aira-skill-list">
            {composerPanel === 'skills'
              ? airaSkillGroups.flatMap(group => [
                <li key={`group-${group.key}`} className="aira-skill-group-title" role="presentation">{group.title}</li>,
                ...group.items.map(skill => (
                  <li key={skill.id}>
                    <div className="aira-skill-item aira-skill-item--split">
                      <button
                        type="button"
                        className="aira-skill-main"
                        onClick={() => {
                          setComposerPanel(null);
                          insertSkillChip(skill);
                        }}
                      >
                        <span className={`aira-skill-icon${'emoji' in skill ? ' aira-skill-icon--emoji' : ''}`} aria-hidden="true">
                          {'emoji' in skill ? skill.emoji : <Icon name={skill.icon} size="md" />}
                        </span>
                        <span className="aira-skill-copy">
                          <strong className="aira-skill-name">{skill.name}</strong>
                          <span className="aira-skill-desc aira-skill-desc--single">{skill.description}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="aira-skill-example"
                        onClick={() => {
                          setComposerPanel(null);
                          setComposerPlainText(`使用「${skill.name}」帮我${skill.description.replace(/。$/, '')}`);
                        }}
                      >
                        查看示例
                      </button>
                    </div>
                  </li>
                )),
              ])
              : airaAssistants.map(assistant => {
                const selected = selectedAssistantId === assistant.id;
                return (
                  <li key={assistant.id}>
                    <button
                      type="button"
                      className="aira-skill-item"
                      data-selected={selected || undefined}
                      onClick={() => {
                        setSelectedAssistantId(assistant.id);
                        setComposerPanel(null);
                        toast.showToast({ message: `已切换为「${assistant.name}」` });
                      }}
                    >
                      <span className="aira-skill-avatar" aria-hidden="true">
                        <img src={`${import.meta.env.BASE_URL}icons/teacher-app/${assistant.avatar}`} alt="" width={28} height={28} />
                      </span>
                      <span className="aira-skill-copy">
                        <strong className="aira-skill-name">{assistant.name}</strong>
                        <span className="aira-skill-desc aira-skill-desc--single">{assistant.description}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>
      )}
      <form ref={observeComposerFooter} className="aira-chat-composer aira-chat-composer--two-row" onSubmit={event => { event.preventDefault(); sendDraft(); }}>
      {attachments.length > 0 && <ul className="aira-chat-attachments" aria-label="待发送附件">
        {attachments.map((file, index) => (
          <li key={index}>
            <span>{file.name}</span>
            <Button variant="ghost" size="sm" iconOnly icon="close" aria-label={`移除附件 ${file.name}`}
              onClick={() => setAttachments(files => files.filter((_, i) => i !== index))} />
          </li>
        ))}
      </ul>}
      <div className="aira-composer-input-row">
        <div
          ref={composerRef}
          id={inputId}
          className="aira-composer-editor"
          contentEditable={!responding}
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="消息"
          data-placeholder="发消息给 AIRA…"
          onInput={syncComposer}
          onKeyUp={saveComposerSelection}
          onMouseUp={saveComposerSelection}
          onBlur={saveComposerSelection}
          onPaste={event => {
            event.preventDefault();
            const text = event.clipboardData.getData('text/plain');
            if (!text) return;
            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0) return;
            const range = selection.getRangeAt(0);
            range.deleteContents();
            const textNode = document.createTextNode(text);
            range.insertNode(textNode);
            range.setStart(textNode, textNode.length);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
            savedRangeRef.current = range.cloneRange();
            syncComposer();
          }}
          onKeyDown={event => {
            if (event.key === 'Backspace' && !event.nativeEvent.isComposing) {
              const editor = composerRef.current;
              const selection = window.getSelection();
              if (editor && selection && selection.rangeCount > 0 && selection.isCollapsed) {
                const { startContainer, startOffset } = selection.getRangeAt(0);
                let chipToRemove: HTMLElement | null = null;
                if (startContainer.nodeType === Node.TEXT_NODE) {
                  const prev = startContainer.previousSibling;
                  if (prev instanceof HTMLElement && prev.classList.contains('aira-composer-skill-chip')) {
                    if (startOffset === 0) {
                      chipToRemove = prev;
                    } else if (startOffset === 1 && startContainer.textContent === ' ') {
                      chipToRemove = prev;
                      startContainer.parentNode?.removeChild(startContainer);
                    }
                  }
                } else if (startContainer instanceof HTMLElement && startOffset > 0) {
                  const prev = startContainer.childNodes[startOffset - 1];
                  if (prev instanceof HTMLElement && prev.classList.contains('aira-composer-skill-chip')) {
                    chipToRemove = prev;
                  }
                }
                if (chipToRemove) {
                  event.preventDefault();
                  chipToRemove.remove();
                  saveComposerSelection();
                  syncComposer();
                  return;
                }
              }
            }
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
              event.preventDefault();
              sendDraft();
            }
          }}
        />
      </div>
      <div className="aira-chat-composer-actions">
        <div className="aira-chat-composer-tools">
          <input type="file" ref={attachmentInput} multiple hidden onChange={event => {
            const files = Array.from(event.currentTarget.files ?? []);
            setAttachments(previous => [...previous, ...files]);
            event.currentTarget.value = '';
          }} />
          <Button variant="ghost" shape="round" className="aira-chat-tool-btn" iconOnly icon="aira-composer-add" aria-label="添加附件"
            disabled={responding} onClick={() => attachmentInput.current?.click()} />
          <Button variant="ghost" shape="round" className="aira-chat-tool-btn" iconOnly icon="aira-composer-skill" aria-label="技能" aria-expanded={composerPanel === 'skills'}
            disabled={responding} onClick={() => setComposerPanel(prev => (prev === 'skills' ? null : 'skills'))} />
          <button type="button" className="aira-chat-tool-avatar" aria-label="切换助手" aria-expanded={composerPanel === 'assistants'}
            disabled={responding} onClick={() => setComposerPanel(prev => (prev === 'assistants' ? null : 'assistants'))}>
            <img src={`${import.meta.env.BASE_URL}icons/teacher-app/${(airaAssistants.find(a => a.id === selectedAssistantId) ?? airaAssistants[0]).avatar}`} alt="" width={24} height={24} />
          </button>
        </div>
      {responding
        ? <Button ref={stopButton} shape="round" className="aira-chat-send aira-chat-stop" aria-label="停止生成" onClick={() => {
            setPendingReply(null);
            document.getElementById(inputId)?.focus();
          }}><span aria-hidden="true" /></Button>
        : <Button type="submit" size="sm" shape="round" className="aira-chat-send" iconOnly icon="aira-composer-send" aria-label="发送" disabled={!canSend} />}
      </div>
    </form>
    </div> : <div ref={observeComposerFooter} className="aira-chat-composer aira-chat-composer--two-row aira-popup-permission-notice" role="status">
      <strong>暂无使用权限</strong>
      <p>你的账号还没有 AIRA 工作台的使用权限，请联系机构管理员为你配置「AIRA 工作台」权限。</p>
    </div>}>
    {glassStyle ? <AiraWelcome
      recommendations={airaRecommendationGroups[promptGroup]}
      groupNumber={promptGroup + 1}
      groupCount={airaRecommendationGroups.length}
      disabled={responding || !canUseChat}
      onRefresh={refreshPrompts}
      onSend={sendPrompt}
    /> : messages.length === 0 && <section className="aira-chat-suggestions" aria-labelledby={greetingId}>
      <div className="aira-chat-suggestions-heading">
        <h3 id={greetingId}>Hi&nbsp;&nbsp;我是AIRA</h3>
        <Button variant="text" size="sm" icon="refresh" onClick={refreshPrompts}>换一批</Button>
        <p>今天你想处理什么？告诉 AIRA，让工作变得更轻松。</p>
      </div>
      <AiraRecommendations recommendations={airaRecommendationGroups[promptGroup]} disabled={responding || !canUseChat} onSend={sendPrompt} />
    </section>}
    <div role="log" aria-label="对话消息" tabIndex={-1} ref={log}>
      <ul className="aira-chat-messages">
        {messages.map((message, index) => <li key={index}
          className={`aira-chat-message aira-chat-message--${message.role}`}
          aria-label={message.role === 'assistant' ? 'AIRA 回复' : '我的消息'}
          ref={!responding && index === messageCount - 1 ? attachLatestMessage : undefined}>
          <p className="aira-chat-bubble">{message.text}</p>
          {message.role === 'user' && message.attachments.length > 0 && (
            <ul className="aira-chat-attachments" aria-label="消息附件">
              {message.attachments.map((name, index) => <li key={index}>{name}</li>)}
            </ul>
          )}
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
          {message.role === 'assistant' && !responding && index === messageCount - 1 && message.followUps && message.followUps.length > 0 && (
            <div className="aira-chat-followups" aria-label="追问提示">
              {message.followUps.map(prompt => (
                <button key={prompt} type="button" className="aira-chat-followup" onClick={() => sendPrompt(prompt)}>
                  <span>{prompt}</span>
                  <Icon name="right" size="xs" />
                </button>
              ))}
            </div>
          )}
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
          <div className="aira-sidebar-shortcuts" role="group" aria-label="快捷入口">
            <button
              type="button"
              className="aira-sidebar-shortcut"
              onClick={() => toast.showToast({ message: '定时任务暂未接入' })}
            >
              <Icon name="alarm-01" size="md" />
              <span>定时任务</span>
            </button>
            <button
              type="button"
              className="aira-sidebar-shortcut"
              onClick={() => toast.showToast({ message: '对话分析暂未接入' })}
            >
              <Icon name="aira-chat-analysis" size="md" />
              <span>对话分析</span>
            </button>
          </div>
          {visiblePinned.length > 0 && <section className="aira-sidebar-group" aria-label="置顶">
            <h3>置顶</h3>
            <ul>{visiblePinned.map(chat => renderChat(chat))}</ul>
          </section>}
          <section className="aira-sidebar-group" aria-label="聊天">
            <h3>聊天</h3>
            {([
              { id: 'workbench', label: 'AIRA 工作台', count: todayRows.length },
              { id: 'im', label: 'AIRA-IM 助理', count: imChats.length + (chatFolder === 'im' && hasUnsavedCurrentChat ? 1 : 0) },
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
                    {imChats.map(chat => renderChat(chat))}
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
          <PopoverMenu
            appearance="light"
            arrow={false}
            placement="top-end"
            label={`${profileName}账户菜单`}
            trigger={
              <button
                type="button"
                className="aira-sidebar-avatar-wrap"
                aria-label={schoolName ? `${profileName} · ${schoolName}` : profileName}
              >
                <Avatar name={profileName} identity={profileName} src={profilePhoto} className="aira-sidebar-avatar" />
              </button>
            }
            header={
              <div className="aira-sidebar-account-header">
                <Avatar name={profileName} identity={profileName} src={profilePhoto} className="aira-sidebar-avatar" />
                <span className="aira-sidebar-account-name">{profileName}</span>
              </div>
            }
            actions={[
              { key: 'footprints', icon: 'clock-01', label: 'AIRA 足迹', onSelect: () => toast.showToast({ message: 'AIRA 足迹暂未接入' }) },
              { key: 'about', icon: 'info-square-01-contained', label: '认识 AIRA', onSelect: () => toast.showToast({ message: '认识 AIRA 暂未接入' }) },
              { key: 'archive', icon: 'inbox-01', label: '查看归档聊天', onSelect: () => toast.showToast({ message: '查看归档聊天暂未接入' }) },
              { key: 'settings', icon: 'gear', label: '设置', onSelect: () => setSettingsOpen(true) },
              { key: 'logout', icon: 'logout-02', label: '退出登录', danger: true, onSelect: () => toast.showToast({ message: '退出登录暂未接入' }) },
            ]}
          />
        </div>
      </div>
    </div>
  </SideDrawer>
  <Dialog
    open={renamingChat !== null}
    stacked
    onOpenChange={open => { if (!open) setRenamingChat(null); }}
    title="重命名对话"
    actions={[
      { label: '取消' },
      {
        label: '保存',
        closeOnSelect: false,
        onSelect: () => {
          const trimmed = renameDraft.trim();
          if (!trimmed) {
            toast.showToast({ message: '请输入对话名称' });
            return;
          }
          if (renamingChat) {
            setChatTitles(previous => ({ ...previous, [renamingChat.id]: trimmed }));
          }
          setRenamingChat(null);
          toast.showToast({ message: '已重命名' });
        },
      },
    ]}
  >
    <Input label="对话名称" layout="external" hideLabel value={renameDraft} onValueChange={setRenameDraft} />
  </Dialog>
  <BottomSheet
    open={settingsOpen}
    stacked
    stackLevel={2}
    onOpenChange={setSettingsOpen}
    title="AIRA 主题设置"
  >
    <div className="aira-settings-sheet">
      <p className="aira-settings-desc">独立控制 AIRA 内页面、按钮与弹层的主题色，不随系统全局主题变化。</p>
      <ul className="aira-settings-brands" role="radiogroup" aria-label="AIRA 主题色">
        {previewBrands.map(brand => {
          const selected = airaBrandName === brand.light.name;
          const swatch = brand.light.swatches.find(item => item.step === '600') ?? brand.light.swatches[0];
          return (
            <li key={brand.light.name}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                className="aira-settings-brand-option"
                data-selected={selected || undefined}
                onClick={() => setAiraBrandName(brand.light.name)}
              >
                <span className="aira-settings-brand-dot" style={{ background: swatch ? `var(${swatch.cssVariable})` : undefined }} aria-hidden="true" />
                <span className="aira-settings-brand-label">{brand.light.label}</span>
                {selected && <Icon name="check" size="sm" className="aira-settings-brand-check" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  </BottomSheet>
  </ThemeScopeProvider>;
}
