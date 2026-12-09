import { test, expect } from '@playwright/test';

test('avatar preview uses stable palette slots and falls back when a photo fails', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ['light', 'dark']) {
    await page.goto(`/#/mobile?component=avatar&theme=${theme}`);
    const palette = page.getByRole('group', { name: '无照片' });
    const slots = palette.locator('[data-avatar-color]');
    await expect(slots).toHaveCount(8);
    expect(await slots.evaluateAll(items => items.map(item => item.getAttribute('data-avatar-color')))).toEqual(['0', '1', '2', '3', '4', '5', '6', '7']);
    await expect(slots.first()).toHaveCSS('background-color', theme === 'light' ? 'rgb(221, 190, 246)' : 'rgb(62, 19, 143)');
    const photo = page.getByRole('group', { name: '有照片' }).locator('img');
    await expect.poll(() => photo.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.route('**/avatar-01.png', route => route.abort());
  await page.reload();
  await expect(page.getByRole('group', { name: '有照片' }).locator('[data-avatar-color]')).toHaveText('陈');
});

for (const theme of ['light', 'dark']) {
  test(`mobile buttons use theme blue in ${theme}`, async ({ page }) => {
    await page.goto(`/#/mobile?component=button&theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
    await expect(page.getByRole('button', { name: '主要操作', exact: true })).toHaveCSS('background-color', theme === 'light' ? 'rgb(117, 104, 255)' : 'rgb(150, 137, 255)');
  });

  test(`status text meets contrast in ${theme}`, async ({ page }) => {
    await page.goto(`/#/mobile?component=tag&theme=${theme}`);
    const ratios = await page.locator('.state-pill').evaluateAll((elements) => {
      function luminance(value: string) {
        const channels = value.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      }
      return elements.map((element) => {
        const style = getComputedStyle(element);
        const [low, high] = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => a - b);
        return { name: element.textContent, ratio: (high + 0.05) / (low + 0.05) };
      });
    });
    expect(ratios.length).toBe(3);
    for (const result of ratios) expect(result.ratio, result.name ?? '').toBeGreaterThanOrEqual(4.5);
  });
}

test('component browser groups by category and navigates to a single component', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/#/?theme=light');
  await expect(page.getByRole('complementary', { name: '组件分类' })).toHaveCSS('height', '996px');
  await expect(page.locator('.component-browser-category')).toHaveText(['基础', '导航', '输入', '数据展示', '反馈']);
  await expect(page.locator('.component-browser-item.is-pending')).not.toHaveCount(0);
  await page.locator('.component-browser-item', { hasText: 'Tag 标签' }).click();
  await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Tag 标签', exact: true })).toBeVisible();
  await expect(page.locator('.component-browser-item.active')).toContainText('Tag 标签');

  const business = page.getByRole('navigation', { name: '组件与规范导航' }).getByRole('link', { name: '业务组件', exact: true });
  await business.click();
  await expect(business).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('complementary', { name: '组件分类' })).toHaveCount(0);
  const preview = page.frameLocator('iframe');
  const rows = preview.getByRole('group', { name: '业务选择' });
  await expect(rows.getByRole('button')).toHaveCount(3);
  const campus = rows.getByRole('button', { name: /选择校区/ });
  await campus.click();
  const campusSheet = preview.getByRole('dialog', { name: '选择校区', exact: true });
  await expect(campusSheet).toBeVisible();
  const campusName = '城南校区';
  await campusSheet.getByText(campusName, { exact: true }).click();
  await expect(campusSheet).toHaveCount(0);
  await expect(campus).toContainText(campusName);
  await rows.getByRole('button', { name: /选择学员/ }).first().click();
  await expect(preview.getByRole('main', { name: '选择学员', exact: true })).toBeVisible();
  await preview.getByRole('button', { name: '返回', exact: true }).click();
  await rows.getByRole('button', { name: /选择学员（多选）/ }).click();
  await expect(preview.getByRole('button', { name: '确定', exact: true })).toBeVisible();
  await preview.getByRole('button', { name: /已选 2 人/ }).click();
  const selectedDialog = preview.getByRole('dialog', { name: '已选学员（2 人）', exact: true });
  await expect(selectedDialog).toBeVisible();
  await selectedDialog.getByRole('button', { name: '移除 陈小宇', exact: true }).click();
  await expect(preview.getByRole('dialog', { name: '已选学员（1 人）', exact: true })).toBeVisible();
  await preview.getByRole('dialog', { name: '已选学员（1 人）', exact: true }).getByRole('button', { name: '关闭弹层', exact: true }).click();
  await preview.getByRole('button', { name: '取消', exact: true }).click();
  await expect(campus).toContainText(campusName);
});

