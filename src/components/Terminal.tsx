import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { execute, getCompletions } from '../lib/commands'
import type { OutputItem } from '../lib/types'
import { OutputLine } from './OutputLine'
import { TitleBar } from './TitleBar'

const WELCOME_LINES: OutputItem[] = [
  { id: 'w0', kind: 'text', text: '' },
  { id: 'w1', kind: 'text', text: '  ██████╗ ███████╗███████╗██╗   ██╗███╗   ███╗███████╗', cls: 'banner' },
  { id: 'w2', kind: 'text', text: '  ██╔══██╗██╔════╝██╔════╝██║   ██║████╗ ████║██╔════╝', cls: 'banner' },
  { id: 'w3', kind: 'text', text: '  ██████╔╝█████╗  ███████╗██║   ██║██╔████╔██║█████╗  ', cls: 'banner' },
  { id: 'w4', kind: 'text', text: '  ██╔══██╗██╔══╝  ╚════██║██║   ██║██║╚██╔╝██║██╔══╝  ', cls: 'banner' },
  { id: 'w5', kind: 'text', text: '  ██║  ██║███████╗███████║╚██████╔╝██║ ╚═╝ ██║███████╗', cls: 'banner' },
  { id: 'w6', kind: 'text', text: "  ╚═╝  ╚═╝╚══════╝╚══════╝ ╚═════╝ ╚═╝     ╚═╝╚══════╝", cls: 'banner' },
  { id: 'w7', kind: 'text', text: '' },
  { id: 'w8', kind: 'text', text: "  Interactive Resume Terminal — type 'help' to get started", cls: 'info' },
  { id: 'w9', kind: 'text', text: "  Type 'about' to learn about me or 'resume' to view my experience", cls: 'info' },
  { id: 'w10', kind: 'text', text: '' },
]

let idCounter = 0
function nextId(): string {
  return `out-${++idCounter}`
}

function promptPath(cwd: string[]): string {
  return cwd.length === 0 ? '~' : '~/' + cwd.join('/')
}

