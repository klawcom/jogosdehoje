import { createServerFn } from '@tanstack/react-start';
import { scrapeGoalMatches } from './scraper';
import { saveMatchesToSupabase, recordSyncLog } from './supabase';
import { getLiveScoresForMatches, enrichMatchesWithScores, LiveScoreData } from './live-scores';
import { fetchBrasileiraoStandings } from './standings';
import { fetchBrasileiraoStats } from './brasileirao-stats';
import { MatchItem } from './types';

export const fetchMatchesServerFn = createServerFn({ method: 'GET' }).handler(async () => {
  try {
    const scrapeRes = await scrapeGoalMatches();

    if (scrapeRes.success && scrapeRes.days.length > 0) {
      // Flatten all matches across days for Supabase upsert
      const allMatches = scrapeRes.days.flatMap(d => d.matches);

      // Fetch live scores
      try {
        const scoresMap = await getLiveScoresForMatches(allMatches);
        if (scoresMap && Object.keys(scoresMap).length > 0) {
          scrapeRes.days = scrapeRes.days.map(d => ({
            ...d,
            matches: enrichMatchesWithScores(d.matches, scoresMap),
          }));
        }
      } catch (scoreErr) {
        console.warn('[fetchMatchesServerFn] Falha ao enriquecer placares:', scoreErr);
      }

      saveMatchesToSupabase(allMatches).catch(err => {
        console.warn('[Sync] Falha assíncrona ao salvar no Supabase:', err);
      });
      recordSyncLog('success', allMatches.length, 'Sincronização via Goal.com').catch(() => {});
    }

    return {
      success: scrapeRes.success,
      days: scrapeRes.days,
      lastUpdated: scrapeRes.lastUpdated,
      source: scrapeRes.source,
      message: scrapeRes.message,
    };
  } catch (err: unknown) {
    const errMessage = err instanceof Error ? err.message : 'Erro inesperado ao buscar jogos';
    console.error('[fetchMatchesServerFn] Erro:', err);
    return {
      success: false,
      days: [],
      lastUpdated: '--:--',
      source: 'error',
      message: errMessage,
    };
  }
});

export interface LiveScoreMatchQuery {
  id: string;
  date: string;
  team_home: string;
  team_away: string;
}

/**
 * Silent background endpoint to fetch updated live scores without reloading the page
 */
export const fetchLiveScoresServerFn = createServerFn({ method: 'POST' })
  .validator((data: LiveScoreMatchQuery[]) => data)
  .handler(async ({ data }) => {
    try {
      const matches = (data || []) as MatchItem[];
      const scores = await getLiveScoresForMatches(matches);
      return { success: true, scores };
    } catch (err: unknown) {
      console.warn('[fetchLiveScoresServerFn] Erro:', err);
      return { success: false, scores: {} as Record<string, LiveScoreData> };
    }
  });

/**
 * Fetches live Brasileirão Série A standings for SSR and silent background auto-sync
 */
export const fetchBrasileiraoStandingsServerFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    return fetchBrasileiraoStandings();
  }
);

/**
 * Fetches live Brasileirão Série A player & team statistics for SSR and silent auto-sync
 */
export const fetchBrasileiraoStatsServerFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    return fetchBrasileiraoStats();
  }
);

