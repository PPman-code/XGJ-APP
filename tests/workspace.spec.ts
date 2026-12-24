import { test, expect, type Locator } from '@playwright/test';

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
  // 业务组件按四类分组展示，顺序与归属固定。
  expect(await preview.getByRole('group').evaluateAll(list => list.map(el => el.getAttribute('aria-label')))).toEqual([
    '校区 / 课程 / 班级 / 教室', '老师学员选择', '筛选', '其他',
  ]);
  const cellLabels = (group: Locator) => group.locator('.base-cell-label').evaluateAll(list => list.map(el => el.textContent));
  const basics = preview.getByRole('group', { name: '校区 / 课程 / 班级 / 教室' });
  const people = preview.getByRole('group', { name: '老师学员选择' });
  const filters = preview.getByRole('group', { name: '筛选' });
  const others = preview.getByRole('group', { name: '其他' });
  expect(await cellLabels(basics)).toEqual(['选择校区', '选择课程', '选择班级', '选择教室* 必填', '选择教室（页面）', '选择教室（多选）']);
  expect(await cellLabels(people)).toEqual(['选择学员', '选择学员（多选）', '选择老师', '选择老师（多选）']);
  expect(await cellLabels(filters)).toEqual(['筛选（复杂）', '筛选（简单）']);
  expect(await cellLabels(others)).toEqual(['选择一周', '选择日期区间', '重复规则', '缺勤原因', '上课时段', '课表显示方式', '图片预览', '裁切图片']);
  // 每一类是一张独立卡片（CellGroup），卡片之间隔 12px。
  await expect(basics).toHaveCSS('border-radius', '12px');
  await expect(people).toHaveCSS('margin-top', '12px');
  await expect(filters).toHaveCSS('margin-top', '12px');
  await expect(others).toHaveCSS('margin-top', '12px');
  const dateRangeCell = others.getByRole('button', { name: /^选择日期区间/ });
  await dateRangeCell.click();
  const dateRangeSheet = preview.getByRole('dialog', { name: '选择日期区间', exact: true });
  await expect(dateRangeSheet).toBeVisible();
  await dateRangeSheet.getByRole('button', { name: '本月', exact: true }).click();
  await dateRangeSheet.getByRole('button', { name: '确认', exact: true }).click();
  await expect(dateRangeCell).not.toContainText('请选择');
  const courseField = basics.getByRole('button', { name: /^选择课程/ });
  const classField = basics.getByRole('button', { name: /^选择班级/ });
  const courseDialog = preview.getByRole('dialog', { name: '选择课程', exact: true });
  // 整页选择器覆盖原页，原页留在原位并暂停交互。
  const classPage = preview.getByRole('main', { name: '选择班级', exact: true });
  await classField.click();
  await expect(classPage).toBeVisible();
  const sourcePage = preview.locator('.business-examples');
  await expect(sourcePage).toBeVisible();
  await expect(sourcePage).toHaveAttribute('inert', '');
  // 关闭在导航上（main 之外），和选人页一样是左上角的叉。
  await preview.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '关闭', exact: true }).click();
  await expect(classPage).toHaveCount(0);
  await expect(sourcePage).not.toHaveAttribute('inert', '');
  await expect(classField).toContainText('请选择');
  await courseField.click();
  await expect(courseDialog).toBeVisible();
  const closeCourse = courseDialog.getByRole('button', { name: '关闭弹层', exact: true });
  await closeCourse.click();
  await expect(courseField).toContainText('请选择');
  await courseField.click();
  // 搜索框常驻在弹层里：直接输入就在原地收窄，不跳独立的全屏搜索页。
  await expect(preview.getByRole('dialog', { name: '搜索课程', exact: true })).toHaveCount(0);
  await courseDialog.getByRole('textbox').fill('水彩');
  await courseDialog.getByRole('radio', { name: '少儿水彩', exact: true }).click();
  await expect(courseField).toContainText('少儿水彩');
  // 班级不再按课程收窄：别的课程的班也在列表里。
  await classField.click();
  await expect(classPage.getByRole('radio', { name: '创意手工 · A 班', exact: true })).toBeVisible();
  await classPage.getByRole('radio', { name: '少儿水彩 · A 班', exact: true }).click();
  await expect(classField).toContainText('少儿水彩 · A 班');
  await courseField.click();
  await courseDialog.getByText('创意手工', { exact: true }).click();
  await expect(classField).toContainText('请选择');
  const roomField = basics.getByRole('button', { name: /^选择教室 必填/ });
  const roomDialog = preview.getByRole('dialog', { name: '选择教室', exact: true });
  await roomField.click();
  await expect(preview.getByText('请先选择上课班级', { exact: true })).toBeVisible();
  await expect(roomDialog).toHaveCount(0);
  await classField.click();
  await classPage.getByRole('radio', { name: '创意手工 · A 班', exact: true }).click();
  await roomField.click();
  await expect(roomDialog.getByText('班级所在校区：开福校区', { exact: true })).toBeVisible();
  // 受班级校区限制的教室列表和跨校区那份一样带搜索，只是不再给校区切换。
  await expect(roomDialog.getByRole('button', { name: /校区/ })).toHaveCount(0);
  await expect(roomDialog.getByRole('textbox', { name: '搜索教室', exact: true })).toBeVisible();
  await expect(roomDialog.getByText('美术1教室', { exact: true })).toHaveCount(0);
  await expect(roomDialog.locator('.ssx-radio-label').filter({ hasText: '综合教室A' })).toContainText('空闲');
  await expect(roomDialog.locator('.ssx-radio-label').filter({ hasText: '综合教室B' })).toContainText('冲突');
  await roomDialog.getByText('综合教室A', { exact: true }).click();
  await expect(roomField).toContainText('综合教室A');
  const campus = basics.getByRole('button', { name: /选择校区/ });
  await campus.click();
  const campusSheet = preview.getByRole('dialog', { name: '选择校区', exact: true });
  await expect(campusSheet).toBeVisible();
  const campusName = '雨花校区';
  await campusSheet.getByText(campusName, { exact: true }).click();
  await expect(campusSheet).toHaveCount(0);
  await expect(campus).toContainText(campusName);
  await people.getByRole('button', { name: /选择学员/ }).first().click();
  await expect(preview.getByRole('main', { name: '选择学员', exact: true })).toBeVisible();
  // 单选没有底部工具栏，但安全区要留一层 surface 衬底，home 条才落在白面上。
  const pickerSafeArea = preview.locator('.person-picker-safe-area');
  await expect(pickerSafeArea).toHaveCount(1);
  await expect(pickerSafeArea).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const pickerTop = preview.getByRole('navigation', { name: 'App 顶部导航' });
  const closePicker = pickerTop.getByRole('button', { name: '关闭', exact: true });
  await expect(closePicker.locator('use')).toHaveAttribute('href', /-close$/);
  await closePicker.click();
  await people.getByRole('button', { name: /选择学员（多选）/ }).click();
  await expect(closePicker.locator('use')).toHaveAttribute('href', /-close$/);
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

test('business pickers show schedule availability only with a lesson time', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '老师学员选择' });
  const config = page.getByRole('region', { name: '页面配置' });
  const teacherEntry = entries.getByRole('button', { name: /选择老师（多选）/ });

  await teacherEntry.click();
  const teacher = preview.getByRole('main', { name: '选择老师' });
  const pickerNav = preview.getByRole('navigation', { name: 'App 顶部导航' });
  const slot = pickerNav.getByText('课节时段 12月9日 14:00–15:00');
  await expect(slot).toBeVisible();
  await expect(slot).toHaveCSS('font-size', '10px');
  await expect(teacher.getByRole('button', { name: /周老师/ })).toContainText('空闲');
  await expect(teacher.getByRole('button', { name: /何老师/ })).toContainText('冲突');
  // 没排课就是没课：不画成空白，直接读作空闲。
  await expect(teacher.getByRole('button', { name: /方雨晴/ })).toContainText('空闲');
  await expect(teacher.getByRole('button', { name: /谢文静/ })).toContainText('空闲');
  await teacher.getByRole('button', { name: /何老师.*冲突/ }).click();
  // 多选点人直接进「已选」，角色留到点「确定」时在已选弹窗里设。
  await expect(teacher.getByRole('button', { name: /何老师/ })).toHaveAttribute('aria-pressed', 'true');

  // 忙闲开关不在弹层里：正式业务按上课时段自动判断，预览里放右侧「页面配置」。
  await expect(config.getByText('选择老师（多选）', { exact: true })).toBeVisible();
  await expect(teacher.getByRole('switch', { name: '显示闲忙' })).toHaveCount(0);
  const availability = config.getByRole('switch', { name: '显示闲忙' });
  await expect(availability).toBeChecked();
  await availability.click();
  await expect(slot).toHaveCount(0);
  await expect(teacher.locator('.person-picker-availability-status')).toHaveCount(0);
  await availability.click();
  await expect(slot).toBeVisible();
  await expect(teacher.getByRole('button', { name: /何老师/ })).toContainText('冲突');
  await preview.getByRole('button', { name: '关闭', exact: true }).click();

  await entries.getByRole('button', { name: /选择学员（多选）/ }).click();
  const student = preview.getByRole('main', { name: '选择学员' });
  await expect(student.getByRole('button', { name: /陈小宇/ })).toContainText('冲突');
  await expect(student.getByRole('button', { name: /王小米/ })).toContainText('试听');
  // 同上：没有排课记录的人现在直接读作空闲。
  await expect(student.getByRole('button', { name: /王小米/ })).toContainText('空闲');
  await student.getByRole('button', { name: '搜索学员' }).click();
  const search = preview.getByRole('dialog', { name: '搜索学员' });
  await search.getByRole('textbox').fill('周子涵');
  await expect(search.getByRole('button', { name: /周子涵/ })).toContainText('空闲');
});

test('student multi-select search returns to the selected row and keeps deselection in search', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: /选择学员（多选）/ }).click();
  const picker = preview.getByRole('main', { name: '选择学员' });
  await expect(picker.getByRole('button', { name: /陈小宇/ })).toContainText('岳麓校区');
  await picker.getByRole('button', { name: '全部状态' }).click();
  await preview.getByRole('dialog', { name: '选择状态' }).getByText('试听', { exact: true }).click();
  const searchEntry = picker.getByRole('button', { name: '搜索学员' });
  await searchEntry.click();
  const searchPage = preview.getByRole('dialog', { name: '搜索学员' });
  const query = searchPage.getByRole('textbox', { name: '搜索学员' });
  await query.fill('宋语桐');
  const result = searchPage.getByRole('button', { name: /宋语桐/ });
  await expect(result).toContainText('怀化校区');
  await result.click();
  await expect(searchPage).toHaveCount(0);
  const row = picker.getByRole('button', { name: /宋语桐/ });
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await expect(row).toBeInViewport();
  await expect(row).toBeFocused();
  await expect(picker.getByRole('button', { name: '全部状态' })).toHaveCount(1);

  await searchEntry.click();
  await query.fill('宋语桐');
  await result.click();
  await expect(result).toHaveAttribute('aria-pressed', 'false');
  await expect(searchPage).toBeVisible();
  await searchPage.getByRole('button', { name: '取消', exact: true }).click();
  await expect(searchEntry).toBeFocused();
  await expect(row).toHaveAttribute('aria-pressed', 'false');
});

