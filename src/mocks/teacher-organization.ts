import { HUNAN_CAMPUS_OPTIONS } from './campuses';
import type { TeacherOrganization } from '../pages/teacher-app/v1/teacher-organization';

const teacherPortraits = `${import.meta.env.BASE_URL}mock/teachers/`;

const campusOrganizations: Record<string, Omit<TeacherOrganization, 'id' | 'label'>> = {
  east: {
    teachers: [
      { id: 'teacher-zhou', name: '周老师', avatar: `${teacherPortraits}avatar-01.png` },
      { id: 'teacher-he', name: '何老师', avatar: `${teacherPortraits}avatar-02.png` },
      { id: 'teacher-fang', name: '方雨晴', avatar: `${teacherPortraits}avatar-03.png` },
      { id: 'teacher-xie', name: '谢文静', avatar: `${teacherPortraits}avatar-04.png` },
      { id: 'teacher-yang', name: '杨晨' },
      { id: 'teacher-qin', name: '秦嘉宁' },
      { id: 'teacher-ma', name: '马佳怡' },
      { id: 'teacher-zhang', name: '张宇航' },
      { id: 'teacher-lin', name: '林书瑶' },
      { id: 'teacher-shen', name: '沈思远' },
      { id: 'teacher-han', name: '韩悦' },
      { id: 'teacher-lu', name: '陆子轩' },
      { id: 'teacher-gu', name: '顾晓彤' },
      { id: 'teacher-yao', name: '姚立' },
      { id: 'teacher-ouyang', name: '欧阳晓雪' },
      { id: 'teacher-situ', name: '司徒明月老师' },
    ],
    children: [
      {
        id: 'east-research',
        label: '教学教研部',
        teachers: [
          { id: 'teacher-wang', name: '王老师' },
          { id: 'teacher-li', name: '李老师', avatar: `${import.meta.env.BASE_URL}icons/teacher-app/profile-avatar.png` },
        ],
        children: [
          {
            id: 'east-art',
            label: '美术教研组',
            teachers: [{ id: 'teacher-xu', name: '许老师' }, { id: 'teacher-luo', name: '罗老师' }],
            children: [
              { id: 'east-sketch', label: '素描课程组', teachers: [{ id: 'teacher-jiang', name: '蒋老师' }] },
            ],
          },
          { id: 'east-music', label: '音乐教研组', teachers: [{ id: 'teacher-deng', name: '邓老师' }] },
        ],
      },
      {
        id: 'east-services',
        label: '教务服务部',
        teachers: [{ id: 'teacher-wu', name: '吴老师' }],
        children: [
          { id: 'east-class-advisors', label: '班主任组', teachers: [{ id: 'teacher-song', name: '宋老师' }] },
        ],
      },
    ],
  },
  west: {
    teachers: [{ id: 'teacher-sun', name: '孙老师' }],
    children: [
      {
        id: 'west-art',
        label: '艺术培训部',
        teachers: [{ id: 'teacher-chen', name: '陈老师' }, { id: 'teacher-zhao', name: '赵老师' }],
        children: [
          { id: 'west-painting', label: '儿童画组', teachers: [{ id: 'teacher-qian', name: '钱老师' }] },
        ],
      },
      { id: 'west-services', label: '教务服务部', teachers: [{ id: 'teacher-zheng', name: '郑老师' }] },
    ],
  },
  south: {
    teachers: [{ id: 'teacher-feng', name: '冯老师' }],
    children: [
      {
        id: 'south-academics',
        label: '课程教学部',
        teachers: [{ id: 'teacher-gao', name: '高老师' }],
        children: [
          { id: 'south-dance', label: '舞蹈教学组', teachers: [{ id: 'teacher-tang', name: '唐老师' }] },
        ],
      },
    ],
  },
};

export const demoTeacherSchool: TeacherOrganization = {
  id: 'xinghe',
  label: '星禾艺术学校',
  children: HUNAN_CAMPUS_OPTIONS.map(campus => ({ ...campus, ...campusOrganizations[campus.id] })),
};
