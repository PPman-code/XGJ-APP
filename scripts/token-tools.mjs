import valueParser from 'postcss-value-parser';

const referencePattern = /\{([^{}]+)\}/g;

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function withoutMeta(value) {
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'meta'));
}

function getPath(root, path) {
  return path.split('.').reduce((current, segment) => {
    if (!isObject(current) || !(segment in current)) return undefined;
    return current[segment];
  }, root);
}

export function resolveTokenTree(palette, tokens) {
  const cleanPalette = withoutMeta(palette);
  const cleanTokens = withoutMeta(tokens);
  const root = { ...cleanPalette, ...cleanTokens };
  const cache = new Map();

  function resolveReference(path, stack) {
    if (stack.includes(path)) {
      throw new Error(`循环 token 引用: ${[...stack, path].join(' -> ')}`);
    }
    if (cache.has(path)) return cache.get(path);

    const referencedValue = getPath(root, path);
    if (referencedValue === undefined) {
      throw new Error(`未知 token 引用: ${path}`);
    }
    if (isObject(referencedValue)) {
      throw new Error(`token 引用必须指向具体值: ${path}`);
    }

    const resolved = resolveValue(referencedValue, [...stack, path]);
    cache.set(path, resolved);
    return resolved;
  }

  function resolveValue(value, stack) {
    if (typeof value !== 'string') return value;

    const matches = [...value.matchAll(referencePattern)];
    if (matches.length === 0) return value;
    if (matches.length === 1 && matches[0][0] === value) {
      return resolveReference(matches[0][1], stack);
    }

    return value.replace(referencePattern, (_, path) => String(resolveReference(path, stack)));
  }

  function resolveNode(node, path = []) {
    if (!isObject(node)) return resolveValue(node, path);
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [key, resolveNode(value, [...path, key])]),
    );
  }

  return resolveNode(cleanTokens);
}

function kebabCase(value) {
  if (/^-\d+$/.test(value)) return `negative-${value.slice(1)}`;
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}(?:[0-9A-F]{2})?$/;
const CJK_UNIFIED_IDEOGRAPH_PATTERN = /\p{Unified_Ideograph}/u;
const PALETTE_FAMILY_NAME_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
const PALETTE_PURPOSE_WORDS = new Set([
  'background',
  'border',
  'brand',
  'button',
  'component',
  'danger',
  'icon',
  'info',
  'information',
  'light',
  'navigation',
  'overlay',
  'primary',
  'shadow',
  'success',
  'text',
  'theme',
  'warning',
]);
const PALETTE_PURPOSE_SEQUENCES = [
  ['neutral', 'alpha'],
];
const COMPOUND_COLOR_TOKEN_TYPES = new Set(['gradient', 'shadow']);
const COMPOUND_NON_COLOR_WORDS = new Set([
  'at',
  'bottom',
  'circle',
  'closest-corner',
  'closest-side',
  'decreasing',
  'ellipse',
  'farthest-corner',
  'farthest-side',
  'from',
  'hue',
  'in',
  'increasing',
  'inset',
  'lab',
  'left',
  'longer',
  'oklab',
  'right',
  'shorter',
  'srgb',
  'srgb-linear',
  'to',
  'top',
  'xyz',
  'xyz-d50',
  'xyz-d65',
]);
const COMPOUND_STRUCTURE_FUNCTIONS = new Set([
  'calc',
  'clamp',
  'conic-gradient',
  'linear-gradient',
  'max',
  'min',
  'radial-gradient',
  'repeating-conic-gradient',
  'repeating-linear-gradient',
  'repeating-radial-gradient',
]);
const CSS_NUMERIC_WORD_PATTERN = /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(?:[a-z]+|%)?$/i;
const LIGHT_SELECTOR = ':root';
const DARK_SELECTOR = ':root[data-color-mode="dark"]';

/**
 * 透明度阶梯：角色声明 $alpha 时，按这些档位从黑白单色派生出 8 位 HEX。
 * 档位沿用 Arco 的不透明度序列，100 表示纯色本身。
 */
