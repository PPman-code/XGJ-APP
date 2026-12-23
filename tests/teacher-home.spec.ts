import { expect, test } from '@playwright/test';

test('v2 home navigation turns solid after scrolling and restores its transparent top state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v2');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const school = page.getByRole('button', { name: '当前校区：星禾艺术学校', exact: true });
  const notification = page.getByRole('button', { name: '通知', exact: true });
  const top = page.locator('.app-page-top');
  await expect(school).toBeVisible();
  await expect(top).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(school).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.4)');
  await expect(page.getByRole('button', { name: '通知', exact: true })).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.4)');
  const scroll = page.locator('main.product-scroll');
  await scroll.evaluate(el => { el.scrollTop = 400; });
  await expect(top).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.94)');
  await expect(school).toBeVisible();
  await expect(school).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(notification).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await notification.hover();
  await page.mouse.down();
  await expect(notification).toHaveCSS('border-radius', '999px');
  await expect(notification).toHaveCSS('box-shadow', /rgba\(0, 0, 0, 0\.04\).*inset/);
  const pressedOverlay = await notification.evaluate(el => getComputedStyle(el).boxShadow);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await scroll.evaluate(el => { el.scrollTop = 0; });
  await expect(top).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(school).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.4)');
  await page.getByRole('tab', { name: /待审批/ }).click();
  await page.getByRole('button', { name: '去审批', exact: true }).click();
  const search = page.getByRole('button', { name: '搜索审批', exact: true });
  await search.hover();
  await page.mouse.down();
  await expect(search).toHaveCSS('border-radius', '999px');
  await expect(search).toHaveCSS('box-shadow', pressedOverlay);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await search.click();
  const approvalSearch = page.getByRole('dialog', { name: '搜索审批', exact: true });
  await expect(approvalSearch.getByRole('textbox')).toBeFocused();
  await approvalSearch.getByRole('textbox').fill('请假');
  await expect(approvalSearch.getByText('暂无可搜索的审批记录')).toBeVisible();
  await approvalSearch.getByRole('button', { name: '取消', exact: true }).click();
  await expect(search).toBeFocused();
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await expect(page.getByRole('button', { name: '设置', exact: true })).toBeVisible();
});

test('v2 today courses keep the four design states regardless of the device time', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-24T06:00:00+08:00'));
  await page.goto('/#/pages/teacher-app/v1?theme=light&workbenchVersion=v2');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const courses = page.getByRole('tabpanel', { name: /今日课程/ });
  await expect(courses.getByRole('button', { name: '课程 4，已点名 2，待点名 2', exact: true })).toBeVisible();
  await expect(courses.locator('.workbench-course-time strong')).toHaveText(['08:30–09:20', '09:40–10:30', '10:45–11:40', '13:00–14:00']);
  // 今日课程的状态标签和课表（点名课表）同一套说法：已点名 → 已上课（中性灰底），其余（未点名 / 超时未点名）→ 未上课（品牌色）。
  const workbenchTags = courses.locator('.workbench-course-title-row > .workbench-status-tag');
  await expect(workbenchTags).toHaveText(['已上课', '未上课', '已上课', '未上课']);
  await expect(workbenchTags.first()).toHaveAttribute('data-tone', 'neutral');
  await expect(workbenchTags.nth(1)).toHaveAttribute('data-tone', 'brand');
  await expect(workbenchTags.nth(3)).toHaveAttribute('data-tone', 'brand');
  await expect(courses.locator('.workbench-course-detail .workbench-attendance-count')).toHaveText(['出勤：6/6', '出勤：0/40', '出勤：5/8', '出勤：0/9']);
  const workbenchRollCallButtons = courses.getByRole('button', { name: '点名', exact: true });
  const workbenchEditButtons = courses.getByRole('button', { name: '修改点名', exact: true });
  await expect(workbenchRollCallButtons).toHaveCount(2);
  await expect(workbenchEditButtons).toHaveCount(0);
  await expect(courses.locator('.workbench-course-detail-arrow')).toHaveCount(2);
  await expect(workbenchRollCallButtons.first()).toHaveClass(/button--primary/);
  await expect(workbenchRollCallButtons.first()).toHaveCSS('background-color', 'rgb(117, 104, 255)');
  const workbenchActionSizes = await courses.locator('.workbench-course-action').evaluateAll(els => els.map(el => {
    const rect = el.getBoundingClientRect();
    return `${Math.round(rect.width)}x${Math.round(rect.height)}`;
  }));
  expect(new Set(workbenchActionSizes)).toEqual(new Set(['72x30']));
  await expect(courses.locator('.workbench-course-action')).toHaveText(['点名', '点名']);
  const before = (await courses.textContent())!;
  await page.clock.setFixedTime(new Date('2026-11-24T21:00:00+08:00'));
  await page.reload();
  await expect(courses).toHaveText(before);
  await expect(page.getByRole('tab', { name: '今日课程 (4)' })).toBeVisible();
});

test('floating app navigation preserves safe area and switches pages without covering the final course', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const nav = page.getByRole('navigation', { name: '工作台导航', exact: true });
  const appHeader = page.locator('.app-page-top');
  const homeContent = page.locator('.teacher-workbench--v4');
  await expect(appHeader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect.poll(() => homeContent.evaluate(element => getComputedStyle(element, '::before').backgroundImage)).toMatch(/radial-gradient/);
  await expect.poll(() => page.locator('.app-page').evaluate(element => {
    const scroll = element.querySelector('.product-scroll')!;
    return scroll.getBoundingClientRect().top - element.getBoundingClientRect().top;
  })).toBe(0);
  for (const width of [360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const bounds = (await nav.boundingBox())!;
    expect(bounds.width).toBeCloseTo(258, 0);
    expect(bounds.height).toBe(56);
    const indicator = (await page.locator('.app-home-indicator').boundingBox())!;
    expect(bounds.y + bounds.height).toBeCloseTo(indicator.y, 0);
    const scrollDistance = await page.locator('main.product-scroll').evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    expect(scrollDistance).toBeGreaterThan(0);
    await expect(appHeader).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.94)');
    await expect(appHeader).toHaveCSS('backdrop-filter', 'blur(16px) saturate(1.4)');
    const scrolledTop = (await homeContent.boundingBox())!.y;
    const lastCourse = (await page.locator('.workbench-course').last().boundingBox())!;
    expect(lastCourse.y + lastCourse.height).toBeLessThanOrEqual(bounds.y);
    await page.locator('main.product-scroll').evaluate(el => { el.scrollTop = 0; });
    expect((await homeContent.boundingBox())!.y - scrolledTop).toBeCloseTo(scrollDistance, 0);
  }
  await expect(appHeader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await nav.getByRole('button', { name: '我的', exact: true }).click();
  const selectedTab = nav.getByRole('button', { name: '我的', exact: true });
  await expect(selectedTab).toHaveAttribute('aria-current', 'page');
  await expect(selectedTab.getByText('我的', { exact: true })).toHaveCSS('color', 'rgb(117, 104, 255)');
  await expect(selectedTab.locator('.workbench-nav-marker svg')).toHaveCSS('color', 'rgb(117, 104, 255)');
  const aira = page.getByRole('button', { name: 'AIRA', exact: true });
  await aira.click();
  const chat = page.getByRole('dialog', { name: 'AIRA', exact: true });
  await expect(chat).toBeVisible();
  const compactHeight = (await chat.boundingBox())!.height;
  const expand = chat.getByRole('button', { name: '展开对话' });
  const input = chat.getByRole('textbox', { name: '消息' });
  await expand.click();
  expect((await chat.boundingBox())!.height).toBeGreaterThan(compactHeight);
  const fullNav = chat.getByRole('navigation', { name: 'AIRA 顶部导航' });
  const sidebarButton = fullNav.getByRole('button', { name: '打开侧边栏', exact: true });
  const closeChat = fullNav.getByRole('button', { name: '关闭对话', exact: true });
  await expect(closeChat.locator('svg use')).toHaveAttribute('href', /#SSX-close$/);
  await expect(sidebarButton).toBeFocused();
  await expect(fullNav.getByRole('img', { name: 'AIRA', exact: true })).toBeVisible();
  await expect(chat).toHaveCSS('border-top-left-radius', '0px');
  await expect.poll(async () => (await chat.boundingBox())!.y).toBeCloseTo(0, 0);
  await input.fill('全屏中的草稿');
  // 全屏左侧是侧栏入口：打开后可见侧栏（右上角搜索、底部新对话行 + 右侧头像、置顶和聊天分类模拟数据），关闭回到顶栏按钮。
  await sidebarButton.click();
  const sidebar = page.getByRole('dialog', { name: 'AIRA 侧边栏', exact: true });
  await expect(sidebar).toBeVisible();
  await sidebar.evaluate(async drawer => {
    await Promise.allSettled(drawer.getAnimations().map(animation => animation.finished));
  });
  // 侧栏顶满整屏：顶部盖住状态栏（整屏宽度重画状态栏），内容让开底部 home 指示条。
  const sidebarBox = (await sidebar.boundingBox())!;
  expect(sidebarBox.y).toBe(0);
  expect(sidebarBox.height).toBeCloseTo(844, 0);
  await expect(page.locator('.aira-sidebar-status .ios-status-bar-time')).toHaveText('9:41');
  // 布局：搜索靠侧栏右边，新对话固定在底部，头像在新对话右边。
  const brandBox = (await sidebar.getByRole('img', { name: 'AIRA', exact: true }).boundingBox())!;
  const searchBox = (await sidebar.getByRole('button', { name: '搜索对话', exact: true }).boundingBox())!;
  const newChatBox = (await sidebar.getByRole('button', { name: '新对话', exact: true }).boundingBox())!;
  const avatarBox = (await sidebar.locator('.aira-sidebar-avatar-wrap').boundingBox())!;
  expect(searchBox.x).toBeGreaterThanOrEqual(brandBox.x + brandBox.width);
  expect(sidebarBox.x + sidebarBox.width - searchBox.x - searchBox.width).toBeLessThan(24);
  expect(sidebarBox.height - newChatBox.y - newChatBox.height).toBeLessThan(64);
  expect(avatarBox.y + avatarBox.height / 2).toBeCloseTo(newChatBox.y + newChatBox.height / 2, 0);
  expect(avatarBox.x).toBeGreaterThanOrEqual(newChatBox.x + newChatBox.width);
  expect(avatarBox.x + avatarBox.width).toBeLessThanOrEqual(sidebarBox.x + sidebarBox.width);
  await expect(sidebar.locator('.aira-sidebar-avatar-wrap')).toHaveAttribute('aria-label', /李老师/);
  await expect(sidebar.getByRole('button', { name: '关闭侧边栏', exact: true })).toHaveCount(0);
  const history = sidebar.getByRole('navigation', { name: '历史对话', exact: true });
  const pinnedGroup = history.getByRole('region', { name: '置顶', exact: true });
  await expect(pinnedGroup.getByRole('heading', { name: '置顶', exact: true })).toBeVisible();
  await expect(pinnedGroup.locator('.aira-sidebar-chat')).toHaveCount(2);
  await expect(pinnedGroup).toContainText('统计本周还没点名的课程');
  const todayGroup = history.getByRole('region', { name: '聊天', exact: true }).locator('.aira-sidebar-folder-chats').first();
  await expect(todayGroup).toContainText('帮我看看明天的课表');
  // 置顶条目使用 16px 正文。
  const firstChat = pinnedGroup.locator('.aira-sidebar-chat').first();
  await expect(firstChat).toHaveCSS('font-size', '16px');
  await expect(firstChat.locator('svg')).toHaveCount(0);
  // 默认只展示 6 条，下面「查看全部...」同字号、占位文字色；点开后展示全部 9 条、按钮收起。
  await expect(sidebar.locator('.aira-sidebar-chat')).toHaveCount(6);
  const showAll = history.getByRole('button', { name: '查看全部...', exact: true });
  await expect(showAll).toBeVisible();
  await expect(showAll).toHaveCSS('font-size', '16px');
  await expect(showAll).toHaveCSS('line-height', '24px');
  const placeholderColor = await page.locator('.aira-sidebar-more').evaluate(el => {
    // 取占位文字色 token 的解析值（--color-text-placeholder）
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-text-placeholder)';
    el.parentElement!.appendChild(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  await expect(showAll).toHaveCSS('color', placeholderColor);
  const moreBox = (await showAll.boundingBox())!;
  const lastVisibleBox = (await sidebar.locator('.aira-sidebar-chat').last().boundingBox())!;
  expect(moreBox.y).toBeGreaterThanOrEqual(lastVisibleBox.y + lastVisibleBox.height);
  await showAll.click();
  await expect(sidebar.locator('.aira-sidebar-chat')).toHaveCount(9);
  await expect(sidebar.getByRole('button', { name: '查看全部...', exact: true })).toHaveCount(0);
  // 置顶分组排在聊天分类上面。
  const pinnedBox = (await pinnedGroup.boundingBox())!;
  const todayBox = (await todayGroup.boundingBox())!;
  expect(pinnedBox.y + pinnedBox.height).toBeLessThanOrEqual(todayBox.y + 1);
  const historyBox = (await history.boundingBox())!;
  expect(historyBox.y + historyBox.height).toBeLessThanOrEqual(844 - 34);
  await page.keyboard.press('Escape');
  await expect(sidebar).toBeHidden();
  await expect(sidebarButton).toBeFocused();
  await closeChat.click();
  await expect(chat).toBeHidden();
  await expect(nav.getByRole('button', { name: '我的', exact: true })).toHaveAttribute('aria-current', 'page');
  await aira.click();
  await expect(input).toHaveValue('全屏中的草稿');
  await input.fill('');
  const suggestions = chat.getByRole('region', { name: 'Hi, 我是 AIRA' });
  await expect(suggestions.getByText('你的智校教学与教务 AI 伙伴')).toBeVisible();
  await expect(suggestions.locator('.v3-aira-hero-card')).toHaveCSS('backdrop-filter', 'blur(8px)');
  await expect(suggestions.locator('.aira-recommendation')).toHaveCount(4);
  await expect(suggestions.getByRole('button', { name: /今日经营.*查看招生与实收情况/ })).toBeVisible();
  const refreshPrompts = suggestions.getByRole('button', { name: '换一批', exact: true });
  await expect(refreshPrompts.locator('svg use')).toHaveAttribute('href', /#SSX-refresh$/);
  await expect(chat.getByRole('button', { name: /今日经营.*查看招生与实收情况/ })).toBeVisible();
  const send = chat.getByRole('button', { name: '发送', exact: true });
  await expect(send).toBeDisabled();
  await expect(chat.getByRole('button', { name: '添加附件' })).toBeVisible();
  await input.fill('  ');
  await expect(send).toBeDisabled();
  await input.fill('明天有哪些待办？');
  await expect(send).toBeEnabled();
  await expect(send.locator('svg')).toHaveCSS('width', '16px');
  const composer = chat.locator('.aira-chat-composer');
  expect(await composer.evaluate(el => getComputedStyle(el).boxShadow)).not.toContain('inset');
  await expect(composer).toHaveCSS('backdrop-filter', 'blur(12px)');
  const scrollport = chat.locator('.sheet-content');
  const footer = chat.locator('.sheet-footer');
  const scrollBounds = (await scrollport.boundingBox())!;
  const footerBounds = (await footer.boundingBox())!;
  expect(scrollBounds.y + scrollBounds.height).toBeCloseTo(footerBounds.y + footerBounds.height, 0);
  expect((await composer.boundingBox())!.y).toBeCloseTo(footerBounds.y, 0);
  await expect(composer).toHaveCSS('border-top-left-radius', '26px');
  await expect(chat).toHaveCSS('background-color', 'rgb(238, 242, 251)');
  const singleLineComposerHeight = (await composer.boundingBox())!.height;
  await input.press('End');
  await input.press('Enter');
  await expect(input).toHaveValue('明天有哪些待办？\n');
  await expect.poll(async () => (await composer.boundingBox())!.height).toBeGreaterThan(singleLineComposerHeight);
  await expect.poll(async () => {
    const padding = await scrollport.evaluate(el => Number.parseFloat(getComputedStyle(el).paddingBottom));
    return padding - (await footer.boundingBox())!.height;
  }).toBe(16);
  await input.fill('今天有哪些事情需要处理？'.repeat(35));
  await expect.poll(async () => (await composer.boundingBox())!.height).toBeGreaterThan(singleLineComposerHeight);
  expect(await input.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  const keyboardInset = await page.addStyleTag({
    content: '.sheet-viewport:has(.aira-chat) { --drawer-keyboard-inset: 300px !important; }',
  });
  await expect(footer).toHaveCSS('background-color', 'rgb(238, 242, 251)');
  expect(await footer.evaluate(el => getComputedStyle(el, '::before').height)).toBe('16px');
  expect(await chat.evaluate(el => {
    const extension = getComputedStyle(el, '::after');
    return { height: extension.height, background: extension.backgroundColor };
  })).toEqual({ height: '300px', background: 'rgb(238, 242, 251)' });
  expect((await chat.boundingBox())!.y + (await chat.boundingBox())!.height).toBeCloseTo(844 - 300, 0);
  await keyboardInset.evaluate(el => el.parentNode?.removeChild(el));
  await input.fill('明天有哪些待办？');
  for (const width of [360, 375, 430, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const sendBounds = (await send.boundingBox())!;
    const composerBounds = (await composer.boundingBox())!;
    const suggestionsBounds = (await suggestions.locator('.v3-aira-hero-card').boundingBox())!;
    expect(composerBounds.x).toBeCloseTo(16, 0);
    expect(suggestionsBounds.x).toBeCloseTo(composerBounds.x, 0);
    expect(suggestionsBounds.width).toBeCloseTo(composerBounds.width, 0);
    expect(sendBounds.x + sendBounds.width).toBeCloseTo(composerBounds.x + composerBounds.width - 12, 0);
    expect(sendBounds.y + sendBounds.height).toBeCloseTo(composerBounds.y + composerBounds.height - 8, 0);
    expect(sendBounds.width).toBe(40);
    expect(sendBounds.height).toBe(40);
    expect(await chat.locator('.sheet-content').evaluate(el => el.scrollWidth)).toBe(width);
  }
  if (process.env.SSX_AIRA_SCREENSHOT) await page.screenshot({ path: process.env.SSX_AIRA_SCREENSHOT });
  await refreshPrompts.hover();
  await expect(refreshPrompts).toHaveCSS('opacity', '1');
  await page.mouse.down();
  await expect(refreshPrompts).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(refreshPrompts).toHaveCSS('opacity', '0.65');
  await page.mouse.up();
  await expect(chat.getByRole('button', { name: /招生线索.*分析线索转换与跟进/ })).toBeVisible();
  await refreshPrompts.click();
  await expect(suggestions.getByRole('button', { name: /排课查询.*查看课程与上课安排/ })).toBeVisible();
  await refreshPrompts.click();
  await expect(suggestions.getByRole('button', { name: /今日经营.*查看招生与实收情况/ })).toBeVisible();
  await refreshPrompts.click();
  await chat.getByRole('button', { name: /招生线索.*分析线索转换与跟进/ }).click();
  const thinking = chat.getByRole('status').filter({ hasText: '正在思考...' });
  const lastQuestion = chat.getByRole('listitem', { name: '我的消息' }).last();
  await expect(lastQuestion).toHaveText('招生线索');
  await expect(thinking).toBeVisible();
  await expect(suggestions).toBeAttached();
  await expect(suggestions.getByRole('button', { name: /招生线索.*分析线索转换与跟进/ })).toBeDisabled();
  const collapse = chat.getByRole('button', { name: '收起', exact: true });
  const handle = (await collapse.boundingBox())!;
  const x = handle.x + handle.width / 2;
  const y = handle.y + 12;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 10; step++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + step * 45 }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  await expect(chat).toBeHidden();
  await expect(aira).toBeFocused();
  await expect(nav.getByRole('button', { name: '我的', exact: true })).toHaveAttribute('aria-current', 'page');
  await aira.click();
  await expect(chat.getByRole('log')).toHaveText('招生线索');
  await expect(input).toHaveValue('明天有哪些待办？');
  await input.fill('明天有哪些待办？\n还有什么要处理？');
  await send.click();
  await expect(lastQuestion).toHaveText('明天有哪些待办？\n还有什么要处理？');
  await expect(thinking).toBeVisible();
  await expect(input).toBeEmpty();
  await expect(send).toBeHidden();
  const stop = chat.getByRole('button', { name: '停止生成', exact: true });
  await expect(stop).toBeVisible();
  await stop.click();
  await expect(thinking).toBeHidden();
  await expect(stop).toBeHidden();
  await input.press('Control+Enter');
  await expect(page.getByText('请输入消息', { exact: true })).toBeVisible();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await input.fill('你好');
  await send.click();
  await expect(thinking).toBeVisible();
  await expect(thinking).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(chat.getByRole('button', { name: '正在思考...', exact: true })).toHaveCount(0);
  const reply = chat.getByRole('listitem', { name: 'AIRA 回复' });
  await expect(reply).toHaveCount(1);
  await expect(thinking).toBeHidden();
  await expect(chat.getByText('思考完成', { exact: true })).toHaveCount(0);
  await expect(reply.getByText('你好啊，有什么可以帮助你？')).toBeVisible();
  await expect(suggestions.getByRole('button', { name: /招生线索.*分析线索转换与跟进/ })).toBeEnabled();
  await expect.poll(async () => {
    const replyBounds = (await reply.boundingBox())!;
    return replyBounds.y + replyBounds.height - (await composer.boundingBox())!.y;
  }).toBeLessThanOrEqual(-15);
  await expect(reply.locator('time')).toHaveText(/^\d{2}:\d{2}$/);
  const like = reply.getByRole('button', { name: '赞', exact: true });
  const dislike = reply.getByRole('button', { name: '踩', exact: true });
  // 这几个按钮的 40px 底框和图标错位（底框左移 15px、图标移回来），按压时只改图标颜色，不铺底色也不再缩放。
  const copyButton = reply.getByRole('button', { name: '复制回复' });
  const copyBox = (await copyButton.boundingBox())!;
  await page.mouse.move(copyBox.x + copyBox.width / 2, copyBox.y + copyBox.height / 2);
  await page.mouse.down();
  await expect(copyButton).toHaveCSS('box-shadow', 'none');
  await expect(copyButton).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(copyButton).not.toHaveCSS('color', 'rgb(78, 89, 105)');
  await expect(copyButton.locator('svg')).toHaveCSS('scale', 'none');
  await page.mouse.up();
  const feedbackToast = page.getByText('谢谢你的反馈，我们会继续努力', { exact: true });
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(feedbackToast).toBeVisible();
  await expect(feedbackToast).toBeHidden();
  await dislike.click();
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect(dislike).toHaveAttribute('aria-pressed', 'true');
  await expect(feedbackToast).toBeVisible();
  await dislike.click();
  await expect(dislike).toHaveAttribute('aria-pressed', 'false');
  await reply.getByRole('button', { name: '复制回复' }).click();
  await expect(page.getByText('复制成功', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('你好啊，有什么可以帮助你？');
  await collapse.click();
  await expect(chat).toBeHidden();
});

test('v4 compact home keeps the same 16px gap before and after both section headings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const gaps = await page.evaluate(() => {
    const rect = (element: Element) => element.getBoundingClientRect();
    const headings = [...document.querySelectorAll('.home-card h2')];
    const todoHeading = headings.find(heading => heading.textContent?.includes('我的待办'))!;
    const courseHeading = headings.find(heading => heading.textContent?.includes('今日上课'))!;
    const tiles = [...document.querySelectorAll('.home-todos button')];
    const shortcuts = document.querySelector('.workbench-home-shortcuts')!;
    const firstCourse = document.querySelector('.workbench-course')!;
    return {
      // 快捷入口 → 我的待办标题、我的待办标题 → 待办格子、待办格子 → 今日上课标题、今日上课标题 → 首张课程卡
      beforeTodoHeading: rect(todoHeading).top - rect(shortcuts).bottom,
      afterTodoHeading: rect(tiles[0]).top - rect(todoHeading).bottom,
      beforeCourseHeading: rect(courseHeading).top - rect(tiles[tiles.length - 1]).bottom,
      afterCourseHeading: rect(firstCourse).top - rect(courseHeading).bottom,
      // 标题行高保持 48px（含「共 N 节课」按钮），上下各留 12px；待办格子自身不再有额外下边距。
      headingHeight: rect(todoHeading.parentElement!).height,
    };
  });
  expect(gaps.beforeTodoHeading).toBeCloseTo(16, 1);
  expect(gaps.afterTodoHeading).toBeCloseTo(16, 1);
  expect(gaps.beforeCourseHeading).toBeCloseTo(16, 1);
  expect(gaps.afterCourseHeading).toBeCloseTo(16, 1);
  expect(gaps.headingHeight).toBe(48);
});

test('roll call uses the same floating AIRA placement as the business dashboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v2');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '查看经营数据专区' }).click();
  const aira = page.getByRole('button', { name: 'AIRA', exact: true });
  const dashboardPosition = (await aira.boundingBox())!;
  const back = page.getByRole('button', { name: '返回首页', exact: true });
  await back.click();
  const navigation = page.getByRole('navigation', { name: '工作台导航', exact: true });
  const workbenchTab = navigation.getByRole('button', { name: '工作台', exact: true });
  const shortcut = page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '打开工作台', exact: true });
  await expect(shortcut).toHaveText('');
  await shortcut.click();
  await expect(workbenchTab).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: '更多功能', exact: true })).toBeVisible();
  const features = page.getByRole('region', { name: '常用功能', exact: true });
  await expect(features.getByRole('button', { name: '点名', exact: true })).toHaveCount(0);
  // 排课详情的「修改点名」已改走学员点名页；这张点名课程列表仍从工作台首页的课程统计进入。
  await navigation.getByRole('button', { name: '首页', exact: true }).click();
  await page.getByRole('button', { name: '课程 4，已点名 2，待点名 2', exact: true }).click();
  const rollCall = page.getByRole('main', { name: '上课点名', exact: true });
  await expect(rollCall).toBeVisible();
  // 从这里进的列表按「李老师」过滤（只剩 3 节），旧页的列表细节由它自己的用例覆盖，
  // 本用例只管 AIRA 悬浮位置在不同页面间保持一致。
  const rollCallPosition = (await aira.boundingBox())!;
  expect(rollCallPosition).toEqual(dashboardPosition);
  await rollCall.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const course = rollCall.getByRole('list', { name: '上课点名课程列表' }).getByRole('listitem').last();
  const lastCourse = (await course.boundingBox())!;
  expect(lastCourse.y + lastCourse.height).toBeLessThanOrEqual(rollCallPosition.y);
  await aira.click();
  const chat = page.getByRole('dialog', { name: 'AIRA', exact: true });
  await expect(chat).toBeVisible();
  await chat.getByRole('button', { name: '收起', exact: true }).click();
  await expect(rollCall).toBeVisible();
});

test('temporary students keep their avatar badge when toggling trial across schedule views', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await page.getByRole('dialog', { name: '课表场景' }).getByRole('radio', { name: '点名课表', exact: true }).click();
  const course = page.getByRole('list', { name: '上课点名课程列表' }).getByRole('listitem').filter({ hasText: '阅读写作' });
  await course.getByRole('button', { name: '点名', exact: true }).click();
  const rows = page.locator('.rollcall-row');
  const names = await rows.locator('.rollcall-name').allTextContents();
  expect(names).toHaveLength(40);
  expect(names).toEqual([...names].sort(new Intl.Collator('zh-Hans-CN').compare));
  expect(names.slice(0, 6)).toEqual(['安小宇', '白子涵', '鲍可', '毕悦', '卞嘉', '卜宁']);
  await expect(page.locator('.rollcall-avatar-tag')).toHaveText(['补课', '请假', '临调', '临加', '试听', '约课']);


  for (const [name, tag] of [['安小宇', '补课'], ['白子涵', '请假'], ['鲍可', '临调'], ['卜宁', '约课']]) {
    const avatar = page.getByRole('button', { name: `查看${name}的学员资料`, exact: true });
    await expect(avatar.locator('.rollcall-avatar-tag')).toHaveText(tag);
    await avatar.click();
    const profile = page.getByRole('dialog', { name: `${name}的学员资料`, exact: true });
    await expect(profile).toBeVisible();
    await expect(profile.getByRole('button', { name: /试听/ })).toHaveCount(0);
    await page.keyboard.press('Escape');
  }

  const avatar = page.getByRole('button', { name: '查看毕悦的学员资料', exact: true });
  const profile = page.getByRole('dialog', { name: '毕悦的学员资料', exact: true });
  await expect(avatar.locator('.rollcall-avatar-tag')).toHaveText(['临加']);
  await avatar.click();
  await profile.getByRole('button', { name: '这节课设为试听', exact: true }).click();
  await expect(avatar.locator('.rollcall-avatar-tag')).toHaveText(['临加', '试听']);
  const colors = await avatar.locator('.rollcall-avatar-tag').evaluateAll(tags => tags.map(tag => getComputedStyle(tag).color));
  expect(colors[0]).not.toBe(colors[1]);

  await page.getByRole('button', { name: '更多操作', exact: true }).click();
  await page.getByRole('menu', { name: '点名更多操作' }).getByRole('menuitem', { name: '学员排序' }).click();
  await page.getByRole('dialog', { name: '排序方式' }).getByRole('button', { name: '按姓名排序' }).click();
  await expect(rows.locator('.rollcall-name')).toHaveText([...names].reverse());

  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await course.locator('.roll-call-course-detail').click();
  await expect(avatar.locator('.schedule-detail-student-tag')).toHaveText(['临加', '试听']);
  await avatar.click();
  await profile.getByRole('button', { name: '取消试听', exact: true }).click();
  await expect(avatar.locator('.schedule-detail-student-tag')).toHaveText(['临加']);
});

