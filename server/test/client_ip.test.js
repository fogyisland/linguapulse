import test from 'node:test';
import assert from 'node:assert/strict';

function makeReq({ peer = '127.0.0.1', headers = {} } = {}) {
  return { socket: { remoteAddress: peer }, headers };
}

test('client ip: forwarded headers are only trusted behind a trusted proxy', async () => {
  const { getClientIp } = await import('../src/http_helpers.js');
  const previous = process.env.TRUST_PROXY;

  try {
    // 1. A loopback peer is a same-host reverse proxy: its headers are
    //    trustworthy without any configuration.
    delete process.env.TRUST_PROXY;
    assert.equal(
      getClientIp(makeReq({ headers: { 'x-forwarded-for': '203.0.113.9' } })),
      '203.0.113.9',
      'a same-host proxy is trusted by default',
    );

    // 2. A directly exposed server (public peer) must not be spoofable.
    assert.equal(
      getClientIp(
        makeReq({ peer: '198.51.100.7', headers: { 'x-forwarded-for': '203.0.113.9' } }),
      ),
      '198.51.100.7',
      'headers from a public peer are ignored',
    );

    // 3. The right-most X-Forwarded-For entry wins (the one nginx appended),
    //    so a client-supplied left-most value cannot win.
    assert.equal(
      getClientIp(
        makeReq({ headers: { 'x-forwarded-for': '1.1.1.1, 203.0.113.9' } }),
      ),
      '203.0.113.9',
    );

    // 4. A chain of proxies keeps the outermost public address.
    assert.equal(
      getClientIp(
        makeReq({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.5' } }),
      ),
      '203.0.113.9',
    );

    // 5. X-Real-IP is the fallback when no X-Forwarded-For is present.
    assert.equal(
      getClientIp(makeReq({ headers: { 'x-real-ip': '203.0.113.42' } })),
      '203.0.113.42',
    );

    // 6. IPv4-mapped IPv6 peers are normalised.
    assert.equal(
      getClientIp(makeReq({ peer: '::ffff:127.0.0.1', headers: {} })),
      '127.0.0.1',
    );

    // 7. No header and no peer address still yields a usable value.
    assert.equal(getClientIp({ socket: {}, headers: {} }), 'unknown');
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  }
});

test('client ip: a private-network peer needs TRUST_PROXY=1', async () => {
  const { getClientIp } = await import('../src/http_helpers.js');
  const previous = process.env.TRUST_PROXY;

  try {
    const req = () => makeReq({ peer: '10.0.0.5', headers: { 'x-forwarded-for': '203.0.113.9' } });

    delete process.env.TRUST_PROXY;
    assert.equal(
      getClientIp(req()),
      '10.0.0.5',
      'another host in the VPC is not trusted without TRUST_PROXY=1',
    );

    process.env.TRUST_PROXY = '1';
    assert.equal(
      getClientIp(req()),
      '203.0.113.9',
      'TRUST_PROXY=1 trusts a private-network proxy',
    );
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  }
});
