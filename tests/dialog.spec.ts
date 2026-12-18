import { test, expect } from '@playwright/test';

const exampleNames = [
  '输入框 · 有说明',
  '输入框 · 无说明',
  '三行输入框 · 字数限制',
  '文字按钮 · 单按钮',
  '文字按钮 · 双按钮',
  '实底按钮 · 单按钮',
  '实底按钮 · 双按钮',
];

for (const theme of ['light', 'dark']) {
  test(`dialog preview displays text and filled button variants in ${theme}`, async ({ page }) => {
    await page.goto(`/#/mobile?theme=${theme}&component=dialog`);
    const examples = page.getByRole('region', { name: '对话框', exact: true });
    await expect(examples.getByRole('button')).toHaveText(exampleNames);

    for (const [style, primary] of [['文字按钮', 'text'], ['实底按钮', 'primary']]) {
      for (const count of ['单按钮', '双按钮']) {
        const trigger = examples.getByRole('button', { name: `${style} · ${count}`, exact: true });
        await trigger.click();
        const dialog = page.getByRole('dialog', { name: '提示', exact: true });
        const buttons = dialog.getByRole('button');
        await expect(buttons).toHaveText(count === '单按钮' ? ['确定'] : ['取消', '确定']);
        const confirm = dialog.getByRole('button', { name: '确定', exact: true });
        await expect(confirm).toHaveClass(new RegExp(`button--${primary}`));
        if (count === '双按钮') {
          await expect(dialog.getByRole('button', { name: '取消', exact: true })).toHaveClass(
            primary === 'text' ? /button--text/ : /button--soft/,
          );
        }
        await confirm.click();
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    }
    const counted = examples.getByRole('button', { name: '三行输入框 · 字数限制', exact: true });
    await counted.click();
    const note = page.getByRole('dialog', { name: '填写备注', exact: true });
    const textarea = note.getByRole('textbox', { name: '备注', exact: true });
    await expect(note.getByText('0/200', { exact: true })).toBeVisible();
    await textarea.fill('字'.repeat(201));
    await expect(textarea).toHaveValue('字'.repeat(200));
    await expect(note.getByText('200/200', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(counted).toBeFocused();
  });
}

test('form dialogs place the input 16px after the preceding title or description', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/#/mobile?theme=light&component=dialog');
  for (const scenario of ['有说明', '无说明']) {
    const trigger = page.getByRole('button', { name: `输入框 · ${scenario}`, exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: '修改标题', exact: true });
    const inputBox = dialog.locator('.ssx-input-body');
    const heading = (await dialog.getByRole('heading').boundingBox())!;
    const input = (await inputBox.boundingBox())!;
    const description = dialog.getByText('请输入新的标题。', { exact: true });
    if (scenario === '有说明') {
      const copy = (await description.boundingBox())!;
      expect(copy.y - heading.y - heading.height).toBeCloseTo(8, 0);
      expect(input.y - copy.y - copy.height).toBeCloseTo(16, 0);
    } else {
      await expect(description).toHaveCount(0);
      expect(input.y - heading.y - heading.height).toBeCloseTo(16, 0);
    }
    await dialog.getByRole('textbox', { name: '新标题' }).fill('课程安排');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});
