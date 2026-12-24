import { expect, test, type Page } from '@playwright/test';

const route = '/#/pages/teacher-app/v1?theme=light&loginVersion=v1';
async function goMine(page: Page) {
  const back = page.getByRole('button', { name: '返回我的', exact: true });
  if (await back.isVisible()) await back.click();
  const mine = page.getByRole('button', { name: '我的', exact: true });
  if (await mine.isVisible() && await mine.getAttribute('aria-current') !== 'page') await mine.click();
  await expect(page.getByRole('button', { name: '查看个人信息', exact: true })).toBeVisible();
}
async function openSettings(page: Page) {
  const settingsHeading = page.getByRole('heading', { name: '设置', exact: true });
  if (await settingsHeading.isVisible()) return;
  await goMine(page);
  await page.getByRole('button', { name: '设置', exact: true }).click();
  await expect(settingsHeading).toBeVisible();
}
async function openProfile(page: Page) {
  await goMine(page);
  await page.getByRole('button', { name: '查看个人信息', exact: true }).click();
  // 手机号是纯展示行（非按钮），只读它的显示文本。
  const profilePhone = page.getByRole('group', { name: '个人信息' }).locator('.base-cell').filter({ hasText: '手机号' });
  await expect(profilePhone).toBeVisible();
  return profilePhone;
}
async function logout(page: Page) {
  await openSettings(page);
  await page.getByRole('button', { name: '退出登录' }).click();
  const dialog = page.getByRole('dialog', { name: '退出登录' });
  await dialog.getByRole('button', { name: '退出登录', exact: true }).click();
}
async function enterAccount(page: Page, account = 'new@example.com') {
  await page.getByLabel('工作账号', { exact: true }).fill(account);
  await page.getByLabel('密码', { exact: true }).fill('888888');
}
async function verifyPhone(page: Page, send: '下一步' | '获取验证码', phone = '13800138000') {
  await page.getByLabel('手机号', { exact: true }).fill(phone);
  if (send === '下一步') await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: send, exact: true }).click();
  await page.getByLabel('验证码', { exact: true }).fill('123456');
}
async function expectCurrentSchool(page: Page, school = '青禾美术学校') {
  const settingsHeading = page.getByRole('heading', { name: '设置', exact: true });
  if (!await settingsHeading.isVisible()) {
    await goMine(page);
    await expect(page.getByRole('button', { name: '查看个人信息', exact: true })).toContainText(school);
    await page.getByRole('button', { name: '设置', exact: true }).click();
  }
  await expect(settingsHeading).toBeFocused();
  await expect(page.getByRole('button', { name: '修改密码', exact: true })).toBeVisible();
}

test('direct login fills the viewport, including after it shrinks and expands during input', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);

  const app = page.locator('.app-page');
  await expect(app).toHaveCSS('height', '844px');
  const surface = await page.locator('.teacher-login-card').evaluate(card => {
    const sample = document.createElement('span');
    sample.style.color = 'var(--color-background-surface)';
    card.appendChild(sample);
    const color = getComputedStyle(sample).color;
    sample.remove();
    return color;
  });
  await expect(page.locator('html')).toHaveCSS('background-color', surface);
  await expect(page.locator('body')).toHaveCSS('background-color', surface);
  await expect(page.locator('.app-home-indicator')).toHaveCount(0);

  const phone = page.getByRole('textbox', { name: '手机号', exact: true });
  await phone.focus();
  await page.setViewportSize({ width: 390, height: 520 });
  await expect(app).toHaveCSS('height', '520px');
  await phone.blur();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(app).toHaveCSS('height', '844px');
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
  await expect(page.locator('main.product-scroll')).toHaveCSS('overflow-y', 'auto');
});

test('the phone login submit button keeps its own pressed color in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ['light', 'dark']) {
    await page.goto(route.replace('theme=light', `theme=${theme}`));
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', theme);
    const submit = page.getByRole('button', { name: '下一步', exact: true });
    await submit.scrollIntoViewIfNeeded();
    const [restColor, pressedColor] = await submit.evaluate(el => {
      const sample = document.createElement('span');
      el.appendChild(sample);
      const colors = ['--button-tone', '--button-tone-pressed'].map(variable => {
        sample.style.color = `var(${variable})`;
        return getComputedStyle(sample).color;
      });
      sample.remove();
      return colors;
    });
    expect(pressedColor).not.toBe(restColor);
    expect(restColor).toBe(theme === 'light' ? 'rgb(117, 104, 255)' : 'rgb(150, 137, 255)');
    await expect(submit).toHaveCSS('background-color', restColor);
    const bounds = (await submit.boundingBox())!;
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await expect(submit).toHaveCSS('background-color', pressedColor);
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await expect(submit).toHaveCSS('background-color', restColor);
  }
});

