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
  await expect(rows.getByRole('button')).toHaveCount(13);
  const dateRangeCell = rows.getByRole('button', { name: /^选择日期区间/ });
  await dateRangeCell.click();
  const dateRangeSheet = preview.getByRole('dialog', { name: '选择日期区间', exact: true });
  await expect(dateRangeSheet).toBeVisible();
  await dateRangeSheet.getByRole('button', { name: '本月', exact: true }).click();
  await dateRangeSheet.getByRole('button', { name: '确认', exact: true }).click();
  await expect(dateRangeCell).not.toContainText('请选择');
  const courseField = rows.getByRole('button', { name: /^选择课程/ });
  const classField = rows.getByRole('button', { name: /^选择班级/ });
  const courseDialog = preview.getByRole('dialog', { name: '选择课程', exact: true });
  const classDialog = preview.getByRole('dialog', { name: '选择班级', exact: true });
  await classField.click();
  await expect(preview.getByText('请先选择上课课程', { exact: true })).toBeVisible();
  await expect(classDialog).toHaveCount(0);
  await courseField.click();
  await expect(courseDialog).toBeVisible();
  const closeCourse = courseDialog.getByRole('button', { name: '关闭弹层', exact: true });
  await closeCourse.click();
  await expect(courseField).toContainText('请选择');
  await courseField.click();
  // 搜索在弹层内部完成：点搜索框原地切到搜索态，不跳独立的全屏搜索页。
  await courseDialog.getByRole('button', { name: '搜索课程', exact: true }).click();
  await expect(preview.getByRole('dialog', { name: '搜索课程', exact: true })).toHaveCount(0);
  await courseDialog.getByRole('textbox').fill('水彩');
  await courseDialog.getByRole('radio', { name: '少儿水彩', exact: true }).click();
  await expect(courseField).toContainText('少儿水彩');
  await classField.click();
  await expect(classDialog.getByText('创意手工 · A 班', { exact: true })).toHaveCount(0);
  await classDialog.getByText('少儿水彩 · A 班', { exact: true }).click();
  await expect(classField).toContainText('少儿水彩 · A 班');
  await courseField.click();
  await courseDialog.getByText('创意手工', { exact: true }).click();
  await expect(classField).toContainText('请选择');
  const roomField = rows.getByRole('button', { name: /选择教室/ });
  const roomDialog = preview.getByRole('dialog', { name: '选择教室', exact: true });
  await roomField.click();
  await expect(preview.getByText('请先选择上课班级', { exact: true })).toBeVisible();
  await expect(roomDialog).toHaveCount(0);
  await classField.click();
  await classDialog.getByText('创意手工 · A 班', { exact: true }).click();
  await roomField.click();
  await expect(roomDialog.getByText('班级所在校区：开福校区', { exact: true })).toBeVisible();
  await expect(roomDialog.getByRole('button', { name: /校区|搜索/ })).toHaveCount(0);
  await expect(roomDialog.getByText('美术1教室', { exact: true })).toHaveCount(0);
  await expect(roomDialog.locator('.ssx-radio-label').filter({ hasText: '综合教室A' })).toContainText('空闲');
  await expect(roomDialog.locator('.ssx-radio-label').filter({ hasText: '综合教室B' })).toContainText('冲突');
  await roomDialog.getByText('综合教室A', { exact: true }).click();
  await expect(roomField).toContainText('综合教室A');
  const campus = rows.getByRole('button', { name: /选择校区/ });
  await campus.click();
  const campusSheet = preview.getByRole('dialog', { name: '选择校区', exact: true });
  await expect(campusSheet).toBeVisible();
  const campusName = '雨花校区';
  await campusSheet.getByText(campusName, { exact: true }).click();
  await expect(campusSheet).toHaveCount(0);
  await expect(campus).toContainText(campusName);
  await rows.getByRole('button', { name: /选择学员/ }).first().click();
  await expect(preview.getByRole('main', { name: '选择学员', exact: true })).toBeVisible();
  const pickerTop = preview.getByRole('navigation', { name: 'App 顶部导航' });
  const closePicker = pickerTop.getByRole('button', { name: '关闭', exact: true });
  await expect(closePicker.locator('use')).toHaveAttribute('href', /-close$/);
  await closePicker.click();
  await rows.getByRole('button', { name: /选择学员（多选）/ }).click();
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
  const entries = preview.getByRole('group', { name: '业务选择' });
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
  await expect(teacher.getByRole('button', { name: /方雨晴/ }).locator('.person-picker-availability-status')).toHaveCount(0);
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
  await expect(student.getByRole('button', { name: /王小米/ }).locator('.person-picker-availability-status')).toHaveCount(0);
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
  const entries = preview.getByRole('group', { name: '业务选择' });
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
  await expect(teacherList.getByRole('button', { name: '孙老师', exact: true })).toBeAttached();
  await expect(closeTeacherPicker.locator('use')).toHaveAttribute('href', /-close$/);
  await organization.click();
  await expect(currentOrganization).toHaveText('选择校区');
  await expect(teacherList).toHaveCount(0);
  await expect(backOrganization.locator('use')).toHaveAttribute('href', /-left$/);
  await expect(breadcrumb).toHaveCount(0);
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
  await expect(teacherList.getByRole('button')).toHaveCount(14);
  await departments.getByRole('button', { name: /教学教研部/ }).click();
  await expect(currentOrganization).toHaveText('教学教研部');
  await expect(teacherList.getByRole('button').first()).toHaveAccessibleName('李老师');
  await expect.poll(() => teacherList.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await departments.getByRole('button', { name: /美术教研组/ }).click();
  await expect(teacherList.getByRole('button', { name: '许老师' })).toBeVisible();
  await departments.getByRole('button', { name: /素描课程组/ }).click();
  await expect(currentOrganization).toHaveText('素描课程组');
  await expect(teacherList.getByRole('button', { name: '蒋老师' })).toBeVisible();
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('美术教研组');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('教学教研部');
  await backOrganization.click();
  await expect(currentOrganization).toHaveText('岳麓校区');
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
  await expect(teacherList.getByRole('button', { name: '王老师', exact: true })).toBeFocused();
  await expect(teacherList.getByRole('button', { name: '王老师', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await preview.getByRole('button', { name: '搜索老师', exact: true }).click();
  await search.fill('王老师');
  await teacherResult.click();
  await expect(teacherResult).toHaveAttribute('aria-pressed', 'false');
  await expect(searchPage).toBeVisible();
  await teacherResult.click();
  await expect(searchPage).toHaveCount(0);
  await expect(teacherList.getByRole('button', { name: '王老师', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await teacherList.getByRole('button', { name: '李老师', exact: true }).click();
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
  await expect(teacherList.getByRole('button', { name: '王老师', exact: true })).toHaveAttribute('aria-pressed', 'false');
  // 选两人但都还没设角色，点「确定」先弹已选让人把角色定完，弹窗里再点确定才提交。
  await teacherList.getByRole('button', { name: '王老师', exact: true }).click();
  await teacherList.getByRole('button', { name: '李老师', exact: true }).click();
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

  await entries.getByRole('button', { name: /选择校区/ }).click();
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
  await expect(teacherList.getByRole('button', { name: '许老师', exact: true })).toBeFocused();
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

  const week = entries.getByRole('button', { name: /选择一周/ });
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

  const repeat = entries.getByRole('button', { name: /重复规则/ });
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

  const time = entries.getByRole('button', { name: /上课时段/ });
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

test('business class picker works without a course and filters by type', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/?component=business-components&theme=light');
  const preview = page.frameLocator('iframe');
  const entries = preview.getByRole('group', { name: '业务选择' });
  const classCell = entries.getByRole('button', { name: /^选择班级/ });
  const courseCell = entries.getByRole('button', { name: /^选择课程/ });
  const sheet = preview.getByRole('dialog', { name: '选择班级', exact: true });

  // 班级不再依赖先选课程：课程还空着也能直接开班级弹层。
  await expect(classCell).toContainText('请选择');
  await expect(courseCell).toContainText('请选择');
  await classCell.click();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toHaveCount(0);

  // 搜索框右侧的筛选（只有图标）：班级状态单选、默认「不含结业班级」；班级类型多选、默认「全部」。
  const filter = sheet.getByRole('button', { name: '筛选班级', exact: true });
  await expect(filter).not.toContainText('筛选');
  await filter.click();
  const filterSheet = preview.getByRole('dialog', { name: '筛选班级', exact: true });
  // 每组都带标题，标签组的规格与「重复规则」弹层一致。
  await expect(filterSheet.getByText('班级状态', { exact: true })).toBeVisible();
  await expect(filterSheet.getByText('班级类型', { exact: true })).toBeVisible();
  const statuses = filterSheet.getByRole('group', { name: '班级状态' }).getByRole('button');
  await expect(statuses).toHaveText(['不含结业班级', '含结业班级']);
  await expect(statuses.first()).toHaveAttribute('aria-pressed', 'true');
  const types = filterSheet.getByRole('group', { name: '班级类型' }).getByRole('button');
  await expect(types).toHaveText(['全部', '常规班级', '补课班级', '试听班级']);
  await expect(types.first()).toHaveAttribute('aria-pressed', 'true');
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
  await filterSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(filterSheet).toHaveCount(0);
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · 补课班', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: '钢琴启蒙 · A 班', exact: true })).toHaveCount(0);
  await expect(filter).toHaveAttribute('data-active', 'true');

  // 切到「含结业班级」+「全部」能看到结业班，重置回到默认（不含结业 / 全部）。
  await filter.click();
  await statuses.nth(1).click();
  await types.first().click();
  await filterSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toBeVisible();
  await filter.click();
  await filterSheet.getByRole('button', { name: '重置', exact: true }).click();
  await expect(statuses.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(types.first()).toHaveAttribute('aria-pressed', 'true');
  await filterSheet.getByRole('button', { name: '确定', exact: true }).click();
  await expect(filter).not.toHaveAttribute('data-active');
  await expect(sheet.getByRole('radio', { name: '素描基础 · 结业 A 班', exact: true })).toHaveCount(0);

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
  const entries = preview.getByRole('group', { name: '业务选择' });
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
  const entries = preview.getByRole('group', { name: '业务选择' });
  const courseCell = entries.getByRole('button', { name: /^选择课程/ });
  const sheet = preview.getByRole('dialog', { name: '选择课程', exact: true });
  await courseCell.click();
  await expect(sheet.getByRole('radio')).toHaveCount(7);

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
  await expect(sheet.getByRole('radio')).toHaveCount(7);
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
