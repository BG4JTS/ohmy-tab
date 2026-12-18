import type {
  ElementStyleRule,
  ThemeTokenOverrides,
} from '@/schemas/dotfiles-defaults';

export type StyleRecipeId =
  | 'vision-glass'
  | 'spotlight-bar'
  | 'swiss-sharp'
  | 'soft-clay'
  | 'cyber-outline'
  | 'ghost-minimal';

export interface StyleRecipe {
  id: StyleRecipeId;
  nameKey: string;
  descKey: string;
  tokenOverrides: ThemeTokenOverrides;
  elementStyles: ElementStyleRule[];
  customCss: string;
}

/**
 * 6 zero-tracking, self-contained CSS recipes for L1/L3 one-click styling.
 */
export const STYLE_RECIPES: readonly StyleRecipe[] = [
  {
    id: 'vision-glass',
    nameKey: 'styleEditor.recipe.visionGlass.name',
    descKey: 'styleEditor.recipe.visionGlass.desc',
    tokenOverrides: {
      '--omt-card-radius': '24px',
      '--omt-card-blur': '24px',
      '--omt-omnibar-radius': '9999px',
      '--omt-omnibar-blur': '28px',
      '--omt-dock-radius': '9999px',
      '--omt-dock-blur': '28px',
      '--omt-card-border-width': '1px',
    },
    elementStyles: [],
    customCss:
      '[data-omt-part="widget-card"] {\n  backdrop-filter: blur(24px) saturate(145%);\n}',
  },
  {
    id: 'spotlight-bar',
    nameKey: 'styleEditor.recipe.spotlightBar.name',
    descKey: 'styleEditor.recipe.spotlightBar.desc',
    tokenOverrides: {
      '--omt-omnibar-radius': '18px',
      '--omt-omnibar-max-width': '760px',
      '--omt-omnibar-font-size': '17px',
      '--omt-omnibar-blur': '20px',
      '--omt-clock-size': '56px',
    },
    elementStyles: [],
    customCss:
      '[data-omt-part="omnibar"] {\n  box-shadow: 0 22px 48px -18px rgba(0, 0, 0, 0.48);\n}',
  },
  {
    id: 'swiss-sharp',
    nameKey: 'styleEditor.recipe.swissSharp.name',
    descKey: 'styleEditor.recipe.swissSharp.desc',
    tokenOverrides: {
      '--omt-card-radius': '2px',
      '--omt-omnibar-radius': '2px',
      '--omt-dock-radius': '2px',
      '--omt-app-icon-radius': '6%',
      '--omt-card-blur': '0px',
      '--omt-omnibar-blur': '0px',
      '--omt-dock-blur': '0px',
      '--omt-card-border-width': '1px',
      '--omt-grid-gap': '12px',
      '--omt-clock-weight': '600',
      '--omt-clock-letter-spacing': '-0.04em',
    },
    elementStyles: [],
    customCss: '',
  },
  {
    id: 'soft-clay',
    nameKey: 'styleEditor.recipe.softClay.name',
    descKey: 'styleEditor.recipe.softClay.desc',
    tokenOverrides: {
      '--omt-card-radius': '28px',
      '--omt-omnibar-radius': '24px',
      '--omt-dock-radius': '28px',
      '--omt-app-icon-radius': '34%',
      '--omt-card-border-width': '0px',
      '--omt-grid-gap': '20px',
      '--omt-duration': '280ms',
    },
    elementStyles: [],
    customCss:
      '[data-omt-part="widget-card"] {\n  box-shadow: 0 18px 36px -16px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.12);\n}',
  },
  {
    id: 'cyber-outline',
    nameKey: 'styleEditor.recipe.cyberOutline.name',
    descKey: 'styleEditor.recipe.cyberOutline.desc',
    tokenOverrides: {
      '--omt-card-radius': '6px',
      '--omt-omnibar-radius': '6px',
      '--omt-dock-radius': '6px',
      '--omt-card-border-width': '1px',
      '--omt-omnibar-border-width': '1px',
      '--omt-clock-letter-spacing': '0.06em',
      '--omt-duration': '100ms',
    },
    elementStyles: [],
    customCss:
      '[data-omt-part="widget-card"],\n[data-omt-part="omnibar"] {\n  border-color: var(--omt-primary);\n}',
  },
  {
    id: 'ghost-minimal',
    nameKey: 'styleEditor.recipe.ghostMinimal.name',
    descKey: 'styleEditor.recipe.ghostMinimal.desc',
    tokenOverrides: {
      '--omt-card-border-width': '0px',
      '--omt-omnibar-border-width': '0px',
      '--omt-card-blur': '10px',
      '--omt-clock-weight': '200',
      '--omt-grid-gap': '22px',
      '--omt-dock-scale': '0.9',
    },
    elementStyles: [],
    customCss: '[data-omt-part="widget-card"] {\n  box-shadow: none;\n}',
  },
];

export function findStyleRecipe(id: StyleRecipeId): StyleRecipe | undefined {
  return STYLE_RECIPES.find((r) => r.id === id);
}
