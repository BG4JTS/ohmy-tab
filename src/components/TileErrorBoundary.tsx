import { WarningCircle } from '@phosphor-icons/react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface TileErrorBoundaryProps {
  label: string;
  isZh: boolean;
  resetKey?: string;
  children: ReactNode;
}

interface TileErrorBoundaryState {
  hasError: boolean;
}

/**
 * Instance-level error boundary isolating individual DesktopGrid tiles so a
 * crashing declarative or sandboxed widget never takes down the entire grid.
 */
export class TileErrorBoundary extends Component<
  TileErrorBoundaryProps,
  TileErrorBoundaryState
> {
  override state: TileErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): TileErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn(
      `[OhMyTab] Widget tile "${this.props.label}" crashed:`,
      error,
      info.componentStack,
    );
  }

  override componentDidUpdate(prevProps: TileErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    const { label, isZh } = this.props;
    return (
      <div
        role="alert"
        className="omt-card flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-xs"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        <WarningCircle
          size={20}
          weight="duotone"
          aria-hidden="true"
          style={{ color: 'var(--omt-danger)' }}
        />
        <p
          className="truncate font-semibold"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          {label}
        </p>
        <p className="text-[11px]">
          {isZh ? '此组件运行异常，已自动隔离。' : 'Widget crashed and was isolated.'}
        </p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="omt-btn omt-btn-secondary mt-0.5 h-7 rounded-full px-3 text-[11px] font-medium"
        >
          {isZh ? '重试' : 'Retry'}
        </button>
      </div>
    );
  }
}
