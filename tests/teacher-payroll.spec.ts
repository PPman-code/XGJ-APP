import { expect, test } from '@playwright/test';

test('my payroll list switches years with the wheel picker and opens a monthly detail', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '我的工资条', exact: true }).click();

  await expect(page.getByRole('button', { name: '切换工资年份，当前 2026 年', exact: true })).toContainText('2026年');
  const yearTrigger = page.getByRole('button', { name: '切换工资年份，当前 2026 年', exact: true });
  expect(Math.round((await yearTrigger.boundingBox())!.height)).toBe(32);
  await expect(yearTrigger).toHaveCSS('font-size', '16px');
  await expect(yearTrigger).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(yearTrigger).toHaveCSS('text-decoration-line', 'none');
  const yearBar = page.locator('.payroll-year-bar');
  expect(Math.round((await yearBar.boundingBox())!.height)).toBe(40);
  await expect(yearBar).not.toHaveAttribute('data-scrolled', 'true');
  expect(Math.abs((await yearTrigger.boundingBox())!.x - 16)).toBeLessThan(1);
  await page.setViewportSize({ width: 390, height: 500 });
  await page.locator('.product-scroll').evaluate(el => { el.scrollTop = 120; });
  await expect(yearBar).toHaveAttribute('data-scrolled', 'true');
  // 顶部导航透明，吸顶后年份栏保持页面底色，不变成白色，只保留底部分割线。
  await expect(yearBar).toHaveCSS('background-color', 'rgb(247, 248, 250)');
  await expect(yearBar).toHaveCSS('box-shadow', /inset/);
  await page.locator('.product-scroll').evaluate(el => { el.scrollTop = 0; });
  await expect(yearBar).not.toHaveAttribute('data-scrolled', 'true');
  await page.setViewportSize({ width: 390, height: 844 });
  const monthGroup = page.getByRole('group', { name: '2026年工资条' });
  await expect(monthGroup.getByRole('button')).toHaveCount(12);
  const groupBox = (await monthGroup.boundingBox())!;
  expect(Math.abs(groupBox.x - 12)).toBeLessThan(1);
  await expect(monthGroup.getByRole('button').first()).toHaveText('12月-工资');
  await expect(monthGroup.getByRole('button').last()).toHaveText('1月-工资');

  await page.getByRole('button', { name: '切换工资年份，当前 2026 年', exact: true }).click();
  const picker = page.getByRole('dialog', { name: '选择年份', exact: true });
  await expect(picker).toBeVisible();
  await picker.getByRole('option', { name: '2024年' }).click();
  await picker.getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.getByRole('button', { name: '切换工资年份，当前 2024 年', exact: true })).toContainText('2024年');
  await expect(page.getByRole('group', { name: '2024年工资条' }).getByRole('button')).toHaveCount(12);

  await page.getByRole('group', { name: '2024年工资条' }).getByRole('button', { name: '12月-工资' }).click();
  const summary = page.getByRole('region', { name: '工资概况' });
  await expect(summary.getByText('实发工资', { exact: true })).toBeVisible();
  await expect(summary.getByText('发工资日期：2025年1月10日', { exact: true })).toBeVisible();
  await expect(summary.locator('.payroll-summary-amount')).toHaveCSS('font-family', /TCloudNumber/);
  await expect(summary).toHaveCSS('background-image', /linear-gradient/);
  await expect(summary).toHaveCSS('padding-left', '16px');
  const summaryBox = (await summary.boundingBox())!;
  expect(Math.abs(summaryBox.x - 12)).toBeLessThan(1);
  const details = page.getByRole('group', { name: '工资明细' });
  await expect(details.locator('.base-cell-label')).toHaveText(['基本工资', '课时费', '奖金', '五险一金', '扣款', '实发工资']);
  await expect(details.locator('.payroll-item-amount[data-total]')).toHaveCount(1);

  await page.getByRole('button', { name: '返回我的工资条', exact: true }).click();
  await expect(page.getByRole('group', { name: '2024年工资条' })).toBeVisible();
  await page.getByRole('button', { name: '返回我的', exact: true }).click();
  await expect(page.getByRole('button', { name: '我的工资条', exact: true })).toBeVisible();
});
