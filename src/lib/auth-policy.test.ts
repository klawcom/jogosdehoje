import { describe, expect, test } from 'bun:test';
import { canActivateAlerts, isSocialProvider } from './auth-policy';
describe('contas permitidas para alertas', () => {
  test('Google pode ativar alertas', () => expect(canActivateAlerts({ id: 'verified-account', provider: 'google' })).toBe(true));
  test('Microsoft pode ativar alertas', () => expect(canActivateAlerts({ id: 'verified-account', provider: 'microsoft' })).toBe(true));
  test('Apple pode ativar alertas', () => expect(canActivateAlerts({ id: 'verified-account', provider: 'apple' })).toBe(true));
  test('sem conta não pode ativar alertas', () => expect(canActivateAlerts(null)).toBe(false));
  test('email e senha não são permitidos', () => expect(isSocialProvider('email')).toBe(false));
  test('Lovable não é um acesso permitido', () => expect(isSocialProvider('lovable')).toBe(false));
});