test('toggling trial status keeps the same roster, date and attendance across schedules', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();

  const scenePicker = page.getByRole('dialog', { name: '课表场景', exact: true });
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await scenePicker.getByRole('radio', { name: '点名课表', exact: true }).click();
  await page.getByRole('button', { name: '后一天', exact: true }).click();
  const title = '少儿水彩 · B 班';
  const card = page.getByRole('list', { name: '上课点名课程列表' }).getByRole('listitem').filter({ hasText: title });
  await card.getByRole('button', { name: '点名', exact: true }).click();

  const rollCall = page.getByRole('main', { name: title, exact: true });
  const roster = await rollCall.locator('.rollcall-name').allTextContents();
  expect(roster).toHaveLength(6);
  const name = '陈嘉';
  expect(roster).toContain(name);
  const avatar = rollCall.getByRole('button', { name: `查看${name}的学员资料`, exact: true });
  const profile = page.getByRole('dialog', { name: `${name}的学员资料`, exact: true });
  const categoryLabel = rollCall.locator('.rollcall-row[data-student-name="陈嘉"] .rollcall-student-meta-tags')
    .getByText('金卡', { exact: true });
  const profileCategory = profile.locator('.rollcall-student-metrics > div').filter({ hasText: '学员类别' }).getByRole('definition');
  await expect(categoryLabel).toBeVisible();
  await avatar.click();
  await expect(profileCategory).toHaveText('金卡');
  const setTrial = profile.getByRole('button', { name: '这节课设为试听', exact: true });
  const trialIcon = '[data-icon="headphone-fill"]';
  await expect(setTrial.locator(trialIcon)).toHaveCSS('color', 'rgb(255, 255, 255)');
  await setTrial.click();
  await expect(avatar.getByText('试听', { exact: true })).toBeVisible();
  await expect(categoryLabel).toBeVisible();
  await avatar.click();
  await expect(profileCategory).toHaveText('金卡');
  const cancelTrial = profile.getByRole('button', { name: '取消试听', exact: true });
  await expect(cancelTrial.locator(trialIcon)).toHaveCSS('color', 'rgb(255, 125, 0)');
  await cancelTrial.click();
  await expect(avatar.getByText('试听', { exact: true })).toHaveCount(0);
  await expect(categoryLabel).toBeVisible();
  await avatar.click();
  await expect(profileCategory).toHaveText('金卡');
  await expect(setTrial.locator(trialIcon)).toHaveCSS('color', 'rgb(255, 255, 255)');
  await page.keyboard.press('Escape');

  await rollCall.getByRole('checkbox', { name: `${name} 出勤`, exact: true }).click();
  await page.getByRole('button', { name: '点名上课（1）', exact: true }).click();
  await page.getByRole('dialog', { name: '确认提交点名', exact: true }).getByRole('button', { name: '确认点名', exact: true }).click();
  const scene = page.getByRole('main', { name: '点名课表', exact: true });
  await expect(scene.locator('.schedule-period-trigger')).toHaveText('11-26 周四');
  await expect(card.locator('.roll-call-attendance-count')).toContainText('1/6');

  await page.getByRole('button', { name: '切换课表范围：点名课表', exact: true }).click();
  await scenePicker.getByRole('radio', { name: '全部课表', exact: true }).click();
  await page.getByRole('region', { name: '当天课程安排' }).locator('.schedule-course-detail').filter({ hasText: title }).click();
  const detail = page.locator('.schedule-detail-page');
  await expect(detail.locator('.schedule-detail-students h4')).toContainText('出勤 1/6');
  expect((await detail.locator('.schedule-detail-student-name').allTextContents()).sort()).toEqual([...roster].sort());
  await detail.getByRole('button', { name: `查看${name}的学员资料`, exact: true }).click();
  await expect(profileCategory).toHaveText('金卡');
  await page.keyboard.press('Escape');
  await detail.getByRole('button', { name: '修改点名', exact: true }).click();
  await expect(rollCall.getByRole('checkbox', { name: `${name} 出勤`, exact: true })).toBeChecked();

  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await detail.getByRole('button', { name: '返回', exact: true }).click();
  await page.getByRole('button', { name: '返回工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await expect(page.getByRole('region', { name: '当天课程安排' }).getByRole('heading')).toContainText('2026-11-26');
  await page.getByRole('region', { name: '当天课程安排' }).locator('.schedule-course-detail').filter({ hasText: title }).click();
  await expect(detail.locator('.schedule-detail-students h4')).toContainText('出勤 1/6');
});

test('schedule roll-call scene brings over the attendance date bar and status tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();

  const scheduleDate = page.getByRole('button', { name: '选择月份', exact: true });
  const scheduleDateSize = await scheduleDate.evaluate(element => getComputedStyle(element).fontSize);
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  const scopePicker = page.getByRole('dialog', { name: '课表场景', exact: true });
  await expect(scopePicker).toBeVisible();
  for (const label of ['我的课表', '全部课表', '老师课表', '教室课表', '点名课表']) {
    await expect(scopePicker.getByRole('radio', { name: label, exact: true })).toBeVisible();
  }
  await scopePicker.getByRole('radio', { name: '点名课表', exact: true }).click();

  const scene = page.getByRole('main', { name: '点名课表', exact: true });
  await expect(scene).toBeVisible();
  await expect(page.getByRole('button', { name: '切换课表范围：点名课表', exact: true })).toBeVisible();
  const dateBar = scene.locator('.roll-call-date-bar');
  const dateTrigger = dateBar.locator('.schedule-period-trigger');
  const returnToToday = dateBar.getByRole('button', { name: '回到今天', exact: true });
  await expect(dateTrigger).toHaveCSS('font-size', scheduleDateSize);
  await expect(returnToToday).toHaveCount(0);
  await expect(dateTrigger).toContainText('11-25 周三');
  await expect(dateBar.getByText(/^共\s*\d+\s*节课$/)).toHaveCount(0);
  const previousDay = dateBar.getByRole('button', { name: '前一天', exact: true });
  const nextDay = dateBar.getByRole('button', { name: '后一天', exact: true });
  expect((await previousDay.boundingBox())!.x).toBeLessThan((await dateTrigger.boundingBox())!.x);
  expect((await nextDay.boundingBox())!.x).toBeGreaterThan((await dateTrigger.boundingBox())!.x);
  await nextDay.click();
  await expect(dateTrigger).toHaveText('11-26 周四');
  await expect(scene.getByRole('tab', { name: '全部 2', exact: true })).toBeVisible();
  await previousDay.click();
  await expect(dateTrigger).toHaveText('11-25 周三');
  await expect(returnToToday).toHaveCount(0);
  await expect(scene.getByRole('tab', { name: '全部 5', exact: true })).toBeVisible();
  await expect(scene.getByRole('tab', { name: '未点名 3', exact: true })).toBeVisible();
  await expect(scene.getByRole('tab', { name: '已点名 2', exact: true })).toBeVisible();
  const list = scene.getByRole('list', { name: '上课点名课程列表' });
  await expect(list.getByRole('listitem')).toHaveCount(5);
  const cards = list.getByRole('listitem');
  await expect(cards.filter({ has: page.getByRole('button', { name: '修改点名', exact: true }) })
    .locator('.roll-call-status-tag')).toHaveText(['已上课', '已上课']);
  // 「点名」保持主色实色按钮（primary），「修改点名」与二维码用中性描边按钮（secondary：白底灰框），
  // 且点名与修改点名等宽等高。
  const rollCallBtn = cards.getByRole('button', { name: '点名', exact: true }).first();
  const modifyBtn = cards.getByRole('button', { name: '修改点名', exact: true }).first();
  await expect(rollCallBtn).toHaveClass(/button--primary/);
  await expect(rollCallBtn).not.toHaveClass(/button--secondary/);
  await expect(modifyBtn).toHaveClass(/button--secondary/);
  await expect(modifyBtn).not.toHaveClass(/button--outline/);
  const rollCallBox = (await rollCallBtn.boundingBox())!;
  const modifyBox = (await modifyBtn.boundingBox())!;
  expect(rollCallBox.width).toBe(modifyBox.width);
  expect(rollCallBox.height).toBe(modifyBox.height);
  await expect(rollCallBtn).toHaveCSS('background-color', 'rgb(117, 104, 255)');
  await expect(rollCallBtn).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(modifyBtn).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(modifyBtn).toHaveCSS('border-top-color', 'rgb(229, 230, 235)');
  await expect(modifyBtn).toHaveCSS('color', 'rgb(29, 33, 41)');
  const qrBtn = cards.locator('.roll-call-qr-btn').first();
  await expect(qrBtn).toHaveClass(/button--secondary/);
  await expect(qrBtn).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(qrBtn).toHaveCSS('border-top-color', 'rgb(229, 230, 235)');
  const qrBox = (await qrBtn.boundingBox())!;
  expect(qrBox.width).toBe(qrBox.height);
  expect(qrBox.height).toBe(rollCallBox.height);
  expect(await qrBtn.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await expect(cards.filter({ has: page.getByRole('button', { name: '点名', exact: true }) })
    .locator('.roll-call-status-tag')).toHaveText(['未上课', '未上课', '未上课']);
  // 学员数与课表同源：已取消的课不进点名课表。
  await expect(cards.filter({ hasText: '语文提升班' })).toHaveCount(0);
  await expect(cards.filter({ hasText: '钢琴启蒙 · B 班' })).toHaveCount(0);
  await expect(list.getByRole('listitem').filter({ hasText: '阅读写作' }).locator('.roll-call-attendance-count'))
    .toContainText('出勤：0/40');

  const sceneBackground = await scene.locator('..').evaluate(element => getComputedStyle(element).backgroundColor);
  const navBackground = await scene.locator('..').locator('.app-page-top').evaluate(element => getComputedStyle(element).backgroundColor);
  expect(navBackground).not.toBe(sceneBackground);
  await expect(scene.locator('.roll-call-date-bar')).toHaveCSS('background-color', navBackground);
  await expect(scene.getByRole('tablist', { name: '课程状态' })).toHaveCSS('background-color', sceneBackground);
  await expect(list.locator('.roll-call-course-detail').first()).toHaveCSS('border-top-width', '1px');
  // 卡片左侧边框按状态色加粗：已上课（已点名）中性灰、未上课品牌紫，其余三边保持 1px 浅灰。
  const recordedDetail = cards.filter({ has: page.getByRole('button', { name: '修改点名', exact: true }) }).locator('.roll-call-course-detail').first();
  const pendingDetail = cards.filter({ has: page.getByRole('button', { name: '点名', exact: true }) }).locator('.roll-call-course-detail').first();
  await expect(recordedDetail).toHaveCSS('border-left-width', '3px');
  await expect(recordedDetail).toHaveCSS('border-left-color', 'rgb(201, 205, 212)');
  await expect(pendingDetail).toHaveCSS('border-left-width', '3px');
  await expect(pendingDetail).toHaveCSS('border-left-color', 'rgb(117, 104, 255)');
  await expect(pendingDetail).toHaveCSS('border-top-width', '1px');
  // 左侧圆角保留：四角都是 10px 圆角（不再切平左边）。
  await expect(pendingDetail).toHaveCSS('border-top-left-radius', '10px');
  await expect(pendingDetail).toHaveCSS('border-bottom-left-radius', '10px');
  await expect(pendingDetail).toHaveCSS('border-top-right-radius', '10px');
  await expect(pendingDetail).toHaveCSS('border-bottom-right-radius', '10px');
  await expect(recordedDetail).toHaveCSS('border-top-left-radius', '10px');
  await expect(recordedDetail).toHaveCSS('border-bottom-left-radius', '10px');

  await page.getByRole('button', { name: '筛选上课点名' }).click();
  const filters = page.getByRole('dialog', { name: '筛选条件', exact: true });
  const courseTypes = filters.getByRole('group', { name: '课程类型' });
  const groupClass = courseTypes.getByRole('button', { name: '集体班', exact: true });
  await expect(groupClass).toHaveCSS('height', '36px');
  await expect(groupClass).toHaveCSS('font-size', '14px');
  await expect(filters.locator('.base-cell-value')).toHaveCSS('font-size', '16px');
  await groupClass.click();
  await expect(groupClass).toHaveAttribute('aria-pressed', 'false');
  await filters.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(list.getByRole('listitem')).toHaveCount(5);

  await scene.getByRole('tab', { name: '未点名 3', exact: true }).click();
  await expect(list.getByRole('listitem')).toHaveCount(3);

  await dateTrigger.click();
  const datePicker = page.getByRole('dialog', { name: '选择上课日期', exact: true });
  await expect(datePicker.getByRole('button', { name: '确定', exact: true })).toHaveCount(0);
  // 日期日历上「有课」的日期在数字下方打一个品牌色小圆点（4px、圆形，不占文字、不影响按钮文本与可访问名）。
  const markedDay = datePicker.getByRole('button', { name: '2026-11-26', exact: true });
  const unmarkedDay = datePicker.getByRole('button', { name: '2026-11-22', exact: true });
  await expect(markedDay).toHaveAttribute('data-marked', 'true');
  await expect(markedDay).toHaveText('26');
  await expect(markedDay.locator('.calendar-day-dot')).toHaveCount(1);
  await expect(unmarkedDay).not.toHaveAttribute('data-marked');
  await expect(unmarkedDay.locator('.calendar-day-dot')).toHaveCount(0);
  const markedDot = markedDay.locator('.calendar-day-dot');
  await expect(markedDot).toHaveCSS('width', '4px');
  await expect(markedDot).toHaveCSS('height', '4px');
  await expect(markedDot).toHaveCSS('background-color', 'rgb(117, 104, 255)');
  await expect(markedDot).toHaveCSS('border-radius', '999px');
  const dotMetrics = await markedDay.evaluate(el => {
    const dayRect = el.getBoundingClientRect();
    const dotRect = (el.querySelector('.calendar-day-dot') as HTMLElement).getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el.firstChild as Node);
    const textRect = range.getBoundingClientRect();
    return {
      centerOffset: dotRect.left + dotRect.width / 2 - (dayRect.left + dayRect.width / 2),
      bottomGap: dayRect.bottom - dotRect.bottom,
      belowText: dotRect.top - textRect.bottom,
    };
  });
  expect(Math.abs(dotMetrics.centerOffset)).toBeLessThan(0.5);
  expect(dotMetrics.bottomGap).toBeCloseTo(10, 1);
  expect(dotMetrics.belowText).toBeGreaterThan(0);
  // 选中的日期是品牌色实心底：圆点改用反色（白色），不会被底色吞掉。
  const selectedMarkedDay = datePicker.getByRole('button', { name: '2026-11-25', exact: true });
  await expect(selectedMarkedDay).toHaveAttribute('data-marked', 'true');
  await expect(selectedMarkedDay).toHaveAttribute('aria-pressed', 'true');
  await expect(selectedMarkedDay.locator('.calendar-day-dot')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await datePicker.getByRole('button', { name: '2026-11-26', exact: true }).click();
  await expect(datePicker).toHaveCount(0);
  await expect(dateTrigger).toContainText('11-26 周四');
  await expect(scene.getByRole('tab', { name: '全部 2', exact: true })).toBeVisible();
  await expect(returnToToday).toBeVisible();
  const dateButtonBackground = await returnToToday.evaluate(button => getComputedStyle(button).backgroundColor);
  expect(dateButtonBackground).not.toBe('rgba(0, 0, 0, 0)');
  await expect(previousDay).toHaveCSS('background-color', dateButtonBackground);
  await expect(nextDay).toHaveCSS('background-color', dateButtonBackground);
  expect((await returnToToday.boundingBox())!.x).toBeGreaterThan((await dateTrigger.boundingBox())!.x);
  await returnToToday.click();
  await expect(returnToToday).toHaveCount(0);
  await expect(dateTrigger).toBeFocused();
  await expect(dateTrigger).toContainText('11-25 周三');

  // 卡片详情用课表的排课详情整页，底部按钮与课表一致。
  await scene.getByRole('tab', { name: '全部 5', exact: true }).click();
  const recordedCard = list.getByRole('listitem').filter({ hasText: '少儿水彩 · A 班' });
  await recordedCard.locator('.roll-call-course-detail').click();
  const detail = page.locator('.schedule-detail-page');
  await expect(detail).toBeVisible();
  // 校区 / 任课老师两行紧跟在时间下面（在头部区域里，不在灰底资料块内）；灰底块只放课程资料四行，没有资料时四行仍是「-」占位。
  const detailHead = detail.locator('.schedule-detail-head');
  const detailRows = detailHead.locator('.schedule-detail-meta-row');
  await expect(detailRows).toHaveCount(2);
  // 标题和状态标签：标签 18px、标题首行 22px，标签补 2px 上边距对齐首行；班级名换行时也跟着首行文字，不落到两行中间。
  await expect(detailHead).toHaveCSS('align-items', 'start');
  const headTag = detailHead.locator('.ssx-tag');
  await expect(headTag).toHaveCSS('margin-top', '2px');
  const headTagAlign = () => detailHead.evaluate(el => {
    const title = el.querySelector('h3') as HTMLElement;
    const tag = el.querySelector('.ssx-tag') as HTMLElement;
    const titleRect = title.getBoundingClientRect();
    const tagRect = tag.getBoundingClientRect();
    const firstLineHeight = parseFloat(getComputedStyle(title).lineHeight);
    return {
      lines: Math.round(titleRect.height / firstLineHeight),
      centerOffset: (tagRect.top + tagRect.height / 2) - (titleRect.top + firstLineHeight / 2),
    };
  });
  // 单行标题：标签在首行里垂直居中（18px 标签 + 2px 上边距 = 22px 首行）。
  expect((await headTagAlign()).lines).toBe(1);
  expect(Math.abs((await headTagAlign()).centerOffset)).toBeLessThan(0.5);
  // 老师行不写「任课 / 班主任 / 助教」角色字样，直接按「任课 → 助教 → 班主任」顺序用「、」连起来列姓名。
  await expect(detailRows.nth(1)).toHaveText('李老师、王老师、陈老师、周老师');
  // 图标（14px）和 20px 行高的文字居中对齐：上边距 3px。
  await expect(detailRows.first().locator('svg')).toHaveCSS('margin-top', '3px');
  await expect(detailRows.nth(1).locator('svg')).toHaveCSS('margin-top', '3px');
  const detailTime = detail.locator('.schedule-detail-time');
  expect((await detailRows.first().boundingBox())!.y).toBeGreaterThan((await detailTime.boundingBox())!.y);
  // 校区 / 老师两行的字号、行高与时间行一致。
  await expect(detailTime).toHaveCSS('font-size', '14px');
  // 头部时间行用 1 号文字色（主文字色 rgb(29, 33, 41)）。
  await expect(detailTime).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(detailRows.first()).toHaveCSS('font-size', '14px');
  await expect(detailRows.first()).toHaveCSS('line-height', '20px');
  // 校区 / 老师两行文字和图标用 3 号色（--color-text-subtlest / --color-icon-subtlest）。
  await expect(detailRows.first()).toHaveCSS('color', 'rgb(134, 144, 156)');
  const detailMeta = detail.locator('.schedule-detail-meta');
  await expect(detailMeta.locator('.schedule-detail-meta-row')).toHaveCount(0);
  await expect(detailMeta.locator('.rollcall-lesson-meta-value[data-empty]')).toHaveText(['-', '-', '-', '-']);
  // 已点名标题只保留出勤人数，不再带计费 / 试听统计。
  await expect(detail.locator('.schedule-detail-students h4')).toHaveText('出勤 6/6');
  // 出勤 / 缺勤状态下方显示这节课的课消数量：全员出勤默认各 1 课时。
  await expect(detail.locator('.schedule-detail-attendance-charge')).toHaveText(['1 课时', '1 课时', '1 课时', '1 课时', '1 课时', '1 课时']);
  await expect(detail.locator('.schedule-detail-actions button')).toHaveText(['更多', '修改点名']);
  await detail.getByRole('button', { name: '返回', exact: true }).click();
  const overdue = list.getByRole('listitem').filter({ hasText: '阅读写作' });
  await expect(overdue.locator('.roll-call-attendance-count')).toContainText('出勤：0/40');
  await overdue.locator('.roll-call-course-detail').click();
  await expect(detail.locator('.schedule-detail-students h4')).toHaveText('上课学员（40 人）');
  await expect(detail.locator('.schedule-detail-actions button')).toHaveText(['更多', '修改排课', '点名']);
  // 长班级名换行（两行以上）：状态标签仍和第一行文字居中对齐，不随两行整体居中。
  await expect.poll(async () => (await headTagAlign()).lines).toBeGreaterThan(1);
  expect(Math.abs((await headTagAlign()).centerOffset)).toBeLessThan(0.5);
  // 内容 / 备注都还是「-」时，整个灰底资料块可点，点空白处弹「修改排课」。
  await expect(detailMeta).toHaveClass(/schedule-detail-meta--editable/);
  await expect(detailMeta).toHaveCSS('cursor', 'pointer');
  await detailMeta.click({ position: { x: 8, y: 8 } });
  const metaEditSheet = page.getByRole('dialog', { name: '修改排课', exact: true });
  await expect(metaEditSheet).toBeVisible();
  await metaEditSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(metaEditSheet).toHaveCount(0);
  // 排课详情留在顶部时导航写「排课详情」；上滑后导航换成班级名称 + 日期时间，和点名页的两行标题一样。
  const detailNavIdle = detail.locator('.schedule-detail-nav-idle');
  const detailNavScrolled = detail.locator('.schedule-detail-nav-scrolled');
  await expect(detailNavIdle).toBeVisible();
  await expect(detailNavScrolled).toBeHidden();
  await detail.locator('main.product-scroll').evaluate(el => { el.scrollTo(0, 120); });
  await expect(detailNavScrolled).toBeVisible();
  await expect(detailNavIdle).toBeHidden();
  await expect(detailNavScrolled.locator('.app-page-title')).toHaveText('阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班');
  await expect(detailNavScrolled.locator('.person-picker-availability-time')).toHaveText('11月25日 09:40–10:30');
  await detail.getByRole('button', { name: '返回', exact: true }).click();

  // 点名就地打开，返回仍落回点名课表场景。
  const longTitle = '阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班';
  await overdue.getByRole('button', { name: '点名', exact: true }).click();
  await expect(page.getByRole('main', { name: longTitle, exact: true })).toBeVisible();
  // 点名页导航两侧只按按钮实际宽度占位，长班级名标题能占满中间剩下的空间，不压到返回 / 更多操作按钮上。
  // 页面是右侧滑入的，等滑入动画结束后再量（轮询到尺寸稳定）。
  const navTitle = page.locator('.rollcall-page .app-page-title');
  await expect.poll(async () => {
    const titleBox = await navTitle.boundingBox();
    const backBox = await page.getByRole('button', { name: '返回课表', exact: true }).boundingBox();
    const moreBox = await page.getByRole('button', { name: '更多操作', exact: true }).boundingBox();
    if (!titleBox || !backBox || !moreBox) return false;
    return titleBox.width > 240
      && titleBox.x >= backBox.x + backBox.width
      && titleBox.x + titleBox.width <= moreBox.x;
  }).toBe(true);
  await expect(page.locator('.rollcall-stats-text')).toContainText('出勤 0/40');
  // 点名页老师行和排课详情一致：按「任课 → 助教 → 班主任」顺序用「、」连起来，不写角色也不用「·」。
  await expect(page.locator('.rollcall-lesson-info-row')).toHaveText('李老师、周老师、王老师、陈老师、赵老师、孙老师、钱老师、刘老师');
  // 带角标的模拟学员按姓名正常排序，自然出现在名单开头。
  const firstSix = await page.locator('.rollcall-row').evaluateAll(rows => rows.slice(0, 6).map(row => row.getAttribute('data-student-name')));
  expect(firstSix).toEqual(['安小宇', '白子涵', '鲍可', '毕悦', '卞嘉', '卜宁']);
  // 手动分配课消：没有课消订单的试听学员行内显示「无课消收据」，带箭头并可点开计费弹层。
  const trialRow = page.locator('.rollcall-row').filter({ has: page.locator('.rollcall-avatar-tag', { hasText: '试听' }) });
  await expect(trialRow.locator('.rollcall-billing-summary .rollcall-no-order')).toHaveText('无课消收据');
  // 「无课消收据」用警示色（--color-text-warning）。
  await expect(trialRow.locator('.rollcall-billing-summary .rollcall-no-order')).toHaveCSS('color', 'rgb(255, 125, 0)');
  await expect(trialRow.locator('.rollcall-billing-summary button')).toHaveCount(1);
  await expect(trialRow.locator('.rollcall-billing-summary svg')).toHaveCount(1);
  // 动态课消下试听学员也确实没有可课消订单：计费弹层里提示「无可课消收据」，不展示订单卡片。
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin);
  });
  await trialRow.locator('.rollcall-billing-summary button').click();
  await expect(page.getByRole('dialog', { name: '卞嘉的课消', exact: true })).toBeVisible();
  const trialChargeSheet = page.getByRole('dialog', { name: '卞嘉的课消', exact: true });
  await trialChargeSheet.getByRole('textbox', { name: '课消', exact: true }).fill('1');
  await expect(trialChargeSheet.locator('.rollcall-allocation-nonbillable')).toHaveText('无可课消收据');
  await expect(trialChargeSheet.locator('.rollcall-allocation-course')).toHaveCount(0);
  await expect(trialChargeSheet.locator('.rollcall-allocation-header')).toHaveCount(0);
  await trialChargeSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(trialChargeSheet).toHaveCount(0);
  await expect(trialRow.locator('.rollcall-charge-main')).toContainText('1 课时');
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: false }, window.location.origin);
  });
  // 手动分配课消：有订单的学员统一显示「课消 n 课程」，没有订单显示「无课消收据」，不再显示欠或剩余。
  await expect(page.locator('.rollcall-row .rollcall-billing-summary .rollcall-balance')).toHaveCount(0);
  await expect(page.locator('.rollcall-row .rollcall-billing-summary .rollcall-course-summary')).toHaveCount(39);
  await expect(page.locator('.rollcall-row .rollcall-billing-summary .rollcall-no-order')).toHaveCount(1);
  // 40 人班课消订单模拟：欠费 3 人（鲍可 2 单都欠、许乐 / 张子轩各 1 单欠），
  // 多订单 2 人（白子涵 / 宋雨各有上课 / 关联 / 其他课程），其余学员各 1 单且剩余数量各不相同。
  const orderRow = (name: string) => page.locator(`.rollcall-row[data-student-name="${name}"]`);
  const openOrders = async (name: string) => {
    await orderRow(name).locator('.rollcall-billing-summary button').click();
    const sheet = page.getByRole('dialog', { name: `${name}的课消`, exact: true });
    await expect(sheet).toBeVisible();
    return sheet;
  };
  const likeSheet = await openOrders('鲍可');
  await expect(likeSheet.locator('.rollcall-allocation-course')).toHaveCount(2);
  await expect(likeSheet.locator('.rollcall-order-details [data-owed]')).toHaveCount(2);
  await likeSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  for (const name of ['许乐', '张子轩']) {
    const sheet = await openOrders(name);
    await expect(sheet.locator('.rollcall-allocation-course')).toHaveCount(1);
    await expect(sheet.locator('.rollcall-order-details [data-owed]')).toHaveCount(1);
    await sheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  }
  for (const name of ['白子涵', '宋雨']) {
    const sheet = await openOrders(name);
    await expect(sheet.locator('.rollcall-allocation-course')).toHaveCount(3);
    // 弹层里不显示「跨」标签（只有关系标签）；关联课程用和「跨」一致的警示色，上课课程 / 其他课程不算跨课程。
    await expect(sheet.locator('.rollcall-allocation-course-title .ssx-tag')).toHaveText(['上课课程', '关联课程', '其他课程']);
    await expect(sheet.locator('.rollcall-cross-course-tag')).toHaveCount(0);
    await expect(sheet.locator('.rollcall-allocation-course').nth(0).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'brand');
    await expect(sheet.locator('.rollcall-allocation-course').nth(1).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'warning');
    await expect(sheet.locator('.rollcall-allocation-course').nth(2).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'info');
    await sheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  }
  // 一位剩余刚好为 0 的学员：有订单，手动分配下行内显示「1 课程」，弹层明细显示剩 0.0。
  const zeroRow = orderRow('曹宇轩');
  await expect(zeroRow.locator('.rollcall-billing-summary')).toHaveText('1 课程');
  const zeroSheet = await openOrders('曹宇轩');
  await expect(zeroSheet.locator('.rollcall-allocation-course')).toHaveCount(1);
  await expect(zeroSheet.locator('.rollcall-order-details')).toContainText('剩0.0课时');
  await zeroSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  // 多订单 / 课程学员默认显示「1 课程」；白子涵演示为默认已分配两门课程课消（2 课程）。
  // 手动分配课消不显示跨课程「跨」标签。
  await expect(orderRow('鲍可').locator('.rollcall-billing-summary')).toHaveText('1 课程');
  await expect(page.locator('.rollcall-row .rollcall-cross-course-tag')).toHaveCount(0);
  await expect(orderRow('白子涵').locator('.rollcall-billing-summary .rollcall-course-summary')).toHaveText('2 课程');
  await expect(orderRow('宋雨').locator('.rollcall-billing-summary .rollcall-course-summary')).toHaveText('1 课程');
  // 课消课程数不跟着勾选变化：白子涵勾选出勤再取消（计费归 0）仍保留已设置的两门课程课消。
  const baiziPresent = orderRow('白子涵').getByRole('checkbox', { name: '白子涵 出勤', exact: true });
  await baiziPresent.check();
  await expect(orderRow('白子涵').locator('.rollcall-billing-summary .rollcall-course-summary')).toHaveText('2 课程');
  await baiziPresent.uncheck();
  await expect(orderRow('白子涵').locator('.rollcall-billing-summary .rollcall-course-summary')).toHaveText('2 课程');
  const baiziSheet = await openOrders('白子涵');
  await expect(baiziSheet.locator('.rollcall-allocation-course').nth(0).getByRole('checkbox')).toBeChecked();
  await expect(baiziSheet.locator('.rollcall-allocation-course').nth(1).getByRole('checkbox')).toBeChecked();
  await expect(baiziSheet.locator('.rollcall-allocation-course').nth(0).getByRole('textbox')).toHaveValue('0.5');
  await expect(baiziSheet.locator('.rollcall-allocation-course').nth(1).getByRole('textbox')).toHaveValue('0.5');
  // 手动分配课消弹层里跨课程订单也不显示「跨」标签（「跨」只在自动分配出现）。
  await expect(baiziSheet.locator('.rollcall-allocation-course')).toHaveCount(3);
  await expect(baiziSheet.locator('.rollcall-cross-course-tag')).toHaveCount(0);
  // 每张收据的明细里显示「所属校区：」（手动分配也显示，不带图标）：按收据自己的校区显示（素描基础是城西校区），没标的回退本节课校区（城东校区）。
  await expect(baiziSheet.locator('.rollcall-order-campus')).toHaveCount(0);
  await expect(baiziSheet.locator('.rollcall-order-detail').filter({ hasText: '所属校区：' })).toHaveText([
    '所属校区：城东校区', '所属校区：城西校区', '所属校区：城东校区',
  ]);
  await expect(baiziSheet.locator('.rollcall-order-detail svg')).toHaveCount(0);
  // 关系标签显示在标题行右侧；课程名过长时单行省略，不把卡片撑开。
  const longCard = baiziSheet.locator('.rollcall-allocation-course').nth(2);
  const longCardTitle = longCard.locator('.rollcall-allocation-course-title');
  expect(await longCardTitle.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const longNameBox = (await longCardTitle.locator('.ssx-checkbox-label').boundingBox())!;
  const longRelationBox = (await longCardTitle.locator('.rollcall-order-relation-tag').boundingBox())!;
  expect(longRelationBox.x).toBeGreaterThanOrEqual(longNameBox.x + longNameBox.width - 1);
  const longNameMetrics = await longCardTitle.locator('.ssx-checkbox-label').evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth, overflow: getComputedStyle(el).textOverflow }));
  expect(longNameMetrics.scroll).toBeGreaterThan(longNameMetrics.client);
  expect(longNameMetrics.overflow).toBe('ellipsis');
  await baiziSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  // 多个课程课消：鲍可两个订单各分 0.5，确定后行内显示「2 课程」。
  const likeAllocSheet = await openOrders('鲍可');
  await likeAllocSheet.locator('.rollcall-allocation-course').nth(1).getByRole('checkbox').click();
  await likeAllocSheet.locator('.rollcall-allocation-course').nth(0).getByRole('textbox').fill('0.5');
  await likeAllocSheet.locator('.rollcall-allocation-course').nth(1).getByRole('textbox').fill('0.5');
  await likeAllocSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(orderRow('鲍可').locator('.rollcall-billing-summary')).toHaveText('2 课程');
  await expect(orderRow('鲍可').locator('.rollcall-billing-summary .rollcall-balance')).toHaveCount(0);
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await expect(scene).toBeVisible();

  // 场景弹层在点名课表内也能切回其它课表。
  await page.getByRole('button', { name: '切换课表范围：点名课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();
  await expect(page.getByRole('main', { name: '我的课表', exact: true })).toBeVisible();
});

test('real App viewport paints the status safe area with the scrolling header and fills the host', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  // Desktop engines have zero hardware insets; supply representative geometry.
  await page.addStyleTag({ content: ':root { --app-top-safe-area: 59px; --product-bottom-safe-area: 34px; }' });
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const app = page.locator('.app-page');
  const header = page.locator('.app-page-top');
  await expect(app).toHaveCSS('padding-top', '0px');
  await expect(header).toHaveCSS('padding-top', '59px');
  expect((await header.boundingBox())!.y).toBe(0);
  expect((await header.boundingBox())!.height).toBe(115);
  expect((await app.boundingBox())!.height).toBe(844);
  const scroll = page.locator('main.product-scroll');
  await scroll.evaluate(el => { el.scrollTop = 400; });
  await expect(header).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.94)');
  const nav = (await page.locator('.workbench-navigation').boundingBox())!;
  expect(nav.y + nav.height).toBe(810);
  await page.setViewportSize({ width: 390, height: 700 });
  expect((await app.boundingBox())!.height).toBe(700);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  const host = await page.locator('html').evaluate(el => ({ scroll: el.scrollHeight, height: el.clientHeight }));
  expect(host.scroll).toBe(host.height);
});

test('teacher App preserves the restored translucent status bar configuration', async ({ page }) => {
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'black-translucent');
  await page.goto('/#/?page=teacher-app&theme=light');
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'black-translucent');
});

test('workspace can hide the workbench report without leaving a gap above tasks', async ({ page }) => {
  await page.goto('/#/?page=teacher-app&theme=light&workbenchVersion=v2');
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: '账号登录', exact: true }).click();
  await frame.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await frame.getByLabel('密码', { exact: true }).fill('888888');
  await frame.getByRole('button', { name: '登录', exact: true }).click();
  const toggle = page.getByRole('switch', { name: '显示经营数据专区' });
  const tasks = frame.getByRole('tablist', { name: '我的待办' });
  const report = frame.getByRole('region', { name: '经营数据专区' });
  const features = frame.getByRole('region', { name: '常用功能', exact: true });
  await expect(report).toBeVisible();
  await expect(toggle).toBeChecked();
  await expect(frame.getByRole('tab', { name: /待点名/ })).toBeVisible();
  await expect(frame.getByRole('tab', { name: /待跟进/ })).toBeVisible();
  await expect(frame.getByRole('tab', { name: /待点评/ })).toBeVisible();
  await expect(frame.getByRole('tab', { name: /待审批/ })).toBeVisible();
  const initialTop = await tasks.evaluate(card => card.getBoundingClientRect().top);
  const reportTop = await report.evaluate(card => card.getBoundingClientRect().top);
  const portrait = frame.locator('.workbench-portrait');
  const portraitGeometry = () => portrait.evaluate(image => {
    const { x, y, width, height } = image.getBoundingClientRect();
    return { x, y, width, height };
  });
  const initialPortrait = await portraitGeometry();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(report).toHaveCount(0);
  const hiddenTop = await tasks.evaluate(card => card.getBoundingClientRect().top);
  expect(hiddenTop).toBeLessThan(initialTop - 60);
  expect(await portraitGeometry()).toEqual(initialPortrait);
  const featuresTop = await features.evaluate(card => card.getBoundingClientRect().top);
  expect(featuresTop).toBeLessThanOrEqual(reportTop + 32);
  expect(featuresTop).toBeLessThan(initialPortrait.y + initialPortrait.height);
  await expect(page.getByRole('link', { name: '独立打开' })).toHaveAttribute('href', /workbenchReport=hidden/);
  if (process.env.SSX_WORKBENCH_SCREENSHOT) {
    await frame.locator('.product-page').screenshot({ path: process.env.SSX_WORKBENCH_SCREENSHOT });
  }
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(report).toBeVisible();
});

