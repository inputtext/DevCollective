import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const require = createRequire(process.cwd() + '/package.json');
const { build } = require('esbuild');
const josePath = process.env.JOSE_TEST_MODULE;
if (!josePath) throw new Error('Set JOSE_TEST_MODULE to a jose v6 module path.');
const jose = await import(pathToFileURL(josePath));

const state = {
  tokens: [],
  profiles: new Set(['user_alice']),
  seq: 0,
};
class Query {
  constructor(table) { this.table = table; this.operation = 'select'; this.payload = null; this.filters = []; this.columns = ''; }
  select(columns) { this.columns = columns || ''; return this; }
  delete() { this.operation = 'delete'; return this; }
  insert(payload) { this.operation = 'insert'; this.payload = payload; return this; }
  update(payload) { this.operation = 'update'; this.payload = payload; return this; }
  eq(column, value) { this.filters.push(['eq', column, value]); return this; }
  is(column, value) { this.filters.push(['is', column, value]); return this; }
  gt(column, value) { this.filters.push(['gt', column, value]); return this; }
  matches(row) {
    return this.filters.every(([op, column, value]) => {
      if (op === 'eq') return row[column] === value;
      if (op === 'is') return row[column] === value;
      if (op === 'gt') return String(row[column]) > String(value);
      return false;
    });
  }
  execute(single) {
    let data = null;
    if (this.table === 'devcollective_account_deletion_tokens') {
      if (this.operation === 'delete') {
        const before = state.tokens.length;
        state.tokens = state.tokens.filter(row => !this.matches(row));
        data = { count: before - state.tokens.length };
      } else if (this.operation === 'insert') {
        const row = { id: 'token-row-' + (++state.seq), consumed_at: null, ...this.payload };
        state.tokens.push(row);
        data = row;
      } else if (this.operation === 'select') {
        const row = state.tokens.find(row => this.matches(row)) || null;
        data = row ? (this.columns.includes('clerk_user_id') ? { id: row.id, clerk_user_id: row.clerk_user_id } : { id: row.id }) : null;
      } else if (this.operation === 'update') {
        const row = state.tokens.find(row => this.matches(row)) || null;
        if (row) Object.assign(row, this.payload);
        data = row ? { id: row.id } : null;
      }
    } else if (this.table === 'devcollective_profiles' && this.operation === 'delete') {
      const before = state.profiles.size;
      for (const id of [...state.profiles]) if (this.matches({ clerk_user_id: id })) state.profiles.delete(id);
      data = { count: before - state.profiles.size };
    }
    return Promise.resolve({ data: single ? data : null, error: null });
  }
  then(resolve, reject) { return this.execute(false).then(resolve, reject); }
  maybeSingle() { return this.execute(true); }
}
const db = { from: table => new Query(table) };
const env = {
  SUPABASE_URL: 'https://supabase.test',
  SUPABASE_SERVICE_ROLE_KEY: 'unit-test-only',
  CLERK_ISSUER_URL: 'https://trusted.clerk.test',
  CLERK_AUTHORIZED_PARTIES: 'https://app.example.test',
};
const { publicKey, privateKey } = await jose.generateKeyPair('RS256');
const jwk = await jose.exportJWK(publicKey);
jwk.kid = 'trusted';
globalThis.__jwksFetch = async url => {
  assert.equal(String(url), 'https://trusted.clerk.test/.well-known/jwks.json');
  return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'content-type': 'application/json' } });
};
globalThis.__edgeSupabaseMock = db;
globalThis.__edgeHandler = null;
globalThis.Deno = {
  env: { get: key => env[key] },
  serve: handler => { globalThis.__edgeHandler = handler; },
};

