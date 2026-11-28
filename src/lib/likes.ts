import { useState, useEffect, useCallback } from 'react';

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

// Seed de curtidas iniciais realistas para times populares
const SEED_TEAM_LIKES: Record<string, number> = {
  flamengo: 14820,
  palmeiras: 11450,
  corinthians: 12930,
  'são paulo': 9820,
  'sao paulo': 9820,
  santos: 7340,
  vasco: 8120,
  grêmio: 6950,
  gremio: 6950,
  internacional: 6540,
  'atlético-mg': 6820,
  cruzeiro: 7110,
  fluminense: 6240,
  botafogo: 7890,
  bahia: 5120,
  fortaleza: 4930,
  'athletico-pr': 4150,
  coritiba: 3420,
  sport: 4680,
  ceará: 4310,
  goiás: 3120,
  vitória: 3890,
  'real madrid': 24900,
  barcelona: 22100,
  'manchester city': 15400,
  liverpool: 14200,
  arsenal: 11800,
  'bayern de munique': 10500,
  psg: 11200,
};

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
      return next;
    });
  };

  // -------------------------------------------------------------
  // Curtidas por Time
  // -------------------------------------------------------------
  const isTeamLiked = useCallback(
    (teamName: string): boolean => {
      if (!teamName) return false;
      const key = teamName.trim().toLowerCase();
      return likedTeams.includes(key);
    },
    [likedTeams]
  );

  const getTeamLikeCount = useCallback(
    (teamName: string): number => {
      if (!teamName) return 0;
      const key = teamName.trim().toLowerCase();
      const seed = SEED_TEAM_LIKES[key] || 1500;
      const userAdded = teamLikeCounts[key] ?? 0;
      const currentlyLiked = isTeamLiked(teamName) ? 1 : 0;
      return seed + userAdded + currentlyLiked;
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

