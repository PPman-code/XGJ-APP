import { test, expect } from '@playwright/test';

test('shared selection content preserves immediate and draft selection modes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/#/mobile?component=popup&theme=light');
  const instant = page.getByRole('button', { name: '即时单选', exact: true });
  await instant.click();
  let sheet = page.getByRole('dialog', { name: '即时单选示例' });
  await expect(sheet.locator('.sheet-heading h2')).toHaveCSS('font-size', '16px');
  await expect(sheet.locator('.sheet-close-icon')).toHaveCSS('width', '18px');
  await expect(sheet.locator('.sheet-close-icon')).toHaveCSS('height', '18px');
  const close = sheet.getByRole('button', { name: '关闭弹层' });
  await expect(close).toHaveCSS('width', '40px');
  await expect(close).toHaveCSS('height', '40px');
  await expect(sheet.locator('.sheet-footer')).toHaveCount(0);
  await sheet.getByRole('radio', { name: '宽松' }).click();
  await expect(sheet).toBeHidden();
  await expect(instant).toBeFocused();
  await instant.click();
  await sheet.getByRole('radio', { name: '宽松' }).click();
  await expect(sheet).toBeHidden();

  const multiple = page.getByRole('button', { name: '多选列表', exact: true });
  await multiple.click();
  sheet = page.getByRole('dialog', { name: '多选列表示例' });
  await sheet.getByRole('button', { name: '宽松', exact: true }).click();
  await sheet.getByRole('button', { name: '关闭弹层' }).click();
  await multiple.click();
  await expect(sheet.getByRole('button', { name: '宽松', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await sheet.getByRole('button', { name: '宽松', exact: true }).click();
  await sheet.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByText('多选结果：默认、宽松', { exact: true })).toBeVisible();
  await multiple.click();
  await sheet.getByRole('button', { name: '默认', exact: true }).click();
  await sheet.getByRole('button', { name: '取消', exact: true }).click();
  await multiple.click();
  await expect(sheet.getByRole('button', { name: '默认', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByRole('button', { name: '宽松', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: '取消', exact: true }).click();
});

for (const width of [360, 390, 430]) {
  test(`long sheet scrolls while heading and footer remain visible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/#/mobile?component=popup&theme=light');
    const trigger = page.getByRole('button', { name: '长内容弹层', exact: true });
    await trigger.click();
    const sheet = page.getByRole('dialog', { name: '长内容弹层示例' });
    const content = sheet.locator('.sheet-content');
    const footer = sheet.locator('.sheet-footer');
    await expect(sheet).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await expect(footer.getByRole('button', { name: '知道了' })).toBeVisible();
    await expect(content).toHaveCSS('scrollbar-width', 'none');
    expect(await content.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    const before = await footer.boundingBox();
    await content.hover();
    await page.mouse.wheel(0, 800);
    await expect.poll(() => content.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await expect(sheet.getByRole('heading')).toBeVisible();
    const after = await footer.boundingBox();
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
    expect(after!.y + after!.height).toBeLessThanOrEqual(640);
    expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await sheet.screenshot({ path: `test-results/sheet-long-${width}.png` });
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

test('selection sheet cancels drafts and confirms from its fixed footer', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/#/mobile?component=popup&theme=dark');
  const trigger = page.getByRole('button', { name: '选择弹层', exact: true });
  await trigger.click();
  let sheet = page.getByRole('dialog', { name: '选择弹层示例' });
  await sheet.getByRole('radio', { name: '宽松' }).click();
  await sheet.locator('.sheet-footer').getByRole('button', { name: '取消' }).click();
  await expect(page.getByText('当前选择：默认', { exact: true })).toBeVisible();
  await trigger.click();
  sheet = page.getByRole('dialog', { name: '选择弹层示例' });
  await expect(sheet.getByRole('radio', { name: '默认' })).toBeChecked();
  await sheet.getByRole('radio', { name: '宽松' }).click();
  await sheet.locator('.sheet-footer').getByRole('button', { name: '确认' }).click();
  await expect(page.getByText('当前选择：宽松', { exact: true })).toBeVisible();
});

test('only the selection example can be dismissed by dragging its heading', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/#/mobile?component=popup&theme=light');
  for (const example of ['即时单选', '填写表单']) {
    await page.getByRole('button', { name: example, exact: true }).click();
    const sheet = page.getByRole('dialog', { name: example === '即时单选' ? '即时单选示例' : example });
    await expect(sheet).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    const heading = await sheet.getByRole('heading').boundingBox();
    const x = heading!.x + heading!.width / 2;
    const y = heading!.y + heading!.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, Math.min(y + 180, 690), { steps: 12 });
    await page.mouse.up();
    if (example === '即时单选') {
      await expect(sheet).toBeHidden();
      await expect(page.getByText('当前选择：默认', { exact: true })).toBeVisible();
    } else {
      await expect(sheet).toBeVisible();
      await expect(sheet.locator('.sheet-handle')).toHaveCount(0);
      await sheet.getByRole('textbox', { name: '名称' }).fill('课堂反馈');
      await sheet.getByRole('button', { name: '关闭弹层' }).click();
      const confirm = page.getByRole('dialog', { name: '放弃本次修改？' });
      await confirm.getByRole('button', { name: '继续编辑' }).click();
      await expect(sheet.getByRole('textbox', { name: '名称' })).toHaveValue('课堂反馈');
      await sheet.getByRole('button', { name: '保存', exact: true }).click();
      await expect(page.getByRole('status')).toHaveText('已保存：课堂反馈');
    }
  }
});

test('multi-step editing returns one level and preserves the parent draft', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/#/mobile?component=popup&theme=dark');
  const trigger = page.getByRole('button', { name: '多步骤填写', exact: true });
  await trigger.click();
  const parent = page.getByRole('dialog', { name: '多步骤填写' });
  const child = page.getByRole('dialog', { name: '填写备注' });
  const name = parent.getByRole('textbox', { name: '名称' });
  await name.fill('家长回访');
  const parentHeight = (await parent.boundingBox())!.height;
  await parent.getByRole('button', { name: '填写备注' }).click();
  const back = child.getByRole('button', { name: '返回' });
  await expect(back).toHaveCSS('grid-column-start', '1');
  await expect(child.getByRole('button', { name: '关闭弹层' })).toHaveCount(0);
  expect((await child.boundingBox())!.height).toBeCloseTo(parentHeight);
  await child.getByRole('textbox', { name: '备注' }).fill('当前步骤的临时内容');
  await back.click();
  await page.getByRole('dialog', { name: '放弃本次修改？' }).getByRole('button', { name: '放弃修改' }).click();
  await expect(name).toHaveValue('家长回访');
  await parent.getByRole('button', { name: '填写备注' }).click();
  const note = child.getByRole('textbox', { name: '备注' });
  await expect(note).toHaveValue('');
  await note.fill('周五联系');
  await child.getByRole('button', { name: '保存备注' }).click();
  await expect(parent.getByText('备注：周五联系')).toBeVisible();
  await parent.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('已保存：家长回访 · 周五联系');
  await expect(trigger).toBeFocused();
});
