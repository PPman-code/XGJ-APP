import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`component gallery exposes Tabs examples with independent focus and generated IDs in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/#/mobile?theme=${theme}`);
    const section = page.getByRole('region', { name: '标签页 Tabs', exact: true });
    await expect(section).toBeVisible();
    const first = section.getByRole('tablist', { name: '等分页签示例', exact: true });
    const primary = section.getByRole('tablist', { name: '首层页签示例', exact: true });
    const content = section.getByRole('tablist', { name: '内容宽度页签示例', exact: true });
    await expect(first).toHaveCSS('height', '48px');
    await expect(primary).toHaveCSS('height', '56px');
    await expect(content).toHaveAttribute('data-indicator', 'label');
    const ids = await section.getByRole('tab').evaluateAll(elements => elements.map(el => el.id));
    expect(new Set(ids).size).toBe(ids.length);
    await first.getByRole('tab', { name: '待沟通 (2)', exact: true }).click();
    await expect(section.getByRole('tabpanel', { name: '待沟通内容', exact: true })).toHaveText('当前：待沟通 · 2 条');
    await primary.getByRole('tab').first().focus();
    await primary.getByRole('tab').first().press('End');
    await expect(primary.getByRole('tab').last()).toBeFocused();
    await expect(first.getByRole('tab', { name: '待沟通 (2)', exact: true })).toHaveAttribute('aria-selected', 'true');
    await content.getByRole('tab', { name: '完整转写', exact: true }).click();
    await expect(section.getByRole('tabpanel', { name: '完整转写内容', exact: true })).toBeVisible();
    await section.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `outputs/tabs-examples-${theme}.png`, animations: 'disabled' });
  });
}


test('tabs indicator follows selection, content width, resize and reduced-motion preferences', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/mobile?theme=light');
  const section = page.getByRole('region', { name: '标签页 Tabs', exact: true });
  const fixed = section.getByRole('tablist', { name: '等分页签示例', exact: true });
  const content = section.getByRole('tablist', { name: '内容宽度页签示例', exact: true });
  async function checkAlignment(bar: import('@playwright/test').Locator, fullWidth = false) {
    const line = bar.locator('.ssx-tabs-indicator');
    const selected = bar.locator('[aria-selected="true"]');
    await expect.poll(async () => {
      const a = (await line.boundingBox())!, b = (await selected.boundingBox())!;
      return Math.abs(a.x + a.width / 2 - b.x - b.width / 2);
    }).toBeLessThan(1);
    if (fullWidth) await expect.poll(async () => Math.abs((await line.boundingBox())!.width - (await selected.boundingBox())!.width)).toBeLessThan(1);
    else await expect(line).toHaveCSS('width', '24px');
  }
  await checkAlignment(fixed);
  await expect(fixed.locator('.ssx-tabs-indicator')).toHaveCSS('transition-duration', '0.22s, 0.22s');
  await fixed.getByRole('tab').last().click();
  await checkAlignment(fixed);
  await fixed.getByRole('tab').nth(1).click();
  await fixed.getByRole('tab').first().click();
  await checkAlignment(fixed);
  await content.getByRole('tab').last().click();
  await checkAlignment(content, true);
  await page.setViewportSize({ width: 430, height: 844 });
  await checkAlignment(fixed);
  await checkAlignment(content, true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(fixed.locator('.ssx-tabs-indicator')).toHaveCSS('transition-property', 'none');
  expect(await fixed.locator('.ssx-tabs-indicator').evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThanOrEqual(0.001);
  await fixed.getByRole('tab').last().click();
  await checkAlignment(fixed);
});
