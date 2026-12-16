/* 课程资料演示数据与读取开关，单独放一个文件：组件文件只导出组件，快刷新才不报警。 */

/** 页面配置开关打开时默认填入的演示资料：第 4 章 6 个课件 + 6 张照片（末张模拟拍照点名）。 */
const demoFillCoursewares: readonly string[] = [
  '第4章-风景写生构图.pptx',
  '光影层次示范视频.mp4',
  '写生练习单.pdf',
  '色彩参考图1.png',
  '色彩参考图2.jpg',
  '课后作业说明.pdf',
];
export const lessonDemoFill = {
  chapterTitle: '04 风景写生与光影层次',
  coursewares: demoFillCoursewares,
  content: '学习户外风景取景构图、明暗交界线处理及冷暖光影层次表现。',
  note: '04 风景写生与光影层次：①风景写生构图 ②光影层次示范 ③写生练习单 ④色彩参考图1 ⑤色彩参考图2 ⑥课后作业说明，请按章节顺序完成预习与课后练习。',
  courseware: demoFillCoursewares.join('、'),
  photos: [1, 2, 3, 4, 5, 6].map(index => `${import.meta.env.BASE_URL}mock/students/avatar-0${index}.png`),
};

/** 当前路由是否打开了「默认填入资料」开关（URL `demoFill=1`）。 */
export function readLessonDemoFill() {
  if (typeof window === 'undefined') return false;
  const query = window.location.hash.split('?')[1] ?? window.location.search.slice(1);
  return new URLSearchParams(query).get('demoFill') === '1';
}

