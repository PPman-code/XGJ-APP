import { expect, test } from '@playwright/test';

test('account actions live in settings and returning to mine keeps the session', async ({ page }) => {
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '首页', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  for (const width of [360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const name = (await page.locator('.my-name').boundingBox())!;
    const school = (await page.locator('.teacher-mine-school').boundingBox())!;
    const profile = (await page.locator('.my-profile').boundingBox())!;
    expect(Math.abs(school.x - name.x)).toBeLessThan(1);
    // Inline font boxes can differ from their line box by 1–2px.
    expect(school.y).toBeGreaterThanOrEqual(name.y + name.height - 2);
    expect(school.y + school.height).toBeLessThanOrEqual(profile.y + profile.height);
    expect(school.x + school.width).toBeLessThanOrEqual(profile.x + profile.width);
  }
  // 服务与帮助组：联系客服排在帮助中心下面，图标用品牌紫（和我的工资条图标同色）。
  const serviceGroup = page.getByRole('region', { name: '服务与帮助', exact: true });
  const serviceLabels = await serviceGroup.getByRole('button').evaluateAll(buttons => buttons.map(button => button.textContent?.trim()));
  await expect(serviceLabels).toEqual(['帮助中心', '联系客服', '表扬与投诉建议', '设置']);
  const serviceIcon = serviceGroup.getByRole('button', { name: '联系客服', exact: true }).locator('svg').first();
  await expect(serviceIcon.locator('use')).toHaveAttribute('href', /#SSX-customer-service$/);
  await expect(serviceIcon).toHaveCSS('color', 'rgb(117, 104, 255)');
  await expect(page.getByRole('button', { name: '退出登录', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '解绑手机号', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '查看个人信息', exact: true })).toContainText('星禾艺术学校');
  await page.getByRole('button', { name: '设置', exact: true }).click();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeFocused();
  await expect(page.getByRole('group', { name: '通用', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '修改密码', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '工作台导航' })).toHaveCount(0);
  await page.getByRole('button', { name: '返回我的', exact: true }).click();
  await expect(page.getByRole('button', { name: '设置', exact: true })).toBeFocused();
  await page.getByRole('button', { name: '设置', exact: true }).click();
  const logout = page.getByRole('button', { name: '退出登录', exact: true });
  await logout.click();
  const logoutDialog = page.getByRole('dialog', { name: '退出登录', exact: true });
  await expect(logoutDialog.getByText('确定要退出当前账号吗？', { exact: true })).toBeVisible();
  await logoutDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(logoutDialog).toBeHidden();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
  await logout.click();
  await page.getByRole('dialog', { name: '退出登录', exact: true }).getByRole('button', { name: '退出登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '手机号登录', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '手机号登录', exact: true })).toBeVisible();
});

test('mine feedback opens a filled three-line field and limits feedback to 200 characters', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();

  const entry = page.getByRole('button', { name: '表扬与投诉建议', exact: true });
  const dialog = page.getByRole('dialog', { name: '表扬与投诉建议' });
  const field = dialog.getByRole('textbox', { name: '反馈内容' });
  await entry.click();
  await expect(dialog.getByText('0/200', { exact: true })).toBeVisible();
  await expect(field).toHaveAttribute('maxlength', '200');
  const heading = (await dialog.getByRole('heading').boundingBox())!;
  const inputBox = (await dialog.locator('.ssx-input-body').boundingBox())!;
  expect(inputBox.y - heading.y - heading.height).toBeCloseTo(16, 0);
  const fieldMetrics = await field.evaluate(el => ({
    height: el.clientHeight,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight),
  }));
  expect(fieldMetrics.height).toBeCloseTo(fieldMetrics.lineHeight * 3);
  await dialog.getByRole('button', { name: '提交' }).click();
  await expect(page.getByText('请输入反馈内容', { exact: true })).toBeVisible();
  await field.fill('好'.repeat(205));
  await expect(field).toHaveValue('好'.repeat(200));
  await expect(dialog.getByText('200/200', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '取消' }).click();
  await expect(dialog).toBeHidden();
  await expect(entry).toBeFocused();

  await entry.click();
  await expect(field).toHaveValue('');
  await field.fill('感谢老师的耐心指导。');
  await dialog.getByRole('button', { name: '提交' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('反馈已提交', { exact: true })).toBeVisible();
});

for (const version of ['v4', 'v3'] as const) {
  test(`work statistics opens from mine and returns to its entry in ${version}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=${version}`);
    await page.getByRole('button', { name: '账号登录', exact: true }).click();
    await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
    await page.getByLabel('密码', { exact: true }).fill('888888');
    await page.getByRole('button', { name: '登录', exact: true }).click();
    await page.getByRole('button', { name: version === 'v3' ? '我的与校区' : '我的', exact: true }).click();

    const entry = page.getByRole('button', { name: '工作统计', exact: true });
    await entry.click();
    await expect(page.getByRole('heading', { name: '工作统计', exact: true })).toBeFocused();
    const stats = page.getByRole('main', { name: '工作统计', exact: true });
    await expect(stats.getByText('李老师', { exact: true })).toBeVisible();
    await expect(stats.getByText('星禾艺术学校', { exact: true })).toBeVisible();
    const metrics = stats.getByRole('region', { name: '近 7 天' });
    await expect(metrics.getByRole('listitem')).toHaveText([
      /上课率\s*已上 4 节 \/ 共计 5 节\s*80%/,
      /出勤率\s*实到 38 人 \/ 应到 42 人\s*90\.48%/,
      /评价率\s*已评价 30 人 \/ 应评价 38 人\s*78\.95%/,
    ]);
    // 进度条改为右侧圆环、百分比在环心：数字用数字专用字体，% 小一号并与数字底部对齐。
    // 环色统一品牌紫，只按达成率分级：低于 60% 警示、低于 30% 危险；当前三条均 ≥ 60%，全部品牌紫。
    const rings = metrics.locator('.work-stats-ring');
    await expect(rings).toHaveCount(3);
    await expect(metrics.locator('.work-stats-track')).toHaveCount(0);
    const tones = await metrics.locator('.work-stats-metric').evaluateAll(list => list.map(el => el.getAttribute('data-tone')));
    expect(tones).toEqual(['brand', 'brand', 'brand']);
    const ringStrokes = await rings.locator('.work-stats-ring-arc').evaluateAll(list => list.map(el => getComputedStyle(el).stroke));
    expect(ringStrokes).toEqual(['rgb(117, 104, 255)', 'rgb(117, 104, 255)', 'rgb(117, 104, 255)']);
    const valueColors = await metrics.locator('.work-stats-value').evaluateAll(list => list.map(el => getComputedStyle(el).color));
    expect(valueColors).toEqual(['rgb(117, 104, 255)', 'rgb(117, 104, 255)', 'rgb(117, 104, 255)']);
    // 阈值分级的样式映射：临时挂一条警示、一条危险记录验证环色与数字色（样式读取后移除）。
    const toneColors = await page.evaluate(() => {
      const host = document.querySelector('.work-stats-metrics')!;
      const pick = (tone: string) => {
        const item = document.createElement('li');
        item.className = 'work-stats-metric';
        item.dataset.tone = tone;
        item.innerHTML = '<svg class="work-stats-ring-graphic"><circle class="work-stats-ring-arc" /></svg><strong class="work-stats-value"></strong>';
        host.appendChild(item);
        const arc = getComputedStyle(item.querySelector('.work-stats-ring-arc')!).stroke;
        const value = getComputedStyle(item.querySelector('.work-stats-value')!).color;
        item.remove();
        return [arc, value];
      };
      return { warning: pick('warning'), danger: pick('danger') };
    });
    expect(toneColors.warning).toEqual(['rgb(255, 125, 0)', 'rgb(255, 125, 0)']);
    expect(toneColors.danger).toEqual(['rgb(245, 63, 63)', 'rgb(245, 63, 63)']);
    const value = metrics.locator('.work-stats-value').first();
    await expect(value).toHaveCSS('font-family', /TCloudNumber/);
    await expect(metrics.locator('.work-stats-number').first()).toHaveCSS('font-size', '18px');
    await expect(metrics.locator('.work-stats-percent').first()).toHaveCSS('font-size', '12px');
    const ringBox = (await rings.first().boundingBox())!;
    const valueBox = (await value.boundingBox())!;
    const numberBox = (await metrics.locator('.work-stats-number').first().boundingBox())!;
    const percentBox = (await metrics.locator('.work-stats-percent').first().boundingBox())!;
    expect(Math.round(ringBox.width)).toBe(80);
    expect(Math.abs(valueBox.x + valueBox.width / 2 - (ringBox.x + ringBox.width / 2))).toBeLessThan(1.5);
    expect(valueBox.x).toBeGreaterThan(ringBox.x + 6);
    expect(valueBox.x + valueBox.width).toBeLessThan(ringBox.x + ringBox.width - 6);
    expect(Math.abs(numberBox.y + numberBox.height - (percentBox.y + percentBox.height))).toBeLessThan(2);

    // 头像姓名块与下方统计卡片叠加：卡片上沿压进头像块底部 16px，两者同宽无间隙，姓名信息不被卡片遮住。
    const personBox = (await stats.locator('.work-stats-person').boundingBox())!;
    const cardBox = (await stats.locator('.work-stats-card').boundingBox())!;
    const schoolBox = (await stats.getByText('星禾艺术学校', { exact: true }).boundingBox())!;
    expect(personBox.x).toBeCloseTo(cardBox.x, 0);
    expect(personBox.width).toBeCloseTo(cardBox.width, 0);
    expect(Math.round(personBox.y + personBox.height - cardBox.y)).toBe(16);
    expect(cardBox.y).toBeGreaterThan(schoolBox.y + schoolBox.height);
    await expect(stats.locator('.work-stats-card')).toHaveCSS('position', 'relative');

    await page.getByRole('button', { name: '返回我的', exact: true }).click();
    await expect(entry).toBeFocused();
  });
}

test('settings uses profile-style rows for password, cache, about and logout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '设置', exact: true }).click();

  const display = page.getByRole('group', { name: '显示', exact: true });
  const appearance = display.getByRole('button', { name: /^外观/ });
  const themeColor = display.getByRole('button', { name: /^主题色/ });
  const root = page.locator('html');
  await appearance.click();
  const appearanceMenu = page.getByRole('menu', { name: '外观' });
  const expectArrowAtChevron = async (menu: typeof appearanceMenu, trigger: typeof appearance) => {
    await expect.poll(async () => {
      const arrow = await menu.locator('.popover-menu-arrow').boundingBox();
      const chevron = await trigger.locator('.base-cell-arrow').boundingBox();
      return arrow && chevron ? Math.abs(arrow.x + arrow.width / 2 - chevron.x - chevron.width / 2) : Infinity;
    }).toBeLessThanOrEqual(2);
    const arrow = (await menu.locator('.popover-menu-arrow').boundingBox())!;
    const surface = menu.locator('.popover-menu-list');
    const panel = (await surface.boundingBox())!;
    const radius = await surface.evaluate(element => parseFloat(getComputedStyle(element).borderTopRightRadius));
    expect(panel.x + panel.width - (arrow.x + arrow.width)).toBeGreaterThanOrEqual(radius - 0.5);
  };
  await expectArrowAtChevron(appearanceMenu, appearance);
  await expect(appearanceMenu.getByRole('menuitemradio', { checked: true })).toHaveText('浅色');
  await appearanceMenu.getByRole('menuitemradio', { name: '深色' }).click();
  await expect(root).toHaveAttribute('data-color-mode', 'dark');
  await expect(appearance).toBeFocused();
  await appearance.click();
  await appearanceMenu.getByRole('menuitemradio', { name: '跟随系统' }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-color-mode', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-color-mode', 'dark');
  await appearance.click();
  await appearanceMenu.getByRole('menuitemradio', { name: '浅色' }).click();
  await page.setViewportSize({ width: 320, height: 700 });
  await themeColor.click();
  const colorMenu = page.getByRole('menu', { name: '主题色' });
  await expect(colorMenu.locator('.popover-menu-arrow')).toHaveCount(0);
  await expect.poll(async () => {
    const panel = (await colorMenu.boundingBox())!;
    const row = (await themeColor.boundingBox())!;
    return Math.abs(panel.y - row.y - row.height);
  }).toBeLessThanOrEqual(1);
  const colorOptions = colorMenu.getByRole('menuitemradio');
  await expect(colorOptions).toHaveText([
    '焕新紫-默认', '极致蓝', '海蔚蓝', '碧涛青', '黄昏金', '仙野绿', '新生绿',
    '品红', '活力橙', '晚秋红', '青春紫', '暗夜紫', '浪漫红', '柠檬黄',
  ]);
  await expect(colorOptions.locator('.popover-menu-swatch')).toHaveCount(14);
  const firstOption = colorOptions.first();
  const check = (await firstOption.locator('.popover-menu-check').boundingBox())!;
  const swatch = (await firstOption.locator('.popover-menu-swatch').boundingBox())!;
  expect(check.x + check.width).toBeLessThan(swatch.x);
  const defaultColor = colorOptions.getByText('焕新紫-默认', { exact: true });
  const expectDefaultColorOnOneLine = () => expect.poll(() => defaultColor.evaluate(element =>
    element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)
  )).toBe(1);
  await expectDefaultColorOnOneLine();
  // The leading check slot keeps the menu width stable across selections.
  await expect(colorMenu).toHaveClass(/popover-menu--swatch/);
  const menuWidth = (await colorMenu.boundingBox())!.width;
  await expect(defaultColor).toHaveCSS('white-space', 'nowrap');
  // 列表高 382px = 7.5 项 × 51px，第 8 项「品红」露一半，提示还能上下滚动。
  await expect.poll(async () => {
    const list = await colorMenu.locator('.popover-menu-list').boundingBox();
    const eighth = await colorOptions.nth(7).boundingBox();
    return list && eighth ? Math.round(list.y + list.height - eighth.y) : 0;
  }).toBe(25);
  const blueSwatch = colorOptions.filter({ hasText: '极致蓝' }).locator('.popover-menu-swatch');
  expect(await blueSwatch.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe('rgb(22, 93, 255)');
  await colorMenu.getByRole('menuitemradio', { name: '极致蓝' }).click();
  await expect(themeColor).toHaveText(/极致蓝/);
  await expect(root).toHaveAttribute('style', /--role-brand-500:/);
  await themeColor.click();
  await expectDefaultColorOnOneLine();
  expect((await colorMenu.boundingBox())!.width).toBeCloseTo(menuWidth, 0);
  await colorMenu.getByRole('menuitemradio', { name: '焕新紫-默认', exact: true }).click();
  await expect(root).not.toHaveAttribute('style', /--role-brand-500:/);
  await page.setViewportSize({ width: 390, height: 844 });

  const general = page.getByRole('group', { name: '通用', exact: true });
  for (const name of [/^修改密码$/, /^清除缓存/, /^关于校管家焕新版/]) {
    await expect(general.getByRole('button', { name })).toBeVisible();
  }
  const generalBox = (await general.boundingBox())!;
  expect(Math.abs(generalBox.x)).toBeLessThan(1);
  expect(Math.round(generalBox.width)).toBe(390);
  const logout = page.getByRole('button', { name: '退出登录', exact: true });
  await expect(logout).toBeVisible();
  await expect(logout.locator('.base-cell-label')).toHaveCSS('color', 'rgb(169, 174, 184)');
  await expect(logout.locator('.base-cell-label')).toHaveCSS('font-weight', '400');
  await expect(logout.locator('.base-cell-inner')).toHaveCSS('justify-content', 'center');

  // 修改密码不再是弹窗：点击后跳到独立页面，导航右侧是「保存」，表单用 Input 组件搭三行。
  const changePasswordRow = general.getByRole('button', { name: '修改密码', exact: true });
  await changePasswordRow.click();
  await expect(page.getByRole('heading', { name: '修改密码', exact: true })).toBeFocused();
  const passwordPage = page.getByRole('main', { name: '修改密码', exact: true });
  const saveButton = page.locator('.app-page-nav-actions').getByRole('button', { name: '保存', exact: true });
  await expect(saveButton).toBeVisible();
  const saveBox = (await saveButton.boundingBox())!;
  const navBox = (await page.getByRole('navigation', { name: 'App 顶部导航' }).boundingBox())!;
  expect(saveBox.x + saveBox.width).toBeGreaterThan(navBox.x + navBox.width - 24);
  expect(saveBox.y).toBeGreaterThanOrEqual(navBox.y);
  expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(navBox.y + navBox.height);
  const fields = passwordPage.locator('.change-password-fields .ssx-input');
  await expect(fields).toHaveCount(3);
  expect(await fields.evaluateAll(list => list.map(el => el.querySelector('.ssx-input-label')?.textContent))).toEqual(['原密码', '新密码', '确认新密码']);
  for (const label of ['原密码', '新密码', '确认新密码']) await expect(passwordPage.getByLabel(label, { exact: true })).toHaveAttribute('type', 'password');

  await saveButton.click();
  await expect(passwordPage.getByRole('alert')).toHaveText('请输入原密码');
  await passwordPage.getByLabel('原密码', { exact: true }).fill('111111');
  await passwordPage.getByLabel('新密码', { exact: true }).fill('123456');
  await passwordPage.getByLabel('确认新密码', { exact: true }).fill('123456');
  await saveButton.click();
  await expect(passwordPage.getByRole('alert')).toHaveText('原密码不正确');
  await passwordPage.getByLabel('原密码', { exact: true }).fill('888888');
  await passwordPage.getByLabel('确认新密码', { exact: true }).fill('1234567');
  await saveButton.click();
  await expect(passwordPage.getByRole('alert')).toHaveText('两次输入的新密码不一致');
  await passwordPage.getByLabel('确认新密码', { exact: true }).fill('123456');
  await saveButton.click();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
  await expect(page.getByText('密码已修改', { exact: true })).toBeVisible();
  // 保存成功返回设置后，焦点回到「修改密码」行；从页面左上返回同样回设置并恢复焦点。
  await expect(changePasswordRow).toBeFocused();
  await changePasswordRow.click();
  await expect(page.getByRole('heading', { name: '修改密码', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回设置', exact: true }).click();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
  await expect(changePasswordRow).toBeFocused();

  await general.getByRole('button', { name: /^清除缓存/ }).click();
  const cacheDialog = page.getByRole('dialog', { name: '清除缓存', exact: true });
  await expect(cacheDialog.getByText('当前缓存 12.6 MB，清除后不会影响账号和课表数据。', { exact: true })).toBeVisible();
  await cacheDialog.getByRole('button', { name: '清除', exact: true }).click();
  await expect(cacheDialog).toBeHidden();
  await expect(general.getByRole('button', { name: /^清除缓存/ })).toContainText('0 KB');
  await expect(page.getByText('缓存已清除', { exact: true })).toBeVisible();

  // 关于不再是弹窗：点击后跳到独立页面，品牌区（logo / 产品名 / 版本）+「服务协议 / 隐私政策」两行白卡。
  const aboutRow = general.getByRole('button', { name: /^关于校管家焕新版/ });
  await aboutRow.click();
  await expect(page.getByRole('heading', { name: '关于校管家', exact: true })).toBeFocused();
  const aboutPage = page.getByRole('main', { name: '关于校管家', exact: true });
  await expect(aboutPage.getByRole('img', { name: '校管家' })).toBeVisible();
  await expect(aboutPage.getByRole('heading', { name: '校管家焕新版', exact: true })).toBeVisible();
  await expect(aboutPage.getByText('V1.0.0', { exact: true })).toBeVisible();
  const aboutCard = aboutPage.locator('.about-links .cell-group');
  const aboutLinks = aboutCard.getByRole('button');
  await expect(aboutLinks).toHaveCount(2);
  expect(await aboutLinks.locator('.base-cell-label').allTextContents()).toEqual(['服务协议', '隐私政策']);
  // 白卡左右各 12px；两行复用规范 Cell 行：行高 56、左右内边距 16、箭头用规范色。
  // 页面从右侧滑入，等动画到位后再量卡片位置。
  await expect.poll(async () => Math.round((await aboutCard.boundingBox())!.x)).toBe(12);
  const aboutCardBox = (await aboutCard.boundingBox())!;
  expect(Math.round(aboutCardBox.width)).toBe(366);
  await expect(aboutLinks.nth(0).locator('.base-cell-inner')).toHaveCSS('min-height', '56px');
  expect(Math.round((await aboutLinks.nth(0).boundingBox())!.height)).toBe(56);
  // 协议正文页未接入：点任一行给未接入提示。
  await aboutLinks.nth(0).click();
  await expect(page.getByText('功能暂未接入', { exact: true })).toBeVisible();
  // 从关于页返回设置后，焦点回到「关于校管家焕新版」行。
  await page.getByRole('button', { name: '返回设置', exact: true }).click();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
  await expect(aboutRow).toBeFocused();

  await logout.click();
  const logoutDialog = page.getByRole('dialog', { name: '退出登录', exact: true });
  await expect(logoutDialog.getByText('确定要退出当前账号吗？', { exact: true })).toBeVisible();
  await logoutDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(logoutDialog).toBeHidden();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
});

for (const version of ['v4', 'v3'] as const) {
  test(`recruitment QR opens separately from the profile and restores focus in ${version}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=${version}`);
    await page.getByRole('button', { name: '账号登录', exact: true }).click();
    await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
    await page.getByLabel('密码', { exact: true }).fill('888888');
    await page.getByRole('button', { name: '登录', exact: true }).click();
    await page.getByRole('button', { name: version === 'v3' ? '我的与校区' : '我的', exact: true }).click();
    const entry = page.getByRole('button', { name: '我的招生码', exact: true });
    const profileArrow = page.getByRole('button', { name: '查看个人信息', exact: true }).locator(':scope > svg');
    await expect(entry).toBeVisible();
    const [entryBox, arrowBox] = await Promise.all([entry.boundingBox(), profileArrow.boundingBox()]);
    expect(entryBox!.x + entryBox!.width).toBeLessThanOrEqual(arrowBox!.x);
    await entry.click();
    const qrPage = page.getByRole('main', { name: '我的招生码', exact: true });
    await expect(qrPage.locator('.recruitment-qr-name')).toHaveText('李老师');
    await expect(qrPage.locator('.recruitment-qr-school')).toHaveText('星禾艺术学校');
    await expect(qrPage.getByRole('img', { name: '我的招生码' })).toHaveAttribute('src', /^data:image\/png/);
    await expect(qrPage.getByText('扫码填写学员信息', { exact: true })).toBeVisible();
    // 保存 / 分享两个操作在白卡内部；提示在卡片下方，用 3 号文字色。
    const cardActions = qrPage.locator('.recruitment-qr-card .recruitment-qr-actions');
    await expect(cardActions.getByRole('button', { name: '保存招生码', exact: true })).toBeVisible();
    await expect(cardActions.getByRole('button', { name: '分享给家长', exact: true })).toBeVisible();
    // 操作栏仿对话框底部按钮：通栏两等分、高 56、上分割线、中间 20px 短竖线、链接色、无圆角。
    await expect(cardActions).toHaveCSS('border-top-width', '1px');
    const saveButton = cardActions.getByRole('button', { name: '保存招生码', exact: true });
    const shareButton = cardActions.getByRole('button', { name: '分享给家长', exact: true });
    await expect(saveButton).toHaveCSS('color', 'rgb(87, 107, 149)');
    await expect(saveButton).toHaveCSS('border-radius', '0px');
    await expect(saveButton).toHaveCSS('min-height', '56px');
    await expect(shareButton).toHaveCSS('min-height', '56px');
    // 短竖线是分享按钮 ::before：1px 宽、20px 高、垂直居中，不再用通高 border-left。
    await expect(shareButton).toHaveCSS('border-left-width', '0px');
    const divider = await shareButton.evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return { width: style.width, height: style.height, top: style.top };
    });
    expect(divider).toEqual({ width: '1px', height: '20px', top: '28px' });
    const [cardBox, actionsBox, saveBox, shareBox] = await Promise.all([
      qrPage.locator('.recruitment-qr-card').boundingBox(), cardActions.boundingBox(),
      cardActions.getByRole('button', { name: '保存招生码', exact: true }).boundingBox(),
      cardActions.getByRole('button', { name: '分享给家长', exact: true }).boundingBox(),
    ]);
    expect(Math.abs(actionsBox!.x - cardBox!.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(actionsBox!.width - cardBox!.width)).toBeLessThanOrEqual(0.5);
    // 两等分允许 1px 内的取整误差。
    expect(Math.abs(saveBox!.width - shareBox!.width)).toBeLessThanOrEqual(1.5);
    expect(Math.round(saveBox!.height)).toBe(56);
    // 「扫码填写学员信息」紧贴二维码（与图片框无额外间距，码图自身只有 1 模块白边），与底部操作栏拉开 20px。
    const [qrBox, captionBox] = await Promise.all([
      qrPage.getByRole('img', { name: '我的招生码' }).boundingBox(), qrPage.locator('.recruitment-qr-caption').boundingBox(),
    ]);
    expect(Math.round(captionBox!.y - (qrBox!.y + qrBox!.height))).toBe(0);
    expect(Math.round(actionsBox!.y - (captionBox!.y + captionBox!.height))).toBe(20);
    await expect(qrPage.locator('.recruitment-qr-tip')).toHaveCSS('color', 'rgb(134, 144, 156)');
    // 提示图标与首行文字垂直居中：14px 图标在 22px 行高里上边距 4px。
    const tipIcon = qrPage.locator('.recruitment-qr-tip-icon');
    await expect(tipIcon).toHaveCSS('margin-top', '4px');
    const [tipBox, iconBox] = await Promise.all([qrPage.locator('.recruitment-qr-tip').boundingBox(), tipIcon.boundingBox()]);
    expect(Math.abs((iconBox!.y + iconBox!.height / 2) - (tipBox!.y + 11))).toBeLessThanOrEqual(0.5);
    await qrPage.getByRole('button', { name: '保存招生码', exact: true }).click();
    await expect(page.getByText('招生码已保存', { exact: true })).toBeVisible();
    // 分享给家长后续接原生分享，当前按未接入提示。
    await cardActions.getByRole('button', { name: '分享给家长', exact: true }).click();
    await expect(page.getByText('功能暂未接入', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '返回我的', exact: true }).click();
    await expect(entry).toBeFocused();
    await page.getByRole('button', { name: '查看个人信息', exact: true }).click();
    await expect(page.getByRole('main', { name: '个人资料', exact: true })).toBeVisible();
  });
}
