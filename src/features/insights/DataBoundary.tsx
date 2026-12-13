import { Component, type ErrorInfo, type ReactNode } from 'react'
import { EmptyState } from '../../ui'

interface State {
  error: Error | null
}

/** 資料載入失敗時顯示提示，避免整個 app 白畫面。 */
export class DataBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <EmptyState
          icon="⚠️"
          title="無法載入資料"
          description={this.state.error.message}
        />
      )
    }
    return this.props.children
  }
}