test('business data opens from the workbench and supports its dashboard and report previews', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v2');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();

  const entry = page.getByRole('button', { name: '查看经营数据专区' });
  await entry.click();
  await expect(page.getByRole('heading', { name: '经营数据专区', exact: true })).toBeFocused();
  const board = page.getByRole('tabpanel', { name: '看板', exact: true });
  const navigation = page.getByRole('navigation', { name: 'App 顶部导航' });
  const tabs = navigation.getByRole('tablist', { name: '经营数据视图' });
  await expect(navigation).toHaveCSS('height', '44px');
  await expect(tabs).toHaveCSS('border-radius', '4px');
  await expect(tabs.getByRole('tab', { name: '看板', exact: true })).toHaveCSS('height', '40px');
  await expect(tabs.getByRole('tab', { name: '看板', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(board.getByRole('region', { name: '昨日经营概览' })).toContainText('35,575.30');
  const scroll = page.getByRole('main');
  const home = page.locator('.app-home-indicator');
  await expect(home).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const scrollBounds = (await scroll.boundingBox())!;
  const homeBounds = (await home.boundingBox())!;
  const header = page.locator('.app-page-top');
  expect(scrollBounds.y).toBeCloseTo((await header.boundingBox())!.y, 0);
  expect(scrollBounds.y + scrollBounds.height).toBeCloseTo(homeBounds.y + homeBounds.height, 0);
  const fadeOpacity = () => header.evaluate(el => Number(getComputedStyle(el, '::before').opacity));
  expect(await fadeOpacity()).toBe(0);
  await scroll.evaluate(el => { el.scrollTop = 40; });
  await expect.poll(fadeOpacity).toBeCloseTo(0.25, 3);
  await scroll.evaluate(el => { el.scrollTop = 0; });
  await expect.poll(fadeOpacity).toBe(0);
  const trend = board.getByRole('region', { name: '经营趋势' });
  await trend.getByRole('button', { name: '课消', exact: true }).click();
  await expect(trend.getByRole('button', { name: '课消', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const date = trend.getByRole('button', { name: /11月07日 课消/ });
  await date.click();
  await expect(date).toHaveAttribute('aria-pressed', 'true');
  await trend.getByRole('button', { name: '查看明细' }).click();
  const trendDetail = page.getByRole('dialog', { name: '课消趋势明细' });
  await expect(trendDetail).toContainText('18,200.00');
  await page.keyboard.press('Escape');
  await expect(trendDetail).toBeHidden();

  await board.getByRole('button', { name: '全部授权校区' }).click();
  await page.getByRole('dialog', { name: '选择校区' }).getByRole('radio', { name: '中心校区', exact: true }).click();
  await expect(board.getByRole('button', { name: '中心校区' })).toBeVisible();
  await expect(board.getByRole('region', { name: '昨日经营概览' })).toContainText('22,056.69');
  const tabTop = (await tabs.boundingBox())!.y;
  await board.getByRole('region', { name: '班级满班率' }).scrollIntoViewIfNeeded();
  expect((await tabs.boundingBox())!.y).toBeCloseTo(tabTop, 0);
  await expect(header).toHaveAttribute('data-scrolled', 'true');
  await scroll.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const lastContent = (await board.getByRole('region', { name: '班级满班率' }).boundingBox())!;
  const airaButton = page.getByRole('button', { name: 'AIRA', exact: true });
  expect(lastContent.y + lastContent.height).toBeLessThanOrEqual((await airaButton.boundingBox())!.y);

  await tabs.getByRole('tab', { name: '报表', exact: true }).click();
  const reportPanel = page.getByRole('tabpanel', { name: '报表', exact: true });
  await expect(reportPanel.getByRole('region', { name: '报表入口' }).getByRole('button')).toHaveCount(6);
  await reportPanel.getByRole('button', { name: '收费汇总表', exact: true }).click();
  const reportDetail = page.getByRole('dialog', { name: '收费汇总表' });
  await expect(reportDetail).toContainText('22,056.69');
  await page.keyboard.press('Escape');
  await expect(reportDetail).toBeHidden();
  await airaButton.click();
  const aira = page.getByRole('dialog', { name: 'AIRA', exact: true });
  await expect(aira).toBeVisible();
  await aira.getByRole('button', { name: '收起', exact: true }).click();
  await expect(reportPanel).toBeVisible();
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(entry).toBeFocused();
});

test('weekly schedule applies custom and automatic colors in the display settings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  const colorButton = page.getByRole('button', { name: '配色', exact: true });
  const colorSheet = page.getByRole('dialog', { name: '周课表显示设置', exact: true });
  const modeTrigger = colorSheet.getByRole('button', { name: /^配色方式/ });
  const modePick = page.getByRole('dialog', { name: '配色方式', exact: true });
  async function chooseMode(name: string) {
    await modeTrigger.click();
    await expect(modePick).toBeVisible();
    await expect(modePick.getByRole('radio')).toHaveCount(6);
    // 选择弹层里的「按上课状态」等选项也是 16 号字。
    await expect(modePick.locator('.ssx-radio-text').first()).toHaveCSS('font-size', '16px');
    await modePick.getByRole('radio', { name, exact: true }).click();
    await expect(modePick).toHaveCount(0);
    await expect(modeTrigger).toHaveText(name);
  }
  const apply = colorSheet.getByRole('button', { name: '应用', exact: true });
  const preview = colorSheet.getByRole('region', { name: '效果预览' });
  const weekLessons = page.locator('button.schedule-week-lesson');
  // 预览区不再显示「效果预览」标题（只保留无障碍名称），也不出现「恢复默认」。
  await colorButton.click();
  await expect(colorSheet).toBeVisible();
  await expect(preview.locator('.schedule-color-preview-title')).toHaveCount(0);
  await expect(preview.locator('.schedule-color-preview-head')).toHaveCount(0);
  await expect(colorSheet.getByText('效果预览')).toHaveCount(0);
  await expect(preview.locator('.schedule-color-preview-card')).toBeVisible();
  // 设置只对当前老师生效这条提示从标题区移到预览区：在预览卡上方、和预览卡左缘对齐；
  // 小字 12px / 20px、次要浅色文字、整句一行，文字前面带一枚 12px 的 info 小图标。
  const previewHint = preview.locator('.schedule-color-preview-hint');
  await expect(previewHint).toHaveText('设置的效果仅对你生效，不影响其他人，请放心修改！');
  await expect(colorSheet.locator('.sheet-heading .sheet-description')).toHaveCount(0);
  await expect(previewHint).toHaveCSS('font-size', '12px');
  await expect(previewHint).toHaveCSS('line-height', '20px');
  await expect(previewHint).toHaveCSS('color', 'rgb(134, 144, 156)');
  await expect(previewHint).toHaveCSS('text-align', 'start');
  const hintIcon = previewHint.locator('svg use');
  await expect(hintIcon).toHaveAttribute('href', /SSX-info-circle$/);
  await expect(previewHint.locator('svg')).toHaveCSS('font-size', '12px');
  await expect(previewHint.locator('svg')).toHaveCSS('color', 'rgb(134, 144, 156)');
  const hintRow = await previewHint.evaluate(el => {
    const icon = el.querySelector('svg')!.getBoundingClientRect();
    const text = el.querySelector('span')!.getBoundingClientRect();
    const sheet = el.closest('.sheet')!;
    const card = sheet.querySelector('.schedule-color-preview-card')!.getBoundingClientRect();
    const tabs = sheet.querySelector('.schedule-color-tabs')!.getBoundingClientRect();
    const panel = sheet.querySelector('.schedule-color-panel')!.getBoundingClientRect();
    return {
      gap: text.left - icon.right,
      centerGap: Math.abs((icon.top + icon.bottom) / 2 - (text.top + text.bottom) / 2),
      iconLeft: icon.left,
      hintBottom: el.getBoundingClientRect().bottom,
      cardTop: card.top,
      cardLeft: card.left,
      cardRight: card.right,
      tabsLeft: tabs.left,
      tabsRight: tabs.right,
      panelLeft: panel.left,
      panelRight: panel.right,
      singleLine: text.height,
    };
  });
  expect(hintRow.gap).toBeCloseTo(4, 1);
  expect(hintRow.centerGap).toBeLessThan(1);
  expect(hintRow.singleLine).toBeCloseTo(20, 1);
  // 提示贴近预览卡（间距 4px），图标左缘贴预览卡左缘；预览卡左右边缘和下方页签、面板对齐。
  expect(hintRow.cardTop - hintRow.hintBottom).toBeCloseTo(4, 1);
  expect(hintRow.iconLeft).toBeCloseTo(hintRow.cardLeft, 1);
  expect(hintRow.cardLeft).toBeCloseTo(16, 1);
  expect(hintRow.cardLeft).toBeCloseTo(hintRow.tabsLeft, 1);
  expect(hintRow.cardRight).toBeCloseTo(hintRow.tabsRight, 1);
  expect(hintRow.cardLeft).toBeCloseTo(hintRow.panelLeft, 1);
  expect(hintRow.cardRight).toBeCloseTo(hintRow.panelRight, 1);
  expect(hintRow.tabsRight).toBeCloseTo(374, 1);
  // 预览区上下留白：标题底到提示顶 12px，预览卡片底到页签顶 12px。
  const previewGaps = await colorSheet.evaluate(sheet => {
    const box = (selector: string) => sheet.querySelector(selector)!.getBoundingClientRect();
    return {
      top: box('.schedule-color-preview-hint').top - box('.sheet-heading').bottom,
      bottom: box('.schedule-color-tabs').top - box('.schedule-color-preview-card').bottom,
    };
  });
  expect(previewGaps.top).toBeCloseTo(12, 1);
  expect(previewGaps.bottom).toBeCloseTo(12, 1);
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  // 「配色方式」只属于「背景色」页签：切到「标签颜色」「展示信息」时不再显示，切回「背景色」才出现。
  await expect(modeTrigger).toBeVisible();
  await colorSheet.getByRole('tab', { name: '标签颜色' }).click();
  await expect(colorSheet.getByRole('button', { name: /^配色方式/ })).toHaveCount(0);
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  await expect(colorSheet.getByRole('button', { name: /^配色方式/ })).toHaveCount(0);
  await colorSheet.getByRole('tab', { name: '背景色' }).click();
  await expect(modeTrigger).toBeVisible();
  // 「恢复默认」挪到「选择颜色」标题右边：预览标题右边不再有；当前页签有改动时出现（中性灰、不用品牌色、带刷新图标），
  // 点一下只恢复当前页签的操作（背景色 = 配色方式 + 背景色板）。
  await chooseMode('按教学形式');
  await expect(preview.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  const backgroundReset = colorSheet.locator('.schedule-color-swatch-label').getByRole('button', { name: '恢复默认', exact: true });
  await expect(backgroundReset).toBeVisible();
  await expect(backgroundReset.locator('svg use')).toHaveAttribute('href', /SSX-refresh$/);
  await expect(backgroundReset).toHaveCSS('color', 'rgb(78, 89, 105)');
  const resetLayout = await backgroundReset.evaluate(el => {
    const row = el.closest('.schedule-color-swatch-label')!;
    const title = row.querySelector('.schedule-color-section-title')!;
    const box = (node: Element) => node.getBoundingClientRect();
    return {
      rowTop: box(row).top,
      rowBottom: box(row).bottom,
      buttonTop: box(el).top,
      buttonBottom: box(el).bottom,
      gap: box(el).left - box(title).right,
      rowRight: box(row).right,
      buttonRight: box(el).right,
    };
  });
  // 和「选择颜色」标题同一行（都在 32px 标题行内）。靠右对齐。
  expect(resetLayout.buttonTop).toBeGreaterThanOrEqual(resetLayout.rowTop);
  expect(resetLayout.buttonBottom).toBeLessThanOrEqual(resetLayout.rowBottom);
  expect(resetLayout.gap).toBeGreaterThan(0);
  expect(resetLayout.buttonRight).toBeCloseTo(resetLayout.rowRight, 1);
  await backgroundReset.click();
  await expect(modeTrigger).toHaveText('按上课状态');
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-tone', 'tone-a');
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  await colorSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(colorSheet).toHaveCount(0);
  for (const [mode, category, color, swatch, lesson] of [
    ['按上课状态', '未上课', '品红', 'palette-magenta', '未上课'],
    ['按教学形式', '一对多', '碧涛青', 'palette-cyan', '素描基础 · C 班'],
    ['按开课状态', '未开课', '新生绿', 'palette-lime', '少儿水彩 · B 班'],
  ]) {
    await colorButton.click();
    await expect(colorSheet).toBeVisible();
    await expect(page.getByRole('dialog', { name: '周课表配色', exact: true })).toHaveCount(0);
    // 分类 Tab 用公共 Tabs 默认的 48px 高度与 14px 文字；「配色方式」「选择颜色」同为 14px 分组标题，样式一致。
    const tabs = colorSheet.locator('.schedule-color-tabs');
    await expect(tabs).toHaveCSS('height', '48px');
    await expect(tabs.locator('.ssx-tab').first()).toHaveCSS('font-size', '14px');
    const sectionTitles = colorSheet.locator('.schedule-color-section-title');
    await expect(sectionTitles).toHaveCount(2);
    await expect(sectionTitles.first()).toHaveText('配色方式');
    await expect(sectionTitles.last()).toHaveText('选择颜色');
    const titleStyles = await sectionTitles.evaluateAll(els => els.map(el => {
      const cs = getComputedStyle(el);
      return { fontSize: cs.fontSize, color: cs.color, lineHeight: cs.lineHeight };
    }));
    expect(titleStyles[0]).toEqual(titleStyles[1]);
    expect(titleStyles[0].fontSize).toBe('14px');
    // 右边当前配色方式是文字 + 下拉图标（和以前一样），不再是 56px 高、右侧箭头的公共选择行。
    await expect(modeTrigger).toHaveCSS('font-size', '14px');
    await expect(modeTrigger.locator('svg use')).toHaveAttribute('href', /SSX-down$/);
    await chooseMode(mode);
    await expect(colorSheet.locator('.sheet-handle')).toBeVisible();
    await colorSheet.getByRole('button', { name: category, exact: true }).click();
    // 「恢复默认」只放在「选择颜色」标题右边，预览区里不出现。
    await expect(preview.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
    const colorGroup = colorSheet.getByRole('group', { name: '选择颜色' });
    // 「默认」在色板第一格：没单独选过颜色时就是选中态，「默认」两个字直接写在色块里。
    const defaultChip = colorGroup.getByRole('button', { name: '默认', exact: true });
    await expect(colorGroup.getByRole('button').first()).toHaveAccessibleName('默认');
    await expect(defaultChip).toHaveAttribute('aria-pressed', 'true');
    await expect(defaultChip.locator('.schedule-color-swatch-chip .schedule-color-swatch-default-tag')).toHaveText('默认');
    // 色块放大到 34px 高，「默认」文字在色块内部。
    await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('height', '34px');
    await expect(defaultChip.locator('.schedule-color-swatch-default-tag')).toHaveCSS('font-size', '12px');
    // 背景色页签的色块用浅色底 + 左侧 3px 实色条（和课节卡背景一致）；浅底上「默认」文字与选中对勾用深色。
    await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-width', '3px');
    await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-style', 'solid');
    await expect(defaultChip.locator('.schedule-color-swatch-default-tag')).toHaveCSS('color', 'rgb(29, 33, 41)');
    await expect(defaultChip.locator('.schedule-color-swatch-check')).toHaveCSS('color', 'rgb(29, 33, 41)');
    // 默认色块的颜色跟着当前分类的课表默认色走：教学形式一对多 → 仙野绿（绿色）、集体班 → 品牌紫（校管家紫）、一对一 → 活力橙；开课状态未开课 → 中性灰；上课状态未上课 → 品牌主色。
    if (mode === '按教学形式') {
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveAttribute('data-swatch', 'palette-green');
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '仙野绿', exact: true })).toHaveCount(0);
      // 集体班默认品牌紫（校管家紫），去掉重复的「校管家紫」色块，暗夜紫仍在色板里。
      await colorSheet.getByRole('button', { name: '集体班', exact: true }).click();
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveAttribute('data-swatch', 'palette-xiaoguanjiaPurple');
      // 浅色底（校管家紫 100）+ 左侧实色条（校管家紫主色）。
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('background-color', 'rgb(240, 239, 255)');
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-color', 'rgb(117, 104, 255)');
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '校管家紫', exact: true })).toHaveCount(0);
      await expect(colorGroup.getByRole('button', { name: '暗夜紫', exact: true })).toHaveCount(1);
      await colorSheet.getByRole('button', { name: '一对一', exact: true }).click();
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveAttribute('data-swatch', 'palette-orange');
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '活力橙', exact: true })).toHaveCount(0);
      await colorSheet.getByRole('button', { name: '一对多', exact: true }).click();
    } else if (mode === '按开课状态') {
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveAttribute('data-swatch', 'palette-gray');
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '中性灰', exact: true })).toHaveCount(0);
      // 已开课默认品牌紫（校管家紫），去掉重复的「校管家紫」色块。
      await colorSheet.getByRole('button', { name: '已开课', exact: true }).click();
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveAttribute('data-swatch', 'palette-xiaoguanjiaPurple');
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '校管家紫', exact: true })).toHaveCount(0);
      await expect(colorGroup.getByRole('button', { name: '中性灰', exact: true })).toHaveCount(1);
      await colorSheet.getByRole('button', { name: '未开课', exact: true }).click();
    } else {
      // 背景色页签的默认色块：品牌浅底 + 品牌色左侧实色条。
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('background-color', 'rgb(240, 239, 255)');
      await expect(defaultChip.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-color', 'rgb(117, 104, 255)');
      // 未上课的默认色就是校管家紫：色板里去掉重复的「校管家紫」，只保留第一格「默认」。
      await expect(colorGroup.getByRole('button')).toHaveCount(15);
      await expect(colorGroup.getByRole('button', { name: '校管家紫', exact: true })).toHaveCount(0);
    }
    await colorSheet.getByRole('button', { name: color, exact: true }).click();
    await expect(defaultChip).toHaveAttribute('aria-pressed', 'false');
    // 背景色页签选中的色块：浅色底（-fill）+ 左侧实色条（-main），居中显示深色实心圆勾。
    const selectedSwatch = colorSheet.locator('.schedule-color-swatch[aria-pressed="true"]');
    const swatchFamily = swatch.slice('palette-'.length).replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    const paletteColors = await page.evaluate(family => {
      const probe = document.createElement('div');
      probe.style.color = `var(--color-schedule-palette-${family}-fill)`;
      probe.style.backgroundColor = `var(--color-schedule-palette-${family}-main)`;
      document.body.append(probe);
      const resolved = { fill: getComputedStyle(probe).color, main: getComputedStyle(probe).backgroundColor };
      probe.remove();
      return resolved;
    }, swatchFamily);
    await expect(selectedSwatch.locator('.schedule-color-swatch-chip')).toHaveCSS('background-color', paletteColors.fill);
    await expect(selectedSwatch.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-color', paletteColors.main);
    const selectedCheck = selectedSwatch.locator('.schedule-color-swatch-check');
    await expect(selectedCheck).toHaveCSS('color', 'rgb(29, 33, 41)');
    await expect(selectedCheck.locator('use')).toHaveAttribute('href', /SSX-check-circle-fill$/);
    await expect(colorSheet.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', swatch);
    await apply.click();
    await expect(weekLessons.filter({ hasText: lesson }).first()).toHaveAttribute('data-swatch', swatch);
  }

  for (const mode of ['按任课老师', '按课程', '按上课教室']) {
    await colorButton.click();
    await chooseMode(mode);
    await expect(colorSheet.getByRole('group', { name: '选择颜色' })).toHaveCount(0);
    // 随机配色的这几种方式，预览统一用品牌色（品牌浅底 + 品牌色条），不预览随机取到的那一格色板色。
    const previewCard = preview.locator('.schedule-color-preview-card');
    await expect(previewCard).toHaveAttribute('data-tone', 'tone-a');
    await expect(previewCard).not.toHaveAttribute('data-swatch', /./);
    await expect(previewCard).toHaveCSS('background-color', 'rgb(240, 239, 255)');
    await expect(previewCard).toHaveCSS('border-left-color', 'rgb(117, 104, 255)');
    await apply.click();
    // 自动配色用的就是「选择颜色」那组彩色色板（不含中性灰）。
    await expect(colorSheet).toHaveCount(0);
    const swatches = await weekLessons.evaluateAll(cards => cards.map(card => card.getAttribute('data-swatch')));
    expect(swatches.length).toBeGreaterThan(0);
    for (const swatch of swatches) {
      expect(swatch).toMatch(/^palette-/);
      expect(swatch).not.toBe('palette-gray');
    }
  }
  const roomLessons = weekLessons.filter({ hasText: '教室 01' });
  const roomSwatch = await roomLessons.first().getAttribute('data-swatch');
  expect(roomSwatch).toBeTruthy();
  await expect(roomLessons.last()).toHaveAttribute('data-swatch', roomSwatch!);

  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  const footer = colorSheet.locator('.sheet-footer');
  const sync = footer.getByRole('checkbox', { name: '同步到其他课表', exact: true });
  const help = footer.getByRole('button', { name: '同步到其他课表说明', exact: true });
  await expect(footer.getByRole('button', { name: '取消', exact: true })).toHaveCount(0);
  await expect(sync).not.toBeChecked();
  await help.click();
  const syncHelp = page.getByRole('dialog', { name: '同步到其他课表说明', exact: true });
  await expect(syncHelp).toContainText('将配色和展示信息同步到其他课表');
  await expect(syncHelp).toHaveClass(/popover--dark/);
  await page.keyboard.press('Escape');
  await expect(syncHelp).toHaveCount(0);
  await expect(colorSheet).toBeVisible();
  await expect(sync).not.toBeChecked();
  await sync.click();
  await expect(sync).toBeChecked();

  await expect(colorSheet.getByRole('tab', { name: '展示信息' })).toHaveAttribute('aria-selected', 'true');
  // 展示信息页签换成和筛选弹层一样的平铺选项（无勾选图标、一行三个、aria-pressed），不再用 Checkbox。
  const infoGroup = colorSheet.getByRole('group', { name: '勾选展示字段' });
  await expect(infoGroup.getByRole('button')).toHaveCount(6);
  await expect(colorSheet.getByRole('tabpanel').getByRole('checkbox')).toHaveCount(0);
  const infoOption = (name: string) => infoGroup.getByRole('button', { name, exact: true });
  // 左侧标题「勾选展示字段」和「选择颜色」同一个 14px 分组标题样式。
  const infoTitle = colorSheet.locator('.schedule-color-swatch-label .schedule-color-section-title');
  await expect(infoTitle).toHaveText('勾选展示字段');
  await expect(infoTitle).toHaveCSS('font-size', '14px');
  await expect(infoTitle).toHaveCSS('color', 'rgb(78, 89, 105)');
  await infoOption('教室').click();
  await expect(preview).not.toContainText('教室 02');
  // 「配色方式」只在「背景色」页签里，切回背景色页签再换配色方式。
  await colorSheet.getByRole('tab', { name: '背景色' }).click();
  await chooseMode('按上课状态');
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-magenta');
  await colorSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();

  await colorButton.click();
  await expect(sync).not.toBeChecked();
  await expect(modeTrigger).toHaveText('按上课教室');
  await chooseMode('按上课状态');
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-magenta');
  await colorSheet.getByRole('button', { name: '已取消', exact: true }).click();
  await colorSheet.getByRole('button', { name: '活力橙', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-orange');
  // 只改某一个分类时仍可点色板第一格「默认」回到该分类的默认色（整组「恢复默认」在「选择颜色」标题右边，仅当前页签有改动时出现）。
  await colorSheet.getByRole('group', { name: '选择颜色' }).getByRole('button', { name: '默认', exact: true }).click();
  await colorSheet.getByRole('button', { name: '已取消', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-tone', 'tone-neutral');
  await colorSheet.getByRole('button', { name: '未上课', exact: true }).click();
  await colorSheet.getByRole('group', { name: '选择颜色' }).getByRole('button', { name: '默认', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-tone', 'tone-a');

  await chooseMode('按教学形式');
  await colorSheet.getByRole('button', { name: '一对多', exact: true }).click();
  await colorSheet.getByRole('group', { name: '选择颜色' }).getByRole('button', { name: '默认', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-green');
  await chooseMode('按开课状态');
  await colorSheet.getByRole('button', { name: '未开课', exact: true }).click();
  await colorSheet.getByRole('group', { name: '选择颜色' }).getByRole('button', { name: '默认', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-gray');
  await colorSheet.getByRole('button', { name: '已开课', exact: true }).click();
  await expect(preview.locator('.schedule-color-preview-card')).toHaveAttribute('data-swatch', 'palette-xiaoguanjiaPurple');
  await chooseMode('按任课老师');
  await expect(colorSheet.getByRole('group', { name: '选择颜色' })).toHaveCount(0);

  await chooseMode('按上课状态');
  await apply.click();
  await expect(weekLessons.filter({ hasText: '未上课' }).first()).toHaveAttribute('data-tone', 'tone-a');
  await expect(weekLessons.filter({ hasText: '未上课' }).first().locator('b')).toBeVisible();

  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  await expect(infoOption('教室')).toHaveAttribute('aria-pressed', 'true');
  // 展示信息选项和筛选弹层的平铺选项一样：没有勾选图标、一行三个、间距 10px、40px 高、8px 圆角、14px / 22px 文字；
  // 选中项品牌浅底 + 品牌色边框和文字，未选中中性浅底（fill-neutral）+ 次要文字、透明边框。
  const optionsGrid = colorSheet.locator('.schedule-color-options');
  await expect(optionsGrid).toHaveCSS('gap', '10px');
  // 「勾选展示字段」标题上下边距保持一致：上方（面板顶到标题行顶）与下方（标题行底到选项顶）各 12px，
  // 标题文字到上下方也各 18px；和「选择颜色」标题到色块的距离（8 + 3 = 11px）基本一致。
  const infoGap = await colorSheet.evaluate(sheet => {
    const panel = sheet.querySelector('.schedule-color-options')!.closest('.schedule-color-panel')!;
    const row = panel.querySelector('.schedule-color-swatch-label')!;
    const title = row.querySelector('.schedule-color-section-title')!;
    const first = sheet.querySelector('.schedule-color-options .sheet-choice-option')!;
    const box = (node: Element) => node.getBoundingClientRect();
    return {
      aboveRow: box(row).top - box(panel).top,
      belowRow: box(first).top - box(row).bottom,
      aboveTitle: box(title).top - box(panel).top,
      belowTitle: box(first).top - box(title).bottom,
    };
  });
  expect(infoGap.aboveRow).toBeCloseTo(12, 1);
  expect(infoGap.belowRow).toBeCloseTo(12, 1);
  expect(infoGap.aboveTitle).toBeCloseTo(18, 1);
  expect(infoGap.belowTitle).toBeCloseTo(18, 1);
  const optionLayout = await optionsGrid.evaluate(grid => {
    const boxes = [...grid.querySelectorAll<HTMLElement>('.sheet-choice-option')].map(node => {
      const cs = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return {
        text: node.textContent,
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: rect.width,
        height: rect.height,
        borderWidth: cs.borderTopWidth,
        radius: cs.borderTopLeftRadius,
        background: cs.backgroundColor,
        borderColor: cs.borderTopColor,
        color: cs.color,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        iconCount: node.querySelectorAll('svg').length,
        pressed: node.getAttribute('aria-pressed') === 'true',
      };
    });
    return boxes;
  });
  expect(optionLayout).toHaveLength(6);
  // 选项顺序：上排「班级 / 任课老师 / 教室」，下排「学员 / 校区 / 学管师」。
  expect(optionLayout.map(box => box.text)).toEqual(['班级', '任课老师', '教室', '学员', '校区', '学管师']);
  for (const box of optionLayout) {
    expect(box.width).toBeCloseTo(112.67, 1);
    expect(box.height).toBeCloseTo(40, 0);
    expect(box.borderWidth).toBe('1px');
    expect(box.radius).toBe('8px');
    expect(box.fontSize).toBe('14px');
    expect(box.lineHeight).toBe('22px');
    expect(box.iconCount).toBe(0);
  }
  // 一行三个：前三个同一行，第一行 y 相同、第二行 y 比第一行大 50（40 高 + 10 间距）。
  expect(new Set(optionLayout.slice(0, 3).map(box => box.top)).size).toBe(1);
  expect(new Set(optionLayout.slice(3).map(box => box.top)).size).toBe(1);
  expect(optionLayout[3].top - optionLayout[0].top).toBe(50);
  // 三列左缘对齐内容区 16 / 139 / 261（112.67 宽 + 10 gap），第三列右缘贴 374。
  expect(optionLayout[0].left).toBe(16);
  expect(optionLayout[2].left + optionLayout[2].width).toBeCloseTo(374, 0);
  const checkedOption = optionLayout.find(box => box.pressed)!;
  const uncheckedOption = optionLayout.find(box => !box.pressed)!;
  expect(checkedOption).toMatchObject({ background: 'rgb(240, 239, 255)', borderColor: 'rgb(221, 217, 255)', color: 'rgb(117, 104, 255)' });
  expect(uncheckedOption.background).toBe('rgb(242, 243, 245)');
  expect(uncheckedOption.borderColor).toBe('rgba(0, 0, 0, 0)');
  expect(uncheckedOption.color).toBe('rgb(78, 89, 105)');
  await expect(infoOption('教室')).toHaveCSS('border-top-color', 'rgb(221, 217, 255)');
  await expect(infoOption('校区')).toHaveCSS('background-color', 'rgb(242, 243, 245)');
  for (const [label, sample] of [
    ['校区', '城东校区'],
    ['学员', '2 个学员'],
    ['学管师', '学管师 吴老师'],
  ]) {
    await infoOption(label).click();
    await expect(preview).toContainText(sample);
  }
  for (const [label, sample] of [['班级', '创意美术'], ['教室', '教室 02'], ['任课老师', '李老师']]) {
    await infoOption(label).click();
    await expect(preview).not.toContainText(sample);
  }
  await apply.click();
  const lessonWithInfo = weekLessons.filter({ hasText: '08:30–09:20' }).first();
  await expect(lessonWithInfo.locator('strong')).toHaveCount(0);
  await expect(lessonWithInfo.locator('[data-field="room"], [data-field="instructor"]')).toHaveCount(0);
  await expect(lessonWithInfo.locator('[data-field="campus"]')).toHaveText('城东校区');
  await expect(lessonWithInfo.locator('[data-field="students"]')).toHaveText('6 个学员');
  await expect(lessonWithInfo.locator('[data-field="advisor"]')).toHaveText('学管师 吴老师');
  // 周课表卡片内信息顺序固定为 校区 → 教室 → 任课老师 → 学管师 → 学员（教室紧跟校区下面）。
  // 当前只展示 校区 / 学员 / 学管师，顺序应是 校区、学管师、学员。
  const infoFieldOrder = await weekLessons.first().evaluate(card => [...card.querySelectorAll('.schedule-week-detail')].map(node => node.getAttribute('data-field')));
  expect(infoFieldOrder).toEqual(['campus', 'advisor', 'students']);
  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  await infoOption('班级').click();
  await infoOption('教室').click();
  await infoOption('任课老师').click();
  await apply.click();
  const allInfoFields = await lessonWithInfo.evaluate(card => [...card.querySelectorAll('.schedule-week-detail')].map(node => node.getAttribute('data-field')));
  expect(allInfoFields).toEqual(['campus', 'room', 'instructor', 'advisor', 'students']);
  // 教室紧跟在「校区」下面（各自一行，不并到同一行）。
  const roomBelowCampus = await lessonWithInfo.evaluate(card => {
    const campus = card.querySelector('[data-field="campus"]')!.getBoundingClientRect();
    const room = card.querySelector('[data-field="room"]')!.getBoundingClientRect();
    return { sameLine: Math.abs(room.top - campus.top) < 1, below: room.top > campus.bottom - 1 };
  });
  expect(roomBelowCampus).toEqual({ sameLine: false, below: true });
  // 切回只展示 校区 / 学员 / 学管师，继续后面的用例。
  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  await infoOption('班级').click();
  await infoOption('教室').click();
  await infoOption('任课老师').click();
  await apply.click();

  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '标签颜色' }).click();
  const previewLabel = preview.locator('.schedule-week-status');
  // 标签颜色页的色板同样第一格是「默认」且默认选中。
  const labelGroup = colorSheet.getByRole('group', { name: '选择颜色' });
  const labelDefault = labelGroup.getByRole('button', { name: '默认', exact: true });
  await expect(labelDefault).toHaveAttribute('aria-pressed', 'true');
  // 未上课的默认标签色是校管家紫，去掉重复的「校管家紫」色块。
  await expect(labelGroup.getByRole('button', { name: '校管家紫', exact: true })).toHaveCount(0);
  await colorSheet.getByRole('button', { name: '已上课', exact: true }).click();
  await expect(previewLabel).toHaveText('已上课');
  await expect(labelDefault).toHaveAttribute('aria-pressed', 'true');
  // 已上课 / 已取消的默认是中性灰，去掉重复的「中性灰」色块，保留「校管家紫」。
  await expect(labelGroup.getByRole('button', { name: '中性灰', exact: true })).toHaveCount(0);
  await expect(labelGroup.getByRole('button', { name: '校管家紫', exact: true })).toHaveCount(1);
  // 标签颜色页签的色块保持实色（中性灰填充）、没有左侧色条；「默认」文字与选中对勾用白色。
  await expect(labelDefault.locator('.schedule-color-swatch-chip')).toHaveCSS('background-color', 'rgb(134, 144, 156)');
  await expect(labelDefault.locator('.schedule-color-swatch-chip')).toHaveCSS('border-left-width', '0px');
  await expect(labelDefault.locator('.schedule-color-swatch-default-tag')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(labelDefault.locator('.schedule-color-swatch-check')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await colorSheet.getByRole('button', { name: '活力橙', exact: true }).click();
  await expect(previewLabel).toHaveClass(/ssx-tag/);
  // 标签统一白底，选的颜色只改文字颜色。
  await expect(previewLabel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(previewLabel).toHaveCSS('color', 'rgb(255, 125, 0)');
  await expect(labelDefault).toHaveAttribute('aria-pressed', 'false');
  await expect(colorSheet.locator('.schedule-color-swatch[aria-pressed="true"] .schedule-color-swatch-check')).toHaveCSS('color', 'rgb(255, 255, 255)');
  // 点「默认」回到默认标签色（已上课是中性灰文字），再选回活力橙继续后面的断言。
  await labelDefault.click();
  await expect(labelDefault).toHaveAttribute('aria-pressed', 'true');
  await expect(previewLabel).toHaveCSS('color', 'rgb(134, 144, 156)');
  await colorSheet.getByRole('button', { name: '活力橙', exact: true }).click();
  await expect(previewLabel).toHaveCSS('color', 'rgb(255, 125, 0)');
  // 周课表状态标签白底彩字：默认未上课品牌紫文字、已上课 / 已取消中性灰文字。
  const upcomingLabel = weekLessons.filter({ hasText: '未上课' }).first().locator('.schedule-week-status');
  await expect(upcomingLabel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(upcomingLabel).toHaveCSS('color', 'rgb(117, 104, 255)');
  const finishedLabel = weekLessons.filter({ hasText: '已上课' }).first().locator('.schedule-week-status');
  await expect(finishedLabel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(finishedLabel).toHaveCSS('color', 'rgb(134, 144, 156)');
  const labelColor = await previewLabel.evaluate(label => getComputedStyle(label).color);
  await apply.click();
  const finishedCard = weekLessons.filter({ hasText: '已上课' }).first();
  await expect(finishedCard).toHaveAttribute('data-tone', 'tone-neutral');
  await expect(finishedCard.locator('.schedule-week-status')).toHaveCSS('color', labelColor);
  await expect(finishedCard.locator('.schedule-week-status')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(upcomingLabel).toHaveCSS('color', 'rgb(117, 104, 255)');

  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '标签颜色' }).click();
  await colorSheet.getByRole('button', { name: '已上课', exact: true }).click();
  await colorSheet.getByRole('group', { name: '选择颜色' }).getByRole('button', { name: '默认', exact: true }).click();
  await expect(previewLabel).toHaveCSS('color', 'rgb(134, 144, 156)');
  await apply.click();
  await expect(finishedCard.locator('.schedule-week-status')).toHaveCSS('color', 'rgb(134, 144, 156)');

  // 「恢复默认」只恢复当前页签下的操作：标签颜色页签只清标签色、不动背景色与展示信息；展示信息页签只还原展示项。
  await colorButton.click();
  await colorSheet.getByRole('tab', { name: '标签颜色' }).click();
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  await colorSheet.getByRole('button', { name: '已上课', exact: true }).click();
  await colorSheet.getByRole('button', { name: '活力橙', exact: true }).click();
  const labelReset = colorSheet.locator('.schedule-color-swatch-label').getByRole('button', { name: '恢复默认', exact: true });
  await expect(labelReset).toBeVisible();
  await labelReset.click();
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  await expect(labelDefault).toHaveAttribute('aria-pressed', 'true');
  await expect(previewLabel).toHaveCSS('color', 'rgb(134, 144, 156)');
  await colorSheet.getByRole('tab', { name: '展示信息' }).click();
  // 展示信息仍是之前应用的非默认组合（校区 / 学员 / 学管师），标签颜色页签的「恢复默认」没有动到它。
  await expect(infoOption('校区')).toHaveAttribute('aria-pressed', 'true');
  await expect(infoOption('教室')).toHaveAttribute('aria-pressed', 'false');
  // 展示信息页签左侧同样是「勾选展示字段」标题，「恢复默认」放在标题右边（和「选择颜色」标题行一致）。
  const infoReset = colorSheet.locator('.schedule-color-swatch-label').getByRole('button', { name: '恢复默认', exact: true });
  await expect(infoReset).toBeVisible();
  const infoResetLayout = await infoReset.evaluate(el => {
    const row = el.closest('.schedule-color-swatch-label')!;
    const title = row.querySelector('.schedule-color-section-title')!;
    return {
      title: title.textContent,
      gap: el.getBoundingClientRect().left - title.getBoundingClientRect().right,
      rowRight: row.getBoundingClientRect().right,
      buttonRight: el.getBoundingClientRect().right,
    };
  });
  expect(infoResetLayout.title).toBe('勾选展示字段');
  expect(infoResetLayout.gap).toBeGreaterThan(0);
  expect(infoResetLayout.buttonRight).toBeCloseTo(infoResetLayout.rowRight, 1);
  await infoReset.click();
  await expect(infoOption('校区')).toHaveAttribute('aria-pressed', 'false');
  await expect(infoOption('教室')).toHaveAttribute('aria-pressed', 'true');
  await expect(infoOption('任课老师')).toHaveAttribute('aria-pressed', 'true');
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
  // 展示信息的「恢复默认」也没有影响背景色页签的设置（背景色保持已应用的默认状态）。
  await colorSheet.getByRole('tab', { name: '背景色' }).click();
  await expect(modeTrigger).toHaveText('按上课状态');
  await expect(colorSheet.getByRole('button', { name: '恢复默认', exact: true })).toHaveCount(0);
});

test('schedule navigation title and date dropdowns use neutral text', async ({ page }) => {
  // 这条用例串了很多页面切换，加上进出场动画后 30s 的默认超时不够用。
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  const features = page.getByRole('region', { name: '教学', exact: true });
  const back = page.getByRole('button', { name: '返回工作台', exact: true });
  await features.getByRole('button', { name: '课表', exact: true }).click();
  const bodyColor = await page.locator('.app-page').evaluate(el => getComputedStyle(el).color);
  const subtleColor = await page.locator('.schedule-top-tools .icon-button').first().evaluate(el => getComputedStyle(el).color);
  await expect(page.getByRole('button', { name: '切换课表范围：我的课表', exact: true })).toHaveCSS('color', bodyColor);
  await expect(page.getByRole('button', { name: '选择月份', exact: true })).toHaveCSS('color', subtleColor);
  const dateRow = page.locator('.schedule-period-nav');
  await expect(dateRow.getByText('共 17 节课', { exact: true })).toBeVisible();
  const scheduleTools = page.locator('.schedule-top-tools');
  const returnToToday = scheduleTools.getByRole('button', { name: '回到今天', exact: true });
  await expect(returnToToday).toHaveCount(0);
  await page.getByRole('grid', { name: '本周日期' }).getByRole('button', { name: /^24/ }).click();
  await expect(returnToToday).toBeVisible();
  // 日程只混在「今日」，切到别的日期就没有了。
  await expect(page.locator('.schedule-card--event')).toHaveCount(0);
  await returnToToday.click();
  await expect(returnToToday).toHaveCount(0);
  const daySchedule = page.getByRole('region', { name: '当天课程安排', exact: true });
  await expect(daySchedule.getByRole('heading')).toHaveText('2026-11-25 周三 · 今天（共5节课）');
  const firstLesson = daySchedule.getByRole('listitem').first();
  await expect(firstLesson.locator('.schedule-course-time')).toHaveText('08:30');
  const canceledAccent = await daySchedule.locator('.schedule-card[data-phase="canceled"] .schedule-course-info').first()
    .evaluate(info => getComputedStyle(info).borderInlineStartColor);
  await expect(firstLesson.locator('.schedule-course-info')).toHaveCSS('border-inline-start-color', canceledAccent);
  await expect(firstLesson.locator('.schedule-course-name')).toHaveCSS('color', bodyColor);
  await expect(firstLesson.locator('.schedule-course-duration')).toBeHidden();
  // 今日列表按时间混排一条日程：时间和排课一样落在左侧时间位，并按 14:00 排在 13:00 与 14:30 之间。
  const dayEvent = daySchedule.locator('.schedule-card--event');
  await expect(dayEvent).toHaveCount(1);
  await expect(daySchedule.getByRole('listitem').nth(4)).toHaveClass(/schedule-card--event/);
  await expect(dayEvent.locator('.schedule-course-time')).toHaveText('14:00');
  await expect(dayEvent.locator('.schedule-course-name')).toHaveText('公开课');
  await expect(dayEvent.locator('.schedule-course-desc')).toHaveText('李老师 · 校区名称');
  await expect(dayEvent.locator('.ssx-tag')).toHaveText('日程');
  const eventAccent = await dayEvent.locator('.ssx-tag').evaluate(tag => getComputedStyle(tag).color);
  await expect(dayEvent.locator('.schedule-course-info')).toHaveCSS('border-inline-start-color', eventAccent);
  // 时间位的字号与课程卡一致，不像小字附注那样缩水。
  await expect(dayEvent.locator('.schedule-course-time')).toHaveCSS('font-size', '18px');

  // 日程也能点开详情：只有「是什么 / 什么时候 / 在哪个校区」，没有名单、没有底部操作。
  await dayEvent.locator('.schedule-course-detail').click();
  const eventDetail = page.getByRole('dialog', { name: '日程详情', exact: true });
  await expect(eventDetail).toBeVisible();
  await expect(eventDetail.getByRole('heading', { name: '公开课', exact: true })).toBeVisible();
  await expect(eventDetail).toContainText('2026-11-25 周三 · 今天 · 14:00–15:00');
  const eventMeta = eventDetail.locator('.schedule-detail-meta');
  // 灰底一行并排：图标 + 老师，图标 + 校区。日程是什么不再重复（标题已经有了），也没有教室。
  const eventMetaRows = eventMeta.locator('.schedule-detail-meta-row');
  await expect(eventMetaRows).toHaveCount(2);
  await expect(eventMetaRows.nth(0)).toHaveText('李老师');
  await expect(eventMetaRows.nth(1)).toHaveText('校区名称');
  await expect(eventMeta.locator('svg')).toHaveCount(2);
  await expect(eventDetail.getByRole('list', { name: '上课学员名单' })).toHaveCount(0);
  await expect(eventDetail.locator('.sheet-footer')).toHaveCount(0);
  await eventDetail.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(eventDetail).toHaveCount(0);
  const lessonSubtitle = firstLesson.locator('.schedule-course-desc');
  // 我的课表和全部课表都带任课老师，副标题形态一致。
  await expect(lessonSubtitle).toHaveText('李老师 · 教室 01');
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  const scopePicker = page.getByRole('dialog', { name: '课表场景', exact: true });
  await scopePicker.getByRole('radio', { name: '全部课表', exact: true }).click();
  await expect(lessonSubtitle).toHaveText('李老师 · 教室 01');
  await page.getByRole('button', { name: '切换课表范围：全部课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();
  await expect(lessonSubtitle).toHaveText('李老师 · 教室 01');
  await firstLesson.getByRole('button', { name: /进入点名/ }).click();
  await expect(page.getByRole('main', { name: '少儿水彩 · A 班', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await firstLesson.locator('.schedule-course-detail').click();
  const dayDetails = page.locator('.schedule-detail-page');
  await expect(dayDetails).toBeVisible();
  await expect(dayDetails.locator('.schedule-detail-footer')).toHaveCSS('padding-top', '8px');
  await expect(dayDetails.getByRole('heading', { name: '少儿水彩 · A 班', exact: true })).toBeVisible();
  await expect(dayDetails).toContainText('08:30–09:20');
  const dayStudents = dayDetails.getByRole('list', { name: '上课学员名单' });
  await expect(dayDetails.getByRole('heading', { name: /^出勤 6\/6/ })).toBeVisible();
  await expect(dayStudents.getByText('出勤', { exact: true })).toHaveCount(6);
  await expect(dayStudents.getByRole('listitem')).toHaveCount(6);
  await expect(dayStudents.locator('.ssx-avatar')).toHaveCount(6);
  const studentWithPhoto = dayStudents.getByRole('listitem').filter({ hasText: '陈小宇' });
  await expect(studentWithPhoto.locator('img')).toHaveAttribute('src', /mock\/students\/avatar-01\.png$/);
  await expect.poll(() => studentWithPhoto.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBe(80);
  await expect(dayStudents.locator('.ssx-avatar > img')).toHaveCount(6);
  await dayDetails.getByRole('button', { name: '返回', exact: true }).click();
  await daySchedule.getByRole('button', { name: /素描基础 · C 班.*已上课/ }).click();
  await expect(dayDetails.getByRole('heading', { name: /^出勤 5\/8/ })).toBeVisible();
  await expect(dayStudents.getByText('出勤', { exact: true })).toHaveCount(5);
  await expect(dayStudents.getByText('缺勤', { exact: true })).toHaveCount(3);
  await dayDetails.getByRole('button', { name: '返回', exact: true }).click();
  await daySchedule.getByRole('button', { name: /创意手工 · A 班.*未上课/ }).click();
  await expect(dayDetails.getByRole('button', { name: '点名', exact: true })).toBeVisible();
  await expect(dayDetails.getByRole('button', { name: '修改点名', exact: true })).toHaveCount(0);
  await expect(dayDetails.getByRole('button', { name: '撤销上课', exact: true })).toHaveCount(0);
  await expect(dayDetails.getByRole('heading', { name: /上课学员/ })).toBeVisible();
  await expect(dayStudents.locator('.ssx-avatar > img')).toHaveCount(5);
  await expect(dayStudents.getByRole('listitem').nth(4)).toContainText('陈小宇');
  await expect(dayStudents.getByRole('listitem').nth(4).locator('img')).toBeVisible();
  await expect(dayStudents.getByRole('listitem').nth(5).locator('.ssx-avatar')).toHaveText('宋');
  await dayDetails.getByRole('button', { name: '返回', exact: true }).click();
  // 取消不是删：这节仍留在当天列表里，整条转成灰色「已取消」——它本身就是「这节没上成」的记录。
  await daySchedule.getByRole('button', { name: /创意手工 · A 班.*未上课/ }).click();
  await dayDetails.getByRole('button', { name: '更多', exact: true }).click();
  const dayOperations = page.getByRole('menu', { name: '排课操作', exact: true });
  await dayOperations.getByRole('menuitem', { name: '取消排课', exact: true }).click();
  await expect(page.getByText('已取消排课', { exact: true })).toBeVisible();
  await expect(dayDetails).toHaveCount(0);
  await expect(daySchedule.getByRole('button', { name: /创意手工 · A 班.*已取消/ })).toBeVisible();
  await daySchedule.getByRole('button', { name: /语文提升班.*已取消/ }).click();
  const canceledActions = dayDetails.locator('.schedule-detail-footer').getByRole('button');
  await expect(dayDetails.locator('.schedule-detail-footer')).toHaveCSS('padding-top', '8px');
  await expect(canceledActions).toHaveCount(1);
  await expect(canceledActions).toHaveText('删除排课');
  await expect(canceledActions).toHaveClass(/button--danger/);
  await expect(dayDetails.getByRole('button', { name: /^(添加|移出)学员$/ })).toHaveCount(0);
  // 删除是真删：点了这节课就从当天列表消失，详情也不留在那儿看一节已经不在的课。
  await canceledActions.click();
  await expect(page.getByText('已删除排课', { exact: true })).toBeVisible();
  await expect(dayDetails).toHaveCount(0);
  await expect(daySchedule.getByRole('button', { name: /语文提升班/ })).toHaveCount(0);
  await expect(daySchedule.getByRole('heading')).toHaveText('2026-11-25 周三 · 今天（共4节课）');
  await expect(daySchedule.getByRole('button', { name: '新增排课…', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '周', exact: true }).click();
  const weekDropdown = dateRow.getByRole('button', { name: '选择周', exact: true });
  await expect(weekDropdown).toHaveCSS('color', subtleColor);
  await expect(dateRow.getByRole('button')).toHaveCount(1);
  await weekDropdown.click();
  const weekPicker = page.getByRole('dialog', { name: '选择周', exact: true });
  // 周选择复用公共日历：日期按钮用 ISO 命名，点任意一天选中整周。
  await weekPicker.getByRole('button', { name: '2026-11-18', exact: true }).click();
  await weekPicker.getByRole('button', { name: '确定', exact: true }).click();
  await expect(weekDropdown).toHaveText('11-16 至 11-22');
  await returnToToday.click();
  await expect(weekDropdown).toHaveText('11-23 至 11-29');
  await expect(returnToToday).toHaveCount(0);

  let scopeLabel = '我的课表';
  for (const nextScope of ['老师课表', '教室课表']) {
    await page.getByRole('button', { name: `切换课表范围：${scopeLabel}`, exact: true }).click();
    await scopePicker.getByRole('radio', { name: nextScope, exact: true }).click();
    scopeLabel = nextScope;
    await weekDropdown.click();
    const currentWeek = weekPicker.getByRole('button', { name: '回到本周', exact: true });
    await expect(currentWeek).toHaveCount(0);
    await weekPicker.getByRole('button', { name: '2026-11-18', exact: true }).click();
    await expect(currentWeek).toBeVisible();
    await weekPicker.getByRole('button', { name: '确定', exact: true }).click();
    await expect(weekDropdown).toHaveText('11-16 至 11-22');
    await weekDropdown.click();
    await currentWeek.click();
    await expect(currentWeek).toHaveCount(0);
    await weekPicker.getByRole('button', { name: '确定', exact: true }).click();
    await expect(weekDropdown).toHaveText('11-23 至 11-29');
  }
  await page.getByRole('button', { name: `切换课表范围：${scopeLabel}`, exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();

  const colorButton = scheduleTools.getByRole('button', { name: '配色', exact: true });
  const lookupButton = scheduleTools.getByRole('button', { name: '查忙闲', exact: true });
  await expect(colorButton).toHaveText('');
  await expect(lookupButton).toHaveText('');
  await lookupButton.click();
  const busyMain = page.getByRole('main', { name: '查老师忙闲', exact: true });
  await expect(busyMain).toBeVisible();
  const liTeacherBtn = busyMain.getByRole('button', { name: '李老师', exact: true });
  await expect(liTeacherBtn).toHaveAttribute('aria-expanded', 'true');
  await expect(busyMain.getByText('08:00')).toBeVisible();
  // 忙 / 部分忙 状态标签带浅底色胶囊（危险红底 + 红字 / 警示橙底 + 橙字，高 18px、圆角 4px），
  // 和详情弹层里的状态标签同一套语义色；「闲」保持纯文字无底色。
  const busyChip = busyMain.locator('.schedule-busy-status[data-tone="busy"]').first();
  const partialChip = busyMain.locator('.schedule-busy-status[data-tone="partial"]').first();
  await expect(busyChip).toHaveText('忙');
  await expect(busyChip).toHaveCSS('background-color', 'rgb(255, 236, 232)');
  await expect(busyChip).toHaveCSS('color', 'rgb(245, 63, 63)');
  await expect(busyChip).toHaveCSS('height', '18px');
  await expect(busyChip).toHaveCSS('border-radius', '4px');
  await expect(busyChip).toHaveCSS('padding-left', '6px');
  await expect(busyChip).toHaveCSS('padding-right', '6px');
  await expect(partialChip).toHaveText('部分忙');
  await expect(partialChip).toHaveCSS('background-color', 'rgb(255, 247, 232)');
  await expect(partialChip).toHaveCSS('color', 'rgb(255, 125, 0)');
  await expect(partialChip).toHaveCSS('height', '18px');
  await expect(partialChip).toHaveCSS('border-radius', '4px');
  await expect(busyMain.locator('.schedule-busy-status[data-tone="free"]').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  // 进度条只在忙闲详情弹层里，外面的忙闲格子本身不加。
  await expect(busyMain.locator('.schedule-busy-cell .schedule-busy-progress')).toHaveCount(0);
  // 点击「部分忙」打开详情底部弹窗
  const partialBtn = busyMain.getByRole('button', { name: '李老师 2026-11-25 08:00–10:00 部分忙，查看详情', exact: true });
  await partialBtn.click();
  const busyDetailSheet = page.getByRole('dialog', { name: '李老师 · 忙闲详情', exact: true });
  await expect(busyDetailSheet).toBeVisible();
  await expect(busyDetailSheet).toContainText('少儿水彩 · A 班');
  // 详情卡片沿用当天课表条目的排法：左边一列上下两行起止时间（起点 08:30 用 18px / 24px 主文字色 500 字重，
  // 终点 09:20 用 12px / 16px 最弱文字色），右边内容块左侧一条 2px 竖色杠 + 12px 内边距，
  // 第一行班级名（16px / 22px 单行省略）、第二行「任课 / 助教 · 校区 · 教室」（12px / 20px 次要文字色）。
  const detailCard = busyDetailSheet.locator('.schedule-busy-detail-item').first();
  const detailStart = detailCard.locator('.schedule-busy-detail-time');
  const detailEnd = detailCard.locator('.schedule-busy-detail-end');
  const detailInfo = detailCard.locator('.schedule-busy-detail-info');
  const detailTitle = detailCard.locator('.schedule-busy-detail-title');
  const detailSub = detailCard.locator('.schedule-busy-detail-sub');
  await expect(detailStart).toHaveText('08:30');
  await expect(detailEnd).toHaveText('09:20');
  await expect(detailStart).toHaveCSS('font-size', '18px');
  await expect(detailStart).toHaveCSS('line-height', '24px');
  await expect(detailStart).toHaveCSS('font-weight', '500');
  await expect(detailStart).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(detailEnd).toHaveCSS('font-size', '12px');
  await expect(detailEnd).toHaveCSS('line-height', '16px');
  await expect(detailEnd).toHaveCSS('color', 'rgb(134, 144, 156)');
  await expect(detailTitle).toHaveText('少儿水彩 · A 班');
  await expect(detailTitle).toHaveCSS('font-size', '16px');
  await expect(detailTitle).toHaveCSS('line-height', '22px');
  await expect(detailTitle).toHaveCSS('font-weight', '500');
  await expect(detailTitle).toHaveCSS('white-space', 'nowrap');
  await expect(detailTitle).toHaveCSS('text-overflow', 'ellipsis');
  await expect(detailInfo).toHaveCSS('border-inline-start-width', '2px');
  await expect(detailInfo).toHaveCSS('padding-inline-start', '12px');
  await expect(detailSub.locator('span')).toHaveText(['任课', '·', '城东校区', '·', '教室 01']);
  await expect(detailSub).toHaveCSS('font-size', '12px');
  await expect(detailSub).toHaveCSS('line-height', '20px');
  await expect(detailSub).toHaveCSS('color', 'rgb(78, 89, 105)');
  const detailCardLayout = await detailCard.evaluate(el => {
    const box = (selector: string) => {
      const node = el.querySelector(selector) as HTMLElement;
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height, left: rect.left, right: rect.right, display: style.display, wrap: style.flexWrap, borderLeft: style.borderInlineStartWidth || style.borderLeftWidth, borderLeftColor: style.borderInlineStartColor || style.borderLeftColor };
    };
    const item = el.getBoundingClientRect();
    return { item, timing: box('.schedule-busy-detail-timing'), start: box('.schedule-busy-detail-time'), end: box('.schedule-busy-detail-end'), info: box('.schedule-busy-detail-info'), title: box('.schedule-busy-detail-title'), sub: box('.schedule-busy-detail-sub'), cardDisplay: getComputedStyle(el).display, cardColumns: getComputedStyle(el).gridTemplateColumns, cardGap: parseFloat(getComputedStyle(el).gap) };
  });
  // 卡片改成两列网格：左列 46px 时间栏、间距 8px，右边内容块撑满剩余宽度。
  expect(detailCardLayout.cardDisplay).toBe('grid');
  expect(detailCardLayout.timing.width).toBeCloseTo(46, 1);
  expect(detailCardLayout.cardGap).toBeCloseTo(8, 1);
  expect(detailCardLayout.info.left - detailCardLayout.timing.right).toBeCloseTo(8, 1);
  expect(detailCardLayout.info.right).toBeCloseTo(detailCardLayout.item.right - 13, 1);
  expect(detailCardLayout.timing.top).toBeCloseTo(detailCardLayout.item.top + 11, 1);
  expect(detailCardLayout.timing.left).toBeCloseTo(detailCardLayout.item.left + 13, 1);
  // 左列上下两行时间：起点在上、终点在下，间距 2px。
  expect(detailCardLayout.end.top - detailCardLayout.start.bottom).toBeCloseTo(2, 1);
  // 右边内容块：竖色杠占 2px，班级名与第二行从竖杠右侧 12px 开始；班级名在上、第二行在其下 2px。
  expect(detailCardLayout.info.borderLeft).toBe('2px');
  expect(detailCardLayout.info.borderLeftColor).toBe('rgb(117, 104, 255)');
  expect(detailCardLayout.title.left).toBeCloseTo(detailCardLayout.info.left + 14, 1);
  expect(detailCardLayout.sub.left).toBeCloseTo(detailCardLayout.title.left, 1);
  expect(detailCardLayout.info.top).toBeCloseTo(detailCardLayout.item.top + 11, 1);
  expect(detailCardLayout.sub.top).toBeCloseTo(detailCardLayout.title.bottom + 2, 1);
  expect(detailCardLayout.info.height).toBeGreaterThanOrEqual(42);
  expect(detailCardLayout.info.bottom).toBeLessThanOrEqual(detailCardLayout.item.bottom - 11 + 0.5);
  expect(detailCardLayout.sub.wrap).toBe('wrap');
  // 班级名单行不换行：第二张卡片的班级名很长（「阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班」），
  // 仍然只占一行（16px 字号、22px 行高），在右侧剩余宽度里省略号截断，不会把左侧时间挤走。
  const longTitleCard = busyDetailSheet.locator('.schedule-busy-detail-item').nth(1);
  const longTitle = longTitleCard.locator('.schedule-busy-detail-title');
  await expect(longTitle).toHaveText('阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班');
  await expect(longTitle).toHaveCSS('white-space', 'nowrap');
  await expect(longTitle).toHaveCSS('overflow', 'hidden');
  await expect(longTitle).toHaveCSS('text-overflow', 'ellipsis');
  const longHeadMetrics = await longTitleCard.evaluate(el => {
    const time = el.querySelector('.schedule-busy-detail-time') as HTMLElement;
    const info = el.querySelector('.schedule-busy-detail-info') as HTMLElement;
    const title = el.querySelector('.schedule-busy-detail-title') as HTMLElement;
    const rect = (node: HTMLElement) => node.getBoundingClientRect();
    return {
      titleHeight: rect(title).height,
      infoRight: rect(info).right,
      timeLeft: rect(time).left,
      timeRight: rect(time).right,
      titleTop: rect(title).top,
      timeTop: rect(time).top,
      titleLeft: rect(title).left,
      titleRight: rect(title).right,
      titleScrollWidth: title.scrollWidth,
      titleClientWidth: title.clientWidth,
      titleText: title.textContent,
    };
  });
  expect(longHeadMetrics.titleHeight).toBeCloseTo(22, 1);
  expect(longHeadMetrics.timeTop).toBeCloseTo(longHeadMetrics.titleTop, 1);
  expect(longHeadMetrics.titleLeft).toBeGreaterThan(longHeadMetrics.timeRight);
  expect(longHeadMetrics.titleRight).toBeLessThanOrEqual(longHeadMetrics.infoRight + 0.5);
  expect(longHeadMetrics.titleScrollWidth).toBeGreaterThan(longHeadMetrics.titleClientWidth);
  expect(longHeadMetrics.titleText).toBe('阅读写作 · 青少年阅读理解与创意写作专项提升强化 B 班');
  // 状态标签（部分忙）下面一行是时段进度条：整个时段是浅灰轨道（rgb(242, 243, 245)、6px 高、胶囊圆角），
  // 被课程占用的区间用橙色（rgb(255, 125, 0)）标出，下面一行标出时段起止时间。
  const timeline = busyDetailSheet.locator('.schedule-busy-detail-timeline');
  await expect(timeline).toHaveAttribute('data-tone', 'partial');
  const timelineTrack = timeline.locator('.schedule-busy-progress');
  await expect(timelineTrack).toHaveCount(1);
  await expect(timelineTrack).toHaveCSS('height', '6px');
  await expect(timelineTrack).toHaveCSS('background-color', 'rgb(242, 243, 245)');
  await expect(timelineTrack).toHaveCSS('border-radius', '999px');
  const timelineSegs = timeline.locator('.schedule-busy-progress-busy');
  await expect(timelineSegs).toHaveCount(2);
  await expect(timelineSegs.first()).toHaveCSS('background-color', 'rgb(255, 125, 0)');
  await expect(timeline.locator('.schedule-busy-detail-timeline-range span')).toHaveText(['08:00', '10:00']);
  const timelineMetrics = await busyDetailSheet.evaluate(sheet => {
    const meta = sheet.querySelector('.schedule-busy-detail-meta')!.getBoundingClientRect();
    const wrap = sheet.querySelector('.schedule-busy-detail-timeline')!.getBoundingClientRect();
    const track = sheet.querySelector('.schedule-busy-detail-timeline .schedule-busy-progress')!.getBoundingClientRect();
    const card = sheet.querySelector('.schedule-busy-detail-item')!.getBoundingClientRect();
    const segs = [...sheet.querySelectorAll('.schedule-busy-detail-timeline .schedule-busy-progress-busy')].map(seg => {
      const rect = seg.getBoundingClientRect();
      return { left: (rect.left - track.left) / track.width, width: rect.width / track.width };
    });
    return { belowMeta: wrap.top - meta.bottom, aboveCards: card.top - wrap.bottom, trackWidth: track.width, segs };
  });
  // 进度条排在状态标签那一行下面、课程卡片上面，宽度铺满内容区。
  expect(timelineMetrics.belowMeta).toBeCloseTo(12, 1);
  expect(timelineMetrics.aboveCards).toBeCloseTo(12, 1);
  // 08:00–10:00 时段里两节课各占一段：08:30–09:20 落在 25% 起、占 41.7%；09:40–10:30 落在 83.3% 起、占 16.7%。
  expect(timelineMetrics.segs[0].left).toBeCloseTo(30 / 120, 2);
  expect(timelineMetrics.segs[0].width).toBeCloseTo(50 / 120, 2);
  expect(timelineMetrics.segs[1].left).toBeCloseTo(100 / 120, 2);
  expect(timelineMetrics.segs[1].width).toBeCloseTo(20 / 120, 2);
  await busyDetailSheet.getByRole('button', { name: '知道了', exact: true }).click();
  // 李老师 11-24 10:00–14:00 是给周老师的阅读写作当助教：第二行开头是「助教 · 校区 · 教室」。
  await busyMain.getByRole('button', { name: '李老师 2026-11-24 10:00–14:00 部分忙，查看详情', exact: true }).click();
  const assistantSheet = page.getByRole('dialog', { name: '李老师 · 忙闲详情', exact: true });
  await expect(assistantSheet).toBeVisible();
  await expect(assistantSheet.locator('.schedule-busy-detail-item').first().locator('.schedule-busy-detail-sub span')).toHaveText(['助教', '·', '城东校区', '·', '教室 02']);
  await assistantSheet.getByRole('button', { name: '知道了', exact: true }).click();
  await expect(busyDetailSheet).toHaveCount(0);
  // 整段时间都忙（11-24 08:00–10:00 被一门 08:00–10:00 的课占满）时，进度条整段用红色（rgb(245, 63, 63)）而不是橙色。
  await busyMain.getByRole('button', { name: '李老师 2026-11-24 08:00–10:00 忙，查看详情', exact: true }).click();
  const fullBusySheet = page.getByRole('dialog', { name: '李老师 · 忙闲详情', exact: true });
  await expect(fullBusySheet).toBeVisible();
  const fullBusyTimeline = fullBusySheet.locator('.schedule-busy-detail-timeline');
  await expect(fullBusyTimeline).toHaveAttribute('data-tone', 'busy');
  const fullBusySeg = fullBusyTimeline.locator('.schedule-busy-progress-busy');
  await expect(fullBusySeg).toHaveCount(1);
  await expect(fullBusySeg).toHaveCSS('background-color', 'rgb(245, 63, 63)');
  const fullBusyMetrics = await fullBusySheet.evaluate(sheet => {
    const track = sheet.querySelector('.schedule-busy-detail-timeline .schedule-busy-progress')!.getBoundingClientRect();
    const seg = sheet.querySelector('.schedule-busy-detail-timeline .schedule-busy-progress-busy')!.getBoundingClientRect();
    return { left: (seg.left - track.left) / track.width, width: seg.width / track.width };
  });
  expect(fullBusyMetrics.left).toBeCloseTo(0, 2);
  expect(fullBusyMetrics.width).toBeCloseTo(1, 2);
  await fullBusySheet.getByRole('button', { name: '知道了', exact: true }).click();
  await expect(fullBusySheet).toHaveCount(0);
  // 收起李老师后显示汇总
  await liTeacherBtn.click();
  await expect(liTeacherBtn).toHaveAttribute('aria-expanded', 'false');
  await expect(busyMain.getByRole('button', { name: '李老师 2026-11-25 忙 0 部分忙 2，展开时段', exact: true })).toBeVisible();
  // 筛选弹层：默认星期一到星期天全选、支持添加范围与老师多选入口
  await page.getByRole('button', { name: '筛选老师忙闲', exact: true }).click();
  const busyFilterDialog = page.getByRole('dialog', { name: '筛选老师忙闲', exact: true });
  await expect(busyFilterDialog).toBeVisible();
  await expect(busyFilterDialog.getByRole('group', { name: '星期选择', exact: true }).getByRole('button', { pressed: true })).toHaveCount(7);
  await busyFilterDialog.getByRole('button', { name: '添加范围', exact: true }).click();
  await expect(busyFilterDialog.getByRole('button', { name: /^第 3 段时间范围/ })).toBeVisible();
  await busyFilterDialog.getByRole('button', { name: '重置', exact: true }).click();
  await busyFilterDialog.getByRole('button', { name: '确定', exact: true }).click();
  await expect(busyFilterDialog).toHaveCount(0);
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  const filter = page.getByRole('button', { name: '筛选排课', exact: true });
  await filter.click();
  // 复杂筛选是整屏页（和「选择班级」同一套承载），不是弹层；标题跟着课表范围走。
  const filterSheet = page.getByRole('main', { name: '我的课表筛选', exact: true });
  await expect(filterSheet).toBeVisible();
  // 最上面一组是我在这节课里担任的角色：默认「全部」，四位选项。
  const roleGroup = filterSheet.getByRole('group', { name: '我担任的角色' });
  const roleOptions = roleGroup.getByRole('button');
  await expect(roleOptions).toHaveText(['全部', '任课老师', '班主任', '助教']);
  await expect(roleOptions.first()).toHaveAttribute('aria-pressed', 'true');
  // 没有学管师：老师不会以学管师身份出现在自己的课表里。
  await expect(filterSheet.getByRole('button', { name: /学管师/ })).toHaveCount(0);
  // 下拉行按所属分组取：角色那一组里也有「任课老师」这几个字，全局匹配会撞上。
  const placeRows = filterSheet.getByRole('group', { name: '上课地点' });
  const peopleRows = filterSheet.getByRole('group', { name: '人员' });
  // 条件不选就是「全部」，不是「请选择」——这些维度都不是必填。
  await expect(placeRows.getByRole('button', { name: /^上课校区/ })).toContainText('全部');
  await expect(peopleRows.getByRole('button', { name: /^任课老师/ })).toContainText('全部');
  await expect(peopleRows.getByRole('button', { name: /^班主任/ })).toContainText('全部');
  // 校区留着（老师可能同时在两个校区），候选只列我的课里出现过的校区。
  await placeRows.getByRole('button', { name: /^上课校区/ }).click();
  const campusSheet = page.getByRole('dialog', { name: '选择上课校区', exact: true });
  const campusOptions = campusSheet.getByRole('group', { name: '上课校区选项' }).first().getByRole('button');
  await expect(campusOptions).toHaveText(['全部', '城东校区', '城西校区']);
  await campusSheet.getByRole('button', { name: '取消', exact: true }).click();
  const roomField = placeRows.getByRole('button', { name: /^教室/ });
  const roomSheet = page.getByRole('dialog', { name: '选择教室', exact: true });
  await roomField.click();
  await expect(roomSheet.getByText('所属校区：全部校区')).toBeVisible();
  await expect(roomSheet.getByRole('button', { name: /^城西校区/ }).first()).toBeVisible();
  await roomSheet.getByRole('button', { name: '取消', exact: true }).click();

  await placeRows.getByRole('button', { name: /^上课校区/ }).click();
  await campusSheet.getByRole('button', { name: '城东校区', exact: true }).click();
  await campusSheet.getByRole('button', { name: '确定', exact: true }).click();
  await roomField.click();
  await expect(roomSheet.getByText('所属校区：城东校区')).toBeVisible();
  await expect(roomSheet.getByRole('button', { name: /^城西校区/ })).toHaveCount(0);
  await roomSheet.getByRole('button', { name: '取消', exact: true }).click();
  await filterSheet.getByRole('button', { name: /^班级/ }).click();
  const classSheet = page.getByRole('dialog', { name: '选择班级', exact: true });
  await expect(classSheet.getByText('所属校区：城东校区')).toBeVisible();
  await classSheet.getByRole('button', { name: '取消', exact: true }).click();

  await placeRows.getByRole('button', { name: /^上课校区/ }).click();
  await campusSheet.getByRole('button', { name: '全部', exact: true }).click();
  await campusSheet.getByRole('button', { name: '确定', exact: true }).click();
  // 任课老师 / 助教 / 班主任只列我的课里出现过的人：我的课里主讲是李老师，
  // 另外周老师的那节阅读写作我当助教、也算我的课，所以她也在这份名单里；从没和我搭过班的老师不会出现。
  await peopleRows.getByRole('button', { name: /^任课老师/ }).click();
  const instructorSheet = page.getByRole('dialog', { name: '选择任课老师', exact: true });
  const instructorOptions = instructorSheet.getByRole('group', { name: '任课老师选项' }).first().getByRole('button');
  await expect(instructorOptions).toHaveText(['全部', '李老师', '周老师']);
  await instructorSheet.getByRole('button', { name: '取消', exact: true }).click();
  // 角色是单选：选「助教」再确定，列表只剩我当助教的课（11-24 的阅读写作是周老师主讲、我搭班）。
  // 课次基线看当下是月视图还是周视图，别写死数字。
  const periodCount = page.locator('.schedule-period-count');
  const baselineCount = await periodCount.innerText();
  await roleGroup.getByRole('button', { name: '助教', exact: true }).click();
  await expect(roleGroup.getByRole('button', { name: '助教', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(roleGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.filter-page > .product-footer').getByRole('button', { name: '确定', exact: true }).click();
  await expect(filterSheet).toHaveCount(0);
  await expect(periodCount).toHaveText('共 1 节课');
  // 页面上那条「助教 ×」能就地摘掉，和别的条件标签一致，课次回到没筛之前。
  const roleChip = page.locator('.schedule-filter-chips').getByRole('button', { name: '助教 ×', exact: true });
  await expect(roleChip).toBeVisible();
  await roleChip.click();
  await expect(periodCount).toHaveText(baselineCount);

  // 左上角的「×」和「确定」都能关；这里走 ×，退场动画结束后整页消失。
  await filter.click();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(filterSheet).toHaveCount(0);

  // 换到「全部课表」：标题跟着变，条件也回到全量可选的范围。
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '全部课表', exact: true }).click();
  await filter.click();
  const allScopeFilter = page.getByRole('main', { name: '全部课表筛选', exact: true });
  await expect(allScopeFilter).toBeVisible();
  await allScopeFilter.getByRole('button', { name: /^上课校区/ }).click();
  const campus = page.getByRole('dialog', { name: '选择上课校区', exact: true });
  await campus.getByRole('button', { name: '搜索上课校区', exact: true }).click();
  const campusSearch = page.getByRole('dialog', { name: '搜索上课校区', exact: true });
  await campusSearch.getByRole('textbox').fill('没有这个校区');
  await expect(campusSearch.getByText('没有匹配的选项')).toBeVisible();
  await campusSearch.getByRole('button', { name: '取消', exact: true }).click();
  await campus.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(allScopeFilter).toHaveCount(0);

  // 老师课表选的是所有老师、不一定是任课老师：任课老师与学管师都要能筛，人员组共五项。
  await page.getByRole('button', { name: '切换课表范围：全部课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '老师课表', exact: true }).click();
  await filter.click();
  const teacherScopeFilter = page.getByRole('main', { name: '老师课表筛选', exact: true });
  const teacherPeopleRows = teacherScopeFilter.getByRole('group', { name: '人员' });
  await expect(teacherPeopleRows.getByRole('button')).toHaveCount(5);
  await expect(teacherPeopleRows.getByRole('button', { name: /^任课老师/ })).toBeVisible();
  await expect(teacherPeopleRows.getByRole('button', { name: /^学管师/ })).toBeVisible();
  await expect(teacherPeopleRows.getByRole('button', { name: /^上课学员/ })).toBeVisible();
  await expect(teacherPeopleRows.getByRole('button', { name: /^班主任/ })).toBeVisible();
  await teacherPeopleRows.getByRole('button', { name: /^学管师/ }).click();
  const advisorSheet = page.getByRole('dialog', { name: '选择学管师', exact: true });
  const advisorOptions = advisorSheet.getByRole('group', { name: '学管师选项' }).first().getByRole('button');
  await expect(advisorOptions).toHaveText(['全部', '吴老师', '郑老师', '冯老师', '蒋老师', '沈老师']);
  await advisorSheet.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(teacherScopeFilter).toHaveCount(0);

  // 教室课表在看教室：教室和它所在的校区都不必再筛，「上课地点」整组不画。
  await page.getByRole('button', { name: '切换课表范围：老师课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '教室课表', exact: true }).click();
  await filter.click();
  const roomScopeFilter = page.getByRole('main', { name: '教室课表筛选', exact: true });
  await expect(roomScopeFilter.getByRole('group', { name: '上课地点' })).toHaveCount(0);
  await expect(roomScopeFilter.getByRole('button', { name: /^上课校区/ })).toHaveCount(0);
  await expect(roomScopeFilter.getByRole('button', { name: /^教室/ })).toHaveCount(0);
  // 其它两维照旧。
  await expect(roomScopeFilter.getByRole('group', { name: '课程与班级' })).toBeVisible();
  const roomPeopleRows = roomScopeFilter.getByRole('group', { name: '人员' });
  await expect(roomPeopleRows).toBeVisible();
  await expect(roomPeopleRows.getByRole('button', { name: /^学管师/ })).toBeVisible();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(roomScopeFilter).toHaveCount(0);

  await page.getByRole('button', { name: '切换课表范围：教室课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();
  const firstWeekLesson = page.locator('.schedule-week-lesson').first();
  await firstWeekLesson.click();
  const details = page.locator('.schedule-detail-page');
  await expect(details.getByRole('list', { name: '上课学员名单' }).locator('.ssx-avatar').first()).toBeVisible();
  const more = details.getByRole('button', { name: '更多', exact: true });
  const operations = page.getByRole('menu', { name: '排课操作', exact: true });
  const detailActions = details.locator('.schedule-detail-footer').getByRole('button');
  await expect(detailActions).toHaveText(['更多', '修改点名']);
  // 两个按钮平分整行：等宽，宽度之和 + 12px 间距 = 底部操作栏内容宽度。
  const actionLayout = await details.locator('.schedule-detail-actions').evaluate(el => {
    const buttons = [...el.querySelectorAll('button')].map(button => button.getBoundingClientRect().width);
    const style = getComputedStyle(el);
    return { buttons, row: el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), gap: parseFloat(style.columnGap) };
  });
  expect(actionLayout.buttons).toHaveLength(2);
  expect(Math.abs(actionLayout.buttons[0] - actionLayout.buttons[1])).toBeLessThan(1);
  expect(Math.abs(actionLayout.buttons[0] * 2 + actionLayout.gap - actionLayout.row)).toBeLessThan(1);
  await expect(details.getByRole('button', { name: '修改点名', exact: true })).toHaveCSS('color', bodyColor);
  // 撤销上课收进「更多」菜单里，底部只保留「更多 + 修改点名」。
  await expect(details.getByRole('button', { name: '撤销上课', exact: true })).toHaveCount(0);
  await expect(details.getByRole('button', { name: /^(添加|移出)学员$/ })).toHaveCount(0);
  await more.click();
  await expect(operations.getByRole('menuitem')).toHaveText(['已调出学员', '撤销上课']);
  await operations.getByRole('menuitem', { name: '已调出学员', exact: true }).click();
  // 已调出学员现在是和「添加学员」同一个整页：列表在 main 里，底部操作栏是 main 的兄弟，
  // 所以整页取容器，别只取 main，否则勾选和按钮都落在外面。
  const removed = page.locator('.student-picker-page');
  await expect(removed.getByText('暂无已调出学员', { exact: true })).toBeVisible();
  // 没人可撤销时不摆那句提示，也不摆勾选和操作栏：没有可撤销的对象，留着反而误导。
  await expect(removed.locator('.sheet-description')).toHaveCount(0);
  await expect(removed.getByRole('checkbox')).toHaveCount(0);
  await expect(removed.getByRole('button', { name: '撤销调出', exact: true })).toHaveCount(0);
  await removed.getByRole('button', { name: '关闭', exact: true }).click();
  await more.click();
  const undoClass = operations.getByRole('menuitem', { name: '撤销上课', exact: true });
  await expect(undoClass).toHaveAttribute('data-danger', 'true');
  await undoClass.click();
  const undoDialog = page.getByRole('dialog', { name: '撤销上课', exact: true });
  await expect(undoDialog).toContainText('回到未点名状态');
  // 撤销原因必填，两百字以内，输入框沿用点拨名里学员备注的多行样式。
  const undoReason = undoDialog.getByLabel('撤销原因', { exact: true });
  await expect(undoReason).toHaveAttribute('placeholder', '请输入撤销原因');
  await expect(undoReason).toHaveAttribute('maxlength', '200');
  await expect(undoDialog.locator('.schedule-undo-reason-count')).toHaveText('0/200');
  await undoDialog.getByRole('button', { name: '确认撤销', exact: true }).click();
  await expect(page.getByText('请输入撤销原因', { exact: true })).toBeVisible();
  await expect(undoDialog).toBeVisible();
  await undoReason.fill('点名信息录错了');
  await expect(undoDialog.locator('.schedule-undo-reason-count')).toHaveText('7/200');
  await undoDialog.getByRole('button', { name: '确认撤销', exact: true }).click();
  await expect(page.getByText('已撤销上课，恢复为未点名', { exact: true })).toBeVisible();
  await expect(detailActions).toHaveText(['更多', '修改排课', '点名']);
  await expect(details.getByRole('list', { name: '上课学员名单' }).locator('.ssx-avatar')).toHaveCount(6);
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await expect(firstWeekLesson.locator('.schedule-week-status')).toHaveText('未上课');
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await expect(detailActions).toHaveText(['更多', '修改排课', '点名']);
  await details.getByRole('button', { name: '修改排课', exact: true }).click();
  const editSheet = page.getByRole('dialog', { name: '修改排课', exact: true });
  await expect(editSheet).toBeVisible();
  await expect(editSheet.getByRole('button', { name: /任课老师/ })).toBeVisible();
  await expect(editSheet.getByRole('button', { name: /助教/ })).toBeVisible();
  await expect(editSheet.getByRole('button', { name: /上课教室/ })).toBeVisible();
  await expect(editSheet.getByRole('button', { name: /上课日期/ })).toBeVisible();
  await expect(editSheet.getByRole('button', { name: /上课时段/ })).toBeVisible();
  await expect(editSheet.getByRole('button', { name: '保存', exact: true })).toBeVisible();
  await editSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(editSheet).toHaveCount(0);
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await more.click();
  await expect(operations.getByRole('menuitem')).toHaveText(['加入学员', '移出学员', '已调出学员', '取消排课', '删除排课']);
  await more.press('Escape');
  const addStudent = details.getByRole('button', { name: '添加学员', exact: true });
  const removeStudent = details.getByRole('button', { name: '移出学员', exact: true });
  await expect(addStudent).toHaveCSS('border-top-style', 'dashed');
  await expect(removeStudent).toHaveCSS('border-top-style', 'dashed');
  await addStudent.click();
  // 入口直接进选人页：先挑人，点确定之后才问「怎么加」。
  // 面板叠上来时选人页整块 inert，role 查询取不到，只能按结构取。
  const addRoster = page.locator('main[aria-label="添加学员"]');
  // 标题下不再压一行课节时段：忙闲长在每一行右侧，标题就只留标题。
  await expect(addRoster.locator('.person-picker-availability-time')).toHaveCount(0);
  const addModeSheet = page.getByRole('dialog', { name: '加入学员', exact: true });
  await expect(addModeSheet).toHaveCount(0);
  async function showAllRosterCampuses() {
    await addRoster.getByRole('button', { name: '城东校区', exact: true }).click();
    await page.getByRole('dialog', { name: '选择校区' }).getByRole('radio', { name: '全部校区' }).click();
  }
  await expect(addRoster.getByRole('button', { name: /杨宁/ })).toHaveCount(0);
  await showAllRosterCampuses();
  await addRoster.getByRole('button', { name: /林晓晴/ }).click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  // 动作面板压在选人页上：这一页不收起，点了动作才回排课详情。
  await expect(addModeSheet).toBeVisible();
  await expect(addModeSheet).toContainText('已选 1 位学员');
  await expect(addRoster).toBeVisible();
  await addModeSheet.getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(page.getByText(/已加入 1 位学员/)).toBeVisible();
  await expect(addRoster).toHaveCount(0);
  const rosterList = details.getByRole('list', { name: '上课学员名单' });
  const temporaryStudent = rosterList.getByRole('listitem').filter({ hasText: '林晓晴' });
  await expect(temporaryStudent.locator('.schedule-detail-student-tag')).toHaveText('临加');
  await expect(temporaryStudent.locator('.schedule-detail-student-tag')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.72)');
  await expect(temporaryStudent.locator('.ssx-avatar img')).toBeVisible();
  await addStudent.click();
  await showAllRosterCampuses();
  await addRoster.getByRole('button', { name: /林可欣/ }).click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await addModeSheet.getByRole('button', { name: '跟班试听', exact: true }).click();
  await expect(rosterList.getByRole('listitem').filter({ hasText: '林可欣' }).locator('.schedule-detail-student-tag')).toHaveText('试听');
  await addStudent.click();
  await showAllRosterCampuses();
  await addRoster.getByRole('button', { name: /李沐阳/ }).click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await addModeSheet.getByRole('button', { name: '加入此班', exact: true }).click();
  const regularStudent = rosterList.getByRole('listitem').filter({ hasText: '李沐阳' });
  await expect(regularStudent).toBeVisible();
  await expect(regularStudent.locator('.schedule-detail-student-tag')).toHaveCount(0);
  await removeStudent.click();
  const roster = page.getByRole('main', { name: '移出学员', exact: true });
  await roster.getByRole('button', { name: '搜索学员', exact: true }).click();
  const rosterSearch = page.getByRole('dialog', { name: '搜索学员', exact: true });
  await rosterSearch.getByRole('textbox').fill('没有这个学员');
  await expect(rosterSearch.getByText('未找到匹配的学员')).toBeVisible();
  await rosterSearch.getByRole('button', { name: '取消', exact: true }).click();
  await roster.getByRole('button', { name: /杨宁/ }).click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await more.click();
  await operations.getByRole('menuitem', { name: '已调出学员', exact: true }).click();
  await expect(removed.getByText('杨宁', { exact: true })).toBeVisible();
  await expect(removed.getByText(/调出时间：/)).toBeVisible();
  // 名单是固定的一批人：不摆搜索，也不按校区 / 状态筛。
  await expect(removed.getByRole('button', { name: '搜索学员', exact: true })).toHaveCount(0);
  await expect(removed.locator('.student-picker-filter-bar')).toHaveCount(0);
  // 标题下也不报课节时段：这一页只讲「谁被调出了」，忙闲长在行上。
  await expect(removed.locator('.person-picker-availability-time')).toHaveCount(0);
  // 底部和「添加学员」同一条勾选横条：默认勾上，撤销前先查一遍冲突。
  const removedConflictCheck = removed.getByRole('checkbox', { name: '检查上课冲突', exact: true });
  await expect(removedConflictCheck).toBeChecked();
  const removedConflictBar = removed.locator('.student-picker-conflict-bar');
  const removedBarBox = (await removedConflictBar.boundingBox())!;
  expect(Math.round(removedBarBox.height)).toBe(32);
  await expect(removedConflictBar).toHaveCSS('background-color', 'rgb(247, 248, 250)');
  // 底部左边报已选人数，右边按钮一直可点：没选人时给提示，不给一个按不动的灰按钮。
  const removedNote = removed.locator('.student-picker-footer-count');
  const undoRemove = removed.getByRole('button', { name: '撤销调出', exact: true });
  await expect(removedNote).toContainText('已选 0 人');
  await expect(undoRemove).toBeEnabled();
  await undoRemove.click();
  await expect(page.getByText('请先选中学员', { exact: true })).toBeVisible();
  // 勾一个名额：左侧计数跟着走，名单不因为点了按钮就少人。
  await removed.getByRole('button', { name: /杨宁/ }).click();
  await expect(removedNote).toContainText('已选 1 人');
  await removed.getByRole('button', { name: /杨宁/ }).click();
  await expect(removedNote).toContainText('已选 0 人');
  await expect(removed.getByText('杨宁', { exact: true })).toBeVisible();
  await removed.getByRole('button', { name: '关闭', exact: true }).click();
  await addStudent.click();
  await addRoster.getByRole('button', { name: /杨宁/ }).click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await addModeSheet.getByRole('button', { name: '仅加入这节课', exact: true }).click();
  const returningStudent = rosterList.getByRole('listitem').filter({ hasText: '杨宁' });
  await expect(returningStudent.locator('.schedule-detail-student-tag')).toHaveText('临加');
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await firstWeekLesson.click();
  await expect(detailActions).toHaveText(['更多', '修改排课', '点名']);
  const detailNames = await details.getByRole('list', { name: '上课学员名单' })
    .locator('.schedule-detail-student-name').allInnerTexts();
  await details.getByRole('button', { name: '点名', exact: true }).click();
  // 「点名」进这节课的学员点名页，名单与详情一致；中性文字的检查一并跟过来。
  const studentRollCall = page.locator('.rollcall-page main.product-scroll');
  await expect(studentRollCall).toBeVisible();
  await expect(studentRollCall.locator('.rollcall-name')).toHaveText([...detailNames].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')));
  await expect(studentRollCall.locator('.rollcall-select[data-checked]')).toHaveCount(0);
  await expect(page.locator('.rollcall-stats')).toContainText(`出勤 0/${detailNames.length}`);
  await expect(studentRollCall.locator('.rollcall-name').first()).toHaveCSS('color', bodyColor);
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  // 点名页从排课详情叠上来，返回先回到这一节的详情，再返回才回课表。
  await expect(details).toBeVisible();
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await expect(weekDropdown).toHaveText('11-23 至 11-29');
  await expect(page.locator('.schedule-week-lesson').first()).toBeVisible();
  await back.click();
  await expect(features.getByRole('button', { name: '点名', exact: true })).toHaveCount(0);
});

test('schedule empty day puts the add link under the empty message', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();

  // 展开月历后选一个没排课的日期（11-22）。
  await page.getByRole('button', { name: '展开月历', exact: true }).click();
  const monthGrid = page.getByRole('grid', { name: '本月日期', exact: true });
  await monthGrid.getByRole('button', { name: '22', exact: true }).click();

  const daySchedule = page.getByRole('region', { name: '当天课程安排', exact: true });
  await expect(daySchedule.getByRole('heading')).toHaveText('2026-11-22 周日（共0节课）');
  const empty = daySchedule.locator('.schedule-empty');
  await expect(empty.locator('.empty-state-message')).toHaveText('当天暂无课程');
  // 「+ 新增排课」紧跟在提示下面：浅色链接字，加号图标与文字同色。
  const addLink = empty.getByRole('button', { name: '新增排课', exact: true });
  await expect(addLink).toBeVisible();
  await expect(addLink).toHaveCSS('color', 'rgb(87, 107, 149)');
  await expect(addLink.locator('svg use')).toHaveAttribute('href', /#SSX-plus$/);
  const messageBox = await empty.locator('.empty-state-message').boundingBox();
  const addBox = await addLink.boundingBox();
  expect(messageBox && addBox).toBeTruthy();
  expect(addBox!.y).toBeGreaterThanOrEqual(messageBox!.y + messageBox!.height);
  await expect(daySchedule.locator('.schedule-day-add-row')).toHaveCount(0);
  await expect(daySchedule.getByRole('button', { name: '新增排课…', exact: true })).toHaveCount(0);
  // 空态下日期行右侧那个「+」按钮也收起，新增入口只留提示下方这一条。
  await expect(daySchedule.getByRole('button', { name: '添加排课', exact: true })).toHaveCount(0);

  // 点空态入口直接进新增排课页。
  await addLink.click();
  await expect(page.getByRole('main', { name: '新增排课', exact: true })).toBeVisible();
});

test('day schedule and detail mark online lessons with a text tag left of the status tag', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();

  const daySchedule = page.getByRole('region', { name: '当天课程安排', exact: true });
  const onlineCard = daySchedule.getByRole('listitem').filter({ hasText: '素描基础 · C 班' });
  const onlineTag = onlineCard.locator('.schedule-online-tag');
  // 列表卡片：文字标签「线上课」在右侧，紧挨在上课状态左边；浅蓝底蓝字（info 标签）。
  await expect(onlineTag).toHaveText('线上课');
  await expect(onlineTag).toHaveCSS('background-color', 'rgb(232, 247, 255)');
  await expect(onlineTag).toHaveCSS('color', 'rgb(52, 145, 250)');
  await expect(onlineTag).toHaveCSS('font-size', '12px');
  await expect(onlineTag).toHaveCSS('height', '18px');
  const cardTagsLayout = await onlineCard.evaluate(card => {
    const online = card.querySelector('.schedule-online-tag') as HTMLElement;
    const status = card.querySelector('.schedule-status-tag') as HTMLElement;
    const tags = card.querySelector('.schedule-course-tags') as HTMLElement;
    const name = card.querySelector('.schedule-course-name') as HTMLElement;
    const detail = card.querySelector('.schedule-course-detail') as HTMLElement;
    const onlineBox = online.getBoundingClientRect();
    const statusBox = status.getBoundingClientRect();
    const tagsBox = tags.getBoundingClientRect();
    const detailBox = detail.getBoundingClientRect();
    return {
      sameRow: Math.abs(onlineBox.top - statusBox.top) < 1,
      onlineFirst: Boolean(online.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING),
      gap: statusBox.left - onlineBox.right,
      tagsRight: detailBox.right - tagsBox.right,
      tagsTop: onlineBox.top - detailBox.top,
      nameOverflow: getComputedStyle(name).textOverflow,
    };
  });
  expect(cardTagsLayout.sameRow).toBe(true);
  expect(cardTagsLayout.onlineFirst).toBe(true);
  expect(cardTagsLayout.gap).toBeCloseTo(4, 1);
  // 标签组贴卡片右缘（14px 内边距 + 16px 卡片内边距），在首行上；班级名仍单行省略。
  expect(cardTagsLayout.tagsRight).toBeCloseTo(16, 1);
  expect(cardTagsLayout.tagsTop).toBeCloseTo(14, 1);
  expect(cardTagsLayout.nameOverflow).toBe('ellipsis');
  // 线上课的副标题用「在线课堂」代替教室。
  await expect(onlineCard.locator('.schedule-course-desc')).toHaveText('李老师 · 在线课堂');

  // 只有线上课挂标签：普通课程和日程卡都没有，普通课的右侧仍然只有上课状态且靠右。
  await expect(daySchedule.locator('.schedule-online-tag')).toHaveCount(1);
  const offlineCard = daySchedule.getByRole('listitem').filter({ hasText: '少儿水彩 · A 班' }).first();
  await expect(offlineCard.locator('.schedule-online-tag')).toHaveCount(0);
  await expect(daySchedule.locator('.schedule-card--event .schedule-online-tag')).toHaveCount(0);

  // 排课详情：同样的文字标签（不带图标）紧挨在上课状态标签左边。
  await onlineCard.locator('.schedule-course-detail').click();
  const details = page.locator('.schedule-detail-page');
  await expect(details).toBeVisible();
  const headTags = details.locator('.schedule-detail-head-tags');
  const detailOnlineTag = headTags.locator('.schedule-online-tag');
  await expect(detailOnlineTag).toHaveText('线上课');
  await expect(detailOnlineTag.locator('svg')).toHaveCount(0);
  await expect(detailOnlineTag).toHaveCSS('background-color', 'rgb(232, 247, 255)');
  await expect(detailOnlineTag).toHaveCSS('color', 'rgb(52, 145, 250)');
  await expect(detailOnlineTag).toHaveCSS('font-size', '12px');
  await expect(detailOnlineTag).toHaveCSS('height', '18px');
  const headTagsLayout = await headTags.evaluate(group => {
    const [online, status] = [...group.querySelectorAll<HTMLElement>('.ssx-tag')];
    const onlineBox = online.getBoundingClientRect();
    const statusBox = status.getBoundingClientRect();
    return {
      texts: [online.textContent?.trim(), status.textContent?.trim()],
      onlineFirst: Boolean(online.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING),
      gap: statusBox.left - onlineBox.right,
      sameRow: Math.abs(onlineBox.top - statusBox.top) < 1,
      groupRight: group.getBoundingClientRect().right - statusBox.right,
    };
  });
  expect(headTagsLayout.texts).toEqual(['线上课', '已上课']);
  expect(headTagsLayout.onlineFirst).toBe(true);
  expect(headTagsLayout.gap).toBeCloseTo(4, 1);
  expect(headTagsLayout.sameRow).toBe(true);
  expect(Math.abs(headTagsLayout.groupRight)).toBeLessThan(0.5);
  // 普通课程的详情没有这枚标签，头部右侧只有上课状态。
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await offlineCard.locator('.schedule-course-detail').click();
  await expect(details).toBeVisible();
  await expect(details.locator('.schedule-detail-head-tags .schedule-online-tag')).toHaveCount(0);
  await expect(details.locator('.schedule-detail-head-tags .ssx-tag')).toHaveCount(1);
});

test('v4 workbench groups modules below the overview and returns from its tools', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const appShell = page.locator('.product-page.app-page');
  const homeShortcuts = page.getByRole('region', { name: '常用功能', exact: true });
  const homeEntry = homeShortcuts.locator('.home-entry').first();
  await expect(homeEntry).toBeVisible();
  const shortcutColors = [
    ['课表', '课表', 'rgb(117, 104, 255)'],
    ['收费', '收费', 'rgb(255, 52, 102)'],
    ['学员', '学员管理', 'rgb(63, 178, 255)'],
    ['商城', '商城', 'rgb(255, 146, 78)'],
  ] as const;
  for (const [name, , color] of shortcutColors) {
    await expect(homeShortcuts.getByRole('button', { name, exact: true }).locator('.workbench-feature-icon')).toHaveCSS('background-color', color);
  }
  const homeBackground = await appShell.evaluate(element => getComputedStyle(element).backgroundColor);
  const homeBackgroundImage = await appShell.evaluate(element => getComputedStyle(element).backgroundImage);
  expect(homeBackgroundImage).toBe('none');
  const homeEntryStyle = await homeEntry.evaluate(element => {
    const { fontSize, lineHeight, color } = getComputedStyle(element);
    return { fontSize, lineHeight, color };
  });
  await page.getByRole('button', { name: '工作台', exact: true }).click();

  const modules = page.locator('.workbench-modules');
  for (const [, name, color] of shortcutColors) {
    await expect(modules.getByRole('button', { name, exact: true }).locator('.workbench-module-placeholder')).toHaveCSS('background-color', color);
  }
  const workbenchEntry = modules.locator('.workbench-module-entry').first();
  await expect(appShell).toHaveCSS('background-color', homeBackground);
  await expect(appShell).toHaveCSS('background-image', homeBackgroundImage);
  const workbenchHeader = appShell.locator('.app-page-top');
  await expect(workbenchHeader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const workbenchScroll = appShell.locator('.product-scroll');
  await expect.poll(() => appShell.evaluate(element => getComputedStyle(element, '::before').backgroundImage)).toMatch(/radial-gradient/);
  await workbenchScroll.evaluate(element => { element.scrollTop = 120; });
  await expect(workbenchHeader).toHaveAttribute('data-scrolled', 'true');
  await expect(workbenchHeader).toHaveCSS('background-color', 'color(srgb 1 1 1 / 0.94)');
  await expect(workbenchHeader).toHaveCSS('backdrop-filter', 'blur(16px) saturate(1.4)');
  await workbenchScroll.evaluate(element => { element.scrollTop = 0; });
  await expect(workbenchHeader).not.toHaveAttribute('data-scrolled', 'true');
  await expect(workbenchHeader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(workbenchEntry).toHaveCSS('font-size', homeEntryStyle.fontSize);
  await expect(workbenchEntry).toHaveCSS('line-height', homeEntryStyle.lineHeight);
  await expect(workbenchEntry).toHaveCSS('color', homeEntryStyle.color);
  await expect(modules.getByRole('heading')).toHaveText(['经营概览', '教学', '学员', '收费']);
  await expect(modules.locator('dd')).toHaveText(['¥35,575.30', '¥20,610.00', '82%']);
  const overviewHeader = modules.locator('.workbench-overview-heading');
  await expect(overviewHeader.locator('.workbench-overview-title')).toHaveText('经营概览昨日');
  const overview = overviewHeader.getByRole('button', { name: '查看经营概览详情' });
  await expect(overview).toHaveText('');
  await expect(overview).toHaveCSS('width', '40px');
  await expect(overview).toHaveCSS('height', '40px');
  await overview.click();
  await expect(page.getByRole('heading', { name: '昨日经营概览' })).toBeVisible();
  await page.getByRole('button', { name: '返回工作台' }).click();
  await expect(overview).toBeFocused();

  await expect(modules.locator('.workbench-shortcuts-card')).toHaveCount(0);
  const moreBtn = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '更多', exact: true });
  await moreBtn.click();
  const moreMenu = page.getByRole('menu', { name: '工作台更多操作' });
  await expect(moreMenu).toBeVisible();
  await expect(moreMenu.getByRole('menuitem', { name: '设置首页入口', exact: true })).toBeVisible();
  await expect(moreMenu.getByRole('menuitem', { name: '恢复默认', exact: true })).toBeVisible();
  await moreMenu.getByRole('menuitem', { name: '设置首页入口', exact: true }).click();
  await expect(page.getByRole('main', { name: '编辑常用功能', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '添加订单到常用功能', exact: true }).click();
  const replaceDialog = page.getByRole('dialog', { name: '常用功能已满' });
  await expect(replaceDialog).toContainText('是否替换最后一个“商城”');
  await replaceDialog.getByRole('button', { name: '替换', exact: true }).click();
  await expect(page.getByRole('button', { name: '移除订单', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '移除订单', exact: true }).click();
  await expect(page.getByText('3/4 · 拖动排序')).toBeVisible();
  await page.getByRole('button', { name: '添加商城到常用功能', exact: true }).click();
  await expect(page.getByText('4/4 · 拖动排序')).toBeVisible();
  await page.getByRole('button', { name: '返回工作台' }).click();
  await moreBtn.click();
  await moreMenu.getByRole('menuitem', { name: '恢复默认', exact: true }).click();
  await expect(page.getByText('已恢复默认常用功能', { exact: true })).toBeVisible();

  await expect(page.getByRole('button', { name: '搜索工作台功能' })).toHaveCount(0);
  await modules.getByRole('button', { name: '课表', exact: true }).click();
  await expect(page.getByRole('heading', { name: '课表', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回工作台' }).click();
  await expect(modules.getByRole('region', { name: '教学' })).toBeVisible();

  await modules.getByRole('button', { name: '意向客户' }).click();
  await expect(page.getByRole('main', { name: '意向客户', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回工作台' }).click();

  await modules.getByRole('button', { name: '上课点评' }).click();
  await expect(page.getByText('功能暂未接入', { exact: true })).toBeVisible();
});

test('week schedule cells add a dashed plus shortcut for the remaining slot time', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学' }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  // 3 个时段 × 7 天，每格最下面都有一个虚线加号。
  await expect(page.locator('button.schedule-week-add')).toHaveCount(21);
  // 周课表课节卡内所有文字（时间 / 班级 / 详情 / 状态标签）统一 12px，和状态标签字号一致。
  const lessonCard = page.locator('button.schedule-week-lesson').first();
  await expect(lessonCard.locator('b')).toHaveCSS('font-size', '12px');
  await expect(lessonCard.locator('strong')).toHaveCSS('font-size', '12px');
  await expect(lessonCard.locator('.schedule-week-detail').first()).toHaveCSS('font-size', '12px');
  await expect(lessonCard.locator('.schedule-week-status')).toHaveCSS('font-size', '12px');
  // 状态标签和上面的信息留 4px（卡片纵向 gap 2px + 标签 margin-top 2px）。
  const tagGap = await lessonCard.evaluate(card => {
    const items = [...card.children].filter(node => !node.classList.contains('schedule-week-status'));
    const last = items[items.length - 1]!;
    const tag = card.querySelector('.schedule-week-status')!;
    return {
      gap: tag.getBoundingClientRect().top - last.getBoundingClientRect().bottom,
      marginTop: getComputedStyle(tag).marginTop,
    };
  });
  expect(tagGap.gap).toBeCloseTo(4, 1);
  expect(tagGap.marginTop).toBe('2px');
  // 上午有一节 09:00–10:00：剩下的 10:00–12:00 才能排。
  const morningBusy = page.getByRole('button', { name: '在 2026-11-23 10:00–12:00 新增排课', exact: true });
  await expect(morningBusy).toBeVisible();
  await expect(morningBusy).toHaveCSS('border-top-style', 'dashed');
  await expect(morningBusy).toHaveCSS('border-top-width', '1px');
  await expect(morningBusy).toHaveCSS('min-height', '30px');
  // 虚线框正中间是 14px 的加号。
  const addIcon = morningBusy.locator('svg');
  await expect(addIcon.locator('use')).toHaveAttribute('href', /SSX-plus$/);
  await expect(addIcon).toHaveCSS('font-size', '14px');
  // 虚线框贴在格子最下面：离格子底边 5px（4px 下内边距 + 1px 底边框）。
  const cell = morningBusy.locator('xpath=..');
  const [cellBox, addBox] = await Promise.all([cell.boundingBox(), morningBusy.boundingBox()]);
  expect(Math.round(cellBox!.y + cellBox!.height - (addBox!.y + addBox!.height))).toBe(5);
  // 虚线上排课入口最小 30px、上方有空白就撑满：flex-grow 1，空班会占满整格剩余高度。
  await expect(morningBusy).toHaveCSS('flex-grow', '1');
  await expect(morningBusy).toHaveCSS('min-height', '30px');
  const addFill = await page.evaluate(() => [...document.querySelectorAll('.schedule-week-cell')].map(cellNode => {
    const add = cellNode.querySelector('.schedule-week-add') as HTMLElement | null;
    const lessons = [...cellNode.querySelectorAll('.schedule-week-lesson')];
    const cellRect = cellNode.getBoundingClientRect();
    const addRect = add?.getBoundingClientRect();
    return {
      lessons: lessons.length,
      cellHeight: cellRect.height,
      addHeight: addRect?.height ?? 0,
      addBottomGap: addRect ? cellRect.bottom - addRect.bottom : null,
      lastLessonBottom: lessons.length ? lessons[lessons.length - 1].getBoundingClientRect().bottom : null,
      addTop: addRect?.top ?? null,
    };
  }));
  expect(addFill.length).toBeGreaterThan(0);
  for (const entry of addFill) {
    // 每格加号都不低于最小高度 30px，且贴在格子底部（离底边 5px = 4px 内边距 + 1px 边框）。
    expect(entry.addHeight).toBeGreaterThanOrEqual(29.5);
    expect(Math.round(entry.addBottomGap!)).toBe(5);
    // 上方有空白时加号会撑满：有课节的格子从最后一张卡下方（间距 4px）一直占到格子底部；
    // 空班从格子顶部（4px 内边距后）占到格子底部，整格剩余高度都是加号。
    if (entry.lessons > 0) expect(entry.addTop! - entry.lastLessonBottom!).toBeCloseTo(4, 0);
    else expect(entry.addHeight).toBeCloseTo(entry.cellHeight - 9, 0);
  }
  // 同一行里课节最多的那格只留最小高度 30px，其余格（有空白的）撑高到 30px 以上。
  expect(addFill.some(entry => Math.abs(entry.addHeight - 30) < 0.5)).toBe(true);
  expect(addFill.some(entry => entry.addHeight > 30)).toBe(true);
  // 没课的格子整段都能排；上午按 08:00–12:00 的默认窗口算，不从 00:00 起算。
  await expect(page.getByRole('button', { name: '在 2026-11-26 08:00–12:00 新增排课', exact: true })).toBeVisible();
  // 上午最后一节 10:45–11:40 结束后的剩余时间。
  await expect(page.getByRole('button', { name: '在 2026-11-25 11:40–12:00 新增排课', exact: true })).toBeVisible();
  // 点一下打开新增排课：日期、上课时段都带出来。
  await morningBusy.click();
  const form = page.getByRole('main', { name: '新增排课' });
  await expect(form).toBeVisible();
  await expect(form.getByRole('button', { name: /上课时段/ })).toContainText('10:00–12:00');
  await expect(form.getByRole('button', { name: /重复规则/ })).toContainText('2026-11-23');
  // 预填不算改动：直接返回不弹「放弃排课修改？」。
  const back = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '返回', exact: true });
  await back.click();
  await expect(page.getByRole('dialog', { name: '放弃排课修改？' })).toHaveCount(0);
  await expect(form).toHaveCount(0);
});

test('week schedule shows the agenda card on today and opens its detail', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  const eventCard = page.locator('button.schedule-week-event');
  await expect(eventCard).toHaveCount(1);
  // 和日列表共用同一条演示日程：只在今天（11-25 周三）这一列的下午时段，
  // 按开始时间 14:00 混排在 13:00 与 14:30 两节课之间。
  const eventCell = await eventCard.evaluate(card => {
    const cell = card.closest('.schedule-week-cell')!;
    const row = cell.closest('.schedule-week-row')!;
    const cells = [...row.querySelectorAll('.schedule-week-cell')];
    const order = [...cell.children].map(node => node.classList.contains('schedule-week-event')
      ? 'event'
      : node.classList.contains('schedule-week-lesson') ? node.querySelector('b')?.textContent ?? '' : 'add');
    return {
      today: cell.getAttribute('data-today'),
      column: cells.indexOf(cell),
      slot: row.querySelector('.schedule-slot-rail')?.textContent?.trim(),
      order,
    };
  });
  expect(eventCell.today).toBe('true');
  // 周一到周日排七列，周三（11-25）是第 3 列。
  expect(eventCell.column).toBe(2);
  expect(eventCell.slot).toBe('下午');
  expect(eventCell.order).toEqual(['13:00–14:00', 'event', '14:30–16:00', 'add']);
  // 卡片内容：时间、名称、老师、校区、类型标签；字号和课节卡一样是 12px。
  await expect(eventCard.locator('b')).toHaveText('14:00–15:00');
  await expect(eventCard.locator('strong')).toHaveText('公开课');
  await expect(eventCard.locator('.schedule-week-detail')).toHaveText(['李老师', '校区名称']);
  await expect(eventCard.locator('b')).toHaveCSS('font-size', '12px');
  await expect(eventCard.locator('strong')).toHaveCSS('font-size', '12px');
  await expect(eventCard.locator('.schedule-week-detail').first()).toHaveCSS('font-size', '12px');
  const eventTag = eventCard.locator('.schedule-week-status');
  await expect(eventTag).toHaveText('日程');
  await expect(eventTag).toHaveCSS('font-size', '12px');
  // 和日列表一样用警示橙竖杠 + 浅橙底标出它不是排课；标签仍是周课表那套白底彩字。
  const eventAccent = await eventTag.evaluate(el => getComputedStyle(el).color);
  const eventFill = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--color-fill-warning-subtle)';
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  await expect(eventTag).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(eventCard).toHaveCSS('border-left-width', '3px');
  await expect(eventCard).toHaveCSS('border-left-color', eventAccent);
  await expect(eventCard).toHaveCSS('background-color', eventFill!);
  await expect(eventTag).toHaveCSS('color', eventAccent);
  // 日程不计入「共 N 节课」：数字只跟课节卡数量一致。
  const weekLessonCount = await page.locator('button.schedule-week-lesson').count();
  await expect(page.locator('.schedule-period-count')).toHaveText(`共 ${weekLessonCount} 节课`);
  // 点开还是那张日程详情：只有是什么、什么时候、在哪个校区，没有名单。
  await eventCard.click();
  const eventDetail = page.getByRole('dialog', { name: '日程详情', exact: true });
  await expect(eventDetail).toBeVisible();
  await expect(eventDetail.getByRole('heading', { name: '公开课', exact: true })).toBeVisible();
  await expect(eventDetail).toContainText('2026-11-25 周三 · 今天 · 14:00–15:00');
  await expect(eventDetail.getByRole('list', { name: '上课学员名单' })).toHaveCount(0);
  await eventDetail.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(eventDetail).toHaveCount(0);
  // 教室课表没有对应教室，日程不挂到任何教室行上。
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  const scopePicker = page.getByRole('dialog', { name: '课表场景', exact: true });
  await scopePicker.getByRole('radio', { name: '教室课表', exact: true }).click();
  await expect(page.getByRole('button', { name: '切换课表范围：教室课表', exact: true })).toBeVisible();
  await expect(page.locator('button.schedule-week-lesson').first()).toBeVisible();
  await expect(page.locator('button.schedule-week-event')).toHaveCount(0);
});

test('new scheduling form takes the class first and saves weekly lessons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学' }).getByRole('button', { name: '课表', exact: true }).click();

  const form = page.getByRole('main', { name: '新增排课' });
  const repeatField = form.getByRole('button', { name: /重复规则/ });
  await page.getByRole('grid', { name: '本周日期' }).getByRole('button', { name: /^24/ }).click();
  await page.getByRole('button', { name: '添加排课', exact: true }).click();
  await expect(repeatField).toContainText('只排一次');
  await expect(repeatField).toContainText('2026-11-24');
  await expect(repeatField).toContainText('排课 1 节');
  await page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '返回', exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole('button', { name: '回到今天', exact: true }).click();
  await page.getByRole('button', { name: '快速排课', exact: true }).click();
  await expect(repeatField).toContainText('只排一次');
  await expect(repeatField).toContainText('2026-11-25');
  await expect(repeatField).toContainText('排课 1 节');
  const save = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '确定', exact: true });
  const groups = form.getByRole('group');
  await expect(groups).toHaveCount(3);
  await expect(groups.nth(0)).toHaveAccessibleName('课程信息');
  await expect(groups.nth(1)).toHaveAccessibleName('上课时间');
  const other = groups.nth(2);
  await expect(other).toHaveAccessibleName('其他');
  for (const [index, label] of ['上课教室', '任课老师', '助教'].entries()) {
    await expect(other.getByRole('button').nth(index)).toHaveAccessibleName(new RegExp(label));
  }
  const roomField = form.getByRole('button', { name: /上课教室/ });
  const roomPicker = page.getByRole('dialog', { name: '选择上课教室', exact: true });
  const classField = form.getByRole('button', { name: /上课班级/ });
  const classPicker = page.getByRole('main', { name: '选择上课班级', exact: true });
  // 选完班级后，课程和班级基本信息收在同一块底色里。
  const classCard = form.locator('.schedule-form-class-card');
  // 默认只让人选班级：没定班级之前，课程信息里就这一行。
  await expect(classCard).toHaveCount(0);
  await expect(form.getByRole('group', { name: '课程信息' }).getByRole('button')).toHaveCount(1);
  await expect(form.getByRole('group', { name: '课程信息' }).getByRole('button')).toHaveAccessibleName(/上课班级/);
  await save.click();
  await expect(page.getByText('请选择上课班级', { exact: true })).toBeVisible();

  await roomField.click();
  await expect(page.getByText('请先选择上课班级', { exact: true })).toBeVisible();
  await expect(roomPicker).toHaveCount(0);

  await classField.click();
  await classPicker.getByRole('radio', { name: '创意手工 · A 班', exact: true }).click();
  await expect(classField).toContainText('创意手工 · A 班');
  // 这个班只挂一门课：课程名带出来，没有下拉箭头、点不开选择层。
  await expect(classCard).toContainText('创意手工');
  await expect(classCard).toContainText('城西校区');
  // 人数按「在读/容量」报，容量没设上限时才只报人数。
  await expect(classCard).toContainText('9/12');
  // 老师、校区、课程各带一个图标，挤在同一行：老师 + 校区两个，课程一个。
  await expect(classCard.locator('.class-detail-item svg')).toHaveCount(2);
  await expect(classCard.locator('.class-detail-course svg')).toHaveCount(1);
  await expect(form.getByRole('button', { name: /上课课程/ })).toHaveCount(0);
  await roomField.click();
  const availabilityHint = '选择上课时段后，自动显示忙闲';
  // 时段没选时，标题下用小字提示会按所选时段算忙闲；校区限制单独占选项上方一格。
  await expect(roomPicker).toHaveAccessibleDescription(availabilityHint);
  await expect(roomPicker.getByText('班级所在校区：城西校区', { exact: true })).toBeVisible();
  await expect(roomPicker.getByRole('button', { name: /校区/ })).toHaveCount(0);
  await expect(roomPicker.getByText('教室 01', { exact: true })).toHaveCount(0);
  await expect(roomPicker.locator('.person-picker-availability-status')).toHaveCount(0);
  await roomPicker.getByText('教室 04', { exact: true }).click();
  // 换班级：课程、校区一起跟着换，跨校区时原教室被清掉。班级列表不再按课程收窄。
  await classField.click();
  await expect(classPicker.getByText('创意手工 · A 班', { exact: true })).toHaveCount(1);
  await classPicker.getByRole('radio', { name: '少儿水彩 · A 班', exact: true }).click();
  await expect(classCard).toContainText('少儿水彩');
  await expect(classCard).toContainText('城东校区');
  await expect(roomField).toContainText('请选择');
  await expect(form.getByRole('button', { name: /任课老师/ })).toContainText('李老师');
  await expect(form.getByRole('button', { name: /助教/ })).toContainText('已选 2 人');
  const teacherNav = page.getByRole('navigation', { name: 'App 顶部导航' });
  await form.getByRole('button', { name: /任课老师/ }).click();
  await expect(teacherNav.getByText(availabilityHint, { exact: true })).toBeVisible();
  // 任课老师是单选、底部没有工具栏，但安全区得有一层 surface 衬底：
  // 不然 home 指示条会落在页面灰底上，看着像指示条背景透明。
  const teacherSafeArea = page.locator('.person-picker-safe-area');
  await expect(teacherSafeArea).toHaveCount(1);
  await expect(teacherSafeArea).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('main', { name: '选择老师' }).getByRole('button', { name: '李老师', exact: true }).click();
  await form.getByRole('button', { name: /助教/ }).click();
  await expect(teacherNav.getByText(availabilityHint, { exact: true })).toBeVisible();
  await page.getByRole('main', { name: '选择老师' }).getByRole('button', { name: '周老师', exact: true }).click();
  // 多选点人直接进「已选」；点「确定」先弹已选让人设角色，弹窗里再点确定才提交。
  const teacherFooter = page.locator('.student-picker-footer');
  await teacherFooter.getByRole('button', { name: '确定', exact: true }).click();
  const selectedTeachers = page.getByRole('dialog', { name: /^已选老师/ });
  await expect(selectedTeachers.getByRole('button', { name: /周老师的角色/ })).toHaveText('选择角色');
  await selectedTeachers.getByRole('button', { name: /周老师的角色/ }).click();
  await page.getByRole('dialog', { name: '周老师', exact: true }).getByRole('radio', { name: '助教', exact: true }).click();
  await expect(selectedTeachers.getByRole('button', { name: /周老师的角色/ })).toHaveText('助教');
  await page.locator('.sheet-footer').getByRole('button', { name: '确定', exact: true }).click();
  await expect(form.getByRole('button', { name: /助教/ })).toContainText('已选 3 人');

  await form.getByRole('button', { name: /重复规则/ }).click();
  const repeat = page.getByRole('dialog', { name: '设置重复规则', exact: true });
  // 只排一次就一节课，跳过节假日会把它整节跳掉，所以不出现这个操作；换成其它规则才出现。
  await expect(repeat.getByText('跳过节假日', { exact: true })).toHaveCount(0);
  await repeat.getByText('自由排课', { exact: true }).click();
  await expect(repeat.getByText('跳过节假日', { exact: true })).toBeVisible();
  await repeat.getByText('只排一次', { exact: true }).click();
  await expect(repeat.getByText('跳过节假日', { exact: true })).toHaveCount(0);
  await repeat.getByText('自由排课', { exact: true }).click();
  // 「最多排课数量」只属于按周排课：自由排课手点出来的日期本身就是最终结果。
  await expect(repeat.getByRole('textbox', { name: '最多排课数量' })).toHaveCount(0);
  await repeat.getByRole('button', { name: /上课日期/ }).click();
  const dateSheet = page.getByRole('dialog', { name: '添加上课日期' });
  await dateSheet.getByRole('button', { name: '2026-11-25', exact: true }).click();
  await dateSheet.getByRole('button', { name: '确定' }).click();
  await expect(repeat.getByRole('button', { name: /上课日期/ })).toContainText('已选 1 天');
  await repeat.getByRole('button', { name: '确定', exact: true }).click();
  await expect(repeatField).toContainText('自由排课');
  await expect(repeatField).toContainText('2026-11-25');
  await expect(repeatField).toContainText('预计排课：1 节');
  await repeatField.click();

  await repeat.getByText('按周排课', { exact: true }).click();
  await repeat.getByRole('button', { name: '每周三', exact: true }).click();
  // 起止日期已合并成一个字段，点开用区间日历连选两天。
  await repeat.getByRole('button', { name: /^排课起始日期/ }).click();
  const rangeSheet = page.getByRole('dialog', { name: '选择排课起始日期' });
  await rangeSheet.getByRole('button', { name: '2026-11-18', exact: true }).click();
  await rangeSheet.getByRole('button', { name: '2026-11-25', exact: true }).click();
  await expect(rangeSheet.locator('.sheet-actions-note')).toHaveText('2026-11-18 至 2026-11-25');
  await rangeSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(repeat.getByRole('button', { name: /^排课起始日期/ })).toContainText('2026-11-18 至 2026-11-25');
  // 区间里能排 2 节；填了上限就只排前 1 节，并说明截断前后各几节。
  const maxCount = repeat.getByRole('textbox', { name: '最多排课数量', exact: true });
  await expect(maxCount).toHaveValue('');
  await maxCount.fill('1');
  await expect(repeat.locator('.schedule-repeat-count')).toHaveText('1 节');
  await expect(repeat.getByText('已按上限取前 1 节，区间内共 2 节', { exact: true })).toBeVisible();
  // 清空就回到按区间排满，后面照旧排两节。
  await maxCount.fill('');
  await expect(repeat.locator('.schedule-repeat-count')).toHaveText('2 节');
  await repeat.getByRole('button', { name: '确定', exact: true }).click();

  await form.getByRole('button', { name: /上课时段/ }).click();
  const presets = page.getByRole('dialog', { name: '上课时段', exact: true });
  await expect(presets.getByRole('radio')).toHaveCount(9);
  await presets.getByRole('radio', { name: '自定义时段', exact: true }).click();
  const time = page.getByRole('dialog', { name: '自定义时段', exact: true });
  await time.getByRole('button', { name: /^开始时间/ }).click();
  await time.getByRole('option', { name: '08时', exact: true }).click();
  await time.getByRole('option', { name: '30分', exact: true }).click();
  // 时长由滚轮给出（左时右分），结束时间自动推导，不接受单独选择。
  await time.getByRole('button', { name: /^时长/ }).click();
  await time.getByRole('option', { name: '00时', exact: true }).click();
  await time.getByRole('option', { name: '50分', exact: true }).click();
  await expect(time.getByText('09:20', { exact: true })).toBeVisible();
  await time.getByRole('button', { name: '确定' }).click();
  await expect(form.getByRole('button', { name: /上课时段/ }).getByText('50 分钟', { exact: true })).toBeVisible();
  await expect(roomField).toHaveAccessibleName(/必填/);
  await save.click();
  await expect(page.getByText('请选择上课教室', { exact: true })).toBeVisible();
  const closePicker = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '关闭', exact: true });
  const teacherPicker = page.getByRole('main', { name: '选择老师' });
  await form.getByRole('button', { name: /任课老师/ }).click();
  await expect(teacherNav.getByText(availabilityHint, { exact: true })).toHaveCount(0);
  await expect(teacherNav.getByText(/课节时段.*08:30–09:20/)).toBeVisible();
  await expect(teacherPicker.getByRole('button', { name: /^李老师/ })).toContainText('冲突');
  await expect(teacherPicker.getByRole('button', { name: '方雨晴', exact: true }).locator('.person-picker-availability-status')).toHaveCount(0);
  // 单选、多选用的是同一页：名单上方报全部老师人数，组织架构里每一行只报自己直属的人。
  await expect(teacherPicker.locator('.teacher-picker-count')).toHaveText(/^共 \d+ 人$/);
  await closePicker.click();
  await form.getByRole('button', { name: /助教/ }).click();
  await expect(teacherPicker.getByRole('button', { name: /^王老师/ })).toContainText('冲突');
  await closePicker.click();
  await roomField.click();
  await expect(roomPicker.getByText('班级所在校区：城东校区', { exact: true })).toBeVisible();
  // 时段定了：标题下面改成报这个时段，和选择老师页同一句，不再提示「先选时段」。
  await expect(roomPicker).toHaveAccessibleDescription(/课节时段.*08:30–09:20/);
  const bookedRoom = roomPicker.locator('.ssx-radio-label').filter({ hasText: /^教室 01/ });
  await expect(bookedRoom).toContainText('冲突');
  await expect(roomPicker.locator('.ssx-radio-label').filter({ hasText: /^教室 02/ })).toContainText('空闲');
  // 忙闲开关不在弹层里：正式业务按上课时段自动判断，预览里放右侧「页面配置」。
  await expect(roomPicker.getByRole('switch', { name: '显示教室忙闲' })).toHaveCount(0);
  await bookedRoom.click();
  await save.click();
  // 冲突用底部弹层：每条冲突一张卡片，撞上的字段行尾标危险色「冲突」；底部只留一个「返回修改」。
  const warning = page.getByRole('dialog', { name: '发现上课冲突' });
  await expect(warning).toContainText('系统中已有 1 条数据与当前排课存在冲突');
  await expect(warning.locator('.sheet-footer .button')).toHaveText(['返回修改']);
  await expect(warning.getByRole('button', { name: '仍然保存' })).toHaveCount(0);
  const warningCards = warning.locator('.schedule-conflict-card');
  await expect(warningCards).toHaveCount(1);
  await expect(warningCards.locator('.schedule-conflict-kind')).toHaveText('排课');
  await expect(warningCards.locator('.schedule-conflict-card-head strong')).toHaveText('少儿水彩 · A 班');
  // 默认只露前 4 行字段，点「展开」后全部展示。
  await expect(warningCards.locator('.schedule-conflict-row')).toHaveCount(4);
  const warningToggle = warningCards.locator('.schedule-conflict-toggle');
  await expect(warningToggle).toContainText('展开');
  await warningToggle.click();
  await expect(warningToggle).toContainText('收起');
  await expect(warningCards.locator('.schedule-conflict-row')).toHaveCount(9);
  expect(await warningCards.locator('.schedule-conflict-row').evaluateAll(list => list.map(row => ({
    label: row.querySelector('dt')?.textContent,
    value: row.querySelector('dd')?.textContent,
    conflict: Boolean(row.querySelector('.schedule-conflict-flag')),
  })))).toEqual([
    { label: '日期', value: '2026-11-25', conflict: false },
    { label: '时间', value: '08:30–09:20', conflict: false },
    { label: '校区', value: '城东校区', conflict: false },
    { label: '教室', value: '教室 01', conflict: true },
    { label: '任课老师', value: '李老师', conflict: true },
    { label: '助教', value: '王老师、陈老师', conflict: true },
    { label: '班级', value: '少儿水彩 · A 班', conflict: true },
    { label: '课程', value: '少儿水彩', conflict: false },
    { label: '状态', value: '已上课', conflict: false },
  ]);
  await warning.getByRole('button', { name: '返回修改', exact: true }).click();
  await expect(warning).toHaveCount(0);
  // 只能返回修改：换个不冲突的时段（15:00–16:30）再保存才放行。
  await form.getByRole('button', { name: /上课时段/ }).click();
  await page.getByRole('dialog', { name: '上课时段', exact: true }).getByRole('radio', { name: '15:00–16:30', exact: true }).click();
  await save.click();
  await expect(page.getByText('已新增 2 节课', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '回到今天', exact: true }).click();
  const day = page.getByRole('region', { name: '当天课程安排' });
  await expect(day.getByText('少儿水彩 · A 班', { exact: true })).toHaveCount(2);
});

test('online lesson keeps the room field visible as optional and labels the toggle as online lesson', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学' }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '快速排课', exact: true }).click();

  const form = page.getByRole('main', { name: '新增排课' });
  const other = form.getByRole('group', { name: '其他' });
  const roomField = other.getByRole('button', { name: /上课教室/ });
  const onlineToggle = other.getByRole('checkbox', { name: '设为线上课', exact: true });
  await expect(other.getByText('设为在线课', { exact: true })).toHaveCount(0);
  await expect(onlineToggle).toBeVisible();
  // 未勾选线上课时教室是必填。
  await expect(roomField).toHaveAccessibleName(/必填/);

  // 先定班级：选教室才点得开。
  await form.getByRole('button', { name: /上课班级/ }).click();
  await page.getByRole('main', { name: '选择上课班级', exact: true }).getByRole('radio', { name: '创意手工 · A 班', exact: true }).click();

  // 勾选线上课后：教室行不隐藏，只是去掉必填星，仍然点得开选择层。
  await onlineToggle.click();
  await expect(roomField).toBeVisible();
  await expect(roomField).toHaveAccessibleName(/上课教室/);
  await expect(roomField).not.toHaveAccessibleName(/必填/);
  await roomField.click();
  const roomPicker = page.getByRole('dialog', { name: '选择上课教室', exact: true });
  await expect(roomPicker).toBeVisible();
  await roomPicker.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(roomPicker).toHaveCount(0);

  // 不选教室也能保存：线上课不占教室。
  await form.getByRole('button', { name: /上课时段/ }).click();
  await page.getByRole('dialog', { name: '上课时段', exact: true }).getByRole('radio', { name: '14:00–15:00', exact: true }).click();
  await expect(roomField).toContainText('请选择');
  await page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.getByText('请选择上课教室', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: '发现上课冲突' })).toHaveCount(0);
  await expect(page.getByText('已新增 1 节课', { exact: true })).toBeVisible();
  // 保存后按线上课落库：教室写成「在线课堂」并挂「线上课」标签。
  const day = page.getByRole('region', { name: '当天课程安排' });
  const addedCard = day.getByRole('listitem').filter({ hasText: '14:00' }).filter({ hasText: '创意手工 · A 班' });
  await expect(addedCard.locator('.schedule-online-tag')).toHaveText('线上课');
  await expect(addedCard.locator('.schedule-course-desc')).toContainText('在线课堂');
});

test('scheduling form only offers course switching when the class has several courses', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学' }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '快速排课', exact: true }).click();

  const form = page.getByRole('main', { name: '新增排课' });
  const classField = form.getByRole('button', { name: /上课班级/ });
  const classPicker = page.getByRole('main', { name: '选择上课班级', exact: true });
  const classCard = form.locator('.schedule-form-class-card');

  // 只挂一门课的班级：课程名是死的，没有下拉。
  await classField.click();
  await classPicker.getByRole('radio', { name: '创意手工 · A 班', exact: true }).click();
  await expect(classCard).toContainText('创意手工');
  await expect(form.getByRole('button', { name: /上课课程/ })).toHaveCount(0);

  // 挂了多门课的班级：课程名变成一个带书本图标和下拉箭头的按钮，弹层只列这个班自己的课程，切换不动班级。
  await classField.click();
  await classPicker.getByRole('radio', { name: '语文提升 · B 班', exact: true }).click();
  const courseButton = form.getByRole('button', { name: /切换课程：当前 语文课/ });
  await expect(courseButton).toBeVisible();
  // 书本图标 + 右侧下拉箭头；可切换时文字比其它明细深一档。
  await expect(courseButton.locator('svg')).toHaveCount(2);
  await expect(courseButton).toHaveAttribute('data-switchable', 'true');
  await expect(courseButton).toHaveCSS('color', 'rgb(78, 89, 105)');
  await courseButton.click();
  const coursePicker = page.getByRole('dialog', { name: '切换课程', exact: true });
  // 一个班就挂这么几门课，弹层里不再给搜索和筛选，标题下面直接是列表。
  await expect(coursePicker.getByRole('radio')).toHaveCount(2);
  await expect(coursePicker.getByRole('textbox')).toHaveCount(0);
  await expect(coursePicker.getByRole('button', { name: '筛选课程', exact: true })).toHaveCount(0);
  await coursePicker.getByText('阅读写作', { exact: true }).click();
  await expect(classCard).toContainText('阅读写作');
  await expect(classField).toContainText('语文提升 · B 班');
});

test('display-mode sheet uses flat options and only changes the week grid on confirm', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('group', { name: '课表视图切换' }).getByRole('button', { name: '周', exact: true }).click();

  const rail = page.locator('.schedule-slot-rail');
  // 默认是「按时段」：上午 / 下午 / 晚上三段。
  await expect(rail).toHaveText(['上午', '下午', '晚上']);
  await page.getByRole('button', { name: '编辑时段', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: '课表显示方式', exact: true });
  // 两个平铺标签，不是纵向单选列表；选中项转品牌色，标题下有一行说明。
  await expect(sheet.locator('.sheet-choice-grid .sheet-choice-option')).toHaveText(['按时段', '按时间范围']);
  await expect(sheet.locator('.sheet-choice-option[aria-pressed="true"]')).toHaveText('按时段');
  await expect(sheet.locator('.sheet-choice-hint')).toContainText('上午 / 下午 / 晚上');
  await expect(sheet.getByRole('button', { name: '确定', exact: true })).toBeVisible();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(0);
  // 组标题「展示方式」只留给读屏，不占一行。
  await expect(sheet.locator('.sheet-choice-section h3')).toHaveClass(/sr-only/);

  // 换到「按时间范围」：默认就摆好三段，和截图一致。每段是一整行区间，左边实心减号删除。
  await sheet.locator('.sheet-choice-grid').getByRole('button', { name: '按时间范围', exact: true }).click();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(3);
  await expect(sheet.locator('.schedule-range-start')).toHaveText(['08:00', '12:00', '18:00']);
  await expect(sheet.locator('.schedule-range-end')).toHaveText(['12:00', '18:00', '21:00']);
  await expect(sheet.locator('.schedule-range-remove').first().locator('use')).toHaveAttribute('href', /SSX-minus-circle-fill/);
  await expect(sheet.getByRole('button', { name: '添加范围', exact: true }).locator('use')).toHaveAttribute('href', /SSX-plus-circle-fill/);
  // 两列对齐：圆加号与圆减号同一竖线，「添加范围」文字与区间框左边缘同一竖线。
  const align = await sheet.evaluate(el => {
    const x = (selector: string) => el.querySelector(selector)?.getBoundingClientRect().x ?? NaN;
    const add = el.querySelector('.schedule-range-add');
    const label = [...(add?.childNodes ?? [])].find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    const range = document.createRange();
    if (label) range.selectNodeContents(label);
    return {
      minus: x('.schedule-range-remove svg'),
      plus: x('.schedule-range-add svg'),
      field: x('.schedule-range-field'),
      label: label ? range.getBoundingClientRect().x : NaN,
    };
  });
  expect(align.plus).toBeCloseTo(align.minus, 0);
  expect(align.label).toBeCloseTo(align.field, 0);
  // 可以加一段，接在上一段结束处；点整行区间单独弹出一层「时 / 分 – 时 / 分」四列滚轮。
  await sheet.getByRole('button', { name: '添加范围', exact: true }).click();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(4);
  await expect(sheet.locator('.schedule-range-start')).toHaveText(['08:00', '12:00', '18:00', '21:00']);
  await expect(sheet.locator('.schedule-range-end')).toHaveText(['12:00', '18:00', '21:00', '23:00']);
  await sheet.getByRole('button', { name: /第 1 段时间范围 08:00–12:00/ }).click();
  const picker = page.getByRole('dialog', { name: '选择时间范围', exact: true });
  await expect(picker.locator('.wheel-picker-column')).toHaveCount(4);
  // 时间区间滚轮弹层的标题留着（主弹层那行组标题已在上面断言省略）。
  await expect(picker.locator('.sheet-heading')).toContainText('选择时间范围');
  // 滚轮不塞在列表里：主弹层一行滚轮都没有。
  await expect(sheet.locator('.wheel-picker')).toHaveCount(0);

  // 时间段重叠 / 重复：滚的时候不打断、不加红字，点确定才用轻提示说一声；
  // 提示完弹层不收起，人还在里面改，只有主动取消才收起并恢复原来的数据。
  await picker.getByRole('button', { name: '取消', exact: true }).click();
  await sheet.getByRole('button', { name: /第 2 段时间范围 12:00–18:00/ }).click();
  await picker.locator('.wheel-picker-column').first().getByText('08时', { exact: true }).click();
  await expect(sheet.locator('.sheet-choice-error')).toHaveCount(0);
  await picker.getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.locator('.toast-message')).toContainText('时间重叠');
  await expect(picker).toBeVisible();
  await expect(picker.locator('.wheel-picker-option[aria-selected="true"]').first()).toHaveText('08时');
  // 不关弹层，直接把结束时间滚到 12:00：与第 1 段完全重复，再提示一次。
  await picker.locator('.wheel-picker-column').nth(2).getByText('12时', { exact: true }).click();
  await picker.getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.locator('.toast-message')).toContainText('时间段重复');
  await expect(picker).toBeVisible();
  // 主动取消才收起：草稿丢弃，列表还是原来的 12:00–18:00。
  await picker.getByRole('button', { name: '取消', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /第 2 段时间范围 12:00–18:00/ })).toBeVisible();
  await expect(sheet.getByRole('alert')).toHaveCount(0);

  // 关掉不点确定：草稿丢弃，周课表还是原来的固定三段。
  await sheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(rail).toHaveText(['上午', '下午', '晚上']);

  // 确定才写回：四段区间落到周课表的时间轴上。
  await page.getByRole('button', { name: '编辑时段', exact: true }).click();
  await expect(sheet.locator('.sheet-choice-option[aria-pressed="true"]')).toHaveText('按时段');
  await sheet.locator('.sheet-choice-grid').getByRole('button', { name: '按时间范围', exact: true }).click();
  await sheet.getByRole('button', { name: '添加范围', exact: true }).click();
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.locator('.schedule-slot-start')).toHaveText(['08:00', '12:00', '18:00', '21:00']);
  await expect(page.locator('.schedule-slot-end')).toHaveText(['12:00', '18:00', '21:00', '23:00']);

  // 切回「按时段」：区间行收起，时间轴回到三段。
  await page.getByRole('button', { name: '编辑时段', exact: true }).click();
  await sheet.locator('.sheet-choice-grid').getByRole('button', { name: '按时段', exact: true }).click();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(0);
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(rail).toHaveText(['上午', '下午', '晚上']);
});

test('teacher picker narrows the list by subject and grade from the search row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await page.getByRole('dialog', { name: '课表场景', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();
  await page.getByRole('button', { name: '添加或设置时段', exact: true }).click();
  await page.getByRole('menuitem', { name: /选择老师/ }).click();

  const picker = page.getByRole('main', { name: '选择老师' });
  const filter = picker.getByRole('button', { name: '筛选老师', exact: true });
  const count = picker.locator('.teacher-picker-count');

  // 入口挂在搜索框右边：搜索行里最后一个元素，和搜索框并排、贴行尾。
  await expect(picker.locator('.search-actions > .sheet-filter-trigger')).toHaveCount(1);
  const entryBox = (await picker.locator('.app-search-trigger').boundingBox())!;
  const filterBox = (await filter.boundingBox())!;
  expect(filterBox.x).toBeGreaterThan(entryBox.x + entryBox.width);
  expect(filterBox.width).toBe(36);
  // 没设条件时按钮是灰的（data-active 只在筛选中时出现）。
  expect(await filter.getAttribute('data-active')).toBeNull();
  await expect(count).toHaveText('共 30 人');

  await filter.click();
  const sheet = page.getByRole('dialog', { name: '筛选老师', exact: true });
  // 组标题本身是按钮：选中项之后名字里会多一句「已选 N 项」，所以按前缀找。
  const subjectToggle = sheet.getByRole('button', { name: /^科目/ });
  const gradeToggle = sheet.getByRole('button', { name: /^年级/ });
  const subjectGroup = sheet.getByRole('group', { name: '科目' });
  const gradeGroup = sheet.getByRole('group', { name: '年级' });
  // 两组默认摊开、「全部」默认选中：一进来就看得到有哪些条件，也知道当前是不限。
  await expect(subjectToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(gradeToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(subjectGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(gradeGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // 组能收起：收起来只剩组标题，展开恢复标签。
  await subjectToggle.click();
  await expect(subjectToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(subjectGroup).toBeHidden();
  await subjectToggle.click();
  await expect(subjectGroup.getByRole('button', { name: '美术', exact: true })).toBeVisible();

  // 选了科目，「全部」自动让位，不再同时亮着。
  await subjectGroup.getByRole('button', { name: '美术', exact: true }).click();
  await expect(subjectGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  // 确定后列表当场收窄，按钮转主色。
  await expect(count).toHaveText('共 8 人');
  await expect(filter).toHaveAttribute('data-active', 'true');
  await expect(picker.locator('.student-picker-row')).toHaveCount(8);

  // 再叠加年级：两个维度是同一次筛选，交集比单科更窄。
  await filter.click();
  await expect(subjectGroup.getByRole('button', { name: '美术', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await gradeGroup.getByRole('button', { name: '初中', exact: true }).click();
  await expect(subjectToggle).toContainText('已选 1 项');
  await expect(gradeToggle).toContainText('已选 1 项');
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(count).toHaveText('共 1 人');
  await expect(picker.locator('.student-picker-row')).toHaveCount(1);

  // 重置只清弹层草稿，点确定后回到全量，按钮也跟着褪回灰色。
  await filter.click();
  await sheet.getByRole('button', { name: '重置', exact: true }).click();
  await expect(subjectGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(gradeGroup.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(count).toHaveText('共 30 人');
  expect(await filter.getAttribute('data-active')).toBeNull();
});

test('picking a visible teacher keeps the multi-select list scroll still', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await page.getByRole('dialog', { name: '课表场景', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();
  await page.getByRole('button', { name: '添加或设置时段', exact: true }).click();
  await page.getByRole('menuitem', { name: /选择老师/ }).click();

  const picker = page.getByRole('main', { name: '选择老师' });
  const rows = picker.locator('.student-picker-row');
  // 先把列表滚到中间，再点一个本来就完整可见的老师：定位只在看不全时才补滚动，这里一点都不该动。
  // 用脚本点：Playwright 的 click() 自己会把元素滚进视野，测不出这个。
  await picker.evaluate(el => { el.scrollTop = 260; });
  const before = await picker.evaluate(el => el.scrollTop);
  const row = rows.nth(6);
  // 点头像飞进「已选」：和学生多选共用同一套动效，别只留计数变化。
  const flight = picker.evaluate(el => new Promise<number>(resolve => {
    let seen = 0;
    let frames = 0;
    const tick = () => {
      if (el.ownerDocument.querySelector('.person-picker-avatar-flight')) seen += 1;
      frames += 1;
      if (frames < 80) requestAnimationFrame(tick); else resolve(seen);
    };
    requestAnimationFrame(tick);
  }));
  await row.evaluate(el => (el as HTMLElement).click());
  // 老师课表选老师不分角色，点一下就直接进「已选」。
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  expect(await flight).toBeGreaterThan(0);
  await expect.poll(() => picker.evaluate(el => el.scrollTop)).toBe(before);

  // 反过来：点一个看不全的行，只补最少的一段把它带进视野，不会拉到居中。
  await picker.evaluate(el => { el.scrollTop = 500; });
  const hidden = rows.nth(2);
  await hidden.evaluate(el => (el as HTMLElement).click());
  const geometry = await picker.evaluate(el => {
    const row = el.querySelectorAll('.student-picker-row')[2].getBoundingClientRect();
    const list = el.getBoundingClientRect();
    return { rowTop: row.top, listTop: list.top, scrollTop: el.scrollTop };
  });
  expect(geometry.rowTop).toBeCloseTo(geometry.listTop, 0);
});

test('coming back from the teacher picker keeps the schedule scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await page.getByRole('dialog', { name: '课表场景', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();

  const scroller = page.locator('main.product-scroll');
  await scroller.evaluate(el => { el.scrollTop = 60; });
  const before = await scroller.evaluate(el => el.scrollTop);
  expect(before).toBeGreaterThan(0);

  // 选择老师会把课表整页顶掉（DOM 卸载），回来时位置得还回去。
  // 用脚本点：Playwright 的 click 会把目标滚进视野，顺手把课表滚回顶部，测不出这件事。
  await page.getByRole('button', { name: '添加或设置时段', exact: true }).evaluate(el => (el as HTMLElement).click());
  await page.getByRole('menuitem', { name: /选择老师/ }).click();
  const picker = page.getByRole('main', { name: '选择老师' });
  await picker.getByRole('button', { name: /周老师/ }).click();
  await page.locator('.student-picker-footer').getByRole('button', { name: '确定', exact: true }).click();

  await expect(page.getByRole('main', { name: /老师课表/ })).toBeVisible();
  await expect.poll(() => page.locator('main.product-scroll').evaluate(el => el.scrollTop)).toBe(before);
});

test('adding students can check the slot conflict before confirming', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();

  // 11-24 10:00 的阅读写作：这个时段有别的班的课，名单里能同时看到冲突和空闲。
  const lesson = page.locator('.schedule-week-lesson').filter({ hasText: '阅读写作' }).first();
  await lesson.click();
  const details = page.locator('.schedule-detail-page');
  const roster = details.getByRole('list', { name: '上课学员名单' });
  const beforeCount = await roster.getByRole('listitem').count();

  async function openAddStudent() {
    await details.getByRole('button', { name: '更多', exact: true }).click();
    await page.getByRole('menu', { name: '排课操作', exact: true }).getByRole('menuitem', { name: '加入学员', exact: true }).click();
    // 「怎么加」的面板会叠在选人页上，叠着的时候整页 inert，role 查询取不到。
    const picker = page.locator('main[aria-label="添加学员"]');
    await expect(picker).toBeVisible();
    return picker;
  }

  const studentRow = (picker: ReturnType<typeof page.locator>, name: string) =>
    picker.locator('.student-picker-row').filter({ hasText: name });
  const confirm = () => page.locator('.student-picker-footer').getByRole('button', { name: '确定', exact: true });
  const conflictCheck = page.getByRole('checkbox', { name: '检查时段冲突', exact: true });
  const conflictSheet = page.getByRole('dialog', { name: /^时段冲突/ });

  // 勾选摆在工具栏上边单独一条，不动工具栏本身。
  let picker = await openAddStudent();
  await expect(conflictCheck).toBeVisible();
  const stripBox = (await page.locator('.student-picker-conflict-bar').boundingBox())!;
  const footerBox = (await page.locator('.student-picker-footer').boundingBox())!;
  expect(Math.round(stripBox.y + stripBox.height)).toBeLessThanOrEqual(Math.round(footerBox.y));
  await expect(conflictCheck).not.toBeChecked();

  // 学员忙闲状态默认隐藏，仅保留冲突检查开关。
  await expect(picker.locator('.person-picker-availability-status')).toHaveCount(0);

  // 不勾就直接加：选一个冲突的、一个空闲的，点确定不该弹冲突层。
  await studentRow(picker, '何沐').click();
  await studentRow(picker, '陈小宇').click();
  await confirm().click();
  await expect(conflictSheet).toHaveCount(0);
  // 选完人才问怎么加：面板压在选人页上，点了动作才回详情。
  const addModeSheet = page.getByRole('dialog', { name: '加入学员', exact: true });
  await expect(addModeSheet).toBeVisible();
  await expect(addModeSheet).toContainText('已选 2 位学员');
  await expect(picker).toBeVisible();
  await addModeSheet.getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(details).toBeVisible();
  await expect(roster.getByRole('listitem')).toHaveCount(beforeCount + 2);
  await expect(roster.getByRole('listitem').filter({ hasText: '何沐' })).toBeVisible();

  // 勾上再确认：冲突的先列出来，选择移除还是取消。
  picker = await openAddStudent();
  await studentRow(picker, '许乐').click();
  await conflictCheck.click();
  await expect(conflictCheck).toBeChecked();
  await confirm().click();

  await expect(conflictSheet).toBeVisible();
  await expect(conflictSheet).toContainText('这些学员在这个课节时段已排了别的课');
  const conflictRows = conflictSheet.locator('.student-picker-row');
  await expect(conflictRows).toHaveCount(1);
  await expect(conflictRows.first()).toContainText('许乐');
  await expect(conflictSheet.getByRole('button', { name: '取消', exact: true })).toBeVisible();

  // 先点取消：留在这一页，人还选着，什么都没加。
  await conflictSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(conflictSheet).toHaveCount(0);
  await expect(picker).toBeVisible();
  await expect(studentRow(picker, '许乐')).toHaveAttribute('aria-pressed', 'true');

  // 全都冲突时点移除：人从选中里剔掉，留在列表让他重选，课也不变。
  await confirm().click();
  await conflictSheet.getByRole('button', { name: '弃选冲突学员', exact: true }).click();
  await expect(conflictSheet).toHaveCount(0);
  await expect(picker).toBeVisible();
  await expect(addModeSheet).toHaveCount(0);
  await expect(studentRow(picker, '许乐')).toHaveAttribute('aria-pressed', 'false');

  // 再选一个冲突 + 一个别校区的空闲：移除冲突后，空闲的留在选中里，等人再点确定。
  await studentRow(picker, '许乐').click();
  await picker.getByRole('button', { name: '城东校区', exact: true }).click();
  await page.getByRole('dialog', { name: '选择校区' }).getByRole('radio', { name: '全部校区' }).click();
  await studentRow(picker, '王欣然').click();
  await confirm().click();
  await expect(conflictSheet).toBeVisible();
  await expect(conflictSheet.locator('.student-picker-row')).toHaveCount(1);
  await conflictSheet.getByRole('button', { name: '弃选冲突学员', exact: true }).click();
  await expect(conflictSheet).toHaveCount(0);
  // 移除只把撞课的剔掉，不替他决定「就这么加」：动作面板要等他自己再点一次确定。
  await expect(picker).toBeVisible();
  await expect(addModeSheet).toHaveCount(0);
  await expect(studentRow(picker, '许乐')).toHaveAttribute('aria-pressed', 'false');
  await expect(studentRow(picker, '王欣然')).toHaveAttribute('aria-pressed', 'true');
  await confirm().click();
  await expect(addModeSheet).toContainText('已选 1 位学员');
  await addModeSheet.getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(details).toBeVisible();
  await expect(roster.getByRole('listitem')).toHaveCount(beforeCount + 3);
  await expect(roster.getByRole('listitem').filter({ hasText: '王欣然' })).toBeVisible();
  await expect(roster.getByRole('listitem').filter({ hasText: '许乐' })).toHaveCount(0);
});

test('undoing a removal can check the slot conflict first', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();

  // 11-24 10:00 的阅读写作本来就有三位已调出的学员：两个人这个时段有别的课，一个人空着。
  const details = page.locator('.schedule-detail-page');
  // 上面叠了一层弹层时，详情整块被标成 inert，role 查询连外层 dialog 都拿不到，只能按结构取。
  const roster = page.locator('ul[aria-label="上课学员名单"] > li');
  // 已调出学员现在是和「添加学员」同一个整页：列表在 main 里，底部操作栏是 main 的兄弟，
  // 所以整页取容器，别只取 main，否则勾选和按钮都落在外面。
  const removed = page.locator('.student-picker-page');
  const conflictSheet = page.getByRole('dialog', { name: /^时段冲突/ });
  const rowOf = (name: string) => removed.locator('.student-picker-row').filter({ hasText: name });
  const note = removed.locator('.student-picker-footer-count');
  const undo = removed.getByRole('button', { name: '撤销调出', exact: true });

  async function openRemoved() {
    await details.getByRole('button', { name: '更多', exact: true }).click();
    await page.getByRole('menu', { name: '排课操作', exact: true }).getByRole('menuitem', { name: '已调出学员', exact: true }).click();
    await expect(removed).toBeVisible();
  }

  await page.locator('.schedule-week-lesson').filter({ hasText: '阅读写作' }).first().click();
  const beforeCount = await roster.count();
  await openRemoved();

  // 学员忙闲状态默认隐藏，撤销时仍通过「检查上课冲突」弹层拦截撞课。
  await expect(removed.locator('.person-picker-availability-time')).toHaveCount(0);
  await expect(removed.locator('.person-picker-availability-status')).toHaveCount(0);
  // 固定名单不摆搜索与筛选，页面只留标题、名单和底部操作。
  await expect(removed.getByRole('button', { name: '搜索学员', exact: true })).toHaveCount(0);
  await expect(removed.locator('.student-picker-filter-bar')).toHaveCount(0);
  // 底部一条勾选横条，和「添加学员」同一套：默认勾上，撤销前先查一遍。
  const conflictCheck = removed.getByRole('checkbox', { name: '检查上课冲突', exact: true });
  await expect(conflictCheck).toBeChecked();

  // 选一个撞课的 + 一个空闲的，点撤销：先把撞课的摆出来。
  await rowOf('何沐').click();
  await rowOf('陈小宇').click();
  await expect(note).toContainText('已选 2 人');
  await undo.click();
  await expect(conflictSheet).toBeVisible();
  await expect(conflictSheet.locator('.student-picker-row')).toHaveCount(1);
  await expect(conflictSheet.locator('.student-picker-row').first()).toContainText('何沐');

  // 先点取消：留在这一页，人还选着，名单没动。
  await conflictSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(conflictSheet).toHaveCount(0);
  await expect(removed).toBeVisible();
  await expect(note).toContainText('已选 2 人');
  // 整页顶掉了详情，这一层看不到上课名单；回到详情后才会有。
  await expect(roster).toHaveCount(0);

  // 再点弃选冲突学员：只把撞课的从选中里剔掉、收起弹层，人还留在这一页。
  await undo.click();
  await conflictSheet.getByRole('button', { name: '弃选冲突学员', exact: true }).click();
  await expect(conflictSheet).toHaveCount(0);
  await expect(removed).toBeVisible();
  await expect(roster).toHaveCount(0);
  // 不替他决定「就这么调回来」：空闲的那位还选着，得自己再点一次撤销。
  await expect(note).toContainText('已选 1 人');
  await expect(rowOf('陈小宇')).toHaveAttribute('aria-pressed', 'true');
  await expect(rowOf('何沐')).toHaveAttribute('aria-pressed', 'false');
  const confirmUndo = () => page.getByRole('dialog', { name: '撤销调出', exact: true }).getByRole('button', { name: '确认撤销', exact: true }).click();
  await undo.click();
  await expect(conflictSheet).toHaveCount(0);
  await confirmUndo();
  await expect(removed).toHaveCount(0);
  await expect(roster).toHaveCount(beforeCount + 1);
  await expect(roster.filter({ hasText: '陈小宇' })).toBeVisible();

  // 全员都不撞课时不弹层：只选一个空闲的人，一次调回。
  await openRemoved();
  await rowOf('宋语桐').click();
  await undo.click();
  await expect(conflictSheet).toHaveCount(0);
  await confirmUndo();
  await expect(roster).toHaveCount(beforeCount + 2);
  await expect(roster.filter({ hasText: '宋语桐' })).toBeVisible();

  // 取消勾选就照调不拦：这条横条是个开关，不是摆设。
  await openRemoved();
  await removed.getByRole('checkbox', { name: '检查上课冲突', exact: true }).click();
  await expect(removed.getByRole('checkbox', { name: '检查上课冲突', exact: true })).not.toBeChecked();
  await rowOf('王梓涵').click();
  await undo.click();
  await expect(conflictSheet).toHaveCount(0);
  await confirmUndo();
  await expect(roster).toHaveCount(beforeCount + 3);
  await expect(roster.filter({ hasText: '王梓涵' })).toBeVisible();
});

test('修改排课可以在助教下面更换上课教室', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  const details = page.locator('.schedule-detail-page');
  await details.getByRole('button', { name: '修改排课', exact: true }).click();
  const editSheet = page.getByRole('dialog', { name: '修改排课', exact: true });
  await expect(editSheet).toBeVisible();
  // 上课教室排在助教下面、上课日期上面，点开是带搜索的教室弹层。
  const editLabels = editSheet.locator('.rollcall-lesson-edit-body .base-cell-label');
  await expect(editLabels.nth(0)).toHaveText('任课老师');
  await expect(editLabels.nth(1)).toHaveText('助教');
  await expect(editLabels.nth(2)).toHaveText('上课教室');
  await expect(editLabels.nth(3)).toHaveText('上课日期');
  const roomButton = editSheet.getByRole('button', { name: /上课教室/ });
  await expect(roomButton).toContainText('教室 01');
  await roomButton.click();
  const roomSheet = page.getByRole('dialog', { name: '选择上课教室', exact: true });
  await expect(roomSheet).toBeVisible();
  // 只列课节所在校区（城东）的教室，并在列表上方写清校区约束。
  await expect(roomSheet.getByText('班级所在校区：城东校区', { exact: true })).toBeVisible();
  await expect(roomSheet.getByRole('radio', { name: '教室 05', exact: true })).toBeVisible();
  await expect(roomSheet.getByRole('radio', { name: '教室 04', exact: true })).toHaveCount(0);
  // 教室弹层自带遮罩，且压在「修改排课」弹层之上：父层视口 z-index 不能高过这层遮罩。
  const stack = await page.evaluate(() => {
    const parentViewport = document.querySelector('.rollcall-lesson-edit-sheet')!.closest('.sheet-viewport')!;
    const stackedBackdrop = document.querySelector('.sheet-backdrop--stacked')!;
    return {
      parent: Number(getComputedStyle(parentViewport).zIndex),
      backdrop: Number(getComputedStyle(stackedBackdrop).zIndex),
    };
  });
  expect(stack.backdrop).toBeGreaterThanOrEqual(stack.parent);
  await roomSheet.getByRole('radio', { name: '教室 05', exact: true }).click();
  await expect(roomSheet).toHaveCount(0);
  await expect(roomButton).toContainText('教室 05');
  await editSheet.getByRole('button', { name: '保存', exact: true }).click();
  await expect(editSheet).toHaveCount(0);
  await expect(page.getByText('已保存修改', { exact: true })).toBeVisible();
  await expect(details).toContainText('城东校区 · 教室 05');
});

test('schedule detail opens a student roll call page built from shared controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  const details = page.locator('.schedule-detail-page');
  const detailNames = await details.getByRole('list', { name: '上课学员名单' })
    .locator('.schedule-detail-student-name').allInnerTexts();
  await details.getByRole('button', { name: '点名', exact: true }).click();

  const rollCall = page.locator('.rollcall-page main.product-scroll');
  await expect(rollCall).toBeVisible();
  await expect(page.getByRole('button', { name: '点名上课（0）', exact: true })).toBeVisible();
  // 标题换成班级名，下面一行小字提示沿用「选择老师」的组合。
  await expect(page.locator('.rollcall-page .person-picker-nav-title .app-page-title')).toHaveText('少儿水彩 · B 班');
  const rollCallNavTime = page.locator('.rollcall-page .person-picker-nav-title .person-picker-availability-time');
  await expect(rollCallNavTime).toContainText('14:00–15:00');
  // 导航时间行不再带「上课时间」前缀，直接是日期 + 时间。
  await expect(rollCallNavTime).not.toContainText('上课时间');
  const stats = page.locator('.rollcall-stats');
  // 全选出勤 / 全选课消这一行用浅灰底（3 号浅灰填充 #F7F8FA）。
  await expect(stats).toHaveCSS('background-color', 'rgb(247, 248, 250)');
  await expect(stats).toContainText(`出勤 0/${detailNames.length}`);
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('课消');
  await expect(stats.locator('.rollcall-stats-end').getByRole('checkbox', { name: '全选课消', exact: true })).toBeVisible();
  for (const dynamicCharge of [true, false]) {
    await page.evaluate(value => {
      window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value }, window.location.origin);
    }, dynamicCharge);
    await expect(stats.locator('.rollcall-stats-end')).toHaveText('课消');
  }
  await expect(rollCall.locator('.rollcall-list-sticky')).toHaveCSS('position', 'sticky');
  await expect(rollCall.locator('.rollcall-name')).toHaveText([...detailNames].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')));
  await expect(rollCall.locator('.ssx-avatar')).toHaveCount(detailNames.length);
  // 默认点名 v2，一个都不勾：固定课消行内是带边框的计费单元格（高 26px；未勾选时显示置灰的「不课消」，勾上后才显示「1 课时」）；
  // 课消摘要（「1 课程」等）在右侧计费列、单元格下面，不再占左侧信息区。
  await expect(rollCall.locator('.rollcall-select[data-checked]')).toHaveCount(0);
  await expect(rollCall.locator('.rollcall-row-charge')).toHaveCount(detailNames.length);
  await expect(rollCall.locator('.rollcall-row-charge[data-checked]')).toHaveCount(0);
  for (const cell of await rollCall.locator('.rollcall-row-charge').all()) {
    await expect(cell.locator('.ssx-checkbox-label')).toHaveText('不课消');
    await expect(cell).toHaveCSS('height', '26px');
  }
  await expect(rollCall.locator('.rollcall-student-info .rollcall-billing-summary')).toHaveCount(0);
  await expect(rollCall.locator('.rollcall-billing .rollcall-billing-summary')).toHaveCount(detailNames.length);
  const firstSummaryLayout = await rollCall.evaluate(el => {
    const row = el.querySelector('.rollcall-row')!;
    const box = (selector: string) => (row.querySelector(selector) as HTMLElement).getBoundingClientRect();
    const cell = box('.rollcall-row-charge');
    const summary = box('.rollcall-billing-summary');
    const button = box('.rollcall-billing .rollcall-course-btn');
    const billing = box('.rollcall-billing');
    return {
      gap: summary.top - cell.bottom,
      summaryHeight: summary.height,
      summaryBottom: summary.bottom,
      billingBottom: billing.bottom,
      cellRight: cell.right,
      summaryRight: summary.right,
      buttonRight: button.right,
      buttonWidth: button.width,
      buttonHeight: button.height,
      buttonTop: button.top,
      summaryTop: summary.top,
      billingWidth: billing.width,
    };
  });
  expect(firstSummaryLayout.gap).toBeCloseTo(4, 1);
  // 摘要行至少 20px，并一直延伸到行底（下面空白也是点击热区）。
  expect(firstSummaryLayout.summaryHeight).toBeGreaterThanOrEqual(32);
  expect(firstSummaryLayout.summaryBottom).toBeCloseTo(firstSummaryLayout.billingBottom, 1);
  expect(firstSummaryLayout.summaryRight).toBeCloseTo(firstSummaryLayout.cellRight, 1);
  expect(firstSummaryLayout.buttonRight).toBeCloseTo(firstSummaryLayout.cellRight, 1);
  expect(firstSummaryLayout.buttonWidth).toBeCloseTo(firstSummaryLayout.billingWidth, 1);
  // 摘要按钮保持 20px 行高，在单元格下方 4px 处；文字和右箭头垂直居中。
  expect(firstSummaryLayout.buttonHeight).toBeCloseTo(20, 1);
  expect(firstSummaryLayout.buttonTop).toBeCloseTo(firstSummaryLayout.summaryTop, 1);
  const firstSummaryAlign = await rollCall.evaluate(el => {
    const row = el.querySelector('.rollcall-row')!;
    const center = (selector: string) => {
      const node = row.querySelector(selector) as HTMLElement;
      const box = node.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    return { text: center('.rollcall-billing-summary .rollcall-course-summary'), arrow: center('.rollcall-billing-summary .rollcall-charge-icon') };
  });
  expect(firstSummaryAlign.text).toBeCloseTo(firstSummaryAlign.arrow, 1);
  await expect(rollCall.locator('.rollcall-trial, .rollcall-tags, .rollcall-camera')).toHaveCount(0);
  await expect(rollCall.getByRole('heading', { name: '学员列表' })).toBeVisible();
  // 学员列表标题右边是 28px 高、全圆角（胶囊形）的拍照点名按钮（带相机图标），点击提示暂未接入。
  const photoBtn = rollCall.getByRole('button', { name: '拍照点名', exact: true });
  await expect(photoBtn).toBeVisible();
  await expect(photoBtn).toHaveCSS('height', '28px');
  await expect(photoBtn).toHaveCSS('border-radius', '999px');
  await expect(photoBtn).toHaveCSS('color', 'rgb(78, 89, 105)');
  await expect(photoBtn.locator('svg')).toHaveCount(1);
  await expect(photoBtn.locator('svg')).toHaveAttribute('data-size', 'sm');
  const headingOffset = await rollCall.locator('.rollcall-list-heading').evaluate(el => {
    const h2 = el.querySelector<HTMLElement>('h2')!;
    const button = el.querySelector<HTMLElement>('.rollcall-photo-checkin-btn')!;
    return { h2Right: h2.offsetLeft + h2.offsetWidth, buttonLeft: button.offsetLeft };
  });
  expect(headingOffset.buttonLeft).toBeGreaterThanOrEqual(headingOffset.h2Right);
  await photoBtn.click();
  await expect(page.getByText('拍照点名暂未接入', { exact: true })).toBeVisible();

  for (const name of [detailNames[0], detailNames[detailNames.length - 1]]) {
    await rollCall.getByRole('button', { name: `查看${name}的学员资料`, exact: true }).click();
    const profile = page.getByRole('dialog', { name: `${name}的学员资料`, exact: true });
    await expect(profile.getByRole('term')).toHaveText(['学员类别', '缺勤统计']);
    await expect(profile.locator('.rollcall-student-actions').getByRole('button')).toHaveText(['拨打电话', '添加备注', '临时调课', '这节课设为试听', '移出']);
    await profile.getByRole('button', { name: '移出', exact: true }).click();
    await page.getByRole('dialog', { name: '移出学员', exact: true }).getByRole('button', { name: '取消', exact: true }).click();
    await expect(rollCall.locator('.rollcall-name')).toHaveCount(detailNames.length);
  }

  const firstProfileName = detailNames[0];
  const firstProfileTrigger = rollCall.getByRole('button', { name: `查看${firstProfileName}的学员资料`, exact: true });
  const firstProfile = page.getByRole('dialog', { name: `${firstProfileName}的学员资料`, exact: true });
  const firstNoteDialog = page.getByRole('dialog', { name: `${firstProfileName}的上课备注`, exact: true });
  await firstProfileTrigger.click();
  await firstProfile.getByRole('button', { name: '添加备注', exact: true }).click();
  await firstNoteDialog.getByRole('textbox', { name: '备注', exact: true }).fill('首次点名前记录');
  await firstNoteDialog.getByRole('button', { name: '保存', exact: true }).click();
  await firstProfileTrigger.click();
  await firstProfile.getByRole('button', { name: '编辑备注', exact: true }).click();
  await expect(firstNoteDialog.getByRole('textbox', { name: '备注', exact: true })).toHaveValue('首次点名前记录');
  await firstNoteDialog.getByRole('button', { name: '取消', exact: true }).click();

  // 顶部那个勾是全选：一次全勾、再一次全清。
  await stats.locator('.rollcall-select-all').click();
  await expect(stats).toContainText(`出勤 ${detailNames.length}/${detailNames.length}`);
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('课消');
  await expect(stats.locator('.rollcall-stats-end').getByRole('checkbox', { name: '全选课消', exact: true })).toBeChecked();
  await expect(rollCall.locator('.rollcall-row .rollcall-select[data-checked]')).toHaveCount(detailNames.length);
  await expect(rollCall.locator('.rollcall-row-charge[data-checked]')).toHaveCount(detailNames.length);
  for (const name of [...detailNames].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')).slice(0, 2)) {
    await rollCall.getByRole('button', { name: `选择${name}的课消课程`, exact: true }).click();
    const allocation = page.getByRole('dialog', { name: `${name}的课消`, exact: true });
    await expect(allocation.getByRole('group', { name: '已购课程订单' }).getByRole('checkbox')).toHaveCount(4);
    await allocation.getByRole('button', { name: '关闭弹层', exact: true }).click();
  }
  await stats.locator('.rollcall-select-all').click();
  await expect(stats).toContainText(`出勤 0/${detailNames.length}`);
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('课消');
  await expect(stats.locator('.rollcall-stats-end').getByRole('checkbox', { name: '全选课消', exact: true })).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[data-checked]')).toHaveCount(0);

  // 学员列表栏的添加入口复用详情页的选人与加入流程。
  const addStudent = rollCall.locator('.rollcall-list-header').getByRole('button', { name: '添加学员', exact: true });
  await addStudent.click();
  const picker = page.locator('main[aria-label="添加学员"]');
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: /林可/ }).first().click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await page.getByRole('dialog', { name: '加入学员', exact: true }).getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(page.locator('.rollcall-name')).toHaveCount(detailNames.length + 1);
  await expect(page.locator('.rollcall-avatar-tag')).toHaveText(['临加']);
  await expect(stats).toContainText(`出勤 0/${detailNames.length + 1}`);

  // 修改点名回显详情里的出勤人员，保存后详情和再次打开的勾选保持一致。
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await expect(rollCall).toHaveCount(0);
  // 从排课详情进点名，返回先落回这一节的排课详情，而不是直接掉回课表。
  await expect(details).toBeVisible();
  await expect(details.getByRole('heading', { name: '少儿水彩 · B 班', exact: true })).toBeVisible();
  await details.getByRole('button', { name: '返回', exact: true }).click();
  await expect(details).toHaveCount(0);
  const finishedLesson = page.locator('.schedule-week-lesson').first();
  await finishedLesson.click();
  const attendance = details.getByRole('heading', { name: /^出勤 6\/6/ });
  await expect(attendance).toBeVisible();
  const editAttendance = details.getByRole('button', { name: '修改点名', exact: true });
  await editAttendance.click();
  await expect(rollCall.locator('.rollcall-row .rollcall-select[data-checked]')).toHaveCount(6);
  await expect(stats.getByRole('checkbox', { name: '全选', exact: true })).toBeChecked();
  const studentRow = rollCall.getByRole('listitem').filter({ hasText: '周子涵' });
  const fixedCharge = studentRow.getByRole('checkbox', { name: '周子涵 课消', exact: true });
  await expect(fixedCharge).toBeChecked();
  const courseCharge = studentRow.getByRole('button', { name: '选择周子涵的课消课程', exact: true });
  // 多个课程订单：默认只分给第一个订单，行内显示「1 课程」。
  await expect(courseCharge).toContainText('1 课程');
  await expect(courseCharge.locator('.rollcall-balance')).toHaveCount(0);
  await courseCharge.click();
  const editor = page.getByRole('dialog', { name: '周子涵的课消', exact: true });
  // 固定课消只锁定总课时，可以将 1 课时分给两门课程。
  await expect(editor.getByRole('textbox', { name: '课消', exact: true })).toHaveCount(0);
  await expect(editor.locator('.rollcall-fixed-charge')).toContainText('1 课时');
  const confirmAllocation = editor.getByRole('button', { name: '确定', exact: true });
  await editor.getByRole('checkbox', { name: '阅读写作', exact: true }).click();
  await editor.getByRole('textbox', { name: '少儿水彩扣减课时' }).fill('0.25');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.75');
  await expect(editor.getByRole('status')).toHaveText(/本次课消：1\s*已选择：1/);
  await confirmAllocation.click();
  await expect(fixedCharge).toBeChecked();
  // 多个课程课消：行内显示「课消 n 课程」，不再显示余额。
  await expect(courseCharge).toContainText('2 课程');
  await expect(courseCharge.locator('.rollcall-balance')).toHaveCount(0);
  await courseCharge.click();
  await expect(editor.getByRole('textbox', { name: '少儿水彩扣减课时' })).toHaveValue('0.25');
  await expect(editor.getByRole('textbox', { name: '阅读写作扣减课时' })).toHaveValue('0.75');
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin);
  });
  const editCharge = studentRow.getByRole('button', { name: '编辑周子涵的课消', exact: true });
  await editor.getByRole('textbox', { name: '课消', exact: true }).fill('2');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('');
  await confirmAllocation.click();
  await expect(page.getByText('请为每个已选订单填写大于 0 的扣减课时', { exact: true })).toBeVisible();
  await editor.getByRole('textbox', { name: '少儿水彩扣减课时' }).fill('1.5');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.4');
  await confirmAllocation.click();
  await expect(page.getByText('各订单扣减课时合计须等于课消', { exact: true })).toBeVisible();
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.5');
  await expect(editor.getByRole('status')).toHaveText(/本次课消：2\s*已选择：2/);
  await confirmAllocation.click();
  await expect(editCharge).toContainText('2 课时');
  const firstStudent = rollCall.getByRole('checkbox', { name: '陈小宇 出勤', exact: true });
  await firstStudent.click();
  await expect(stats.getByRole('checkbox', { name: '全选', exact: true })).not.toBeChecked();
  const editAbsentCharge = rollCall.getByRole('button', { name: '编辑陈小宇的课消', exact: true });
  const singleChargeEditor = page.getByRole('dialog', { name: '陈小宇的课消', exact: true });
  await expect(editAbsentCharge).toContainText('不课消');
  await editAbsentCharge.click();
  // 动态课消下计费课时为 0 时，有订单的学员仍展示订单列表（不因 0 课时把订单藏掉）。
  await expect(singleChargeEditor.locator('.rollcall-allocation-course').first()).toBeVisible();
  await singleChargeEditor.getByRole('textbox', { name: '课消', exact: true }).fill('0.5');
  await expect(singleChargeEditor.getByRole('status')).toContainText('本次课消：0.5');
  await singleChargeEditor.getByRole('button', { name: '确定', exact: true }).click();
  await expect(editAbsentCharge).toContainText('0.5 课时');
  await expect(firstStudent).not.toBeChecked();
  await expect(stats).toContainText('出勤 5/6');
  // 统计条只保留出勤人数，计费 / 试听不再展示。
  await expect(stats.locator('.rollcall-stats-text span')).toHaveText(['出勤 5/6']);

  const editZeroCharge = rollCall.getByRole('button', { name: '编辑林可的课消', exact: true });
  await editZeroCharge.click();
  const linkeEditor = page.getByRole('dialog', { name: '林可的课消', exact: true });
  await linkeEditor.getByRole('textbox', { name: '课消', exact: true }).fill('0');
  await linkeEditor.getByRole('button', { name: '确定', exact: true }).click();
  await expect(editZeroCharge).toContainText('不课消');
  await expect(rollCall.getByRole('checkbox', { name: '林可 出勤', exact: true })).toBeChecked();
  await expect(stats).toContainText('出勤 5/6');
  // 前面已切到动态课消，表头回到「课消 + 批量设置」。
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('课消');
  const submitAttendance = page.getByRole('button', { name: '提交点名', exact: true });
  const absenceSheet = page.getByRole('dialog', { name: '确认提交点名', exact: true });
  await submitAttendance.click();
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText(/出勤\s*5/);
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText(/缺勤\s*1/);
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText(/计费\s*5/);
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toHaveAttribute('data-count', '3');
  await expect(absenceSheet).toContainText('出勤未计费：林可');
  await expect(absenceSheet).toContainText('计费未出勤：陈小宇');
  await expect(absenceSheet.getByRole('group', { name: '计费未出勤', exact: true })).toContainText('陈小宇');
  await expect(absenceSheet.getByRole('group', { name: '出勤未计费', exact: true })).toContainText('林可');
  await expect(absenceSheet.getByRole('group', { name: '缺勤学员', exact: true })).toBeVisible();
  await expect(absenceSheet.getByRole('button', { name: '批量设置缺勤原因', exact: true })).toBeVisible();
  const reason = absenceSheet.getByRole('button', { name: '陈小宇的缺勤原因', exact: true });
  await expect(absenceSheet.getByRole('group', { name: '缺勤学员', exact: true }).locator('.student-picker-avatar')).toHaveCount(1);
  await expect(absenceSheet.getByRole('group', { name: '缺勤学员', exact: true }).getByText('陈小宇', { exact: true })).toHaveCSS('font-size', '14px');
  await expect(reason).toHaveText('请选择');
  await reason.click();
  const reasonPicker = page.getByRole('dialog', { name: '陈小宇的缺勤原因', exact: true });
  await expect(reasonPicker.getByRole('button', { name: '返回', exact: true })).toHaveCount(0);
  await expect(reasonPicker.getByRole('button', { name: '关闭弹层', exact: true })).toBeVisible();
  await reasonPicker.getByRole('radio', { name: '病假', exact: true }).click();
  await expect(reason).toHaveText('病假');
  await absenceSheet.getByRole('button', { name: '确认点名', exact: true }).click();
  // 点名提交后回到这一节的排课详情。
  await expect(details.getByRole('heading', { name: /^出勤 5\/6/ })).toBeVisible();
  await expect(details.getByRole('listitem').filter({ hasText: '陈小宇' })).toContainText('缺勤');
  // 详情右侧课消数量跟着点名保存的值走：周子涵 2 课时、缺勤但课消的陈小宇 0.5 课时、出勤但课消为 0 的林可不课消。
  await expect(details.getByRole('listitem').filter({ hasText: '周子涵' }).locator('.schedule-detail-attendance-charge')).toHaveText('2 课时');
  await expect(details.getByRole('listitem').filter({ hasText: '陈小宇' }).locator('.schedule-detail-attendance-charge')).toHaveText('0.5 课时');
  await expect(details.getByRole('listitem').filter({ hasText: '林可' }).locator('.schedule-detail-attendance-charge')).toHaveText('不课消');
  const detailProfileTrigger = details.getByRole('button', { name: '查看陈小宇的学员资料', exact: true });
  await detailProfileTrigger.click();
  const detailProfile = page.getByRole('dialog', { name: '陈小宇的学员资料', exact: true });
  await expect(detailProfile.locator('.rollcall-student-actions').getByRole('button')).toHaveText(['拨打电话', '添加备注']);
  await detailProfile.getByRole('button', { name: '添加备注', exact: true }).click();
  const noteDialog = page.getByRole('dialog', { name: '陈小宇的上课备注', exact: true });
  const noteInput = noteDialog.getByRole('textbox', { name: '备注', exact: true });
  const savedStudentNote = '下节课补练色彩搭配，先看完课堂示范，再完成两种不同构图的练习并带来课堂交流。';
  await noteInput.fill(savedStudentNote);
  await noteDialog.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByText('已保存备注', { exact: true })).toBeVisible();
  const detailNote = details.locator('.schedule-student-note');
  await expect(detailNote).toHaveText(savedStudentNote);
  await expect(detailNote).toHaveCSS('text-overflow', 'ellipsis');
  expect(await detailNote.evaluate(note => note.scrollWidth > note.clientWidth)).toBe(true);
  await editAttendance.click();
  const rollCallNote = rollCall.locator('.schedule-student-note');
  await expect(rollCallNote).toHaveText(savedStudentNote);
  await expect(rollCallNote).toHaveCSS('text-overflow', 'ellipsis');
  expect(await rollCallNote.evaluate(note => note.scrollWidth > note.clientWidth)).toBe(true);
  const editProfileTrigger = rollCall.getByRole('button', { name: '查看陈小宇的学员资料', exact: true });
  await editProfileTrigger.click();
  await expect(detailProfile.locator('.rollcall-student-actions').getByRole('button')).toHaveText(['拨打电话', '编辑备注']);
  await detailProfile.getByRole('button', { name: '编辑备注', exact: true }).click();
  await expect(noteInput).toHaveValue(savedStudentNote);
  await noteInput.fill('取消这次编辑');
  await noteDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(firstStudent).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row .rollcall-select[data-checked]')).toHaveCount(5);
  // 重新进入点名页默认回到固定计费：行内只保留勾选，计费过的陈小宇勾着、计费为 0 的林可不勾。
  await expect(rollCall.getByRole('checkbox', { name: '陈小宇 课消', exact: true })).toBeChecked();
  await expect(rollCall.getByRole('checkbox', { name: '林可 课消', exact: true })).not.toBeChecked();
  await submitAttendance.click();
  await expect(reason).toHaveText('病假');
  await absenceSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(fixedCharge).toBeChecked();
  await expect(courseCharge).toContainText('2 课程');
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin);
  });
  await editCharge.click();
  await expect(editor.getByRole('textbox', { name: '少儿水彩扣减课时' })).toHaveValue('1.5');
  await expect(editor.getByRole('textbox', { name: '阅读写作扣减课时' })).toHaveValue('0.5');
  await editor.getByRole('button', { name: '关闭弹层', exact: true }).click();
  const moreActions = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '更多操作', exact: true });
  const moreMenu = page.getByRole('menu', { name: '点名更多操作', exact: true });
  await moreActions.click();
  await expect(moreMenu.getByRole('menuitem')).toHaveText(['拍照点名', '修改排课', '学员排序']);
  await moreMenu.getByRole('menuitem', { name: '修改排课', exact: true }).click();
  const lessonEditSheet = page.getByRole('dialog', { name: '修改排课', exact: true });
  await expect(lessonEditSheet.getByRole('button', { name: /任课老师/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /助教/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /上课教室/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /上课日期/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /上课时段/ })).toBeVisible();
  await lessonEditSheet.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByText('已保存修改', { exact: true })).toBeVisible();
  await expect(stats).toContainText('出勤 5/6');
  await expect(editCharge).toContainText('2 课时');
  await expect(editAbsentCharge).toContainText('0.5 课时');
  await expect(editZeroCharge).toContainText('不课消');
  await firstStudent.click();
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await expect(rollCall).toHaveCount(0);
  await expect(details.getByRole('heading', { name: /^出勤 5\/6/ })).toBeVisible();
  await detailProfileTrigger.click();
  await detailProfile.getByRole('button', { name: '编辑备注', exact: true }).click();
  await expect(noteInput).toHaveValue(savedStudentNote);
});

test('finished lesson detail hides absence reason editing under the absent label', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  const daySchedule = page.getByRole('region', { name: '当天课程安排', exact: true });
  const finishedLesson = daySchedule.getByRole('button', { name: /素描基础 · C 班.*已上课/ });
  await finishedLesson.click();
  const details = page.locator('.schedule-detail-page');
  const attendanceHeading = details.getByRole('heading', { name: /^出勤 5\/8/ });
  await expect(attendanceHeading).toBeVisible();
  await expect(attendanceHeading).not.toContainText('计费');
  await expect(attendanceHeading).not.toContainText('试听');
  // 出勤 / 缺勤状态下方：出勤显示「1 课时」，缺勤默认不课消显示「不课消」。
  await expect(details.locator('.schedule-detail-attendance-charge')).toHaveCount(8);
  const attendanceCharges = await details.locator('.schedule-detail-student-list .schedule-detail-student').evaluateAll(rows => rows.map(row => ({
    tone: row.querySelector('.schedule-detail-attendance-status')?.getAttribute('data-tone'),
    charge: row.querySelector('.schedule-detail-attendance-charge')?.textContent,
  })));
  expect(attendanceCharges.filter(item => item.tone === 'success').every(item => item.charge === '1 课时')).toBe(true);
  expect(attendanceCharges.filter(item => item.tone === 'danger').every(item => item.charge === '不课消')).toBe(true);
  // 已点名名单：学员姓名用 16 号字，右侧「出勤 / 缺勤」保持原来的 14 号字，下方课消数量仍是 12 号。
  const firstStudentRow = details.locator('.schedule-detail-student-list .schedule-detail-student').first();
  await expect(firstStudentRow.locator('.schedule-detail-student-name')).toHaveCSS('font-size', '16px');
  await expect(firstStudentRow.locator('.schedule-detail-attendance-status')).toHaveCSS('font-size', '14px');
  await expect(firstStudentRow.locator('.schedule-detail-attendance-charge')).toHaveCSS('font-size', '12px');
  // 出勤是实心圆勾、缺勤是实心惊叹图标，跟着状态色走。
  await expect(details.locator('.schedule-detail-attendance-status[data-tone="success"] use').first())
    .toHaveAttribute('href', /SSX-check-circle-fill$/);
  await expect(details.locator('.schedule-detail-attendance-status[data-tone="danger"] use').first())
    .toHaveAttribute('href', /SSX-exclamation-polygon-fill$/);
  // 已点名详情只保留出勤 / 缺勤状态，缺勤原因修改入口隐藏。
  await expect(details.locator('.schedule-detail-absence-reason')).toHaveCount(0);
  await expect(details.getByRole('button', { name: '宋雨的缺勤原因', exact: true })).toHaveCount(0);
  await expect(details.locator('.schedule-detail-attendance-status')).toHaveCount(8);
});

test('temp transfer opens the class schedule picker and asks for a second confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  const daySchedule = page.getByRole('region', { name: '当天课程安排', exact: true });
  await daySchedule.getByRole('button', { name: /创意手工 · A 班.*未上课/ }).click();
  const details = page.locator('.schedule-detail-page');
  await details.getByRole('button', { name: /查看.*的学员资料/ }).first().click();
  const popover = page.getByRole('dialog', { name: /的学员资料/ });
  await popover.getByRole('button', { name: '临时调课', exact: true }).click();
  await expect(page.locator('.app-page-title')).toHaveText(/的临时调课$/);
  // 顶部「班级选择」复用标准 Cell，时间区间筛选在列表头那行，右边显示课节数。
  await expect(page.getByRole('button', { name: /班级选择/ })).toContainText('创意手工 · A 班');
  await expect(page.getByRole('button', { name: '时间区间筛选', exact: true })).toContainText('本月');
  await expect(page.locator('.temp-transfer-count')).toHaveText(/^\d+ 节课$/);
  await expect(page.locator('.temp-transfer-lesson').first()).toContainText('教室');
  // 一行里教室 / 上课进度 / 任课老师 / 上课人数四项齐全。
  await expect(page.locator('.temp-transfer-lesson').first().locator('.temp-transfer-lesson-meta > span')).toHaveCount(4);

  // 确定不做禁用态：没选就点给轻提示。
  await expect(page.locator('.temp-transfer-footer .button')).not.toBeDisabled();
  await page.locator('.temp-transfer-footer').getByRole('button', { name: '确定', exact: true }).click();
  await expect(page.getByText('请选择要调到哪节课', { exact: true })).toBeVisible();

  // 时间区间复用业务组件「选择日期区间」的快捷时段。
  await page.getByRole('button', { name: '时间区间筛选', exact: true }).click();
  const rangeSheet = page.getByRole('dialog', { name: '选择日期区间', exact: true });
  await expect(rangeSheet.getByRole('button', { name: '记录', exact: true })).toBeVisible();
  await expect(rangeSheet.getByRole('button', { name: '本月', exact: true })).toBeVisible();
  await rangeSheet.getByRole('button', { name: '最近7天', exact: true }).click();
  await rangeSheet.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByRole('button', { name: '时间区间筛选', exact: true })).toContainText('最近7天');
  // 换回本月，列表里才有可调入的课。
  await page.getByRole('button', { name: '时间区间筛选', exact: true }).click();
  await page.getByRole('dialog', { name: '选择日期区间', exact: true }).getByRole('button', { name: '本月', exact: true }).click();
  await page.getByRole('dialog', { name: '选择日期区间', exact: true }).getByRole('button', { name: '确认', exact: true }).click();

  // 班级选择走排课表单同款整屏选班级页；校区、课程切换放在这一页，带入当前班级的校区与课程且可切换。
  await page.getByRole('button', { name: /班级选择/ }).click();
  const classPicker = page.locator('.temp-transfer-class-picker-layer');
  await expect(classPicker.locator('.app-page-title')).toHaveText('选择可调入的班级');
  await expect(classPicker.locator('.class-picker-row').first().locator('.class-picker-row-detail')).toBeVisible();
  await expect(classPicker.locator('.class-picker-row')).toHaveCount(2);
  await expect(classPicker.getByRole('button', { name: '城西校区', exact: true })).toBeVisible();
  await expect(classPicker.getByRole('button', { name: '创意手工', exact: true })).toBeVisible();
  // 切校区到城东：创意手工在城东没有班，列表空态给重置入口。
  await classPicker.getByRole('button', { name: '城西校区', exact: true }).click();
  await page.getByRole('dialog', { name: '选择校区', exact: true }).getByRole('radio', { name: '城东校区', exact: true }).click();
  await expect(classPicker.getByRole('button', { name: '城东校区', exact: true })).toBeVisible();
  await expect(classPicker.locator('.class-picker-row')).toHaveCount(0);
  await expect(classPicker.locator('.class-picker-empty')).toContainText('没有符合筛选条件的班级');
  // 切课程到全部课程：城东校区下所有课程的班级都列出来。
  await classPicker.getByRole('button', { name: '创意手工', exact: true }).click();
  await page.getByRole('dialog', { name: '选择课程', exact: true }).getByRole('radio', { name: '全部课程', exact: true }).click();
  await expect(classPicker.getByRole('button', { name: '全部课程', exact: true })).toBeVisible();
  await expect(classPicker.locator('.class-picker-row').first()).toBeVisible();
  // 关闭选班级页，当前班级不变。
  await classPicker.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(page.getByRole('button', { name: /班级选择/ })).toContainText('创意手工 · A 班');

  // 导航筛选：上课状态在上，任课老师复用业务组件的多选（可多选，「全部」清空）。
  await page.getByRole('button', { name: '筛选排课', exact: true }).click();
  const filterSheet = page.getByRole('dialog', { name: '筛选排课', exact: true });
  const groupLabels = await filterSheet.getByRole('group').evaluateAll(els => els.map(el => el.getAttribute('aria-label')));
  expect(groupLabels).toEqual(['上课状态', '任课老师']);
  const teachers = filterSheet.getByRole('group', { name: '任课老师', exact: true });
  await teachers.getByRole('button', { name: '全部', exact: true }).click();
  await teachers.getByRole('button', { name: '李老师', exact: true }).click();
  await teachers.getByRole('button', { name: '周老师', exact: true }).click();
  await expect(teachers.getByRole('button', { name: '李老师', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(teachers.getByRole('button', { name: '周老师', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await filterSheet.getByRole('button', { name: '重置', exact: true }).click();
  await expect(teachers.getByRole('button', { name: '全部', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await filterSheet.getByRole('button', { name: '确定', exact: true }).click();

  // 单选一节课 + 冲突检查勾选 → 二次确认分栏说清「原课节 / 调入课节」与冲突检查结果。
  await page.locator('.temp-transfer-lesson').first().click();
  await page.getByRole('checkbox', { name: '上课冲突检查', exact: true }).check();
  await page.locator('.temp-transfer-footer').getByRole('button', { name: '确定', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: '临时调课确认', exact: true });
  await expect(confirm).toContainText('原课节');
  await expect(confirm).toContainText('调入课节');
  await expect(confirm).toContainText('上课冲突');
});

test('roll call centers a standalone name and aligns both columns when student info has a second line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&rollcallVersion=v1');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').first().click();
  await page.locator('.schedule-detail-page').getByRole('button', { name: '修改点名', exact: true }).click();

  const row = page.locator('.rollcall-row').filter({ has: page.getByRole('checkbox', { name: '陈嘉 出勤', exact: true }) });
  const name = row.locator('.rollcall-name');
  const billingMain = row.locator('.rollcall-row-charge');
  const billingSummary = row.locator('.rollcall-billing-summary');
  const tags = row.locator('.rollcall-student-meta-tags');
  await expect(tags).toBeVisible();
  const billingToggle = row.getByRole('checkbox', { name: '陈嘉 课消', exact: true });
  await expect(billingToggle).toBeChecked();
  // 点名 v1 布局（本用例显式带 rollcallVersion=v1）：固定课消行内右侧只保留计费勾选，不再显示「1 课时」文字。
  await expect(row.locator('.rollcall-billing')).not.toContainText('1 课时');
  await expect(billingSummary.locator('.rollcall-course-summary')).toHaveText('1 课程');
  await expect(billingSummary.locator('.rollcall-cross-course-tag')).toHaveCount(0);
  await billingToggle.click();
  // 取消计费后下方课程 / 剩余信息仍保留，勾选框变为未勾选。
  await expect(billingToggle).not.toBeChecked();
  await expect(billingSummary).toBeVisible();
  await expect(billingSummary.locator('.rollcall-course-summary')).toHaveText('1 课程');
  await expect(billingSummary.locator('.rollcall-cross-course-tag')).toHaveCount(0);
  await billingToggle.click();
  await expect(billingToggle).toBeChecked();
  await expect(billingSummary).toBeVisible();
  expect((await tags.boundingBox())!.y).toBeCloseTo((await billingSummary.boundingBox())!.y);
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-student-tags', value: false }, window.location.origin);
  });
  await expect(tags).toHaveCount(0);
  const nameBox = (await name.boundingBox())!;
  const rowBox = (await row.locator('.rollcall-content').boundingBox())!;
  expect(nameBox.y + nameBox.height / 2).toBeCloseTo(rowBox.y + rowBox.height / 2);
  await row.getByRole('button', { name: '查看陈嘉的学员资料', exact: true }).click();
  const profile = page.getByRole('dialog', { name: '陈嘉的学员资料', exact: true });
  await profile.getByRole('button', { name: '添加备注', exact: true }).click();
  const editor = page.getByRole('dialog', { name: '陈嘉的上课备注', exact: true });
  // 备注输入沿用「修改排课 → 备注」的样式：灰底输入块、默认三行文字高度（3 × 24px 行高）、
  // 字数计数落在色块内右下角，最多 100 字。
  const noteInput = editor.getByRole('textbox', { name: '备注', exact: true });
  await expect(editor.locator('.rollcall-content-input-wrap')).toHaveCSS('background-color', 'rgb(247, 248, 250)');
  await expect(noteInput).toHaveAttribute('maxlength', '100');
  await expect(editor.locator('.rollcall-content-count')).toHaveText('0/100');
  const noteField = await editor.evaluate(dialog => {
    const wrap = dialog.querySelector('.rollcall-content-input-wrap')!;
    const body = wrap.querySelector('.ssx-input-body') as HTMLElement;
    const count = wrap.querySelector('.rollcall-content-count') as HTMLElement;
    const box = (node: Element) => {
      const rect = node.getBoundingClientRect();
      return { right: rect.right, bottom: rect.bottom, top: rect.top, height: rect.height };
    };
    const wrapBox = box(wrap);
    const bodyBox = box(body);
    const countBox = box(count);
    return {
      bodyMinHeight: getComputedStyle(body).minHeight,
      bodyHeight: bodyBox.height,
      bodyBackground: getComputedStyle(body).backgroundColor,
      countRight: wrapBox.right - countBox.right,
      countBottom: wrapBox.bottom - countBox.bottom,
      countBelowBody: countBox.top >= bodyBox.bottom,
      countAlign: getComputedStyle(count).textAlign,
      countColor: getComputedStyle(count).color,
    };
  });
  expect(noteField.bodyMinHeight).toBe('72px');
  expect(noteField.bodyHeight).toBeCloseTo(72, 1);
  expect(noteField.bodyBackground).toBe('rgba(0, 0, 0, 0)');
  expect(noteField.countRight).toBeCloseTo(14, 1);
  expect(noteField.countBottom).toBeCloseTo(12, 1);
  expect(noteField.countBelowBody).toBe(true);
  expect(noteField.countAlign).toBe('right');
  expect(noteField.countColor).toBe('rgb(134, 144, 156)');
  // 输入超过 100 字会被截断并实时计数。
  await noteInput.fill('备注'.repeat(60));
  await expect(noteInput).toHaveValue('备注'.repeat(50));
  await expect(editor.locator('.rollcall-content-count')).toHaveText('100/100');
  const note = '下节课补练色彩搭配，先看完课堂示范，再完成两种不同构图的练习并带来课堂交流。';
  await noteInput.fill(note);
  await expect(editor.locator('.rollcall-content-count')).toHaveText(`${note.length}/100`);
  await editor.getByRole('button', { name: '保存', exact: true }).click();

  const compactNote = row.locator('.rollcall-student-info .schedule-student-note');
  await expect(compactNote).toHaveText(note);
  await expect(compactNote).toHaveCSS('text-overflow', 'ellipsis');
  const mainBox = (await billingMain.boundingBox())!;
  const nameWithNoteBox = (await name.boundingBox())!;
  const noteBox = (await compactNote.boundingBox())!;
  const summaryBox = (await billingSummary.boundingBox())!;
  expect(nameWithNoteBox.y).toBeCloseTo(mainBox.y);
  expect(nameWithNoteBox.height).toBeCloseTo(mainBox.height);
  expect(noteBox.y).toBeCloseTo(summaryBox.y);
  expect(noteBox.height).toBeCloseTo(summaryBox.height);
  expect(await compactNote.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);

  // 单个课消订单：和多个共用订单卡片样式（仍显示收据编号、收费规格、有效期至等明细），但不可取消勾选、没有扣减步进器。
  const singleRow = page.locator('.rollcall-row').filter({ hasText: '刘悦' });
  await singleRow.locator('.rollcall-billing-summary .rollcall-course-btn').click();
  const singleSheet = page.getByRole('dialog', { name: '刘悦的课消', exact: true });
  await expect(singleSheet.locator('.rollcall-allocation-header')).toHaveText('可课消课程');
  const singleCard = singleSheet.locator('.rollcall-allocation-course');
  await expect(singleCard).toHaveCount(1);
  const singleCheck = singleCard.getByRole('checkbox');
  await expect(singleCheck).toBeChecked();
  await expect(singleCheck).toHaveAttribute('data-readonly', '');
  await expect(singleCard.locator('.ssx-stepper')).toHaveCount(0);
  await expect(singleCard).toContainText('收据编号：');
  // 手动分配保留「收费规格」，明细顺序：收据编号 / 收费规格 / 剩余数量 / 过期数量 / 有效期至 / 所属校区。
  await expect(singleCard).toContainText('收费规格：标准价');
  await expect(singleCard).toContainText('剩余数量：');
  await expect(singleCard).toContainText('所属校区：城东校区');
  await expect(singleCard.locator('.rollcall-order-detail-label')).toHaveText([
    '收据编号：', '收费规格：', '剩余数量：', '过期数量：', '有效期至：', '所属校区：',
  ]);
  await singleCheck.click();
  await expect(singleCheck).toBeChecked();
  await singleSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(singleSheet).toHaveCount(0);
});

test('roll call attendance toggle covers the whole left layout but leaves controls alone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&rollcallVersion=v1');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').first().click();
  await page.locator('.schedule-detail-page').getByRole('button', { name: '修改点名', exact: true }).click();

  const row = page.locator('.rollcall-row').filter({ has: page.getByRole('checkbox', { name: '陈嘉 出勤', exact: true }) });
  const attendance = row.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  await expect(attendance).toBeChecked();
  // 点姓名（没有自身事件的元素）也能切换出勤。
  await row.locator('.rollcall-name').click();
  await expect(attendance).not.toBeChecked();
  // 点学员标签同样切换。
  await row.locator('.rollcall-student-meta-tags').click();
  await expect(attendance).toBeChecked();
  // 点行左侧内边距空白也切换。
  await row.click({ position: { x: 6, y: 6 } });
  await expect(attendance).not.toBeChecked();
  // 点头像仍打开学员资料，不切换出勤。
  await row.getByRole('button', { name: '查看陈嘉的学员资料', exact: true }).click();
  const profile = page.getByRole('dialog', { name: '陈嘉的学员资料', exact: true });
  await expect(profile).toBeVisible();
  await expect(attendance).not.toBeChecked();
  await page.keyboard.press('Escape');
  // 点右侧课程摘要仍打开计费弹层，不切换出勤。
  await row.locator('.rollcall-billing-summary .rollcall-course-btn').click();
  const sheet = page.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(attendance).not.toBeChecked();

  // 固定课消：右侧计费区块整块都是计费勾选热区——点勾选框左侧的空白处也切换计费勾选。
  const billingBlock = row.locator('.rollcall-billing.is-fixed');
  const billingToggle = row.getByRole('checkbox', { name: '陈嘉 课消', exact: true });
  const billingBox = (await billingBlock.boundingBox())!;
  const chargeBox = (await billingToggle.boundingBox())!;
  // 勾选框贴在区块右上方，区块左上角是空白区域。
  const blankX = Math.max(4, chargeBox.x - billingBox.x - 12);
  const blankY = 6;
  expect(blankX).toBeLessThan(chargeBox.x - billingBox.x);
  await expect(billingToggle).not.toBeChecked();
  await billingBlock.click({ position: { x: blankX, y: blankY } });
  await expect(billingToggle).toBeChecked();
  await billingBlock.click({ position: { x: blankX, y: blankY } });
  await expect(billingToggle).not.toBeChecked();
  // 点空白切换计费勾选不改变出勤。
  await expect(attendance).not.toBeChecked();
  // 点下方课程摘要按钮仍只打开弹层，不切换计费勾选。
  await row.locator('.rollcall-billing-summary .rollcall-course-btn').click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(billingToggle).not.toBeChecked();
});

for (const scenario of [
  { unit: '课时', label: '课消', theme: 'light', dynamic: false },
  { unit: '次', label: '课消', theme: 'dark', dynamic: true },
] as const) {
  test(`allocation pins the total and shows excess for ${scenario.unit} billing`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto(`/#/pages/teacher-app/v1?theme=${scenario.theme}&chrome=app${scenario.dynamic ? '&dynamicCharge=1' : ''}`);
    await page.getByRole('button', { name: '账号登录', exact: true }).click();
    await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
    await page.getByLabel('密码', { exact: true }).fill('888888');
    await page.getByRole('button', { name: '登录', exact: true }).click();
    await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
    await page.getByRole('button', { name: '周', exact: true }).click();
    const lessons = page.locator('.schedule-week-lesson');
    const lesson = scenario.dynamic ? lessons.filter({ hasText: /15:00–16:00.*创意手工/ }) : lessons.first();
    await lesson.click();
    const details = page.locator('.schedule-detail-page');
    await details.getByRole('button', { name: scenario.dynamic ? '点名' : '修改点名', exact: true }).click();
    const rollCallList = page.getByRole('list', { name: '上课学员点名' });
    // 固定计费（课时）点下方课程摘要进分配；动态计费（次）点计费数本身进分配。
    await (scenario.dynamic
      ? rollCallList.getByRole('button', { name: `编辑陈嘉的${scenario.label}`, exact: true })
      : rollCallList.getByRole('button', { name: '选择陈嘉的课消课程', exact: true })).click();
    const editor = page.getByRole('dialog', { name: `陈嘉的${scenario.label}`, exact: true });
    const pinnedTotal = editor.locator('.sheet-subheader');
    if (scenario.dynamic) await pinnedTotal.getByRole('textbox', { name: scenario.label, exact: true }).fill('1');
    await expect(pinnedTotal.getByText(scenario.dynamic ? scenario.unit : `1 ${scenario.unit}`, { exact: true })).toBeVisible();
    const summary = editor.getByRole('status');
    const footer = editor.locator('.sheet-footer');
    const confirm = footer.getByRole('button', { name: '确定', exact: true });
    await expect(footer.getByRole('button', { name: '取消', exact: true })).toHaveCount(0);
    await expect(summary.getByText('本次课消：1', { exact: true })).toBeVisible();
    await expect(summary.getByText('已选择：1', { exact: true })).toBeVisible();
    await expect(summary.getByText(/超出/)).toHaveCount(0);

    await editor.locator('.rollcall-allocation-courses').getByRole('textbox').first().fill('7');
    const excess = summary.getByText('超出：6', { exact: true });
    await expect(excess).toBeVisible();
    await expect(summary.getByText('已选择：7', { exact: true })).toBeVisible();
    expect((await excess.boundingBox())!.y).toBeGreaterThan((await summary.getByText(/本次课消/).boundingBox())!.y);
    const positions = await editor.evaluate(sheet => {
      const scroll = sheet.querySelector('.sheet-content')!;
      const top = sheet.querySelector('.sheet-subheader')!;
      const bottom = sheet.querySelector('.sheet-footer')!;
      const measure = () => {
        const bounds = sheet.getBoundingClientRect();
        return [top.getBoundingClientRect().top - bounds.top, bottom.getBoundingClientRect().bottom - bounds.bottom];
      };
      scroll.scrollTop = 0;
      const before = measure();
      scroll.scrollTop = scroll.scrollHeight;
      return { before, after: measure(), scrollTop: scroll.scrollTop };
    });
    expect(positions.scrollTop).toBeGreaterThan(0);
    expect(positions.after[0]).toBeCloseTo(positions.before[0]);
    expect(positions.after[1]).toBeCloseTo(positions.before[1]);
    await confirm.click();
    await expect(editor).toBeVisible();
    await editor.getByRole('button', { name: '关闭弹层', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '放弃课消分配？', exact: true })).toBeVisible();
  });
}

test('roll call student toolbar keeps both add entries and search while more opens sort and edit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await page.locator('.schedule-detail-page').getByRole('button', { name: '点名', exact: true }).click();

  const toolbar = page.locator('.rollcall-list-header');
  await expect(toolbar.getByRole('heading', { name: '学员列表' })).toBeVisible();
  const toolbarAdd = toolbar.getByRole('button', { name: '添加学员', exact: true });
  const toolbarSearch = toolbar.getByRole('button', { name: '搜索学员', exact: true });
  const nav = page.getByRole('navigation', { name: 'App 顶部导航' });
  // 搜索 / 添加学员两个入口仍在标题行右侧（标题旁另有拍照点名小按钮，不计入这两个图标入口）。
  const toolbarActions = toolbar.locator('.rollcall-list-actions');
  await expect(toolbarActions.getByRole('button')).toHaveCount(2);
  await expect(nav.getByRole('button', { name: '添加学员', exact: true })).toHaveCount(0);
  await expect(toolbarActions.getByRole('button').first()).toHaveAttribute('aria-label', '搜索学员');
  await expect(toolbarActions.getByRole('button').last()).toHaveAttribute('aria-label', '添加学员');
  const names = page.locator('.rollcall-name');
  const originalOrder = await names.allTextContents();
  const summary = page.locator('.rollcall-stats-text');
  await expect(summary.locator('span')).toHaveText([`出勤 0/${originalOrder.length}`]);
  const firstBilling = page.getByRole('checkbox', { name: `${originalOrder[0]} 课消`, exact: true });
  await firstBilling.click();
  await expect(firstBilling).toBeChecked();
  // 点计费勾选只切换该学员计费状态，统计条不再出现计费 / 试听数字。
  await expect(summary.locator('span')).toHaveText([`出勤 0/${originalOrder.length}`]);
  await firstBilling.click();
  await expect(firstBilling).not.toBeChecked();
  await expect(summary.locator('span')).toHaveText([`出勤 0/${originalOrder.length}`]);
  await page.getByRole('button', { name: '点名上课（0）', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: '确认提交点名', exact: true });
  const confirmationStats = confirmation.getByRole('group', { name: '点名统计', exact: true });
  await expect(confirmationStats.locator('.rollcall-confirm-stat-label')).toHaveText(['出勤', '缺勤', '计费']);
  const absentStat = confirmationStats.locator('.rollcall-confirm-stat[data-tone="danger"]');
  await expect(absentStat).toHaveCount(1);
  await expect(absentStat.locator('.rollcall-confirm-stat-label')).toHaveCSS('color', 'rgb(78, 89, 105)');
  await expect(absentStat.locator('.rollcall-confirm-stat-value')).toHaveCSS('color', 'rgb(245, 63, 63)');
  await confirmation.getByRole('button', { name: '取消', exact: true }).click();
  await expect(confirmation).toHaveCount(0);
  // 全员出勤（缺勤为 0）时隐藏缺勤格，只剩出行和计费两格。
  await page.locator('.rollcall-select-all').click();
  await page.locator('.rollcall-footer-actions button').click();
  await expect(confirmationStats.locator('.rollcall-confirm-stat-label')).toHaveText(['出勤', '计费']);
  await expect(confirmationStats).toHaveAttribute('data-count', '2');
  const fullAttendanceStat = confirmationStats.locator('.rollcall-confirm-stat').first();
  expect((await fullAttendanceStat.locator('.rollcall-confirm-stat-value').boundingBox())!.y)
    .toBeLessThan((await fullAttendanceStat.locator('.rollcall-confirm-stat-label').boundingBox())!.y);
  await expect(fullAttendanceStat.locator('.rollcall-confirm-stat-value')).toHaveCSS('font-size', '24px');
  await confirmation.getByRole('button', { name: '取消', exact: true }).click();
  await page.locator('.rollcall-select-all').click();
  await expect(page.locator('.rollcall-stats')).toContainText(`出勤 0/${originalOrder.length}`);

  await nav.getByRole('button', { name: '更多操作' }).click();
  const menu = page.getByRole('menu', { name: '点名更多操作' });
  await expect(menu.getByRole('menuitem')).toHaveText(['拍照点名', '修改排课', '学员排序']);
  await expect(menu.getByRole('menuitem', { name: '学员排序' }).locator('[data-icon="list-sort"]')).toBeVisible();
  await menu.getByRole('menuitem', { name: '学员排序' }).click();
  await page.getByRole('dialog', { name: '排序方式' }).getByRole('button', { name: '按姓名排序' }).click();
  await expect(names).toHaveText([...originalOrder].reverse());

  await toolbarSearch.click();
  const query = toolbar.getByLabel('搜索学员', { exact: true });
  await expect(query).toBeFocused();
  await query.fill('不存在的名字');
  await expect(page.getByText('未找到匹配的学员')).toBeVisible();
  await query.fill(originalOrder[0]);
  await expect(names).toHaveText([originalOrder[0]]);
  await toolbar.getByRole('button', { name: '取消', exact: true }).click();
  await expect(names).toHaveText([...originalOrder].reverse());
  await expect(page.locator('.rollcall-stats')).toContainText(`出勤 0/${originalOrder.length}`);

  const rollCall = page.locator('.rollcall-page');
  const scroll = rollCall.locator('.product-scroll');
  const sticky = rollCall.locator('.rollcall-list-sticky');
  const bottomAdd = rollCall.locator('.rollcall-add-row').getByRole('button', { name: '添加学员' });
  await bottomAdd.scrollIntoViewIfNeeded();
  await expect(sticky).toBeInViewport();
  await expect.poll(async () => Math.abs((await sticky.boundingBox())!.y - (await scroll.boundingBox())!.y)).toBeLessThan(1);
  const scrollBefore = await scroll.evaluate(element => element.scrollTop);
  const attendance = rollCall.locator('.rollcall-stats');
  await expect(bottomAdd).toHaveClass(/button--block/);
  await bottomAdd.click();
  const picker = page.getByRole('main', { name: '添加学员' });
  await expect(picker).toBeVisible();
  await expect(rollCall).toBeAttached();
  await expect(rollCall.locator('..')).toHaveAttribute('inert', '');
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(bottomAdd).toBeFocused();
  expect(await scroll.evaluate(element => element.scrollTop)).toBeCloseTo(scrollBefore);
  await expect(attendance).toContainText(`出勤 0/${originalOrder.length}`);

  await toolbarAdd.click();
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: /林可/ }).first().click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await page.getByRole('dialog', { name: '加入学员', exact: true }).getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(attendance).toContainText(`出勤 0/${originalOrder.length + 1}`);
  await expect(rollCall.getByRole('checkbox', { name: '林可 出勤' })).not.toBeChecked();
  expect(await scroll.evaluate(element => element.scrollTop)).toBeCloseTo(scrollBefore);

  const expiries = rollCall.locator('.rollcall-daily-expiry');
  await expect(expiries).toHaveCount(0);
  await page.evaluate(() => window.postMessage({ type: 'ssx-rollcall-daily-charge', value: true }, window.location.origin));
  await expect(expiries).toHaveCount(originalOrder.length + 1);
  const addedStudentRow = rollCall.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: '林可 出勤', exact: true }) });
  const expiry = addedStudentRow.locator('.rollcall-daily-expiry');
  await expect(expiry).toHaveText(/^有效期至 \d{4}-\d{2}-\d{2}$/);
  const expiryText = await expiry.textContent();
  await addedStudentRow.getByRole('checkbox', { name: '林可 出勤' }).click();
  await expect(expiry).toHaveText(expiryText!);
  await addedStudentRow.getByRole('checkbox', { name: '林可 出勤' }).click();
  await expect(expiry).toHaveText(expiryText!);
  await page.evaluate(() => window.postMessage({ type: 'ssx-rollcall-daily-charge', value: false }, window.location.origin));
  await expect(expiries).toHaveCount(0);
});

