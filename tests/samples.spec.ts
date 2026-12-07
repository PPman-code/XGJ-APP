import { test, expect } from '@playwright/test';

test('filter panel applies multi-select teachers through the nested sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/samples/v1?theme=light');
  await page.getByRole('button', { name: '打开筛选', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: '筛选学员', exact: true });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('group', { name: '查看学员范围', exact: true })).toBeVisible();

  await drawer.getByRole('button', { name: /班级任课老师/ }).click();
  const teacherSheet = page.getByRole('dialog', { name: '选择班级任课老师', exact: true });
  await expect(teacherSheet).toBeVisible();
  const options = teacherSheet.getByRole('group', { name: '班级任课老师选项', exact: true });
  await options.getByRole('button', { name: '刘老师', exact: true }).click();
  await options.getByRole('button', { name: '王老师', exact: true }).click();
  await expect(options.getByRole('button', { name: '刘老师', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await teacherSheet.getByRole('button', { name: '确定', exact: true }).click();

  await expect(drawer.getByRole('button', { name: /班级任课老师/ })).toContainText('已选 2 项');
  await drawer.getByRole('button', { name: '确定', exact: true }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: '已生效' })).toContainText('2 项条件');
});

test('filter panel rejects an inverted number range', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/samples/v1?theme=light');
  await page.getByRole('button', { name: '打开筛选', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: '筛选学员', exact: true });
  await drawer.getByLabel('剩余数量最低值', { exact: true }).fill('20');
  await drawer.getByLabel('剩余数量最高值', { exact: true }).fill('10');
  await drawer.getByRole('button', { name: '确定', exact: true }).click();
  await expect(drawer.getByRole('alert')).toContainText('最低值不能大于最高值');
  await expect(drawer).toBeVisible();
});

test('points adjustment selects a rule and updates the local balance', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/samples/v1?theme=light');
  await expect(page.getByText('当前余额 12.8 分', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '加积分', exact: true }).click();
  const selector = page.getByRole('dialog', { name: '选择加分项', exact: true });
  await expect(selector).toBeVisible();
  await selector.getByRole('checkbox', { name: /课堂表现积极/ }).click();
  await expect(selector.getByRole('status')).toContainText('已选 1 项');
  await selector.getByRole('button', { name: '确认选择', exact: true }).click();

  const editor = page.getByRole('dialog', { name: '加积分', exact: true });
  await expect(editor).toContainText('本次加分');
  await editor.getByRole('button', { name: '确认加分', exact: true }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByText('当前余额 15.8 分', { exact: true })).toBeVisible();
});

test('bundle sheet requires a specification before listing classes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/samples/v1?theme=light');
  await page.getByRole('button', { name: '普通课程', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: '选择规格参数', exact: true });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('group', { name: '规格（必选）', exact: true })).toBeVisible();
  const classChoice = sheet.getByRole('button', { name: /声乐启蒙·周六基础班/ });
  await expect(classChoice).toBeDisabled();
  await sheet.getByRole('button', { name: '20课时', exact: true }).click();
  await expect(classChoice).toBeEnabled();
  await expect(sheet.getByText('剩余 8 席', { exact: true }).first()).toBeVisible();
});
