import { iconNames, type IconName } from '../components/ui/Icon';
import { localGlyphs } from '../components/ui/Icon/local-glyphs';
import { localSvgPaths } from './local-svg-catalog.generated';

const localNamesByPath = new Map<string, IconName>([['icons/loading/ring-mask.svg', 'loading']]);
for (const name of Object.keys(localGlyphs) as (keyof typeof localGlyphs)[]) {
  localNamesByPath.set(`icons/${localGlyphs[name].path}`, name);
}

const localImageIcons = [
  'brand/wone-logo.png',
  'pages/enrollment-charge/v1/wechat-pay-lockup.png',
];

// These originals remain available to their existing callers and in the source archive.
const archivedSvgPaths = new Set([
  'icons/loading/loading-blue.svg',
  'icons/loading/loading-white.svg',
  'icons/teacher-app/tab-aira.svg',
  'pages/teacher-app/v1/home/course-finished.svg',
  'pages/teacher-app/v1/home/course-ongoing.svg',
  'pages/teacher-app/v1/home/course-upcoming.svg',
  'preview/wechat/more.svg',
]);

const listFilterPath = 'icons/selection/filter.svg';
const listFilterCopies = new Set([
  'pages/prospective-students/v1/filter.svg',
]);

function fileName(path: string) {
  return path.slice(path.lastIndexOf('/') + 1);
}

export const localSvgIcons = localSvgPaths.filter(path => !archivedSvgPaths.has(path) && !listFilterCopies.has(path)).map(path => {
  const icon = localNamesByPath.get(path);
  const aliases = path === listFilterPath ? ['筛选', ...listFilterCopies] : [];
  return { path, name: icon ?? fileName(path), icon, aliases };
});
export const localImageIconEntries = localImageIcons.map(path => ({ path, name: fileName(path) }));
// The current loading glyph uses the local gradient mask.
export const currentIconfontNames = iconNames.filter(name => name !== 'loading');
export const iconCatalogSize = localSvgIcons.length + localImageIconEntries.length + currentIconfontNames.length;
