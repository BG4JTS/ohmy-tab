import { useEffect } from 'react';
import { ShowcaseOverlay } from '@/components/ShowcaseOverlay';
import { useShowcaseMode } from '@/hooks/use-showcase-mode';

interface ShowcaseControllerProps {
  isEditMode: boolean;
  hasOpenModal: boolean;
  onActiveChange?: (active: boolean) => void;
}

export default function ShowcaseController({
  isEditMode,
  hasOpenModal,
  onActiveChange,
}: ShowcaseControllerProps) {
  const showcase = useShowcaseMode({
    isEditMode,
    hasOpenModal,
  });

  useEffect(() => {
    onActiveChange?.(showcase.active);
    const canvas = document.querySelector<HTMLElement>('[data-omt-part="canvas"]');
    if (canvas) {
      canvas.dataset.omtShowcase = showcase.active ? 'true' : 'false';
    }
    return () => {
      const el = document.querySelector<HTMLElement>('[data-omt-part="canvas"]');
      if (el) el.dataset.omtShowcase = 'false';
    };
  }, [showcase.active, onActiveChange]);

  useEffect(() => {
    const onToggle = () => showcase.toggleShowcaseLock();
    window.addEventListener('omt:toggle-showcase', onToggle);
    return () => window.removeEventListener('omt:toggle-showcase', onToggle);
  }, [showcase]);

  if (!showcase.active) return null;

  return (
    <ShowcaseOverlay
      active={showcase.active}
      locked={showcase.locked}
      visualMode={showcase.visualMode}
      showWallpaperCaption={showcase.config.showWallpaperCaption}
      onChangeVisualMode={showcase.setVisualMode}
      onExit={showcase.exitShowcase}
    />
  );
}
