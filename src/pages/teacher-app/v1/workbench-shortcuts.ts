import type { IconName } from '../../../components/ui/Icon';
import type { WorkbenchModuleDestination } from './TeacherWorkbenchModules';

export type ShortcutTone = 'orange' | 'yellow' | 'blue';

export interface WorkbenchModuleItem {
  id: string;
  label: string;
  homeLabel?: string;
  tone: ShortcutTone;
  icon?: IconName;
  destination?: WorkbenchModuleDestination;
}

export interface WorkbenchModuleGroup {
  label: string;
  entries: readonly WorkbenchModuleItem[];
}

export const defaultShortcutIds: readonly string[] = ['schedule', 'charge', 'rollCall', 'students'];

const tones: readonly ShortcutTone[] = ['orange', 'yellow', 'blue'];

export const workbenchModuleGroups: readonly WorkbenchModuleGroup[] = [
  {
    label: '教学',
    entries: [
      { id: 'schedule', label: '课表', tone: 'orange', icon: 'home-timetable', destination: 'schedule' },
      { id: 'review', label: '上课点评', tone: tones[1] },
      { id: 'classes', label: '班级管理', tone: tones[2] },
      { id: 'roster', label: '班级花名册', tone: tones[0] },
      { id: 'makeup', label: '补课管理', tone: tones[1] },
      { id: 'rollCall', label: '点名', tone: 'blue', icon: 'home-roll-call', destination: 'rollCall' },
    ],
  },
  {
    label: '学员',
    entries: [
      { id: 'students', label: '学员管理', homeLabel: '学员', tone: 'orange', icon: 'home-students' },
      { id: 'moments', label: '学员动态', tone: tones[0] },
      { id: 'summary', label: '学员总结', tone: tones[1] },
      { id: 'connect', label: '师生信', tone: tones[2] },
      { id: 'followUp', label: '意向客户', tone: tones[0], destination: 'followUp' },
    ],
  },
  {
    label: '收费',
    entries: [
      { id: 'charge', label: '收费', tone: 'yellow', icon: 'home-enrollment', destination: 'charge' },
      { id: 'orders', label: '订单', tone: tones[2], destination: 'orders' },
      { id: 'refund', label: '退费', tone: tones[0] },
    ],
  },
];

export const allWorkbenchModules: readonly WorkbenchModuleItem[] = workbenchModuleGroups.flatMap(group => group.entries);

export function resolveShortcutItems(ids: readonly string[]): WorkbenchModuleItem[] {
  return ids
    .map(id => allWorkbenchModules.find(item => item.id === id))
    .filter((item): item is WorkbenchModuleItem => Boolean(item));
}