test('dynamic charge batch amount survives attendance toggles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').first().click();
  await page.locator('.schedule-detail-page').getByRole('button', { name: '修改点名', exact: true }).click();
  await page.evaluate(() => window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin));
  await expect(page.locator('.rollcall-stats-end')).toHaveText('课消');

  const row = page.locator('.rollcall-row').filter({ has: page.getByRole('checkbox', { name: '陈嘉 出勤', exact: true }) });
  const attendance = row.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  const charge = row.getByRole('button', { name: '编辑陈嘉的课消', exact: true });
  // 点名默认 v2 动态课消：摘要挪到姓名 / 标签下方并保留向右箭头（和固定课消摘要一致）。
  await expect(row.locator('.rollcall-billing-summary svg')).toHaveCount(1);
  // 修改点名进来默认全员出勤：取消出勤后计费归 0，再勾选按默认计 1 课时。
  await expect(charge).toContainText('1 课时');
  await attendance.uncheck();
  await expect(charge).toContainText('不课消');
  await attendance.check();
  await expect(charge).toContainText('1 课时');

  // 批量设置 3 课时后，勾选 / 取消出勤都不再改回 1 课时或 0。
  await page.locator('.rollcall-stats-batch-btn').click();
  const batchSheet = page.getByRole('dialog', { name: '批量设置课消', exact: true });
  await batchSheet.getByRole('textbox', { name: '课消', exact: true }).fill('3');
  await batchSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(batchSheet).toHaveCount(0);
  await expect(charge).toContainText('3 课时');
  await attendance.uncheck();
  await expect(charge).toContainText('3 课时');
  await attendance.check();
  await expect(charge).toContainText('3 课时');
  // 全选出勤（此处为取消全选再全选）同样保留批量设置的课消数量。
  await page.locator('.rollcall-stats .rollcall-select-all').click();
  await expect(page.locator('.rollcall-stats-text')).toContainText('出勤 0/6');
  await page.locator('.rollcall-stats .rollcall-select-all').click();
  await expect(page.locator('.rollcall-stats-text')).toContainText('出勤 6/6');
  for (const text of await page.locator('.rollcall-row .rollcall-charge-main').allInnerTexts()) {
    expect(text.trim()).toBe('3 课时');
  }

  // 关闭动态课消回到固定课消：批量设的 3 课时不残留，恢复成默认计费 1 课时（行内回到计费勾选）。
  await page.evaluate(() => window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: false }, window.location.origin));
  await expect(page.locator('.rollcall-stats-end')).toHaveText('课消');
  await expect(page.locator('.rollcall-charge-main')).toHaveCount(0);
  await expect(page.locator('.rollcall-row-charge[data-checked]')).toHaveCount(6);
  await row.locator('.rollcall-billing-summary button').click();
  const fixedSheet = page.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await expect(fixedSheet.locator('.rollcall-fixed-charge')).toContainText('1 课时');
  await expect(fixedSheet.locator('.rollcall-fixed-charge')).not.toContainText('3 课时');
});

