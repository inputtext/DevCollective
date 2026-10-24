/**
 * Browser history helpers for the DevCollective SPA.
 *
 * A first authenticated workspace visit is bootstrapped with a same-site
 * Dashboard entry. Back from the first page therefore returns to Dashboard
 * rather than immediately leaving the site. After that, each workspace
 * navigation pushes a normal browser history entry.
 */
export const WORKSPACE_PREFIX = '#/workspace/';

export const routeFromHash = <T extends string>(
  hash: string,
  validRoutes: ReadonlySet<T>,
): T | null => {
  if (!hash.startsWith(WORKSPACE_PREFIX)) return null;
  let decoded: string;
  try { decoded = decodeURIComponent(hash.slice(WORKSPACE_PREFIX.length)); }
  catch { return null; }
  return validRoutes.has(decoded as T) ? decoded as T : null;
};

export const workspaceHash = (route: string) => WORKSPACE_PREFIX + route;

export const bootstrapWorkspaceHistory = (
  route: string,
): { initial: string; destination: string; needsDestinationEntry: boolean } => ({
  initial: workspaceHash('dashboard'),
  destination: workspaceHash(route),
  needsDestinationEntry: route !== 'dashboard',
});

export const restoredWorkspaceRoute = <T extends string>(
  hash: string,
  validRoutes: ReadonlySet<T>,
  isAuthenticated: boolean,
): T | 'landing' | 'dashboard' =>
  routeFromHash(hash, validRoutes) || (isAuthenticated ? 'dashboard' : 'landing');