test('business examples confirm teachers, a week, and schedule settings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '老师学员选择' });
  const basics = preview.getByRole('group', { name: '校区 / 课程 / 班级 / 教室' });
  const others = preview.getByRole('group', { name: '其他' });
  const singleTeacher = entries.getByRole('button', { name: /^选择老师 / });
  const teachers = entries.getByRole('button', { name: /选择老师（多选）/ });
  await singleTeacher.click();
  const teacherPage = preview.getByRole('main', { name: '选择老师' });
  const teacherList = teacherPage.getByRole('group', { name: '老师名单' });
  const pickerNav = preview.getByRole('navigation', { name: 'App 顶部导航' });
  const closeTeacherPicker = pickerNav.getByRole('button', { name: '关闭', exact: true });
  const backOrganization = pickerNav.getByRole('button', { name: '返回', exact: true });
  const breadcrumb = teacherPage.getByRole('navigation', { name: '组织路径' });
  const departments = teacherPage.getByRole('group', { name: '部门' });
  const campuses = teacherPage.getByRole('group', { name: '校区' });
  const currentOrganization = pickerNav.locator('.app-page-title');
  const organization = teacherPage.getByRole('button', { name: '组织架构', exact: true });
  await expect(breadcrumb).toHaveCount(0);
  await expect(teacherList.getByRole('button', { name: /孙老师/ })).toBeAttached();
  // 名单上方报这一整支名单一共有多少人；进组织架构以后就交给每一行自己报。
  const rootTeacherCount = teacherPage.locator('.teacher-picker-count');
  await expect(rootTeacherCount).toHaveText(`共 ${await teacherList.getByRole('button').count()} 人`);
  await expect(closeTeacherPicker.locator('use')).toHaveAttribute('href', /-close$/);
  await organization.click();
  await expect(currentOrganization).toHaveText('选择校区');
  await expect(teacherList).toHaveCount(0);
  await expect(rootTeacherCount).toHaveCount(0);
  // 组织架构里每一行报的是这个架构下的所有人，含各级下级：岳麓校区直属 16 人，加上两个部门共 24 人。
  await expect(campuses.getByRole('button', { name: /岳麓校区/ })).toContainText('24 人');
  await expect(campuses.getByRole('button', { name: /芙蓉校区/ })).toContainText('0 人');
  await expect(backOrganization.locator('use')).toHaveAttribute('href', /-left$/);
  // 进了组织架构就有路径条：这一层只到学校，没法再往上点。
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('星禾艺术学校');
  await expect(breadcrumb.getByRole('button')).toHaveCount(0);
  await campuses.getByRole('button', { name: /芙蓉校区/ }).click();
  await expect(currentOrganization).toHaveText('芙蓉校区');
  await expect(teacherPage.getByRole('status')).toHaveText('该组织暂无部门或老师');
  const emptyOrganizationBack = teacherPage.getByRole('button', { name: '上一级', exact: true });
  await emptyOrganizationBack.click();
  await expect(currentOrganization).toHaveText('选择校区');
  await expect(emptyOrganizationBack).toHaveCount(0);
  await campuses.getByRole('button', { name: /岳麓校区/ }).click();
  await expect(currentOrganization).toHaveText('岳麓校区');
  await expect(teacherList.getByRole('button', { name: '周老师' })).toBeVisible();
  await expect(teacherList.getByRole('button')).toHaveCount(16);
  // 每往下走一层，路径条就多一段；前面的层级都能点回。
  await expect(breadcrumb.locator('li')).toHaveCount(2);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('岳麓校区');
  // 每一层名单上方都报这一层的人数，根列表也报。
  await expect(rootTeacherCount).toHaveText('共 16 人');
  // 再下一级同样算到底：教学教研部自己两位，加上美术、音乐、素描三个小组共 6 人。
  await expect(departments.getByRole('button', { name: /教学教研部/ })).toContainText('6 人');
  await departments.getByRole('button', { name: /教学教研部/ }).click();
  await expect(currentOrganization).toHaveText('教学教研部');
  await expect(rootTeacherCount).toHaveText('共 2 人');
  await expect(breadcrumb.locator('li')).toHaveCount(3);
  // 名字后面跟着忙闲：没排课的人现在读作「空闲」，不再是空白。
  await expect(teacherList.getByRole('button').first()).toHaveAccessibleName('李老师 空闲');
  await expect.poll(() => teacherList.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await departments.getByRole('button', { name: /美术教研组/ }).click();
  await expect(teacherList.getByRole('button', { name: '许老师' })).toBeVisible();
  await departments.getByRole('button', { name: /素描课程组/ }).click();
  await expect(currentOrganization).toHaveText('素描课程组');
  await expect(teacherList.getByRole('button', { name: '蒋老师' })).toBeVisible();
  // 学校、校区、部门、教研组、课程组五级都在路径条上，最后一段是当前层。
  await expect(breadcrumb.locator('li')).toHaveCount(5);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('素描课程组');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('美术教研组');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('教学教研部');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('岳麓校区');
  // 路径条上的学校一级直接点回校区列表，不用一层层按返回。
  await breadcrumb.getByRole('button', { name: '星禾艺术学校', exact: true }).click();
  await expect(currentOrganization).toHaveText('选择校区');
  await expect(teacherList).toHaveCount(0);
  await campuses.getByRole('button', { name: /岳麓校区/ }).click();
  await teacherList.getByRole('button', { name: /^周老师/ }).click();
  await expect(singleTeacher).toContainText('周老师');

  await teachers.click();
  await preview.getByRole('button', { name: '搜索老师', exact: true }).click();
  const searchPage = preview.getByRole('dialog', { name: '搜索老师', exact: true });
  const search = searchPage.getByRole('textbox', { name: '搜索老师' });
  await expect(search).toBeFocused();
  await search.fill('王老师');
  await expect(searchPage.getByRole('group', { name: '老师名单' }).getByRole('button')).toHaveCount(1);
  const teacherResult = searchPage.getByRole('button', { name: /王老师/ });
  await expect(teacherResult).toContainText('岳麓校区 · 教学教研部');
  await teacherResult.click();
  await expect(searchPage).toHaveCount(0);
  // 多选点人直接进「已选」，不再一个人一个人问角色；角色留到点「确定」时在已选弹窗里设。
  await expect(breadcrumb).toHaveCount(0);
  await expect(teacherList.getByRole('button', { name: /王老师/ })).toBeFocused();
  await expect(teacherList.getByRole('button', { name: /王老师/ })).toHaveAttribute('aria-pressed', 'true');
  await preview.getByRole('button', { name: '搜索老师', exact: true }).click();
  await search.fill('王老师');
  await teacherResult.click();
  await expect(teacherResult).toHaveAttribute('aria-pressed', 'false');
  await expect(searchPage).toBeVisible();
  await teacherResult.click();
  await expect(searchPage).toHaveCount(0);
  await expect(teacherList.getByRole('button', { name: /王老师/ })).toHaveAttribute('aria-pressed', 'true');
  await teacherList.getByRole('button', { name: /李老师/ }).click();
  await preview.getByRole('button', { name: '已选 2 人', exact: true }).click();
  const selectedTeachers = preview.getByRole('dialog', { name: /^已选老师/ });
  const roleSheet = (name: string) => preview.getByRole('dialog', { name, exact: true });
  // 已选里每行默认是「选择角色」+ 下拉箭头，点开才问。
  await expect(selectedTeachers.getByRole('button', { name: /李老师的角色/ })).toHaveText('选择角色');
  await selectedTeachers.getByRole('button', { name: /李老师的角色/ }).click();
  await roleSheet('李老师').getByRole('radio', { name: '主讲', exact: true }).click();
  await expect(selectedTeachers.getByRole('button', { name: /李老师的角色/ })).toHaveText('主讲');
  await selectedTeachers.getByRole('button', { name: /王老师的角色/ }).click();
  await roleSheet('王老师').getByRole('radio', { name: /^暂不设置角色/ }).click();
  await expect(selectedTeachers.getByRole('button', { name: /王老师的角色/ })).toHaveText('暂不设置角色');
  await expect(selectedTeachers.getByRole('button', { name: '移除 王老师' })).toBeVisible();
  await selectedTeachers.getByRole('button', { name: '移除 王老师' }).click();
  await expect(selectedTeachers).toHaveAccessibleName('已选老师（1 人）');
  await selectedTeachers.getByRole('button', { name: '移除 李老师' }).click();
  await expect(selectedTeachers).toHaveCount(0);
  await expect(preview.getByRole('button', { name: '已选 0 人', exact: true })).toBeDisabled();
  await expect(teacherList.getByRole('button', { name: /王老师/ })).toHaveAttribute('aria-pressed', 'false');
  // 选两人但都还没设角色，点「确定」先弹已选让人把角色定完，弹窗里再点确定才提交。
  await teacherList.getByRole('button', { name: /王老师/ }).click();
  await teacherList.getByRole('button', { name: /李老师/ }).click();
  await preview.getByRole('button', { name: '确定', exact: true }).click();
  await expect(selectedTeachers).toBeVisible();
  await expect(selectedTeachers.getByRole('button', { name: /王老师的角色/ })).toHaveText('选择角色');
  await selectedTeachers.getByRole('button', { name: /王老师的角色/ }).click();
  await roleSheet('王老师').getByRole('radio', { name: /^暂不设置角色/ }).click();
  await selectedTeachers.getByRole('button', { name: /李老师的角色/ }).click();
  await roleSheet('李老师').getByRole('radio', { name: '主讲', exact: true }).click();
  await selectedTeachers.getByRole('button', { name: '确定', exact: true }).click();
  await expect(selectedTeachers).toHaveCount(0);
  await expect(teachers).toContainText('已选 2 人');
  await teachers.click();
  await preview.getByRole('button', { name: '已选 2 人', exact: true }).click();
  await selectedTeachers.getByRole('button', { name: '移除 王老师' }).click();
  await selectedTeachers.getByRole('button', { name: '关闭弹层' }).click();
  await preview.getByRole('button', { name: '取消', exact: true }).click();
  await expect(teachers).toContainText('已选 2 人');

  await basics.getByRole('button', { name: /选择校区/ }).click();
  await preview.getByRole('dialog', { name: '选择校区' }).getByText('梅溪湖校区', { exact: true }).click();
  await teachers.click();
  await organization.click();
  await expect(currentOrganization).toHaveText('选择校区');
  await campuses.getByRole('button', { name: /梅溪湖校区/ }).click();
  await expect(currentOrganization).toHaveText('梅溪湖校区');
  await expect(teacherList.getByRole('button', { name: '孙老师' })).toBeVisible();
  await departments.getByRole('button', { name: /艺术培训部/ }).click();
  await expect(teacherList.getByRole('button')).toHaveCount(2);
  await preview.getByRole('button', { name: '搜索老师', exact: true }).click();
  await search.fill('许老师');
  await searchPage.getByRole('button', { name: /许老师/ }).click();
  await expect(currentOrganization).toHaveText('美术教研组');
  await expect(teacherList.getByRole('button', { name: /许老师/ })).toBeFocused();
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('教学教研部');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('岳麓校区');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('选择校区');
  await expect(campuses.getByRole('button', { name: /岳麓校区/ })).toBeVisible();
  await backOrganization.click();
  await expect(organization).toBeVisible();
  await expect(breadcrumb).toHaveCount(0);
  await closeTeacherPicker.click();
  await expect(teachers).toContainText('已选 2 人');

  const week = others.getByRole('button', { name: /选择一周/ });
  await week.click();
  const weekSheet = preview.getByRole('dialog', { name: '选择一周' });
  const currentWeek = weekSheet.getByRole('button', { name: '回到本周', exact: true });
  const yearBar = weekSheet.locator('.calendar-yearbar strong');
  await expect(currentWeek).toHaveCount(0);
  await expect(yearBar).toHaveText('2026年');
  await weekSheet.getByRole('button', { name: '2026-12-09', exact: true }).click();
  await expect(currentWeek).toHaveCount(0);
  await weekSheet.getByRole('button', { name: '2026-12-15', exact: true }).click();
  await expect(currentWeek).toBeVisible();
  await expect(weekSheet.getByRole('button', { pressed: true })).toHaveCount(7);
  await weekSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(week).toContainText('2026-12-14 至 2026-12-20');
  await week.click();
  // 顶部只切年；月份靠上下滚动。
  await weekSheet.getByRole('button', { name: '下一年', exact: true }).click();
  await expect(yearBar).toHaveText('2027年');
  await weekSheet.getByRole('button', { name: '上一年', exact: true }).click();
  await expect(yearBar).toHaveText('2026年');
  await currentWeek.click();
  await expect(yearBar).toHaveText('2026年');
  await expect(currentWeek).toHaveCount(0);
  // 底部只留「确定」，左侧文字标出当前选中的整周；Escape 收起不写回。
  await expect(weekSheet.getByRole('button', { name: '取消', exact: true })).toHaveCount(0);
  await expect(weekSheet.locator('.sheet-actions-note')).toHaveText('2026-12-07 至 2026-12-13');
  await page.keyboard.press('Escape');
  await expect(weekSheet).toHaveCount(0);
  await expect(week).toContainText('2026-12-14 至 2026-12-20');

  const repeat = others.getByRole('button', { name: /重复规则/ });
  await repeat.click();
  const repeatSheet = preview.getByRole('dialog', { name: '设置重复规则', exact: true });
  const repeatModes = repeatSheet.getByRole('group', { name: '排课方式' }).getByRole('button');
  await expect(repeatModes).toHaveCount(3);
  for (const [index, label] of ['只排一次', '按周排课', '自由排课'].entries()) {
    await expect(repeatModes.nth(index)).toHaveText(label);
  }
  await repeatSheet.getByRole('button', { name: '只排一次', exact: true }).click();
  await repeatSheet.getByRole('button', { name: /上课日期/ }).click();
  const dateSheet = preview.getByRole('dialog', { name: '选择上课日期', exact: true });
  // 只排一次是单选：点一天立即生效并收起日历，没有底部确定按钮。
  await expect(dateSheet.locator('.sheet-footer')).toHaveCount(0);
  await dateSheet.getByRole('button', { name: '2026-12-09', exact: true }).click();
  await expect(dateSheet).toHaveCount(0);
  await repeatSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(repeat).toContainText('只排一次');
  await expect(repeat).toContainText('2026-12-09');
  await expect(repeat).toContainText('排课 1 节');
  await repeat.click();
  await repeatSheet.getByRole('button', { name: '按周排课', exact: true }).click();
  await repeatSheet.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(repeat).toContainText('只排一次');
  await expect(repeat).toContainText('2026-12-09');
  await expect(repeat).toContainText('排课 1 节');

  const time = others.getByRole('button', { name: /上课时段/ });
  await time.click();
  const timePresets = preview.getByRole('dialog', { name: '上课时段', exact: true });
  await expect(timePresets.getByRole('radio')).toHaveCount(9);
  await timePresets.getByText('09:30–10:30', { exact: true }).click();
  await expect(time).toContainText('09:30–10:30');
  await expect(time.getByText('60 分钟', { exact: true })).toBeVisible();
  await time.click();
  await expect(timePresets.getByRole('radio', { name: '09:30–10:30', exact: true })).toBeChecked();
  await timePresets.getByRole('radio', { name: '自定义时段', exact: true }).click();
  const timeSheet = preview.getByRole('dialog', { name: '自定义时段', exact: true });
  await expect(timeSheet.getByRole('button', { name: '开始时间 09:30', exact: true })).toBeVisible();
  await timeSheet.getByRole('button', { name: /^开始时间/ }).click();
  await timeSheet.getByRole('option', { name: '08时', exact: true }).click();
  await timeSheet.getByRole('option', { name: '30分', exact: true }).click();
  await timeSheet.getByRole('button', { name: '返回', exact: true }).click();
  await expect(timePresets.getByRole('radio', { name: '09:30–10:30', exact: true })).toBeChecked();
  await timePresets.getByRole('radio', { name: '自定义时段', exact: true }).click();
  await expect(timeSheet.getByRole('button', { name: '开始时间 09:30', exact: true })).toBeVisible();
  await timeSheet.getByRole('button', { name: /^开始时间/ }).click();
  await timeSheet.getByRole('option', { name: '08时', exact: true }).click();
  await timeSheet.getByRole('option', { name: '30分', exact: true }).click();
  // 时长由滚轮给出（左时右分），结束时间自动推导，不接受单独选择。
  await timeSheet.getByRole('button', { name: /^时长/ }).click();
  await timeSheet.getByRole('option', { name: '00时', exact: true }).click();
  await timeSheet.getByRole('option', { name: '50分', exact: true }).click();
  await expect(timeSheet.getByText('09:20', { exact: true })).toBeVisible();
  await expect(timeSheet.getByRole('button', { name: /^结束时间/ })).toHaveCount(0);
  await timeSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(time).toContainText('08:30–09:20');
  await expect(time.getByText('50 分钟', { exact: true })).toBeVisible();
});

