import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const input = readFileSync(0, 'utf8');
const data = input ? JSON.parse(input) : {};

if (data.stop_hook_active) {
  process.exit(0);
}

for (const cmd of ['npm run typecheck', 'npm run lint', 'npm test']) {
  const result = spawnSync(cmd, { shell: true, encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(
      `Verification gate failed at "${cmd}":\n${result.stdout ?? ''}\n${result.stderr ?? ''}`,
    );
    process.exit(2);
  }
}
