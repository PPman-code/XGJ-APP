import { expect, test } from '@playwright/test';

test('teacher App charge navigation returns through the charge hub to the workbench', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  const chargeEntry = page.getByRole('button', { name: '收费', exact: true });
  await chargeEntry.click();
  const chargeHub = page.getByRole('main', { name: '收费', exact: true });
  const enrollment = chargeHub.getByRole('region', { name: '主要收费方式' });
  const records = chargeHub.getByRole('region', { name: '收费记录', exact: true });
  await expect(enrollment.locator('.charge-hero-tile')).toHaveCount(2);
  await expect(enrollment.getByRole('button', { name: '报名收费', exact: true })).toBeVisible();
  await expect(enrollment.getByRole('button', { name: '扫码收费', exact: true })).toBeVisible();
  await expect(records.getByRole('button', { name: '订单管理', exact: true })).toHaveCSS('height', '56px');
  await expect(page.getByRole('button', { name: '更多', exact: true })).toHaveCount(0);

  await enrollment.getByRole('button', { name: '扫码收费', exact: true }).click();
  const quickCharge = page.getByRole('main', { name: '扫码收费', exact: true });
  await expect(quickCharge).toBeVisible();
  const homeIndicator = page.locator('.app-home-indicator').last();
  await expect(homeIndicator).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const panel = quickCharge.locator('.quick-charge-panel');
  await expect(panel).toHaveCSS('padding-bottom', '48px');
  const panelBounds = (await panel.boundingBox())!;
  const indicatorBounds = (await homeIndicator.boundingBox())!;
  expect(panelBounds.y + panelBounds.height).toBeCloseTo(indicatorBounds.y + indicatorBounds.height, 0);
  await expect(homeIndicator).toHaveCSS('height', '34px');
  await quickCharge.getByRole('button', { name: '设置金额', exact: true }).click();
  const amountEditor = page.getByRole('dialog', { name: '设置交费金额', exact: true });
  await expect(amountEditor.locator('.sheet-footer')).toHaveCSS('height', '90px');
  await amountEditor.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '返回收费', exact: true }).click();
  await expect(chargeHub).toBeVisible();
  await page.getByRole('button', { name: '返回工作台', exact: true }).click({ timeout: 3000 });
  await expect(chargeEntry).toBeVisible();
});

test('teacher App order management uses navigation controls and filters demo orders', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '订单', exact: true }).click();
  const orders = page.getByRole('main', { name: '订单管理', exact: true });
  const nav = page.getByRole('navigation', { name: 'App 顶部导航', exact: true });
  await expect(nav).toHaveCSS('height', '44px');
  await expect(orders.getByRole('tab', { name: '全部 (15)' })).toHaveAttribute('aria-selected', 'true');
  await expect(orders.getByRole('tab', { name: '已付款 (10)' })).toBeVisible();
  // 导航右侧「学员收费」接入现有的报名收费流程，返回时回到订单管理。
  await nav.getByRole('button', { name: '学员收费', exact: true }).click();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回', exact: true }).click();
  await expect(orders).toBeVisible();
  const searchRow = orders.getByRole('search', { name: '搜索学员订单区域' });
  const searchEntry = searchRow.getByRole('button', { name: '搜索学员订单', exact: true });
  const searchPage = page.getByRole('dialog', { name: '搜索学员订单', exact: true });
  const search = searchPage.getByRole('textbox', { name: '搜索学员订单' });
  await expect(searchRow).toHaveCSS('height', '56px');
  const filter = searchRow.locator('.search-actions').getByRole('button', { name: '筛选订单', exact: true });
  await expect(filter).toBeVisible();
  await expect(searchEntry).toBeVisible();
  await expect(search).toHaveCount(0);
  await searchEntry.click();
  await expect(search).toBeFocused();
  await search.fill('s6805');
  const partial = searchPage.getByRole('article', { name: '张子墨的订单' });
  await expect(searchPage.getByRole('article')).toHaveCount(1);
  await expect(partial.getByText('欠交', { exact: true })).toBeVisible();
  await partial.getByRole('button', { name: '去收款' }).click();
  const orderPayment = page.getByRole('dialog', { name: '订单收款' });
  await expect(orderPayment.locator('.sheet-footer')).toHaveCSS('height', '90px');
  await orderPayment.getByRole('button', { name: '确认模拟收款' }).click();
  await expect(partial.getByText('欠交', { exact: true })).toHaveCount(0);
  await searchPage.getByRole('button', { name: '清除搜索' }).click();
  await expect(search).toHaveValue('');
  await searchPage.getByRole('button', { name: '取消', exact: true }).click();
  await expect(searchEntry).toBeFocused();

  await nav.getByRole('button', { name: '切换校区：全部校区' }).click();
  await page.getByRole('dialog', { name: '选择校区' }).getByRole('radio', { name: '城西校区' }).click();
  await expect(orders.getByRole('tab', { name: '全部 (4)' })).toBeVisible();
  await filter.click();
  const filters = page.getByRole('dialog', { name: '筛选订单' });
  await filters.getByRole('radio', { name: '待收款' }).click();
  await filters.getByRole('button', { name: '确定', exact: true }).click();
  await expect(orders.getByText('暂无符合条件的订单')).toBeVisible();
  await nav.getByRole('button', { name: '返回工作台', exact: true }).click();

  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: /^订单管理/ }).click();
  await expect(orders.getByRole('tab', { name: '已关闭 (2)' })).toBeVisible();
  await nav.getByRole('button', { name: '返回收费', exact: true }).click();
  await expect(page.getByRole('main', { name: '收费', exact: true })).toBeVisible();
});