const ALPHA_STEPS = new Map([
  ['2', '05'], ['4', '0A'], ['6', '0F'], ['8', '14'], ['10', '1A'], ['12', '1F'],
  ['16', '29'], ['20', '33'], ['25', '40'], ['30', '4D'], ['36', '5C'], ['40', '66'],
  ['45', '73'], ['50', '80'], ['55', '8C'], ['60', '99'], ['65', 'A6'], ['72', 'B8'],
  ['80', 'CC'], ['90', 'E5'], ['100', ''],
]);

/** 角色在不同模式下可用的档位：普通角色取 family 的档位，透明角色取 ALPHA_STEPS。 */
function roleSteps(role, family) {
  const steps = role.$alpha ? [...ALPHA_STEPS.keys()] : Object.keys(family.values);
  return steps.sort((a, b) => Number(a) - Number(b));
}

/** 角色某档的实际颜色：透明角色 = 单色 + 不透明后缀。 */
function roleColor(role, family, step) {
  if (!role.$alpha) return family.values[step];
  const base = family.values['600'] ?? Object.values(family.values)[0];
  return `${base}${ALPHA_STEPS.get(step)}`;
}

function sortedEntries(value) {
  return Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
}

function isTokenLeaf(value) {
  if (!isObject(value)) return false;
  const hasTokenChildren = Object.keys(value).some((key) => !key.startsWith('$'));
  return !hasTokenChildren && (
    Object.hasOwn(value, '$value') ||
    Object.hasOwn(value, '$light') ||
    Object.hasOwn(value, '$dark')
  );
}

function referenceToCss(value) {
  if (typeof value !== 'string') return String(value);
  return value.replace(/\{([^{}]+)\}/g, (_match, path) =>
    `var(--${path.split('.').filter((part) => part !== 'DEFAULT').map(kebabCase).join('-')})`,
  );
}

function cssBlock(selector, declarations) {
  return `${selector} {\n${declarations.map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`;
}

function cssVariableName(path) {
  return `--${path.filter((part) => part !== 'DEFAULT').map(kebabCase).join('-')}`;
}

function paletteVariableName(family, step) {
  return `--palette-${kebabCase(family)}-${kebabCase(step)}`;
}

function roleVariableName(role, step) {
  return `--role-${kebabCase(role)}-${kebabCase(step)}`;
}

function requireObject(value, path) {
  if (!isObject(value)) throw new Error(`${path} 必须是对象`);
}

function assertExactFields(value, path, fields) {
  for (const key of Object.keys(value)) {
    if (!fields.includes(key)) throw new Error(`${path} 包含未知字段: ${key}`);
  }
}

function identifierWords(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(' ');
}

function includesWordSequence(words, sequence) {
  if (sequence.length === 0 || sequence.length > words.length) return false;
  return words.some((_word, start) =>
    sequence.every((expected, offset) => words[start + offset] === expected));
}

function isReservedPaletteFamilyName(familyName, roleNames) {
  if (!PALETTE_FAMILY_NAME_PATTERN.test(familyName) || familyName === 'dark') return true;
  const words = identifierWords(familyName);
  const purposeWords = words[0] === 'dark' && words.length > 1 ? words.slice(1) : words;
  if (purposeWords.some((word) => PALETTE_PURPOSE_WORDS.has(word))) return true;
  if (PALETTE_PURPOSE_SEQUENCES.some((sequence) => includesWordSequence(words, sequence))) {
    return true;
  }

  // `neutral` / `darkNeutral` 是既有的物理中性色 family；`black` / `white` 是物理
  // 黑白单色，供角色层派生出透明度阶梯。除此之外，Role 名只要作为完整驼峰词序列
  // 出现在 family 前缀、后缀或中部，就属于用途命名而不是 hue 命名。
  if (familyName === 'neutral' || familyName === 'darkNeutral') return false;
  if (familyName === 'black' || familyName === 'white') return false;
  return roleNames
    .map(identifierWords)
    .some((roleWords) => includesWordSequence(words, roleWords));
}

