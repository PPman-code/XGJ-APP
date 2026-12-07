import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`current icon library exposes the new symbol and updated checks in ${theme}`, async ({ page }) => {
    await page.goto(`/#/handoff?theme=${theme}`);
    const details = page.locator('.icon-library-details');
    await details.getByText(/^查看全部 \d+ 个图标$/).click();
    const local = details.getByRole('region', { name: '本地图标', exact: true });
    const iconfont = details.getByRole('region', { name: 'Iconfont', exact: true });
    await expect(iconfont.locator('.icon-tile')).toHaveCount(225);
    await expect(local.getByRole('region', { name: /^独立 SVG/ }).getByText('schedule-palette', { exact: true })).toBeVisible();
    await expect(local.getByRole('region', { name: /^图片图标 · PNG/ }).getByText('wone-logo.png', { exact: true })).toBeVisible();
    const search = details.getByRole('searchbox');
    await search.fill('zujiangouxuan');
    const tile = details.locator('.icon-tile');
    await expect(tile).toHaveCount(1);
    await expect(tile.locator('use')).toHaveAttribute('href', /#SSX-zujiangouxuan$/);
    await search.fill('loading');
    await expect(local.locator('[data-icon="loading"]')).toHaveCount(1);
    await expect(details.locator('.icon-tile')).toHaveCount(1);
    await search.fill('tab-aira');
    await expect(details.locator('.icon-tile')).toHaveCount(1);
    await expect(local.getByText('app-tab-aira', { exact: true })).toBeVisible();
    await search.fill('report-card.svg');
    await expect(details.locator('.icon-tile')).toHaveCount(1);
    await expect(local.getByText('pages/teacher-app/v1/home/report-card.svg', { exact: true })).toBeVisible();
    for (const query of ['筛选', 'filter', 'pages/prospective-students/v1/filter.svg']) {
      await search.fill(query);
      await expect(tile).toHaveCount(1);
      await expect(tile.getByText('list-filter', { exact: true })).toBeVisible();
    }
    const symbol = await page.request.get('/iconfont/ssx-design.symbol.svg');
    const source = await symbol.text();
    expect(source).toContain('id="SSX-zujiangouxuan"');
    expect(source).toContain('id="SSX-check"');
    expect(source).toContain('id="SSX-close"');
    expect(source).toContain('id="SSX-loading"');
    const response = await page.request.get('/downloads/ssx-design-5242145.zip');
    expect(response.ok()).toBe(true);
  });
}