test('the profile card opens personal details and updates the name and avatar locally', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();

  const entry = page.getByRole('button', { name: '查看个人信息', exact: true });
  await entry.click();
  const profile = page.getByRole('main', { name: '个人资料', exact: true });
  await expect(profile.getByRole('group', { name: '个人信息' }).locator('.base-cell-label'))
    .toHaveText(['头像', '昵称', '手机号', '所属学校']);
  await expect(profile.getByRole('button', { name: /^手机号/ })).toContainText(/1\d{2}\*{4}\d{4}/);
  await profile.getByRole('button', { name: /^昵称/ }).click();
  const editor = page.getByRole('dialog', { name: '修改昵称' });
  const inputBody = editor.locator('.ssx-input-body');
  const filledColor = await inputBody.evaluate(el => {
    const sample = document.createElement('span');
    sample.style.backgroundColor = 'var(--color-fill-neutral-subtle)';
    el.appendChild(sample);
    const color = getComputedStyle(sample).backgroundColor;
    sample.remove();
    return color;
  });
  await expect(inputBody).toHaveCSS('background-color', filledColor);
  await editor.getByRole('textbox', { name: '昵称' }).fill('李小禾');
  await editor.getByRole('button', { name: '保存', exact: true }).click();
  await expect(profile.getByText('李小禾', { exact: true })).toBeVisible();

  const avatar = profile.getByRole('button', { name: '头像', exact: true });
  const originalPhoto = await avatar.locator('img').getAttribute('src');
  const crop = page.getByRole('main', { name: '裁切图片', exact: true });
  const choosePhoto = async () => {
    const chooserPromise = page.waitForEvent('filechooser');
    await avatar.click();
    const chooser = await chooserPromise;
    await chooser.setFiles('public/mock/teachers/avatar-03.png');
    await expect(crop).toBeVisible();
  };
  await choosePhoto();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(avatar.locator('img')).toHaveAttribute('src', originalPhoto!);
  await expect(avatar).toBeFocused();
  await choosePhoto();
  await page.getByRole('button', { name: '完成', exact: true }).click();
  await expect(profile.locator('.app-profile-avatar img')).toHaveAttribute('src', /^data:image\/png/);

  await profile.getByRole('button', { name: /^手机号/ }).click();
  await expect(page.getByRole('heading', { name: '解绑手机号', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回个人资料', exact: true }).click();
  await expect(profile).toBeVisible();

  await page.getByRole('button', { name: '返回我的', exact: true }).click();
  await expect(entry).toBeFocused();
  await expect(entry).toContainText('李小禾');
  await expect(entry.getByRole('img')).toHaveAttribute('src', /^data:image\/png/);
});

test('personal details and home share school selection and keep the chosen school across reloads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v4');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '查看个人信息', exact: true }).click();

  const schoolRow = page.getByRole('button', { name: /^所属学校/ });
  await schoolRow.click();
  const picker = page.getByRole('main', { name: '选择学校' });
  await expect(picker.getByRole('heading', { name: '选择学校' })).toBeFocused();
  await expect(picker.getByText('137****7000 关联的学校')).toBeVisible();
  await expect(picker.getByRole('button', { name: '绑定新校区' })).toBeVisible();
  await expect(picker.getByRole('button', { name: /星禾艺术学校/ })).toHaveAttribute('aria-current', 'true');
  await expect(picker.getByRole('button', { name: /启程培训学校/ })).toBeDisabled();
  await page.getByRole('button', { name: '返回个人资料' }).click();
  await expect(schoolRow).toBeFocused();
  await expect(schoolRow).toContainText('星禾艺术学校');

  await schoolRow.click();
  await picker.getByRole('button', { name: /云谷科技培训学校/ }).click();
  await expect(schoolRow).toContainText('云谷科技培训学校');
  await expect(schoolRow).toBeFocused();
  await expect(page.getByText('已切换至 云谷科技培训学校')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '查看个人信息', exact: true }).click();
  await expect(schoolRow).toContainText('云谷科技培训学校');

  await page.getByRole('button', { name: '返回我的' }).click();
  await page.getByRole('button', { name: '首页', exact: true }).click();
  const homeSchool = page.getByRole('button', { name: /^当前校区：/ });
  await expect(homeSchool).toContainText('云谷科技培训学校');
  await homeSchool.click();
  await expect(picker.getByRole('button', { name: /云谷科技培训学校/ })).toHaveAttribute('aria-current', 'true');
  await page.getByRole('button', { name: '返回首页' }).click();
  await expect(homeSchool).toBeFocused();
  await homeSchool.click();
  await picker.getByRole('button', { name: /星禾艺术学校/ }).click();
  await expect(homeSchool).toContainText('星禾艺术学校');
  await expect(homeSchool).toBeFocused();

  await homeSchool.click();
  const bindSchool = picker.getByRole('button', { name: '绑定新校区' });
  await bindSchool.click();
  await expect(page.getByRole('heading', { name: '绑定工作账号' })).toBeFocused();
  await expect(page.getByText('已验证 137****7000')).toBeVisible();
  await page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '返回选择学校' }).click();
  await expect(picker.getByRole('heading', { name: '选择学校' })).toBeFocused();

  await bindSchool.click();
  await page.getByLabel('工作账号', { exact: true }).fill('new@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '绑定', exact: true }).click();
  await expect(homeSchool).toContainText('青禾美术学校');
  await expect(homeSchool).toBeFocused();
});

