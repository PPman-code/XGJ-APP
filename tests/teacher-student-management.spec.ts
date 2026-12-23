import { expect, test } from '@playwright/test';

test('home and workbench share student management with source-aware return and enrollment', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('ssx-teacher-app-demo-login-v1', JSON.stringify({
      schoolId: 'xinghe',
      bindings: [{ schoolId: 'xinghe', phone: '13700137000' }],
      demoBindingsInitialized: true,
    }));
  });
  await page.goto('/#/pages/teacher-app/v1?theme=light&chrome=app&workbenchVersion=v4');
  const homeEntry = page.getByRole('region', { name: '常用功能', exact: true }).getByRole('button', { name: '学员', exact: true });
  await homeEntry.click();
  await expect(page.getByRole('main', { name: '学员管理', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(homeEntry).toBeVisible();

  await page.getByRole('button', { name: '工作台', exact: true }).click();
  await page.locator('.workbench-modules').getByRole('button', { name: '学员管理', exact: true }).click();

  const list = page.getByRole('main', { name: '学员管理', exact: true });
  const rows = list.locator('.management-student-row');
  await expect(rows).toHaveCount(16);
  await page.getByRole('button', { name: '切换查看范围，当前我的', exact: true }).click();
  await expect(rows).toHaveCount(20);
  await list.getByRole('button', { name: /^待沟通 .*位$/ }).click();
  await expect(page.getByRole('main', { name: '待沟通学员', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回学员管理', exact: true }).click();

  const search = list.getByRole('textbox', { name: '搜索学员', exact: true });
  await search.fill('陈小宇');
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  const profile = page.getByRole('main', { name: '学员详情', exact: true });
  await expect(profile.getByRole('region', { name: '学员信息', exact: true })).toContainText('陈小宇');
  const bindingTrigger = profile.getByRole('button', { name: '打开师生信绑定', exact: true });
  await bindingTrigger.click();
  const binding = page.getByRole('dialog', { name: '师生信绑定', exact: true });
  await expect(binding.getByRole('img', { name: '师生信绑定二维码', exact: true })).toHaveAttribute('src', /^data:image\/png;base64,/);
  const downloadEvent = page.waitForEvent('download');
  await binding.getByRole('button', { name: '保存二维码', exact: true }).click();
  expect((await downloadEvent).suggestedFilename()).toBe('师生信绑定-陈小宇.png');
  await binding.getByRole('button', { name: '解除晴天微信绑定', exact: true }).click();
  await expect(binding.getByRole('list', { name: '已绑定微信' }).getByRole('listitem')).toHaveCount(3);
  await binding.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await expect(bindingTrigger).toBeFocused();
  await bindingTrigger.click();
  await expect(binding.getByRole('list', { name: '已绑定微信' }).getByRole('listitem')).toHaveCount(3);
  await binding.getByRole('button', { name: '关闭弹层', exact: true }).click();
  await profile.getByRole('button', { name: '查看陈小宇完整资料', exact: true }).click();
  await expect(page.getByRole('main', { name: '学员资料', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回学员详情', exact: true }).click();

  await profile.getByRole('button', { name: '报名收费', exact: true }).click();
  await expect(page.getByRole('main', { name: '报名收费', exact: true })).toContainText('陈小宇');
  await page.getByRole('button', { name: '返回', exact: true }).click();
  await expect(profile).toBeVisible();
  await page.getByRole('button', { name: '返回学员列表', exact: true }).click();
  await expect(search).toHaveValue('陈小宇');
  await page.getByRole('button', { name: '返回工作台', exact: true }).click();
  await expect(page.locator('.workbench-modules')).toBeVisible();
});
