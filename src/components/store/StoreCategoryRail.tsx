export interface StoreCategoryOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface StoreCategoryRailProps<T extends string> {
  categories: readonly StoreCategoryOption<T>[];
  activeId: T;
  onSelect: (id: T) => void;
}

export function StoreCategoryRail<T extends string>({
  categories,
  activeId,
  onSelect,
}: StoreCategoryRailProps<T>) {
  return (
    <nav
      aria-label="Store categories"
      className="flex shrink-0 gap-1.5 overflow-x-auto px-4 py-3 md:w-48 md:flex-col md:overflow-x-visible md:overflow-y-auto md:px-3 md:py-4"
      style={{
        borderBottom: '1px solid var(--omt-outline-variant)',
        backgroundColor: 'var(--omt-surface-low)',
      }}
    >
      {categories.map((cat) => {
        const active = activeId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            aria-pressed={active}
            className={`omt-btn shrink-0 justify-between gap-2 px-3 py-2 text-xs font-semibold ${
              active ? 'omt-btn-tonal' : 'omt-btn-ghost'
            }`}
          >
            <span className="truncate">{cat.label}</span>
            {cat.count !== undefined ? (
              <span className="tabular-nums text-[11px] opacity-75">{cat.count}</span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