await build({
  entryPoints: ['supabase/functions/account-deletion/index.ts'],
  outfile: '/tmp/devcollective-account-deletion-test.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  plugins: [{
    name: 'edge-test-fixtures',
    setup(b) {
      b.onResolve({ filter: /^jsr:@supabase\/functions-js\/edge-runtime\.d\.ts$/ }, () => ({ path: 'edge-runtime', namespace: 'edge-fixture' }));
      b.onLoad({ filter: /.*/, namespace: 'edge-fixture' }, () => ({ contents: '', loader: 'js' }));
      b.onResolve({ filter: /^https:\/\/esm\.sh\/@supabase\/supabase-js@2$/ }, () => ({ path: 'supabase', namespace: 'supabase-fixture' }));
      b.onLoad({ filter: /.*/, namespace: 'supabase-fixture' }, () => ({ contents: 'export const createClient = () => globalThis.__edgeSupabaseMock;', loader: 'js' }));
      b.onResolve({ filter: /^https:\/\/esm\.sh\/jose@6$/ }, () => ({ path: 'jose', namespace: 'jose-fixture' }));
      b.onLoad({ filter: /.*/, namespace: 'jose-fixture' }, () => ({
        contents: `import { createRemoteJWKSet as real, customFetch } from ${JSON.stringify(josePath)}; export { jwtVerify } from ${JSON.stringify(josePath)}; export const createRemoteJWKSet = url => real(url, { [customFetch]: globalThis.__jwksFetch });`,
        resolveDir: '/tmp',
        loader: 'js',
      }));
    },
  }],
});
await import('file:///tmp/devcollective-account-deletion-test.mjs');
const handler = globalThis.__edgeHandler;
assert.equal(typeof handler, 'function');

async function makeToken(subject = 'user_alice', party = 'https://app.example.test', key = privateKey, lifetime = '5m') {
  return new jose.SignJWT({ azp: party })
    .setProtectedHeader({ alg: 'RS256', kid: 'trusted' })
    .setIssuer('https://trusted.clerk.test')
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(lifetime)
    .sign(key);
}
async function call(action, { token, auth, subject = 'user_alice' } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (auth) headers.authorization = 'Bearer ' + auth;
  return handler(new Request('https://edge.test/account-deletion', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action, ...(token ? { token } : {}) }),
  }));
}

assert.equal((await call('prepare')).status, 401, 'prepare rejects anonymous requests');
assert.equal(state.tokens.length, 0);

const wrongParty = await makeToken('user_alice', 'https://attacker.example.test');
assert.equal((await call('prepare', { auth: wrongParty })).status, 401, 'prepare rejects an untrusted authorized party');
assert.equal(state.tokens.length, 0);

const trusted = await makeToken();
const prepare = await call('prepare', { auth: trusted });
assert.equal(prepare.status, 200);
const prepared = await prepare.json();
assert.match(prepared.token, /^[a-f0-9]{64}$/);
assert.ok(Date.parse(prepared.expiresAt) > Date.now());
assert.equal(state.tokens.length, 1);
assert.ok(state.profiles.has('user_alice'));

assert.equal((await call('cleanup', { token: 'invalid' })).status, 400, 'malformed deletion tokens are rejected');
assert.ok(state.profiles.has('user_alice'));

const cleanup = await call('cleanup', { token: prepared.token });
assert.equal(cleanup.status, 200);
assert.deepEqual(await cleanup.json(), { success: true });
assert.ok(!state.profiles.has('user_alice'), 'only the profile bound to the one-time token is deleted');
assert.equal(state.tokens[0].consumed_at !== null, true);
assert.equal((await call('cleanup', { token: prepared.token })).status, 401, 'a consumed token cannot be reused');

state.profiles.add('user_alice');
const secondPrepare = await call('prepare', { auth: trusted });
assert.equal(secondPrepare.status, 200);
const expired = await secondPrepare.json();
const row = state.tokens.find(item => item.token_hash !== undefined && item.consumed_at === null);
row.expires_at = new Date(Date.now() - 1000).toISOString();
assert.equal((await call('cleanup', { token: expired.token })).status, 401, 'expired deletion tokens are rejected');
assert.ok(state.profiles.has('user_alice'), 'expired tokens do not delete profiles');

const attackerKey = await jose.generateKeyPair('RS256');
const forged = await makeToken('user_alice', 'https://app.example.test', attackerKey.privateKey);
assert.equal((await call('prepare', { auth: forged })).status, 401, 'forged signature is rejected');
console.log('PASS: account deletion requires a trusted Clerk session to prepare; tokens are expiring, one-time, and user-scoped.');
