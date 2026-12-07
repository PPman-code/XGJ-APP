import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`loading variants and reduced motion in ${theme}`, async ({ page }) => {
    await page.goto(`/#/mobile?theme=${theme}`);
    const examples = page.getByRole('region', { name: '加载 Loading', exact: true });
    for (const [size, pixels] of [['sm', '24px'], ['md', '28px'], ['lg', '32px']]) {
      const row = examples.locator(`.loading-demo-sizes > [data-size="${size}"]`);
      await expect(row.locator('.ssx-loading-spinner').first()).toHaveCSS('width', pixels);
      await expect(row.locator('.ssx-loading-spinner').first()).toHaveCSS('height', pixels);
      await expect(row.locator('.ssx-loading-spinner').first()).toHaveAttribute('data-icon', 'loading');
      await expect(row.locator('.ssx-loading-spinner').first()).toHaveCSS('mask-image', /icons\/loading\/ring-mask\.svg/);
    }
    const spinner = examples.locator('.ssx-loading-spinner').first();
    // Every phase must rotate around the same layout centre at the final size.
    const centres = await spinner.evaluate(el => {
      const animation = el.getAnimations()[0];
      animation.pause();
      return [0, 100, 200, 400, 600].map(time => {
        animation.currentTime = time;
        const box = el.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      });
    });
    for (const centre of centres) {
      expect(centre.x).toBeCloseTo(centres[0].x, 1);
      expect(centre.y).toBeCloseTo(centres[0].y, 1);
    }
    await expect(examples.locator('.ssx-loading-dots i')).toHaveCount(3);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const graphic of await examples.locator('.ssx-loading-spinner, .ssx-loading-dots i').all()) await expect(graphic).toHaveCSS('animation-name', 'none');
    await examples.getByRole('button', { name: '重试', exact: true }).click();
    await expect(examples).toContainText('正在重新加载…');
  });
}

test('refresh failure can retry and active requests reject duplicate gestures', async ({ page }) => {
  await page.goto('/#/mobile');
  const region = page.getByRole('region', { name: '加载 Loading', exact: true });
  const viewport = region.getByLabel('下拉刷新演示列表', { exact: true });
  const indicator = region.locator('.pull-refresh');
  await region.getByRole('button', { name: '成功模式', exact: true }).click();
  await viewport.scrollIntoViewIfNeeded();
  async function touchPull() {
    const box = (await viewport.boundingBox())!;
    const touch = (y: number) => ({ identifier: 1, clientX: box.x + box.width - 8, clientY: box.y + y });
    await viewport.dispatchEvent('touchstart', { touches: [touch(20)] });
    await viewport.dispatchEvent('touchmove', { touches: [touch(200)] });
    await viewport.dispatchEvent('touchend', { touches: [] });
  }
  await touchPull();
  await expect(indicator).toHaveAttribute('data-state', 'error');
  await expect(region).toContainText('模拟完成 0 次');
  await region.getByRole('button', { name: '失败模式', exact: true }).click();
  await touchPull();
  await expect(indicator).toHaveAttribute('data-state', 'refreshing');
  await touchPull();
  await expect(indicator).toHaveAttribute('data-state', 'success');
  await expect(region).toContainText('模拟完成 1 次');
});
