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
  await expect(courses.getByRole('button', { name: '课程 5，已点名 2，待点名 3', exact: true })).toBeVisible();
  await expect(courses.locator('.workbench-course-time strong')).toHaveText(['08:00–08:45', '09:00–09:45', '10:00–11:00', '14:00–14:45', '16:00–16:45']);
  await expect(courses.locator('.workbench-course-title-row > .workbench-status-tag')).toHaveText(['已点名', '超时未点名', '已点名', '未点名', '未点名']);
  await expect(courses.locator('.workbench-course-detail .workbench-attendance-count')).toHaveText(['出勤：7/10', '出勤：0/10', '出勤：7/10', '出勤：0/10', '出勤：0/10']);
  await expect(courses.getByRole('button', { name: '点名', exact: true })).toHaveCount(5);
  const before = (await courses.textContent())!;
  await page.clock.setFixedTime(new Date('2026-11-24T21:00:00+08:00'));
  await page.reload();
  await expect(courses).toHaveText(before);
  await expect(page.getByRole('tab', { name: '今日课程 (5)' })).toBeVisible();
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
  const back = fullNav.getByRole('button', { name: '返回', exact: true });
  const switchToSheet = fullNav.getByRole('button', { name: '弹窗', exact: true });
  await expect(switchToSheet.locator('svg use')).toHaveAttribute('href', /#SSX-shrink$/);
  await expect(back).toBeFocused();
  await expect(fullNav.getByRole('img', { name: 'AIRA', exact: true })).toBeVisible();
  await expect(chat).toHaveCSS('border-top-left-radius', '0px');
  expect((await chat.boundingBox())!.y).toBeCloseTo(0, 0);
  await input.fill('全屏中的草稿');
  await switchToSheet.click();
  await expect(fullNav).toBeHidden();
  await expect(expand).toBeFocused();
  expect((await chat.boundingBox())!.height).toBeCloseTo(compactHeight, 0);
  await expect(input).toHaveValue('全屏中的草稿');
  await expand.click();
  await back.click();
  await expect(chat).toBeHidden();
  await expect(nav.getByRole('button', { name: '我的', exact: true })).toHaveAttribute('aria-current', 'page');
  await aira.click();
  await expect(input).toHaveValue('全屏中的草稿');
  await input.fill('');
  const suggestions = chat.getByRole('region', { name: 'Hi, 我是 AIRA' });
  await expect(suggestions.getByText('你的智校教学与教务 AI 伙伴')).toBeVisible();
  await expect(suggestions.locator('.v3-aira-hero-card')).toHaveCSS('backdrop-filter', 'blur(8px)');
  const featuredSend = suggestions.locator('.v3-aira-featured-arrow');
  await expect(featuredSend).toHaveCSS('width', '40px');
  await expect(featuredSend.locator('[data-icon=aira-chat-send]')).toBeVisible();
  await expect(suggestions.locator('.v3-aira-prompt-chip')).toHaveCount(3);
  const refreshPrompts = suggestions.getByRole('button', { name: '换一批', exact: true });
  await expect(refreshPrompts.locator('svg use')).toHaveAttribute('href', /#SSX-refresh$/);
  await expect(chat.getByRole('button', { name: '今天还有什么事情要处理？' })).toBeVisible();
  const send = chat.getByRole('button', { name: '发送', exact: true });
  const switchToVoice = chat.getByRole('button', { name: '切换到按住说话' });
  await expect(send).toBeHidden();
  await input.click();
  await expect(send).toBeHidden();
  await switchToVoice.click();
  await expect(input).toBeHidden();
  const hold = chat.getByRole('button', { name: '按住说话', exact: true });
  await expect(hold).toBeVisible();
  await hold.hover();
  await page.mouse.down();
  await expect(hold).toHaveText('松开结束');
  await page.mouse.up();
  await expect(hold).toHaveText('按住说话');
  await hold.focus();
  await page.keyboard.down('Space');
  await expect(hold).toHaveText('松开结束');
  await page.keyboard.up('Space');
  await expect(hold).toHaveText('按住说话');
  const switchToKeyboard = chat.getByRole('button', { name: '切换到键盘输入' });
  await expect(switchToKeyboard.locator('svg')).toHaveCSS('width', '22px');
  await expect(switchToKeyboard.locator('svg')).toHaveCSS('height', '22px');
  await switchToKeyboard.click();
  await expect(input).toBeVisible();
  await expect(input).not.toBeFocused();
  await expect(switchToVoice.locator('svg')).toHaveCSS('width', '22px');
  await expect(switchToVoice.locator('svg')).toHaveCSS('height', '22px');
  await input.click();
  await expect(input).toBeFocused();
  await input.fill('  ');
  await expect(send).toBeHidden();
  await input.fill('明天有哪些待办？');
  await expect(switchToVoice).toBeHidden();
  await expect(send).toBeVisible();
  await expect(send.locator('svg')).toHaveCSS('width', '16px');
  const composer = chat.locator('.aira-chat-composer');
  expect(await composer.evaluate(el => getComputedStyle(el).boxShadow)).not.toContain('inset');
  await expect(composer).toHaveCSS('height', '52px');
  await expect(composer).toHaveCSS('backdrop-filter', 'blur(12px)');
  const scrollport = chat.locator('.sheet-content');
  const footer = chat.locator('.sheet-footer');
  const scrollBounds = (await scrollport.boundingBox())!;
  const footerBounds = (await footer.boundingBox())!;
  expect(scrollBounds.y + scrollBounds.height).toBeCloseTo(footerBounds.y + footerBounds.height, 0);
  expect((await composer.boundingBox())!.y).toBeCloseTo(footerBounds.y, 0);
  await expect(composer).toHaveCSS('border-top-left-radius', '26px');
  await expect(chat).toHaveCSS('background-color', 'rgb(238, 242, 251)');
  await input.press('End');
  await input.press('Enter');
  await expect(input).toHaveValue('明天有哪些待办？\n');
  await expect(composer).toHaveCSS('height', '68px');
  await expect.poll(async () => {
    const padding = await scrollport.evaluate(el => Number.parseFloat(getComputedStyle(el).paddingBottom));
    return padding - (await footer.boundingBox())!.height;
  }).toBe(16);
  await input.fill('今天有哪些事情需要处理？'.repeat(35));
  await expect(composer).toHaveCSS('height', '148px');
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
    expect(sendBounds.x + sendBounds.width).toBeCloseTo(width - 22, 0);
    expect(sendBounds.y + sendBounds.height).toBeCloseTo(844 - 34 - 16, 0);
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
  await expect(chat.getByRole('button', { name: '帮我看看明天的课表' })).toBeVisible();
  await refreshPrompts.click();
  await expect(suggestions.getByRole('button', { name: '帮我安排一节新课' })).toBeVisible();
  await refreshPrompts.click();
  await expect(suggestions.getByRole('button', { name: '今天还有什么事情要处理？' })).toBeVisible();
  await refreshPrompts.click();
  await chat.getByRole('button', { name: '帮我看看明天的课表' }).click();
  const thinking = chat.getByRole('status').filter({ hasText: '正在思考...' });
  const lastQuestion = chat.getByRole('listitem', { name: '我的消息' }).last();
  await expect(lastQuestion).toHaveText('帮我看看明天的课表');
  await expect(thinking).toBeVisible();
  await expect(suggestions).toBeAttached();
  await expect(suggestions.getByRole('button', { name: '帮我看看明天的课表' })).toBeDisabled();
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
  await expect(chat.getByRole('log')).toHaveText('帮我看看明天的课表');
  await expect(input).toHaveValue('明天有哪些待办？');
  await input.fill('明天有哪些待办？\n还有什么要处理？');
  const sendFill = await send.evaluate(el => getComputedStyle(el, '::before').backgroundColor);
  await send.click();
  await expect(lastQuestion).toHaveText('明天有哪些待办？\n还有什么要处理？');
  await expect(thinking).toBeVisible();
  await expect(composer).toHaveCSS('height', '52px');
  await expect(input).toBeEmpty();
  await expect(send).toBeHidden();
  const stop = chat.getByRole('button', { name: '停止生成', exact: true });
  await expect(stop).toBeVisible();
  expect(await stop.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe(sendFill);
  await expect(switchToVoice).toBeHidden();
  await stop.click();
  await expect(thinking).toBeHidden();
  await expect(stop).toBeHidden();
  await expect(switchToVoice).toBeVisible();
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
  await expect(suggestions.getByRole('button', { name: '帮我看看明天的课表' })).toBeEnabled();
  await expect.poll(async () => {
    const replyBounds = (await reply.boundingBox())!;
    return replyBounds.y + replyBounds.height - (await composer.boundingBox())!.y;
  }).toBeLessThanOrEqual(-15);
  await expect(reply.locator('time')).toHaveText(/^\d{2}:\d{2}$/);
  const like = reply.getByRole('button', { name: '赞', exact: true });
  const dislike = reply.getByRole('button', { name: '踩', exact: true });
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
  await page.getByRole('button', { name: '课程 5，已点名 2，待点名 3', exact: true }).click();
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

test('schedule navigation title and date dropdowns use neutral text', async ({ page }) => {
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
  const scopePicker = page.getByRole('dialog', { name: '选择课表范围', exact: true });
  await scopePicker.getByRole('radio', { name: '全部课表', exact: true }).click();
  await expect(lessonSubtitle).toHaveText('李老师 · 教室 01');
  await page.getByRole('button', { name: '切换课表范围：全部课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();
  await expect(lessonSubtitle).toHaveText('李老师 · 教室 01');
  await firstLesson.getByRole('button', { name: /进入点名/ }).click();
  await expect(page.getByRole('main', { name: '少儿水彩 · A 班', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回课表', exact: true }).click();
  await firstLesson.locator('.schedule-course-detail').click();
  const dayDetails = page.getByRole('dialog', { name: '排课详情', exact: true });
  await expect(dayDetails).toBeVisible();
  await expect(dayDetails.locator('.sheet-footer')).toHaveCSS('height', '56px');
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
  await dayDetails.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await daySchedule.getByRole('button', { name: /素描基础 · C 班.*已上课/ }).click();
  await expect(dayDetails.getByRole('heading', { name: /^出勤 5\/8/ })).toBeVisible();
  await expect(dayStudents.getByText('出勤', { exact: true })).toHaveCount(5);
  await expect(dayStudents.getByText('缺勤', { exact: true })).toHaveCount(3);
  await dayDetails.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await daySchedule.getByRole('button', { name: /创意手工 · A 班.*未上课/ }).click();
  await expect(dayDetails.getByRole('button', { name: '点名', exact: true })).toBeVisible();
  await expect(dayDetails.getByRole('button', { name: '修改点名', exact: true })).toHaveCount(0);
  await expect(dayDetails.getByRole('button', { name: '撤销上课', exact: true })).toHaveCount(0);
  await expect(dayDetails.getByRole('heading', { name: /上课学员/ })).toBeVisible();
  await expect(dayStudents.locator('.ssx-avatar > img')).toHaveCount(5);
  await expect(dayStudents.getByRole('listitem').nth(4)).toContainText('陈小宇');
  await expect(dayStudents.getByRole('listitem').nth(4).locator('img')).toBeVisible();
  await expect(dayStudents.getByRole('listitem').nth(5).locator('.ssx-avatar')).toHaveText('宋');
  await dayDetails.getByRole('button', { name: '关闭弹层', exact: true }).click();
  // 取消不是删：这节仍留在当天列表里，整条转成灰色「已取消」——它本身就是「这节没上成」的记录。
  await daySchedule.getByRole('button', { name: /创意手工 · A 班.*未上课/ }).click();
  await dayDetails.getByRole('button', { name: '更多', exact: true }).click();
  const dayOperations = page.getByRole('menu', { name: '排课操作', exact: true });
  await dayOperations.getByRole('menuitem', { name: '取消排课', exact: true }).click();
  await expect(page.getByText('已取消排课', { exact: true })).toBeVisible();
  await expect(dayDetails).toHaveCount(0);
  await expect(daySchedule.getByRole('button', { name: /创意手工 · A 班.*已取消/ })).toBeVisible();
  await daySchedule.getByRole('button', { name: /语文提升班.*已取消/ }).click();
  const canceledActions = dayDetails.locator('.sheet-footer').getByRole('button');
  await expect(dayDetails.locator('.sheet-footer')).toHaveCSS('height', '56px');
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
  await colorButton.click();
  const colorSheet = page.getByRole('dialog', { name: '周课表配色', exact: true });
  await expect(colorSheet).toBeVisible();
  await colorSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await lookupButton.click();
  const busyMain = page.getByRole('main', { name: '查老师忙闲', exact: true });
  await expect(busyMain).toBeVisible();
  const liTeacherBtn = busyMain.getByRole('button', { name: '李老师', exact: true });
  await expect(liTeacherBtn).toHaveAttribute('aria-expanded', 'true');
  await expect(busyMain.getByText('08:00')).toBeVisible();
  // 点击「部分忙」打开详情底部弹窗
  await busyMain.getByRole('button', { name: '李老师 2026-11-25 08:00–10:00 部分忙，查看详情', exact: true }).click();
  const busyDetailSheet = page.getByRole('dialog', { name: '李老师 · 忙闲详情', exact: true });
  await expect(busyDetailSheet).toBeVisible();
  await expect(busyDetailSheet).toContainText('少儿水彩 · A 班');
  await busyDetailSheet.getByRole('button', { name: '知道了', exact: true }).click();
  await expect(busyDetailSheet).toHaveCount(0);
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

  // 老师课表已经是在看选中的老师，不再摆「任课老师」这一维；同组其它人还在。
  await page.getByRole('button', { name: '切换课表范围：全部课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '老师课表', exact: true }).click();
  await filter.click();
  const teacherScopeFilter = page.getByRole('main', { name: '老师课表筛选', exact: true });
  const teacherPeopleRows = teacherScopeFilter.getByRole('group', { name: '人员' });
  await expect(teacherPeopleRows.getByRole('button')).toHaveCount(3);
  await expect(teacherScopeFilter.getByRole('button', { name: /^任课老师/ })).toHaveCount(0);
  await expect(teacherPeopleRows.getByRole('button', { name: /^上课学员/ })).toBeVisible();
  await expect(teacherPeopleRows.getByRole('button', { name: /^班主任/ })).toBeVisible();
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
  await expect(roomScopeFilter.getByRole('group', { name: '人员' })).toBeVisible();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(roomScopeFilter).toHaveCount(0);

  await page.getByRole('button', { name: '切换课表范围：教室课表', exact: true }).click();
  await scopePicker.getByRole('radio', { name: '我的课表', exact: true }).click();
  const firstWeekLesson = page.locator('.schedule-week-lesson').first();
  await firstWeekLesson.click();
  const details = page.getByRole('dialog', { name: '排课详情' });
  await expect(details.getByRole('list', { name: '上课学员名单' }).locator('.ssx-avatar').first()).toBeVisible();
  const more = details.getByRole('button', { name: '更多', exact: true });
  const operations = page.getByRole('menu', { name: '排课操作', exact: true });
  const detailActions = details.locator('.sheet-footer').getByRole('button');
  await expect(detailActions).toHaveText(['更多', '撤销上课', '修改点名']);
  await expect(details.getByRole('button', { name: '修改点名', exact: true })).toHaveCSS('color', bodyColor);
  const undoClass = details.getByRole('button', { name: '撤销上课', exact: true });
  await expect(undoClass).toHaveClass(/button--danger/);
  await expect(details.getByRole('button', { name: /^(添加|移出)学员$/ })).toHaveCount(0);
  await more.click();
  await expect(operations.getByRole('menuitem')).toHaveText(['已调出学员']);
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
  await undoClass.click();
  const undoDialog = page.getByRole('dialog', { name: '撤销上课', exact: true });
  await expect(undoDialog).toContainText('回到未点名状态');
  await undoDialog.getByRole('button', { name: '确认撤销', exact: true }).click();
  await expect(page.getByText('已撤销上课，恢复为未点名', { exact: true })).toBeVisible();
  await expect(detailActions).toHaveText(['更多', '修改排课', '点名']);
  await expect(details.getByRole('list', { name: '上课学员名单' }).locator('.ssx-avatar')).toHaveCount(6);
  await expect(firstWeekLesson.locator('.schedule-week-status')).toHaveText('未上课');
  await details.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await page.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await expect(detailActions).toHaveText(['更多', '修改排课', '点名']);
  await details.getByRole('button', { name: '修改排课', exact: true }).click();
  const editForm = page.getByRole('main', { name: '修改排课', exact: true });
  await expect(editForm).toBeVisible();
  const editClass = editForm.getByRole('button', { name: /上课班级/ });
  await expect(editClass).toBeDisabled();
  await expect(editClass).toContainText('少儿水彩 · B 班');
  await expect(editClass.locator('.base-cell-arrow')).toHaveCount(0);
  await expect(editForm.getByRole('button', { name: /上课日期/ })).toBeVisible();
  await expect(editForm.getByRole('button', { name: /重复规则/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '保存', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回', exact: true }).click();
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
  await expect(temporaryStudent.locator('.schedule-detail-student-tag')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.45)');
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
  await details.getByRole('button', { name: '关闭弹层', exact: true }).click();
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
  await expect(weekDropdown).toHaveText('11-23 至 11-29');
  await expect(page.locator('.schedule-week-lesson').first()).toBeVisible();
  await back.click();
  await expect(features.getByRole('button', { name: '点名', exact: true })).toHaveCount(0);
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
  const warning = page.getByRole('dialog', { name: '发现上课冲突' });
  await expect(warning).toContainText('有 1 节课');
  await warning.getByRole('button', { name: '仍然保存' }).click();
  await expect(page.getByText('已新增 2 节课', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '回到今天', exact: true }).click();
  const day = page.getByRole('region', { name: '当天课程安排' });
  await expect(day.getByText('少儿水彩 · A 班', { exact: true })).toHaveCount(2);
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
  await page.getByRole('dialog', { name: '选择课表范围', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();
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
  await page.getByRole('dialog', { name: '选择课表范围', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();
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
  await page.getByRole('dialog', { name: '选择课表范围', exact: true }).getByRole('radio', { name: '老师课表', exact: true }).click();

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
  const details = page.getByRole('dialog', { name: '排课详情', exact: true });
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
  const details = page.getByRole('dialog', { name: '排课详情', exact: true });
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
  const details = page.getByRole('dialog', { name: '排课详情', exact: true });
  const detailNames = await details.getByRole('list', { name: '上课学员名单' })
    .locator('.schedule-detail-student-name').allInnerTexts();
  await details.getByRole('button', { name: '点名', exact: true }).click();

  const rollCall = page.locator('.rollcall-page main.product-scroll');
  await expect(rollCall).toBeVisible();
  await expect(page.getByRole('button', { name: '点名上课', exact: true })).toBeVisible();
  // 标题换成班级名，下面一行小字提示沿用「选择老师」的组合。
  await expect(page.locator('.person-picker-nav-title .app-page-title')).toHaveText('少儿水彩 · B 班');
  await expect(page.locator('.person-picker-nav-title .person-picker-availability-time')).toContainText('14:00–15:00');
  const stats = page.locator('.rollcall-stats');
  await expect(stats).toContainText(`出勤 0/${detailNames.length}`);
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('计费');
  for (const dynamicCharge of [true, false]) {
    await page.evaluate(value => {
      window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value }, window.location.origin);
    }, dynamicCharge);
    await expect(stats.locator('.rollcall-stats-end')).toHaveText('计费');
  }
  await expect(rollCall.locator('.rollcall-list-sticky')).toHaveCSS('position', 'sticky');
  await expect(rollCall.locator('.rollcall-name')).toHaveText([...detailNames].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')));
  await expect(rollCall.locator('.ssx-avatar')).toHaveCount(detailNames.length);
  // 默认一个都不勾；课时勾选、试听勾选、模拟标签和拍照按钮都不在这一页。
  await expect(rollCall.locator('.rollcall-select[data-checked]')).toHaveCount(0);
  await expect(rollCall.locator('.rollcall-charge-main')).toHaveText(detailNames.map(() => '不计费'));
  await expect(rollCall.locator('.rollcall-trial, .rollcall-tags, .ssx-tag, .rollcall-camera')).toHaveCount(0);
  await expect(rollCall.getByRole('heading', { name: '学员列表' })).toBeVisible();

  for (const name of [detailNames[0], detailNames[detailNames.length - 1]]) {
    await rollCall.getByRole('button', { name: `查看${name}的学员资料`, exact: true }).click();
    const profile = page.getByRole('dialog', { name: `${name}的学员资料`, exact: true });
    await expect(profile.getByRole('term')).toHaveText(['学员类别', '缺勤统计', '可延期']);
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
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('计费');
  await expect(rollCall.locator('.rollcall-row .rollcall-select[data-checked]')).toHaveCount(detailNames.length);
  for (const name of [...detailNames].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')).slice(0, 2)) {
    await rollCall.getByRole('button', { name: `编辑${name}的计费课时`, exact: true }).click();
    const allocation = page.getByRole('dialog', { name: `${name}的计费课时`, exact: true });
    await expect(allocation.getByRole('group', { name: '已购课程' }).getByRole('checkbox')).toHaveCount(2);
    await allocation.getByRole('button', { name: '取消', exact: true }).click();
  }
  await stats.locator('.rollcall-select-all').click();
  await expect(stats).toContainText(`出勤 0/${detailNames.length}`);
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('计费');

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
  const finishedLesson = page.locator('.schedule-week-lesson').first();
  await finishedLesson.click();
  const attendance = details.getByRole('heading', { name: /^出勤 6\/6/ });
  await expect(attendance).toBeVisible();
  const editAttendance = details.getByRole('button', { name: '修改点名', exact: true });
  await editAttendance.click();
  await expect(rollCall.locator('.rollcall-row .rollcall-select[data-checked]')).toHaveCount(6);
  await expect(stats.getByRole('checkbox', { name: '全选' })).toBeChecked();
  const studentRow = rollCall.getByRole('listitem').filter({ hasText: '周子涵' });
  const editCharge = studentRow.getByRole('button', { name: '编辑周子涵的计费课时', exact: true });
  await expect(editCharge).toContainText('1 课时');
  await expect(editCharge).toContainText('少儿水彩');
  await editCharge.click();
  const editor = page.getByRole('dialog', { name: '周子涵的计费课时', exact: true });
  await expect(editor.getByRole('radio', { name: '不计费', exact: true })).toHaveAttribute('aria-checked', 'false');
  await expect(editor.getByRole('radio', { name: '计费', exact: true })).toHaveAttribute('aria-checked', 'true');
  // 固定课消只锁定总课时，可以将 1 课时分给两门课程。
  await expect(editor.getByRole('textbox', { name: '计费课时', exact: true })).toHaveCount(0);
  await expect(editor.locator('.rollcall-fixed-charge')).toContainText('1 课时');
  const confirmAllocation = editor.getByRole('button', { name: '确定', exact: true });
  await editor.getByRole('checkbox', { name: '阅读写作', exact: true }).click();
  await expect(editor.getByRole('checkbox', { name: '少儿水彩', exact: true })).toBeChecked();
  await editor.getByRole('textbox', { name: '少儿水彩扣减课时' }).fill('0.25');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.75');
  await expect(editor.getByRole('status')).toHaveText(/本次课消：1\s*已选择：1/);
  await confirmAllocation.click();
  await expect(editCharge).toContainText('1 课时');
  await expect(editCharge).toContainText('少儿水彩 等 2 个课程');
  await editCharge.click();
  await expect(editor.getByRole('textbox', { name: '少儿水彩扣减课时' })).toHaveValue('0.25');
  await expect(editor.getByRole('textbox', { name: '阅读写作扣减课时' })).toHaveValue('0.75');
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin);
  });
  await editor.getByRole('textbox', { name: '计费课时', exact: true }).fill('2');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('');
  await confirmAllocation.click();
  await expect(page.getByText('请为每门已选课程填写大于 0 的扣减课时', { exact: true })).toBeVisible();
  await editor.getByRole('textbox', { name: '少儿水彩扣减课时' }).fill('1.5');
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.4');
  await confirmAllocation.click();
  await expect(page.getByText('各课程扣减课时合计须等于计费课时', { exact: true })).toBeVisible();
  await editor.getByRole('textbox', { name: '阅读写作扣减课时' }).fill('0.5');
  await expect(editor.getByRole('status')).toHaveText(/本次课消：2\s*已选择：2/);
  await confirmAllocation.click();
  await expect(editCharge).toContainText('2 课时');
  const firstStudent = rollCall.getByRole('checkbox', { name: '陈小宇 出勤', exact: true });
  await firstStudent.click();
  await expect(stats.getByRole('checkbox', { name: '全选' })).toHaveAttribute('aria-checked', 'mixed');
  const editAbsentCharge = rollCall.getByRole('button', { name: '编辑陈小宇的计费课时', exact: true });
  const singleChargeEditor = page.getByRole('dialog', { name: '陈小宇的计费课时', exact: true });
  await expect(editAbsentCharge).toContainText('不计费');
  await editAbsentCharge.click();
  await expect(singleChargeEditor.getByRole('radio', { name: '不计费', exact: true })).toHaveAttribute('aria-checked', 'true');
  await singleChargeEditor.getByRole('radio', { name: '计费', exact: true }).click();
  await singleChargeEditor.getByRole('textbox', { name: '计费课时', exact: true }).fill('0.5');
  await singleChargeEditor.getByRole('button', { name: '确定', exact: true }).click();
  await expect(editAbsentCharge).toContainText('0.5 课时');
  await expect(firstStudent).not.toBeChecked();
  await expect(stats).toContainText('出勤 5/6');
  await expect(stats).not.toContainText('试听');

  const editZeroCharge = rollCall.getByRole('button', { name: '编辑林可的计费课时', exact: true });
  await editZeroCharge.click();
  const linkeEditor = page.getByRole('dialog', { name: '林可的计费课时', exact: true });
  await linkeEditor.getByRole('radio', { name: '不计费', exact: true }).click();
  await expect(linkeEditor.getByRole('radio', { name: '不计费', exact: true })).toHaveAttribute('aria-checked', 'true');
  await linkeEditor.getByRole('button', { name: '确定', exact: true }).click();
  await expect(editZeroCharge).toContainText('不计费');
  await expect(rollCall.getByRole('checkbox', { name: '林可 出勤', exact: true })).toBeChecked();
  await expect(stats).toContainText('出勤 5/6');
  await expect(stats.locator('.rollcall-stats-end')).toHaveText('计费');
  const submitAttendance = page.getByRole('button', { name: '提交点名', exact: true });
  const absenceSheet = page.getByRole('dialog', { name: '确认提交点名', exact: true });
  await submitAttendance.click();
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText('5出勤');
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText('1缺勤');
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText('5计费');
  await expect(absenceSheet.getByRole('group', { name: '点名统计', exact: true })).toContainText('0试听');
  await expect(absenceSheet).toContainText('计费未出勤 1 人 · 出勤未计费 1 人');
  await expect(absenceSheet.getByRole('group', { name: '计费未出勤', exact: true })).toContainText('陈小宇');
  await expect(absenceSheet.getByRole('group', { name: '出勤未计费', exact: true })).toContainText('林可');
  await expect(absenceSheet.getByRole('group', { name: '缺勤学员', exact: true })).toBeVisible();
  await expect(absenceSheet.getByRole('button', { name: '批量设置缺勤原因', exact: true })).toBeVisible();
  const reason = absenceSheet.getByRole('button', { name: '陈小宇的缺勤原因', exact: true });
  await expect(absenceSheet.getByRole('group', { name: '缺勤学员', exact: true }).locator('.student-picker-avatar')).toHaveCount(1);
  await expect(absenceSheet.getByText('陈小宇', { exact: true })).toHaveCSS('font-size', '14px');
  await expect(reason).toHaveText('选填');
  await reason.click();
  const reasonPicker = page.getByRole('dialog', { name: '陈小宇的缺勤原因', exact: true });
  await expect(reasonPicker.getByRole('button', { name: '返回', exact: true })).toHaveCount(0);
  await expect(reasonPicker.getByRole('button', { name: '关闭弹层', exact: true })).toBeVisible();
  await reasonPicker.getByRole('radio', { name: '病假', exact: true }).click();
  await expect(reason).toHaveText('病假');
  await absenceSheet.getByRole('button', { name: '确认提交', exact: true }).click();
  await finishedLesson.click();
  await expect(details.getByRole('heading', { name: /^出勤 5\/6/ })).toBeVisible();
  await expect(details.getByRole('listitem').filter({ hasText: '陈小宇' })).toContainText('缺勤');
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
  await expect(editAbsentCharge).toContainText('0.5 课时');
  await expect(editZeroCharge).toContainText('不计费');
  await submitAttendance.click();
  await absenceSheet.getByRole('button', { name: /缺勤/ }).click();
  await expect(reason).toHaveText('病假');
  await absenceSheet.getByRole('button', { name: '取消', exact: true }).click();
  await expect(editCharge).toContainText('2 课时');
  await expect(editCharge).toContainText('少儿水彩 等 2 个课程');
  await page.evaluate(() => {
    window.postMessage({ type: 'ssx-rollcall-dynamic-charge', value: true }, window.location.origin);
  });
  await editCharge.click();
  await expect(editor.getByRole('textbox', { name: '少儿水彩扣减课时' })).toHaveValue('1.5');
  await expect(editor.getByRole('textbox', { name: '阅读写作扣减课时' })).toHaveValue('0.5');
  await editor.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(stats.getByRole('button')).toHaveCount(0);
  const moreActions = page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '更多操作', exact: true });
  const moreMenu = page.getByRole('menu', { name: '点名更多操作', exact: true });
  await moreActions.click();
  await expect(moreMenu.getByRole('menuitem')).toHaveText(['编辑', '学员排序']);
  await moreMenu.getByRole('menuitem', { name: '编辑', exact: true }).click();
  const lessonEditSheet = page.getByRole('dialog', { name: '编辑', exact: true });
  await expect(lessonEditSheet.getByRole('button', { name: /任课老师/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /助教/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /上课日期/ })).toBeVisible();
  await expect(lessonEditSheet.getByRole('button', { name: /上课时段/ })).toBeVisible();
  await lessonEditSheet.getByLabel('上课内容', { exact: true }).fill('水彩晕染练习');
  await lessonEditSheet.getByRole('button', { name: '添加示例图', exact: true }).click();
  await lessonEditSheet.getByLabel('备注', { exact: true }).fill('带好水彩笔');
  await lessonEditSheet.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByText('已保存修改', { exact: true })).toBeVisible();
  await expect(stats).toContainText('出勤 5/6');
  await expect(editCharge).toContainText('2 课时');
  await expect(editAbsentCharge).toContainText('0.5 课时');
  await expect(editZeroCharge).toContainText('不计费');
  await firstStudent.click();
  await page.locator('.rollcall-footer').getByRole('button', { name: '取消', exact: true }).click();
  await expect(rollCall).toHaveCount(0);
  await finishedLesson.click();
  await expect(details.getByRole('heading', { name: /^出勤 5\/6/ })).toBeVisible();
  await detailProfileTrigger.click();
  await detailProfile.getByRole('button', { name: '编辑备注', exact: true }).click();
  await expect(noteInput).toHaveValue(savedStudentNote);
});

test('finished lesson detail shows editable absence reasons under the absent label', async ({ page }) => {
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
  const details = page.getByRole('dialog', { name: '排课详情', exact: true });
  const attendanceHeading = details.getByRole('heading', { name: /^出勤 5\/8/ });
  await expect(attendanceHeading).toBeVisible();
  await expect(attendanceHeading).toContainText('计费');
  await expect(attendanceHeading).toContainText('试听');
  // 出勤是实心圆勾、缺勤是实心惊叹图标，跟着状态色走。
  await expect(details.locator('.schedule-detail-attendance-status[data-tone="success"] use').first())
    .toHaveAttribute('href', /SSX-check-circle-fill$/);
  await expect(details.locator('.schedule-detail-attendance-status[data-tone="danger"] use').first())
    .toHaveAttribute('href', /SSX-exclamation-polygon-fill$/);
  // 只有缺勤学员的状态下面有这一行，没设置时是占位文字 + 下拉图标。
  const reasons = details.locator('.schedule-detail-absence-reason');
  await expect(reasons).toHaveCount(3);
  await expect(reasons).toHaveText(['缺勤原因', '缺勤原因', '缺勤原因']);
  await expect(reasons.first().locator('svg')).toBeVisible();
  const songyu = details.getByRole('button', { name: '宋雨的缺勤原因', exact: true });
  await songyu.click();
  // 和点名确认弹层同一个单选弹层：选项一致，也没有「返回」，只有右侧关闭。
  const picker = page.getByRole('dialog', { name: '宋雨的缺勤原因', exact: true });
  await expect(picker.getByRole('radio')).toHaveCount(4);
  for (const option of ['事假', '病假', '未请假', '其他']) {
    await expect(picker.getByRole('radio', { name: option, exact: true })).toBeVisible();
  }
  await expect(picker.getByRole('button', { name: '返回', exact: true })).toHaveCount(0);
  await expect(picker.getByRole('button', { name: '关闭弹层', exact: true })).toBeVisible();
  await picker.getByRole('radio', { name: '事假', exact: true }).click();
  await expect(songyu).toHaveText('事假');
  // 写回课节：关掉详情再打开仍保留，且能再改成别的原因。
  await details.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await finishedLesson.click();
  await expect(details.getByRole('button', { name: '宋雨的缺勤原因', exact: true })).toHaveText('事假');
  await details.getByRole('button', { name: '宋雨的缺勤原因', exact: true }).click();
  await page.getByRole('dialog', { name: '宋雨的缺勤原因', exact: true })
    .getByRole('radio', { name: '病假', exact: true }).click();
  await expect(details.getByRole('button', { name: '宋雨的缺勤原因', exact: true })).toHaveText('病假');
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
  const details = page.getByRole('dialog', { name: '排课详情', exact: true });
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
  await expect(rangeSheet.getByRole('button', { name: '今天', exact: true })).toBeVisible();
  await expect(rangeSheet.getByRole('button', { name: '本月', exact: true })).toBeVisible();
  await rangeSheet.getByRole('button', { name: '最近7天', exact: true }).click();
  await rangeSheet.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByRole('button', { name: '时间区间筛选', exact: true })).toContainText('最近7天');
  // 换回本月，列表里才有可调入的课。
  await page.getByRole('button', { name: '时间区间筛选', exact: true }).click();
  await page.getByRole('dialog', { name: '选择日期区间', exact: true }).getByRole('button', { name: '本月', exact: true }).click();
  await page.getByRole('dialog', { name: '选择日期区间', exact: true }).getByRole('button', { name: '确认', exact: true }).click();

  // 班级选择走排课表单同款整屏选班级页，限定到当前课程所在校区和对应课程且不可换。
  await page.getByRole('button', { name: /班级选择/ }).click();
  await expect(page.locator('.temp-transfer-class-picker-layer .app-page-title')).toHaveText('选择可调入的班级');
  await expect(page.locator('.class-picker-row').first().locator('.class-picker-row-detail')).toBeVisible();
  await page.getByRole('button', { name: '城西校区 · 创意手工', exact: true }).click();
  await expect(page.getByText('已限定当前课程所在校区及对应课程，不可更换', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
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
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await page.getByRole('button', { name: '周', exact: true }).click();
  await page.locator('.schedule-week-lesson').first().click();
  await page.getByRole('dialog', { name: '排课详情', exact: true }).getByRole('button', { name: '修改点名', exact: true }).click();

  const row = page.locator('.rollcall-row').filter({ has: page.getByRole('checkbox', { name: '陈嘉 出勤', exact: true }) });
  const name = row.locator('.rollcall-name');
  const billingMain = row.locator('.rollcall-charge-toggle');
  const billingSummary = row.locator('.rollcall-billing-summary');
  const tags = row.locator('.rollcall-student-meta-tags');
  await expect(tags).toBeVisible();
  const billingCheckbox = row.getByRole('checkbox', { name: '陈嘉 计费', exact: true });
  await expect(billingCheckbox).toBeChecked();
  await billingCheckbox.click();
  await expect(billingSummary).toHaveCount(0);
  const uncheckedBilling = (await billingMain.boundingBox())!;
  const taggedContent = (await row.locator('.rollcall-content').boundingBox())!;
  expect(uncheckedBilling.y + uncheckedBilling.height / 2).toBeCloseTo(taggedContent.y + taggedContent.height / 2);
  await billingCheckbox.click();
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
  const note = '下节课补练色彩搭配，先看完课堂示范，再完成两种不同构图的练习并带来课堂交流。';
  await editor.getByRole('textbox', { name: '备注', exact: true }).fill(note);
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
});

for (const scenario of [
  { unit: '课时', label: '计费课时', theme: 'light', dynamic: false },
  { unit: '次', label: '计费次数', theme: 'dark', dynamic: true },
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
    const details = page.getByRole('dialog', { name: '排课详情', exact: true });
    await details.getByRole('button', { name: scenario.dynamic ? '点名' : '修改点名', exact: true }).click();
    await page.getByRole('list', { name: '上课学员点名' }).getByRole('button', { name: `编辑陈嘉的${scenario.label}`, exact: true }).click();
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
  await page.getByRole('dialog', { name: '排课详情', exact: true }).getByRole('button', { name: '点名', exact: true }).click();

  const toolbar = page.locator('.rollcall-list-header');
  await expect(toolbar.getByRole('heading', { name: '学员列表' })).toBeVisible();
  await expect(toolbar.getByRole('button')).toHaveCount(2);
  const names = page.locator('.rollcall-name');
  const originalOrder = await names.allTextContents();
  await page.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '更多操作' }).click();
  const menu = page.getByRole('menu', { name: '点名更多操作' });
  await expect(menu.getByRole('menuitem')).toHaveText(['编辑', '学员排序']);
  await expect(menu.getByRole('menuitem', { name: '学员排序' }).locator('[data-icon="list-sort"]')).toBeVisible();
  await menu.getByRole('menuitem', { name: '学员排序' }).click();
  await page.getByRole('dialog', { name: '排序方式' }).getByRole('button', { name: '按姓名排序' }).click();
  await expect(names).toHaveText([...originalOrder].reverse());

  await toolbar.getByRole('button', { name: '搜索学员' }).click();
  const search = page.getByRole('dialog', { name: '搜索学员' });
  const query = search.getByRole('textbox', { name: '搜索学员' });
  await query.fill('不存在的名字');
  await expect(search.getByText('未找到匹配的学员')).toBeVisible();
  const selected = originalOrder[0];
  await query.fill(selected);
  await search.getByRole('button', { name: selected, exact: true }).click();
  await expect(search).toHaveCount(0);
  const matchedAvatar = page.getByRole('button', { name: `查看${selected}的学员资料`, exact: true });
  await expect(matchedAvatar).toBeInViewport();
  await expect(matchedAvatar).toBeFocused();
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

  await toolbar.getByRole('button', { name: '添加学员' }).click();
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: /林可/ }).first().click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await page.getByRole('dialog', { name: '加入学员', exact: true }).getByRole('button', { name: '仅加入这节课', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(attendance).toContainText(`出勤 0/${originalOrder.length + 1}`);
  await expect(rollCall.getByRole('checkbox', { name: '林可 出勤' })).not.toBeChecked();
  expect(await scroll.evaluate(element => element.scrollTop)).toBeCloseTo(scrollBefore);
});
