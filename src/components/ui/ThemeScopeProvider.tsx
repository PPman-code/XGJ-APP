import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { paletteCatalog } from '../../handoff/token-catalog.generated';
import { defaultBrandName, previewBrands, type ColorMode } from '../../theme-preview';
import { ThemeScopeContext } from './theme-scope';

const byName = new Map<string, (typeof paletteCatalog)[number]>(paletteCatalog.map(family => [family.name, family]));

function readColorMode(): ColorMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.colorMode === 'dark' ? 'dark' : 'light';
}

export function ThemeScopeProvider({
  scope,
  brandName = defaultBrandName,
  children,
}: {
  scope: string;
  brandName?: string;
  children: ReactNode;
}) {
  const [colorMode, setColorMode] = useState<ColorMode>(readColorMode);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setColorMode(readColorMode());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-color-mode'] });
    return () => observer.disconnect();
  }, []);

  const style = useMemo(() => {
    const matched = previewBrands.find(brand => brand.light.name === brandName);
    const lightFamily = matched?.light ?? byName.get(defaultBrandName);
    const darkFamily = matched?.dark ?? byName.get(`dark${defaultBrandName[0].toUpperCase()}${defaultBrandName.slice(1)}`);
    const family = colorMode === 'dark' ? (darkFamily ?? lightFamily) : lightFamily;
    const vars: Record<string, string> = {};
    if (family) {
      for (const swatch of family.swatches) {
        vars[`--role-brand-${swatch.step}`] = `var(${swatch.cssVariable})`;
      }
    }
    return vars as CSSProperties;
  }, [brandName, colorMode]);

  const value = useMemo(() => ({ scope, style }), [scope, style]);

  return (
    <ThemeScopeContext.Provider value={value}>
      {children}
    </ThemeScopeContext.Provider>
  );
}
