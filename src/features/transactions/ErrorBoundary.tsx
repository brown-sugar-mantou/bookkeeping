import { Component, type ReactNode } from 'react'
import { EmptyState } from '../../ui'

interface State {
  error: Error | null
}

/** 資料讀取失敗時顯示訊息，而不是整個 app 變白 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <EmptyState
          icon="⚠️"
          title="無法載入明細"
          description={this.state.error.message}
        />
      )
    }
    return this.props.children
  }
}