export function validatePalette(palette, roleNames = []) {
  requireObject(palette, 'palette');
  assertExactFields(palette, 'palette', ['$schema', '$description', 'families']);
  for (const field of ['$schema', '$description', 'families']) {
    if (!Object.hasOwn(palette, field)) throw new Error(`palette 缺少 ${field}`);
  }
  if (palette.$schema !== 'wone.palette.v1') {
    throw new Error('palette.$schema 必须是 wone.palette.v1');
  }
  if (
    typeof palette.$description !== 'string'
    || !CJK_UNIFIED_IDEOGRAPH_PATTERN.test(palette.$description)
  ) {
    throw new Error('palette.$description 必须包含中文');
  }
  requireObject(palette.families, 'palette.families');
  if (Object.keys(palette.families).length === 0) throw new Error('palette.families 不能为空');

  for (const [familyName, family] of sortedEntries(palette.families)) {
    if (isReservedPaletteFamilyName(familyName, roleNames)) {
      throw new Error(`palette family 必须是物理颜色名称: ${familyName}`);
    }
    requireObject(family, `palette.${familyName}`);
    assertExactFields(family, `palette.${familyName}`, ['$label', '$alpha', '$single', 'values']);
    for (const field of ['$label', 'values']) {
      if (!Object.hasOwn(family, field)) throw new Error(`palette.${familyName} 缺少 ${field}`);
    }
    if (
      typeof family.$label !== 'string'
      || !CJK_UNIFIED_IDEOGRAPH_PATTERN.test(family.$label)
    ) {
      throw new Error(`palette.${familyName}.$label 必须包含中文`);
    }
    if (Object.hasOwn(family, '$alpha') && family.$alpha !== true) {
      throw new Error(`palette.${familyName}.$alpha 只能为 true`);
    }
    requireObject(family.values, `palette.${familyName}.values`);
    if (Object.keys(family.values).length === 0) {
      throw new Error(`palette.${familyName}.values 不能为空`);
    }
    const isAlpha = family.$alpha === true;

    for (const [step, color] of sortedEntries(family.values)) {
      const numericStep = Number(step);
      const validStep = /^(0|[1-9]\d*)$/.test(step)
        && Number.isInteger(numericStep)
        && (isAlpha ? numericStep >= 0 && numericStep <= 100 : numericStep >= 100 && numericStep <= 1000);
      if (!validStep) throw new Error(`palette.${familyName}.${step} 必须是有效色阶`);
      if (typeof color !== 'string' || !HEX_COLOR_PATTERN.test(color)) {
        throw new Error(`palette.${familyName}.${step} 必须是大写六位或八位 HEX`);
      }
    }
  }
}

function getRoleEntries(roles) {
  requireObject(roles, 'roles');
  requireObject(roles.roles, 'roles.roles');
  return roles.roles;
}

export function validateMainPalette(palette) {
  validatePalette(palette);
  const fullScale = Array.from({ length: 10 }, (_, index) => (index + 1) * 100);

  for (const [name, family] of Object.entries(palette.families)) {
    if (family.$single) {
      // $single 家族只承载单一固定色（如链接色），不参与十档派生与状态叠加。
      if (family.$single && !Object.hasOwn(family.values, '600')) {
        throw new Error(`palette.${name} 单色 family 必须包含 600 档`);
      }
      continue;
    }

    if (Object.keys(family.values).length !== fullScale.length
      || !fullScale.every(step => Object.hasOwn(family.values, step))) {
      throw new Error(`palette.${name} 必须包含 100–1000 的完整十档色阶`);
    }

    const counterpart = /^dark[A-Z]/.test(name)
      ? name.charAt(4).toLowerCase() + name.slice(5)
      : 'dark' + name.charAt(0).toUpperCase() + name.slice(1);
    if (!Object.hasOwn(palette.families, counterpart)) {
      throw new Error(`palette.${name} 缺少配套色阶 family ${counterpart}`);
    }
  }
}

export function validateRoles(palette, roles) {
  const roleEntries = getRoleEntries(roles);
  validatePalette(palette, Object.keys(roleEntries));
  const families = palette.families;

  for (const [roleName, role] of sortedEntries(roleEntries)) {
    requireObject(role, `role.${roleName}`);
    assertExactFields(role, `role.${roleName}`, ['$label', '$group', '$light', '$dark', '$alpha']);
    if (Object.hasOwn(role, '$group') && !['brand', 'status', 'link', 'neutral', 'utility'].includes(role.$group)) {
      throw new Error(`role.${roleName}.$group 不是有效的角色分组`);
    }
    for (const [mode, field] of [['light', '$light'], ['dark', '$dark']]) {
      const familyName = role[field];
      if (typeof familyName !== 'string' || !Object.hasOwn(families, familyName)) {
        throw new Error(`role.${roleName}.${mode} 引用了不存在的 family: ${familyName}`);
      }
    }
  }
}

