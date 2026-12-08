import { readFileSync } from 'node:fs';
import process from 'node:process';

const input = readFileSync(0, 'utf8');
const data = input ? JSON.parse(input) : {};
const toolInput = data.tool_input ?? {};

const filePath = String(toolInput.file_path ?? toolInput.path ?? '').replaceAll('\\', '/');
const pattern = String(toolInput.pattern ?? '').replaceAll('\\', '/');
const command = String(toolInput.command ?? '').replaceAll('\\', '/');

const touchesProdExport =
  /(^|\/)prod-utdrag(\/|$)/.test(filePath) ||
  /prod-utdrag|kunder-utdrag\.csv/i.test(pattern) ||
  /prod-utdrag|kunder-utdrag\.csv/i.test(command);

if (touchesProdExport) {
  process.stderr.write(
    'BLOCKED by PreToolUse hook: Agent is forbidden from reading or inspecting prod-utdrag/ (production customer export).\n',
  );
  process.exit(2);
}
