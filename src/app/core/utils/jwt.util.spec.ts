import { decodeToken, isTokenExpired } from './jwt.util';

function makeToken(payload: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'none' })}.${encode(payload)}.signature`;
}

describe('jwt.util', () => {
  it('reads the payload of a token', () => {
    const token = makeToken({ sub: 1, name: 'Aisha', role: 'Administrator', exp: 2000000000 });
    expect(decodeToken(token)).toEqual({ sub: 1, name: 'Aisha', role: 'Administrator', exp: 2000000000 });
  });

  it('returns null for missing or broken tokens', () => {
    expect(decodeToken(null)).toBeNull();
    expect(decodeToken('not-a-token')).toBeNull();
    expect(decodeToken('a.%%%.c')).toBeNull();
  });

  it('knows when a token has expired', () => {
    const now = Date.UTC(2026, 0, 1);
    expect(isTokenExpired({ sub: 1, name: 'A', role: 'Administrator', exp: now / 1000 - 1 }, now)).toBeTrue();
    expect(isTokenExpired({ sub: 1, name: 'A', role: 'Administrator', exp: now / 1000 + 60 }, now)).toBeFalse();
  });
});