function collectSemanticLeaves(tokens, entriesOf = sortedEntries) {
  const leaves = new Map();

  function visit(node, path) {
    if (!isObject(node)) throw new Error(`${path.join('.')} 必须是 token 对象`);
    const childEntries = entriesOf(node).filter(([key]) => !key.startsWith('$'));
    if (childEntries.length > 0) {
      for (const [key, value] of childEntries) visit(value, [...path, key]);
      return;
    }
    if (isTokenLeaf(node) || Object.hasOwn(node, '$type')) {
      leaves.set(path.join('.'), { path, token: node });
      return;
    }
    throw new Error(`${path.join('.')} 必须包含 token 值或子节点`);
  }

  requireObject(tokens, 'tokens');
  for (const [key, value] of entriesOf(tokens)) {
    if (key.startsWith('$')) continue;
    visit(value, [key]);
  }
  return leaves;
}

function referencesIn(value) {
  if (typeof value !== 'string') return [];
  return [...value.matchAll(referencePattern)].map((match) => match[1]);
}

function semanticLeafValue(token, mode) {
  return token.$type === 'color' ? token[mode === 'dark' ? '$dark' : '$light'] : token.$value;
}

function compoundValueContainsLiteralColor(value) {
  let invalid = false;
  valueParser(value).walk((node) => {
    if (invalid) return false;
    if (node.type === 'function') {
      if (!COMPOUND_STRUCTURE_FUNCTIONS.has(node.value.toLowerCase())) {
        invalid = true;
        return false;
      }
      return undefined;
    }
    if (node.type !== 'word') return undefined;
    const word = node.value.toLowerCase();
    const isReference = /^\{[^{}]+\}$/.test(node.value);
    if (
      !isReference
      && !CSS_NUMERIC_WORD_PATTERN.test(word)
      && !COMPOUND_NON_COLOR_WORDS.has(word)
    ) {
      invalid = true;
      return false;
    }
    return undefined;
  });
  return invalid;
}

function validateSemanticLeaf(path, token) {
  const isColor = token.$type === 'color';
  const expectedFields = isColor
    ? ['$type', '$description', '$light', '$dark']
    : ['$type', '$description', '$value'];
  assertExactFields(token, path, expectedFields);

  for (const field of expectedFields) {
    if (!Object.hasOwn(token, field)) throw new Error(`${path} 缺少 ${field}`);
  }
  if (typeof token.$type !== 'string' || typeof token.$description !== 'string') {
    throw new Error(`${path} 的 $type 和 $description 必须是字符串`);
  }
  if (isColor && !CJK_UNIFIED_IDEOGRAPH_PATTERN.test(token.$description)) {
    throw new Error(`${path} 的 $description 必须包含中文`);
  }
}

function assertRoleReference(roles, palette, reference, mode, path) {
  const [, roleName, step, ...rest] = reference.split('.');
  if (!roleName || !step || rest.length > 0 || !Object.hasOwn(roles.roles, roleName)) {
    throw new Error(`${path} 引用了不存在的 Role: ${reference}`);
  }
  const role = roles.roles[roleName];
  const familyName = role[mode === 'dark' ? '$dark' : '$light'];
  const validSteps = roleSteps(role, palette.families[familyName]);
  if (!validSteps.includes(step)) {
    throw new Error(`${path} 引用了不存在的 Role 色阶: ${reference}`);
  }
}