test('login questions advance upward together and only the featured question has the AI icon', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.clock.install();
  await page.goto(route);
  const questions = page.locator('.guanzai-questions');
  const featured = questions.locator('[data-slot="featured"]');
  const icon = questions.locator('.guanzai-question-icon');
  await expect(featured).toHaveText('看一下今天的排课。');
  await expect(featured.locator('.guanzai-question-icon')).toHaveCount(1);

  await page.clock.fastForward(2200);
  await expect(featured).toHaveText('今天有哪些试听课？');
  await expect(questions.locator('[data-slot="upper"]')).toHaveText('看一下今天的排课。');
  await expect(questions.locator('[data-slot="exit"]')).toHaveText('这周的出勤率如何？');
  await expect(icon).toHaveCount(1);
  await expect(featured.locator('.guanzai-question-icon')).toHaveCount(1);

  await page.clock.fastForward(2200);
  const featuredText = featured.locator('.guanzai-question-text');
  await expect(featuredText).toHaveText('今天还有什么事情要处理？');
  await expect(featuredText).toHaveCSS('overflow', 'visible');
  await expect(featuredText).toHaveCSS('white-space', 'normal');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(featured).toHaveText('看一下今天的排课。');
  await page.clock.runFor(4400);
  await expect(featured).toHaveText('看一下今天的排课。');
});

test('WeChat login opens a simulation and continues through SMS verification', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto(route);
  const wechat = page.getByRole('button', { name: '微信登录', exact: true });
  await expect(wechat).toHaveCSS('height', '48px');
  await wechat.click();
  const dialog = page.getByRole('dialog', { name: '微信登录' });
  await expect(dialog.getByText(/模拟微信授权/)).toBeVisible();
  await dialog.getByRole('button', { name: '取消' }).click();
  await expect(dialog).toBeHidden();
  await expect(wechat).toBeFocused();
  await wechat.click();
  await dialog.getByRole('button', { name: '验证手机号' }).click();
  await expect(page.getByRole('heading', { name: '输入验证码' })).toBeFocused();
  await expect(page.getByText('13700137000', { exact: true })).toBeVisible();
  await page.getByLabel('验证码', { exact: true }).fill('123456');
  await expect(page.getByRole('heading', { name: '选择学校' })).toBeVisible();
});

