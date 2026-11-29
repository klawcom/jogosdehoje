export const SOCIAL_PROVIDERS = ['google', 'microsoft', 'apple'] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];
export function isSocialProvider(value: string): value is SocialProvider {
  return SOCIAL_PROVIDERS.some((provider) => provider === value);
}
export function canActivateAlerts(user: { id: string; provider: string } | null): boolean {
  return Boolean(user?.id && isSocialProvider(user.provider));
}
