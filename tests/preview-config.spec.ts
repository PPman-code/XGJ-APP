import { test, expect } from '@playwright/test';

test('teacher App lists complete home version names and loads the shared empty illustration', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-24T12:00:00Z'));
  await page.goto('/#/?page=teacher-app&theme=light');
  await expect(page.getByRole('complementary', { name: '当前页面配置' })).toHaveCSS('height', `${page.viewportSize()!.height - 104}px`);
  await expect(page.getByText('教师端-app · 可点击交互原型', { exact: true })).toHaveCount(0);
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: '账号登录', exact: true }).click();
  await frame.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await frame.getByLabel('密码', { exact: true }).fill('888888');
  await frame.getByRole('button', { name: '登录', exact: true }).click();

  const version = page.getByRole('combobox', { name: '页面版本', exact: true });
  await expect(page.locator('.config-heading').getByRole('combobox', { name: '页面版本', exact: true })).toBeVisible();
  await expect(page.getByText('首页版本', { exact: true })).toHaveCount(0);
  await expect(version.locator('option')).toHaveText(['首页 v1', '首页 v2', '首页 v3', '首页 v4']);
  await expect(version).toHaveValue('v4');
  const shortcutsRegion = frame.locator('.teacher-workbench').getByRole('region', { name: '常用功能', exact: true });
  const homeShortcuts = shortcutsRegion.locator('.home-entry');
  await expect(homeShortcuts).toHaveText(['收费', '课表', '学员', '商城']);
  await expect(shortcutsRegion.getByRole('button', { name: '学员', exact: true }).locator('[data-tone]')).toHaveAttribute('data-tone', 'violet');
  const report = frame.getByRole('region', { name: '经营数据专区', exact: true });
  const reportToggle = page.getByRole('switch', { name: '显示经营数据专区' });
  await expect(shortcutsRegion).not.toHaveClass(/home-card/);
  await expect(shortcutsRegion.getByRole('heading')).toHaveCount(0);
  await expect(shortcutsRegion.getByRole('button')).toHaveCount(4);
  await expect(report).toHaveCount(0);
  await expect(frame.locator('.workbench-portrait')).toHaveCount(0);
  await expect(reportToggle).toHaveCount(0);
  await version.selectOption('v1');
  await expect(frame.getByRole('region', { name: '今日上课', exact: true })).toBeVisible();
  await version.selectOption('v3');
  await expect(frame.getByRole('tab', { name: '首页', exact: true })).toBeVisible();
  await frame.getByRole('tab', { name: 'AIRA', exact: true }).click();
  const refreshPrompts = frame.getByRole('button', { name: '换一批', exact: true });
  const featuredPrompt = frame.locator('.v3-aira-featured-prompt');
  await expect(featuredPrompt).toHaveText('今天还有哪几节课没点名？');
  await refreshPrompts.click();
  await expect(featuredPrompt).toHaveText('帮我看看明天的课表');
  await refreshPrompts.click();
  await expect(featuredPrompt).toHaveText('帮我安排一节新课');
  await refreshPrompts.click();
  await expect(featuredPrompt).toHaveText('今天还有哪几节课没点名？');
  await frame.getByRole('tab', { name: '数据', exact: true }).click();
  await expect(frame.getByRole('tab', { name: '报表', exact: true })).toHaveCount(0);
  const reportShortcuts = frame.getByRole('group', { name: '报表快捷入口', exact: true });
  await expect(reportShortcuts.getByRole('button').filter({ has: frame.locator('.v3-aira-shortcut-icon') })).toHaveText(['收费汇总表', '退费汇总表', '课程收费汇总表', '净收汇总表']);
  await reportShortcuts.getByRole('button', { name: '查看全部报表', exact: true }).press('Enter');
  await expect(reportShortcuts.getByRole('button').filter({ has: frame.locator('.v3-aira-shortcut-icon') })).toHaveCount(7);
  await expect(frame.getByRole('dialog')).toHaveCount(0);
  await reportShortcuts.getByRole('button', { name: '目标排行', exact: true }).click();
  await expect(frame.getByText('功能未接入', { exact: true })).toBeVisible();
  await expect(frame.getByRole('dialog', { name: '目标排行', exact: true })).toHaveCount(0);
  await reportShortcuts.getByRole('button', { name: '收起报表', exact: true }).click();
  const reportButtons = reportShortcuts.getByRole('button').filter({ has: frame.locator('.v3-aira-shortcut-icon') });
  await expect(reportButtons).toHaveCount(4);
  const composer = frame.getByRole('textbox', { name: '向 AIRA 提问', exact: true });
  const dockTop = () => composer.evaluate(element => element.getBoundingClientRect().top);
  await reportButtons.first().scrollIntoViewIfNeeded();
  await expect(frame.locator('.v3-data-report-more')).toHaveCSS('max-height', '0px');
  const shortcut = (await reportButtons.first().boundingBox())!;
  const startX = shortcut.x + shortcut.width / 2;
  const startY = shortcut.y + shortcut.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  const beforeDrag = await dockTop();
  await page.mouse.move(startX, startY - 45, { steps: 5 });
  await expect.poll(dockTop).toBeLessThan(beforeDrag - 28);
  await page.mouse.up();
  await expect(reportButtons).toHaveCount(7);
  await expect(frame.locator('.v3-data-report-more')).toHaveCSS('max-height', '112px');
  const expandedTop = await dockTop();
  const expandedShortcut = (await reportButtons.first().boundingBox())!;
  const expandedX = expandedShortcut.x + expandedShortcut.width / 2;
  const expandedY = expandedShortcut.y + expandedShortcut.height / 2;
  await page.mouse.move(expandedX, expandedY);
  await page.mouse.down();
  await page.mouse.move(expandedX, expandedY - 80, { steps: 6 });
  await expect.poll(dockTop).toBeLessThan(expandedTop - 8);
  expect(await dockTop()).toBeGreaterThan(expandedTop - 80);
  await page.mouse.up();
  await expect.poll(async () => Math.abs(await dockTop() - expandedTop)).toBeLessThan(1);
  await expect(reportButtons).toHaveCount(7);
  await page.mouse.move(expandedX, expandedY);
  await page.mouse.down();
  await page.mouse.move(expandedX, expandedY + 65, { steps: 6 });
  await page.mouse.up();
  await expect(reportButtons).toHaveCount(4);
  await expect.poll(async () => Math.abs(await dockTop() - beforeDrag)).toBeLessThan(1);
  await reportShortcuts.getByRole('button', { name: '查看全部报表', exact: true }).press('Enter');
  await expect(reportButtons).toHaveCount(7);
  await frame.getByRole('heading', { name: '昨日经营概览', exact: true }).click();
  await expect(reportButtons).toHaveCount(4);
  await expect(reportShortcuts.getByRole('button', { name: '查看全部报表', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await frame.getByRole('button', { name: '我的与校区', exact: true }).click();
  const profileDrawer = frame.getByRole('dialog', { name: '我的与校区', exact: true });
  await profileDrawer.getByRole('button', { name: '设置', exact: true }).click();
  await expect(profileDrawer).toBeHidden();
  await expect(frame.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
  await expect(frame.getByRole('group', { name: '通用', exact: true })).toBeVisible();
  await expect(frame.getByRole('button', { name: '修改密码', exact: true })).toBeVisible();
  await expect(frame.getByRole('group', { name: '账号管理', exact: true })).toHaveCount(0);
  await expect(frame.getByRole('heading', { name: '昨日经营概览', exact: true })).toHaveCount(0);
  await frame.getByRole('button', { name: '返回我的', exact: true }).click();
  await expect(profileDrawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(frame.getByRole('tab', { name: '数据', exact: true })).toHaveAttribute('aria-selected', 'true');
  await version.selectOption('v2');
  await expect(homeShortcuts).toHaveText(['收费', '课表', '学员', '商城']);
  await expect(shortcutsRegion).toHaveClass('home-card');
  await expect(report).toBeVisible();
  await expect(frame.locator('.workbench-portrait')).toBeVisible();
  await expect(reportToggle).toBeChecked();
  const standaloneLink = page.getByRole('link', { name: '独立打开' });
  await expect(standaloneLink).toHaveAttribute('href', /workbenchVersion=v2/);
  const todayBadge = frame.getByRole('tab', { name: '今日课程 (4)', exact: true }).locator('.workbench-v2-tile-badge');
  await expect(todayBadge).toHaveCount(0);
  const rollCallTab = frame.getByRole('tab', { name: '待点名 (4)', exact: true });
  const rollCallBadge = rollCallTab.locator('.workbench-v2-tile-badge');
  await expect(rollCallBadge).toHaveText('4');
  await rollCallTab.click();
  await expect(rollCallBadge).toHaveCount(0);
  await expect(todayBadge).toHaveText('4');
  const overdue = frame.getByRole('tabpanel', { name: '待点名 (4)', exact: true });
  const dates = overdue.getByRole('heading', { level: 3 });
  await expect(dates).toHaveText(['11月24日星期二', '11月23日星期一', '11月21日星期六']);
  await expect(dates.first()).toHaveCSS('font-size', '12px');
  await expect(dates.first()).toHaveCSS('text-align', 'center');
  await expect(overdue.locator('.app-course-dot, .workbench-course-connector')).toHaveCount(0);
  await expect(overdue.getByRole('listitem')).toHaveCount(4);
  await expect(overdue.locator('.workbench-status-tag')).toHaveCount(0);
  await expect(overdue.locator('.workbench-attendance-count')).toHaveText(['出勤：0/10', '出勤：0/12', '出勤：0/8', '出勤：0/14']);

  for (const label of ['待点评', '待跟进', '待审批']) {
    const emptyTab = frame.getByRole('tab', { name: `${label} (0)`, exact: true });
    await expect(emptyTab).toBeVisible();
    await expect(emptyTab.locator('.workbench-v2-tile-badge')).toHaveCount(0);
  }

  const reviewTab = frame.getByRole('tab', { name: '待点评 (0)', exact: true });
  await reviewTab.click();
  await expect(reviewTab.locator('.workbench-v2-tile-badge')).toHaveCount(0);
  await expect(rollCallBadge).toHaveText('4');
  const empty = frame.getByRole('tabpanel', { name: /待点评/ });
  await expect(empty.getByText('暂无待点评课次', { exact: true })).toBeVisible();
  const illustration = empty.locator('img.empty-state-illustration');
  await expect(illustration).toHaveAttribute('src', /illustrations\/empty\/guanzai-sparkle\.png$/);
  await expect.poll(() => illustration.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBe(802);

  await version.selectOption('v4');
  await expect(homeShortcuts).toHaveText(['收费', '课表', '学员', '商城']);
  await expect(standaloneLink).toHaveAttribute('href', /workbenchVersion=v4/);
  const tasks = frame.getByRole('region', { name: '我的待办', exact: true });
  await expect(tasks.getByRole('heading', { name: '我的待办', exact: true })).toBeVisible();
  await expect(tasks.locator('.home-todos button')).toHaveText(['2待点名', '1待审批', '4待跟进', '3待点评']);
  const help = tasks.getByRole('button', { name: '待办说明', exact: true });
  await help.click();
  const definitions = frame.getByRole('dialog', { name: '气泡提示' });
  await expect(definitions.getByRole('listitem')).toHaveText([
    '待点名：今天，未点名的排课数。',
    '待审批：截至今天，未处理的审批单。',
    '待跟进：截至今天，未跟进的意向客户数。',
    '待点评：近三天，未点评的上课记录数。',
  ]);
  await help.press('Escape');
  await expect(definitions).toHaveCount(0);
  const today = frame.getByRole('region', { name: '今日上课', exact: true });
  await expect(today.getByRole('heading', { name: '今日上课', exact: true })).toBeVisible();
  await expect(today.locator('.home-card-heading').getByRole('button')).toHaveCount(0);
  await expect(today.getByRole('listitem')).toHaveCount(4);
  await expect(frame.locator('.app-page')).toHaveCSS('background-image', 'none');
  const ambientLayers = await frame.locator('.app-page').evaluate(panel =>
    ['::before', '::after'].map(layer => getComputedStyle(panel, layer).backgroundImage));
  expect(ambientLayers).toEqual(['none', 'none']);
  const cardSurface = 'rgb(255, 255, 255)';
  const agenda = frame.locator('.workbench-home-agenda');
  await expect(agenda.getByRole('region', { name: '我的待办', exact: true })).toBeVisible();
  await expect(agenda.getByRole('region', { name: '今日上课', exact: true })).toBeVisible();
  await expect(agenda).toHaveCSS('background-image', /linear-gradient/);
  await expect(agenda).toHaveCSS('margin-left', '0px');
  await expect(agenda).toHaveCSS('margin-right', '0px');
  for (const section of [shortcutsRegion, agenda]) {
    await expect.poll(() => section.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const scrollBounds = element.closest('.product-scroll')!.getBoundingClientRect();
      return { left: bounds.left - scrollBounds.left, right: scrollBounds.right - bounds.right };
    })).toEqual({ left: 0, right: 0 });
  }
  await expect(today).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(today).toHaveCSS('background-image', 'none');
  await expect(today.locator('.workbench-course-detail').first()).toHaveCSS('background-color', cardSurface);
  await expect(today.locator('.workbench-course-detail').first()).toHaveCSS('background-image', 'none');
  for (const task of await tasks.locator('.home-todos button').all()) {
    await expect(task).toHaveCSS('background-color', cardSurface);
  }
  // 操作按钮和上课点名保持一致：未上课是品牌实色「点名」，已上课（已点名）是中性描边「修改点名」（白底卡片色）。
  const todayRollCallButtons = today.getByRole('button', { name: '点名', exact: true });
  const todayEditButtons = today.getByRole('button', { name: '修改点名', exact: true });
  await expect(todayRollCallButtons).toHaveCount(2);
  await expect(todayEditButtons).toHaveCount(2);
  await expect(todayRollCallButtons.first()).toHaveCSS('background-color', 'rgb(117, 104, 255)');
  await expect(todayEditButtons.first()).toHaveCSS('background-color', cardSurface);
  await expect(frame.getByRole('tablist', { name: '我的待办' })).toHaveCount(0);
  await tasks.getByRole('button', { name: /待点名/ }).click();
  await expect(frame.getByRole('main', { name: '上课点名', exact: true })).toBeVisible();
  // 从首页「待点名」进入，直接落在上课点名的「未点名」页签。
  await expect(frame.getByRole('tab', { name: /^未点名 \d+$/ })).toHaveAttribute('aria-selected', 'true');
  await expect(frame.getByRole('tab', { name: /^全部 \d+$/ })).toHaveAttribute('aria-selected', 'false');
});

test('manual roll call allocation defaults on and switches to read-only order details', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: '账号登录', exact: true }).click();
  await frame.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await frame.getByLabel('密码', { exact: true }).fill('888888');
  await frame.getByRole('button', { name: '登录', exact: true }).click();
  await frame.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await frame.getByRole('button', { name: '切换课表范围：我的课表', exact: true }).click();
  await frame.getByRole('dialog', { name: '课表场景' }).getByRole('radio', { name: '上课点名', exact: true }).click();
  await frame.getByRole('list', { name: '上课点名课程列表' }).getByRole('listitem').filter({ hasText: '阅读写作' })
    .getByRole('button', { name: '点名', exact: true }).click();

  const toggle = page.getByRole('switch', { name: '手动分配课消订单', exact: true });
  await expect(toggle).toBeChecked();
  const editable = frame.getByRole('button', { name: '选择鲍可的课消课程', exact: true });
  await expect(editable).toHaveText('1 课程');
  // 手动分配课消：没有订单的试听学员行内显示「无课消收据」，不显示「跨」标签。
  await expect(frame.getByRole('button', { name: '选择卞嘉的课消课程', exact: true })).toHaveText('无课消收据');
  await expect(frame.locator('.rollcall-row .rollcall-cross-course-tag')).toHaveCount(0);
  // 手动分配只看「n 课程」，不显示非手动分配的冻结数量提示。
  await expect(frame.locator('.rollcall-frozen-hint')).toHaveCount(0);
  await frame.getByRole('checkbox', { name: '鲍可 出勤', exact: true }).check();
  await editable.click();
  const orderEditor = frame.getByRole('dialog', { name: '鲍可的课消', exact: true });
  await expect(orderEditor.getByRole('checkbox')).toHaveCount(2);
  // 手动分配弹层里的标题仍是「可课消课程」。
  await expect(orderEditor.locator('.rollcall-allocation-header')).toHaveText('可课消课程');
  // 每张收据的明细里显示「所属校区：」（跟在有效期至后面、不带图标），收据没单独标校区时回退本节课校区。
  await expect(orderEditor.locator('.rollcall-order-campus')).toHaveCount(0);
  await expect(orderEditor.locator('.rollcall-order-detail').filter({ hasText: '所属校区：' })).toHaveText(['所属校区：城东校区', '所属校区：城东校区']);
  await expect(orderEditor.locator('.rollcall-order-detail svg')).toHaveCount(0);

  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByRole('link', { name: '独立打开', exact: true })).toHaveAttribute('href', /manualAllocation=0/);
  await expect(orderEditor).toHaveCount(0);
  const orders = frame.getByRole('dialog', { name: '鲍可的剩余数量明细', exact: true });
  await expect(orders.locator('.rollcall-allocation-course')).toHaveCount(2);
  // 鲍可两单都是本节课的阅读写作，弹层里不带「跨」标签。
  await expect(orders.locator('.rollcall-cross-course-tag')).toHaveCount(0);
  // 自动分配的只读弹层里每张收据明细同样显示「所属校区：」，紧跟有效期至、不带图标。
  await expect(orders.locator('.rollcall-order-campus')).toHaveCount(0);
  await expect(orders.locator('.rollcall-order-detail').filter({ hasText: '所属校区：' })).toHaveCount(2);
  await expect(orders.locator('.rollcall-order-detail').filter({ hasText: '所属校区：' }).first()).toHaveText('所属校区：城东校区');
  await expect(orders.locator('.rollcall-order-detail svg')).toHaveCount(0);
  await expect(orders.getByText('收据编号：', { exact: true })).toHaveCount(2);
  await expect(orders.getByText('00009102', { exact: true })).toBeVisible();
  // 自动分配不显示「收费规格」；「有效期至」放在原来收费规格的位置（收据编号右边同一行）。
  await expect(orders.getByText('收费规格：', { exact: true })).toHaveCount(0);
  const firstCardDetails = orders.locator('.rollcall-allocation-course').first().locator('.rollcall-order-details');
  await expect(firstCardDetails.getByText('有效期至：', { exact: true })).toHaveCount(1);
  await expect(firstCardDetails.locator('.rollcall-order-detail')).toHaveText(['收据编号：00009054', '有效期至：2027-06-30', '所属校区：城东校区', '剩余数量：欠3.0课时', '过期数量：-']);
  await expect(orders.getByRole('checkbox')).toHaveCount(0);
  await expect(orders.getByRole('textbox')).toHaveCount(0);
  await expect(orders.getByRole('button')).toHaveCount(1);
  await orders.getByRole('button', { name: '关闭弹层' }).click();

  // 非手动分配课消：第一名学员安小宇的剩余数量已排除结转/退费/转费申请冻结数量。
  // 行内操作区窄不放气泡，只在剩余数量旁加警示图标；点击后弹出的明细顶部说明排除的冻结数量。
  const frozenSummary = frame.getByRole('button', { name: '查看安小宇的课消订单', exact: true });
  await expect(frozenSummary.locator('.rollcall-frozen-hint')).toHaveCount(1);
  await expect(frozenSummary.locator('.rollcall-frozen-hint')).toHaveCSS('color', 'rgb(255, 125, 0)');
  await expect(frozenSummary).toHaveAttribute('aria-description', '已排除结转/退费/转费申请冻结数量(1课时)');
  await expect(frozenSummary).toHaveText('剩1.0');
  await frozenSummary.click();
  const frozenOrders = frame.getByRole('dialog', { name: '安小宇的剩余数量明细', exact: true });
  const frozenNotice = frozenOrders.locator('.rollcall-allocation-frozen-notice');
  await expect(frozenNotice).toHaveText('已排除结转/退费/转费申请冻结数量(1课时)');
  await expect(frozenNotice).toHaveCSS('background-color', 'rgb(255, 247, 232)');
  await expect(frozenOrders.locator('.rollcall-allocation-course')).toHaveCount(1);
  await frozenOrders.getByRole('button', { name: '关闭弹层' }).click();

  const balances = frame.locator('.rollcall-billing-summary');
  await expect(balances).toHaveCount(40);
  expect((await balances.allTextContents()).every(text => /^[欠剩]\d+\.\d跨?$/.test(text))).toBe(true);
  // 自动分配课消：有「关联课程」订单的白子涵 / 宋雨才显示「跨」标签（跨就是关联课程）。
  for (const name of ['白子涵', '宋雨']) {
    const summary = frame.getByRole('button', { name: `查看${name}的课消订单`, exact: true });
    await expect(summary.locator('.rollcall-cross-course-tag')).toHaveText('跨');
    await expect(summary.locator('.rollcall-cross-course-tag')).toHaveAttribute('data-tone', 'warning');
  }
  await expect(frame.getByRole('button', { name: '查看鲍可的课消订单', exact: true })).toHaveText('欠5.5');
  // 欠课时数字用危险色，前面的「欠」字仍是次要文字色。
  const owedNumber = frame.locator('.rollcall-billing-summary .rollcall-balance [data-owed]').first();
  await expect(owedNumber).toHaveCSS('color', 'rgb(245, 63, 63)');
  await expect(owedNumber.locator('xpath=..')).toHaveCSS('color', 'rgb(134, 144, 156)');
  await expect(frame.getByRole('checkbox', { name: '全选课消', exact: true })).toBeVisible();
  const charge = frame.getByRole('checkbox', { name: '鲍可 课消', exact: true });
  await expect(charge).toBeChecked();
  await charge.uncheck();
  await expect(charge).not.toBeChecked();
  await charge.check();
  await expect(charge).toBeChecked();
  await expect(frame.getByRole('checkbox', { name: '鲍可 出勤', exact: true })).toBeChecked();

  const trialOrder = frame.getByRole('button', { name: '查看卞嘉的课消订单', exact: true });
  await expect(trialOrder).toHaveText('剩0.0');
  await trialOrder.click();
  const emptyOrders = frame.getByRole('dialog', { name: '卞嘉的剩余数量明细', exact: true });
  await expect(emptyOrders.getByText('无可课消收据')).toBeVisible();
  await emptyOrders.getByRole('button', { name: '关闭弹层' }).click();

  const dynamicCharge = page.getByRole('switch', { name: '动态课消', exact: true });
  await dynamicCharge.click();
  await expect(dynamicCharge).toBeChecked();
  await expect(toggle).not.toBeChecked();
  await expect(frame.getByRole('checkbox', { name: '鲍可 出勤', exact: true })).toBeChecked();
  // 自动分配 + 动态课消（点名默认 v2）：行内计费入口是带边框的编辑单元格，和摘要分开；
  // 摘要（「欠5.5」+ 箭头）在右侧计费列、编辑单元格下面；点单元格仍打开同一个计费弹层。
  const keRow = frame.locator('.rollcall-row[data-student-name="鲍可"]');
  const editCharge = frame.getByRole('button', { name: '编辑鲍可的课消', exact: true });
  await expect(editCharge).toHaveClass(/is-edit-cell/);
  await expect(keRow.locator('.rollcall-student-info .rollcall-billing-summary')).toHaveCount(0);
  await expect(keRow.locator('.rollcall-billing .rollcall-billing-summary')).toHaveText('欠5.5');
  await expect(keRow.locator('.rollcall-billing button')).toHaveCount(2);
  const editBox = (await editCharge.boundingBox())!;
  const keSummaryBox = (await keRow.locator('.rollcall-billing .rollcall-billing-summary').boundingBox())!;
  expect(keSummaryBox.y).toBeGreaterThanOrEqual(editBox.y + editBox.height);
  await editCharge.click();
  await expect(orderEditor.locator('.rollcall-allocation-course')).toHaveCount(2);
  await expect(orderEditor.getByRole('textbox', { name: '课消', exact: true })).toHaveValue('1');
  await expect(orderEditor.getByRole('checkbox')).toHaveCount(0);
  // 动态课消 + 关闭手动分配（自动分配）：订单区标题改为「学员剩余数量明细」。
  await expect(orderEditor.locator('.rollcall-allocation-header')).toHaveText('学员剩余数量明细');
  await orderEditor.getByRole('textbox', { name: '课消', exact: true }).fill('2');
  await orderEditor.getByRole('button', { name: '确定', exact: true }).click();
  await expect(editCharge).toContainText('2 课时');
  await expect(keRow.locator('.rollcall-billing .rollcall-billing-summary')).toHaveText('欠5.5');

  // 余额 19 的首个订单先扣完，剩余 1 课时自动分到第二个订单。
  await frame.getByRole('checkbox', { name: '全选', exact: true }).check();
  await frame.getByRole('button', { name: '编辑白子涵的课消', exact: true }).click();
  const amountEditor = frame.getByRole('dialog', { name: '白子涵的课消', exact: true });
  // 弹层里不再有「跨」标签：跨课程课消就是关联课程订单，由关系标签表达——关联课程用与「跨」一致的警示色，
  // 上课课程 / 其他课程不算跨课程。
  await expect(amountEditor.locator('.rollcall-cross-course-tag')).toHaveCount(0);
  const amountCards = amountEditor.locator('.rollcall-allocation-course');
  await expect(amountCards.nth(0).locator('.rollcall-order-relation-tag')).toHaveText('上课课程');
  await expect(amountCards.nth(0).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'brand');
  await expect(amountCards.nth(1).locator('.rollcall-order-relation-tag')).toHaveText('关联课程');
  await expect(amountCards.nth(1).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'warning');
  await expect(amountCards.nth(2).locator('.rollcall-order-relation-tag')).toHaveText('其他课程');
  await expect(amountCards.nth(2).locator('.rollcall-order-relation-tag')).toHaveAttribute('data-tone', 'info');
  // 关系标签在标题行右侧；课程名过长时单行省略。
  const longTitle = amountCards.nth(2).locator('.rollcall-allocation-course-title');
  expect(await longTitle.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const longName = longTitle.locator('.rollcall-order-course-name');
  const longNameBox = (await longName.boundingBox())!;
  const relationBox = (await longTitle.locator('.rollcall-order-relation-tag').boundingBox())!;
  expect(relationBox.x).toBeGreaterThanOrEqual(longNameBox.x + longNameBox.width - 1);
  const longNameMetrics = await longName.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth, overflow: getComputedStyle(el).textOverflow }));
  expect(longNameMetrics.scroll).toBeGreaterThan(longNameMetrics.client);
  expect(longNameMetrics.overflow).toBe('ellipsis');
  await amountEditor.getByRole('textbox', { name: '课消', exact: true }).fill('20');
  await amountEditor.getByRole('button', { name: '确定', exact: true }).click();
  await frame.getByRole('button', { name: '点名上课（40）', exact: true }).click();
  await frame.getByRole('dialog', { name: '确认提交点名', exact: true }).getByRole('button', { name: '确认点名', exact: true }).click();
  await frame.getByRole('list', { name: '上课点名课程列表' }).getByRole('listitem').filter({ hasText: '阅读写作' })
    .getByRole('button', { name: '修改点名', exact: true }).click();
  await expect(toggle).not.toBeChecked();
  await expect(frame.getByRole('button', { name: '编辑白子涵的课消', exact: true })).toContainText('20 课时');

  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(editable).toHaveText('1 课程');
  await expect(frame.locator('.rollcall-row .rollcall-cross-course-tag')).toHaveCount(0);
  await expect(frame.getByRole('checkbox', { name: '鲍可 出勤', exact: true })).toBeChecked();
  await frame.getByRole('button', { name: '选择白子涵的课消课程', exact: true }).click();
  await expect(amountEditor.getByRole('textbox', { name: '阅读写作扣减课时', exact: true })).toHaveValue('19');
  await expect(amountEditor.getByRole('textbox', { name: '素描基础扣减课时', exact: true })).toHaveValue('1');
});