function validateSemanticReferences(palette, roles, leaves, specializedColors) {
  const dependencies = new Map([...leaves.keys()].map((path) => [path, []]));

  for (const [path, { token }] of leaves) {
    const modes = token.$type === 'color' ? ['light', 'dark'] : ['light'];
    for (const mode of modes) {
      const value = semanticLeafValue(token, mode);
      if (token.$type === 'color') {
        const match = typeof value === 'string'
          ? value.match(/^\{((role|palette)\.([^.{}]+)\.([^.{}]+))\}$/)
          : null;
        if (match?.[2] === 'role') {
          assertRoleReference(roles, palette, match[1], mode, path);
          continue;
        }
        const [foundation, group] = path.split('.');
        if (foundation !== 'color' || !Object.hasOwn(specializedColors, group)) {
          throw new Error(`${path} 的 $${mode} 必须是完整 Role 引用`);
        }
        if (typeof value === 'string' && HEX_COLOR_PATTERN.test(value)) continue;
        const alias = typeof value === 'string' ? value.match(/^\{(color\.[\w.]+)\}$/)?.[1] : undefined;
        if (alias) {
          const [, targetGroup] = alias.split('.');
          if (leaves.get(alias)?.token.$type !== 'color' || Object.hasOwn(specializedColors, targetGroup)) {
            throw new Error(`${path} 的 $${mode} 必须引用通用颜色 token: ${alias}`);
          }
          dependencies.get(path).push(alias);
          continue;
        }
        if (match?.[2] === 'palette') {
          const [, reference, , family, step] = match;
          if (Object.hasOwn(palette.families, family) && Object.hasOwn(palette.families[family].values, step)) continue;
          throw new Error(`${path} 引用了不存在的 Palette 色阶: ${reference}`);
        }
        throw new Error(`${path} 的 $${mode} 必须是大写六位或八位 HEX、完整 Role、Palette 或通用颜色引用`);
      }
      for (const reference of referencesIn(value)) {
        if (reference.startsWith('palette.')) {
          throw new Error(`${path} 不得越级引用 Palette`);
        }
        if (reference.startsWith('role.')) {
          throw new Error(`${path} 不得越级引用 Role`);
        }
        if (!leaves.has(reference)) {
          throw new Error(`${path} 引用了不存在的 semantic token: ${reference}`);
        }
        dependencies.get(path).push(reference);
      }
      if (COMPOUND_COLOR_TOKEN_TYPES.has(token.$type) && value !== 'none') {
        const colorReferences = referencesIn(value).filter(
          (reference) => leaves.get(reference)?.token.$type === 'color',
        );
        if (
          typeof value !== 'string'
          || compoundValueContainsLiteralColor(value)
          || colorReferences.length === 0
        ) {
          throw new Error(`${path} 的颜色必须引用 Semantic color token`);
        }
      }
    }
  }

  const visited = new Set();
  const visiting = new Set();
  function visit(path, stack) {
    if (visiting.has(path)) {
      throw new Error(`循环 semantic token 引用: ${[...stack, path].join(' -> ')}`);
    }
    if (visited.has(path)) return;
    visiting.add(path);
    for (const dependency of dependencies.get(path)) visit(dependency, [...stack, path]);
    visiting.delete(path);
    visited.add(path);
  }
  for (const path of dependencies.keys()) visit(path, []);
}

function validateTextHierarchy(tokens) {
  const subtleLight = tokens?.color?.text?.subtle?.$light;
  const subtlestLight = tokens?.color?.text?.subtlest?.$light;
  if (subtleLight && subtlestLight && subtleLight === subtlestLight) {
    throw new Error(`Token 层级错误: color.text.subtlest 与 color.text.subtle 在 light 模式下不能指向相同角色 (${subtleLight})，会导致文字对比层级缺失`);
  }
}

function validateSemanticTree(palette, roles, tokens, specializedColors) {
  getRoleEntries(roles);
  validateTextHierarchy(tokens);
  const leaves = collectSemanticLeaves(tokens);
  for (const [path, { token }] of leaves) validateSemanticLeaf(path, token);
  validateSemanticReferences(palette, roles, leaves, specializedColors);
  return leaves;
}

export function validateSemanticTokens(palette, roles, tokens, specializedColors = {}) {
  validateRoles(palette, roles);
  validateSemanticTree(palette, roles, tokens, specializedColors);
}

export function compilePaletteCss(palette) {
  validatePalette(palette);
  const declarations = [];
  for (const [familyName, family] of sortedEntries(palette.families)) {
    for (const [step, color] of sortedEntries(family.values)) {
      declarations.push([paletteVariableName(familyName, step), color]);
    }
  }
  return `${cssBlock(LIGHT_SELECTOR, declarations)}\n`;
}

