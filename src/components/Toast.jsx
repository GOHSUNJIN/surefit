export default function Toast({ message, visible, type }) {
  return (
    <div className={'toast' + (visible ? ' toast--visible' : '') + (type === 'error' ? ' toast--error' : '')} aria-live="polite" aria-atomic="true">
      {message}
    </div>
  )
}
