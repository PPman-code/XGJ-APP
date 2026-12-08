import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import type specializedTokens from '../../../design-system/tokens/tokens-specialized.json';
import './Tag.css';

export type TagSize = 'sm' | 'md' | 'lg';
export type TagTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';
export type TagPaletteColor = keyof typeof specializedTokens.color.tag.category;
type Props = Omit<ComponentPropsWithoutRef<'span'>, 'color'> & {
  children: ReactNode;
  size?: TagSize;
  tone?: TagTone;
  paletteColor?: TagPaletteColor;
  round?: boolean;
};

/** Static text label; actions and unread counts use their own local components. */
export function Tag({ children, size = 'md', tone = 'neutral', paletteColor, round = false, className = '', style, ...props }: Props) {
  const colors = paletteColor ? {
    '--tag-text': `var(--color-tag-category-${paletteColor}-text)`,
    '--tag-soft': `var(--color-tag-category-${paletteColor}-background)`,
    ...style,
  } as CSSProperties : style;
  return <span {...props} className={`ssx-tag ${className}`.trim()} data-size={size}
    data-tone={paletteColor ? undefined : tone} data-palette-color={paletteColor}
    data-round={round || undefined} style={colors}>{children}</span>;
}
