// Runs before Claude Code uses a tool, and blocks it if it would change a .env file.
// Terminal commands are matched by their wording, so an unusual one could still get past.

import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

const BLOCK = 2

const ENV_FILE = String.raw`\.env(?![\w.-])`
const MENTIONS_ENV = new RegExp(String.raw`(^|[\s"'=/\\:(,>])${ENV_FILE}`, 'i')
const REDIRECTS_TO_ENV = new RegExp(String.raw`>[>|]?\s*["']?([^\s"';|&<>]*[/\\])?${ENV_FILE}`, 'i')

// One command out of several joined by ; | & or a new line. Quoted text is kept whole.
const SINGLE_COMMAND = /(?:"[^"]*"|'[^']*'|[^;|&\n"'])+/g
const PREFIX = String.raw`^[\s({]*(?:sudo\s+|uv\s+run\s+)?`
const CHANGES_FILES = new RegExp(
  PREFIX +
    '(tee|cp|mv|rm|ln|dd|touch|truncate|install|unlink|shred|copy|move|del|erase|ren|ri|mi|ci|cpi|ni|sc|ac|clc|rni' +
    '|(set|add|clear)-content|out-file|tee-object|(remove|move|copy|new|rename)-item)(\\.exe)?\\s',
  'i',
)
// These change files only when told to edit in place or given code to run.
const RUNS_CODE = new RegExp(
  PREFIX +
    String.raw`(sed|perl|ruby|python[\d.]*|node|bash|sh|powershell|pwsh)(\.exe)?\s(.*\s)?-(-in-place|-eval|\w*[ceip])`,
  'is',
)
const DOTNET_WRITE = /::(write|append|create|delete|copy|move|replace)\w*\(/i

function commandChangesEnv(command) {
  if (REDIRECTS_TO_ENV.test(command)) return true
  const commands = command.match(SINGLE_COMMAND) ?? []
  return commands.some(
    (single) =>
      MENTIONS_ENV.test(single) &&
      [CHANGES_FILES, RUNS_CODE, DOTNET_WRITE].some((pattern) => pattern.test(single)),
  )
}

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'))
const file = input.file_path ?? input.notebook_path ?? ''

if (basename(file).toLowerCase() === '.env' || commandChangesEnv(input.command ?? '')) {
  console.error(
    'Blocked: .env holds secrets, so only the user changes it. ' +
      'Tell them what to change, and do not try another way.',
  )
  process.exitCode = BLOCK
}