/** 校验模块专属色的平铺结构：color 名形如 `my.canvas`，每个含 light/dark HEX。 */
export function validateModuleColors(moduleColors) {
  requireObject(moduleColors, 'module-colors');
  const colors = moduleColors.colors;
  if (!colors || typeof colors !== 'object' || Array.isArray(colors)) {
    throw new Error('module-colors 缺少 colors 对象');
  }
  for (const [name, def] of Object.entries(colors)) {
    if (!/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/.test(name)) {
      throw new Error(`module-colors 色名非法: ${name}`);
    }
    requireObject(def, `module-colors.${name}`);
    for (const mode of ['light', 'dark']) {
      const value = def[mode];
      if (typeof value !== 'string' || !HEX_COLOR_PATTERN.test(value)) {
        throw new Error(`module-colors.${name}.${mode} 必须是大写六位或八位 HEX`);
      }
    }
  }
}

/** 模块专属色直接生成 `--color-*`，不经过 palette/role。 */
export function compileModuleColorsCss(moduleColors) {
  validateModuleColors(moduleColors);
  const light = [];
  const dark = [];
  for (const [name, def] of sortedEntries(moduleColors.colors)) {
    const variableName = `--color-${kebabCase(name)}`;
    light.push([variableName, def.light]);
    dark.push([variableName, def.dark]);
  }
  return `${cssBlock(LIGHT_SELECTOR, light)}\n\n${cssBlock(DARK_SELECTOR, dark)}\n`;
}

export function compileRoleCss(palette, roles) {
  validateRoles(palette, roles);
  const declarationsByMode = { light: [], dark: [] };
  for (const [roleName, role] of sortedEntries(roles.roles)) {
    for (const mode of ['light', 'dark']) {
      const familyName = role[mode === 'light' ? '$light' : '$dark'];
      const family = palette.families[familyName];
      for (const step of roleSteps(role, family)) {
        const value = role.$alpha ? roleColor(role, family, step) : `var(${paletteVariableName(familyName, step)})`;
        declarationsByMode[mode].push([roleVariableName(roleName, step), value]);
      }
    }
  }
  return `${cssBlock(LIGHT_SELECTOR, declarationsByMode.light)}\n\n${cssBlock(DARK_SELECTOR, declarationsByMode.dark)}\n`;
}

export function compileSemanticCss(palette, roles, tokens, specializedColors = {}) {
  const leaves = validateSemanticTree(palette, roles, tokens, specializedColors);
  const light = [];
  const dark = [];
  for (const { path, token } of leaves.values()) {
    const name = cssVariableName(path);
    light.push([name, referenceToCss(semanticLeafValue(token, 'light'))]);
    if (token.$type === 'color') {
      dark.push([name, referenceToCss(semanticLeafValue(token, 'dark'))]);
    }
  }
  light.sort(([left], [right]) => left.localeCompare(right));
  dark.sort(([left], [right]) => left.localeCompare(right));
  return `${cssBlock(LIGHT_SELECTOR, light)}\n\n${cssBlock(DARK_SELECTOR, dark)}\n`;
}