test('desktop workspace synchronizes iframe width, brand and color mode', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '移动端设计工作区' })).toHaveCount(0);
  const toolbar = page.locator('.preview-toolbar');
  await expect(toolbar).toHaveCSS('height', '56px');
  const columns = page.locator('.workspace-columns');
  await expect.poll(() => columns.evaluate(el => el.clientWidth)).toBeGreaterThan(1400);
  await expect(page.getByRole('complementary', { name: '组件分类' })).toHaveCSS('width', '208px');
  await expect(page.locator('.device-scroll')).toHaveCSS('overflow-y', 'visible');
  await expect.poll(() => toolbar.evaluate(el => el.getBoundingClientRect().top)).toBe(0);
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.evaluate(() => window.scrollTo(0, 150));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect.poll(() => toolbar.evaluate(el => el.getBoundingClientRect().top)).toBe(0);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const frame = page.locator('iframe[title="移动端组件预览"]');
  await expect(page.getByRole('region', { name: '页面预览' })).toHaveCSS('border-top-width', '0px');
  const preview = page.frameLocator('iframe');
  const brand = page.getByRole('combobox', { name: '主色预览' });
  const darkMode = page.getByRole('switch', { name: '深色预览' });
  await page.getByRole('button', { name: '430', exact: true }).click();
  await expect(frame).toHaveCSS('width', '430px');
  const screen = page.locator('.device-frame--phone .device-screen');
  await expect(screen).toHaveCSS('border-radius', '46px');
  await expect(frame).toHaveCSS('mask-image', /rx%3D%2246%22/);
  await expect(brand).toHaveValue('xiaoguanjiaPurple');
  await brand.selectOption('purple');
  await expect(preview.getByRole('button', { name: '主要操作', exact: true })).toHaveCSS('background-color', 'rgb(114, 46, 209)');
  await expect(page.getByRole('link', { name: '独立打开' })).toHaveAttribute('href', /brand=purple/);
  await darkMode.click();
  await expect(darkMode).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(preview.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(preview.getByRole('button', { name: '主要操作', exact: true })).toHaveCSS('background-color', 'rgb(142, 81, 218)');
  await page.screenshot({ path: 'test-results/workspace-dark.png', fullPage: true });
  await page.getByRole('link', { name: '角色/Roles L2' }).click();
  await expect(page.locator('[data-role="brand"] .layer-family')).toHaveText(['purple', 'darkPurple']);
  await page.getByRole('link', { name: '组件预览 01' }).click();
  await expect(brand).toHaveValue('purple');
  await darkMode.click();
  await expect(preview.locator('html')).toHaveAttribute('data-color-mode', 'light');
  await brand.selectOption('arcoblue');
  await expect(preview.getByRole('button', { name: '主要操作', exact: true })).toHaveCSS('background-color', 'rgb(22, 93, 255)');
  await brand.selectOption('xiaoguanjiaPurple');
  await expect(preview.getByRole('button', { name: '主要操作', exact: true })).toHaveCSS('background-color', 'rgb(117, 104, 255)');
  await page.screenshot({ path: 'test-results/workspace-light.png', fullPage: true });
});

test('preview return link navigates top level without nesting the workspace', async ({ page }) => {
  await page.goto('/');
  await page.frameLocator('iframe').getByRole('link', { name: '返回工作区' }).click();
  await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Button 按钮', exact: true })).toBeVisible();
  await expect(page.frameLocator('iframe').locator('iframe')).toHaveCount(0);
});

