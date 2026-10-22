// Only repository identifiers reach a fixed GitHub API origin. Never follow redirects.
export function parseGithubRepo(input: string): { owner: string; repo: string } | null {
  if (input.length > 300) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password || url.search || url.hash) return null;
    const parts = url.pathname.replace(/\/$/, '').split('/');
    if (parts.length !== 3) return null;
    const owner = parts[1], repo = parts[2].replace(/\.git$/, '');
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(owner) || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$/.test(repo)) return null;
    return { owner, repo };
  } catch { return null; }
}
async function readBounded(response: Response, max = 128_000): Promise<string> {
  if (!response.ok || !response.body) throw new Error('Repository unavailable.');
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > max) throw new Error('Repository response too large.'); chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const joined = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(joined);
}
export async function fetchRepoSummary(input: string): Promise<string> {
  const parsed = parseGithubRepo(input); if (!parsed) return '';
  const { owner, repo } = parsed;
  // Encode each path segment separately after strict validation; no user-controlled host.
  const base = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo);
  const headers = { 'User-Agent': 'devcollective', Accept: 'application/vnd.github+json' };
  const options = { headers, redirect: 'error' as const, signal: AbortSignal.timeout(8000) };
  try {
    const meta = JSON.parse(await readBounded(await fetch(base, options)));
    const tree = JSON.parse(await readBounded(await fetch(base + '/contents', options)));
    let readme = '';
    try { readme = (await readBounded(await fetch(base + '/readme', { ...options, headers: { ...headers, Accept: 'application/vnd.github.raw+json' } }))).slice(0, 4000); } catch { /* README optional */ }
    const files = Array.isArray(tree) ? tree.slice(0, 40).map(f => String(f.name).slice(0, 100)).join(', ') : '';
    return JSON.stringify({ repository: `${owner}/${repo}`, description: String(meta.description || '').slice(0, 1000), language: meta.language, files, readme });
  } catch { return ''; }
}
