import { test, expect } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`Tag sizes stay independent of parent typography in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1600 });
    await page.goto(`/#/mobile?component=tag&theme=${theme}`);
    const section = page.getByRole('region', { name: '标签 Tag', exact: true });
    for (const [size, height, padding, roundedPadding] of [['sm', 18, 4, 8], ['md', 20, 4, 8], ['lg', 24, 6, 12]] as const) {
      const sample = section.locator(`.ssx-tag[data-size="${size}"]`).first();
      await expect(sample).toHaveCSS('height', `${height}px`);
      await expect(sample).toHaveCSS('font-size', '12px');
      await expect(sample).toHaveCSS('font-weight', '400');
      await expect(sample).toHaveCSS('padding-left', `${padding}px`);
      const rounded = section.locator(`.ssx-tag[data-size="${size}"][data-round="true"]`).first();
      await expect(rounded).toHaveCSS('height', `${height}px`);
      await expect(rounded).toHaveCSS('padding-left', `${roundedPadding}px`);
    }
    const functions = section.getByRole('region', { name: '功能标签' });
    await expect(functions.locator('.ssx-tag')).toHaveText(['默认', '推荐', '已完成', '待处理', '需重试']);
    const inset = section.getByRole('region', { name: '浅灰容器' });
    await expect(inset.locator('.tag-example-inset')).toHaveCSS('background-color', theme === 'light' ? 'rgb(247, 248, 250)' : 'rgb(72, 72, 73)');
    for (const tone of ['neutral', 'brand', 'success', 'warning', 'danger']) {
      const selector = `.ssx-tag[data-tone="${tone}"]`;
      const colors = await functions.locator(selector).evaluate(el => {
        const { color, backgroundColor } = getComputedStyle(el);
        return { color, backgroundColor };
      });
      await expect(inset.locator(selector)).toHaveCSS('color', colors.color);
      await expect(inset.locator(selector)).toHaveCSS('background-color', colors.backgroundColor);
    }
    const palette = section.getByRole('region', { name: '色板标签' });
    await expect(palette.locator('.ssx-tag[data-palette-color]')).toHaveCount(14);
    await expect(section.locator('.ssx-tag[data-variant="solid"], .ssx-tag[data-variant="outline"], .ssx-tag[data-variant="dashed"]')).toHaveCount(0);
    const styles = await section.locator('.ssx-tag').evaluateAll(tags => {
      function luminance(color: string) {
        const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
          .map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      }
      return tags.map(tag => {
        const style = getComputedStyle(tag);
        const [low, high] = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => a - b);
        return { label: tag.textContent, contrast: (high + 0.05) / (low + 0.05), border: style.borderTopWidth };
      });
    });
    for (const style of styles) {
      expect(style.border).toBe('0px');
      expect(style.contrast, style.label ?? '').toBeGreaterThanOrEqual(4.5);
    }
    await section.screenshot({ path: `/tmp/ssx-tags-${theme}.png` });

    // A single L3 foreground must drive both functional Tag samples.
    await page.locator('html').evaluate(el => {
      for (const tone of ['success', 'warning', 'danger']) el.style.setProperty(`--color-text-${tone}`, 'rgb(1, 2, 3)');
    });
    for (const tone of ['success', 'warning', 'danger']) {
      const selector = `.ssx-tag[data-tone="${tone}"]`;
      await expect(functions.locator(selector)).toHaveCSS('color', 'rgb(1, 2, 3)');
      await expect(inset.locator(selector)).toHaveCSS('color', 'rgb(1, 2, 3)');
    }
  });
}