test('business filter demo mixes dropdown rows with flat chips', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '筛选' });

  // 简单筛选：不套分类框，两个平铺组直接铺出来，就地选完不用再开一层。
  await entries.getByRole('button', { name: /^筛选（简单）/ }).click();
  const simple = preview.getByRole('dialog', { name: '筛选客户', exact: true });
  await expect(simple.locator('.sheet-choice-section h3')).toHaveText(['客户归属', '客户状态']);
  await expect(simple.locator('.sheet-filter-card')).toHaveCount(0);
  await expect(simple.locator('.base-cell')).toHaveCount(0);
  // 平铺的组标题 16、选项 14，靠字号差分层级。
  await expect(simple.locator('.sheet-choice-section h3').first()).toHaveCSS('font-size', '16px');
  await expect(simple.locator('.sheet-choice-option').first()).toHaveCSS('font-size', '14px');
  await simple.getByRole('button', { name: '关闭弹层', exact: true }).click();

  // 复杂筛选：整屏页（和「选择班级」一样右侧滑入），混搭——上面是下拉行，下面是平铺标签。
  await entries.getByRole('button', { name: /^筛选（复杂）/ }).click();
  const complex = preview.getByRole('main', { name: '筛选客户', exact: true });
  await expect(complex.locator('.sheet-filter-card-title')).toHaveText(['内收选项', '内收+平铺选项', '自定义字段']);
  await expect(complex.locator('.base-cell-label')).toHaveText(['归属人', '所属校区', '跟进顾问']);
  // 下拉行：左边标题和右边值都是 16px。
  const campusRow = complex.locator('.base-cell').filter({ hasText: '所属校区' });
  await expect(campusRow.locator('.base-cell-label')).toHaveCSS('font-size', '16px');
  await expect(campusRow.locator('.sheet-filter-row-placeholder')).toHaveCSS('font-size', '16px');
  // 点开这一行补一次选择，值回填到行尾。
  await campusRow.click();
  const campusSheet = preview.getByRole('dialog', { name: '选择所属校区', exact: true });
  await campusSheet.getByRole('button', { name: '芙蓉校区', exact: true }).click();
  await campusSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(campusRow.locator('.sheet-filter-row-value')).toHaveText('芙蓉校区');
  // 平铺组也能收起：来源默认只露一行标题，点开才铺标签；选过之后标题上挂着条数，收起也看得见。
  const sourceToggle = complex.getByRole('button', { name: /^客户来源/ });
  const sourceChips = complex.getByRole('group', { name: '客户来源' });
  await expect(sourceToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(sourceChips).toBeHidden();
  await sourceToggle.click();
  await expect(sourceToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(sourceChips).toBeVisible();
  await sourceChips.getByRole('button', { name: '地推', exact: true }).click();
  await sourceToggle.click();
  await expect(sourceToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(sourceToggle).toContainText('已选 1 项');
  // 「确定」在整屏页的底部操作区（main 之外），点完滑回去、整页卸载。
  await preview.locator('.product-footer').getByRole('button', { name: '确定', exact: true }).click();
  await expect(complex).toHaveCount(0);
  // 摘要算的是条数：校区的 1 条 + 来源的 1 条。
  await expect(entries.getByRole('button', { name: /^筛选（复杂）/ })).toContainText('已选 2 项条件');
});

test('business class picker works without a course and filters by type', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '校区 / 课程 / 班级 / 教室' });
  const classCell = entries.getByRole('button', { name: /^选择班级/ });
  const courseCell = entries.getByRole('button', { name: /^选择课程/ });
  // 班级选择是整屏页（不是弹层）：页面标题就是「选择班级」。
  const sheet = preview.getByRole('main', { name: '选择班级', exact: true });

  // 班级不再依赖先选课程：课程还空着也能直接开班级页。
  await expect(classCell).toContainText('请选择');
  await expect(courseCell).toContainText('请选择');
  await classCell.click();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toHaveCount(0);

  // 每一行都带班级管理里的那几项：校区、任课老师、课程和容量。一个班只有一位任课老师。
  const row = sheet.getByRole('radio', { name: '漫画创作 · A 班', exact: true });
  // 老师与校区同一行、各带图标；课程和人数在下面一行，人数贴着行尾右对齐。
  await expect(row.locator('.class-detail-meta')).toHaveText('王老师梅溪湖校区');
  await expect(row.locator('.class-detail-item svg')).toHaveCount(2);
  await expect(row.locator('.class-detail-course')).toHaveText('漫画创作');
  await expect(row.locator('.class-detail-count')).toHaveText('7/8');
  // 位置都在 iframe 里一次量完：这一页是从右侧滑进来的，跨框架取盒子会被 iframe 边界裁掉，
  // 行宽就跟着动画飘；frame 内的 getBoundingClientRect 只比相对关系，滑到哪都不影响。
  const boxes = await row.evaluate(el => {
    const read = (box: DOMRect) => ({ x: box.x, y: box.y, width: box.width, height: box.height, right: box.right });
    const rect = (selector: string) => {
      const node = el.querySelector(selector);
      return node ? read(node.getBoundingClientRect()) : null;
    };
    return {
      row: read(el.getBoundingClientRect()),
      title: rect('.class-picker-row-title'),
      check: rect('.class-picker-row-check'),
      count: rect('.class-detail-count'),
      paddingRight: parseFloat(getComputedStyle(el).paddingRight),
    };
  });
  const { title, check, count, paddingRight } = boxes;
  expect(check!.x).toBeGreaterThan(title!.x + title!.width - 1);
  expect(Math.abs((check!.y + check!.height / 2) - (title!.y + title!.height / 2))).toBeLessThan(1.5);
  // 容量排到行尾：右边缘与行右内边距齐平，不跟着文字长度浮动。
  expect(Math.round(boxes.row.right - count!.right)).toBe(Math.round(paddingRight));
  await expect(row).toContainText('王老师');
  await expect(row).toContainText('漫画创作');

  // 搜索走整页搜索，点开后输入即筛，取消回到原层；校区在列表上方单独一个下拉。
  await expect(sheet.getByRole('button', { name: '全部校区', exact: true })).toBeVisible();
  await preview.getByRole('button', { name: '搜索班级', exact: true }).click();
  const searchDialog = preview.getByRole('dialog', { name: '搜索班级', exact: true });
  await searchDialog.getByRole('textbox', { name: '搜索班级', exact: true }).fill('钢琴');
  await expect(searchDialog.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();
  await searchDialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: '漫画创作 · A 班', exact: true })).toBeVisible();

  // 搜索行右侧的筛选：只有图标（和弹层里的班级筛选同一套），班级状态单选、默认「不含结业班级」；班级类型多选、默认「全部」。
  const filter = preview.getByRole('button', { name: '筛选班级', exact: true });
  await expect(filter).toHaveText('');
  await filter.click();
  // 筛选班级是整屏页（和选人一样右侧滑入），标题就是页面名；重置 / 确定在底部操作区，不在 main 里面。
  const filterSheet = preview.getByRole('main', { name: '筛选班级', exact: true });
  const filterFooter = preview.locator('.filter-page > .product-footer');
  const confirmFilter = () => filterFooter.getByRole('button', { name: '确定', exact: true }).click();
  const resetFilter = () => filterFooter.getByRole('button', { name: '重置', exact: true }).click();
  // 每组都带标题，标签组的规格与「重复规则」弹层一致。
  await expect(filterSheet.getByText('班级状态', { exact: true })).toBeVisible();
  await expect(filterSheet.getByText('班级类型', { exact: true })).toBeVisible();
  const statuses = filterSheet.getByRole('group', { name: '班级状态' }).getByRole('button');
  await expect(statuses).toHaveText(['不含结业班级', '含结业班级']);
  await expect(statuses.first()).toHaveAttribute('aria-pressed', 'true');
  const typesGroup = filterSheet.getByRole('group', { name: '班级类型' });
  const types = typesGroup.getByRole('button');
  await expect(types).toHaveText(['全部', '常规班级', '补课班级', '试听班级']);
  await expect(types.first()).toHaveAttribute('aria-pressed', 'true');
  // 班级类型的标签都是四个字，改成一行两个（两列）：四项排成 2×2，每项单行不折行。
  await expect(typesGroup).toHaveAttribute('data-columns', '2');
  await expect(typesGroup).toHaveCSS('gap', '10px');
  const typeLayout = await typesGroup.evaluate(group => {
    const items = [...group.querySelectorAll<HTMLElement>('.sheet-choice-option')].map(node => {
      const rect = node.getBoundingClientRect();
      const label = node.textContent ?? '';
      const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
      return {
        label,
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: rect.width,
        height: rect.height,
        lineHeight,
      };
    });
    return { items, width: group.getBoundingClientRect().width };
  });
  expect(typeLayout.items).toHaveLength(4);
  // 第一行：全部 + 常规班级；第二行：补课班级 + 试听班级。
  expect(typeLayout.items[0].top).toBe(typeLayout.items[1].top);
  expect(typeLayout.items[2].top).toBe(typeLayout.items[3].top);
  expect(typeLayout.items[2].top).toBeGreaterThan(typeLayout.items[0].top);
  expect(typeLayout.items[0].left).toBe(typeLayout.items[2].left);
  expect(typeLayout.items[1].left).toBe(typeLayout.items[3].left);
  for (const item of typeLayout.items) {
    // 两列等宽，每项文字一行放得下（高度就是选项自身 40px，没有被文字撑高成两行）。
    expect(item.width).toBeCloseTo((typeLayout.width - 10) / 2, 1);
    expect(item.height).toBeCloseTo(40, 1);
  }
  // 选具体类型会取消「全部」，且可以多选。
  await types.nth(2).click();
  await expect(types.first()).toHaveAttribute('aria-pressed', 'false');
  await types.nth(1).click();
  await expect(types.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(types.nth(1)).toHaveAttribute('aria-pressed', 'true');
  // 再点「全部」把所有具体类型清掉。
  await types.first().click();
  await expect(types.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await expect(types.nth(2)).toHaveAttribute('aria-pressed', 'false');
  // 只留「补课班级」再应用。
  await types.nth(2).click();
  await confirmFilter();
  await expect(filterSheet).toHaveCount(0);
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · A 班', exact: true })).toHaveCount(0);
  await expect(filter).toHaveAttribute('data-active', 'true');

  // 切到「含结业班级」+「全部」能看到结业班，重置回到默认（不含结业 / 全部）。
  await filter.click();
  await statuses.nth(1).click();
  await types.first().click();
  await confirmFilter();
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toBeVisible();
  await filter.click();
  await resetFilter();
  await expect(statuses.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(types.first()).toHaveAttribute('aria-pressed', 'true');
  await confirmFilter();
  await expect(filter).not.toHaveAttribute('data-active');
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toHaveCount(0);

  // 授课形式：按几个人一起上课分，单选，和班级类型是两回事。
  await filter.click();
  await expect(filterSheet.getByText('基础', { exact: true })).toBeVisible();
  const forms = filterSheet.getByRole('group', { name: '授课形式' }).getByRole('button');
  await expect(forms).toHaveText(['全部', '一对一', '一对多', '集体班']);
  await expect(forms.first()).toHaveAttribute('aria-pressed', 'true');
  await forms.nth(1).click();
  await expect(forms.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(forms.first()).toHaveAttribute('aria-pressed', 'false');
  await confirmFilter();
  await expect(sheet.getByRole('radio', { name: '素描基础 · 冲刺班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '素描基础 · A 班', exact: true })).toHaveCount(0);
  await filter.click();
  await resetFilter();
  await confirmFilter();

  // 任课老师是下拉选择、可多选：这一行点开的是「选择老师」整屏页（和排课表单、查忙闲同一个），
  // 不是为筛选再造一层弹层；点「确定」才写回筛选草稿，筛选页停在下面等着。
  await filter.click();
  const teacherRow = filterSheet.getByRole('button', { name: /^任课老师/ });
  await expect(teacherRow).toContainText('全部老师');
  await teacherRow.click();
  const teacherPage = preview.getByRole('main', { name: '选择老师', exact: true });
  await expect(teacherPage).toBeVisible();
  // 筛选页还开着，两层各有自己的「确定」，按老师页那一层取。
  const teacherFooter = preview.locator('.class-picker-teacher-layer .student-picker-footer');
  const teacherOption = (name: string) => teacherPage.getByRole('group', { name: '老师名单' })
    .getByRole('button', { name, exact: true });
  // 筛选里的「选择老师」和排课表单、查忙闲是同一份全校架构：能看到「组织架构」入口，名单也是全校那批人。
  await expect(teacherPage.getByRole('button', { name: '组织架构', exact: true })).toBeVisible();
  const teacherList = teacherPage.getByRole('group', { name: '老师名单' });
  for (const name of ['陈老师', '李老师', '王老师', '周老师']) {
    await expect(teacherList.getByRole('button', { name, exact: true })).toBeAttached();
  }
  // 点一下只切勾选、页面不关，可以连着挑几位。
  await teacherOption('陈老师').click();
  await teacherOption('周老师').click();
  await expect(teacherPage).toBeVisible();
  await expect(teacherOption('陈老师')).toHaveAttribute('aria-pressed', 'true');
  await expect(teacherOption('周老师')).toHaveAttribute('aria-pressed', 'true');
  await expect(teacherFooter).toContainText('已选 2 人');
  await expect(teacherFooter.getByRole('button', { name: '全部老师', exact: true })).toBeVisible();
  await teacherFooter.getByRole('button', { name: '确定', exact: true }).click();
  await expect(teacherPage).toHaveCount(0);
  // 回到筛选页，老师页挑的人写进筛选项；多位不铺开念名字，只报第一位 + 「等 N 位」。
  await expect(teacherRow).toContainText('陈老师 等 2 位');
  await confirmFilter();
  // 命中其中任意一位就留下：陈老师的钢琴启蒙、周老师的阅读写作还在，李老师的少儿水彩被筛掉。
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · A 班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '阅读写作 · B 班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '少儿水彩 · A 班', exact: true })).toHaveCount(0);
  // 重置把老师这一项也清掉。
  await filter.click();
  await resetFilter();
  await expect(teacherRow).toContainText('全部老师');
  await confirmFilter();
  await expect(sheet.getByRole('radio', { name: '少儿水彩 · A 班', exact: true })).toBeVisible();

  // 课程维度收在下面那张线框卡里：每一维各自收起，点标题才铺开标签。
  // 标题上会挂「已选 N 项」，所以按名字开头匹配，不用 exact。
  await filter.click();
  await expect(filterSheet.getByText('课程维度', { exact: true })).toBeVisible();
  const yearToggle = filterSheet.getByRole('button', { name: /^年份/ });
  const yearChips = filterSheet.getByRole('group', { name: '年份' });
  await expect(yearToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(yearChips).toBeHidden();
  await yearToggle.click();
  await expect(yearToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(yearChips).toBeVisible();
  // 选了就记在标题上，收起也看得到「已选 1 项」。
  await yearChips.getByRole('button', { name: '2026', exact: true }).click();
  await yearToggle.click();
  await expect(yearToggle).toContainText('已选 1 项');
  await confirmFilter();
  // 演示数据里 2026 的课只有少儿水彩与素描基础，别的班级被筛掉。
  await expect(sheet.getByRole('radio', { name: '少儿水彩 · A 班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toHaveCount(0);
  await filter.click();
  // 已经筛过的维度一进来就是摊开的，条件在哪一眼能看到。
  await expect(yearToggle).toHaveAttribute('aria-expanded', 'true');
  await resetFilter();
  await expect(yearToggle).toHaveAttribute('aria-expanded', 'false');
  await confirmFilter();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();

  // 选中班级后回填课程；换课程把不匹配的班级清掉。
  await sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(classCell).toContainText('钢琴启蒙 · 补课班');
  await expect(courseCell).toContainText('钢琴启蒙');
  await courseCell.click();
  await preview.getByRole('dialog', { name: '选择课程', exact: true }).getByText('创意手工', { exact: true }).click();
  await expect(classCell).toContainText('请选择');
});

test('business room picker supports multi-select with a selected list', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '校区 / 课程 / 班级 / 教室' });
  const cell = entries.getByRole('button', { name: /^选择教室（多选）/ });
  const sheet = preview.getByRole('dialog', { name: '选择教室', exact: true });
  await expect(cell).toContainText('已选 2 间');

  // 多选不挑校区：一次列出全部教室，已选的两间是勾上的。
  await cell.click();
  const list = sheet.getByRole('group', { name: '选择教室' });
  await expect(list.getByRole('button')).toHaveCount(7);
  await expect(sheet.getByText(/班级所在校区/)).toHaveCount(0);
  await expect(list.getByRole('button', { name: '美术1教室', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(list.getByRole('button', { name: '钢琴室', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(list.getByRole('button', { name: '阅览室', exact: true })).toHaveAttribute('aria-pressed', 'false');

  // 点一下只切勾选，弹层不关；底部计数据此变化。
  await list.getByRole('button', { name: '阅览室', exact: true }).click();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: /已选 3 间/ })).toBeVisible();

  // 先量一下选择列表的行规格，等下和已选列表比。
  const pickRow = await list.getByRole('button').first().evaluate(el => ({
    height: el.getBoundingClientRect().height,
    font: getComputedStyle(el).fontSize,
  }));

  // 点「已选 3 间」看已选列表：行规格与选择列表一致，右侧是移除。
  await sheet.getByRole('button', { name: /已选 3 间/ }).click();
  // 标题里的数量会随删除变化，用正则匹配。
  const selected = preview.getByRole('dialog', { name: /已选教室/ });
  await expect(selected).toBeVisible();
  const selectedRows = selected.locator('.sheet-selection-option');
  await expect(selectedRows).toHaveCount(3);
  const selectedRow = await selectedRows.first().evaluate(el => ({
    height: el.getBoundingClientRect().height,
    font: getComputedStyle(el).fontSize,
  }));
  expect(selectedRow).toEqual(pickRow);
  await expect(selected.getByRole('button', { name: '移除 阅览室', exact: true })).toBeVisible();

  // 移除一行，已选与底部计数同步；删空时已选列表自己收起。
  await selected.getByRole('button', { name: '移除 阅览室', exact: true }).click();
  await expect(selectedRows).toHaveCount(2);
  await expect(selected).toContainText('已选教室（2 间）');
  await selected.getByRole('button', { name: '移除 美术1教室', exact: true }).click();
  await selected.getByRole('button', { name: '移除 钢琴室', exact: true }).click();
  await expect(selected).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /已选 0 间/ })).toBeVisible();

  await sheet.getByRole('button', { name: '完成', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  // 全删完就回到未选态。
  await expect(cell).toContainText('请选择');
});

test('business course picker filters by six dimensions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '校区 / 课程 / 班级 / 教室' });
  const courseCell = entries.getByRole('button', { name: /^选择课程/ });
  const sheet = preview.getByRole('dialog', { name: '选择课程', exact: true });
  await courseCell.click();
  await expect(sheet.getByRole('radio')).toHaveCount(15);
  await expect(sheet.getByRole('button', { name: '全部校区', exact: true })).toBeVisible();

  // 搜索框右侧的筛选入口（只有图标），与班级弹层同一个规格。
  const trigger = sheet.getByRole('button', { name: '筛选课程', exact: true });
  await expect(trigger).not.toContainText('筛选');
  await trigger.click();
  const filterSheet = preview.getByRole('dialog', { name: '筛选课程', exact: true });
  const group = (label: string) => filterSheet.getByRole('group', { name: label, exact: true });
  const years = group('年份').getByRole('button');
  const terms = group('期段').getByRole('button');
  const apply = () => filterSheet.getByRole('button', { name: '确定', exact: true }).click();
  // 列表项的可访问名在单选控件上，文本内容在子节点里，按名字断言更稳。
  const expectCourses = async (names: string[]) => {
    await expect(sheet.getByRole('radio')).toHaveCount(names.length);
    for (const name of names) await expect(sheet.getByRole('radio', { name, exact: true })).toBeVisible();
  };
  const reset = () => filterSheet.getByRole('button', { name: '重置', exact: true }).click();
  const chip = (label: string, name: string) => group(label).getByRole('button', { name, exact: true });
  const allOption = (label: string) => chip(label, '全部');

  // 六个维度各一组，每组首项「全部」且默认选中。
  for (const label of ['年份', '期段', '年级', '科目', '类型', '班型']) {
    await expect(group(label)).toBeVisible();
    await expect(allOption(label)).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(years).toHaveText(['全部', '2021', '2022', '2023', '2024', '2025', '2026']);
  await expect(group('班型').getByRole('button')).toHaveText(['全部', '常规', 'VIP', '常规班']);
  // 已停用的期段照常展示，但点不动。「已停用」是单独的小字，可访问名里会断开。
  await expect(terms).toHaveText(['全部', '寒', '春', '暑已停用', '秋', '临时新增', 'VTP']);
  await expect(group('期段').getByRole('button', { name: /暑/ })).toBeDisabled();

  // 选具体值会取消「全部」，列表收窄到那年有课的课程。
  await chip('年份', '2026').click();
  await expect(allOption('年份')).toHaveAttribute('aria-pressed', 'false');
  await apply();
  await expect(filterSheet).toHaveCount(0);
  await expectCourses(['少儿水彩', '素描基础']);
  await expect(trigger).toHaveAttribute('data-active', 'true');

  // 同一维度多选取并集：思维（阅读写作）+ 情商（钢琴启蒙）。
  await trigger.click();
  await reset();
  await chip('科目', '思维').click();
  await chip('科目', '情商').click();
  await apply();
  await expectCourses(['阅读写作', '钢琴启蒙']);

  // 维度之间取交集：2026 年的课里，没有一门是「思维」或「情商」。
  await trigger.click();
  await chip('年份', '2026').click();
  await apply();
  await expect(sheet.getByRole('radio')).toHaveCount(0);

  // 选到没有课程的年份也给出同一句空结果文案。
  await trigger.click();
  await reset();
  await chip('年份', '2021').click();
  await apply();
  await expect(sheet.getByText('没有符合筛选条件的课程', { exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio')).toHaveCount(0);

  // 重置后每组都回「全部」，列表回全量，入口也不再高亮。
  await trigger.click();
  await reset();
  for (const label of ['年份', '期段', '年级', '科目', '类型', '班型']) {
    await expect(allOption(label)).toHaveAttribute('aria-pressed', 'true');
  }
  await apply();
  await expect(sheet.getByRole('radio')).toHaveCount(15);
  await expect(trigger).not.toHaveAttribute('data-active');

  // 点「全部」也能单独清掉这一维；再取消具体值时自动回「全部」。
  await trigger.click();
  await chip('年份', '2025').click();
  await allOption('年份').click();
  await expect(chip('年份', '2025')).toHaveAttribute('aria-pressed', 'false');
  await expect(allOption('年份')).toHaveAttribute('aria-pressed', 'true');

  // 筛选生效时仍然可以直接选课。
  await chip('年份', '2025').click();
  await apply();
  await sheet.getByRole('radio', { name: '阅读写作', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(courseCell).toContainText('阅读写作');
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

test('business display mode uses the shared sheet and keeps the wheel title', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const cell = preview.getByRole('group', { name: '其他' }).getByRole('button', { name: /^课表显示方式/ });
  await expect(cell).toContainText('按时段');
  await cell.click();
  const sheet = preview.getByRole('dialog', { name: '课表显示方式', exact: true });
  // 「展示方式」这行组标题只留给读屏，平铺选项直接跟在弹层标题下。
  await expect(sheet.locator('.sheet-choice-section h3')).toHaveClass(/sr-only/);
  await sheet.locator('.sheet-choice-grid').getByRole('button', { name: '按时间范围', exact: true }).click();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(3);
  await sheet.getByRole('button', { name: '添加范围', exact: true }).click();
  await sheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(cell).toContainText('按时间范围 · 4 段');
  // 重开沿用已应用的值；滚轮单独弹一层，标题留着。
  await cell.click();
  await expect(sheet.locator('.schedule-range-row')).toHaveCount(4);
  await sheet.getByRole('button', { name: /第 1 段时间范围 08:00–12:00/ }).click();
  const picker = preview.getByRole('dialog', { name: '选择时间范围', exact: true });
  await expect(picker.locator('.sheet-heading')).toContainText('选择时间范围');
  await expect(picker.locator('.wheel-picker-column')).toHaveCount(4);
});

test('business image preview uses fixed dark canvas, swipe and delete confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const theme of ['light', 'dark']) {
    await page.goto(`/#/?component=business-components&theme=${theme}`);
    const preview = page.frameLocator('iframe');
    const cell = preview.getByRole('group', { name: '其他' }).getByRole('button', { name: /^图片预览/ });
    await expect(cell).toContainText('8 张');
    await cell.click();
    await expect(preview.locator('.case-preview-counter')).toHaveText('2/8');
    // 借用暗黑模式的深色表面并局部固定：切主题背景不变。
    await expect(preview.locator('.case-preview-page')).toHaveCSS('background-color', 'rgb(23, 23, 26)');
    if (theme === 'light') {
      await expect(preview.locator('.case-preview-toolbar')).toHaveCSS('height', '56px');
      await expect(preview.getByRole('toolbar', { name: '图片工具栏' }).getByRole('button')).toHaveText(['下载图片']);
      // 左右滑动而不是箭头，滚动轨道带动导航计数。
      await expect(preview.locator('.case-preview-step')).toHaveCount(0);
      const track = preview.locator('.case-preview-track');
      await track.evaluate(el => el.scrollTo({ left: 740, behavior: 'instant' }));
      await expect(preview.locator('.case-preview-counter')).toHaveText('3/8');
      await track.evaluate(el => el.scrollTo({ left: 370, behavior: 'instant' }));
      await expect(preview.locator('.case-preview-counter')).toHaveText('2/8');
      // 删除要二次确认，确认后总数减一。
      await preview.getByRole('button', { name: '删除图片', exact: true }).click();
      const confirm = preview.getByRole('dialog', { name: '删除图片', exact: true });
      await expect(confirm).toContainText('确定删除第 2 张图片吗');
      await confirm.getByRole('button', { name: '确定', exact: true }).click();
      await expect(preview.locator('.case-preview-counter')).toHaveText('2/7');
      await preview.getByRole('button', { name: '下载图片', exact: true }).click();
      await expect(preview.getByText('图片已下载')).toBeVisible();
      await preview.getByRole('button', { name: '返回', exact: true }).click();
      await expect(cell).toBeVisible();
    }
  }
});

test('roll call page config fills demo lesson materials and keeps 24px thumbnails', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await preview.getByRole('button', { name: '周', exact: true }).click();
  await preview.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await preview.locator('.schedule-detail-page').getByRole('button', { name: '点名', exact: true }).click();
  const meta = preview.locator('.rollcall-page .rollcall-lesson-meta');
  // 开关默认关闭、排课里也没填过资料：点名页这块整块不显示（不显示四个「-」占位），
  // 底下仍留着的排课详情页保留空状态（四个「-」）。
  await expect(meta).toHaveCount(0);
  const detailMeta = preview.locator('.schedule-detail-page .rollcall-lesson-meta');
  await expect(detailMeta.locator('.rollcall-lesson-meta-value[data-empty]')).toHaveText(['-', '-', '-', '-']);

  // 右侧页面配置（点名 v1）里打开开关，四项自动填入演示资料。
  const config = page.getByRole('region', { name: '页面配置' });
  const toggle = config.getByRole('switch', { name: '默认填入资料' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(meta).toContainText('学习户外风景取景构图');
  await expect(meta).toContainText('04 风景写生与光影层次：①风景写生构图');
  await expect(meta.locator('.rollcall-lesson-meta-more')).toHaveText(['+4', '+4']);
  await expect(meta.locator('.rollcall-lesson-meta-photo-btn img').first()).toHaveCSS('width', '24px');
  await expect(meta.locator('.rollcall-lesson-meta-photo-btn img').first()).toHaveCSS('height', '24px');
  await expect(meta.locator('.rollcall-lesson-meta-file-btn').first()).toHaveCSS('width', '24px');
  await expect(meta.locator('.rollcall-lesson-meta-file-icon').first()).toHaveCSS('height', '24px');

  // 备注与课件同源：第 4 章的 6 个课件，照片是 5 个头像。
  // 详情页也在栈底、同样带出演示资料，限定在点名页自己的资料块里点开课件弹层。
  await meta.getByRole('button', { name: '查看全部课件', exact: true }).click();
  const courseware = preview.getByRole('dialog', { name: /上课课件/ });
  await expect(courseware.locator('.rollcall-courseware-sheet-icon')).toHaveCount(6);
  await expect(courseware).toContainText('第4章-风景写生构图.pptx');
  await page.keyboard.press('Escape');

  await toggle.click();
  await expect(meta).toHaveCount(0);
  await expect(detailMeta.locator('.rollcall-lesson-meta-value[data-empty]')).toHaveText(['-', '-', '-', '-']);

  // 开关同时控制详情页：回到排课详情，打开开关详情页也显示这份演示资料，关闭回到空状态。
  await preview.getByRole('button', { name: '返回课表', exact: true }).click();
  const detail = preview.locator('.schedule-detail-page');
  await expect(detail).toBeVisible();
  await toggle.click();
  await expect(detailMeta).toContainText('学习户外风景取景构图');
  await expect(detailMeta.locator('.rollcall-lesson-meta-value[data-empty]')).toHaveCount(0);
  await toggle.click();
  await expect(detailMeta.locator('.rollcall-lesson-meta-value[data-empty]')).toHaveText(['-', '-', '-', '-']);
});

test('roll call page config switches between roll call v1 and v2 for the fixed charge checkbox style', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('button', { name: '工作台', exact: true }).click();
  await preview.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await preview.getByRole('button', { name: '周', exact: true }).click();
  await preview.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await preview.locator('.schedule-detail-page').getByRole('button', { name: '点名', exact: true }).click();
  const rollCall = preview.locator('.rollcall-page');
  const config = page.getByRole('region', { name: '页面配置' });
  const version = config.getByRole('combobox', { name: '页面版本', exact: true });
  // 点名版本在页面配置里切换（点名 v1 / 点名 v2），不再有单独的「课消勾选样式」开关。
  await expect(config.getByRole('switch', { name: '课消勾选样式' })).toHaveCount(0);
  await expect(version.locator('option')).toHaveText(['点名 v1', '点名 v2']);
  const rowCharge = rollCall.locator('.rollcall-row-charge').first();
  const headCharge = rollCall.locator('.rollcall-select-charge');
  const name = rollCall.locator('.rollcall-name').first();
  // 默认点名 v2：固定课消的行内勾选是带边框的单元格（高 26px、圆角 var(--radius-sm) 4px、左边文字左右各 12px、竖分隔线、右边 16px 纯勾）；
  // 表头「课消」不做这个单元格，保持「课消」文字 + 4px 间距 + 16px 纯勾的整体控件。
  await expect(version).toHaveValue('v2');
  await expect(rollCall).toHaveClass(/is-charge-check/);
  await expect(rowCharge).toHaveClass(/ssx-checkbox--check/);
  await expect(rowCharge).toHaveClass(/is-check/);
  await expect(rowCharge).toHaveCSS('height', '26px');
  await expect(rowCharge).toHaveCSS('min-height', '26px');
  await expect(rowCharge).toHaveCSS('border-top-width', '0px');
  await expect(rowCharge).toHaveCSS('box-shadow', 'rgb(229, 230, 235) 0px 0px 0px 1px inset');
  await expect(rowCharge).toHaveCSS('border-radius', '4px');
  await expect(rowCharge).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveText('不课消');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('font-size', '14px');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('line-height', '24px');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(201, 205, 212)');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('width', '25px');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('border-left-width', '0px');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('box-shadow', 'rgb(242, 243, 245) 1px 0px 0px 0px inset');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('color', 'rgb(201, 205, 212)');
  await expect(rowCharge.locator('.ssx-checkbox-check')).toHaveCSS('width', '16px');
  await expect(rowCharge.locator('.ssx-checkbox-check')).toHaveCSS('height', '16px');
  // 在 iframe 内部同一坐标系里量相对距离（主页面里的预览可能缩放/移动，跨帧坐标不能直接比）。
  const metrics = await rollCall.evaluate(el => {
    const rect = (selector: string) => (el.querySelector(selector) as HTMLElement).getBoundingClientRect();
    const cellRect = rect('.rollcall-row-charge');
    const labelRect = rect('.rollcall-row-charge .ssx-checkbox-label');
    const markRect = rect('.rollcall-row-charge .ssx-checkbox-mark');
    const checkRect = rect('.rollcall-row-charge .ssx-checkbox-check');
    return {
      cellWidth: cellRect.width,
      cellHeight: cellRect.height,
      labelWidth: labelRect.width,
      labelLeft: labelRect.left - cellRect.left,
      labelToDivider: markRect.left - labelRect.right,
      markWidth: markRect.width,
      markHeight: markRect.height,
      checkWidth: checkRect.width,
      checkHeight: checkRect.height,
      checkTop: checkRect.top - cellRect.top,
      checkBottom: cellRect.bottom - checkRect.bottom,
      checkToLine: checkRect.left - markRect.left - 1,
      checkToRight: markRect.right - checkRect.right,
    };
  });
  // 单元格宽度随文字内容：文字左右各留 8px，右侧勾区 25px（竖线 1px + 4 + 16 + 4），高 26px。
  expect(metrics.cellHeight).toBeCloseTo(26, 1);
  expect(metrics.labelLeft).toBeCloseTo(8, 1);
  expect(metrics.labelToDivider).toBeCloseTo(8, 1);
  expect(metrics.cellWidth).toBeCloseTo(metrics.labelWidth + 16 + 25, 1);
  expect(metrics.markWidth).toBeCloseTo(25, 1);
  expect(metrics.markHeight).toBeCloseTo(26, 1);
  // 16px 纯勾在 26px 高里垂直居中（距上、下边框各 5px），在右侧 25px 勾区（竖线 1px + 4 + 16 + 4）里水平居中。
  expect(metrics.checkWidth).toBeCloseTo(16, 1);
  expect(metrics.checkHeight).toBeCloseTo(16, 1);
  expect(metrics.checkTop).toBeCloseTo(5, 1);
  expect(metrics.checkBottom).toBeCloseTo(5, 1);
  expect(metrics.checkToLine).toBeCloseTo(4, 1);
  expect(metrics.checkToRight).toBeCloseTo(4, 1);
  // 点名 v2 的课消摘要（「1 课程」等，含「跨」标签与箭头）留在右侧计费列、课消勾选单元格下面，靠右对齐；
  // 左侧信息区回到 姓名 → 标签 / 备注，不再放摘要，右侧计费列是 勾选单元格 → 摘要 两行。
  const fixedLayout = await rollCall.evaluate(el => {
    const rows = [...el.querySelectorAll('.rollcall-row')];
    const collect = (row: Element) => {
      const info = row.querySelector('.rollcall-student-info')!;
      const billing = row.querySelector('.rollcall-billing')!;
      const rect = (selector: string) => {
        const target = row.querySelector(selector);
        if (!target) return null;
        const box = target.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width, height: box.height };
      };
      const button = row.querySelector('.rollcall-billing .rollcall-course-btn') as HTMLElement;
      const rowBox = row.getBoundingClientRect();
      return {
        row: { top: rowBox.top, bottom: rowBox.bottom },
        infoKids: [...info.children].map(child => child.className),
        // Base UI 的 Checkbox 会多渲染一个隐藏 input，这里只统计可见子元素（勾选单元格 / 编辑单元格 + 摘要）。
        billingKids: [...billing.children].filter(child => child.tagName !== 'INPUT').map(child => child.className),
        name: rect('.rollcall-name-row')!,
        nameText: rect('.rollcall-name')!,
        avatar: rect('.rollcall-avatar')!,
        select: rect('.rollcall-select')!,
        tags: rect('.rollcall-student-meta-tags'),
        cell: rect('.rollcall-row-charge')!,
        summary: rect('.rollcall-billing-summary')!,
        button: rect('.rollcall-billing .rollcall-course-btn')!,
        billing: rect('.rollcall-billing')!,
        summaryText: row.querySelector('.rollcall-billing-summary')!.textContent,
        after: getComputedStyle(button, '::after').content,
      };
    };
    return { withTag: collect(rows[0]), withoutTag: collect(rows.find(row => !row.querySelector('.rollcall-student-meta-tags'))!) };
  });
  expect(fixedLayout.withTag.infoKids.slice(0, 2)).toEqual(['rollcall-name-row', 'rollcall-student-meta-tags']);
  expect(fixedLayout.withTag.infoKids).not.toContain('rollcall-billing-summary');
  expect(fixedLayout.withoutTag.infoKids).toEqual(['rollcall-name-row']);
  expect(fixedLayout.withTag.billingKids[0]).toMatch(/rollcall-row-charge/);
  expect(fixedLayout.withTag.billingKids[1]).toBe('rollcall-billing-summary');
  expect(fixedLayout.withTag.summaryText).toContain('1 课程');
  // 右侧 26px 高的单元格和姓名行顶部对齐；摘要排在单元格下方、中间留 4px 间距，占满剩余高度（至少 20px 文字行）、
  // 一直延伸到行底（下面空白也是它的点击热区），和单元格同列宽、右缘对齐。
  // 右侧计费列整列撑满整行：单元格上面的空白归课消勾选，摘要下面的空白归课程选择。
  expect(fixedLayout.withTag.cell.top).toBeCloseTo(fixedLayout.withTag.name.top, 1);
  expect(fixedLayout.withTag.cell.height).toBeCloseTo(26, 1);
  expect(fixedLayout.withTag.billing.top).toBeCloseTo(fixedLayout.withTag.row.top, 1);
  expect(fixedLayout.withTag.billing.bottom).toBeCloseTo(fixedLayout.withTag.row.bottom, 1);
  expect(fixedLayout.withTag.cell.top - fixedLayout.withTag.billing.top).toBeCloseTo(12, 1);
  // 姓名下面有标签时整行顶对齐；姓名下面没有标签 / 备注时，姓名与左侧 48px 头像、出勤勾垂直居中。
  const centerOf = (box: { top: number; height: number }) => box.top + box.height / 2;
  expect(centerOf(fixedLayout.withTag.nameText)).toBeLessThan(centerOf(fixedLayout.withTag.avatar));
  expect(centerOf(fixedLayout.withoutTag.nameText)).toBeCloseTo(centerOf(fixedLayout.withoutTag.avatar), 1);
  expect(centerOf(fixedLayout.withoutTag.nameText)).toBeCloseTo(centerOf(fixedLayout.withoutTag.select), 1);
  expect(fixedLayout.withTag.avatar.width).toBeCloseTo(48, 1);
  expect(fixedLayout.withTag.avatar.height).toBeCloseTo(48, 1);
  expect(fixedLayout.withTag.summary.top - fixedLayout.withTag.cell.bottom).toBeCloseTo(4, 1);
  expect(fixedLayout.withTag.summary.height).toBeGreaterThanOrEqual(32);
  expect(fixedLayout.withTag.summary.bottom).toBeCloseTo(fixedLayout.withTag.row.bottom, 1);
  expect(fixedLayout.withTag.summary.right).toBeCloseTo(fixedLayout.withTag.cell.right, 1);
  expect(fixedLayout.withTag.cell.right).toBeCloseTo(fixedLayout.withTag.billing.right, 1);
  expect(fixedLayout.withTag.cell.left).toBeGreaterThanOrEqual(fixedLayout.withTag.billing.left - 0.5);
  expect(fixedLayout.withTag.summary.right).toBeLessThanOrEqual(fixedLayout.withTag.billing.right + 0.5);
  // 点名 v2 下摘要：按钮铺满右侧计费列的整宽（和上方课消单元格同宽）、保持 20px 行高（文字和右侧箭头垂直居中对齐），
  // 贴在上方单元格下沿；摘要容器的剩余高度（文字下面空白）由摘要区域承接点击——点摘要右侧空白 / 下方空白也打开计费弹层，
  // 不会落到整行出勤热区或上方课消勾选上；点姓名仍切换出勤。
  expect(fixedLayout.withTag.button.width).toBeCloseTo(fixedLayout.withTag.billing.width, 1);
  expect(fixedLayout.withTag.button.height).toBeCloseTo(20, 1);
  expect(fixedLayout.withTag.button.top).toBeCloseTo(fixedLayout.withTag.summary.top, 1);
  expect(fixedLayout.withTag.button.top).toBeGreaterThanOrEqual(fixedLayout.withTag.cell.bottom - 0.5);
  expect(fixedLayout.withTag.button.right).toBeLessThanOrEqual(fixedLayout.withTag.billing.right + 0.5);
  expect(fixedLayout.withTag.after).toBe('none');
  // 摘要文字和右侧箭头垂直居中对齐（中心线一致）。
  const summaryAlign = await rollCall.evaluate(el => {
    const row = el.querySelector('.rollcall-row')!;
    const center = (selector: string) => {
      const node = row.querySelector(selector) as HTMLElement;
      const box = node.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    return { text: center('.rollcall-billing-summary .rollcall-course-summary'), arrow: center('.rollcall-billing-summary .rollcall-charge-icon') };
  });
  expect(summaryAlign.text).toBeCloseTo(summaryAlign.arrow, 1);
  const chenRow = rollCall.locator('.rollcall-row').filter({ hasText: '陈嘉' }).first();
  const chenSummaryBtn = chenRow.locator('.rollcall-billing .rollcall-course-btn');
  const chenAttendance = rollCall.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  const chenCharge = chenRow.getByRole('checkbox', { name: '陈嘉 课消', exact: true });
  await expect(chenAttendance).not.toBeChecked();
  await expect(chenCharge).not.toBeChecked();
  // 点摘要文字右侧的空白（整列最右侧）→ 打开原来的计费弹层，不切换出勤。
  await chenSummaryBtn.click({ position: { x: fixedLayout.withTag.button.width - 8, y: fixedLayout.withTag.button.height / 2 } });
  const sheet = preview.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '关闭弹层' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(chenAttendance).not.toBeChecked();
  // 点摘要按钮左上角（紧贴上方单元格下沿、仍属于摘要按钮）同样打开计费弹层，不切换出勤、不改变课消勾选。
  await chenSummaryBtn.click({ position: { x: 8, y: 1 } });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '关闭弹层' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(chenAttendance).not.toBeChecked();
  await expect(chenCharge).not.toBeChecked();
  // 点摘要文字下方空白（摘要容器底部，行底部内边距区域）同样打开计费弹层，不切换出勤、不改变课消勾选。
  await chenRow.locator('.rollcall-billing-summary').click({ position: { x: fixedLayout.withTag.button.width - 8, y: fixedLayout.withTag.summary.height - 2 } });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '关闭弹层' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(chenAttendance).not.toBeChecked();
  await expect(chenCharge).not.toBeChecked();
  // 点课消勾选单元格上面的空白（行顶部内边距区域）同样切换课消勾选，不切换出勤。
  const chenBilling = chenRow.locator('.rollcall-billing');
  await chenBilling.click({ position: { x: fixedLayout.withTag.billing.width - 8, y: 4 } });
  await expect(chenCharge).toBeChecked();
  await expect(chenAttendance).not.toBeChecked();
  await chenBilling.click({ position: { x: fixedLayout.withTag.billing.width - 8, y: 4 } });
  await expect(chenCharge).not.toBeChecked();
  await expect(chenAttendance).not.toBeChecked();
  // 点姓名仍切换出勤（不打开弹层），点完再切回原状态。
  await rollCall.locator('.rollcall-name').first().click();
  await expect(rollCall.getByRole('checkbox', { name: '陈嘉 出勤', exact: true })).toBeChecked();
  await expect(sheet).toHaveCount(0);
  await rollCall.locator('.rollcall-name').first().click();
  await expect(rollCall.getByRole('checkbox', { name: '陈嘉 出勤', exact: true })).not.toBeChecked();
  // 表头「课消」不做带边框单元格，仍是文字 + 全选勾的整体控件：文字与间距不变（4px），只把 20px 圆形勾换成 16px 纯勾，无边框无底色。
  await expect(rollCall.locator('.rollcall-stats-end')).toContainText('课消');
  await expect(headCharge).toHaveClass(/ssx-checkbox--check/);
  await expect(headCharge).toHaveClass(/is-check-head/);
  await expect(headCharge).not.toHaveClass(/(?:^|\s)is-check(?:\s|$)/);
  await expect(headCharge).toHaveCSS('width', '52px');
  await expect(headCharge).toHaveCSS('gap', '4px');
  await expect(headCharge).toHaveCSS('min-height', '20px');
  await expect(headCharge).toHaveCSS('border-top-width', '0px');
  await expect(headCharge).toHaveCSS('box-shadow', 'none');
  await expect(headCharge).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveText('课消');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('font-size', '14px');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('line-height', '24px');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(78, 89, 105)');
  await expect(headCharge.locator('.ssx-checkbox-mark')).toHaveCSS('width', '20px');
  await expect(headCharge.locator('.ssx-checkbox-mark')).toHaveCSS('color', 'rgb(201, 205, 212)');
  await expect(headCharge.locator('.ssx-checkbox-check')).toHaveCSS('width', '16px');
  await expect(headCharge.locator('.ssx-checkbox-check')).toHaveCSS('height', '16px');
  const headMetrics = await rollCall.evaluate(el => {
    const textRect = (el.querySelector('.rollcall-select-charge .ssx-checkbox-label') as HTMLElement).getBoundingClientRect();
    const markRect = (el.querySelector('.rollcall-select-charge .ssx-checkbox-mark') as HTMLElement).getBoundingClientRect();
    const headRect = (el.querySelector('.rollcall-select-charge') as HTMLElement).getBoundingClientRect();
    const rowRect = (el.querySelector('.rollcall-row-charge') as HTMLElement).getBoundingClientRect();
    const headCheckRect = (el.querySelector('.rollcall-select-charge .ssx-checkbox-check') as HTMLElement).getBoundingClientRect();
    const rowCheckRect = (el.querySelector('.rollcall-row-charge .ssx-checkbox-check') as HTMLElement).getBoundingClientRect();
    return { gapToCheck: markRect.left - textRect.right, headRight: headRect.right, rowRight: rowRect.right, headRectLeft: headRect.left, textLeft: textRect.left, headCheckLeft: headCheckRect.left, headCheckRight: headCheckRect.right, rowCheckLeft: rowCheckRect.left, rowCheckRight: rowCheckRect.right };
  });
  expect(headMetrics.gapToCheck).toBeCloseTo(4, 1);
  // 文字就是控件左缘，文字 + 4px + 勾组成可点区域；表头勾和行内单元格右缘对齐（都贴固定计费列右缘）。
  expect(headMetrics.textLeft).toBeCloseTo(headMetrics.headRectLeft, 1);
  expect(headMetrics.headRight).toBeCloseTo(headMetrics.rowRight, 1);
  // 表头 16px 纯勾和下面行内 16px 纯勾 x 位置对齐（20px 勾区右边留 4px，勾都落在 354~370），两行「课消」文字左缘也对齐。
  expect(headMetrics.headCheckLeft).toBeCloseTo(headMetrics.rowCheckLeft, 1);
  expect(headMetrics.headCheckRight).toBeCloseTo(headMetrics.rowCheckRight, 1);
  expect(headMetrics.headRectLeft).toBeCloseTo(322, 1);
  expect(headMetrics.headRight - headMetrics.headCheckRight).toBeCloseTo(4, 1);
  // 点名 v2 下点表头文字同样切换全选：所有行内单元格变成勾选态（文字变主色「1 课时」+ 品牌紫勾），再点一次全部取消（文字回置灰「不课消」）。
  const headLabel = headCharge.locator('.ssx-checkbox-label');
  await headLabel.click();
  await expect(headCharge).toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(6);
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveText('1 课时');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('color', 'rgb(117, 104, 255)');
  await headLabel.click();
  await expect(headCharge).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(0);
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveText('不课消');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(201, 205, 212)');
  await expect(name).toHaveCSS('line-height', '24px');
  // 可访问名称仍是「陈嘉 课消」「全选课消」，v2 下勾上：文字变「1 课时」主文字色、右侧纯勾变品牌紫，出勤勾不受影响。
  await expect(rollCall.getByRole('checkbox', { name: '全选课消', exact: true })).toBeVisible();
  await rollCall.getByRole('checkbox', { name: '陈嘉 课消', exact: true }).click();
  await expect(rollCall.getByRole('checkbox', { name: '陈嘉 课消', exact: true })).toBeChecked();
  await expect(rollCall.getByRole('checkbox', { name: '陈嘉 出勤', exact: true })).not.toBeChecked();
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveText('1 课时');
  await expect(rowCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(rowCharge.locator('.ssx-checkbox-mark')).toHaveCSS('color', 'rgb(117, 104, 255)');

  // 再切回点名 v1：回到原来的圆形勾选，姓名行高回到 22px。
  await version.selectOption('v1');
  await expect(version).toHaveValue('v1');
  await expect(rowCharge).toHaveClass(/ssx-checkbox--circle/);
  await expect(rowCharge).not.toHaveClass(/is-check/);
  await expect(rowCharge).toHaveCSS('width', '20px');
  await expect(headCharge).toHaveClass(/ssx-checkbox--circle/);
  await expect(headCharge).not.toHaveClass(/is-check-head/);
  await expect(headCharge).toHaveCSS('width', '52px');
  await expect(headCharge.locator('.ssx-checkbox-mark')).toHaveCSS('width', '20px');
  await expect(rowCharge).toHaveCSS('border-radius', '0px');
  await expect(name).toHaveCSS('line-height', '22px');
  // 点名 v1 下点表头文字「课消」（不是勾本身）同样切换全选课消，再点一次取消。
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveText('课消');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('font-size', '14px');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('line-height', '24px');
  await expect(headCharge.locator('.ssx-checkbox-label')).toHaveCSS('color', 'rgb(78, 89, 105)');
  await expect(headCharge).toHaveCSS('gap', '4px');
  await rollCall.locator('.rollcall-select-charge .ssx-checkbox-label').click();
  await expect(headCharge).toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge')).toHaveCount(6);
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(6);
  await rollCall.locator('.rollcall-select-charge .ssx-checkbox-label').click();
  await expect(headCharge).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(0);
});

test('roll call v2 renders dynamic charge as an editable bordered cell with a grey edit icon', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('button', { name: '工作台', exact: true }).click();
  await preview.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await preview.getByRole('button', { name: '周', exact: true }).click();
  await preview.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await preview.locator('.schedule-detail-page').getByRole('button', { name: '点名', exact: true }).click();
  const rollCall = preview.locator('.rollcall-page');
  const config = page.getByRole('region', { name: '页面配置' });
  const version = config.getByRole('combobox', { name: '页面版本', exact: true });
  await version.selectOption('v2');
  await config.getByRole('switch', { name: '动态课消', exact: true }).click();
  await expect(rollCall).toHaveClass(/is-charge-check/);
  // 动态课消的表头还是原来的「课消」+ 编辑图标（批量设置入口），不做带边框单元格；v2 下编辑图标同样是 16px。
  const batchBtn = rollCall.locator('.rollcall-stats-batch-btn');
  await expect(batchBtn).toHaveText('课消');
  await expect(batchBtn).toHaveCSS('border-top-width', '0px');
  await expect(batchBtn.locator('.rollcall-charge-icon')).toHaveCSS('width', '16px');
  await expect(batchBtn.locator('.rollcall-charge-icon')).toHaveCSS('height', '16px');
  // 表头「课消」后面的 16px 编辑图标和下面行内编辑单元格的 16px 图标对齐（同 x），表头控件右缘仍贴固定计费列右缘。
  const headerIconAlign = await rollCall.evaluate(el => {
    const rect = (selector: string) => {
      const box = (el.querySelector(selector) as HTMLElement).getBoundingClientRect();
      return { left: box.left, right: box.right, width: box.width };
    };
    return { headIcon: rect('.rollcall-stats-batch-btn .rollcall-charge-icon'), batch: rect('.rollcall-stats-batch-btn'), rowIcon: rect('.rollcall-row .rollcall-charge-edit .rollcall-charge-icon'), rowCell: rect('.rollcall-row .rollcall-charge-edit') };
  });
  expect(headerIconAlign.headIcon.left).toBeCloseTo(headerIconAlign.rowIcon.left, 1);
  expect(headerIconAlign.headIcon.right).toBeCloseTo(headerIconAlign.rowIcon.right, 1);
  expect(headerIconAlign.headIcon.width).toBeCloseTo(16, 1);
  // 表头按钮 52px 宽（「课消」28 + 间距 4 + 图标 16 + 右边距 4），与固定课消表头「课消 + 16px 纯勾」同宽同左缘。
  expect(headerIconAlign.batch.width).toBeCloseTo(52, 1);
  // 表头按钮右缘和下一行编辑单元格（25px 图标区）右缘对齐。
  expect(headerIconAlign.batch.right).toBeCloseTo(headerIconAlign.rowCell.right, 1);
  const row = rollCall.locator('.rollcall-row').filter({ hasText: '陈嘉' });
  const cell = row.locator('.rollcall-charge-main');
  const label = cell.locator('> span').first();
  const edit = cell.locator('.rollcall-charge-edit');
  // 点名 v2 下动态课消行内也换成和固定课消同款的带边框单元格：高 24px、圆角 2px、白底、1px 边框；
  // 左边默认「不课消」（无课时置灰），竖分隔线后右侧是灰色编辑图标。
  await expect(cell).toHaveClass(/is-edit-cell/);
  await expect(cell).toHaveCSS('height', '26px');
  await expect(cell).toHaveCSS('min-height', '26px');
  await expect(cell).toHaveCSS('border-top-width', '0px');
  await expect(cell).toHaveCSS('box-shadow', 'rgb(229, 230, 235) 0px 0px 0px 1px inset');
  await expect(cell).toHaveCSS('border-radius', '4px');
  await expect(cell).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(cell).toHaveCSS('gap', '0px');
  await expect(label).toHaveText('不课消');
  await expect(label).toHaveCSS('color', 'rgb(201, 205, 212)');
  await expect(label).toHaveCSS('font-size', '14px');
  await expect(label).toHaveCSS('line-height', '24px');
  await expect(edit).toHaveCSS('width', '25px');
  await expect(edit).toHaveCSS('box-shadow', 'rgb(242, 243, 245) 1px 0px 0px 0px inset');
  await expect(edit.locator('.rollcall-charge-icon')).toHaveCSS('width', '16px');
  await expect(edit.locator('.rollcall-charge-icon')).toHaveCSS('height', '16px');
  await expect(edit.locator('.rollcall-charge-icon')).toHaveCSS('color', 'rgb(134, 144, 156)');
  const metrics = await rollCall.evaluate(el => {
    const rowEl = [...el.querySelectorAll('.rollcall-row')].find(item => item.textContent?.includes('陈嘉'))!;
    const cellEl = rowEl.querySelector('.rollcall-charge-main') as HTMLElement;
    const labelEl = cellEl.firstElementChild as HTMLElement;
    const editEl = cellEl.querySelector('.rollcall-charge-edit') as HTMLElement;
    const svgEl = editEl.querySelector('svg') as SVGSVGElement;
    const cellRect = cellEl.getBoundingClientRect();
    const labelRect = labelEl.getBoundingClientRect();
    const editRect = editEl.getBoundingClientRect();
    const svgRect = svgEl.getBoundingClientRect();
    const labelStyle = getComputedStyle(labelEl);
    return {
      cellHeight: cellRect.height,
      labelLeft: labelRect.left - cellRect.left,
      labelPaddingLeft: parseFloat(labelStyle.paddingLeft),
      labelPaddingRight: parseFloat(labelStyle.paddingRight),
      editWidth: editRect.width,
      editRight: cellRect.right - editRect.right,
      svgTop: svgRect.top - cellRect.top,
      svgBottom: cellRect.bottom - svgRect.bottom,
      svgToLine: svgRect.left - editRect.left - 1,
      svgToRight: editRect.right - svgRect.right,
    };
  });
  expect(metrics.cellHeight).toBeCloseTo(26, 1);
  expect(metrics.labelLeft).toBeCloseTo(0, 1);
  expect(metrics.labelPaddingLeft).toBeCloseTo(8, 1);
  expect(metrics.labelPaddingRight).toBeCloseTo(8, 1);
  expect(metrics.editWidth).toBeCloseTo(25, 1);
  expect(metrics.editRight).toBeCloseTo(0, 1);
  // 16px 编辑图标和固定课消的 16px 纯勾一致：在 26px 高里垂直居中（距上下边框各 5px），距竖线、右边框各 4px。
  expect(metrics.svgTop).toBeCloseTo(5, 1);
  expect(metrics.svgBottom).toBeCloseTo(5, 1);
  expect(metrics.svgToLine).toBeCloseTo(4, 1);
  expect(metrics.svgToRight).toBeCloseTo(4, 1);
  // 动态课消的「1 课程 / 剩 x / 欠 x」摘要同样在右侧计费列、编辑单元格下面，靠右对齐；信息区只有姓名 / 标签 / 备注。
  const dynamicLayout = await rollCall.evaluate(el => {
    const rowEl = [...el.querySelectorAll('.rollcall-row')].find(item => item.textContent?.includes('陈嘉'))!;
    const info = rowEl.querySelector('.rollcall-student-info')!;
    const billing = rowEl.querySelector('.rollcall-billing')!;
    const cellEl = billing.querySelector('.rollcall-charge-main') as HTMLElement;
    const summary = billing.querySelector('.rollcall-billing-summary') as HTMLElement;
    const button = summary.querySelector('.rollcall-course-btn') as HTMLElement;
    const cellRect = cellEl.getBoundingClientRect();
    const summaryRect = summary.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const billingRect = billing.getBoundingClientRect();
    return {
      infoKids: [...info.children].map(child => child.className),
      billingKids: [...billing.children].filter(child => child.tagName !== 'INPUT').map(child => child.className),
      summaryText: summary.textContent,
      summaryBelowCell: summaryRect.top >= cellRect.bottom,
      summaryGap: summaryRect.top - cellRect.bottom,
      summaryRight: summaryRect.right,
      cellRight: cellRect.right,
      buttonWidth: buttonRect.width,
      buttonHeight: buttonRect.height,
      buttonTop: buttonRect.top,
      billingWidth: billingRect.width,
      buttonRight: buttonRect.right,
      summaryTop: summaryRect.top,
      summaryHeight: summaryRect.height,
      summaryBottom: summaryRect.bottom,
      billingBottom: billingRect.bottom,
      infoHasSummary: info.querySelector('.rollcall-billing-summary') !== null,
      summaryHasArrow: summary.querySelectorAll('svg').length,
      after: getComputedStyle(button, '::after').content,
    };
  });
  expect(dynamicLayout.infoKids).not.toContain('rollcall-billing-summary');
  expect(dynamicLayout.infoHasSummary).toBe(false);
  expect(dynamicLayout.billingKids).toHaveLength(2);
  expect(dynamicLayout.billingKids[0]).toContain('rollcall-charge-main');
  expect(dynamicLayout.billingKids[1]).toBe('rollcall-billing-summary');
  expect(dynamicLayout.summaryText).toContain('1 课程');
  expect(dynamicLayout.summaryBelowCell).toBe(true);
  expect(dynamicLayout.summaryGap).toBeCloseTo(4, 1);
  expect(dynamicLayout.summaryRight).toBeCloseTo(dynamicLayout.cellRight, 1);
  expect(dynamicLayout.buttonWidth).toBeCloseTo(dynamicLayout.billingWidth, 1);
  expect(dynamicLayout.buttonRight).toBeCloseTo(dynamicLayout.summaryRight, 1);
  expect(dynamicLayout.buttonHeight).toBeCloseTo(20, 1);
  expect(dynamicLayout.buttonTop).toBeCloseTo(dynamicLayout.summaryTop, 1);
  expect(dynamicLayout.summaryBottom).toBeCloseTo(dynamicLayout.billingBottom, 1);
  expect(dynamicLayout.summaryHasArrow).toBe(1);
  expect(dynamicLayout.after).toBe('none');
  // 动态课消摘要的文字和右侧箭头同样垂直居中对齐。
  const dynamicAlign = await row.evaluate(rowEl => {
    const center = (selector: string) => {
      const node = rowEl.querySelector(selector) as HTMLElement;
      const box = node.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    return { text: center('.rollcall-billing-summary .rollcall-course-summary'), arrow: center('.rollcall-billing-summary .rollcall-charge-icon') };
  });
  expect(dynamicAlign.text).toBeCloseTo(dynamicAlign.arrow, 1);
  // 动态课消的「剩 x / 欠 x」（此处为手动分配默认的「1 课程」）右侧保留向右箭头，和固定课消的摘要一致。
  await expect(row.locator('.rollcall-billing-summary svg')).toHaveCount(1);
  await expect(row.locator('.rollcall-billing-summary .rollcall-charge-icon')).toBeVisible();
  // 点单元格仍触发原来的计费弹层；弹层里可改课时。
  await cell.click();
  const editor = preview.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await expect(editor).toBeVisible();
  await editor.getByRole('button', { name: '关闭弹层' }).click();
  await expect(editor).toHaveCount(0);
  // 有课时后文字变主文字色（「1 课时」），再取消出勤回到置灰「不课消」；箭头一直在。
  const attendance = row.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  await attendance.click();
  await expect(label).toHaveText('1 课时');
  await expect(label).toHaveCSS('color', 'rgb(29, 33, 41)');
  await expect(row.locator('.rollcall-billing-summary svg')).toHaveCount(1);
  await attendance.click();
  await expect(label).toHaveText('不课消');
  await expect(label).toHaveCSS('color', 'rgb(201, 205, 212)');
  // 切回点名 v1：动态课消恢复原来的文字 + 编辑图标（无边框单元格），摘要不再重复展示箭头。
  await version.selectOption('v1');
  await expect(version).toHaveValue('v1');
  await expect(rollCall).not.toHaveClass(/is-charge-check/);
  const dynamicSwitch = config.getByRole('switch', { name: '动态课消', exact: true });
  // 切换页面版本会带着页面参数重开预览，「动态课消」开关回到默认关闭，这里重新打开。
  if (!(await dynamicSwitch.isChecked())) await dynamicSwitch.click();
  await expect(dynamicSwitch).toBeChecked();
  await expect(batchBtn).toHaveText('课消');
  const v1Row = rollCall.locator('.rollcall-row').filter({ hasText: '陈嘉' });
  const v1Cell = v1Row.locator('.rollcall-charge-main');
  await expect(v1Cell).toBeVisible();
  await expect(v1Cell).not.toHaveClass(/is-edit-cell/);
  await expect(v1Cell).toHaveCSS('box-shadow', 'none');
  await expect(v1Cell).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(v1Cell).toHaveCSS('min-height', '22px');
  await expect(v1Row.locator('.rollcall-billing-summary svg')).toHaveCount(0);
  await expect(batchBtn.locator('.rollcall-charge-icon')).toHaveCSS('width', '14px');
});

test('roll call keeps the charge set on the right column when left attendance toggles', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('button', { name: '工作台', exact: true }).click();
  await preview.getByRole('region', { name: '教学', exact: true }).getByRole('button', { name: '课表', exact: true }).click();
  await preview.getByRole('button', { name: '周', exact: true }).click();
  await preview.locator('.schedule-week-lesson').filter({ hasText: '少儿水彩 · B 班' }).click();
  await preview.locator('.schedule-detail-page').getByRole('button', { name: '点名', exact: true }).click();
  const rollCall = preview.locator('.rollcall-page');
  const config = page.getByRole('region', { name: '页面配置' });
  const version = config.getByRole('combobox', { name: '页面版本', exact: true });
  await version.selectOption('v2');
  const dynamicSwitch = config.getByRole('switch', { name: '动态课消', exact: true });
  await dynamicSwitch.click();
  await expect(rollCall).toHaveClass(/is-charge-check/);
  const selectAll = rollCall.getByRole('checkbox', { name: '全选', exact: true });
  const chenRow = rollCall.locator('.rollcall-row').filter({ hasText: '陈嘉' });
  const chenAttendance = chenRow.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  const otherRow = rollCall.locator('.rollcall-row').filter({ hasNotText: '陈嘉' }).first();

  // 动态课消 v2：已在右侧弹层把陈嘉设成 6 课时，之后左侧全选出勤 / 取消全选、
  // 单独切换陈嘉出勤都不覆盖右侧设好的课时（右边设置的权重最高）。
  const chenCell = chenRow.locator('.rollcall-charge-main');
  await chenCell.click();
  const chenEditor = preview.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await chenEditor.getByRole('textbox', { name: '课消', exact: true }).fill('6');
  await chenEditor.getByRole('button', { name: '确定', exact: true }).click();
  const chenLabel = chenCell.locator('> span').first();
  const otherLabel = otherRow.locator('.rollcall-charge-main > span').first();
  await expect(chenLabel).toHaveText('6 课时');
  await expect(chenLabel).toHaveCSS('color', 'rgb(29, 33, 41)');
  await selectAll.click();
  await expect(selectAll).toBeChecked();
  await expect(chenAttendance).toBeChecked();
  await expect(chenLabel).toHaveText('6 课时');
  // 其他学员仍按出勤默认 1 课时计费，说明全选只跳过右侧设过的学员。
  await expect(otherLabel).toHaveText('1 课时');
  await selectAll.click();
  await expect(selectAll).not.toBeChecked();
  await expect(chenAttendance).not.toBeChecked();
  await expect(chenLabel).toHaveText('6 课时');
  await expect(otherLabel).toHaveText('不课消');
  await chenAttendance.click();
  await expect(chenAttendance).toBeChecked();
  await expect(chenLabel).toHaveText('6 课时');
  await chenAttendance.click();
  await expect(chenAttendance).not.toBeChecked();
  await expect(chenLabel).toHaveText('6 课时');

  // 动态课消 v1 同样：右侧弹层设 6 课时后，左侧全选 / 取消 / 切换出勤都不影响。
  // 切换页面版本会重开预览，先关掉动态课消再切版本，避免配置开关和重开后的预览状态不同步。
  await dynamicSwitch.click();
  await expect(dynamicSwitch).not.toBeChecked();
  await version.selectOption('v1');
  await expect(rollCall).not.toHaveClass(/is-charge-check/);
  await dynamicSwitch.click();
  await expect(dynamicSwitch).toBeChecked();
  const v1Row = rollCall.locator('.rollcall-row').filter({ hasText: '陈嘉' });
  await expect(v1Row.locator('.rollcall-charge-main')).toBeVisible();
  await v1Row.getByRole('button', { name: '编辑陈嘉的课消', exact: true }).click();
  const v1Editor = preview.getByRole('dialog', { name: '陈嘉的课消', exact: true });
  await v1Editor.getByRole('textbox', { name: '课消', exact: true }).fill('6');
  await v1Editor.getByRole('button', { name: '确定', exact: true }).click();
  const v1Label = v1Row.locator('.rollcall-charge-main > span').first();
  await expect(v1Label).toHaveText('6 课时');
  await selectAll.click();
  await expect(v1Label).toHaveText('6 课时');
  await selectAll.click();
  await expect(v1Label).toHaveText('6 课时');
  const v1Attendance = v1Row.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  await v1Attendance.click();
  await expect(v1Attendance).toBeChecked();
  await expect(v1Label).toHaveText('6 课时');
  await v1Attendance.click();
  await expect(v1Label).toHaveText('6 课时');

  // 关掉动态课消回到固定课消：动态模式里逐个设过的记录清空，出勤按固定 1 课时计费；
  // 此时左侧全选出勤会把缺勤的学员重新带上 1 课时（不再被之前的 6 课时压住）。
  await dynamicSwitch.click();
  await expect(dynamicSwitch).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge')).toHaveCount(6);
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(0);
  await selectAll.click();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(6);
  await selectAll.click();
  await version.selectOption('v2');
  await expect(rollCall).toHaveClass(/is-charge-check/);
  await selectAll.click();
  const fixedCharge = rollCall.getByRole('checkbox', { name: '陈嘉 课消', exact: true });
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(6);
  // 固定课消 v2：先在右侧把陈嘉的课消勾掉，之后左侧全选 / 取消全选、切换陈嘉出勤都不再勾回去。
  await fixedCharge.click();
  await expect(fixedCharge).not.toBeChecked();
  await selectAll.click();
  await expect(selectAll).not.toBeChecked();
  await expect(fixedCharge).not.toBeChecked();
  await selectAll.click();
  await expect(selectAll).toBeChecked();
  await expect(fixedCharge).not.toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(5);
  const fixedAttendance = rollCall.getByRole('checkbox', { name: '陈嘉 出勤', exact: true });
  await fixedAttendance.click();
  await expect(fixedAttendance).not.toBeChecked();
  await expect(fixedCharge).not.toBeChecked();
  await fixedAttendance.click();
  await expect(fixedAttendance).toBeChecked();
  await expect(fixedCharge).not.toBeChecked();
  // 反过来先勾右侧再取消左侧全选：右侧的勾选同样保留。
  await fixedCharge.click();
  await expect(fixedCharge).toBeChecked();
  await selectAll.click();
  await expect(fixedAttendance).not.toBeChecked();
  await expect(fixedCharge).toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(1);
  await selectAll.click();
  await expect(fixedCharge).toBeChecked();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(6);
  // 表头「全选课消」是整体的批量设置，会把逐个设过的记录清掉，所有行恢复统一状态。
  await rollCall.getByRole('checkbox', { name: '全选课消', exact: true }).click();
  await expect(rollCall.locator('.rollcall-row-charge[aria-checked="true"]')).toHaveCount(0);
});

test('business image crop exports the zoomed square and keeps the result on cancel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const cell = preview.getByRole('button', { name: '裁切图片', exact: true });
  const result = cell.locator('img');
  await cell.click();

  const frame = preview.locator('.image-crop-frame');
  const stage = preview.getByRole('group', { name: '正方形裁切区域' });
  const finish = preview.getByRole('button', { name: '完成', exact: true });
  await expect(finish).toBeEnabled();
  const cancel = preview.getByRole('button', { name: '取消', exact: true });
  const restingColor = await cancel.evaluate(el => getComputedStyle(el).color);
  for (const button of [cancel, finish]) {
    await expect(button).toHaveCSS('color', restingColor);
    await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await button.hover();
    await page.mouse.down();
    await expect(button).toHaveCSS('box-shadow', /inset/);
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  const square = (await frame.boundingBox())!;
  expect(square.height).toBeCloseTo(square.width);
  await expect(frame.locator('.image-crop-marker')).toHaveCount(8);
  const maskOpacity = () => frame.evaluate(el => getComputedStyle(el, '::before').opacity);
  await expect.poll(maskOpacity).toBe('1');
  const center = { x: square.x + square.width / 2, y: square.y + square.height / 2 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.wheel(0, -360);
  const image = stage.locator('img');
  await expect.poll(async () => (await image.boundingBox())!.width).toBeGreaterThan(square.width);
  const beforeDrag = (await image.boundingBox())!;
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 20, center.y + 16, { steps: 4 });
  await expect.poll(maskOpacity).toBe('0');
  await page.mouse.up();
  await expect.poll(maskOpacity).toBe('1');
  await expect.poll(async () => (await image.boundingBox())!.x).toBeGreaterThan(beforeDrag.x);
  await finish.click();

  await expect(result).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect.poll(() => result.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const size = await result.evaluate(img => {
    const { naturalWidth, naturalHeight } = img as HTMLImageElement;
    return { naturalWidth, naturalHeight };
  });
  expect(size.naturalWidth).toBe(size.naturalHeight);
  expect(size.naturalWidth).toBeLessThan(200);
  const applied = await result.getAttribute('src');
  await cell.click();
  await preview.getByRole('button', { name: '取消', exact: true }).click();
  expect(await result.getAttribute('src')).toBe(applied);
  await expect(cell).toBeFocused();
});

test('stepper preview renders one control with rounded outer ends', async ({ page }) => {
  await page.goto('/#/mobile?theme=light&component=stepper');
  const hours = page.getByRole('textbox', { name: '课消课时' });
  await expect(hours).toHaveValue('1.5');
  await page.getByRole('button', { name: '增加课消课时' }).click();
  await expect(hours).toHaveValue('2.5');
  await page.getByRole('button', { name: '减少课消课时' }).click();
  await expect(hours).toHaveValue('1.5');

  const preview = page.getByRole('region', { name: '步进器', exact: true });
  await expect(preview.getByRole('textbox')).toHaveCount(1);
  await expect(preview.getByRole('button')).toHaveCount(2);
  await expect(hours).toHaveCSS('border-radius', '0px');
  await expect(preview.getByRole('button', { name: '减少课消课时' })).toHaveCSS('border-radius', '4px 0px 0px 4px');
  await expect(preview.getByRole('button', { name: '增加课消课时' })).toHaveCSS('border-radius', '0px 4px 4px 0px');
});

test('work stats v1 config sliders control the three rings and their threshold tones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('button', { name: '我的', exact: true }).click();
  await preview.getByRole('button', { name: '设置', exact: true }).click();
  await preview.getByRole('button', { name: /^外观/ }).click();
  await preview.getByRole('menuitemradio', { name: '跟随系统' }).click();
  await preview.getByRole('button', { name: /^主题色/ }).click();
  await preview.getByRole('menuitemradio', { name: '极致蓝' }).click();
  const previewRoot = preview.locator('html');
  const brandStyle = /--role-brand-500: var\(--palette-arcoblue-500\)/;
  await expect(previewRoot).toHaveAttribute('style', brandStyle);
  await preview.getByRole('button', { name: '返回我的', exact: true }).click();
  await preview.getByRole('button', { name: '工作统计', exact: true }).click();

  const config = page.getByRole('region', { name: '页面配置' });
  await expect(config).toContainText('工作统计 v1');
  const sliders = config.locator('input[type=range]');
  await expect(sliders).toHaveCount(3);
  await expect(config.locator('.work-stats-config-readout')).toHaveText([
    /4\/5 · 80%.*?正常/,
    /38\/42 · 90\.48%.*?正常/,
    /30\/38 · 78\.95%.*?正常/,
  ]);

  const metrics = preview.locator('.work-stats-metric');
  const arcStroke = (index: number) => metrics.nth(index).locator('.work-stats-ring-arc').evaluate(el => getComputedStyle(el).stroke);
  expect(await metrics.evaluateAll(list => list.map(el => el.getAttribute('data-tone')))).toEqual(['brand', 'brand', 'brand']);

  // 40% 警示；28.57% 危险；57.89% 警示。
  await sliders.nth(0).fill('2');
  await sliders.nth(1).fill('12');
  await sliders.nth(2).fill('22');
  await expect(metrics.nth(0)).toHaveAttribute('data-tone', 'warning');
  await expect(metrics.nth(1)).toHaveAttribute('data-tone', 'danger');
  await expect(metrics.nth(2)).toHaveAttribute('data-tone', 'warning');
  await expect(metrics.nth(0)).toContainText('已上 2 节 / 共计 5 节');
  await expect(metrics.nth(0)).toContainText('40%');
  await expect(metrics.nth(1)).toContainText('实到 12 人 / 应到 42 人');
  await expect(metrics.nth(1)).toContainText('28.57%');
  expect(await arcStroke(0)).toBe('rgb(255, 125, 0)');
  expect(await arcStroke(1)).toBe('rgb(245, 63, 63)');
  expect(await arcStroke(2)).toBe('rgb(255, 125, 0)');
  await expect(metrics.nth(1).locator('.work-stats-value')).toHaveCSS('color', 'rgb(245, 63, 63)');
  await expect(config.locator('.work-stats-config-readout')).toHaveText([
    /2\/5 · 40%.*?警示/,
    /12\/42 · 28\.57%.*?危险/,
    /22\/38 · 57\.89%.*?警示/,
  ]);
  await expect(previewRoot).toHaveAttribute('style', brandStyle);
  await expect(page.getByRole('link', { name: '独立打开' })).toHaveAttribute('href', /theme=system&brand=arcoblue&workStats=2%2C12%2C22/);

  // 回到我的后配置面板不再显示工作统计控制；再次进入仍保留刚调好的进度。
  await preview.getByRole('button', { name: '返回我的', exact: true }).click();
  await expect(config).not.toContainText('工作统计 v1');
  await expect(config.locator('input[type=range]')).toHaveCount(0);
  await preview.getByRole('button', { name: '工作统计', exact: true }).click();
  await expect(sliders).toHaveCount(3);
  await expect(metrics.nth(1)).toHaveAttribute('data-tone', 'danger');
});

test('schedule form v1 config toggle pops a simulated conflict dialog on confirm', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?page=teacher-app&theme=light');
  const preview = page.frameLocator('iframe');
  await preview.getByRole('button', { name: '账号登录', exact: true }).click();
  await preview.getByLabel('工作账号', { exact: true }).fill('teacher@example.com');
  await preview.getByLabel('密码', { exact: true }).fill('888888');
  await preview.getByRole('button', { name: '登录', exact: true }).click();
  await preview.getByRole('button', { name: '工作台', exact: true }).click();
  await preview.getByRole('region', { name: '教学' }).getByRole('button', { name: '课表', exact: true }).click();

  // 课表页本身不显示排课开关；进入排课表单才出现「排课 v1」配置。
  const config = page.getByRole('region', { name: '页面配置' });
  const toggle = config.getByRole('switch', { name: '默认弹出排课冲突', exact: true });
  await expect(toggle).toHaveCount(0);
  await preview.getByRole('button', { name: '快速排课', exact: true }).click();
  const form = preview.getByRole('main', { name: '新增排课' });
  await expect(form).toBeVisible();
  await expect(config).toContainText('排课 v1');
  await expect(toggle).not.toBeChecked();
  const conflict = preview.getByRole('dialog', { name: '发现上课冲突', exact: true });
  await expect(conflict).toHaveCount(0);

  // 打开开关：进入表单不自动弹；点「确定」直接弹出冲突，模拟 3 条数据（2 条排课 + 1 条日程，不分时段组）。
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(page.getByRole('link', { name: '独立打开' })).toHaveAttribute('href', /scheduleConflict=1/);
  await expect(conflict).toHaveCount(0);
  const confirm = preview.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '确定', exact: true });
  await confirm.click();
  await expect(conflict).toBeVisible();
  await expect(conflict).toContainText('系统中已有 3 条数据与当前排课存在冲突');
  // 提示前有警示图标，数量用警示色点出来。
  const lead = conflict.locator('.schedule-conflict-lead');
  await expect(lead.locator('.schedule-conflict-lead-icon')).toBeVisible();
  await expect(lead.locator('.schedule-conflict-count')).toHaveText('3');
  const tokenColor = (token: string) => preview.locator('html').evaluate((root, name) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${name})`;
    root.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
  await expect(lead.locator('.schedule-conflict-count')).toHaveCSS('color', await tokenColor('--color-text-warning'));
  await expect(lead.locator('.schedule-conflict-lead-icon')).toHaveCSS('color', await tokenColor('--color-icon-warning'));
  // 底部只保留一个「返回修改」。
  await expect(conflict.locator('.sheet-footer .button')).toHaveText(['返回修改']);
  await expect(conflict.getByRole('button', { name: '仍然保存' })).toHaveCount(0);
  const cards = conflict.locator('.schedule-conflict-card');
  await expect(cards).toHaveCount(3);
  // 默认每张卡只展示前 4 行字段，点「展开」后才全部展示、再点「收起」收回。
  for (const index of [0, 1, 2]) {
    const cardToggle = cards.nth(index).locator('.schedule-conflict-toggle');
    await expect(cards.nth(index).locator('.schedule-conflict-row')).toHaveCount(4);
    await expect(cardToggle).toContainText('展开');
    await expect(cardToggle).toHaveAttribute('aria-expanded', 'false');
    await cardToggle.click();
    await expect(cardToggle).toContainText('收起');
    await expect(cardToggle).toHaveAttribute('aria-expanded', 'true');
  }
  await expect(cards.nth(0).locator('.schedule-conflict-row')).toHaveCount(9);
  await expect(cards.nth(2).locator('.schedule-conflict-row')).toHaveCount(5);
  expect(await cards.evaluateAll(list => list.map(el => ({
    kind: el.querySelector('.schedule-conflict-kind')?.textContent,
    title: el.querySelector('.schedule-conflict-card-head strong')?.textContent,
    rows: [...el.querySelectorAll('.schedule-conflict-row')].map(row => ({
      label: row.querySelector('dt')?.textContent,
      value: row.querySelector('dd')?.textContent,
      conflict: Boolean(row.querySelector('.schedule-conflict-flag')),
    })),
  })))).toEqual([
    {
      kind: '排课',
      title: '少儿水彩 · A 班',
      rows: [
        { label: '日期', value: '2026-11-25', conflict: false },
        { label: '时间', value: '08:00–10:00', conflict: false },
        { label: '校区', value: '城东校区', conflict: false },
        { label: '教室', value: '教室 01', conflict: true },
        { label: '任课老师', value: '李老师', conflict: true },
        { label: '助教', value: '王老师', conflict: false },
        { label: '班级', value: '少儿水彩 · A 班', conflict: true },
        { label: '课程', value: '少儿水彩', conflict: false },
        { label: '状态', value: '未上课', conflict: false },
      ],
    },
    {
      kind: '排课',
      title: '素描基础 · C 班',
      rows: [
        { label: '日期', value: '2026-11-25', conflict: false },
        { label: '时间', value: '08:00–10:00', conflict: false },
        { label: '校区', value: '城东校区', conflict: false },
        { label: '教室', value: '教室 02', conflict: true },
        { label: '任课老师', value: '周老师', conflict: true },
        { label: '助教', value: '陈老师、赵老师', conflict: false },
        { label: '班级', value: '素描基础 · C 班', conflict: false },
        { label: '课程', value: '素描基础', conflict: false },
        { label: '状态', value: '未上课', conflict: false },
      ],
    },
    {
      kind: '日程',
      title: '磨课',
      rows: [
        { label: '日期', value: '2026-11-25', conflict: false },
        { label: '时间', value: '08:00–10:00', conflict: false },
        { label: '校区', value: '城东校区', conflict: false },
        { label: '任课老师', value: '李老师', conflict: true },
        { label: '冲突名称', value: '磨课', conflict: false },
      ],
    },
  ]);
  // 标签配色：排课品牌紫、日程警示橙、冲突危险色（直接和主题 token 比）。
  await expect(cards.nth(0).locator('.schedule-conflict-kind')).toHaveCSS('color', await tokenColor('--color-text-brand'));
  // 展开按钮与箭头用链接色，不是品牌色。
  const moreToggle = cards.nth(1).locator('.schedule-conflict-toggle');
  await expect(moreToggle).toHaveCSS('color', await tokenColor('--color-text-link'));
  await expect(moreToggle.locator('svg')).toHaveCSS('color', await tokenColor('--color-icon-link'));
  await expect(cards.nth(2).locator('.schedule-conflict-kind')).toHaveCSS('color', await tokenColor('--color-text-warning'));
  const flag = cards.nth(0).locator('.schedule-conflict-flag').first();
  await expect(flag).toHaveCSS('color', await tokenColor('--color-text-danger'));
  await expect(flag).toHaveCSS('background-color', await tokenColor('--color-fill-danger-subtle'));
  // 收起一张卡只收回这一张，其它卡保持展开。
  const firstCardToggle = cards.nth(0).locator('.schedule-conflict-toggle');
  await firstCardToggle.click();
  await expect(firstCardToggle).toContainText('展开');
  await expect(cards.nth(0).locator('.schedule-conflict-row')).toHaveCount(4);
  await expect(cards.nth(1).locator('.schedule-conflict-row')).toHaveCount(9);

  // 返回修改：弹窗关闭、开关保持开启，再点确定又弹出（重开时卡片回到默认 4 行）。
  await conflict.getByRole('button', { name: '返回修改', exact: true }).click();
  await expect(conflict).toHaveCount(0);
  await expect(toggle).toBeChecked();
  await confirm.click();
  await expect(conflict).toBeVisible();
  await expect(conflict.locator('.schedule-conflict-card').nth(0).locator('.schedule-conflict-row')).toHaveCount(4);
  await conflict.getByRole('button', { name: '返回修改', exact: true }).click();

  // 退出再进排课表单：开关仍开启，仍需点「确定」才弹。
  await preview.getByRole('navigation', { name: 'App 顶部导航' }).getByRole('button', { name: '返回', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(config).not.toContainText('排课 v1');
  await expect(toggle).toHaveCount(0);
  await preview.getByRole('button', { name: '快速排课', exact: true }).click();
  await expect(toggle).toBeChecked();
  await expect(conflict).toHaveCount(0);
  await confirm.click();
  await expect(conflict).toBeVisible();
  await conflict.getByRole('button', { name: '返回修改', exact: true }).click();

  // 关闭开关后点「确定」不再弹模拟冲突，走正常校验提示未选班级。
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await confirm.click();
  await expect(conflict).toHaveCount(0);
  await expect(preview.getByText('请选择上课班级', { exact: true })).toBeVisible();

  // 重新开启：点「确定」弹模拟冲突；「返回修改」只关弹窗，不继续保存。
  await toggle.click();
  await confirm.click();
  await expect(conflict).toBeVisible();
  await conflict.getByRole('button', { name: '返回修改', exact: true }).click();
  await expect(conflict).toHaveCount(0);
  await expect(preview.getByText('请选择上课班级', { exact: true })).toHaveCount(0);
});
