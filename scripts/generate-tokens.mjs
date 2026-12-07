import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

import {
  compilePaletteCss,
  compileRoleCss,
  compileSemanticCss,
  compileModuleColorsCss,
  createTokenCatalogModule,
  validateMainPalette,
  validateRoles,
  validateSemanticTokens,
} from './token-tools.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function readJson(fileName) {
  return JSON.parse(readFileSync(resolve(projectRoot, fileName), 'utf8'));
}

/**
 * 分层结构：
 * - palette.json：Arco 主色板（14 色系 × 亮/暗 × 10 档 + 固定单色），唯一色板。
 * - roles.json：公共角色的浅深色族映射；黑白透明度由单色派生。
 * - tokens.json：通用语义 token。
 * - tokens-specialized.json：组件语义 token（标签 / 遮罩 / 阴影 / 气泡等标准色，引主色板或角色）。
 * - module-colors.json：模块专属色（头像 / AIRA / 我的 / App 导航），平铺 light/dark HEX，
 *   直接生成 `--color-*`，不经过 palette/role 层。
 */
export function createTokenOutputs() {
  const palette = readJson('design-system/tokens/palette.json');
  const roles = readJson('design-system/tokens/roles.json');
  const commonTokens = readJson('design-system/tokens/tokens.json');
  const specializedColors = readJson('design-system/tokens/tokens-specialized.json').color;
  const moduleColors = readJson('design-system/tokens/module-colors.json');

  for (const group of Object.keys(specializedColors)) {
    if (Object.hasOwn(commonTokens.color, group)) {
      throw new Error(`color.${group} 在通用 Token 和组件 Token 中重复定义`);
    }
  }
  const tokens = { ...commonTokens, color: { ...commonTokens.color, ...specializedColors } };

  validateMainPalette(palette);
  validateRoles(palette, roles);
  validateSemanticTokens(palette, roles, tokens, specializedColors);

  return {
    'src/styles/palette.css': compilePaletteCss(palette),
    'src/styles/roles.css': compileRoleCss(palette, roles),
    'src/styles/tokens.css': compileSemanticCss(palette, roles, tokens, specializedColors),
    'src/styles/module-colors.css': compileModuleColorsCss(moduleColors),
    'src/handoff/token-catalog.generated.ts': createTokenCatalogModule(palette, roles, tokens, moduleColors, specializedColors),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [fileName, content] of Object.entries(createTokenOutputs())) {
    const outputPath = resolve(projectRoot, fileName);
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, content, 'utf8');
    console.log(`已生成 ${outputPath}`);
  }
}
