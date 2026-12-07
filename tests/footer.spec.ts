import { test, expect, type Page } from '@playwright/test';

async function checkFooter(page: Page, title?: string) {
  const dialog = title ? page.getByRole('dialog', { name: title, exact: true }) : page.getByRole('dialog');
  const footer = dialog.locator('.sheet-footer');
  await expect(footer).toHaveCSS('height', '56px');
  await expect(footer).toHaveCSS('padding-top', '8px');
  await expect(footer).toHaveCSS('padding-bottom', '8px');
  for (const button of await footer.getByRole('button').all()) await expect(button).toHaveCSS('height', '40px');
  const actions = footer.locator('.sheet-actions > button');
  if (await actions.count() === 2) await expect(actions.first()).toHaveClass(/button--soft/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

for (const theme of ['light', 'dark']) {
  test(`standard popup footers are 56px in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/pages/samples/v1?theme=${theme}`);
    await page.getByRole('button', { name: '打开筛选', exact: true }).click();
    await checkFooter(page);
    await page.goto(`/#/mobile?theme=${theme}`);
    for (const name of ['基础弹层', '选择弹层', '分组筛选', '多选列表', '长内容弹层']) {
      await page.getByRole('button', { name, exact: true }).click();
      await checkFooter(page);
    }
    await page.getByRole('button', { name: /^选择示例/ }).click();
    await checkFooter(page);
  });
}
