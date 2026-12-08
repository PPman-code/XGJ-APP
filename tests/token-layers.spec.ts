import { test, expect } from '@playwright/test';

test('new semantic tokens display independent sidebar and category dots until clicked', async ({ page }) => {
  const storageKey = 'ssx:semantic-token-notices';
  await page.goto('/#/palette?theme=light');
  const sidebar = page.getByRole('link', { name: /^语义\/Semantic/ });
  await expect(sidebar).toBeVisible();
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), storageKey)).not.toBeNull();
  await expect(sidebar.locator('.token-new-dot')).toHaveCount(0);
  await page.evaluate(key => {
    const seen = JSON.parse(localStorage.getItem(key)!);
    const additions = ['--space-4', '--color-button-brand-fill'];
    for (const layer of ['sidebar', 'tabs']) {
      seen[layer] = seen[layer].filter((id: string) => !additions.includes(id));
    }
    localStorage.setItem(key, JSON.stringify(seen));
  }, storageKey);
  await page.reload();
  await expect(sidebar.locator('.token-new-dot')).toBeVisible();
  await sidebar.click();
  await expect(sidebar.locator('.token-new-dot')).toHaveCount(0);

  const views = page.getByRole('group', { name: '语义层分类' });
  const common = views.getByRole('button', { name: /^通用 Token/ });
  const component = views.getByRole('button', { name: /^组件 Token/ });
  await expect(common.locator('.token-new-dot')).toBeVisible();
  await expect(component.locator('.token-new-dot')).toBeVisible();
  await common.click();
  await expect(common.locator('.token-new-dot')).toHaveCount(0);
  await page.reload();
  await expect(common.locator('.token-new-dot')).toHaveCount(0);
  await expect(component.locator('.token-new-dot')).toBeVisible();
  await component.click();
  await expect(component.locator('.token-new-dot')).toHaveCount(0);
});

function tokenPaths(node: Record<string, unknown>, path = ''): string[] {
  if (node.$type) return [path];
  return Object.entries(node).flatMap(([key, value]) =>
    value && typeof value === 'object' ? tokenPaths(value as Record<string, unknown>, path ? `${path}.${key}` : key) : []);
}