test('an unregistered phone can bind and the bound phone resolves an account conflict', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await verifyPhone(page, '下一步');
  await expect(page.getByRole('heading', { name: '绑定工作账号' })).toBeFocused({ timeout: 4000 });
  await page.getByRole('button', { name: '绑定', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('请输入学校分配的工作账号。');
  await enterAccount(page);
  await page.getByRole('button', { name: '绑定', exact: true }).click();
  await expectCurrentSchool(page);
  await logout(page);
  await verifyPhone(page, '下一步');
  await expectCurrentSchool(page);
  await logout(page);
  await verifyPhone(page, '下一步', '13900139000');
  await enterAccount(page);
  await page.getByRole('button', { name: '绑定', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('138****8000');
  await page.screenshot({ path: '/private/tmp/ssx-login/binding-conflict-recovery.png' });
  await page.getByRole('button', { name: '返回手机号登录' }).click({ timeout: 4000 });
  await verifyPhone(page, '下一步', '13800138000');
  await expectCurrentSchool(page);
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('138****8000');
  // 个人资料的手机号纯展示：没有修改/解绑入口，点不开绑定流程。
  await expect(page.getByRole('button', { name: /^手机号/ })).toHaveCount(0);
  await expect(profilePhone.locator('.base-cell-arrow')).toHaveCount(0);
});

test('login opens with phone by default and account login supports replacement phone binding', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await expect(page.getByRole('button', { name: 'App 返回' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '手机号登录' })).toHaveText('🎉欢迎登录校管家');
  const agreement = page.getByRole('checkbox', { name: '阅读并同意' });
  await expect(agreement).not.toBeChecked();
  await agreement.click();
  await expect(agreement).toBeChecked();
  await expect(page.getByLabel('手机号', { exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'App 顶部导航' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: '登录方式' })).toHaveCount(0);
  await expect(page.getByText('账号或密码有问题？请联系学校管理员。')).toHaveCount(0);
  await page.screenshot({ path: '/private/tmp/ssx-login/phone-first.png' });
  await page.getByRole('button', { name: '账号登录' }).press('Enter');
  await expect(page.getByRole('heading', { name: '账号登录' })).toBeFocused();
  await expect(page.getByText('账号或密码有问题？请联系学校管理员。')).toBeVisible();
  await page.screenshot({ path: '/private/tmp/ssx-login/account-alternate.png' });
  await page.getByRole('navigation', { name: 'App 顶部导航' })
    .getByRole('button', { name: '返回手机号登录' }).press('Enter');
  await expect(page.getByRole('heading', { name: '手机号登录' })).toBeFocused();
  await page.getByRole('button', { name: '账号登录' }).press('Enter');
  await expect(page.getByLabel('验证码', { exact: true })).toHaveCount(0);
  await enterAccount(page);
  await page.getByLabel('密码', { exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toBeFocused({ timeout: 4000 });
  await expect(page.getByText('青禾美术学校', { exact: true })).toBeVisible();
  const phone = page.getByLabel('手机号', { exact: true });
  await expect(phone).toHaveValue('13700137000');
  await page.getByRole('button', { name: '暂不绑定' }).click();
  await expectCurrentSchool(page);
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('未绑定');
  // 手机号纯展示：资料页点不进去补绑，补绑只走登录时的绑定提示。
  await expect(page.getByRole('button', { name: /^手机号/ })).toHaveCount(0);
  await expect(profilePhone.locator('.base-cell-arrow')).toHaveCount(0);
  await logout(page);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toBeFocused({ timeout: 4000 });
  await expect(page.getByLabel('手机号', { exact: true })).toHaveValue('13700137000');
  await verifyPhone(page, '获取验证码', '13800138000');
  await expectCurrentSchool(page);
  const phoneAfterLogin = await openProfile(page);
  await expect(phoneAfterLogin).toContainText('138****8000');
});

test('unavailable App entries share the same toast without leaving the workbench', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date(2026, 10, 24, 10, 45));
  await page.goto(`${route}&chrome=app&payment=enabled&workbenchVersion=v1`);
  const toast = page.locator('.toast[data-type="text"]').getByText('功能暂未接入', { exact: true });
  const agreement = page.getByRole('button', { name: '《服务协议》', exact: true });
  await agreement.click();
  await expect(toast).toBeVisible();
  await expect(toast).toBeHidden();

  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page, 'teacher@example.com');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const tasks = page.getByRole('region', { name: '我的待办' });
  // 「待点名」已接入课表「上课点名」场景，计数跟随「我的课表」今天未点名的课节（2 节）；剩「待点评」仍是未接入的待办入口。
  const attendance = tasks.getByRole('button', { name: /2\s*待点名/ });
  const review = tasks.getByRole('button', { name: /3\s*待点评/ });
  await attendance.scrollIntoViewIfNeeded();
  const background = await review.evaluate(button => getComputedStyle(button).backgroundColor);
  const scroll = page.locator('main.product-scroll');
  const top = await scroll.evaluate(element => element.scrollTop);
  await review.click();
  await expect(toast).toBeVisible();
  await expect(review).toHaveCSS('background-color', background);
  expect(await scroll.evaluate(element => element.scrollTop)).toBe(top);
  await page.screenshot({ path: '/private/tmp/ssx-attendance-unavailable.png' });
  await expect(toast).toBeHidden();
  await attendance.click();
  await expect(page.getByRole('main', { name: '上课点名', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^未点名 \d+$/ })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(tasks).toBeVisible();

  await page.getByRole('button', { name: '我的', exact: true }).click();
  await page.getByRole('button', { name: '帮助中心', exact: true }).click();
  await expect(toast).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(toast).toBeHidden();
});

test('the prebound demo account opens its own school without a binding prompt', async ({ page }) => {
  await page.goto(route);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page, 'teacher@example.com');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible();
  await expectCurrentSchool(page, '星禾艺术学校');
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('137****7000');
  await logout(page);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toBeFocused();
});

test('account login can confirm the prefilled onboarding phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByLabel('手机号', { exact: true })).toHaveValue('13700137000');
  await page.screenshot({ path: '/private/tmp/ssx-login/account-prefill.png' });
  await page.getByRole('button', { name: '获取验证码' }).click();
  await page.getByLabel('验证码', { exact: true }).fill('123456');
  await expectCurrentSchool(page);
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('137****7000');
});

