import { execFileSync } from 'node:child_process';

export type SyncAuthMode = 'full' | 'rest-only' | 'unauthenticated';

export interface SyncAuth {
  token: string | null;
  mode: SyncAuthMode;
  source: 'PROJECTS_SYNC_TOKEN' | 'gh-cli' | 'GITHUB_TOKEN' | 'none';
}

function readGhCliToken(): string | null {
  try {
    // FIXED: Strip GITHUB_TOKEN and GH_TOKEN before invoking `gh auth token`
    // so CI's repo-scoped GITHUB_TOKEN is never misclassified as a user token.
    const sanitizedEnv: NodeJS.ProcessEnv = { ...process.env };
    delete sanitizedEnv.GITHUB_TOKEN;
    delete sanitizedEnv.GH_TOKEN;

    const output = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
      env: sanitizedEnv,
    }).trim();

    return output.length > 0 ? output : null;
  } catch {
    return null;
  }
}

export function resolveGitHubAuth(): SyncAuth {
  const syncToken = process.env.PROJECTS_SYNC_TOKEN?.trim();
  if (syncToken) {
    return {
      token: syncToken,
      mode: 'full',
      source: 'PROJECTS_SYNC_TOKEN',
    };
  }

  const ghToken = readGhCliToken();
  if (ghToken) {
    return {
      token: ghToken,
      mode: 'full',
      source: 'gh-cli',
    };
  }

  const ciToken = process.env.GITHUB_TOKEN?.trim();
  if (ciToken) {
    return {
      token: ciToken,
      mode: 'rest-only',
      source: 'GITHUB_TOKEN',
    };
  }

  return {
    token: null,
    mode: 'unauthenticated',
    source: 'none',
  };
}