test('role layer lists every role with its light and dark family', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/#/roles?theme=light');
  const content = page.locator('.palette-content');
  await expect(content.getByRole('heading', { name: '角色/Roles', exact: true })).toBeVisible();
  await expect(content.locator('.palette-section-head h2')).toHaveText(['品牌', '功能', '链接', '中性']);
  const href = await content.getByRole('link', { name: '查看 roles.json' }).getAttribute('href');
  const { roles } = await (await page.request.get(new URL(href!, page.url()).href)).json();
  expect(roles.link).toMatchObject({ $group: 'link', $light: 'wechatBlue', $dark: 'darkWechatBlue' });
  expect(roles).not.toHaveProperty('information');
  for (const role of Object.values(roles)) expect(role).not.toHaveProperty('$derived');
  await expect(content.locator('.layer-row:visible')).toHaveCount(Object.keys(roles).length);
  const neutralRows = content.locator('.palette-section').filter({ hasText: '中性' }).first();
  await expect(neutralRows.locator('.layer-row-head h3')).toHaveText(['中性色', '黑色透明', '白色透明']);
  await expect(content.getByText('工具色', { exact: true })).toHaveCount(0);
  await expect(content.getByText('组件角色', { exact: true })).toHaveCount(0);
  await expect(content.getByText('模块角色', { exact: true })).toHaveCount(0);
  expect(Object.values(roles).some((entry) => (entry as { $group: string }).$group === 'module')).toBe(false);
  const displayedRoles = await content.locator('.layer-row:visible').evaluateAll(rows => rows.map(row => row.getAttribute('data-role')));
  expect(displayedRoles.sort()).toEqual(Object.keys(roles).sort());

  const brand = content.locator('.layer-row').first();
  await expect(brand).toContainText('主题色');
  await expect(brand.locator('.layer-family')).toHaveText(['xiaoguanjiaPurple', 'darkXiaoguanjiaPurple']);
  await expect(brand.locator('.layer-chip[title$="#7568FF"]')).toHaveCount(1);
  await expect(brand.locator('.layer-chip')).toHaveCount(20);
  await expect(brand.locator('.layer-chip.is-used')).not.toHaveCount(0);

  await expect(page.locator('.workspace-content')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const theme of ['light', 'dark']) {
  test(`semantic layer resolves every token for ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto(`/#/tokens?theme=${theme}`);
    const content = page.locator('.palette-content');
    await expect(content.getByRole('heading', { name: '语义/Semantic', exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
    const source = await content.getByRole('link', { name: '查看 tokens.json' }).getAttribute('href');
    const response = await page.request.get(new URL(source!, page.url()).href);
    expect(response.ok()).toBe(true);
    const { component, ...common } = await response.json();
    const { color } = common;
    for (const group of Object.values(color)) expect(group).not.toHaveProperty('information');
    for (const role of ['brand', 'success', 'warning', 'danger']) {
      expect(color.border[role]).toMatchObject({
        subtle: { $light: `{role.${role}.200}`, $dark: `{role.${role}.800}` },
        bold: { $light: `{role.${role}.600}`, $dark: `{role.${role}.500}` },
      });
      expect(Object.keys(color.border[role])).toEqual(['subtle', 'bold']);
    }
    expect(color.border).not.toHaveProperty('selected');
    expect(color.border).not.toHaveProperty('focused');
    expect(Object.keys(color)).toEqual(['text', 'icon', 'background', 'fill', 'border']);
    expect((await content.locator('.layer-token-path').allTextContents()).sort()).toEqual(tokenPaths(common).sort());
    const views = content.getByRole('group', { name: '语义层分类' });
    await expect(views.getByRole('button', { name: /^通用 Token/ }).locator('span')).toHaveText(String(tokenPaths(common).length));
    expect(tokenPaths(component).length).toBeGreaterThan(0);
    const spacing = content.getByRole('table', { name: '间距', exact: true });
    await expect(spacing.locator('.layer-token-hex')).toHaveText(['0px', '4px', '8px', '12px', '16px', '20px', '24px', '32px', '40px', '48px', '64px', '80px']);
    const typography = content.getByRole('table', { name: '文字排版', exact: true });
    await expect(typography.locator('.layer-token-path')).toHaveText(tokenPaths(common.typography, 'typography'));
    const neutralColors = [
      ['--color-fill-neutral-subtle', '#F7F8FA', '#484849'],
      ['--color-fill-neutral', '#F2F3F5', '#5F5F60'],
      ['--color-border-subtle', '#F2F3F5', '#484849'],
      ['--color-border', '#E5E6EB', '#5F5F60'],
    ];
    for (const [variable, light, dark] of neutralColors) {
      const row = content.getByRole('row').filter({ has: page.getByRole('button', { name: variable, exact: true }) });
      await expect(row.locator('.layer-token-hex')).toHaveText(theme === 'light' ? light : dark);
    }

    // 文字分组：亮色主文字取 Arco gray-1000，暗色取 darkGray-100。
    const textTable = content.getByRole('table', { name: '文字', exact: true });
    await expect(textTable.getByRole('columnheader')).toHaveText(['Token', '描述', '颜色']);
    await expect(textTable.locator('.layer-token-path').first()).toHaveText('color.text.DEFAULT');
    await expect(textTable.getByRole('button', { name: '--color-text-brand-accessible', exact: true })).toHaveCount(0);
    await expect(textTable.getByRole('button', { name: '--color-text-brand', exact: true })).toBeVisible();
    await expect(textTable.getByRole('button', { name: '--color-text-link', exact: true })).toBeVisible();
    expect(color.text.link).toMatchObject({ $light: '{role.link.600}', $dark: '{role.link.600}' });
    expect(color.fill.success.subtle).toMatchObject({ $light: '{role.success.100}', $dark: '{role.success.900}' });
    await expect(content.getByRole('link', { name: '查看 tokens.json' })).toHaveCSS('color', theme === 'light' ? 'rgb(87, 107, 149)' : 'rgb(125, 144, 169)');
    await page.locator('html').evaluate((el) => el.style.setProperty('--color-text-link', 'rgb(1, 2, 3)'));
    await expect(content.getByRole('link', { name: '查看 tokens.json' })).toHaveCSS('color', 'rgb(1, 2, 3)');
  });
}

test('semantic layer filters by group and copies the variable name', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/tokens?theme=light');
  const filters = page.getByRole('group', { name: '按分组筛选' });
  const rows = page.locator('.layer-token');
  await expect(filters.getByRole('button').first()).toHaveText('全部');
  const total = await rows.count();
  await filters.getByRole('button', { name: /^文字\s*\d+$/ }).click();
  await expect(page.locator('.palette-section-head h2')).toHaveText(['文字']);
  expect(await rows.count()).toBeLessThan(total);

  await page.locator('.layer-token-name').first().press('Enter');
  await expect(page.locator('.layer-token').first()).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^--color-/);

  await filters.getByRole('button', { name: '全部' }).click();
  await expect(rows).toHaveCount(total);
  const sources = page.getByRole('group', { name: '语义层分类' });
  await sources.getByRole('button', { name: /^组件 Token/ }).click();
  await expect(page.getByRole('table', { name: '文字', exact: true })).toHaveCount(0);
  const href = await page.getByRole('link', { name: '查看 tokens-specialized.json' }).getAttribute('href');
  const source = await page.request.get(new URL(href!, page.url()).href);
  expect(source.ok()).toBe(true);
  const { color } = await source.json();
  expect(color).not.toHaveProperty('appAira');
  expect(color.avatar['0']).toMatchObject({ $light: '{palette.purple.200}', $dark: '{palette.darkPurple.800}' });
  expect(color.button.brand.fill).toMatchObject({ $light: '{color.fill.brand.bold}', $dark: '{color.fill.brand.bold}' });
  expect(color).not.toHaveProperty('text');
  expect(color.popoverMenu.dark.surface).toMatchObject({
    $light: '{palette.gray.1000}', $dark: '{palette.darkGray.1000}',
  });
  const commonHref = await page.getByRole('link', { name: '查看 tokens.json' }).getAttribute('href');
  const { component } = await (await page.request.get(new URL(commonHref!, page.url()).href)).json();
  const componentPaths = [...tokenPaths(color, 'color'), ...tokenPaths(component, 'component')];
  expect((await page.locator('.layer-token-path').allTextContents()).sort()).toEqual(componentPaths.sort());
  await expect(sources.getByRole('button', { name: /^组件 Token/ }).locator('span')).toHaveText(String(componentPaths.length));
  await filters.getByRole('button', { name: /^按钮/ }).click();
  await expect(page.getByRole('table', { name: '按钮', exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: '按钮尺寸与其他值' })).toBeVisible();
  await expect(page.getByRole('link', { name: '预览按钮组件' })).toHaveAttribute('href', /component=button/);
  await filters.getByRole('button', { name: /^覆盖层/ }).click();
  await expect(page.getByRole('table', { name: '覆盖层', exact: true })).toBeVisible();
  await sources.getByRole('button', { name: /^通用 Token/ }).click();
  await expect(rows).toHaveCount(total);
});

test('token navigation keeps one active item across the three layers and module colors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/#/palette?theme=light');
  const tokenNav = page.getByRole('navigation', { name: 'Design Token 分层导航' });
  await expect(tokenNav.getByRole('link')).toHaveText(['色板L1', '角色/RolesL2', '语义/SemanticL3']);
  const moduleNav = page.getByRole('navigation', { name: '模块配色' });

  for (const label of ['角色/Roles', '语义/Semantic', '模块专属色', '色板']) {
    const nav = label === '模块专属色' ? moduleNav : tokenNav;
    await nav.getByRole('link', { name: label }).click();
    await expect(page.locator('.palette-content h1')).toHaveText(label);
    await expect(page.locator('.nav-item.active')).toHaveCount(1);
  }
});
