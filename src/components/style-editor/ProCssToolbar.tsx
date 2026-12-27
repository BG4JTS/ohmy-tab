import { ArrowSquareOut, Check, Copy, DownloadSimple } from '@phosphor-icons/react';
import { useState } from 'react';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import {
  buildPresetEntryJson,
  buildPresetIssueUrl,
} from '@/marketplace/registry-share';
import type {
  DotfilesThemeConfig,
  StylePackDocument,
} from '@/schemas/dotfiles-defaults';
import { encodeStylePackCode, parseStylePackJson } from '@/schemas/theme-style';
import { STYLE_RECIPES, type StyleRecipe } from '@/themes/style-recipes';
import { Button, Input } from '@/ui';

export interface ProCssToolbarProps {
  theme: DotfilesThemeConfig;
  onApplyRecipe: (recipe: StyleRecipe) => void;
  onImportPack: (pack: StylePackDocument) => void;
}

export function ProCssToolbar({
  theme,
  onApplyRecipe,
  onImportPack,
}: ProCssToolbarProps) {
  const { t } = useI18n('style-editor');
  const [showImport, setShowImport] = useState(false);
  const [packInput, setPackInput] = useState('');
  const [packError, setPackError] = useState('');
  const [copiedPack, setCopiedPack] = useState(false);
  const [sharedPreset, setSharedPreset] = useState(false);

  const handleSharePreset = async () => {
    const snippet = buildPresetEntryJson(theme);
    const url = buildPresetIssueUrl(theme);
    try {
      await navigator.clipboard?.writeText(snippet);
      setSharedPreset(true);
      setTimeout(() => setSharedPreset(false), 1800);
    } catch {
      // Clipboard may be restricted; still open the pre-filled issue link.
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyPack = async () => {
    const code = encodeStylePackCode({
      format: 'omt-style1',
      version: 1,
      name: 'OhMyTab Custom Style',
      createdAt: Date.now(),
      theme,
    });
    try {
      await navigator.clipboard.writeText(code);
      setCopiedPack(true);
      setTimeout(() => setCopiedPack(false), 1800);
    } catch {
      setPackInput(code);
      setShowImport(true);
    }
  };

  const handleImport = () => {
    const parsed = parseStylePackJson(packInput);
    if (!parsed.ok) {
      setPackError(parsed.error || t('styleEditor.pro.invalidPack'));
      return;
    }
    onImportPack(parsed.data);
    setPackInput('');
    setPackError('');
    setShowImport(false);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {STYLE_RECIPES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onApplyRecipe(r)}
            className="omt-btn omt-btn-secondary px-2 py-0.5 text-[11px]"
          >
            {t(r.nameKey as NoParamMessageKey<'style-editor'>)}
          </button>
        ))}
        <div
          className="ml-auto flex items-center gap-1"
          title={t('styleEditor.pro.stylePack')}
        >
          <Button size="sm" variant="tonal" onClick={handleCopyPack}>
            {copiedPack ? <Check size={12} /> : <Copy size={12} />}
            {copiedPack ? t('styleEditor.pro.copied') : t('styleEditor.pro.copyPack')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleSharePreset()}>
            {sharedPreset ? <Check size={12} /> : <ArrowSquareOut size={12} />}
            {sharedPreset
              ? t('styleEditor.pro.sharedPreset')
              : t('styleEditor.pro.sharePreset')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowImport((v) => !v)}
          >
            <DownloadSimple size={12} />
            {t('styleEditor.pro.importPack')}
          </Button>
        </div>
      </div>

      {showImport ? (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <Input
              size="sm"
              value={packInput}
              onChange={(e) => {
                setPackInput(e.target.value);
                setPackError('');
              }}
              placeholder={t('styleEditor.pro.importPlaceholder')}
              className="flex-1 font-mono text-[11px]"
            />
            <Button size="sm" variant="primary" onClick={handleImport}>
              {t('styleEditor.pro.applyPack')}
            </Button>
          </div>
          {packError ? (
            <p className="text-[11px]" style={{ color: 'var(--omt-danger)' }}>
              {packError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
