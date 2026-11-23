import { Component, type ErrorInfo, type ReactNode } from 'react'
import { captureDiagnostic } from './observability'
import { readLang, translate } from './i18n'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureDiagnostic('error', error.message, info.componentStack ?? undefined)
  }

  render() {
    if (this.state.failed) {
      const lang = readLang()
      return <main className="fatal-error"><div><strong>{translate(lang, 'fatal.title')}</strong><p>{translate(lang, 'fatal.text')}</p><button className="btn primary" onClick={() => window.location.reload()}>{translate(lang, 'fatal.reload')}</button></div></main>
    }
    return this.props.children
  }
}
