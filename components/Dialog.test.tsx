import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { translations } from '../translations';

const t = translations.en;

const renderDialog = () => {
  const onClose = vi.fn();
  const view = render(
    <>
      <button type="button">Open dialog</button>
      <Dialog isOpen={false} onClose={onClose} title="Keyboard dialog" t={t}>
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </Dialog>
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Open dialog' });
  trigger.focus();
  view.rerender(
    <>
      <button type="button">Open dialog</button>
      <Dialog isOpen onClose={onClose} title="Keyboard dialog" t={t}>
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </Dialog>
    </>,
  );

  return { view, trigger, onClose };
};

describe('Dialog keyboard focus', () => {
  it('focuses the first dialog control when opened', () => {
    const { view } = renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Keyboard dialog' });

    expect(within(dialog).getAllByRole('button')[0]).toHaveFocus();
    view.unmount();
  });

  it('wraps Tab and Shift+Tab among dialog controls', () => {
    const { view } = renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Keyboard dialog' });
    const controls = within(dialog).getAllByRole('button');
    const first = controls[0];
    const last = controls[controls.length - 1];

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
    view.unmount();
  });

  it('closes on Escape', () => {
    const { view, onClose } = renderDialog();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledOnce();
    view.unmount();
  });

  it('restores focus to the trigger when closed', () => {
    const { view, trigger, onClose } = renderDialog();
    within(screen.getByRole('dialog', { name: 'Keyboard dialog' }))
      .getByRole('button', { name: 'Last action' })
      .focus();

    view.rerender(
      <>
        <button type="button">Open dialog</button>
        <Dialog isOpen={false} onClose={onClose} title="Keyboard dialog" t={t}>
          <button type="button">First action</button>
        </Dialog>
      </>,
    );

    expect(trigger).toHaveFocus();
  });

  it('restores focus to the trigger when the dialog unmounts', () => {
    const { view, trigger } = renderDialog();
    within(screen.getByRole('dialog', { name: 'Keyboard dialog' }))
      .getByRole('button', { name: 'Last action' })
      .focus();

    view.rerender(<button type="button">Open dialog</button>);

    expect(trigger).toHaveFocus();
  });

  it('caps the panel using the dynamic viewport with a legacy fallback', () => {
    render(
      <Dialog isOpen onClose={() => {}} title="Viewport dialog" t={t}>
        <button type="button">Action</button>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Viewport dialog' });
    expect(dialog.firstElementChild).toHaveClass('dialog-panel');
    expect(dialog.querySelector('style')).toHaveTextContent('max-height: calc(100vh - 2rem);');
    expect(dialog.querySelector('style')).toHaveTextContent('max-height: calc(100dvh - 2rem);');
  });
});
