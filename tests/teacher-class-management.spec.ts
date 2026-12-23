import { expect, test } from '@playwright/test';

test('workbench opens class management and creates a class with a shared student roster', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('ssx-teacher-app-demo-login-v1', JSON.stringify({
      schoolId: 'xinghe',
      bindings: [{ schoolId: 'xinghe', phone: '13700137000' }],
      demoBindingsInitialized: true,
    }));
  });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v4');
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  const workbench = page.locator('.workbench-modules');
  await workbench.getByRole('button', { name: '班级管理', exact: true }).click();
  const classes = page.getByRole('main', { name: '班级管理', exact: true });
  await classes.getByRole('textbox', { name: '搜索班级', exact: true }).fill('少儿水彩');
  await expect(classes.locator('.class-list-row')).toHaveCount(1);
  const tabs = page.getByRole('tablist', { name: '管理类型', exact: true });
  await tabs.evaluate(element => { element.dataset.retained = 'true'; });
  await tabs.getByRole('tab', { name: '学员', exact: true }).click();
  const students = page.getByRole('main', { name: '学员管理', exact: true });
  await students.getByRole('textbox', { name: '搜索学员', exact: true }).fill('陈小宇');
  await tabs.getByRole('tab', { name: '班级', exact: true }).click();
  await expect(tabs).toHaveAttribute('data-retained', 'true');
  await expect(classes.getByRole('textbox', { name: '搜索班级', exact: true })).toHaveValue('少儿水彩');
  await tabs.getByRole('tab', { name: '学员', exact: true }).click();
  await expect(students.getByRole('textbox', { name: '搜索学员', exact: true })).toHaveValue('陈小宇');
  await tabs.getByRole('tab', { name: '班级', exact: true }).click();
  await classes.getByRole('button', { name: '查看少儿水彩 · A 班班级详情', exact: true }).click();

  const detail = page.getByRole('main', { name: '班级详情', exact: true });
  await expect(detail.locator('.class-roster-row')).toHaveCount(8);
  await detail.getByRole('tab', { name: '座位表', exact: true }).click();
  await detail.locator('.class-detail-seat-grid .occupied').first().click();
  await expect(page.getByRole('main', { name: '学员详情', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回班级详情', exact: true }).click();
  await expect(detail.getByRole('tab', { name: '座位表', selected: true })).toBeVisible();
  await detail.getByRole('tab', { name: '课表', exact: true }).click();
  await expect(detail.locator('.class-detail-month')).toBeVisible();
  await page.getByRole('button', { name: '返回班级管理', exact: true }).click();
  await expect(classes.getByRole('textbox', { name: '搜索班级', exact: true })).toHaveValue('少儿水彩');
  await page.getByRole('button', { name: '返回工作台', exact: true }).click();

  await workbench.getByRole('button', { name: '新增班级', exact: true }).click();
  const form = page.getByRole('dialog', { name: '新增班级', exact: true });
  await form.getByLabel('班级名称').fill('趣味陶艺 · 周末班');
  await form.getByLabel('课程名称').fill('趣味陶艺');
  await form.getByLabel('班级标签').fill('基础班');
  await form.getByLabel('任课老师').fill('李老师');
  await form.getByLabel('计划开班日期').fill('2026-12-25');
  await form.getByRole('button', { name: '创建班级', exact: true }).click();
  await classes.getByRole('button', { name: '查看趣味陶艺 · 周末班班级详情', exact: true }).click();
  await page.getByRole('button', { name: '添加学员', exact: true }).click();
  const add = page.getByRole('dialog', { name: /添加学员 · 剩余/ });
  await add.getByRole('tab', { name: '已分班', exact: true }).click();
  const candidate = add.getByRole('button', { name: /^选择/ }).first();
  const studentName = (await candidate.getAttribute('aria-label'))!.slice(2);
  await candidate.click();
  await add.getByRole('button', { name: '添加学员（1）', exact: true }).click();
  await expect(detail.locator('.class-roster-row')).toContainText(studentName);
});
