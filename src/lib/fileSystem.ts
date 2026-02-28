/**
 * Virtual file system for the terminal site.
 * Each node is either a directory (type: 'dir') or a file (type: 'file').
 * File content is stored as a string; markdown files are flagged with markdown: true.
 */

import type { DirNode, FsNode } from './types'
import aboutContent from '../content/about.md?raw'
import resumeContent from '../content/resume.md?raw'
import templateContent from '../content/template.md?raw'

export const FILE_SYSTEM: DirNode = {
  type: 'dir',
  children: {
    'README.txt': {
      type: 'file',
      content: `Welcome to my interactive resume terminal!

Type 'help' to see available commands.
Type 'about' to learn about me.
Use 'display resume.md' to view my full resume with formatting.

Navigation tips:
  ls            - list files in current directory
  cd <dir>      - enter a directory
  cd ..         - go up one level
  cat <file>    - print a file's contents
  display <file>- render a markdown file with formatting
`,
    },
    'about.md': {
      type: 'file',
      markdown: true,
      content: aboutContent,
    },
    'resume.md': {
      type: 'file',
      markdown: true,
      content: resumeContent,
    },
    'template.md': {
      type: 'file',
      markdown: true,
      content: templateContent,
    },
  },
}

/**
 * Resolve a path array to a node in the file system.
 * Returns null if the path does not exist.
 */
export function resolvePath(pathParts: string[]): FsNode | null {
  let node: FsNode = FILE_SYSTEM
  for (const part of pathParts) {
    if (node.type !== 'dir' || !(part in node.children)) return null
    node = node.children[part]
  }
  return node
}
