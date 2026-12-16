import { Clock, Code, Globe, Sparkle, Timer } from '@phosphor-icons/react';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';

function AdaptivePreviewFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex h-full w-full max-w-[240px] flex-col justify-between overflow-hidden p-2.5 shadow-sm"
      style={{
        backgroundColor: 'var(--omt-surface-low)',
        border: '1px solid var(--omt-outline-variant)',
        borderRadius: 'var(--omt-radius-control)',
        color: 'var(--omt-on-surface)',
      }}
    >
      {children}
    </div>
  );
}

export function OnlineWidgetPreview({
  widget,
  title,
}: {
  widget: SandboxedWidgetManifest;
  title: string;
}) {
  if (widget.thumbnailUrl) {
    return (
      <img
        src={widget.thumbnailUrl}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-28 w-full object-cover"
        style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="relative flex h-28 w-full items-center justify-center overflow-hidden p-3"
      style={{
        background:
          widget.themeMode === 'custom'
            ? 'radial-gradient(circle at 50% 25%, var(--omt-tertiary-container), transparent 72%), var(--omt-surface-lowest)'
            : 'radial-gradient(circle at 22% 18%, var(--omt-primary-container), transparent 68%), var(--omt-surface-lowest)',
        borderBottom: '1px solid var(--omt-outline-variant)',
      }}
    >
      {widget.id === 'year-progress' ? (
        <AdaptivePreviewFrame>
          <div className="flex items-center justify-between text-[9px]">
            <span style={{ color: 'var(--omt-on-surface-variant)' }}>2026</span>
            <span
              className="px-1.5 py-0.5 font-semibold"
              style={{
                backgroundColor: 'var(--omt-primary-container)',
                color: 'var(--omt-on-primary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              68d left
            </span>
          </div>
          <span className="tabular-nums text-lg leading-none font-bold">81.42%</span>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--omt-surface-highest)' }}
          >
            <div
              className="h-full w-4/5 rounded-full"
              style={{ backgroundColor: 'var(--omt-primary)' }}
            />
          </div>
        </AdaptivePreviewFrame>
      ) : widget.id === 'github-repo-pulse' || widget.id === 'crypto-fx-ticker' ? (
        <AdaptivePreviewFrame>
          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-1 truncate">
              <Code size={11} style={{ color: 'var(--omt-primary)' }} />
              {widget.id === 'github-repo-pulse' ? 'wxt-dev/wxt' : '1 USD'}
            </span>
            <span style={{ color: 'var(--omt-primary)' }}>
              {widget.id === 'github-repo-pulse' ? 'TS' : '+1.4%'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(widget.id === 'github-repo-pulse'
              ? [
                  ['Stars', '6.2k'],
                  ['Forks', '410'],
                  ['Issues', '38'],
                ]
              : [
                  ['CNY', '7.24'],
                  ['EUR', '0.92'],
                  ['BTC', '$92k'],
                ]
            ).map(([k, v]) => (
              <div
                key={k}
                className="flex flex-col px-1.5 py-1"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <span
                  className="text-[8px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {k}
                </span>
                <span className="tabular-nums text-[10px] font-bold">{v}</span>
              </div>
            ))}
          </div>
        </AdaptivePreviewFrame>
      ) : widget.id === 'rss-reader' || widget.id === 'daily-quote' ? (
        <AdaptivePreviewFrame>
          <div className="flex items-center gap-1 text-[9px] font-semibold">
            <Globe size={11} style={{ color: 'var(--omt-primary)' }} />
            <span
              className="px-1.5 py-0.5"
              style={{
                backgroundColor: 'var(--omt-primary-container)',
                color: 'var(--omt-on-primary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {widget.id === 'rss-reader' ? 'All' : 'Design'}
            </span>
            <span style={{ color: 'var(--omt-on-surface-variant)' }}>
              {widget.id === 'rss-reader' ? 'Unread' : 'Daily'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {(widget.id === 'rss-reader'
              ? ['Show HN: OhMyTab v0.4 Sandbox', 'WebGPU in MV3 Extensions']
              : ['Less, but better. — D. Rams']
            ).map((item) => (
              <div
                key={item}
                className="truncate px-2 py-1 text-[9px] font-medium"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                {item}
              </div>
            ))}
          </div>
        </AdaptivePreviewFrame>
      ) : widget.id === 'pixel-pomodoro' ? (
        <div
          className="flex h-full w-full max-w-[220px] flex-col justify-between p-2.5 font-mono"
          style={{
            backgroundColor: 'var(--omt-surface-highest)',
            color: 'var(--omt-primary)',
            border: '2px solid var(--omt-outline)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          <div className="flex items-center justify-between text-[8px] font-bold">
            <span>FOCUS</span>
            <span>DONE: 04</span>
          </div>
          <span className="tabular-nums text-center text-xl font-extrabold tracking-widest">
            25:00
          </span>
          <div className="grid grid-cols-8 gap-0.5">
            {['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'].map((cellId, idx) => (
              <span
                key={cellId}
                className="h-1.5"
                style={{
                  backgroundColor:
                    idx < 5 ? 'var(--omt-primary)' : 'var(--omt-outline-variant)',
                }}
              />
            ))}
          </div>
        </div>
      ) : widget.id === 'particle-clock' || widget.id === 'breathing-orb' ? (
        <div
          className="relative flex h-20 w-20 flex-col items-center justify-center rounded-full"
          style={{
            backgroundColor:
              widget.id === 'breathing-orb'
                ? 'var(--omt-primary-container)'
                : 'var(--omt-surface)',
            border: '2px solid var(--omt-primary)',
            color:
              widget.id === 'breathing-orb'
                ? 'var(--omt-on-primary-container)'
                : 'var(--omt-on-surface)',
          }}
        >
          <span className="tabular-nums text-xs font-bold">
            {widget.id === 'breathing-orb' ? 'Inhale' : '09:41:28'}
          </span>
          <span className="text-[8px] opacity-75">
            {widget.id === 'breathing-orb' ? '4s · Box' : 'MON JUN 15'}
          </span>
        </div>
      ) : widget.id === 'habit-heatmap' ? (
        <AdaptivePreviewFrame>
          <div className="flex items-center justify-between text-[9px] font-semibold">
            <span>Deep Work</span>
            <span style={{ color: 'var(--omt-primary)' }}>12d streak</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {[
              { id: 'h0', lvl: 1 },
              { id: 'h1', lvl: 2 },
              { id: 'h2', lvl: 0 },
              { id: 'h3', lvl: 3 },
              { id: 'h4', lvl: 2 },
              { id: 'h5', lvl: 3 },
              { id: 'h6', lvl: 1 },
              { id: 'h7', lvl: 2 },
              { id: 'h8', lvl: 3 },
              { id: 'h9', lvl: 3 },
              { id: 'h10', lvl: 1 },
              { id: 'h11', lvl: 2 },
              { id: 'h12', lvl: 0 },
              { id: 'h13', lvl: 3 },
            ].map((cell) => (
              <span
                key={cell.id}
                className="h-2.5 rounded-[2px]"
                style={{
                  backgroundColor:
                    cell.lvl === 0
                      ? 'var(--omt-surface-highest)'
                      : cell.lvl === 1
                        ? 'var(--omt-secondary-container)'
                        : cell.lvl === 2
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-primary)',
                }}
              />
            ))}
          </div>
        </AdaptivePreviewFrame>
      ) : widget.id === 'dev-toolbox' ? (
        <AdaptivePreviewFrame>
          <div className="flex items-center gap-1 text-[9px] font-semibold">
            <Code size={11} style={{ color: 'var(--omt-primary)' }} />
            <span>Epoch · JSON · Base64 · UUID</span>
          </div>
          <div
            className="truncate px-2 py-1.5 font-mono text-[10px] font-semibold"
            style={{
              backgroundColor: 'var(--omt-surface)',
              borderRadius: 'var(--omt-radius-control)',
            }}
          >
            1797242313 s → ISO-8601
          </div>
        </AdaptivePreviewFrame>
      ) : widget.id === 'flip-clock' ? (
        <div className="flex items-center gap-1.5">
          {['09', '41', '28'].map((num) => (
            <div
              key={num}
              className="tabular-nums flex h-12 w-11 items-center justify-center text-base font-extrabold"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                border: '1px solid var(--omt-outline-variant)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              {num}
            </div>
          ))}
        </div>
      ) : (
        <AdaptivePreviewFrame>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            {widget.category === 'time' ? (
              <Clock size={14} style={{ color: 'var(--omt-primary)' }} />
            ) : widget.category === 'productivity' ? (
              <Timer size={14} style={{ color: 'var(--omt-primary)' }} />
            ) : (
              <Sparkle size={14} style={{ color: 'var(--omt-primary)' }} />
            )}
            <span className="truncate">{title}</span>
          </div>
          <span
            className="text-[10px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {widget.defaultSize} · {widget.surfaceStyle}
          </span>
        </AdaptivePreviewFrame>
      )}
    </div>
  );
}
