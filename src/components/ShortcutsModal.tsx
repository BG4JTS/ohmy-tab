import HelpCenterModal from '@/components/help/HelpCenterModal';

interface ShortcutsModalProps {
  onClose: () => void;
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return <HelpCenterModal initialTab="shortcuts" onClose={onClose} />;
}
