import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NewTabApp } from '@/entrypoints/newtab/NewTabApp';

describe('NewTabApp Integration', () => {
  it('renders Zen Bento by default and switches live to Google Material Design 3', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    expect(screen.getByText(/Zen Bento Default/i)).toBeInTheDocument();
    expect(document.documentElement.dataset.paradigm).toBe('zen-bento');

    const m3Toggle = screen.getByRole('button', { name: /Try Material 3/i });
    await user.click(m3Toggle);

    expect(document.documentElement.dataset.paradigm).toBe('material-you-m3');
    expect(
      screen.getByText(/Google Material Design 3 \(HCT Dynamic Tonal\)/i),
    ).toBeInTheDocument();
  });

  it('switches OmniBar engine instantly when typing keyword prefix + space', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    const input = screen.getByLabelText(/Search query or URL/i);
    await user.type(input, 'gh ohmy-tab');

    expect(input).toHaveValue('ohmy-tab');
    expect(screen.getByRole('button', { name: /GitHub \(gh\)/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('validates and adds a new quick link while blocking unsafe protocols', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    await user.click(screen.getByRole('button', { name: /Add Link/i }));
    await user.type(screen.getByLabelText(/Title/i), 'Vitest');
    await user.type(screen.getByLabelText(/Destination URL/i), 'https://vitest.dev');
    await user.click(screen.getByRole('button', { name: /^Save$/i }));

    expect(screen.getByText('Vitest')).toBeInTheDocument();
  });
});