test('upcoming online lesson exposes a live QR code after the removed students action', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  const lesson = page.locator('.schedule-course-detail').filter({ hasText: '创意手工 · A 班' }).filter({ hasText: '未上课' }).first();
  await expect(lesson).toContainText('线上课');
  await lesson.click();
  const detail = page.locator('.schedule-detail-page');
  await expect(detail.getByText('线上课', { exact: true })).toBeVisible();
  await detail.getByRole('button', { name: '更多', exact: true }).click();
  const actions = page.getByRole('menu', { name: '排课操作' });
  const items = actions.getByRole('menuitem');
  await expect(actions.getByRole('menuitem', { name: '直播链接' })).toBeVisible();
  const labels = await items.allTextContents();
  const liveIndex = labels.findIndex(label => label.trim() === '直播链接');
  expect(labels[liveIndex - 1]?.trim()).toBe('已调出学员');
  await actions.getByRole('menuitem', { name: '直播链接' }).click();
  const modal = page.getByRole('dialog', { name: '查看直播链接' });
  await expect(modal.getByRole('img', { name: '直播二维码' })).toHaveAttribute('src', /^data:image\/png/);
  await expect(modal.getByRole('button', { name: '复制直播链接' })).toBeEnabled();
  await expect(modal.getByText('保存二维码或者复制链接发送给家长', { exact: true })).toBeVisible();
  await expect(modal.locator('.schedule-live-url')).toHaveCSS('font-size', '16px');
  const download = page.waitForEvent('download');
  await modal.getByRole('button', { name: '保存直播二维码' }).click();
  expect((await download).suggestedFilename()).toBe('直播二维码.png');
});
