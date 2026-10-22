import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createResourceLimiter, isValidEmail, escapeHtml } from '../server/security.ts';
import { parseGithubRepo, fetchRepoSummary } from '../server/githubSummary.ts';
import { isCollegeEmail, isOfficialCollegeEmail } from '../server/adminRoutes.ts';

function invoke(limiter: ReturnType<typeof createResourceLimiter>, user?: string) {
  const res = Object.assign(new EventEmitter(), { code: 200, headers: {} as Record<string, string>, status(code: number) { this.code = code; return this; }, json(body: unknown) { return body; }, setHeader(k: string, v: string) { this.headers[k] = v; } });
  let passed = false;
  limiter({ authUserId: user } as any, res as any, () => { passed = true; });
  return { res, passed };
}
test('email validation is bounded and rejects lookalike college domains', () => {
  assert.equal(isValidEmail('a.b.cse@ghrietn.raisoni.net'), true);
  assert.equal(isCollegeEmail('a.b.cse@ghrietn.raisoni.net'), true);
  for (const email of ['a.b.cse@ghrietn-raisoni.net', 'a.b.cse@ghrietnXraisoni.net', 'a.b.cse@ghrietn.raisoni.net.evil.test', 'a@b@ghrietn.raisoni.net']) {
    assert.equal(isCollegeEmail(email), false); assert.equal(isOfficialCollegeEmail(email), false);
  }
  assert.equal(isValidEmail('x@' + '!.'.repeat(100_000)), false);
  assert.equal(isValidEmail('x\n@y.test'), false);
});
test('email HTML escapes every markup delimiter', () => {
  assert.equal(escapeHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#039;');
});
test('quota rejects anonymous calls, limits requests, and keeps users isolated', () => {
  const limit = createResourceLimiter(2);
  assert.equal(invoke(limit).res.code, 401);
  for (let i = 0; i < 2; i++) { const x = invoke(limit, 'alice'); assert.equal(x.passed, true); x.res.emit('finish'); }
  assert.equal(invoke(limit, 'alice').res.code, 429);
  const bob = invoke(limit, 'bob'); assert.equal(bob.passed, true); bob.res.emit('finish');
});
test('concurrency slots survive disconnects and release on completion', () => {
  const limit = createResourceLimiter(10, 60_000, 1, 1);
  const a = invoke(limit, 'alice'); assert.equal(a.passed, true);
  a.res.emit('close');
  assert.equal(invoke(limit, 'alice').res.code, 429);
  assert.equal(invoke(limit, 'bob').res.code, 429);
  a.res.emit('finish'); a.res.emit('finish');
  const b = invoke(limit, 'bob'); assert.equal(b.passed, true); b.res.emit('finish');
});
test('GitHub parser accepts only exact HTTPS repo URLs', () => {
  assert.deepEqual(parseGithubRepo('https://github.com/inputtext/DevCollective.git'), { owner: 'inputtext', repo: 'DevCollective' });
  for (const input of ['http://github.com/a/b', 'https://github.com.evil.test/a/b', 'https://evil.test/github.com/a/b', 'https://github.com@127.0.0.1/a/b', 'https://github.com/a/%2e%2e', 'https://github.com/a/b?x=1', 'https://github.com:444/a/b', 'https://github.com/a/b/contents', 'https://github.com/a/b#x']) assert.equal(parseGithubRepo(input), null, input);
});
test('repo fetch uses fixed origin, redirect rejection, timeout and bounded responses', async () => {
  const original = globalThis.fetch; const seen: string[] = [];
  globalThis.fetch = (async (input, init) => {
    seen.push(String(input)); assert.equal(new URL(String(input)).origin, 'https://api.github.com');
    assert.equal(init?.redirect, 'error'); assert.ok(init?.signal);
    return new Response(String(input).endsWith('/readme') ? 'README' : String(input).endsWith('/contents') ? '[]' : '{}');
  }) as typeof fetch;
  try {
    assert.equal(await fetchRepoSummary('https://evil.test/github.com/a/b'), ''); assert.equal(seen.length, 0);
    assert.match(await fetchRepoSummary('https://github.com/a/b'), /README/); assert.equal(seen.length, 3);
    globalThis.fetch = (async () => new Response('x'.repeat(128_001))) as typeof fetch;
    assert.equal(await fetchRepoSummary('https://github.com/a/b'), '');
  } finally { globalThis.fetch = original; }
});
