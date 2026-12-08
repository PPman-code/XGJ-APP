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
  await page.getByRole('button', { name: '选择学员', exact: true }).click();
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

  await page.getByRole('button', { name: '添加收费项目', exact: true }).click();
  await page.getByRole('button', { name: '课程', exact: true }).click();
  await page.getByRole('button', { name: /阅读写作/ }).first().click();
  await page.getByRole('button', { name: '确定', exact: true }).click();
  await page.getByRole('button', { name: '确认修改', exact: true }).click();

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