function tsString(value) {
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function resolveCatalogValue(palette, roles, leaves, value, mode, stack = []) {
  if (typeof value !== 'string') return String(value);
  return value.replace(referencePattern, (_match, reference) => {
    if (reference.startsWith('role.')) {
      const [, roleName, step] = reference.split('.');
      const role = roles.roles[roleName];
      const familyName = role[mode === 'dark' ? '$dark' : '$light'];
      return roleColor(role, palette.families[familyName], step);
    }
    if (reference.startsWith('palette.')) {
      const [, familyName, step] = reference.split('.');
      return palette.families[familyName].values[step];
    }
    if (stack.includes(reference)) {
      throw new Error(`循环 semantic token 引用: ${[...stack, reference].join(' -> ')}`);
    }
    const semantic = leaves.get(reference);
    return resolveCatalogValue(
      palette,
      roles,
      leaves,
      semanticLeafValue(semantic.token, mode),
      mode,
      [...stack, reference],
    );
  });
}

export function createTokenCatalogModule(palette, roles, tokens, moduleColors = {}, specializedColors = {}) {
  validateSemanticTokens(palette, roles, tokens, specializedColors);
  validateModuleColors(moduleColors);
  const leaves = collectSemanticLeaves(tokens, Object.entries);
  const sourceOrder = new Map([...leaves.keys()].map((key, index) => [key, index]));
  const entries = [...leaves.values()].filter(({ token }) => token.$type === 'color').sort((left, right) =>
    left.path.join('.').localeCompare(right.path.join('.')),
  );
  const nonColorEntries = [...leaves.values()].filter(({ token }) => token.$type !== 'color');
  const buildPaletteBody = (familyEntries) => familyEntries.map(([name, family]) => [
    '  {',
    `    name: ${tsString(name)},`,
    `    label: ${tsString(family.$label)},`,
    '    swatches: [',
    ...sortedEntries(family.values).map(([step, value]) =>
      `      { step: ${tsString(step)}, cssVariable: ${tsString(paletteVariableName(name, step))}, value: ${tsString(value)} },`,
    ),
    '    ],',
    '  },',
  ].join('\n')).join('\n');
  const paletteBody = buildPaletteBody(sortedEntries(palette.families));
  const moduleColorBody = sortedEntries(moduleColors.colors).map(([name, def]) => [
    '  {',
    `    name: ${tsString(name)},`,
    `    cssVariable: ${tsString(`--color-${kebabCase(name)}`)},`,
    `    description: ${tsString(def.description ?? '')},`,
    `    light: ${tsString(def.light)},`,
    `    dark: ${tsString(def.dark)},`,
    '  },',
  ].join('\n')).join('\n');
  const roleBody = Object.entries(roles.roles).map(([name, role]) => [
    '  {',
    `    name: ${tsString(name)},`,
    `    label: ${tsString(role.$label)},`,
    `    group: ${tsString(role.$group ?? 'other')},`,
    `    lightFamily: ${tsString(role.$light)},`,
    `    darkFamily: ${tsString(role.$dark)},`,
    `    alpha: ${role.$alpha ? 'true' : 'false'},`,
    '  },',
  ].join('\n')).join('\n');
  const semanticBody = entries.map(({ path, token }) => {
    const pathName = path.filter((part) => part !== 'DEFAULT').join('.');
    const lightValue = semanticLeafValue(token, 'light');
    const darkValue = semanticLeafValue(token, 'dark');
    return [
      '  {',
      `    name: ${tsString(pathName)},`,
      `    sourcePath: ${tsString(path.join('.'))},`,
      `    source: ${tsString(Object.hasOwn(specializedColors, path[1]) ? 'specialized' : 'common')},`,
      `    sourceOrder: ${sourceOrder.get(path.join('.'))},`,
      `    cssVariable: ${tsString(cssVariableName(path))},`,
      `    description: ${tsString(token.$description)},`,
      `    lightReference: ${tsString(lightValue)},`,
      `    darkReference: ${tsString(darkValue)},`,
      `    lightResolved: ${tsString(resolveCatalogValue(palette, roles, leaves, lightValue, 'light'))},`,
      `    darkResolved: ${tsString(resolveCatalogValue(palette, roles, leaves, darkValue, 'dark'))},`,
      '  },',
    ].join('\n');
  }).join('\n');
  const nonColorBody = nonColorEntries.map(({ path, token }) => {
    const pathName = path.filter((part) => part !== 'DEFAULT').join('.');
    const rawValue = String(token.$value);
    return [
      '  {',
      `    name: ${tsString(pathName)},`,
      `    sourcePath: ${tsString(path.join('.'))},`,
      `    cssVariable: ${tsString(cssVariableName(path))},`,
      `    type: ${tsString(token.$type)},`,
      `    description: ${tsString(token.$description)},`,
      `    value: ${tsString(rawValue)},`,
      `    lightResolved: ${tsString(resolveCatalogValue(palette, roles, leaves, rawValue, 'light'))},`,
      `    darkResolved: ${tsString(resolveCatalogValue(palette, roles, leaves, rawValue, 'dark'))},`,
      '  },',
    ].join('\n');
  }).join('\n');
  return [
    `export const paletteCatalog = [\n${paletteBody}\n] as const;`,
    `export const moduleColorCatalog = [\n${moduleColorBody}\n] as const;`,
    `export const roleCatalog = [\n${roleBody}\n] as const;`,
    `export const semanticColorCatalog = [\n${semanticBody}\n] as const;`,
    `export const semanticTokenCatalog = [\n${nonColorBody}\n] as const;`,
  ].join('\n\n') + '\n';
}

export function flattenTokenTree(tree) {
  const result = {};

  function visit(node, path) {
    if (isObject(node)) {
      for (const [key, value] of Object.entries(node)) {
        if (key === 'meta') continue;
        visit(value, key === 'DEFAULT' ? path : [...path, kebabCase(key)]);
      }
      return;
    }

    result[`--${path.join('-')}`] = String(node);
  }

  visit(tree, []);
  return result;
}

function figmaCssName(path) {
  return `--${path.split('/').map((segment) => kebabCase(segment.trim())).join('-')}`;
}

function getSlashPath(root, path) {
  return path.split('/').reduce((current, segment) => {
    if (!isObject(current) || !(segment in current)) return undefined;
    return current[segment];
  }, root);
}

function resolveFigmaAlias(palette, tokens, alias, mode, stack = []) {
  if (stack.includes(alias)) {
    throw new Error(`循环 Figma token 引用: ${[...stack, alias].join(' -> ')}`);
  }

  const themeToken = tokens.theme?.[alias];
  if (themeToken) {
    const modeValue = themeToken.values?.[mode];
    if (!modeValue) throw new Error(`Figma token 缺少 ${mode} 模式: ${alias}`);
    return isObject(modeValue) && typeof modeValue.alias === 'string'
      ? resolveFigmaAlias(palette, tokens, modeValue.alias, mode, [...stack, alias])
      : modeValue;
  }

  const numberToken = tokens.number?.[alias]?.values?.['Mode 1'];
  if (numberToken !== undefined) return numberToken;

  const paletteValue = getSlashPath(palette.color, alias);
  if (paletteValue !== undefined && !isObject(paletteValue)) return paletteValue;

  throw new Error(`未知 Figma token 引用: ${alias}`);
}

function resolveFigmaModeValue(palette, tokens, entry, mode, path) {
  const modeValue = entry.values?.[mode];
  if (modeValue === undefined) throw new Error(`Figma token 缺少 ${mode} 模式: ${path}`);
  const value = isObject(modeValue) && typeof modeValue.alias === 'string'
    ? resolveFigmaAlias(palette, tokens, modeValue.alias, mode, [path])
    : modeValue;
  if (entry.type === 'FLOAT') return `${value}px`;
  return String(value);
}

export function compileFigmaThemeTokens(palette, tokens, mode) {
  return Object.fromEntries(Object.entries(tokens.theme).map(([path, entry]) => [
    figmaCssName(path),
    resolveFigmaModeValue(palette, tokens, entry, mode, path),
  ]));
}

export function compileFigmaFontTokens(tokens, mode) {
  return Object.fromEntries(Object.entries(tokens.font).map(([path, entry]) => {
    const modeValue = entry.values?.[mode];
    if (modeValue === undefined) throw new Error(`Figma 字体 token 缺少 ${mode} 模式: ${path}`);
    const value = isObject(modeValue) && typeof modeValue.alias === 'string'
      ? tokens.number?.[modeValue.alias]?.values?.['Mode 1']
      : modeValue;
    if (value === undefined) throw new Error(`未知 Figma 字体 token 引用: ${path}`);
    const needsPixels = entry.type === 'FLOAT' && !path.startsWith('Font Weight/');
    return [figmaCssName(path), needsPixels ? `${value}px` : String(value)];
  }));
}

export function toCssVariables(flatTokens) {
  const declarations = Object.entries(flatTokens)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');

  return `/* 此文件由 scripts/generate-tokens.mjs 自动生成，请勿手工修改。 */\n:root {\n${declarations}\n}\n`;
}

export function toThemeCssVariables(themes) {
  return `/* 此文件由 scripts/generate-tokens.mjs 自动生成，请勿手工修改。 */\n${Object.entries(themes)
    .map(([selector, flatTokens]) => {
      const declarations = Object.entries(flatTokens)
        .map(([name, value]) => `  ${name}: ${value};`)
        .join('\n');
      return `${selector} {\n${declarations}\n}`;
    })
    .join('\n\n')}\n`;
}
