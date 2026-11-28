import { useState, useEffect, useCallback } from 'react';
import { trackInteraction } from './analytics';

const LIKES_STORAGE_KEY = 'jogos_de_hoje_likes_v1';
const LIKES_COUNT_KEY = 'jogos_de_hoje_likes_counts_v1';
const TEAM_LIKES_STORAGE_KEY = 'jogos_de_hoje_team_likes_v1';
const TEAM_LIKES_COUNT_KEY = 'jogos_de_hoje_team_likes_counts_v1';

export function getStoredLikes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getStoredLikeCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LIKES_COUNT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getStoredTeamLikes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TEAM_LIKES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getStoredTeamLikeCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(TEAM_LIKES_COUNT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function useLikes() {
  const [likedMatches, setLikedMatches] = useState<string[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedTeams, setLikedTeams] = useState<string[]>([]);
  const [teamLikeCounts, setTeamLikeCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    setLikedMatches(getStoredLikes());
    setLikeCounts(getStoredLikeCounts());
    setLikedTeams(getStoredTeamLikes());
    setTeamLikeCounts(getStoredTeamLikeCounts());
  }, []);

  const isLiked = (matchId: string): boolean => {
    return likedMatches.includes(matchId);
  };

  /**
   * Contagem 100% REAL de curtidas da partida (sem números fictícios ou gerados)
   */
  const getLikeCount = (matchId: string): number => {
    if (!matchId) return 0;
    const baseCount = likeCounts[matchId] ?? 0;
    return baseCount + (isLiked(matchId) ? 1 : 0);
  };

  const toggleLike = (matchId: string) => {
    if (!matchId) return;

    setLikedMatches((prev) => {
      const already = prev.includes(matchId);
      const next = already ? prev.filter((id) => id !== matchId) : [...prev, matchId];
      try {
        localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Storage error:', e);
      }
      if (!already) {
        trackInteraction('like', matchId);
      }
      return next;
    });
  };

  // -------------------------------------------------------------
  // Curtidas por Time - Dados 100% Reais
  // -------------------------------------------------------------
  const isTeamLiked = useCallback(
    (teamName: string): boolean => {
      if (!teamName) return false;
      const key = teamName.trim().toLowerCase();
      return likedTeams.includes(key);
    },
    [likedTeams]
  );

  /**
   * Contagem 100% REAL de torcedores/curtidas do time (sem números fictícios ou seeds)
   */
  const getTeamLikeCount = useCallback(
    (teamName: string): number => {
      if (!teamName) return 0;
      const key = teamName.trim().toLowerCase();
      const userAdded = teamLikeCounts[key] ?? 0;
      const currentlyLiked = isTeamLiked(teamName) ? 1 : 0;
      return userAdded + currentlyLiked;
    },
    [teamLikeCounts, isTeamLiked]
  );

  const toggleTeamLike = useCallback((teamName: string) => {
    if (!teamName) return;
    const key = teamName.trim().toLowerCase();

    setLikedTeams((prev) => {
      const already = prev.includes(key);
      const next = already ? prev.filter((t) => t !== key) : [...prev, key];
      try {
        localStorage.setItem(TEAM_LIKES_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Storage error:', e);
      }
      if (!already) {
        trackInteraction('like', key);
      }
      return next;
    });
  }, []);

  return {
    isLiked,
    getLikeCount,
    toggleLike,
    isTeamLiked,
    getTeamLikeCount,
    toggleTeamLike,
  };
}


