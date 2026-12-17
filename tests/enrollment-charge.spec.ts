import { expect, test } from '@playwright/test';

test('teacher App charge navigation returns through the charge hub to the workbench', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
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

  const moreButton = page.getByRole('button', { name: '更多', exact: true });
  await moreButton.click();
  const moreActions = page.getByRole('menu', { name: '更多操作', exact: true });
  await expect(moreActions.getByRole('menuitem')).toHaveCount(1);
  await moreActions.getByRole('menuitem', { name: '仅收款', exact: true }).click();
  await expect(moreActions).toBeHidden();

  const collectionOnly = page.getByRole('main', { name: '仅收款', exact: true });
  await expect(collectionOnly).toBeVisible();
  await expect(collectionOnly.getByRole('heading', { name: '1、什么是“仅收款”：' })).toBeVisible();
  await expect(collectionOnly.getByRole('heading', { name: '2、“仅收款”后：' })).toBeVisible();
  for (const action of ['收款码', '扫码收款']) {
    await collectionOnly.getByRole('button', { name: action, exact: true }).click();
    await expect(page.getByText(`${action}暂未接入`, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: '返回收费', exact: true }).click();
  await expect(chargeHub).toBeVisible();

  await enrollment.getByRole('button', { name: '扫码收费', exact: true }).click();
  const quickCharge = page.getByRole('main', { name: '扫码收费', exact: true });
  await expect(quickCharge).toBeVisible();
  const homeIndicator = page.locator('.app-home-indicator');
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
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '订单', exact: true }).click();
  const orders = page.getByRole('main', { name: '订单管理', exact: true });
  const nav = page.getByRole('navigation', { name: 'App 顶部导航', exact: true });
  await expect(nav).toHaveCSS('height', '44px');
  await expect(orders.getByRole('tab', { name: '全部 (15)' })).toHaveAttribute('aria-selected', 'true');
  await expect(orders.getByRole('tab', { name: '已付款 (10)' })).toBeVisible();
  await nav.getByRole('button', { name: '学员收费', exact: true }).click();
  await expect(page.getByText('学员收费暂未接入', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '学员收费', exact: true })).toHaveCount(1);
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
  await page.getByRole('button', { name: '登录', exact: true }).click();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();

  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toBeVisible();
  const footer = page.locator('.ce-footer');
  await expect(footer).toHaveCSS('height', '90px');
  await expect(page.locator('.ce-flow-page')).toHaveCSS('padding-bottom', '0px');

  // 收费学员 / 收费项目的加号模块 32×32，距单元格上 / 下 / 右 都是 12px。
  const studentCell = page.locator('.base-cell').first();
  const chooseStudentAdd = page.getByRole('button', { name: '选择学员', exact: true });
  const studentCellBox = (await studentCell.boundingBox())!;
  const chooseStudentBox = (await chooseStudentAdd.boundingBox())!;
  expect(chooseStudentBox.width).toBe(32);
  expect(chooseStudentBox.height).toBe(32);
  await expect(chooseStudentAdd.locator('svg')).toHaveCount(1);
  expect(chooseStudentBox.y - studentCellBox.y).toBeCloseTo(12, 0);
  expect(studentCellBox.y + studentCellBox.height - (chooseStudentBox.y + chooseStudentBox.height)).toBeCloseTo(12, 0);
  expect(studentCellBox.x + studentCellBox.width - (chooseStudentBox.x + chooseStudentBox.width)).toBeCloseTo(12, 0);

  await chooseStudentAdd.click();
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

  const itemCell = page.locator('.base-cell').first();
  const addItem = page.getByRole('button', { name: '添加收费项目', exact: true });
  const itemCellBox = (await itemCell.boundingBox())!;
  const addItemBox = (await addItem.boundingBox())!;
  expect(addItemBox.width).toBe(32);
  expect(addItemBox.height).toBe(32);
  await expect(addItem.locator('svg')).toHaveCount(1);
  expect(addItemBox.y - itemCellBox.y).toBeCloseTo(12, 0);
  expect(itemCellBox.y + itemCellBox.height - (addItemBox.y + addItemBox.height)).toBeCloseTo(12, 0);
  expect(itemCellBox.x + itemCellBox.width - (addItemBox.x + addItemBox.width)).toBeCloseTo(12, 0);

  await addItem.click();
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

  // 已有收费项目后加号收到「收费项目 · N」标题行，仍是 32×32，右缘和下方项目卡片对齐。
  const headingAdd = page.locator('.ce-student-heading').getByRole('button', { name: '添加收费项目', exact: true });
  const headingAddBox = (await headingAdd.boundingBox())!;
  expect(headingAddBox.width).toBe(32);
  expect(headingAddBox.height).toBe(32);
  expect(headingAddBox.x + headingAddBox.width).toBeCloseTo((await page.locator('.ce-item-card').first().boundingBox())!.x + (await page.locator('.ce-item-card').first().boundingBox())!.width, 1);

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
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');
  await page.getByRole('button', { name: '账号登录', exact: true }).click();
  await page.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await page.getByLabel('密码', { exact: true }).fill('888888');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.getByRole('button', { name: '收费', exact: true }).click();
  await page.getByRole('button', { name: '报名收费', exact: true }).click();
  await page.getByRole('button', { name: '选择学员', exact: true }).click();
  await page.getByRole('button', { name: /陈小宇.*13800002051/ }).click();

  // 点击收费项目直接进入选择项目页；收费类型收在顶部导航标题下拉里（不再有页签）。
  await page.getByRole('button', { name: '添加收费项目', exact: true }).click();
  await expect(page.getByRole('main', { name: '选择项目', exact: true })).toBeVisible();
  await expect(page.getByRole('tablist')).toHaveCount(0);

  // 搜索在右上角导航区。
  const searchEntry = page.locator('.app-page-nav-actions').getByRole('button', { name: '搜索', exact: true });
  await expect(searchEntry).toBeVisible();
  const navBox = (await page.locator('.app-page-nav').boundingBox())!;
  const searchBox = (await searchEntry.boundingBox())!;
  expect(searchBox.x).toBeGreaterThan(300);
  expect(searchBox.y).toBeLessThan(navBox.y + navBox.height);

  // 筛选放导航右边：在搜索右边并贴右上角，图标按钮 40×40，点了打开「筛选」弹层。
  const filterEntry = page.locator('.app-page-nav-actions').getByRole('button', { name: '筛选', exact: true });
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
  await expect(kindTiles.locator('svg')).toHaveCount(6);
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
  const pickedDialog = page.getByRole('dialog', { name: /^已选课程（\d+ 项）$/ });
  await expect(pickedDialog).toBeVisible();
  await expect(page.getByRole('dialog', { name: '已选课程（2 项）' })).toBeVisible();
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
  await expect(page.getByRole('dialog', { name: '已选课程（1 项）' })).toBeVisible();
  await expect(pickedDialog.locator('.ce-picker-list .ce-picker-row strong')).toHaveText(['小学语文阅读写作精讲']);
  await expect(pickedDialog.locator('.ce-picker-list .ce-picker-row .ce-picker-row-price')).toHaveText(['¥120.00/课时']);
  await expect(pickedToggle).toHaveText('已选 1 项');

  // 删空后弹层不自动关，显示空态；底栏禁用「已选 0 项」。
  await pickedDialog.getByRole('button', { name: '移除小学语文阅读写作精讲', exact: true }).click();
  await expect(pickedDialog.getByText('暂未选择项目', { exact: true })).toBeVisible();
  await expect(pickedToggle).toHaveText('已选 0 项');
  await expect(pickedToggle).toBeDisabled();
  await expect(pickedToggle).toHaveCSS('color', 'rgb(134, 144, 156)');
  await pickedDialog.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(pickedDialog).toHaveCount(0);
  await expect(pickedToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(rowReading.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
  await expect(rowVocal.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
});
