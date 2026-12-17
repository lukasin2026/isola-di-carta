import type { CustomQuestPack, Quest } from '../../types/curriculum';

/**
 * Auto-generated season packs (Season 3+).
 *
 * Every file named `season_<N>.json` in this folder is bundled into the app at
 * build time. Each file is a `CustomQuestPack` with `seasonMeta` (6 worlds × 10
 * quests). The daily automation (see AUTOMATION.md) adds a new file here when
 * Yumo passes 80% of the current season, validates it with
 * `node scripts/season-tools.mjs validate`, then builds and deploys.
 *
 * No other code change is needed to ship a new season.
 */
const modules = import.meta.glob<CustomQuestPack>('./season_*.json', {
  eager: true,
  import: 'default',
});

export const GENERATED_SEASON_PACKS: CustomQuestPack[] = Object.values(modules)
  .filter((p): p is CustomQuestPack => Boolean(p && p.seasonMeta && Array.isArray(p.quests)))
  .sort((a, b) => (a.seasonMeta?.seasonNumber ?? 999) - (b.seasonMeta?.seasonNumber ?? 999));

export const GENERATED_SEASON_QUESTS: Quest[] = GENERATED_SEASON_PACKS.flatMap((p) => p.quests);
