import { paletteCatalog, roleCatalog, semanticColorCatalog } from './handoff/token-catalog.generated';

export type ColorMode = 'light' | 'dark';

type PaletteFamily = (typeof paletteCatalog)[number];
export type PreviewBrand = { light: PaletteFamily; dark: PaletteFamily };

const byName = new Map<string, PaletteFamily>(paletteCatalog.map(family => [family.name, family]));
const brandRole = roleCatalog.find(role => role.name === 'brand')!;
const complete = (family: PaletteFamily) =>
  Array.from({ length: 10 }, (_, index) => String((index + 1) * 100))
    .every(step => family.swatches.some(swatch => swatch.step === step));

const excludedBrandFamilies = new Set(['yellow', 'lime']);

export const previewBrands = paletteCatalog.flatMap(light => {
  if (excludedBrandFamilies.has(light.name) || /^dark[A-Z]/.test(light.name) || !complete(light)) return [];
  const dark = byName.get(`dark${light.name[0].toUpperCase()}${light.name.slice(1)}`);
  return dark && complete(dark) ? [{ light, dark }] : [];
});

export const defaultBrandName = brandRole.lightFamily;

export function getPreviewBrand(name: string | null) {
  return previewBrands.find(brand => brand.light.name === name && name !== defaultBrandName);
}

export function previewThemeQuery(mode: ColorMode, brand?: PreviewBrand) {
  return brand ? `theme=${mode}&brand=${encodeURIComponent(brand.light.name)}` : `theme=${mode}`;
}

const referenceTokens = new Map<string, (typeof semanticColorCatalog)[number]>(
  semanticColorCatalog.map(token => [token.sourcePath, token]),
);

export function resolvePreviewColor(reference: string, mode: ColorMode, brand: PreviewBrand): string | undefined {
  const [, step] = reference.match(/^\{role\.brand\.(\d+)\}$/) ?? [];
  if (step) return brand[mode].swatches.find(swatch => swatch.step === step)?.value;
  const alias = referenceTokens.get(reference.slice(1, -1));
  return alias && resolvePreviewColor(mode === 'light' ? alias.lightReference : alias.darkReference, mode, brand);
}
