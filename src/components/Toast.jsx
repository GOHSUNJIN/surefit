export default function Toast({ message, visible }) {
  return (
    <div className={'toast' + (visible ? ' toast--visible' : '')} aria-live="polite" aria-atomic="true">
      {message}
    </div>
  )
}
