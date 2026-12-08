/** Stable pseudo-random palette slot; never depends on visible order or render time. */
export function avatarAttributes(identity: string) {
  let hash = 0;
  for (const character of identity) hash = (Math.imul(hash, 31) + character.codePointAt(0)!) >>> 0;
  return { 'data-avatar-color': String(hash % 8) };
}
