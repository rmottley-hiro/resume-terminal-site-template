/** Shared TypeScript types for the terminal site. */

export interface FileNode {
  type: 'file'
  content: string
  markdown?: boolean
}

export interface DirNode {
  type: 'dir'
  children: Record<string, FsNode>
}

export type FsNode = FileNode | DirNode

/** An item that can appear in the terminal output */
export type OutputItem =
  | { id: string; kind: 'text'; text: string; cls?: string }
  | { id: string; kind: 'markdown'; content: string }
  | { id: string; kind: 'input-echo'; input: string; path: string }

/** State passed into command handlers */
export interface TerminalState {
  cwd: string[]
  setCwd: (cwd: string[]) => void
}

/** A raw command result before IDs are added */
export type CommandResult =
  | { kind: 'text'; text: string; cls?: string }
  | { kind: 'markdown'; content: string }
  | { kind: 'clear' }
