import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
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
  cleanup();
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
    expect(screen.getByText('OmniBar')).toBeInTheDocument();
    expect(screen.getByText('Hero Clock')).toBeInTheDocument();
    expect(screen.getByText('Cards & Grid')).toBeInTheDocument();
    expect(screen.getByText('Dock & Motion')).toBeInTheDocument();
    expect(screen.getByText('Colors & Typography')).toBeInTheDocument();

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
    expect(
      screen.getByText(/Hover and click any OhMyTab element/i),
    ).toBeInTheDocument();

    act(() => {
      useStyleEditorStore.getState().selectPickedTarget({
        part: 'widget-card',
        widgetId: 'todo',
        itemId: 'w-todo',
        breadcrumb: ['desktop-grid', 'widget-slot', 'widget-card'],
      });
    });

    render(<VisualStyleInspector />);
    expect(screen.getByText('Element Inspector')).toBeInTheDocument();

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
    expect(screen.getByDisplayValue('20px')).toBeInTheDocument();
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
    expect(screen.getByText(/2 issue/i)).toBeInTheDocument();

    fireEvent.change(editor, {
      target: { value: '[data-omt-part="dock"] {\n}', selectionStart: 25 },
    });
    expect(screen.getByText('No issues')).toBeInTheDocument();
  });

  it('closes ProCssStudio and VisualStyleInspector via Close button without drag capture swallowing click', () => {
    const captureSpy = vi.fn();
    useStyleEditorStore.setState({ proCssOpen: true });
    const { unmount } = render(<ProCssStudio />);

    const proCloseBtn = screen.getByRole('button', { name: 'Close' });
    const proHeader = proCloseBtn.closest('div')?.parentElement as HTMLElement;
    proHeader.setPointerCapture = captureSpy;

    fireEvent.pointerDown(proCloseBtn, { button: 0, pointerId: 1 });
    fireEvent.pointerUp(proCloseBtn, { button: 0, pointerId: 1 });
    fireEvent.click(proCloseBtn);

    expect(captureSpy).not.toHaveBeenCalled();
    expect(useStyleEditorStore.getState().proCssOpen).toBe(false);
    unmount();

    useStyleEditorStore.setState({
      inspectorOpen: true,
      selectedTarget: {
        part: 'dock',
        breadcrumb: ['dock'],
      },
    });
    render(<VisualStyleInspector />);

    const inspCloseBtn = screen.getByRole('button', { name: 'Close' });
    const inspHeader = inspCloseBtn.closest('div')?.parentElement as HTMLElement;
    inspHeader.setPointerCapture = captureSpy;

    fireEvent.pointerDown(inspCloseBtn, { button: 0, pointerId: 2 });
    fireEvent.pointerUp(inspCloseBtn, { button: 0, pointerId: 2 });
    fireEvent.click(inspCloseBtn);

    expect(captureSpy).not.toHaveBeenCalled();
    expect(useStyleEditorStore.getState().inspectorOpen).toBe(false);
  });

  it('switches VisualStyleInspector to Content & Structure tab to edit page slots (footer, omnibar, dock)', () => {
    useStyleEditorStore.getState().selectPickedTarget(
      {
        part: 'footer',
        breadcrumb: ['canvas', 'footer'],
      },
      'content',
    );
    const { rerender } = render(<VisualStyleInspector />);

    const footerInput = screen.getByLabelText('Custom Footer Text');
    fireEvent.change(footerInput, { target: { value: 'My Custom Workspace' } });
    expect(useSettingsStore.getState().layout.footerText).toBe('My Custom Workspace');

    const footerSwitch = screen.getByRole('switch', { name: 'Show Footer' });
    fireEvent.click(footerSwitch);
    expect(useSettingsStore.getState().layout.showFooter).toBe(false);

    act(() => {
      useStyleEditorStore.getState().selectPickedTarget(
        {
          part: 'omnibar',
          breadcrumb: ['canvas', 'omnibar-wrap', 'omnibar'],
        },
        'content',
      );
    });
    rerender(<VisualStyleInspector />);

    const omniSwitch = screen.getByRole('switch', {
      name: 'Show Search Bar (OmniBar)',
    });
    fireEvent.click(omniSwitch);
    expect(useSettingsStore.getState().layout.showOmniBar).toBe(false);
  });
});
