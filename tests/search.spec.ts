import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`search preview opens a full-screen search page and restores focus in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/?component=search&theme=${theme}`);
    await expect(page.getByRole('link', { name: '独立打开' })).toHaveAttribute('href', `#/mobile?theme=${theme}&component=search`);
    await page.goto(`/#/mobile?component=search&theme=${theme}`);
    const entry = page.getByRole('button', { name: '搜索功能', exact: true });
    const search = page.getByRole('dialog', { name: '搜索功能', exact: true });
    const input = search.getByRole('textbox', { name: '搜索功能', exact: true });
    await expect(input).toHaveCount(0);
    await entry.click();
    await expect(search).toHaveCSS('height', '844px');
    await expect(search.locator('.search')).toHaveCSS('height', '44px');
    await expect(input).toHaveCSS('height', '36px');
    await expect(input).toBeFocused();
    await input.fill('课表');
    await expect(search.getByRole('button', { name: '课表', exact: true })).toBeVisible();
    await input.fill('没有这个功能');
    await expect(search.getByText('未找到相关功能')).toBeVisible();
    const clear = search.getByRole('button', { name: '清除搜索' });
    await expect(clear.locator('use')).toHaveAttribute('href', /#SSX-close-circle-fill$/);
    expect(await clear.evaluate(el => parseFloat(getComputedStyle(el, '::after').height))).toBeGreaterThanOrEqual(40);
    await clear.click();
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await search.getByRole('button', { name: '取消', exact: true }).click();
    await expect(entry).toBeFocused();

    const iconEntry = page.getByRole('button', { name: '搜索工作台功能', exact: true });
    await iconEntry.click();
    const iconSearch = page.getByRole('dialog', { name: '搜索工作台功能', exact: true });
    await expect(iconSearch.getByRole('textbox', { name: '搜索工作台功能', exact: true })).toBeFocused();
    await iconSearch.getByRole('button', { name: '取消', exact: true }).click();
    await expect(iconEntry).toBeFocused();
  });
}
