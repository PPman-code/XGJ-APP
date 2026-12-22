import { createContext, useContext, type CSSProperties } from 'react';

export interface ThemeScopeValue {
  scope: string;
  style: CSSProperties;
}

export const ThemeScopeContext = createContext<ThemeScopeValue | undefined>(undefined);

export function useThemeScope() {
  return useContext(ThemeScopeContext);
}
