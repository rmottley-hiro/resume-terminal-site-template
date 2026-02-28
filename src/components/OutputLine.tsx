import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { OutputItem } from '../lib/types'

interface Props {
  item: OutputItem
}

/** Renders a single item in the terminal output area. */
export function OutputLine({ item }: Props) {
  if (item.kind === 'input-echo') {
    return (
      <div className="output-line input-echo">
        <span className="prompt-echo">
          <span className="prompt-user">guest</span>
          <span className="prompt-at">@</span>
          <span className="prompt-host">resume</span>
          <span className="prompt-sep">:</span>
          <span className="prompt-path">{item.path}</span>
          <span className="prompt-dollar">$</span>
        </span>{' '}
        <span className="cmd-text">{item.input}</span>
      </div>
    )
  }

  if (item.kind === 'markdown') {
    return (
      <div className="output-line markdown-output">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {item.content}
        </ReactMarkdown>
      </div>
    )
  }

  // plain text line
  const cls = ['output-line', item.cls ? `output-${item.cls}` : ''].filter(Boolean).join(' ')
  return <div className={cls}>{item.text}</div>
}