test('teacher App student enrollment charge flow completes from student selection to receipt and contract', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();

  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  const footer = page.locator('.ce-footer');
  await expect(footer).toHaveCSS('height', '90px');
  await expect(page.locator('.ce-flow-page')).toHaveCSS('padding-bottom', '0px');

  // 收费学员 / 收费项目整行单元格可点（外层是整行按钮），加号只是 32×32 的视觉方块，
  // 距单元格上 / 下 / 右 都是 12px；加号图标本身 14px 且用最浅一级图标色（#86909C）。
  const editMain = page.getByRole('main', { name: '报名收费', exact: true });
  await editMain.evaluate(async (el) => {
    const appPage = el.closest('.app-page');
    if (appPage) await Promise.all(appPage.getAnimations().map((animation) => animation.finished));
  });
  const studentRow = editMain.getByRole('button', { name: '收费学员', exact: true });
  const studentCell = editMain.locator('.base-cell').first();
  const studentAddSquare = studentRow.locator('.ce-student-add-square');
  const studentCellBox = (await studentCell.boundingBox())!;
  const studentSquareBox = (await studentAddSquare.boundingBox())!;
  expect(await studentRow.evaluate((el) => el.tagName)).toBe('BUTTON');
  expect(await studentRow.evaluate((el) => el === el.closest('main')?.querySelector('.base-cell'))).toBe(true);
  expect(studentCellBox.width).toBeGreaterThan(300);
  expect(studentSquareBox.width).toBe(32);
  expect(studentSquareBox.height).toBe(32);
  await expect(studentAddSquare.locator('svg')).toHaveCount(1);
  await expect(studentAddSquare.locator('svg')).toHaveCSS('font-size', '14px');
  await expect(studentAddSquare.locator('svg')).toHaveCSS('color', 'rgb(134, 144, 156)');
  expect(studentSquareBox.y - studentCellBox.y).toBeCloseTo(12, 0);
  expect(studentCellBox.y + studentCellBox.height - (studentSquareBox.y + studentSquareBox.height)).toBeCloseTo(12, 0);
  expect(studentCellBox.x + studentCellBox.width - (studentSquareBox.x + studentSquareBox.width)).toBeCloseTo(12, 0);

  // 未选学员时点收费项目整行不跳转，只提示先选学员。
  await page.getByRole('button', { name: '收费项目', exact: true }).click({ position: { x: 56, y: 28 } });
  await expect(page.getByText('请先选择收费学员。', { exact: true })).toBeVisible();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();

  // 点左侧文字区域（不是加号）也能进入选择学员页。
  await studentRow.click({ position: { x: 56, y: 28 } });
  await expect(page.getByRole('button', { name: '全部校区' })).toBeVisible();
  await expect(page.getByRole('button', { name: '全部状态' })).toBeVisible();
  await expect(page.getByText('共 20 位')).toBeVisible();

  await page.getByRole('button', { name: '搜索学员' }).click();
  const studentSearchDialog = page.getByRole('dialog', { name: '搜索学员' });
  await expect(studentSearchDialog.getByRole('button', { name: /陈小宇.*13800002051/ })).toHaveCount(0);
  await studentSearchDialog.getByRole('textbox', { name: '搜索学员' }).fill('13800002051');
  await expect(studentSearchDialog.getByRole('button', { name: /陈小宇.*13800002051/ })).toHaveCount(1);
  await studentSearchDialog.getByRole('button', { name: '取消', exact: true }).click();

  await page.getByRole('button', { name: '全部校区' }).click();
  await page.getByRole('dialog', { name: '选择校区' }).getByRole('radio', { name: '城东校区' }).click();
  await expect(page.getByRole('button', { name: '城东校区', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /陈小宇.*13800002051/ }).click();
  const studentCard = page.locator('.ce-student-card');
  await expect(studentCard).toHaveCSS('padding', '12px 16px');
  await expect(studentCard.locator('.ce-balances')).toHaveCSS('padding-top', '12px');

  const itemRow = editMain.getByRole('button', { name: '收费项目', exact: true });
  const itemCell = editMain.locator('.base-cell').first();
  const itemAddSquare = itemRow.locator('.ce-student-add-square');
  const itemCellBox = (await itemCell.boundingBox())!;
  const itemSquareBox = (await itemAddSquare.boundingBox())!;
  expect(await itemRow.evaluate((el) => el.tagName)).toBe('BUTTON');
  expect(itemSquareBox.width).toBe(32);
  expect(itemSquareBox.height).toBe(32);
  await expect(itemAddSquare.locator('svg')).toHaveCount(1);
  await expect(itemAddSquare.locator('svg')).toHaveCSS('font-size', '14px');
  await expect(itemAddSquare.locator('svg')).toHaveCSS('color', 'rgb(134, 144, 156)');
  expect(itemSquareBox.y - itemCellBox.y).toBeCloseTo(12, 0);
  expect(itemCellBox.y + itemCellBox.height - (itemSquareBox.y + itemSquareBox.height)).toBeCloseTo(12, 0);
  expect(itemCellBox.x + itemCellBox.width - (itemSquareBox.x + itemSquareBox.width)).toBeCloseTo(12, 0);

  // 同样点左侧文字区域进入项目类型弹窗，选好类型后进入选择项目页（未选学员时点这里会提示先选学员）。
  await itemRow.click({ position: { x: 56, y: 28 } });
  const entryKindDialog = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(entryKindDialog).toBeVisible();
  await expect(entryKindDialog.locator('.ce-kind-tile')).toHaveCount(6);
  await entryKindDialog.getByRole('button', { name: '课程', exact: true }).click();
  await expect(entryKindDialog).toHaveCount(0);
  await expect(page.getByRole('main', { name: '选择项目', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /阅读写作/ }).first().click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await page.getByRole('button', { name: '确认修改', exact: true }).click();

  // 编辑收费项目弹层的底栏去掉「取消」，只留确认按钮（关闭走右上角 ×）。
  await page.locator('.ce-item-title-btn').first().click();
  const editorSheet = page.getByRole('dialog', { name: /编辑收费项目/ });
  await expect(editorSheet).toBeVisible();
  const editorFooter = editorSheet.locator('.sheet-footer');
  await expect(editorFooter.getByRole('button', { name: '取消', exact: true })).toHaveCount(0);
  await expect(editorFooter.getByRole('button')).toHaveCount(1);
  await expect(editorFooter.getByRole('button', { name: '确认修改', exact: true })).toBeVisible();
  await editorSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(editorSheet).toHaveCount(0);

  // 已选项目收在同一张卡片里：卡片头 56px 放「收费项目 · N」和 32×32 加号（上下右各 12，和收费项目单元格一致），
  // 项目在卡片里用分割线隔开。
  const itemsCard = page.locator('.ce-items-card');
  await expect(itemsCard).toHaveCount(1);
  await expect(itemsCard.locator('.ce-item-card')).toHaveCount(1);
  // 项目标题前用类型图标（iconfont 选课），混着加不同类型项目时靠它区分；不再用文字标签。
  const itemHead = itemsCard.locator('.ce-item-head');
  await expect(itemHead.locator('.ce-item-kind-icon use')).toHaveAttribute('href', /#SSX-xuanke1$/);
  await expect(itemHead.locator('.ssx-tag')).toHaveCount(0);
  // 卡片头整条是按钮（点击整条都触发添加项目），并吸顶；加号只是 32×32 的视觉方块（上下右各 12）。
  const itemsHead = itemsCard.locator('.ce-items-head');
  const itemsCardBox = (await itemsCard.boundingBox())!;
  const itemsHeadBox = (await itemsHead.boundingBox())!;
  expect(itemsHeadBox.height).toBe(56);
  await expect(itemsHead).toContainText('收费项目 · 1');
  expect(await itemsHead.evaluate((el) => el.tagName)).toBe('BUTTON');
  expect(await itemsHead.evaluate((el) => el.getAttribute('aria-label'))).toBe('添加收费项目');
  expect(itemsHeadBox.width).toBeCloseTo(itemsCardBox.width, 0);
  await expect(itemsHead).toHaveCSS('position', 'sticky');
  await expect(itemsHead).toHaveCSS('top', '0px');
  const headingAddSquare = itemsHead.locator('.ce-student-add-square');
  await expect(headingAddSquare.locator('svg')).toHaveCSS('font-size', '14px');
  await expect(headingAddSquare.locator('svg')).toHaveCSS('color', 'rgb(134, 144, 156)');
  const headingAddBox = (await headingAddSquare.boundingBox())!;
  expect(headingAddBox.width).toBe(32);
  expect(headingAddBox.height).toBe(32);
  expect(headingAddBox.y - itemsHeadBox.y).toBeCloseTo(12, 0);
  expect(itemsHeadBox.y + itemsHeadBox.height - (headingAddBox.y + headingAddBox.height)).toBeCloseTo(12, 0);
  expect(itemsCardBox.x + itemsCardBox.width - (headingAddBox.x + headingAddBox.width)).toBeCloseTo(12, 0);
  // 卡片头下面有一条分割线，把标题和项目分开。
  const itemsHeadDivider = await itemsHead.evaluate((el) => getComputedStyle(el, '::after').content);
  expect(itemsHeadDivider).not.toBe('none');

  await page.getByRole('button', { name: '去结算', exact: true }).click();
  await expect(page.getByRole('main', { name: '核对订单', exact: true })).toBeVisible();
  await expect(footer).toHaveCSS('height', '90px');
  await page.getByRole('button', { name: '保存订单并收费', exact: true }).click();

  await expect(page.getByRole('main', { name: '收款', exact: true })).toBeVisible();
  await expect(footer).toHaveCSS('height', '90px');
  await page.getByText('二维码收款').click();
  await page.getByRole('button', { name: '生成收款二维码', exact: true }).click();
  await expect(page.getByRole('main', { name: '二维码收款', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '模拟付款成功', exact: true }).click();

  await expect(page.getByRole('main', { name: '收款成功', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '查看收据', exact: true }).click();
  await expect(page.getByRole('main', { name: '查看收据', exact: true })).toBeVisible();
  await expect(page.getByAltText('A4收费收据预览')).toBeVisible();
});

test('course picker lists course info and expands picked items for removal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('ssx-teacher-app-demo-login-v1', JSON.stringify({ schoolId: 'xinghe', bindings: [] }));
  });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();
  await page.getByRole('button', { name: '收费学员', exact: true }).click();
  await page.getByRole('button', { name: /陈小宇.*13800002051/ }).click();

  // 点击收费项目先弹出项目类型弹窗，选类型后进入选择项目页；页内收费类型收在顶部导航标题下拉里（不再有页签）。
  await page.getByRole('button', { name: '收费项目', exact: true }).click();
  const entryKindDialog = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(entryKindDialog).toBeVisible();
  await expect(entryKindDialog.locator('.ce-kind-tile')).toHaveCount(6);
  await entryKindDialog.getByRole('button', { name: '课程', exact: true }).click();
  await expect(entryKindDialog).toHaveCount(0);
  await expect(page.getByRole('main', { name: '选择项目', exact: true })).toBeVisible();
  await expect(page.getByRole('tablist')).toHaveCount(0);

  // 搜索在右上角导航区。
  const topLayer = page.locator('.slide-page-stack-layer').last();
  await topLayer.locator('.app-page').evaluate(async (appPage) => {
    await Promise.all(appPage.getAnimations().map((animation) => animation.finished));
  });
  const searchEntry = topLayer.locator('.app-page-nav-actions').getByRole('button', { name: '搜索', exact: true });
  await expect(searchEntry).toBeVisible();
  const navBox = (await topLayer.locator('.app-page-nav').boundingBox())!;
  const searchBox = (await searchEntry.boundingBox())!;
  expect(searchBox.x).toBeGreaterThan(300);
  expect(searchBox.y).toBeLessThan(navBox.y + navBox.height);

  // 筛选放导航右边：在搜索右边并贴右上角，图标按钮 40×40，点了打开「筛选」弹层。
  const filterEntry = topLayer.locator('.app-page-nav-actions').getByRole('button', { name: '筛选', exact: true });
  await expect(filterEntry).toBeVisible();
  const filterBox = (await filterEntry.boundingBox())!;
  expect(filterBox.width).toBeCloseTo(40, 0);
  expect(filterBox.height).toBeCloseTo(40, 0);
  expect(filterBox.y).toBeGreaterThanOrEqual(navBox.y);
  expect(filterBox.y + filterBox.height).toBeLessThanOrEqual(navBox.y + navBox.height);
  expect(searchBox.x + searchBox.width).toBeLessThanOrEqual(filterBox.x + 1);
  expect(filterBox.x + filterBox.width).toBeGreaterThan(navBox.x + navBox.width - 16);
  await expect(filterEntry.locator('svg')).toHaveCount(1);
  await expect(filterEntry).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(filterEntry).toHaveAttribute('aria-expanded', 'false');
  // 列表上方的计数条只剩「共 N 项」，不再有筛选按钮。
  await expect(page.locator('.ce-picker-subbar')).toHaveText('共 7 项');
  await expect(page.locator('.ce-picker-subbar').getByRole('button')).toHaveCount(0);
  // 点导航右边的筛选图标打开「筛选课程」弹层，关闭后回到列表。
  await filterEntry.click();
  const filterDialog = page.getByRole('dialog', { name: '筛选课程', exact: true });
  await expect(filterDialog).toBeVisible();
  await expect(page.locator('.ce-picker-filter-button')).toHaveAttribute('aria-expanded', 'true');
  await filterDialog.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(filterDialog).toHaveCount(0);
  await expect(filterEntry).toHaveAttribute('aria-expanded', 'false');

  // 导航标题是收费类型下拉：显示当前类型「课程」+ 下拉箭头，点开是项目类型弹窗。
  const kindButton = page.locator('.app-page-nav').getByRole('button', { name: '切换收费项目类型：课程', exact: true });
  await expect(kindButton).toBeVisible();
  await expect(kindButton).toHaveText('课程');
  await expect(kindButton.locator('svg use')).toHaveAttribute('href', /#SSX-down$/);
  await expect(kindButton).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(kindButton).toHaveAttribute('aria-expanded', 'false');
  const kindBox = (await kindButton.boundingBox())!;
  expect(kindBox.x).toBeGreaterThan(navBox.x + navBox.width / 4);
  expect(kindBox.x + kindBox.width).toBeLessThan(navBox.x + (navBox.width * 3) / 4 + 20);

  // 课程多选列表：课程名称 / 类型 · 所属校区 / 价格。
  const rows = page.locator('.ce-picker-list .ce-picker-row');
  await expect(rows).toHaveCount(7);
  const rowsBox = (await rows.first().boundingBox())!;
  expect(rowsBox.y).toBeGreaterThan(navBox.y + navBox.height);
  const first = rows.first();
  await expect(first.locator('strong')).toHaveText('小学语文阅读写作精讲');
  await expect(first.locator('.ce-picker-row-meta')).toHaveText('常规课 · 城东校区');
  await expect(first.locator('.ce-picker-row-price')).toHaveText('¥120.00/课时');
  await expect(rows.filter({ hasText: '少儿声乐考级基础课程' }).locator('.ce-picker-row-price')).toHaveText('¥6,000.00/期');
  await expect(rows.filter({ hasText: '硬笔书法规范书写训练' }).locator('.ce-picker-row-price')).toHaveText('¥980.00/月');

  const rowLayout = await first.evaluate((row) => {
    const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    const title = box('strong');
    const meta = box('.ce-picker-row-meta');
    const price = box('.ce-picker-row-price');
    const check = box('.ce-picker-row-check');
    const checkMark = box('.ce-picker-row-check .ssx-checkbox-mark');
    const style = (selector: string) => getComputedStyle(row.querySelector(selector)!);
    return {
      titleFontSize: style('strong').fontSize,
      titleFontWeight: style('strong').fontWeight,
      metaFontSize: style('.ce-picker-row-meta').fontSize,
      metaColor: style('.ce-picker-row-meta').color,
      priceFontSize: style('.ce-picker-row-price').fontSize,
      priceFontWeight: style('.ce-picker-row-price').fontWeight,
      priceColor: style('.ce-picker-row-price').color,
      titleAboveMeta: title.bottom - 1 <= meta.top && title.top < meta.top,
      checkLeft: check.left,
      checkCenter: checkMark.top + checkMark.height / 2,
      titleLeft: title.left,
      priceRightGap: rowBox.right - price.right,
      priceLineHeight: style('.ce-picker-row-price').lineHeight,
      priceTop: price.top,
      priceBottom: price.bottom,
      priceCenter: price.top + price.height / 2,
      metaTop: meta.top,
      metaBottom: meta.bottom,
      metaCenter: meta.top + meta.height / 2,
      titleCenter: title.top + title.height / 2,
    };
  });
  expect(rowLayout.titleFontSize).toBe('16px');
  expect(rowLayout.titleFontWeight).toBe('500');
  // 简介与「选择班级」列表的明细行对齐（14px / 20px / placeholder 灰）；
  // 右侧价格与班级行右边的人数同大小同颜色（14px / 400 / placeholder 灰）。
  expect(rowLayout.metaFontSize).toBe('14px');
  expect(rowLayout.metaColor).toBe('rgb(169, 174, 184)');
  expect(rowLayout.priceFontSize).toBe('14px');
  expect(rowLayout.priceFontWeight).toBe('400');
  expect(rowLayout.priceColor).toBe('rgb(169, 174, 184)');
  expect(rowLayout.titleAboveMeta).toBe(true);
  expect(rowLayout.checkLeft).toBeCloseTo(16, 0);
  expect(rowLayout.titleLeft).toBeCloseTo(48, 0);
  // 勾选框与标题垂直居中（勾选中心对齐标题文字中心）。
  expect(rowLayout.checkCenter).toBeCloseTo(rowLayout.titleCenter, 1);
  expect(rowLayout.priceRightGap).toBeCloseTo(16, 0);
  // 价格与标题下面的「类型 · 所属校区」那一行对齐，不是标题行。
  expect(rowLayout.priceLineHeight).toBe('20px');
  expect(rowLayout.priceTop).toBeCloseTo(rowLayout.metaTop, 1);
  expect(rowLayout.priceBottom).toBeCloseTo(rowLayout.metaBottom, 1);
  expect(rowLayout.priceCenter).toBeCloseTo(rowLayout.metaCenter, 1);
  expect(Math.abs(rowLayout.priceCenter - rowLayout.titleCenter)).toBeGreaterThan(8);

  // 右上角搜索只查当前收费类型，结果沿用课程行。
  await searchEntry.click();
  const searchDialog = page.locator('[role="dialog"]').first();
  const searchInput = searchDialog.getByRole('textbox');
  await expect(searchInput).toBeVisible();
  await searchInput.fill('声乐');
  const searchResult = searchDialog.locator('.ce-picker-row');
  await expect(searchResult).toHaveCount(1);
  await expect(searchResult.locator('strong')).toHaveText('少儿声乐考级基础课程');
  await expect(searchResult.locator('.ce-picker-row-meta')).toHaveText('考级课 · 城东校区');
  await expect(searchResult.locator('.ce-picker-row-price')).toHaveText('¥6,000.00/期');
  await searchDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);

  // 点导航标题下拉，复用项目类型弹窗选类型：6 个类型格子，当前课程高亮，选中班级后弹窗关闭、标题变班级。
  await kindButton.click();
  const kindDialog = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(kindDialog).toBeVisible();
  // 弹层打开时导航被遮罩压住（对辅助技术隐藏），直接用类名读展开状态。
  await expect(page.locator('.ce-picker-kind-button')).toHaveAttribute('aria-expanded', 'true');
  const kindTiles = kindDialog.locator('.ce-kind-grid .ce-kind-tile');
  await expect(kindTiles).toHaveText(['课程', '班级', '套餐', '物品', '储值卡', '收费模板']);
  // 图标后续提供：先用固定配色色块占位（48px 圆角方块，不随主题变化），上面色块、下面文字。
  const swatches = kindTiles.locator('.ce-kind-swatch');
  await expect(swatches).toHaveCount(6);
  await expect(kindTiles.locator('svg')).toHaveCount(0);
  expect(await swatches.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))).toEqual([
    'rgb(24, 144, 255)',
    'rgb(255, 143, 31)',
    'rgb(36, 189, 221)',
    'rgb(114, 216, 100)',
    'rgb(158, 120, 255)',
    'rgb(142, 150, 166)',
  ]);
  await expect(swatches.first()).toHaveCSS('width', '48px');
  await expect(swatches.first()).toHaveCSS('height', '48px');
  await expect(swatches.first()).toHaveCSS('border-top-left-radius', '14px');
  await expect(kindDialog.getByRole('button', { name: '课程', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(kindDialog.getByRole('button', { name: '班级', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await kindDialog.getByRole('button', { name: '班级', exact: true }).click();
  await expect(kindDialog).toHaveCount(0);
  const classKindButton = page.locator('.app-page-nav').getByRole('button', { name: '切换收费项目类型：班级', exact: true });
  await expect(classKindButton).toHaveText('班级');
  await expect(classKindButton).toHaveAttribute('aria-expanded', 'false');

  // 班级行与课程行同一套行框架（勾选对齐标题、名称 16/24/500），
  // 标题下沿用业务组件「选择班级」的两行明细：课程 + 人数（右对齐）/ 任课老师 + 校区。
  const classRows = page.locator('.ce-picker-list .ce-picker-row');
  await expect(classRows).toHaveCount(5);
  const firstClass = classRows.first();
  await expect(firstClass.locator('strong')).toHaveText('四年级语文阅读写作·秋A班');
  const classFoot = firstClass.locator('.class-detail-foot');
  await expect(classFoot.locator('.class-detail-course')).toHaveText('小学语文阅读写作精讲');
  await expect(classFoot.locator('.class-detail-course svg')).toHaveCount(1);
  await expect(classFoot.locator('.class-detail-count')).toHaveText('8/10');
  const classMeta = firstClass.locator('.class-detail-meta');
  await expect(classMeta.locator('.class-detail-item')).toHaveText(['李明远', '城东校区']);
  await expect(classMeta.locator('.class-detail-item svg use')).toHaveCount(2);
  await expect(firstClass.locator('.ce-picker-row-meta')).toHaveCount(0);
  await expect(firstClass.locator('.ce-picker-row-price')).toHaveCount(0);
  const classLayout = await firstClass.evaluate((row) => {
    const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    const title = box('strong');
    const foot = box('.class-detail-foot');
    const meta = box('.class-detail-meta');
    const count = box('.class-detail-count');
    const check = box('.ce-picker-row-check');
    const checkMark = box('.ce-picker-row-check .ssx-checkbox-mark');
    return {
      rowHeight: rowBox.height,
      checkLeft: check.left,
      checkCenter: checkMark.top + checkMark.height / 2,
      titleLeft: title.left,
      titleCenter: title.top + title.height / 2,
      titleFontSize: getComputedStyle(row.querySelector('strong')!).fontSize,
      titleFontWeight: getComputedStyle(row.querySelector('strong')!).fontWeight,
      courseFontSize: getComputedStyle(row.querySelector('.class-detail-course')!).fontSize,
      courseColor: getComputedStyle(row.querySelector('.class-detail-course')!).color,
      metaFontSize: getComputedStyle(row.querySelector('.class-detail-meta')!).fontSize,
      metaColor: getComputedStyle(row.querySelector('.class-detail-meta')!).color,
      titleAboveFoot: title.bottom - 1 <= foot.top && title.top < foot.top,
      footAboveMeta: foot.bottom - 1 <= meta.top && foot.top < meta.top,
      countRightGap: rowBox.right - count.right,
      countRightAligned: count.left > foot.left + 100,
      countFontSize: getComputedStyle(row.querySelector('.class-detail-count')!).fontSize,
      countFontWeight: getComputedStyle(row.querySelector('.class-detail-count')!).fontWeight,
      countColor: getComputedStyle(row.querySelector('.class-detail-count')!).color,
    };
  });
  expect(classLayout.rowHeight).toBeCloseTo(96, 0);
  expect(classLayout.checkLeft).toBeCloseTo(16, 0);
  expect(classLayout.titleLeft).toBeCloseTo(48, 0);
  expect(classLayout.checkCenter).toBeCloseTo(classLayout.titleCenter, 1);
  expect(classLayout.titleFontSize).toBe('16px');
  expect(classLayout.titleFontWeight).toBe('500');
  expect(classLayout.titleAboveFoot).toBe(true);
  expect(classLayout.footAboveMeta).toBe(true);
  expect(classLayout.courseFontSize).toBe('14px');
  expect(classLayout.courseColor).toBe('rgb(169, 174, 184)');
  expect(classLayout.metaFontSize).toBe('14px');
  expect(classLayout.metaColor).toBe('rgb(169, 174, 184)');
  expect(classLayout.countRightGap).toBeCloseTo(16, 0);
  expect(classLayout.countRightAligned).toBe(true);
  // 班级右边的人数与课程行右侧价格同大小同颜色（14px / 400 / placeholder 灰）。
  expect(classLayout.countFontSize).toBe('14px');
  expect(classLayout.countFontWeight).toBe('400');
  expect(classLayout.countColor).toBe('rgb(169, 174, 184)');

  // 再点开类型弹窗切回课程：当前班级高亮，选中课程后弹窗关闭、列表回到 7 门课。
  await classKindButton.click();
  const kindDialogAgain = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(kindDialogAgain).toBeVisible();
  await expect(kindDialogAgain.getByRole('button', { name: '班级', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(kindDialogAgain.getByRole('button', { name: '课程', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await kindDialogAgain.getByRole('button', { name: '课程', exact: true }).click();
  await expect(kindDialogAgain).toHaveCount(0);
  await expect(kindButton).toHaveText('课程');
  await expect(rows).toHaveCount(7);

  // 参考业务组件「选择学员（多选）」：搜索里点未选中的结果直接选上并收起搜索页。
  await searchEntry.click();
  await page.locator('[role="dialog"]').first().getByRole('textbox').fill('声乐');
  await searchResult.click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  const rowReading = rows.filter({ hasText: '小学语文阅读写作精讲' });
  const rowVocal = rows.filter({ hasText: '少儿声乐考级基础课程' });
  await expect(rowVocal.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');

  // 已选的那门再搜出来点一下只是取消（留在搜索页里继续调整），不会把搜索关掉。
  await searchEntry.click();
  const searchDialogAgain = page.locator('[role="dialog"]').first();
  await searchDialogAgain.getByRole('textbox').fill('声乐');
  const searchResultAgain = searchDialogAgain.locator('.ce-picker-row');
  await expect(searchResultAgain.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  await searchResultAgain.click();
  await expect(searchDialogAgain).toBeVisible();
  await expect(searchResultAgain.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
  await searchResultAgain.click();
  await expect(searchDialogAgain).toHaveCount(0);
  await expect(rowVocal.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');

  // 课程多选：再勾上阅读写作，底栏左边「已选 N 项」在确定旁边。
  await rowReading.click();
  await expect(rowReading.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  await expect(rowVocal.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  const pickedToggle = page.locator('.ce-picked-toggle');
  await expect(pickedToggle).toHaveText('已选 2 项');
  await expect(pickedToggle).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(pickedToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(pickedToggle.locator('svg use')).toHaveAttribute('href', /#SSX-up$/);
  await expect(pickedToggle).not.toBeDisabled();
  await expect(pickedToggle).toHaveCSS('font-size', '14px');
  await expect(pickedToggle).toHaveCSS('line-height', '20px');
  await expect(pickedToggle).toHaveCSS('color', 'rgb(29, 33, 41)');
  const footerBox = (await page.locator('.ce-footer').boundingBox())!;
  const confirmButton = page.getByRole('button', { name: '确定', exact: true });
  const confirmBox = (await confirmButton.boundingBox())!;
  const toggleBox = (await pickedToggle.boundingBox())!;
  expect(toggleBox.y).toBeGreaterThanOrEqual(footerBox.y);
  expect(toggleBox.x + toggleBox.width).toBeLessThan(confirmBox.x);

  // 点「已选」打开已选项目弹层：行结构与选择列表完全一致（勾选 + 课程名 + 副标题 + 价格），
  // 删除图标紧跟在课程名后面（用户：「选择列表和已选列表保持结构一致 删除图标在标题后面」）。
  await pickedToggle.click();
  const pickedDialog = page.getByRole('dialog', { name: /^已选项目（\d+ 项）$/ });
  await expect(pickedDialog).toBeVisible();
  await expect(page.getByRole('dialog', { name: '已选项目（2 项）' })).toBeVisible();
  await expect(pickedToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(pickedToggle.locator('svg use')).toHaveAttribute('href', /#SSX-down$/);
  const pickedRows = pickedDialog.locator('.ce-picker-list .ce-picker-row');
  await expect(pickedRows).toHaveCount(2);
  await expect(pickedRows.locator('strong')).toHaveText(['小学语文阅读写作精讲', '少儿声乐考级基础课程']);
  await expect(pickedRows.locator('.ce-picker-row-meta')).toHaveText(['常规课 · 城东校区', '考级课 · 城东校区']);
  await expect(pickedRows.locator('.ce-picker-row-price')).toHaveText(['¥120.00/课时', '¥6,000.00/期']);
  await expect(pickedRows.locator('.ce-picker-row-check')).toHaveCount(2);
  await expect(pickedRows.first().getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  const pickedRow = pickedRows.first();
  const removeBtn = pickedRow.locator('.ce-picked-remove-btn');
  await expect(removeBtn).toHaveAttribute('aria-label', '移除小学语文阅读写作精讲');
  await expect(removeBtn.locator('svg use')).toHaveAttribute('href', /#SSX-close-circle-fill$/);
  await expect(removeBtn).toHaveCSS('color', 'rgb(134, 144, 156)');
  const pickedLayout = await pickedRow.evaluate((row) => {
    const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    const title = box('strong');
    const meta = box('.ce-picker-row-meta');
    const price = box('.ce-picker-row-price');
    const check = box('.ce-picker-row-check');
    const remove = box('.ce-picked-remove-btn');
    return {
      checkLeft: check.left,
      nameLeft: title.left,
      nameFontSize: getComputedStyle(row.querySelector('strong')!).fontSize,
      nameFontWeight: getComputedStyle(row.querySelector('strong')!).fontWeight,
      metaFontSize: getComputedStyle(row.querySelector('.ce-picker-row-meta')!).fontSize,
      metaColor: getComputedStyle(row.querySelector('.ce-picker-row-meta')!).color,
      priceFontSize: getComputedStyle(row.querySelector('.ce-picker-row-price')!).fontSize,
      priceRightGap: rowBox.right - price.right,
      priceTop: price.top,
      priceBottom: price.bottom,
      metaTop: meta.top,
      metaBottom: meta.bottom,
      titleAboveMeta: title.bottom - 1 <= meta.top,
      // 删除图标紧跟在课程名后面、和课程名同一行并垂直居中。
      removeGap: remove.left - title.right,
      removeCenter: remove.top + remove.height / 2,
      titleCenter: title.top + title.height / 2,
    };
  });
  expect(pickedLayout.checkLeft).toBeCloseTo(16, 0);
  expect(pickedLayout.nameLeft).toBeCloseTo(48, 0);
  expect(pickedLayout.nameFontSize).toBe('16px');
  expect(pickedLayout.nameFontWeight).toBe('500');
  expect(pickedLayout.metaFontSize).toBe('14px');
  expect(pickedLayout.metaColor).toBe('rgb(169, 174, 184)');
  expect(pickedLayout.priceFontSize).toBe('14px');
  expect(pickedLayout.priceRightGap).toBeCloseTo(16, 0);
  expect(pickedLayout.priceTop).toBeCloseTo(pickedLayout.metaTop, 1);
  expect(pickedLayout.priceBottom).toBeCloseTo(pickedLayout.metaBottom, 1);
  expect(pickedLayout.titleAboveMeta).toBe(true);
  expect(pickedLayout.removeGap).toBeCloseTo(4, 0);
  expect(pickedLayout.removeCenter).toBeCloseTo(pickedLayout.titleCenter, 0);

  // 移除一项：列表里的勾选同步取消，底栏计数跟着变，弹层保留。
  await pickedDialog.getByRole('button', { name: '移除少儿声乐考级基础课程', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '已选项目（1 项）' })).toBeVisible();
  await expect(pickedDialog.locator('.ce-picker-list .ce-picker-row strong')).toHaveText(['小学语文阅读写作精讲']);
  await expect(pickedDialog.locator('.ce-picker-list .ce-picker-row .ce-picker-row-price')).toHaveText(['¥120.00/课时']);
  await expect(pickedToggle).toHaveText('已选 1 项');

  // 移除最后一项后自动收起清单，底栏禁用「已选 0 项」。
  await pickedDialog.getByRole('button', { name: '移除小学语文阅读写作精讲', exact: true }).click();
  await expect(pickedDialog).toBeHidden();
  await expect(pickedToggle).toHaveText('已选 0 项');
  await expect(pickedToggle).toBeDisabled();
  await expect(pickedToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(rowReading.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
  await expect(rowVocal.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
});

test('picker combines course, class, item and package while stored card and template prompt to clear previous picks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();
  await page.getByRole('button', { name: '收费学员', exact: true }).click();
  await page.getByRole('button', { name: /陈小宇.*13800002051/ }).click();

  // 每次点收费项目先弹出项目类型弹窗，选类型后进入项目选择页，可以混选多个不同类型项目。
  await page.getByRole('button', { name: '收费项目', exact: true }).click();
  const entryKindDialog = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(entryKindDialog).toBeVisible();
  await expect(entryKindDialog.locator('.ce-kind-tile')).toHaveCount(6);
  await entryKindDialog.getByRole('button', { name: '课程', exact: true }).click();
  await expect(entryKindDialog).toHaveCount(0);
  const picker = page.getByRole('main', { name: '选择项目', exact: true });
  await expect(picker).toBeVisible();
  const kindButton = page.locator('.ce-picker-kind-button');
  const pickedToggle = page.locator('.ce-picked-toggle');
  const clearDialog = page.getByRole('dialog', { name: '清空已选项目', exact: true });
  const switchKind = async (kind: string) => {
    await kindButton.click();
    const dialog = page.getByRole('dialog', { name: '收费项目类型', exact: true });
    await expect(dialog).toBeVisible();
    const tile = dialog.getByRole('button', { name: kind, exact: true });
    await expect(tile).not.toBeDisabled();
    await expect(tile).not.toHaveAttribute('title');
    await tile.click();
    await expect(dialog).toHaveCount(0);
    await expect(kindButton).toHaveText(kind);
  };
  // 切换类型本身不清空已选，勾选跨类型累计。
  await switchKind('班级');
  await switchKind('物品');
  await switchKind('储值卡');
  await switchKind('套餐');
  await switchKind('收费模板');
  await switchKind('课程');
  await expect(pickedToggle).toHaveText('已选 0 项');

  // 课程 + 班级 + 物品 + 套餐 可以同时被选择并叠加。
  const courseRow = picker.locator('.ce-picker-row').filter({ hasText: '小学语文阅读写作精讲' });
  await courseRow.click();
  await expect(courseRow.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  await expect(pickedToggle).toHaveText('已选 1 项');

  await switchKind('班级');
  const classRow = picker.locator('.ce-picker-row').filter({ hasText: '四年级语文阅读写作·秋A班' });
  await classRow.click();
  await expect(classRow.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  await expect(pickedToggle).toHaveText('已选 2 项');

  await switchKind('物品');
  const itemRow = picker.locator('.ce-picker-list .base-cell').filter({ hasText: '阅读配套教材' });
  await itemRow.click();
  await expect(pickedToggle).toHaveText('已选 3 项');

  await switchKind('套餐');
  await picker.locator('.ce-picker-list .base-cell').filter({ hasText: '阅读写作 · 秋季基础套餐' }).click();
  await expect(pickedToggle).toHaveText('已选 4 项');

  // 已选弹层跨类型列出全部 4 项。
  await pickedToggle.click();
  const pickedDialog = page.getByRole('dialog', { name: '已选项目（4 项）', exact: true });
  await expect(pickedDialog).toBeVisible();
  for (const name of ['小学语文阅读写作精讲', '四年级语文阅读写作·秋A班', '阅读配套教材', '阅读写作 · 秋季基础套餐']) {
    await expect(pickedDialog).toContainText(name);
  }
  await pickedDialog.getByRole('button', { name: '关闭弹层', exact: true }).click();

  // 确定后：课程 / 班级 / 物品各 1 项，套餐拆成 2 项，共 5 项叠在同一张单里。
  await page.getByRole('button', { name: '确定', exact: true }).click();
  const batchEditor = page.getByRole('dialog', { name: /编辑收费项目/ });
  await expect(batchEditor).toBeVisible();
  await batchEditor.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(batchEditor).toHaveCount(0);
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  await expect(page.locator('.ce-items-head')).toContainText('收费项目 · 5');
  await expect(page.locator('.ce-item-card')).toHaveCount(5);
  const itemIconHrefs = await page
    .locator('.ce-item-card .ce-item-kind-icon use')
    .evaluateAll((uses) => uses.map((use) => use.getAttribute('href')?.split('#')[1] ?? ''));
  // 套餐展开成自带的课程 + 物品两项，所以 5 张卡片里只有课程 / 物品两种图标。
  expect(itemIconHrefs).toContain('SSX-xuanke1');
  expect(itemIconHrefs).toContain('SSX-xuanwu');
  expect(itemIconHrefs).toHaveLength(5);
  const chargeType = page.getByRole('main', { name: '报名收费', exact: true }).locator('.ce-item-card').first().locator('.ce-charge-type-trigger');
  await chargeType.scrollIntoViewIfNeeded();
  await chargeType.focus();
  await chargeType.click();
  const chargeTypeMenu = page.getByRole('menu', { name: /收费类型$/ });
  await expect(chargeTypeMenu).toBeVisible();
  await chargeTypeMenu.getByRole('menuitem', { name: '新报', exact: true }).click();
  await expect(chargeType).toHaveText('新报');
  await expect(chargeType).toBeFocused();

  // 向上滚动后项目卡片头吸顶：头部滚过滚动容器顶部后仍停在容器顶部。
  const sticky = await page.evaluate(() => {
    const scroll = document.querySelector('main[aria-label="报名收费"]') as HTMLElement;
    const head = document.querySelector('.ce-items-head') as HTMLElement;
    const offset = head.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
    scroll.scrollTop = offset + 40;
    const result = {
      scrollTop: scroll.scrollTop,
      scrollTopY: scroll.getBoundingClientRect().top,
      headTop: head.getBoundingClientRect().top,
      headHeight: head.getBoundingClientRect().height,
      offset,
    };
    return result;
  });
  expect(sticky.scrollTop).toBeGreaterThan(sticky.offset + 20);
  expect(sticky.headTop).toBeCloseTo(sticky.scrollTopY, 0);
  expect(sticky.headHeight).toBe(56);
  const fullWidthHead = page.locator('.ce-items-card[data-head-stuck] > .ce-items-head');
  await expect(fullWidthHead).toHaveCSS('border-radius', '0px');
  expect(await fullWidthHead.evaluate(el => {
    const divider = getComputedStyle(el, '::after');
    return [divider.left, divider.right];
  })).toEqual(['0px', '0px']);
  const [barBox, scrollBox] = await Promise.all([
    fullWidthHead.boundingBox(),
    page.locator('.product-scroll').boundingBox(),
  ]);
  expect(barBox!.x).toBeCloseTo(scrollBox!.x, 0);
  expect(barBox!.width).toBeCloseTo(scrollBox!.width, 0);
  await page.locator('.product-scroll').evaluate(el => { el.scrollTop = 0; });
  await expect(fullWidthHead).toHaveCount(0);
  await page.locator('.product-scroll').evaluate(el => {
    const head = el.querySelector('.ce-items-head')!;
    el.scrollTop = head.getBoundingClientRect().top - el.getBoundingClientRect().top + 40;
  });
  await expect(fullWidthHead).toBeVisible();

  // 点整条（点左侧文字区域，不是加号）也触发添加项目：先弹出项目类型弹窗。
  await page.locator('.ce-items-head').click({ position: { x: 56, y: 28 } });
  const entryKindDialogAgain = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await expect(entryKindDialogAgain).toBeVisible();
  await entryKindDialogAgain.getByRole('button', { name: '储值卡', exact: true }).click();
  await expect(entryKindDialogAgain).toHaveCount(0);
  await expect(picker).toBeVisible();
  await expect(kindButton).toHaveText('储值卡');
  await expect(pickedToggle).toHaveText('已选 0 项');
  await expect(pickedToggle).toBeDisabled();

  // 储值卡只能单独购买：
  const storedCardRow = picker.locator('.ce-picker-list .base-cell').filter({ hasText: '通用储值卡（示例）' });
  await storedCardRow.click();
  await expect(pickedToggle).toHaveText('已选 1 项');

  // 先选储值卡再选其它项目：先提示会清空已选的储值卡；取消保留，确认才清空换成新选的项目。
  await switchKind('物品');
  const itemRowAgain = picker.locator('.ce-picker-list .base-cell').filter({ hasText: '阅读配套教材' });
  await itemRowAgain.click();
  await expect(clearDialog).toBeVisible();
  await expect(clearDialog).toContainText('储值卡需单独购买，选择其它项目会清空已选的储值卡。');
  await clearDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(clearDialog).toHaveCount(0);
  await expect(pickedToggle).toHaveText('已选 1 项');
  await itemRowAgain.click();
  await expect(clearDialog).toBeVisible();
  await clearDialog.getByRole('button', { name: '确认清空', exact: true }).click();
  await expect(clearDialog).toHaveCount(0);
  await expect(pickedToggle).toHaveText('已选 1 项');
  await pickedToggle.click();
  const pickedAfterItem = page.getByRole('dialog', { name: '已选项目（1 项）', exact: true });
  await expect(pickedAfterItem.locator('.ce-picker-row strong')).toHaveText(['阅读配套教材']);
  await pickedAfterItem.getByRole('button', { name: '关闭弹层', exact: true }).click();

  // 先选了其它项目再选储值卡：同样提示会清空前面已选的 1 项，确认后只剩储值卡。
  await switchKind('储值卡');
  await storedCardRow.click();
  await expect(clearDialog).toBeVisible();
  await expect(clearDialog).toContainText('储值卡需单独购买，选择后会清空前面已选的 1 项项目。');
  await clearDialog.getByRole('button', { name: '确认清空', exact: true }).click();
  await expect(clearDialog).toHaveCount(0);
  await expect(pickedToggle).toHaveText('已选 1 项');
  await pickedToggle.click();
  const pickedStored = page.getByRole('dialog', { name: '已选项目（1 项）', exact: true });
  await expect(pickedStored.locator('.ce-picker-row strong')).toHaveText(['通用储值卡（示例）']);
  await pickedStored.getByRole('button', { name: '关闭弹层', exact: true }).click();

  // 确定后：储值卡单独成单，覆盖整单前面的 5 项。
  await page.getByRole('button', { name: '确定', exact: true }).click();
  const storedEditor = page.getByRole('dialog', { name: /编辑收费项目/ });
  await expect(storedEditor).toBeVisible();
  await storedEditor.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  await expect(page.locator('.ce-items-head')).toContainText('收费项目 · 1');
  await expect(page.locator('.ce-item-card')).toHaveCount(1);
  expect(await page.locator('.ce-item-card').first().textContent()).toContain('通用储值卡');
  const storedIcon = await page.locator('.ce-item-card .ce-item-kind-icon use').first().getAttribute('href');
  expect(storedIcon).toMatch(/#SSX-chucunka$/);

  // 收费模板单独购买：先选课程再选模板要提示清空。
  await page.locator('.ce-items-head').click();
  const entryAgain = page.getByRole('dialog', { name: '收费项目类型', exact: true });
  await entryAgain.getByRole('button', { name: '课程', exact: true }).click();
  await expect(picker).toBeVisible();
  await picker.locator('.ce-picker-row').filter({ hasText: '小学语文阅读写作精讲' }).click();
  await expect(pickedToggle).toHaveText('已选 1 项');
  await switchKind('收费模板');
  const templateRow = picker.locator('.ce-picker-list .base-cell').filter({ hasText: '阅读写作续费模板' });
  await templateRow.click();
  await expect(clearDialog).toBeVisible();
  await expect(clearDialog).toContainText('收费模板需单独购买，选择后会清空前面已选的 1 项项目。');
  await clearDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(pickedToggle).toHaveText('已选 1 项');
  await templateRow.click();
  await expect(clearDialog).toBeVisible();
  await clearDialog.getByRole('button', { name: '确认清空', exact: true }).click();
  await expect(pickedToggle).toHaveText('已选 1 项');
  await pickedToggle.click();
  const templatePicked = page.getByRole('dialog', { name: '已选项目（1 项）', exact: true });
  await expect(templatePicked.locator('.ce-picker-row strong')).toHaveText(['阅读写作续费模板']);
  await templatePicked.getByRole('button', { name: '关闭弹层', exact: true }).click();

  // 先选了模板再选别的类型：提示会清空已选的收费模板，确认后模板被替换。
  await switchKind('物品');
  const itemRowTemplate = picker.locator('.ce-picker-list .base-cell').filter({ hasText: '阅读配套教材' });
  await itemRowTemplate.click();
  await expect(clearDialog).toBeVisible();
  await expect(clearDialog).toContainText('收费模板需单独购买，选择其它项目会清空已选的收费模板。');
  await clearDialog.getByRole('button', { name: '确认清空', exact: true }).click();
  await expect(clearDialog).toHaveCount(0);
  await expect(pickedToggle).toHaveText('已选 1 项');

  // 再选收费模板 → 提示清空物品；确定后用模板的项目替换整单前面的储值卡。
  await switchKind('收费模板');
  await templateRow.click();
  await expect(clearDialog).toBeVisible();
  await clearDialog.getByRole('button', { name: '确认清空', exact: true }).click();
  await expect(pickedToggle).toHaveText('已选 1 项');
  await page.getByRole('button', { name: '确定', exact: true }).click();
  const templateEditor = page.getByRole('dialog', { name: /编辑收费项目/ });
  await expect(templateEditor).toBeVisible();
  await templateEditor.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  // 收费模板单独购买：前面的储值卡被覆盖，只剩模板自带的 2 项。
  await expect(page.locator('.ce-items-head')).toContainText('收费项目 · 2');
  await expect(page.locator('.ce-item-card')).toHaveCount(2);
  expect((await page.locator('.ce-item-card').allTextContents()).join('|')).not.toContain('通用储值卡');
});

test('new student enrollment flow supports AI OCR, duplicate check, draft recovery, and save', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();

  // 进入录入新学员页
  await page.getByRole('button', { name: '收费学员', exact: true }).click();  await page.getByRole('button', { name: '新增学员', exact: true }).click();
  const newStudentMain = page.getByRole('main', { name: '新增学员', exact: true });
  await expect(newStudentMain).toBeVisible();
  await expect(newStudentMain.locator('.ce-institution-suffix')).toHaveText('@test');

  // 体验 AI 识别录入：打开底部弹窗 -> 通过配置注入示例图 -> 直达核对结果页
  await newStudentMain.getByRole('button', { name: 'AI识别录入' }).click();
  const ocrSheet = page.getByRole('dialog', { name: '上传学员资料或身份证', exact: true });
  await expect(ocrSheet).toBeVisible();
  const ocrActions = ocrSheet.locator('.sheet-footer');
  await expect(ocrActions.getByRole('button', { name: '上传', exact: true })).toBeVisible();
  await expect(ocrActions.getByRole('button', { name: '拍照', exact: true })).toBeVisible();
  const examples = ocrSheet.getByRole('group', { name: '示例图' });
  await expect(examples.getByRole('img')).toHaveCount(2);
  await expect.poll(() => examples.getByRole('img').evaluateAll(images =>
    images.every(image => (image as HTMLImageElement).naturalWidth > 0)
  )).toBe(true);
  const uploadExample = (await examples.getByRole('img', { name: '从相册选择资料照片并上传' }).boundingBox())!;
  const photoExample = (await examples.getByRole('img', { name: '将学员资料和身份证放在一起拍摄' }).boundingBox())!;
  expect(uploadExample.x + uploadExample.width).toBeLessThan(photoExample.x);
  await ocrSheet.evaluate(async sheet => {
    await Promise.all(sheet.getAnimations().map(animation => animation.finished));
  });
  const heading = (await ocrSheet.getByRole('heading', { name: '上传学员资料或身份证' }).boundingBox())!;
  const description = (await ocrSheet.getByText('识别后核对信息，确认填入表单').boundingBox())!;
  expect(description.x).toBeCloseTo(heading.x, 0);
  expect(description.y - heading.y - heading.height).toBeCloseTo(2, 0);
  await expect(ocrSheet.getByRole('region', { name: '注意事项' }).getByRole('listitem')).toHaveCount(3);
  await ocrSheet.evaluate(() => {
    window.postMessage({ type: 'ssx-ocr-add-example' }, window.location.origin);
  });

  const ocrReviewMain = page.getByRole('main', { name: '核对识别结果', exact: true });
  await expect(ocrReviewMain).toBeVisible();
  const summary = ocrReviewMain.getByRole('status');
  await expect(summary).toHaveText('识别到 4 项信息，1 项待核对');
  await expect(ocrReviewMain.getByText('待核对', { exact: true })).toHaveCount(1);
  await expect(ocrReviewMain.locator('.ssx-checkbox--circle')).toHaveCount(4);
  const original = ocrReviewMain.getByRole('region', { name: '识别原文' });
  await expect(original).toBeHidden();
  await ocrReviewMain.getByRole('button', { name: '查看识别原文' }).click();
  await expect(original).toContainText('育才小学');
  await expect(ocrReviewMain.getByRole('button', { name: /识别原文/ })).toHaveCount(0);
  await expect(original).toBeVisible();
  const nameChoice = ocrReviewMain.getByRole('checkbox', { name: '填入姓名' });
  await nameChoice.click();
  await expect(page.getByRole('button', { name: '确认并填入（2）' })).toBeVisible();
  await nameChoice.click();
  await ocrReviewMain.getByRole('button', { name: /请选择/ }).click();
  const schoolSheet = page.getByRole('dialog', { name: '选择就读学校', exact: true });
  await schoolSheet.getByRole('radio', { name: '育才小学', exact: true }).click();
  await expect(summary).toHaveText('识别到 4 项信息，0 项待核对');
  await page.getByRole('button', { name: '确认并填入（4）', exact: true }).click();

  await expect(newStudentMain).toBeVisible();
  await expect(newStudentMain.getByLabel(/姓名/)).toHaveValue('陈子墨');
  await expect(newStudentMain.getByLabel(/师生信账号/)).toHaveValue('陈子墨');
  await expect(newStudentMain.getByLabel(/就读学校/)).toHaveValue('育才小学');

  // 触发手机号查重提醒：输入 18569059064 弹出重复提醒，查看 2 名可能重复的学员，点击继续录入
  await newStudentMain.getByLabel(/手机号/).fill('18569059064');
  const dupDialog = page.getByRole('dialog', { name: '学员重复提醒', exact: true });
  await expect(dupDialog).toBeVisible();
  await expect(dupDialog).toContainText('发现 2 名可能重复的学员');
  await dupDialog.getByRole('button', { name: '查看学员', exact: true }).click();

  const dupMain = page.getByRole('main', { name: '可能重复的学员', exact: true });
  await expect(dupMain).toBeVisible();
  await expect(dupMain.locator('.ce-nd-card')).toHaveCount(2);
  await page.getByRole('button', { name: '不是重复学员，继续录入', exact: true }).click();

  // 修改为不重复手机号后保存并收费，选中新建学员回到报名收费页
  await expect(newStudentMain).toBeVisible();
  await newStudentMain.getByLabel(/手机号/).fill('13900008899');
  await page.getByRole('button', { name: '保存并收费', exact: true }).click();

  const editMain = page.getByRole('main', { name: '报名收费', exact: true });
  await expect(editMain).toBeVisible();
  await expect(editMain).toContainText('陈子墨');
  await expect(editMain).toContainText('13900008899');
});

test('SlidePageStack preserves underlying layers across orders -> charge -> student picker -> new student -> ocrReview', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '订单', exact: true }).click();
  await expect(page.getByRole('main', { name: '订单管理', exact: true })).toBeVisible();

  // 1. 订单管理 -> 右上角「学员收费」：订单管理页保留在叠层中
  await page.getByRole('button', { name: '学员收费', exact: true }).click();
  const editMain = page.getByRole('main', { name: '报名收费', exact: true });
  await expect(editMain).toBeVisible();
  await expect(page.locator('main[aria-label="订单管理"]')).toHaveCount(1);

  // 2. 报名收费 -> 选择学员 -> 新增学员 -> AI 识别录入 -> 核对识别结果
  await editMain.getByRole('button', { name: '收费学员', exact: true }).click();
  const pickerMain = page.getByRole('main', { name: '选择学员', exact: true });
  await expect(pickerMain).toBeVisible();
  await page.getByRole('button', { name: '新增学员', exact: true }).click();
  const newStudentMain = page.getByRole('main', { name: '新增学员', exact: true });
  await expect(newStudentMain).toBeVisible();

  await newStudentMain.getByRole('button', { name: 'AI识别录入' }).click();
  const ocrSheet = page.getByRole('dialog', { name: '上传学员资料或身份证', exact: true });
  await expect(ocrSheet).toBeVisible();
  await ocrSheet.evaluate(() => {
    window.postMessage({ type: 'ssx-ocr-add-example' }, window.location.origin);
  });

  const ocrReviewMain = page.getByRole('main', { name: '核对识别结果', exact: true });
  await expect(ocrReviewMain).toBeVisible();
  // 所有下层页面都在 SlidePageStack 中保持挂载
  await expect(page.locator('main[aria-label="新增学员"]')).toHaveCount(1);
  await expect(page.locator('main[aria-label="选择学员"]')).toHaveCount(1);
  await expect(page.locator('main[aria-label="报名收费"]')).toHaveCount(1);

  // 3. 逐层返回：核对识别结果 -> 新增学员 -> 选择学员 -> 报名收费 -> 订单管理
  await page.locator('.slide-page-stack-layer').last().getByRole('button', { name: '返回', exact: true }).click();
  await expect(newStudentMain).toBeVisible();

  await page.locator('.slide-page-stack-layer').last().getByRole('button', { name: '返回', exact: true }).click();
  await expect(pickerMain).toBeVisible();

  await page.locator('.slide-page-stack-layer').last().getByRole('button', { name: '关闭', exact: true }).click();
  await expect(editMain).toBeVisible();

  await page.locator('.slide-page-stack-layer').last().getByRole('button', { name: '返回', exact: true }).click();
  await expect(page.getByRole('main', { name: '订单管理', exact: true })).toBeVisible();
});