/** The main terminal component. */
export function Terminal() {
  const [cwd, setCwd] = useState<string[]>([])
  const [outputItems, setOutputItems] = useState<OutputItem[]>(WELCOME_LINES)
  const [inputValue, setInputValue] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [histIndex, setHistIndex] = useState(-1)
  const [completions, setCompletions] = useState<string[]>([])
  const [completionIndex, setCompletionIndex] = useState(-1)

  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Scroll to bottom whenever output changes
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [outputItems])

  // Auto-focus the input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const runCommand = useCallback(
    (input: string) => {
      const path = promptPath(cwd)

      // Build mutable newCwd so setCwd can be called inside execute
      let newCwd = cwd
      const state = {
        cwd: newCwd,
        setCwd: (c: string[]) => { newCwd = c; },
      }

      const results = execute(input, state)

      // Check if first result is a clear signal
      if (results[0]?.kind === 'clear') {
        setCwd(newCwd)
        setOutputItems([])
        return
      }

      const echo: OutputItem = { id: nextId(), kind: 'input-echo', input, path }
      const newItems: OutputItem[] = results
        .filter((r) => r.kind !== 'clear')
        .map((r) => {
          if (r.kind === 'text') return { id: nextId(), kind: 'text' as const, text: r.text, cls: r.cls }
          return { id: nextId(), kind: 'markdown' as const, content: r.content }
        })

      setCwd(newCwd)
      setOutputItems((prev) => [...prev, echo, ...newItems])
    },
    [cwd],
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault()

        const matches = getCompletions(inputValue, cwd)

        if (matches.length === 0) {
          // No completions available
          setCompletions([])
          setCompletionIndex(-1)
          return
        }

        if (matches.length === 1) {
          // Single match - auto-complete
          const parts = inputValue.trimStart().split(/\s+/)
          if (parts.length <= 1) {
            // Completing command
            setInputValue(matches[0] + ' ')
          } else {
            // Completing file/directory
            parts[parts.length - 1] = matches[0]
            setInputValue(parts.join(' ') + (matches[0].endsWith('/') ? '' : ' '))
          }
          setCompletions([])
          setCompletionIndex(-1)
        } else {
          // Multiple matches - show them and select first
          if (completions.length > 0 && completions.join() === matches.join()) {
            // Already showing same completions, cycle through
            const nextIndex = (completionIndex + 1) % matches.length
            setCompletionIndex(nextIndex)
          } else {
            // Show completions and select first
            setCompletions(matches)
            setCompletionIndex(0)
          }
        }
        return
      }

      // Arrow key navigation for completions
      if (completions.length > 0) {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          setCompletionIndex((prev) => (prev + 1) % completions.length)
          return
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setCompletionIndex((prev) => (prev - 1 + completions.length) % completions.length)
          return
        }
        if (e.key === 'Enter' && completionIndex >= 0) {
          e.preventDefault()
          const selected = completions[completionIndex]
          const parts = inputValue.trimStart().split(/\s+/)
          if (parts.length <= 1) {
            setInputValue(selected + ' ')
          } else {
            parts[parts.length - 1] = selected
            setInputValue(parts.join(' ') + (selected.endsWith('/') ? '' : ' '))
          }
          setCompletions([])
          setCompletionIndex(-1)
          return
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          setCompletions([])
          setCompletionIndex(-1)
          return
        }
      }

      // Clear completions on any other key
      if (completions.length > 0 && e.key !== 'Shift') {
        setCompletions([])
        setCompletionIndex(-1)
      }

      if (e.key === 'Enter') {
        const input = inputValue
        setInputValue('')
        setHistIndex(-1)
        if (input.trim()) {
          setHistory((prev) => {
            const updated = [input, ...prev]
            return updated.slice(0, 100)
          })
        }
        runCommand(input)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        const next = Math.min(histIndex + 1, history.length - 1)
        if (history[next] !== undefined) setInputValue(history[next])
        setHistIndex(next)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        const next = histIndex - 1
        if (next < 0) {
          setInputValue('')
          setHistIndex(-1)
        } else {
          if (history[next] !== undefined) setInputValue(history[next])
          setHistIndex(next)
        }
      }
    },
    [inputValue, histIndex, history, runCommand, cwd, completions, completionIndex],
  )

  const path = promptPath(cwd)

  return (
    <div id="terminal" onClick={() => inputRef.current?.focus()}>
      <TitleBar path={path} />

      <div id="output" ref={outputRef} aria-live="polite" aria-label="Terminal output">
        {outputItems.map((item) => (
          <OutputLine key={item.id} item={item} />
        ))}
      </div>

      {completions.length > 0 && (
        <div id="completions-row">
          {completions.map((completion, index) => (
            <span
              key={completion}
              className={`completion-item${index === completionIndex ? ' selected' : ''}`}
              onClick={() => {
                const parts = inputValue.trimStart().split(/\s+/)
                if (parts.length <= 1) {
                  setInputValue(completion + ' ')
                } else {
                  parts[parts.length - 1] = completion
                  setInputValue(parts.join(' ') + (completion.endsWith('/') ? '' : ' '))
                }
                setCompletions([])
                setCompletionIndex(-1)
                inputRef.current?.focus()
              }}
            >
              {completion}
            </span>
          ))}
        </div>
      )}

      <div id="prompt-row">
        <div id="prompt-label" aria-hidden="true">
          <span className="prompt-user">guest</span>
          <span className="prompt-at">@</span>
          <span className="prompt-host">resume</span>
          <span className="prompt-sep">:</span>
          <span className="prompt-path">{path}</span>
          <span className="prompt-dollar">$</span>
        </div>
        <input
          ref={inputRef}
          id="cmd-input"
          type="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Terminal input"
          placeholder="type a command…"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  )
}
