import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '60px 24px', textAlign: 'center', fontFamily: 'sans-serif', color: '#1a1a1a' }}>
          <p style={{ fontSize: '20px', fontWeight: 400, marginBottom: '8px' }}>Something went wrong</p>
          <p style={{ color: '#888', marginBottom: '28px', fontSize: '14px' }}>Please refresh the page to continue.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: '9px 22px', cursor: 'pointer', border: '1px solid #ccc', borderRadius: '6px', background: '#fff', fontSize: '14px' }}
          >
            Refresh
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
