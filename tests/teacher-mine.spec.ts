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
    // 进度条改为右侧圆环、百分比在环心：数字用数字专用字体，% 小一号并与数字底部对齐，三枚环三种语义色。
    const rings = metrics.locator('.work-stats-ring');
    await expect(rings).toHaveCount(3);
    await expect(metrics.locator('.work-stats-track')).toHaveCount(0);
    const ringStrokes = await rings.locator('.work-stats-ring-arc').evaluateAll(list => list.map(el => getComputedStyle(el).stroke));
    expect(ringStrokes).toEqual(['rgb(117, 104, 255)', 'rgb(52, 145, 250)', 'rgb(0, 180, 42)']);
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

  const general = page.getByRole('group', { name: '通用', exact: true });
  for (const name of [/^修改密码$/, /^清除缓存/, /^关于校管家焕新版/]) {
    await expect(general.getByRole('button', { name })).toBeVisible();
  }
  const generalBox = (await general.boundingBox())!;
  expect(Math.abs(generalBox.x)).toBeLessThan(1);
  expect(Math.round(generalBox.width)).toBe(390);
  const logout = page.getByRole('button', { name: '退出登录', exact: true });
  await expect(logout).toBeVisible();
  await expect(logout.locator('.base-cell-label')).toHaveCSS('color', 'rgb(117, 104, 255)');
  await expect(logout.locator('.base-cell-inner')).toHaveCSS('justify-content', 'center');

  await general.getByRole('button', { name: '修改密码', exact: true }).click();
  const passwordDialog = page.getByRole('dialog', { name: '修改密码', exact: true });
  await passwordDialog.getByRole('button', { name: '保存', exact: true }).click();
  await expect(passwordDialog.getByRole('alert')).toHaveText('请输入原密码');
  await passwordDialog.getByLabel('原密码', { exact: true }).fill('111111');
  await passwordDialog.getByLabel('新密码', { exact: true }).fill('123456');
  await passwordDialog.getByLabel('确认新密码', { exact: true }).fill('123456');
  await passwordDialog.getByRole('button', { name: '保存', exact: true }).click();
  await expect(passwordDialog.getByRole('alert')).toHaveText('原密码不正确');
  await passwordDialog.getByLabel('原密码', { exact: true }).fill('888888');
  await passwordDialog.getByLabel('确认新密码', { exact: true }).fill('1234567');
  await passwordDialog.getByRole('button', { name: '保存', exact: true }).click();
  await expect(passwordDialog.getByRole('alert')).toHaveText('两次输入的新密码不一致');
  await passwordDialog.getByLabel('确认新密码', { exact: true }).fill('123456');
  await passwordDialog.getByRole('button', { name: '保存', exact: true }).click();
  await expect(passwordDialog).toBeHidden();
  await expect(page.getByText('密码已修改', { exact: true })).toBeVisible();

  await general.getByRole('button', { name: /^清除缓存/ }).click();
  const cacheDialog = page.getByRole('dialog', { name: '清除缓存', exact: true });
  await expect(cacheDialog.getByText('当前缓存 12.6 MB，清除后不会影响账号和课表数据。', { exact: true })).toBeVisible();
  await cacheDialog.getByRole('button', { name: '清除', exact: true }).click();
  await expect(cacheDialog).toBeHidden();
  await expect(general.getByRole('button', { name: /^清除缓存/ })).toContainText('0 KB');
  await expect(page.getByText('缓存已清除', { exact: true })).toBeVisible();

  await general.getByRole('button', { name: /^关于校管家焕新版/ }).click();
  const aboutDialog = page.getByRole('dialog', { name: '关于校管家焕新版', exact: true });
  await expect(aboutDialog.getByText('教师端 · v1.0.0', { exact: true })).toBeVisible();
  await aboutDialog.getByRole('button', { name: '知道了', exact: true }).click();
  await expect(aboutDialog).toBeHidden();

  await logout.click();
  const logoutDialog = page.getByRole('dialog', { name: '退出登录', exact: true });
  await expect(logoutDialog.getByText('确定要退出当前账号吗？', { exact: true })).toBeVisible();
  await logoutDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(logoutDialog).toBeHidden();
  await expect(page.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
});
