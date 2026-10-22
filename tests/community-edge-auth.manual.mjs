import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const require = createRequire(process.cwd() + '/package.json');
const { build } = require('esbuild');
const josePath = process.env.JOSE_TEST_MODULE;
if (!josePath) throw new Error('Set JOSE_TEST_MODULE to a jose v6 module path.');
const jose = await import(pathToFileURL(josePath));

const { publicKey, privateKey } = await jose.generateKeyPair('RS256');
const trustedJwk = await jose.exportJWK(publicKey);
trustedJwk.kid = 'trusted';
const env = {
  SUPABASE_URL: 'https://supabase.test',
  SUPABASE_SERVICE_ROLE_KEY: 'unit-test-only',
  CLERK_ISSUER_URL: 'https://trusted.clerk.test',
  CLERK_AUTHORIZED_PARTIES: 'https://app.example.test',
  EVENTS_CLERK_AUTHORIZED_PARTIES: 'https://app.example.test',
};
globalThis.__edgeSupabaseMock = {
  from(table) {
    const filters = {};
    const inFilters = {};
    const query = {
      select() { return query; },
      eq(column, value) { filters[column] = value; return query; },
      in(column, values) { inFilters[column] = values; return query; },
      order() { return query; },
      limit() { return query; },
      maybeSingle() { return Promise.resolve({ data: null, error: null }); },
      then(resolve, reject) {
        let data = [];
        if (table === 'devcollective_notifications' && filters.recipient_clerk_user_id === 'user_alice') {
          data = [{
            id: 'notification-1', recipient_clerk_user_id: 'user_alice',
            actor_clerk_user_id: 'user_actor', type: 'connection_request',
            post_id: null, comment_id: null, created_at: '2026-10-22T10:00:00.000Z', read_at: null,
          }];
        }
        if (table === 'devcollective_profiles' && inFilters.clerk_user_id?.includes('user_actor')) {
          data = [{
            clerk_user_id: 'user_actor', name: 'Test Actor', avatar: '',
            github_url: 'https://github.com/inputtext', linkedin_url: 'javascript:alert(1)',
          }];
        }
        return Promise.resolve({ data, error: null, count: data.length }).then(resolve, reject);
      },
    };
    return query;
  },
};
globalThis.__jwksFetch = async url => {
  assert.equal(String(url), 'https://trusted.clerk.test/.well-known/jwks.json');
  return new Response(JSON.stringify({ keys: [trustedJwk] }), { headers: { 'content-type': 'application/json' } });
};
globalThis.Deno = { env: { get: key => env[key] }, serve: handler => { globalThis.__currentEdgeHandler = handler; } };

async function token(subject = 'user_alice', party = 'https://app.example.test', signingKey = privateKey) {
  return new jose.SignJWT({ azp: party })
    .setProtectedHeader({ alg: 'RS256', kid: 'trusted' })
    .setIssuer('https://trusted.clerk.test')
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(signingKey);
}

const functions = [
  { name: 'community-comments', entry: 'supabase/functions/community-comments/index.ts', url: 'https://edge.test/community-comments?mode=counts' },
  { name: 'community-notifications', entry: 'supabase/functions/community-notifications/index.ts', url: 'https://edge.test/community-notifications?mode=list' },
];

for (const fn of functions) {
  const outfile = '/tmp/devcollective-' + fn.name + '-auth-test.mjs';
  await build({
    entryPoints: [fn.entry], outfile, bundle: true, platform: 'node', format: 'esm',
    plugins: [{
      name: 'edge-test-fixtures',
      setup(b) {
        b.onResolve({ filter: /edge-runtime/ }, () => ({ path: 'edge-runtime', namespace: 'edge-fixture' }));
        b.onLoad({ filter: /.*/, namespace: 'edge-fixture' }, () => ({ contents: '', loader: 'js' }));
        b.onResolve({ filter: /supabase-js@2/ }, () => ({ path: 'supabase', namespace: 'supabase-fixture' }));
        b.onLoad({ filter: /.*/, namespace: 'supabase-fixture' }, () => ({ contents: 'export const createClient = () => globalThis.__edgeSupabaseMock;', loader: 'js' }));
        b.onResolve({ filter: /jose@6/ }, () => ({ path: 'jose', namespace: 'jose-fixture' }));
        b.onLoad({ filter: /.*/, namespace: 'jose-fixture' }, () => ({
          contents: `import { createRemoteJWKSet as real, customFetch } from ${JSON.stringify(josePath)}; export { jwtVerify } from ${JSON.stringify(josePath)}; export const createRemoteJWKSet = url => real(url, { [customFetch]: globalThis.__jwksFetch });`,
          resolveDir: '/tmp', loader: 'js',
        }));
      },
    }],
  });
  await import(pathToFileURL(outfile).href);
  const handler = globalThis.__currentEdgeHandler;
  assert.equal(typeof handler, 'function', fn.name + ' registers a handler');

  const request = auth => new Request(fn.url, {
    method: 'GET',
    headers: auth ? { authorization: 'Bearer ' + auth } : {},
  });

  const anonymous = await handler(request(null));
  assert.equal(anonymous.status, 401, fn.name + ' rejects anonymous access');

  const wrongParty = await handler(request(await token('user_alice', 'https://attacker.example.test')));
  assert.equal(wrongParty.status, 401, fn.name + ' rejects untrusted authorized party');

  const attackerKeys = await jose.generateKeyPair('RS256');
  const forged = await handler(request(await token('user_alice', 'https://app.example.test', attackerKeys.privateKey)));
  assert.equal(forged.status, 401, fn.name + ' rejects forged signature');

  const trusted = await handler(request(await token()));
  assert.equal(trusted.status, 200, fn.name + ' accepts trusted Clerk token');
  if (fn.name === 'community-notifications') {
    const body = await trusted.json();
    assert.equal(body.notifications[0].actorId, 'user_actor', 'notification carries actor identity');
    assert.equal(body.notifications[0].actorGithubUrl, 'https://github.com/inputtext', 'trusted GitHub links are retained');
    assert.equal(body.notifications[0].actorLinkedinUrl, null, 'unsafe external profile links are omitted');
  }
}

console.log('PASS: community-comments and community-notifications reject anonymous, wrong-party, and forged tokens and accept trusted signed Clerk tokens.');
