// Runs before the reviewer subagent uses Bash, and blocks any command that isn't sure to only read.
// A subagent's tool list can't do this, because it allows all of Bash or none of it.

import { readFileSync } from 'node:fs'

const BLOCK = 2

// The only shell syntax allowed. Anything else, such as $( ) or a redirect to a file, is refused.
const SPACE = /[ \t]+/y
const HARMLESS_REDIRECT = /2>(?:\/dev\/null|&1)(?=[\s;|&]|$)/y
const SEPARATOR = /&&|\|\||[|;\n]/y
const WORD = /(?:'[^']*'|"(?:[^"\\$`]|\\.)*"|[\w./:=,@%+~^-])+/y

const READING_PROGRAMS = new Set(['cat', 'cut', 'grep', 'head', 'ls', 'nl', 'tail', 'wc'])
const READING_GIT_COMMANDS = new Set([
  'blame',
  'diff',
  'grep',
  'log',
  'ls-files',
  'merge-base',
  'rev-list',
  'rev-parse',
  'show',
  'status',
])

// Git accepts shortened options, so this covers --output and --open-files-in-pager however written.
const GIT_WRITES_OR_OPENS = /^--(?:o(?!neline$)|ext)/
const GIT_GREP_OPENS = /^-[^-]*O/
// A search through whole folders would include .env. git grep and the Grep tool leave it out,
// unless git is told to look beyond the files it tracks.
const SEARCHES_FOLDERS = /^(?:-[^-]*[rRd]|--(?:r|de|di))/
const GIT_IGNORES_TRACKING = /^--no-i/
const GIT_GREP_UNTRACKED = /^--(?:un|no-e)/
const ENV_FILE = /\.env(?!\.example)/i

function unquote(word) {
  return word.replace(/'([^']*)'|"((?:[^"\\]|\\.)*)"/g, (_, single, double) =>
    single === undefined ? double.replace(/\\(["\\$`])/g, '$1') : single,
  )
}

/** Splits a line into commands, each a list of words, or gives null if any of it isn't allowed. */
function parseCommands(line) {
  const commands = [[]]
  let position = 0
  const take = (pattern) => {
    pattern.lastIndex = position
    const match = pattern.exec(line)?.[0]
    position += match?.length ?? 0
    return match
  }
  while (position < line.length) {
    if (take(SPACE) || take(HARMLESS_REDIRECT)) continue
    if (take(SEPARATOR)) {
      commands.push([])
      continue
    }
    const word = take(WORD)
    if (!word) return null
    commands.at(-1).push(unquote(word))
  }
  return commands.filter((words) => words.length > 0)
}

function gitOnlyReads(words) {
  const [command, ...options] = words[0] === '--no-pager' ? words.slice(1) : words
  if (!READING_GIT_COMMANDS.has(command)) return false
  const refused = [GIT_WRITES_OR_OPENS, GIT_IGNORES_TRACKING]
  if (command === 'grep') refused.push(GIT_GREP_OPENS, GIT_GREP_UNTRACKED)
  return !options.some((option) => refused.some((pattern) => pattern.test(option)))
}

function onlyReads([program, ...options]) {
  if (options.some((option) => ENV_FILE.test(option))) return false
  if (program === 'git') return gitOnlyReads(options)
  if (program === 'grep' && options.some((option) => SEARCHES_FOLDERS.test(option))) return false
  return READING_PROGRAMS.has(program)
}

function isAllowed(line) {
  return parseCommands(line.trim())?.every(onlyReads) ?? false
}

function readCommand() {
  try {
    return JSON.parse(readFileSync(0, 'utf8')).tool_input.command
  } catch {
    return undefined
  }
}

const command = readCommand()
if (typeof command !== 'string' || !isAllowed(command)) {
  console.error(
    'Blocked: the reviewer only reads. Allowed: ' +
      `git ${[...READING_GIT_COMMANDS].join(', ')}; and ${[...READING_PROGRAMS].join(', ')}. ` +
      'Join them with | && || or ;. Put quotes around patterns. No cd, variables, $( ), ' +
      'redirects to files, recursive grep (use git grep or the Grep tool) or .env.',
  )
  process.exitCode = BLOCK
}
