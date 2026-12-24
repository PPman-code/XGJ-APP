export const loginVersions = ['v1', 'v2'] as const;
export type LoginVersion = typeof loginVersions[number];
export const defaultLoginVersion: LoginVersion = 'v2';

export function isLoginVersion(value: unknown): value is LoginVersion {
  return loginVersions.some(version => version === value);
}

export function resolveLoginVersion(value: string | null): LoginVersion {
  return isLoginVersion(value) ? value : defaultLoginVersion;
}
