import { Icon } from '../../../components/ui/Icon';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import './system-messages.css';

interface SystemMessageItem {
  id: string;
  title: string;
  time: string;
  subject: string;
  body: string;
}

const DEMO_SYSTEM_MESSAGES: readonly SystemMessageItem[] = [
  {
    id: 'msg-1',
    title: '运营日报已生成',
    time: '11-12 19:00',
    subject: '运营日报 · 2026-11-12（星期四）',
    body: '李老师您好，已为您生成星星美术的运营日报。您可以查看当日收费、课消、班级出勤和招生转化情况，请查阅。',
  },
  {
    id: 'msg-2',
    title: '上课提醒',
    time: '11-12 16:17',
    subject: '2026数学',
    body: '本节课将于 2026-11-13 09:00–10:00 开始。请提前确认上课安排，并在课后及时完成点名。',
  },
  {
    id: 'msg-3',
    title: '课后点名提醒',
    time: '11-12 14:33',
    subject: '排课冲突吗',
    body: '该排课的上课时间为 13:30–14:30。请核对实到、请假和缺勤情况，确认后提交本节课的点名结果。',
  },
  {
    id: 'msg-4',
    title: '单次排课提醒',
    time: '11-12 11:30',
    subject: '舞蹈周二15点班',
    body: '本次课程安排在 2026-11-12 15:00–16:00。如需调整时间，请提前与校区教务确认。',
  },
];

export function SystemMessagesPage({
  preview,
  onBack,
}: {
  preview?: boolean;
  onBack: () => void;
}) {
  const { showToast } = useToast();

  return (
    <AppPage
      title="系统消息"
      className="system-messages-page"
      preview={preview}
      background="transparent"
      solidNavOnScroll
      backIcon="left"
      backLabel="返回首页"
      onBack={onBack}
      scrollKey="system-messages"
    >
      <div className="system-messages-list">
        {DEMO_SYSTEM_MESSAGES.map((item) => (
          <article key={item.id} className="system-message-card">
            <header className="system-message-head">
              <h2>{item.title}</h2>
              <time>{item.time}</time>
            </header>
            <div className="system-message-body">
              <p className="system-message-subject">{item.subject}</p>
              <p className="system-message-content">{item.body}</p>
            </div>
            <button
              type="button"
              className="system-message-action"
              onClick={() => showToast({ message: `「${item.title}」详情暂未接入` })}
            >
              <span>查看详情</span>
              <Icon name="right" size="sm" />
            </button>
          </article>
        ))}
      </div>
    </AppPage>
  );
}
