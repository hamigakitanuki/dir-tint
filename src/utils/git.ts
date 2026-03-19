import { execSync } from 'child_process';

export function getGitRoot(cwd?: string): string | null {
  try {
    const root = execSync('git rev-parse --show-toplevel', {
      cwd: cwd ?? process.cwd(),
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    return root || null;
  } catch {
    return null;
  }
}
