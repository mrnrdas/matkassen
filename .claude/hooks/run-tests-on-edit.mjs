import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const input = readFileSync(0, 'utf8');
const data = input ? JSON.parse(input) : {};
const filePath = String(data.tool_input?.file_path ?? '').replaceAll('\\', '/');

if (!/(^|\/)(src|public)(\/|$)/.test(filePath)) {
  process.exit(0);
}

const result = spawnSync('npm run test:enhet', {
  shell: true,
  encoding: 'utf8',
});

if (result.status !== 0) {
  process.stderr.write(
    `Unit tests failed after editing ${filePath}:\n${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  );
  process.exit(2);
}

process.stdout.write(`Unit tests passed after editing ${filePath}.\n`);