test('mobile selector cancels drafts, commits selection and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/mobile?component=input');
  const trigger = page.getByRole('button', { name: /选择示例.*默认/ });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('radio', { name: '宽松', exact: true }).check();
  await page.getByRole('button', { name: '关闭弹层' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(page.getByRole('radio', { name: '默认', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: '宽松', exact: true }).check();
  await page.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByRole('button', { name: /选择示例.*宽松/ })).toBeVisible();
  await page.getByRole('button', { name: /选择示例.*宽松/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  const toggle = page.getByRole('switch', { name: '接收提醒' });
  await toggle.click();
  await expect(toggle).not.toBeChecked();
});

for (const width of [360, 375, 390, 430]) {
  test(`mobile layout fits ${width}px and handles long input`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/#/mobile?component=input');
    await page.getByLabel('名称').fill('这是用于检查长文本的移动端组件预览 ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('heading', { name: 'Input 输入框', exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/mobile-${width}.png`, fullPage: true });
  });
}

test('handoff direct URL survives reload; unknown routes offer recovery', async ({ page }) => {
  await page.goto('/#/handoff');
  await page.reload();
  await expect(page.getByRole('heading', { name: '设计规范与交付' })).toBeVisible();
  await expect(page.getByText('--color-background-page', { exact: true }).first()).toBeVisible();
  await page.goto('/#/missing');
  await expect(page.getByRole('link', { name: '返回工作区' })).toBeVisible();
});

test('token layer switches within the workspace shell and preserves preview settings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/#/?theme=dark');
  await page.getByRole('button', { name: '430', exact: true }).click();
  const nav = page.getByRole('navigation', { name: '组件与规范导航' });
  const tokenNav = page.getByRole('navigation', { name: 'Design Token 分层导航' });
  await tokenNav.getByRole('link', { name: /色板/ }).click();
  await expect(tokenNav).toBeVisible();
  await expect(tokenNav.getByRole('link', { name: /色板/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: '页面预览' })).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await nav.getByRole('link', { name: /组件预览/ }).click();
  await expect(page.getByRole('region', { name: '页面预览' })).toBeVisible();
  await expect(page.getByRole('button', { name: '430', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.device-shell')).toBeVisible();
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-color-mode', 'dark');
});

test('phone access distinguishes local addresses and produces a QR code', async ({ page }) => {
  await page.route('**/__preview-addresses', (route) => route.fulfill({
    contentType: 'application/json', body: JSON.stringify({ urls: ['http://192.168.1.8:5178/'] }),
  }));
  await page.goto('/');
  await page.getByRole('button', { name: '手机预览', exact: true }).click();
  await expect(page.getByRole('img', { name: '手机预览二维码' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'http://192.168.1.8:5178/#/mobile' })).toBeVisible();
  await expect(page.getByText('手机和电脑需连接同一 Wi-Fi')).toBeVisible();
});

test('unavailable LAN address explains how to proceed without localhost QR', async ({ page }) => {
  await page.route('**/__preview-addresses', (route) => route.fulfill({
    contentType: 'application/json', body: '{"urls":[]}',
  }));
  await page.goto('/');
  await page.getByRole('button', { name: '手机预览', exact: true }).click();
  await expect(page.getByText(/未检测到局域网地址/)).toBeVisible();
  await expect(page.getByRole('img', { name: '手机预览二维码' })).toHaveCount(0);
});

test('sidebar exposes the teacher App project and the palette while hiding samples and handoff', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1051 });
  await page.goto('/#/?theme=light');
  const nav = page.getByRole('navigation', { name: '工作区导航' });
  await expect(nav.getByRole('link')).toHaveCount(1);
  await expect(nav.getByRole('link', { name: '教师端-app', exact: true })).toBeVisible();
  const componentNav = page.getByRole('navigation', { name: '组件与规范导航' });
  await expect(componentNav.getByRole('link')).toHaveCount(1);
  await expect(componentNav.getByRole('link', { name: '交互示例', exact: true })).toHaveCount(0);
  await expect(componentNav.getByRole('link', { name: '设计规范与交付', exact: true })).toHaveCount(0);
  const tokenNav = page.getByRole('navigation', { name: 'Design Token 分层导航' });
  await expect(tokenNav.getByRole('link')).toHaveCount(3);
  await expect(page.getByRole('navigation', { name: '模块配色' }).getByRole('link', { name: '模块专属色' })).toBeVisible();
  await expect(tokenNav.getByRole('link', { name: /色板/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '业务页面' })).toHaveCount(0);
  await expect(page.locator('.pages-label')).toHaveCount(0);
  const project = nav.getByRole('link', { name: '教师端-app', exact: true });
  await project.click();
  await expect(project).toHaveAttribute('aria-current', 'page');
  await expect(page.frameLocator('iframe').getByRole('button', { name: '账号登录', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/workspace-project-tab.png' });
});
