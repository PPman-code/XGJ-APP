export const rollcallVersions = ['v1', 'v2'] as const;
export type RollcallVersion = typeof rollcallVersions[number];
export const defaultRollcallVersion: RollcallVersion = 'v2';

export function isRollcallVersion(value: unknown): value is RollcallVersion {
  return rollcallVersions.some(version => version === value);
}

export function resolveRollcallVersion(value: string | null): RollcallVersion {
  return isRollcallVersion(value) ? value : defaultRollcallVersion;
}
