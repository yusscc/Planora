import { Component, type ErrorInfo, type ReactNode } from 'react'
import { captureDiagnostic } from './observability'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureDiagnostic('error', error.message, info.componentStack ?? undefined)
  }

  render() {
    if (this.state.failed) return <main className="fatal-error"><div><strong>Planora hit an unexpected error</strong><p>Your workspace data is still safe. Reload the app to continue.</p><button onClick={() => window.location.reload()}>Reload Planora</button></div></main>
    return this.props.children
  }
}
