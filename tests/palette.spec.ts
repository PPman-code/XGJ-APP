import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

function readPalette(name: string) {
  return JSON.parse(readFileSync(new URL(`../design-system/tokens/${name}.json`, import.meta.url), 'utf8')) as {
    families: Record<string, { values: Record<string, string> }>;
  };
}

const mainPalette = readPalette('palette');
const moduleColors = JSON.parse(readFileSync(new URL('../design-system/tokens/module-colors.json', import.meta.url), 'utf8')) as {
  colors: Record<string, { light: string; dark: string }>;
};

for (const theme of ['light', 'dark']) {
  test(`palette page displays its complete source in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/#/palette?theme=${theme}`);
    const content = page.locator('.palette-content');
    await expect(content.getByRole('heading', { name: '色板', exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
    await expect(content.locator('.palette-section-head h2')).toHaveText(['亮色', '暗色', '单色']);
    const lightRows = content.locator('.palette-row.is-light');
    const darkRows = content.locator('.palette-row.is-dark');
    expect(await lightRows.count()).toBeGreaterThanOrEqual(14);
    await expect(darkRows).toHaveCount(await lightRows.count());
    for (const row of await content.locator('.palette-row.is-light, .palette-row.is-dark').all()) {
      await expect(row.locator('.palette-swatch-step')).toHaveText(
        Array.from({ length: 10 }, (_, index) => String((index + 1) * 100)),
      );
    }
    await expect(content.locator('.palette-row.is-single h3')).toHaveText(['纯黑', '纯白', '微信蓝（链接）', '微信蓝（链接·暗）']);
    await expect(content.locator('button[title^="--palette-white-600"]')).toContainText('#FFFFFF');
    const displayedFamilies = await content.locator('.palette-row').evaluateAll(rows => Object.fromEntries(rows.map(row => [
      row.querySelector('.palette-row-head code')?.textContent,
      Array.from(row.querySelectorAll('.palette-swatch-hex'), cell => cell.textContent),
    ])));
    expect(displayedFamilies).toEqual(Object.fromEntries(Object.entries(mainPalette.families).map(
      ([key, family]) => [key, Object.values(family.values)],
    )));
    const href = await content.getByRole('link', { name: '查看 palette.json' }).getAttribute('href');
    const response = await page.request.get(new URL(href!, page.url()).href);
    expect(await response.json()).toEqual(mainPalette);
    // 模块预览应当让位给色板页，避免两个内容区同时可见。
    await expect(page.locator('.workspace-content')).toBeHidden();
  });
}

test('module colors page lists every flattened module color and copies its variable', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/palette/modules?theme=light');
  const content = page.locator('.palette-content');
  await expect(content.getByRole('heading', { name: '模块专属色', exact: true })).toBeVisible();
  await expect(content.locator('.palette-section-head h2')).toHaveText(['AIRA', '我的页', '工作台', 'App 氛围']);
  await expect(content.locator('.module-color')).toHaveCount(Object.keys(moduleColors.colors).length);

  // 每个模块色卡片显示亮暗两个 HEX，且数量与源文件一致。
  const cards = await content.locator('.module-color').evaluateAll(cards => cards.map(card => ({
    name: card.querySelector('code')?.textContent,
    light: card.querySelector('.module-swatch-light')?.textContent,
    dark: card.querySelector('.module-swatch-dark')?.textContent,
  })));
  expect(cards.length).toBe(Object.keys(moduleColors.colors).length);
  for (const card of cards) {
    expect(card.name).toMatch(/^--color-/);
    expect(card.light).toMatch(/^#[0-9A-F]{6}$/);
    expect(card.dark).toMatch(/^#[0-9A-F]{6}$/);
  }

  // 点击变量名复制。
  const first = content.locator('.layer-token-name').first();
  await first.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^--color-/);

  // 查看源文件链接。
  const href = await content.getByRole('link', { name: '查看 module-colors.json' }).getAttribute('href');
  const response = await page.request.get(new URL(href!, page.url()).href);
  expect(await response.json()).toEqual(moduleColors);

  // 深色切换只影响展示，模块色本身亮暗同值时不变。
  await expect(page.locator('.module-swatch').first()).toBeVisible();
});

test('palette swatch copies its CSS variable and the sidebar keeps one active item', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/palette?theme=light');
  const nav = page.getByRole('navigation', { name: 'Design Token 分层导航' });
  await expect(nav.getByRole('link')).toHaveText(['色板L1', '角色/RolesL2', '语义/SemanticL3']);
  const moduleNav = page.getByRole('navigation', { name: '模块配色' });
  await expect(page.locator('.nav-item.active')).toContainText('色板');

  const swatch = page.locator('button[title^="--palette-red-100"]').first();
  await swatch.click();
  await expect(page.locator('.palette-swatch-copied')).toHaveCount(1);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^--palette-red-/);

  await moduleNav.getByRole('link', { name: '模块专属色' }).click();
  await expect(page).toHaveURL(/#\/palette\/modules\?theme=light$/);
  await expect(moduleNav.locator('[aria-current="page"]')).toHaveText('模块专属色');
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '模块专属色', exact: true })).toBeVisible();

  await page.getByRole('navigation', { name: '组件与规范导航' }).getByRole('link', { name: /组件预览/ }).click();
  await expect(page.locator('.palette-content')).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(1);
});
