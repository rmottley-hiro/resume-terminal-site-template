/**
 * Command implementations for the terminal site.
 *
 * Each command receives arguments and state, and returns an array of
 * CommandResult items.  The Terminal component then converts these to
 * OutputItems with unique IDs before storing them in state.
 */

import { resolvePath } from './fileSystem'
import type { CommandResult, TerminalState } from './types'

/* ── available commands ───────────────────────────────────── */

export const COMMANDS = [
  'help',
  'ls',
  'cd',
  'cat',
  'display',
  'echo',
  'about',
  'resume',
  'pwd',
  'clear',
] as const

/* ── helpers ──────────────────────────────────────────────── */

function err(msg: string): CommandResult[] {
  return [{ kind: 'text', text: msg, cls: 'error' }]
}

function lines(...strs: string[]): CommandResult[] {
  return strs.map((text) => ({ kind: 'text' as const, text }))
}

/* ── individual commands ──────────────────────────────────── */

function cmdHelp(): CommandResult[] {
  return lines(
    '┌─────────────────────────────────────────────────────────┐',
    '│                   Available Commands                    │',
    '├──────────────┬──────────────────────────────────────────┤',
    '│ ls           │ List files in the current directory      │',
    '│ cd <dir>     │ Change directory  (use ".." to go up)    │',
    '│ cat <file>   │ Print file contents                      │',
    '│ display <f>  │ Render a markdown file with formatting   │',
    '│ echo <text>  │ Echo text back to the terminal           │',
    '│ about        │ Display info about me                    │',
    '│ resume       │ Display my resume                        │',
    '│ clear        │ Clear the terminal screen                │',
    '│ pwd          │ Print working directory                  │',
    '│ help         │ Show this help message                   │',
    '└──────────────┴──────────────────────────────────────────┘',
  )
}

function cmdLs(args: string[], state: TerminalState): CommandResult[] {
  const target = args[0]
  if (target && !target.endsWith('/')) {
    return err('ls: argument must be a directory')
  }

  const node = target ? resolvePath([...state.cwd, target.slice(0, -1)]) : resolvePath(state.cwd)
  if (!node || node.type !== 'dir') return err('ls: not a directory')

  const entries = Object.entries(node.children)
  if (entries.length === 0) return lines('(empty directory)')

  // Sort directories first, then files, each group alphabetically
  const sorted = entries.sort(([nameA, childA], [nameB, childB]) => {
    if (childA.type === 'dir' && childB.type !== 'dir') return -1
    if (childA.type !== 'dir' && childB.type === 'dir') return 1
    return nameA.localeCompare(nameB)
  })

  return sorted.map(([name, child]) => ({
    kind: 'text' as const,
    text: child.type === 'dir' ? name + '/' : name,
    cls: child.type === 'dir' ? 'dir' : 'file',
  }))
}

function cmdCd(args: string[], state: TerminalState): CommandResult[] {
  let target = args[0]
  if (!target) return err('cd: missing operand')

  let newCwd: string[]
  if (target === '..') {
    if (state.cwd.length === 0) return []; // already at root
    newCwd = state.cwd.slice(0, -1)
  } else if (target === '~' || target === '/') {
    newCwd = []
  } else {
    if (target.endsWith('/')) {
      // if target is a directory and ends with '/', remove the slash to allow navigation
      target = target.slice(0, -1)
    }
    newCwd = [...state.cwd, target]
  }

  const node = resolvePath(newCwd)
  if (!node) return err(`cd: ${target}: No such file or directory`)
  if (node.type !== 'dir') return err(`cd: ${target}: Not a directory`)

  state.setCwd(newCwd)
  return []
}

function cmdCat(args: string[], state: TerminalState): CommandResult[] {
  const filename = args[0]
  if (!filename) return err('cat: missing operand')

  const node = resolvePath([...state.cwd, filename])
  if (!node) return err(`cat: ${filename}: No such file or directory`)
  if (node.type === 'dir') return err(`cat: ${filename}: Is a directory`)

  return node.content
    .split('\n')
    .map((text) => ({ kind: 'text' as const, text }))
}

