/** macOS-style title bar with traffic-light buttons. */
export function TitleBar({ path }: { path: string }) {
  return (
    <div id="title-bar">
      <div className="traffic-light tl-red" />
      <div className="traffic-light tl-yellow" />
      <div className="traffic-light tl-green" />
      <span className="title">guest@resume:{path} — bash</span>
    </div>
  )
}