test('an onboarding phone can enter a campus directly with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await verifyPhone(page, '下一步', '13700137000');
  const heading = page.getByRole('heading', { name: '选择学校' });
  await expect(heading).toBeFocused({ timeout: 4000 });
  await expect(page.locator('.app-page-title')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'App 返回' })).toBeVisible();
  await expect(page.getByText('本次入职', { exact: true })).toBeVisible();
  await expect(page.getByText('城南校区', { exact: true })).toBeVisible();
  await expect(page.getByText('已离职', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /启程培训学校/ })).toBeDisabled();
  await page.getByRole('button', { name: '绑定学校' }).click();
  await expect(page.getByRole('heading', { name: '绑定工作账号' })).toBeFocused({ timeout: 4000 });
  await expect(page.getByText('没有工作账号或密码？请向学校管理员索取。')).toBeVisible();
  await expect(page.getByText('已验证 137****7000')).toBeVisible();
  await page.getByRole('button', { name: 'App 返回' }).click();
  await expect(heading).toBeFocused();
  await page.keyboard.press('Tab');
  const school = page.getByRole('button', { name: /星禾艺术学校/ });
  await expect(school).toBeFocused();
  await expect(school).toHaveAccessibleName(/城南校区.*本次入职/);
  await expect(school.locator('.teacher-login-school-avatar')).toHaveText('星');
  await expect(page.getByText('137****7000 关联的学校')).toBeVisible();
  for (const width of [360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const bounds = await school.boundingBox();
    expect(bounds?.x).toBeGreaterThanOrEqual(20);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(width - 20);
    expect(bounds?.height).toBeGreaterThanOrEqual(88);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '/private/tmp/ssx-login/select-school-direct.png' });
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /云谷科技培训学校/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expectCurrentSchool(page, '云谷科技培训学校');
  await page.screenshot({ path: '/private/tmp/ssx-login/success-reviewed.png' });
  await logout(page);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toBeFocused();
  await expect(page.getByText('青禾美术学校', { exact: true })).toBeVisible();
  await expect(page.getByLabel('手机号', { exact: true })).toHaveValue('13700137000');
});

test('a missing campus can be resolved by binding the school-issued account', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await verifyPhone(page, '下一步', '13700137000');
  await page.getByRole('button', { name: '绑定学校' }).click({ timeout: 4000 });
  await page.screenshot({ path: '/private/tmp/ssx-login/missing-campus-bind.png' });
  await enterAccount(page);
  await page.getByRole('button', { name: '绑定', exact: true }).click();
  await expectCurrentSchool(page);
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('137****7000');
});

test('a verified account survives reload and reopening until explicit logout', async ({ page, context }) => {
  await page.goto(route);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible({ timeout: 4000 });
  await expectCurrentSchool(page);
  const profilePhone = await openProfile(page);
  await expect(profilePhone).toContainText('未绑定');

  const reopened = await context.newPage();
  await reopened.goto(route);
  await expect(reopened.getByRole('heading', { name: '工作台' })).toBeVisible();
  await expectCurrentSchool(reopened);
  await logout(reopened);
  await expect(page.getByRole('heading', { name: '手机号登录' })).toBeVisible();
  await reopened.reload();
  await expect(reopened.getByRole('heading', { name: '手机号登录' })).toBeVisible();
});

test('phone login retains both campus and binding across a reload and logout', async ({ page }) => {
  await page.goto(route);
  await verifyPhone(page, '下一步', '13700137000');
  await page.getByRole('button', { name: /云谷科技培训学校/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible({ timeout: 4000 });
  await expectCurrentSchool(page, '云谷科技培训学校');
  await logout(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: '手机号登录' })).toBeVisible();
  await verifyPhone(page, '下一步', '13700137000');
  await expect(page.getByRole('heading', { name: '选择学校' })).toBeFocused();
  await expect(page.getByRole('button', { name: /星禾艺术学校/ })).toBeEnabled();
  await page.getByRole('button', { name: /云谷科技培训学校/ }).click();
  await expectCurrentSchool(page, '云谷科技培训学校');
});

