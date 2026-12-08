import { readFileSync } from 'node:fs';
import process from 'node:process';

const input = readFileSync(0, 'utf8');
const data = input ? JSON.parse(input) : {};
const toolName = String(data.tool_name ?? '');
const toolInput = data.tool_input ?? {};

const filePath = String(toolInput.file_path ?? '').replaceAll('\\', '/');
const command = String(toolInput.command ?? '').replaceAll('\\', '/');

const targetsTestFile = /(^|\/)tests(\/|$)/.test(filePath);
const mutatesTestsViaBash =
  toolName === 'Bash' &&
  /(^|[^a-zA-Z0-9_])tests\//.test(command) &&
  /(>|>>|\brm\b|\bmv\b|\bcp\b|\bRemove-Item\b|\bSet-Content\b|\bOut-File\b|\bAdd-Content\b|\btee\b|\bsed\s+-i)/i.test(
    command,
  );

if (targetsTestFile || mutatesTestsViaBash) {
  process.stderr.write(
    'BLOCKED by PreToolUse hook: Agent is not allowed to modify files in tests/. Propose the change to the user instead.\n',
  );
  process.exit(2);
}
