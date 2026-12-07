export const workbenchVersions = ['v1', 'v2', 'v3', 'v4'] as const;
export type WorkbenchVersion = typeof workbenchVersions[number];
export const defaultWorkbenchVersion: WorkbenchVersion = 'v4';

export function isWorkbenchVersion(value: unknown): value is WorkbenchVersion {
  return workbenchVersions.some(version => version === value);
}

export function resolveWorkbenchVersion(value: string | null): WorkbenchVersion {
  return isWorkbenchVersion(value) ? value : defaultWorkbenchVersion;
}