test('a phone bound to two schools prompts for a school on the next login', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await verifyPhone(page, '下一步', '13700137000');
  await page.getByRole('button', { name: /云谷科技培训学校/ }).click();
  await expectCurrentSchool(page, '云谷科技培训学校');
  await logout(page);
  await verifyPhone(page, '下一步', '13700137000');
  await expect(page.getByRole('heading', { name: '选择学校' })).toBeFocused({ timeout: 4000 });
  await expect(page.getByRole('button', { name: /星禾艺术学校/ })).toBeEnabled();
  await page.screenshot({ path: '/private/tmp/ssx-login/multi-bound-schools.png' });
  await page.getByRole('button', { name: /云谷科技培训学校/ }).click();
  await expectCurrentSchool(page, '云谷科技培训学校');
});

test('phone login opens a dedicated verification page and returns to the entered number', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const testTime = new Date('2026-11-19T12:00:00+08:00');
  await page.clock.install({ time: testTime });
  await page.clock.pauseAt(new Date(testTime.getTime() + 1000));
  await page.goto(route);
  await expect(page.getByRole('heading', { name: '手机号登录' })).toBeVisible();
  await expect(page.getByLabel('验证码', { exact: true })).toHaveCount(0);
  const phone = page.getByLabel('手机号', { exact: true });
  await phone.fill('123456');
  await page.getByRole('button', { name: '下一步' }).click();
  const formatAlert = page.getByRole('dialog', { name: '手机号格式不正确' });
  await expect(formatAlert).toHaveText(/^手机号格式不正确\s*我知道了$/);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText('验证码已发送', { exact: true })).toHaveCount(0);
  await formatAlert.getByRole('button', { name: '我知道了', exact: true }).click();
  await page.clock.runFor(300);
  await expect(formatAlert).toBeHidden();
  await expect(phone).toHaveValue('123456');
  await phone.fill('13700137000');
  await page.getByRole('button', { name: '下一步' }).click();
  const privacy = page.getByRole('dialog', { name: '服务协议及隐私保护' });
  await expect(privacy).toBeVisible();
  await expect(privacy).toHaveClass(/sheet--selection/);
  await expect(privacy.locator('.sheet-handle')).toBeVisible();
  await expect(privacy.getByRole('button', { name: '关闭弹层' })).toBeVisible();
  await privacy.getByRole('button', { name: '不同意', exact: true }).click();
  await page.clock.runFor(350);
  await expect(privacy).toBeHidden();
  await expect(phone).toHaveValue('13700137000');
  await expect(page.getByRole('checkbox', { name: '阅读并同意' })).not.toBeChecked();
  await expect(page.getByText('验证码已发送', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '下一步' }).click();
  await privacy.getByRole('button', { name: '同意并登录', exact: true }).click();
  await expect(privacy.getByRole('button', { name: '发送中', exact: true })).toBeDisabled();
  await expect(page.getByRole('heading', { name: '输入验证码' })).toHaveCount(0);
  await page.clock.runFor(600);
  await expect(page.getByRole('heading', { name: '输入验证码' })).toBeFocused();
  await expect(page.getByText('验证码已发送', { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('接收手机号 13700137000');
  const code = page.getByRole('textbox', { name: '验证码' });
  const cells = page.locator('.ssx-verification-code-cell');
  await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(cells).toHaveCount(6);
  await expect(phone).toHaveCount(0);
  await page.screenshot({ path: '/private/tmp/ssx-login/verification-page.png' });
  await expect(page.getByRole('button', { name: '登录', exact: true })).toHaveCount(0);
  const resend = page.getByRole('button', { name: /重新发送/ });
  await expect(resend).toHaveText('60 秒后重新发送');
  await expect(resend).toBeDisabled();
  await code.pressSequentially('12345');
  await expect(cells.nth(5)).toHaveAttribute('data-current', 'true');
  await code.click({ position: { x: 12, y: 24 } });
  await code.press('Backspace');
  await expect(cells).toHaveText(['1', '2', '3', '4', '', '']);
  await expect(cells.nth(4)).toHaveAttribute('data-current', 'true');
  await code.press('Home');
  await code.press('9');
  await expect(code).toHaveValue('12349');
  await code.fill('000000');
  await expect(page.getByRole('region', { name: '轻提示' }).getByText('验证码错误', { exact: true })).toBeVisible();
  await expect(code).toHaveValue('');
  await expect(code).toBeFocused();
  await page.clock.fastForward(59_000);
  await expect(resend).toHaveText('1 秒后重新发送');
  await expect(resend).toBeDisabled();
  await page.clock.fastForward(1000);
  await expect(resend).toHaveText('重新发送验证码');
  await expect(resend).toBeEnabled();
  await code.fill('12345');
  await resend.click();
  await expect(page.getByText('验证码已发送', { exact: true })).toBeVisible();
  await expect(resend).toHaveText('60 秒后重新发送');
  await expect(resend).toBeDisabled();
  await expect(code).toHaveValue('');
  await page.getByRole('button', { name: 'App 返回' }).click();
  await expect(page.getByRole('heading', { name: '手机号登录' })).toBeFocused();
  await expect(phone).toHaveValue('13700137000');
  await expect(page.getByLabel('验证码', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '下一步' }).click();
  await page.clock.runFor(600);
  await expect(resend).toBeDisabled();
  await code.pressSequentially('123456');
  await expect(page.getByRole('heading', { name: '选择学校' })).toBeFocused();
});

test('App prospective customers exposes the filter beside search and keeps sorting in More', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${route}&chrome=app&workbenchVersion=v1`);
  await page.getByRole('button', { name: '账号登录' }).click();
  await enterAccount(page, 'teacher@example.com');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByRole('button', { name: /待跟进/ }).click();

  const search = page.getByRole('search', { name: '搜索客户区域' });
  const filter = search.locator('.search-actions').getByRole('button', { name: '筛选客户', exact: true });
  await filter.click();
  const filterSheet = page.getByRole('dialog', { name: '筛选客户', exact: true });
  await expect(filterSheet).toBeVisible();
  const status = page.locator('.app-page-top .preview-system-status');
  await expect(status).toBeVisible();
  await expect(filterSheet).toHaveClass(/sheet--selection/);
  await expect(filterSheet.locator('.sheet-handle')).toBeVisible();
  await expect(filterSheet).toHaveCSS('width', '390px');
  await expect(page.locator('.side-drawer-backdrop')).toHaveCount(0);
  await filterSheet.getByRole('button', { name: /中心名称/ }).click();
  const campusPicker = page.getByRole('dialog', { name: '选择中心名称', exact: true });
  await campusPicker.getByRole('button', { name: '搜索中心名称', exact: true }).click();
  const campusSearch = page.getByRole('dialog', { name: '搜索中心名称', exact: true });
  await expect(campusSearch.getByRole('textbox')).toBeFocused();
  await campusSearch.getByRole('textbox').fill('无匹配中心');
  await expect(campusSearch.getByText('没有匹配的选项')).toBeVisible();
  await campusSearch.getByRole('button', { name: '取消', exact: true }).click();
  await expect(campusPicker.getByRole('button', { name: '搜索中心名称', exact: true })).toBeFocused();
  await campusPicker.getByRole('button', { name: '取消', exact: true }).click();
  await filterSheet.getByRole('button', { name: '关闭弹层' }).click();
  await expect(filter).toBeFocused();

  const more = page.getByRole('button', { name: '更多', exact: true });
  await expect(more.locator('svg')).toHaveCSS('width', '20px');
  await expect(more).toHaveCSS('width', '40px');
  await expect(more).toHaveCSS('box-shadow', 'none');
  const beforeMenu = await more.boundingBox();
  await more.click();
  const menu = page.getByRole('menu', { name: '更多操作' });
  await expect(menu.getByRole('menuitem', { name: '排序', exact: true })).toBeVisible();
  expect(await more.boundingBox()).toEqual(beforeMenu);
  await expect(more).toHaveCSS('box-shadow', /inset/);
  await expect(menu.getByRole('menuitem', { name: '批量管理', exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: '筛选', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(more).toHaveCSS('box-shadow', 'none');
  await search.getByRole('button', { name: '搜索客户', exact: true }).click();
  const customerSearch = page.getByRole('dialog', { name: '搜索客户', exact: true });
  const customerInput = customerSearch.getByRole('textbox');
  await expect(customerInput).toBeFocused();
  await customerInput.fill('廖小龙');
  await expect(customerSearch.getByRole('listitem')).toHaveCount(1);
  await customerSearch.getByRole('button', { name: '廖小龙客户主页' }).click();
  await expect(page.getByText('廖小龙 · 客户主页请在现有业务系统中办理', { exact: true })).toBeVisible();
  await expect(page).not.toHaveURL(/customer-info/);
  await expect(customerInput).toHaveValue('廖小龙');
  await customerSearch.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByRole('main', { name: '意向客户', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(page.getByRole('region', { name: '我的待办', exact: true })).toBeVisible();
});

test('v2 登录首页切换手机/账号登录，选校后可点账号密码登录且无绑定流程', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app');

  const scroll = await page.locator('main.product-scroll').evaluate(el => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(scroll.scrollHeight).toBeLessThanOrEqual(scroll.clientHeight);

  const tabs = page.getByRole('tablist', { name: '登录方式' });
  await expect(tabs.getByRole('tab', { name: '手机号登录', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.getByRole('tab', { name: '账号登录', exact: true })).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByText('其他登录方式')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '微信登录' })).toHaveCount(0);

  // 手机登录与账号登录卡片保持同高（账号登录多出的内容由手机登录下方的占位留白补齐），
  // 切到账号登录不改变卡片高度也不触发页面滚动
  const phoneCard = (await page.locator('.teacher-login-card').boundingBox())!;
  await tabs.getByRole('tab', { name: '账号登录', exact: true }).click();
  await expect(page.getByLabel('工作账号', { exact: true })).toBeVisible();
  await expect.poll(async () => (await page.locator('.teacher-login-card').boundingBox())!.height).toBeCloseTo(phoneCard.height, 0);
  const accountScroll = await page.locator('main.product-scroll').evaluate(el => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(accountScroll.scrollHeight).toBeLessThanOrEqual(accountScroll.clientHeight);
  await tabs.getByRole('tab', { name: '手机号登录', exact: true }).click();

  // 非可登录手机号点击下一步：弹窗提示暂无可登录学校，支持「换号码登录」和「账号登录」
  await page.getByLabel('手机号', { exact: true }).fill('13800138000');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  const noSchoolDialog = page.getByRole('dialog', { name: '暂无可登录学校' });
  await expect(noSchoolDialog).toContainText('138****8000');
  await expect(noSchoolDialog.getByRole('button', { name: '账号登录', exact: true })).toBeVisible();
  await noSchoolDialog.getByRole('button', { name: '换号码登录', exact: true }).click();
  await expect(page.getByLabel('手机号', { exact: true })).toHaveValue('');

  // 手机登录 -> 验证码 -> 选择学校 -> 底部是「账号密码登录」，点击进入账号登录 tab
  await verifyPhone(page, '下一步', '13700137000');
  await expect(page.getByRole('heading', { name: '选择学校', exact: true })).toBeVisible();
  const accountEntry = page.getByRole('button', { name: '账号密码登录', exact: true });
  await expect(accountEntry).toBeVisible();
  await accountEntry.click();
  await expect(tabs.getByRole('tab', { name: '账号登录', exact: true })).toHaveAttribute('aria-selected', 'true');

  // 未输入直接点登录使用 Toast 提示
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByText('请输入工作账号', { exact: true })).toBeVisible();

  // 账号密码错误：按钮先 loading 3 秒，再弹窗提示联系管理员；正确后直接登录（不再进入绑定手机号）
  await page.getByLabel('工作账号', { exact: true }).fill('new@example.com');
  await page.getByLabel('密码', { exact: true }).fill('000000');
  await page.getByRole('checkbox', { name: '阅读并同意' }).check();
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('button', { name: '登录中' })).toBeVisible();
  const errorDialog = page.getByRole('dialog', { name: '账号或密码错误' });
  await expect(errorDialog).toContainText('请联系学校管理员');
  await errorDialog.getByRole('button', { name: '我知道了', exact: true }).click();

  await enterAccount(page, 'new@example.com');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('button', { name: '登录中' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '绑定手机号' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '当前校区：青禾美术学校' })).toBeVisible();
});
