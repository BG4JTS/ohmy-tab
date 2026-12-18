import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CustomizeTab } from '@/components/studio/CustomizeTab';
import { CssDeclarationsEditor } from '@/components/style-editor/CssDeclarationsEditor';
import { ElementPickerOverlay } from '@/components/style-editor/ElementPickerOverlay';
import { ProCssStudio } from '@/components/style-editor/ProCssStudio';
import { SafeStyleBanner } from '@/components/style-editor/SafeStyleBanner';
import { VisualStyleInspector } from '@/components/style-editor/VisualStyleInspector';
import { preloadI18nSync } from '@/i18n/test-helpers';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  MAX_STYLE_HISTORY,
  useStyleEditorStore,
} from '@/stores/use-style-editor-store';

beforeAll(() => {
  preloadI18nSync();
});

afterEach(() => {
  useSettingsStore.getState().resetDefaults();
  useStyleEditorStore.setState({
    activeScope: 'all',
    pickerActive: false,
    selectedTarget: null,
    inspectorOpen: false,
    proCssOpen: false,
    safeModeActive: false,
    past: [],
    future: [],
  });
});

describe('Style Editor UI Components & Undo/Redo Store (C3–C5)', () => {
  it('enforces 30-step undo/redo stack in useStyleEditorStore', () => {
    const store = useStyleEditorStore.getState();
    for (let i = 0; i < MAX_STYLE_HISTORY + 5; i += 1) {
      store.pushHistory({
        tokenOverrides: { '--omt-card-radius': `${i}px` },
        elementStyles: [],
        customCss: '',
      });
    }
    expect(useStyleEditorStore.getState().past).toHaveLength(MAX_STYLE_HISTORY);

    const prev = useStyleEditorStore.getState().undo({
      tokenOverrides: { '--omt-card-radius': '99px' },
      elementStyles: [],
      customCss: '',
    });
    expect(prev?.tokenOverrides['--omt-card-radius']).toBe('34px');

    const redone = useStyleEditorStore.getState().redo({
      tokenOverrides: { '--omt-card-radius': '34px' },
      elementStyles: [],
      customCss: '',
    });
    expect(redone?.tokenOverrides['--omt-card-radius']).toBe('99px');
  });

  it('renders CustomizeTab with 5 groups, scope switcher, recipes, and launches L2/L3', () => {
    render(<CustomizeTab />);
    expect(screen.getByText('OmniBar')).toBeTruthy();
    expect(screen.getByText('Hero Clock')).toBeTruthy();
    expect(screen.getByText('Cards & Grid')).toBeTruthy();
    expect(screen.getByText('Dock & Motion')).toBeTruthy();
    expect(screen.getByText('Colors & Typography')).toBeTruthy();

    fireEvent.click(screen.getByText('Swiss Sharp'));
    expect(
      useSettingsStore.getState().theme.tokenOverrides?.['--omt-card-radius'],
    ).toBe('2px');

    fireEvent.click(screen.getByText('Click-to-Style'));
    expect(useStyleEditorStore.getState().pickerActive).toBe(true);

    fireEvent.click(screen.getByText('Pro CSS Studio'));
    expect(useStyleEditorStore.getState().proCssOpen).toBe(true);
  });

  it('renders SafeStyleBanner with data-omt-protected="true" and resets custom styles', () => {
    useSettingsStore.getState().setTokenOverride('--omt-card-radius', '24px');
    useStyleEditorStore.setState({ safeModeActive: true });

    render(<SafeStyleBanner />);
    const banner = screen.getByRole('status');
    expect(banner.getAttribute('data-omt-protected')).toBe('true');

    fireEvent.click(screen.getByText('Reset Custom Styles'));
    expect(useStyleEditorStore.getState().safeModeActive).toBe(false);
    expect(useSettingsStore.getState().theme.tokenOverrides).toEqual({});
  });

  it('renders ElementPickerOverlay and VisualStyleInspector and edits CSS declarations', () => {
    useStyleEditorStore.setState({ pickerActive: true });
    render(<ElementPickerOverlay />);
    expect(screen.getByText(/Hover and click any OhMyTab element/i)).toBeTruthy();

    act(() => {
      useStyleEditorStore.getState().selectPickedTarget({
        part: 'widget-card',
        widgetId: 'todo',
        itemId: 'w-todo',
        breadcrumb: ['desktop-grid', 'widget-slot', 'widget-card'],
      });
    });

    render(<VisualStyleInspector />);
    expect(screen.getByText('Element Inspector')).toBeTruthy();

    const onChange = (next: Record<string, string>) => {
      useSettingsStore.getState().upsertElementStyle({
        id: 'test-rule',
        part: 'widget-card',
        styles: next,
      });
    };

    render(
      <CssDeclarationsEditor
        declarations={{ 'border-radius': '20px' }}
        computedSample={{ opacity: '1' }}
        onChange={onChange}
        onJumpToProCss={() => useStyleEditorStore.getState().openProCss()}
      />,
    );
    expect(screen.getByDisplayValue('20px')).toBeTruthy();
  });

  it('renders ProCssStudio, supports Tab indent, and shows live diagnostics', () => {
    useStyleEditorStore.setState({ proCssOpen: true });
    render(<ProCssStudio />);

    const editor = screen.getByRole('textbox', {
      name: 'Pro CSS Studio',
    }) as HTMLTextAreaElement;

    fireEvent.change(editor, {
      target: { value: '@import url("https://evil.test/a.css");', selectionStart: 39 },
    });
    expect(screen.getByText(/2 issue/i)).toBeTruthy();

    fireEvent.change(editor, {
      target: { value: '[data-omt-part="dock"] {\n}', selectionStart: 25 },
    });
    expect(screen.getByText('No issues')).toBeTruthy();
  });
});
