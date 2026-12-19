import { create } from 'zustand';
import type {
  ElementStyleRule,
  ThemeTokenOverrides,
} from '@/schemas/dotfiles-defaults';
import { isSafeStyleModeActive, setSafeStyleMode } from '@/themes/apply-theme';
import type { OmtPartId } from '@/themes/omt-parts';
import type { ElementPseudoState, ElementStyleScope } from '@/themes/style-compiler';
import type { TokenOverrideScope } from '@/themes/types';

export const MAX_STYLE_HISTORY = 30;

export interface StyleHistorySnapshot {
  tokenOverrides: ThemeTokenOverrides;
  elementStyles: ElementStyleRule[];
  customCss: string;
}

export interface PickedElementTarget {
  part: OmtPartId;
  itemId?: string;
  widgetId?: string;
  breadcrumb: OmtPartId[];
}

export interface FloatingPoint {
  x: number;
  y: number;
}

export interface FloatingSize {
  width: number;
  height: number;
}

export type InspectorTab = 'content' | 'style';

export interface StyleEditorState {
  /** Active L1 override scope (`all` | `light` | `dark`). */
  activeScope: TokenOverrideScope;
  /** L2 Click-to-Style element picker mode. */
  pickerActive: boolean;
  /** Locked L2 target element metadata. */
  selectedTarget: PickedElementTarget | null;
  /** L2 VisualStyleInspector active scope & pseudo state. */
  inspectorScope: ElementStyleScope;
  inspectorPseudo: ElementPseudoState;
  inspectorMode: TokenOverrideScope;
  inspectorTab: InspectorTab;
  inspectorOpen: boolean;
  inspectorPos: FloatingPoint;
  /** L3 Pro CSS Studio floating window state. */
  proCssOpen: boolean;
  proCssPos: FloatingPoint;
  proCssSize: FloatingSize;
  /** Safe Style Mode banner state. */
  safeModeActive: boolean;
  /** 30-step non-persisted undo/redo stacks. */
  past: StyleHistorySnapshot[];
  future: StyleHistorySnapshot[];

  setActiveScope: (scope: TokenOverrideScope) => void;
  startPicker: () => void;
  stopPicker: () => void;
  selectPickedTarget: (target: PickedElementTarget, tab?: InspectorTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  closeInspector: () => void;
  setInspectorScope: (scope: ElementStyleScope) => void;
  setInspectorPseudo: (pseudo: ElementPseudoState) => void;
  setInspectorMode: (mode: TokenOverrideScope) => void;
  setInspectorPos: (pos: FloatingPoint) => void;
  openProCss: () => void;
  closeProCss: () => void;
  setProCssPos: (pos: FloatingPoint) => void;
  setProCssSize: (size: FloatingSize) => void;
  refreshSafeMode: () => void;
  exitSafeMode: () => void;
  pushHistory: (snapshot: StyleHistorySnapshot) => void;
  undo: (current: StyleHistorySnapshot) => StyleHistorySnapshot | null;
  redo: (current: StyleHistorySnapshot) => StyleHistorySnapshot | null;
  clearHistory: () => void;
}

function cloneSnapshot(snap: StyleHistorySnapshot): StyleHistorySnapshot {
  return {
    tokenOverrides: { ...snap.tokenOverrides },
    elementStyles: snap.elementStyles.map((r) => ({ ...r, styles: { ...r.styles } })),
    customCss: snap.customCss,
  };
}

export const useStyleEditorStore = create<StyleEditorState>()((set, get) => ({
  activeScope: 'all',
  pickerActive: false,
  selectedTarget: null,
  inspectorScope: 'part',
  inspectorPseudo: 'default',
  inspectorMode: 'all',
  inspectorTab: 'style',
  inspectorOpen: false,
  inspectorPos: { x: 24, y: 80 },
  proCssOpen: false,
  proCssPos: { x: 48, y: 64 },
  proCssSize: { width: 540, height: 500 },
  safeModeActive: isSafeStyleModeActive(),
  past: [],
  future: [],

  setActiveScope: (activeScope) => set({ activeScope }),

  startPicker: () => set({ pickerActive: true, inspectorOpen: false }),

  stopPicker: () => set({ pickerActive: false }),

  selectPickedTarget: (target, tab) =>
    set((s) => ({
      pickerActive: false,
      selectedTarget: target,
      inspectorOpen: true,
      inspectorTab: tab ?? s.inspectorTab,
      inspectorScope: target.itemId ? 'item' : target.widgetId ? 'widget-type' : 'part',
      inspectorPseudo: 'default',
    })),

  setInspectorTab: (inspectorTab) => set({ inspectorTab }),

  closeInspector: () => set({ inspectorOpen: false, pickerActive: false }),

  setInspectorScope: (inspectorScope) => set({ inspectorScope }),
  setInspectorPseudo: (inspectorPseudo) => set({ inspectorPseudo }),
  setInspectorMode: (inspectorMode) => set({ inspectorMode }),
  setInspectorPos: (inspectorPos) => set({ inspectorPos }),

  openProCss: () => set({ proCssOpen: true }),
  closeProCss: () => set({ proCssOpen: false }),
  setProCssPos: (proCssPos) => set({ proCssPos }),
  setProCssSize: (proCssSize) => set({ proCssSize }),

  refreshSafeMode: () => set({ safeModeActive: isSafeStyleModeActive() }),

  exitSafeMode: () => {
    setSafeStyleMode(false);
    set({ safeModeActive: false });
  },

  pushHistory: (snapshot) =>
    set((state) => {
      const nextPast = [...state.past, cloneSnapshot(snapshot)];
      if (nextPast.length > MAX_STYLE_HISTORY) {
        nextPast.shift();
      }
      return { past: nextPast, future: [] };
    }),

  undo: (current) => {
    const { past, future } = get();
    const previous = past[past.length - 1];
    if (!previous) return null;
    const nextPast = past.slice(0, -1);
    const nextFuture = [cloneSnapshot(current), ...future].slice(0, MAX_STYLE_HISTORY);
    set({ past: nextPast, future: nextFuture });
    return cloneSnapshot(previous);
  },

  redo: (current) => {
    const { past, future } = get();
    const next = future[0];
    if (!next) return null;
    const nextFuture = future.slice(1);
    const nextPast = [...past, cloneSnapshot(current)].slice(-MAX_STYLE_HISTORY);
    set({ past: nextPast, future: nextFuture });
    return cloneSnapshot(next);
  },

  clearHistory: () => set({ past: [], future: [] }),
}));
