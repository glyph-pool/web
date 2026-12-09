import { describe, expect, it } from 'vitest';
import { proxyRequest, proxyTargetUrl, upstreamPath } from './api-proxy';

describe('upstreamPath', () => {
  it('keeps the better-auth prefix intact', () => {
    expect(upstreamPath('/api/auth/get-session')).toBe('/api/auth/get-session');
    expect(upstreamPath('/api/auth/sign-in/username')).toBe('/api/auth/sign-in/username');
  });

  it('maps the same-origin v1 prefix onto the pool API', () => {
    expect(upstreamPath('/api/v1/public/status')).toBe('/v1/public/status');
    expect(upstreamPath('/api/v1/me/overview')).toBe('/v1/me/overview');
    expect(upstreamPath('/api/v1')).toBe('/v1');
  });

  it('leaves unknown paths for the upstream to reject', () => {
    expect(upstreamPath('/healthz')).toBe('/healthz');
    expect(upstreamPath('/api/unknown')).toBe('/api/unknown');
  });
});

describe('proxyTargetUrl', () => {
  it('preserves query strings and maps the path', () => {
    const target = new URL('https://pool.glyphq.org/api/v1/public/status?refresh=1');
    expect(proxyTargetUrl('https://api.pool.glyphq.org', target)).toBe(
      'https://api.pool.glyphq.org/v1/public/status?refresh=1',
    );
  });

  it('forwards auth requests unchanged', () => {
    const target = new URL('https://pool.glyphq.org/api/auth/get-session');
    expect(proxyTargetUrl('https://api.pool.glyphq.org', target)).toBe(
      'https://api.pool.glyphq.org/api/auth/get-session',
    );
  });
});

describe('proxyRequest', () => {
  it('strips session-equivalent bearer headers from the browser response', async () => {
    let upstream: string | undefined;
    const fetchImpl = async (input: RequestInfo | URL): Promise<Response> => {
      upstream = String(input);
      return new Response(null, {
        status: 204,
        headers: {
          'set-auth-token': 'session-equivalent-token',
          'x-request-id': 'req_test',
        },
      });
    };

    const response = await proxyRequest(
      new Request('https://pool.glyphq.org/api/auth/sign-in/username'),
      'https://api.pool.glyphq.org/api/auth/sign-in/username',
      fetchImpl,
    );

    expect(upstream).toBe('https://api.pool.glyphq.org/api/auth/sign-in/username');
    expect(response.headers.get('set-auth-token')).toBeNull();
    expect(response.headers.get('x-request-id')).toBe('req_test');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