function cmdDisplay(args: string[], state: TerminalState): CommandResult[] {
  const filename = args[0]
  if (!filename) return err('display: missing operand')

  const node = resolvePath([...state.cwd, filename])
  if (!node) return err(`display: ${filename}: No such file or directory`)
  if (node.type === 'dir') return err(`display: ${filename}: Is a directory`)

  if (!node.markdown) {
    // Fall back to plain cat for non-markdown files
    return node.content.split('\n').map((text) => ({ kind: 'text' as const, text }))
  }

  // Delegate rendering to react-markdown in the OutputLine component
  return [{ kind: 'markdown', content: node.content }]
}

function cmdEcho(args: string[]): CommandResult[] {
  return lines(args.join(' '))
}

function cmdAbout(): CommandResult[] {
  const aboutNode = resolvePath(['about.md'])
  if (!aboutNode || aboutNode.type !== 'file') return err('about: file not found')
  return [{ kind: 'markdown', content: aboutNode.content }]
}

function cmdResume(): CommandResult[] {
  const resumeNode = resolvePath(['resume.md'])
  if (!resumeNode || resumeNode.type !== 'file') return err('resume: file not found')
  return [{ kind: 'markdown', content: resumeNode.content }]
}

function cmdPwd(state: TerminalState): CommandResult[] {
  const path = '/' + state.cwd.join('/')
  return lines(path)
}

function cmdClear(): CommandResult[] {
  return [{ kind: 'clear' }]
}

/* ── tokeniser ────────────────────────────────────────────── */

/** Split a raw input string into tokens, respecting double-quoted strings. */
function tokenise(input: string): string[] {
  const tokens: string[] = []
  let current = ''
  let inQuote = false
  for (const ch of input) {
    if (ch === '"') {
      inQuote = !inQuote
    } else if (ch === ' ' && !inQuote) {
      if (current) { tokens.push(current); current = ''; }
    } else {
      current += ch
    }
  }
  if (current) tokens.push(current)
  return tokens
}

/* ── dispatcher ───────────────────────────────────────────── */

/**
 * Parse and execute a command string.
 * Returns an array of CommandResult items (no IDs yet).
 */
export function execute(input: string, state: TerminalState): CommandResult[] {
  const trimmed = input.trim()
  if (!trimmed) return []

  const [cmd, ...args] = tokenise(trimmed)

  switch (cmd.toLowerCase()) {
    case 'help':    return cmdHelp()
    case 'ls':      return cmdLs(args, state)
    case 'cd':      return cmdCd(args, state)
    case 'cat':     return cmdCat(args, state)
    case 'display': return cmdDisplay(args, state)
    case 'echo':    return cmdEcho(args)
    case 'about':   return cmdAbout()
    case 'resume':  return cmdResume()
    case 'pwd':     return cmdPwd(state)
    case 'clear':   return cmdClear()
    default:
      return err(`${cmd}: command not found — type 'help' for a list of commands`)
  }
}

/**
 * Get completion suggestions for the current input.
 * Returns an array of possible completions.
 */
export function getCompletions(input: string, cwd: string[]): string[] {
  const trimmed = input.trimStart()
  const parts = trimmed.split(/\s+/)

  // If we're completing the first word (command)
  if (parts.length <= 1) {
    const prefix = parts[0]?.toLowerCase() ?? ''
    return COMMANDS.filter(cmd => cmd.startsWith(prefix))
  }

  // Otherwise, complete file/directory names
  const cmd = parts[0].toLowerCase()
  const lastPart = parts[parts.length - 1] ?? ''

  // Get the current directory contents
  const node = resolvePath(cwd)
  if (!node || node.type !== 'dir') return []

  const entries = Object.entries(node.children)

  // Filter based on the partial input
  const matches = entries
    .filter(([name]) => name.toLowerCase().startsWith(lastPart.toLowerCase()))
    .map(([name, child]) => child.type === 'dir' ? name + '/' : name)

  // For 'cd', only show directories
  if (cmd === 'cd') {
    return matches.filter(name => name.endsWith('/'))
  }

  return matches
}
