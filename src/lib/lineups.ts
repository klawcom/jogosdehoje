import { MatchItem } from './types';

export interface LineupPlayer {
  id: string;
  name: string;
  shortName: string;
  jersey: string;
  position: 'Goleiro' | 'Defensor' | 'Meio-campo' | 'Atacante' | 'Jogador';
  positionDetail: string;
  positionAbbr: string;
  starter: boolean;
  subbedIn?: boolean;
  subbedOut?: boolean;
  goals?: number;
  yellowCards?: number;
  redCards?: number;
  photoUrl?: string;
}

export interface TeamLineup {
  teamId?: string;
  teamName: string;
  formation?: string; // ex: "4-3-3", "3-5-2"
  coach?: string;
  starters: LineupPlayer[];
  bench: LineupPlayer[];
}

export interface MatchLineupResult {
  success: boolean;
  isOfficial: boolean;
  homeLineup: TeamLineup;
  awayLineup: TeamLineup;
  venue?: string;
  attendance?: number;
  referee?: string;
  message?: string;
}

function safeTimeoutSignal(ms: number): AbortSignal | undefined {
  try {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      return AbortSignal.timeout(ms);
    }
  } catch {}
  return undefined;
}

// Mapeamento de ligas da ESPN
const LEAGUE_MAPPING: Record<string, string> = {
  // Brasil
  'brasileirao': 'bra.1',
  'brasileirao serie a': 'bra.1',
  'brasileirão série a': 'bra.1',
  'serie a': 'bra.1',
  'brasileirao serie b': 'bra.2',
  'brasileirão série b': 'bra.2',
  'serie b': 'bra.2',
  'copa do brasil': 'bra.copa_do_brasil',

  // Europa & Competições Internacionais
  'champions league': 'uefa.champions',
  'uefa champions league': 'uefa.champions',
  'liga dos campeões': 'uefa.champions',
  'europa league': 'uefa.europa',
  'uefa europa league': 'uefa.europa',
  'conference league': 'uefa.europa.conf',
  'uefa conference league': 'uefa.europa.conf',

  // América do Sul
  'libertadores': 'conmebol.libertadores',
  'copa libertadores': 'conmebol.libertadores',
  'conmebol libertadores': 'conmebol.libertadores',
  'sul-americana': 'conmebol.sudamericana',
  'sul americana': 'conmebol.sudamericana',
  'copa sul-americana': 'conmebol.sudamericana',
  'conmebol sudamericana': 'conmebol.sudamericana',

  // Ligas Nacionais Europeias
  'premier league': 'eng.1',
  'campeonato ingles': 'eng.1',
  'campeonato inglês': 'eng.1',
  'fa cup': 'eng.fa',
  'copa da inglaterra': 'eng.fa',
  'copa da liga inglesa': 'eng.league_cup',
  'carabao cup': 'eng.league_cup',

  'la liga': 'esp.1',
  'campeonato espanhol': 'esp.1',
  'liga espanhola': 'esp.1',
  'copa do rei': 'esp.copa_del_rey',
  'copa del rey': 'esp.copa_del_rey',

  'serie a italiana': 'ita.1',
  'campeonato italiano': 'ita.1',
  'liga italiana': 'ita.1',
  'calcio': 'ita.1',
  'coppa italia': 'ita.coppa_italia',
  'copa da italia': 'ita.coppa_italia',

  'bundesliga': 'ger.1',
  'campeonato alemao': 'ger.1',
  'campeonato alemão': 'ger.1',
  'copa da alemanha': 'ger.dfb_pokal',
  'dfb pokal': 'ger.dfb_pokal',

  'ligue 1': 'fra.1',
  'campeonato frances': 'fra.1',
  'campeonato francês': 'fra.1',
  'copa da franca': 'fra.coupe_de_france',

  'liga portugal': 'por.1',
  'campeonato portugues': 'por.1',
  'campeonato português': 'por.1',

  'campeonato turco': 'tur.1',
  'campeonato argentino': 'arg.1',
  'campeonato saudita': 'sau.1',
  'saudi pro league': 'sau.1',
  'mls': 'usa.1',
  'major league soccer': 'usa.1',
  'copa do mundo': 'fifa.world',
  'eliminatórias': 'fifa.world',
};

// Aliases para times internacionais e nacionais entre nomes em português e nomes da ESPN
const TEAM_ALIASES: Record<string, string[]> = {
  'inter de milao': ['internazionale', 'inter', 'inter milan'],
  'milan': ['ac milan', 'milan'],
  'bayern de munique': ['bayern munich', 'bayern'],
  'borussia dortmund': ['dortmund', 'bvb'],
  'atletico de madrid': ['atletico madrid', 'atletico'],
  'psg': ['paris saint-germain', 'paris', 'paris sg'],
  'paris saint germain': ['paris saint-germain', 'paris', 'psg'],
  'sporting': ['sporting cp', 'sporting lisbon'],
  'sporting de portugal': ['sporting cp', 'sporting lisbon'],
  'athletico pr': ['athletico paranaense', 'athletico-pr'],
  'atletico mg': ['atletico mineiro', 'atletico-mg'],
  'rb bragantino': ['bragantino', 'red bull bragantino'],
  'al nassr': ['al-nassr', 'al nassr'],
  'al hilal': ['al-hilal', 'al hilal'],
  'al ittihad': ['al-ittihad', 'al ittihad'],
};

function normalizeString(val: string): string {
  if (!val) return '';
  return val
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchTeamNames(teamNameA: string, espnTeamName: string): boolean {
  const normA = normalizeString(teamNameA);
  const normE = normalizeString(espnTeamName);
  if (!normA || !normE) return false;

  if (normA === normE) return true;
  if (normE.includes(normA) || normA.includes(normE)) return true;

  for (const [key, aliases] of Object.entries(TEAM_ALIASES)) {
    if (normA.includes(key) || key.includes(normA)) {
      if (aliases.some((alias) => normE.includes(alias) || alias.includes(normE))) {
        return true;
      }
    }
  }

  // Compara palavras-chave principais (ex: "inter", "genoa", "palmeiras")
  const wordsA = normA.split(' ').filter((w) => w.length > 3 && !['clube', 'futebol', 'sport'].includes(w));
  const wordsE = normE.split(' ').filter((w) => w.length > 3 && !['clube', 'futebol', 'sport'].includes(w));
  if (wordsA.some((w) => wordsE.includes(w))) {
    return true;
  }

  return false;
}

export function detectEspnLeague(championship: string, homeTeam = '', awayTeam = ''): string {
  const normChamp = normalizeString(championship);

  for (const [key, leagueCode] of Object.entries(LEAGUE_MAPPING)) {
    if (normChamp.includes(key)) {
      return leagueCode;
    }
  }

  // Heurística por times conhecidos caso o campeonato não bata diretamente
  const combinedTeams = `${normalizeString(homeTeam)} ${normalizeString(awayTeam)}`;
  if (combinedTeams.includes('inter') || combinedTeams.includes('genoa') || combinedTeams.includes('juventus') || combinedTeams.includes('milan') || combinedTeams.includes('roma') || combinedTeams.includes('lazio') || combinedTeams.includes('napoli')) {
    return 'ita.1';
  }
  if (combinedTeams.includes('real madrid') || combinedTeams.includes('barcelona') || combinedTeams.includes('atletico madrid') || combinedTeams.includes('sevilla') || combinedTeams.includes('betis') || combinedTeams.includes('valencia')) {
    return 'esp.1';
  }
  if (combinedTeams.includes('manchester') || combinedTeams.includes('liverpool') || combinedTeams.includes('arsenal') || combinedTeams.includes('chelsea') || combinedTeams.includes('tottenham')) {
    return 'eng.1';
  }
  if (combinedTeams.includes('bayern') || combinedTeams.includes('dortmund') || combinedTeams.includes('leverkusen') || combinedTeams.includes('leipzig')) {
    return 'ger.1';
  }
  if (combinedTeams.includes('psg') || combinedTeams.includes('paris') || combinedTeams.includes('marseille') || combinedTeams.includes('monaco') || combinedTeams.includes('lyon')) {
    return 'fra.1';
  }
  if (combinedTeams.includes('benfica') || combinedTeams.includes('porto') || combinedTeams.includes('sporting')) {
    return 'por.1';
  }
  if (combinedTeams.includes('flamengo') || combinedTeams.includes('palmeiras') || combinedTeams.includes('corinthians') || combinedTeams.includes('sao paulo') || combinedTeams.includes('gremio') || combinedTeams.includes('inter')) {
    return 'bra.1';
  }

  return 'bra.1';
}

function parsePositionCategory(posName: string, posAbbr: string): { position: LineupPlayer['position']; positionDetail: string } {
  const norm = (posName || '').toLowerCase();
  const abbr = (posAbbr || '').toUpperCase();

  if (norm.includes('goalkeeper') || abbr === 'G' || abbr === 'GK') {
    return { position: 'Goleiro', positionDetail: 'Goleiro' };
  }
  if (norm.includes('defender') || norm.includes('back') || abbr === 'D' || abbr === 'CD' || abbr === 'CB' || abbr === 'LB' || abbr === 'RB') {
    return { position: 'Defensor', positionDetail: posName || 'Zagueiro / Lateral' };
  }
  if (norm.includes('midfielder') || norm.includes('mid') || abbr === 'M' || abbr === 'CM' || abbr === 'LM' || abbr === 'RM' || abbr === 'AM' || abbr === 'DM') {
    return { position: 'Meio-campo', positionDetail: posName || 'Meio-campista' };
  }
  if (norm.includes('forward') || norm.includes('striker') || norm.includes('winger') || abbr === 'F' || abbr === 'CF' || abbr === 'ST' || abbr === 'LW' || abbr === 'RW') {
    return { position: 'Atacante', positionDetail: posName || 'Atacante' };
  }

  return { position: 'Jogador', positionDetail: posName || 'Jogador de Linha' };
}

// Cache em memória de 60 segundos por partida
const lineupCache = new Map<string, { timestamp: number; data: MatchLineupResult }>();
const CACHE_TTL_MS = 60_000;

/**
 * Busca a escalação oficial da partida diretamente da ESPN API
 */
export async function fetchMatchLineup(match: MatchItem): Promise<MatchLineupResult> {
  const cacheKey = `${match.id}_${match.team_home}_${match.team_away}`;
  const cached = lineupCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const league = detectEspnLeague(match.championship, match.team_home, match.team_away);
  const dateParam = match.date ? match.date.replace(/-/g, '') : new Date().toISOString().slice(0, 10).replace(/-/g, '');

  try {
    // 1. Busca evento no Scoreboard
    const scoreboardUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard?dates=${dateParam}`;
    const sbRes = await fetch(scoreboardUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: safeTimeoutSignal(4500),
    });

    if (!sbRes.ok) {
      throw new Error(`Scoreboard retornou HTTP ${sbRes.status}`);
    }

    const sbData = (await sbRes.json()) as {
      events?: Array<{
        id: string;
        name: string;
        competitions?: Array<{
          competitors?: Array<{
            homeAway: 'home' | 'away';
            team?: { id: string; displayName?: string; name?: string };
          }>;
        }>;
      }>;
    };

    let targetEventId = '';
    let foundEvent: any = null;

    for (const ev of sbData.events || []) {
      const comp = ev.competitions?.[0];
      const evHome = comp?.competitors?.find((c) => c.homeAway === 'home')?.team?.displayName || '';
      const evAway = comp?.competitors?.find((c) => c.homeAway === 'away')?.team?.displayName || '';

      const isHomeMatch = matchTeamNames(match.team_home, evHome);
      const isAwayMatch = matchTeamNames(match.team_away, evAway);

      if (isHomeMatch && isAwayMatch) {
        targetEventId = ev.id;
        foundEvent = ev;
        break;
      }
    }

    if (!targetEventId) {
      // Caso não encontre com a data exata da partida, tenta a data de hoje
      const todayParam = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      if (todayParam !== dateParam) {
        const todayUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard?dates=${todayParam}`;
        const todayRes = await fetch(todayUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: safeTimeoutSignal(3500),
        });
        if (todayRes.ok) {
          const todayData = await todayRes.json();
          for (const ev of todayData.events || []) {
            const comp = ev.competitions?.[0];
            const evHome = comp?.competitors?.find((c: any) => c.homeAway === 'home')?.team?.displayName || '';
            const evAway = comp?.competitors?.find((c: any) => c.homeAway === 'away')?.team?.displayName || '';
            if (matchTeamNames(match.team_home, evHome) && matchTeamNames(match.team_away, evAway)) {
              targetEventId = ev.id;
              foundEvent = ev;
              break;
            }
          }
        }
      }
    }

    if (!targetEventId) {
      return {
        success: true,
        isOfficial: false,
        homeLineup: { teamName: match.team_home, starters: [], bench: [] },
        awayLineup: { teamName: match.team_away, starters: [], bench: [] },
        message: 'Escalações oficiais aguardando publicação (divulgadas pelos clubes 45 a 60 minutos antes do início).',
      };
    }

    // 2. Busca Summary do evento para extrair os Roster / Lineups
    const summaryUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/summary?event=${targetEventId}`;
    const sumRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: safeTimeoutSignal(4500),
    });

    if (!sumRes.ok) {
      throw new Error(`Summary retornou HTTP ${sumRes.status}`);
    }

    const sumData = await sumRes.json();
    const rosters = sumData.rosters || [];

    if (!Array.isArray(rosters) || rosters.length === 0) {
      return {
        success: true,
        isOfficial: false,
        homeLineup: { teamName: match.team_home, starters: [], bench: [] },
        awayLineup: { teamName: match.team_away, starters: [], bench: [] },
        venue: sumData.gameInfo?.venue?.fullName,
        message: 'Escalações oficiais ainda não disponibilizadas pela organização da partida.',
      };
    }

    // Mapeia os dois elencos (mandante e visitante)
    const mapTeamLineup = (rosterItem: any, fallbackName: string): TeamLineup => {
      if (!rosterItem) {
        return { teamName: fallbackName, starters: [], bench: [] };
      }

      const teamName = rosterItem.team?.displayName || rosterItem.team?.name || fallbackName;
      const formation = rosterItem.formation || undefined;
      const allPlayers = rosterItem.roster || [];

      const starters: LineupPlayer[] = [];
      const bench: LineupPlayer[] = [];

      allPlayers.forEach((p: any, idx: number) => {
        const athlete = p.athlete || {};
        const posInfo = parsePositionCategory(p.position?.displayName || p.position?.name, p.position?.abbreviation);

        // Stats do atleta no jogo (gols, cartões)
        const stats = p.stats || [];
        const goalsStat = stats.find((s: any) => s.name === 'totalGoals')?.value || 0;
        const yellowStat = stats.find((s: any) => s.name === 'yellowCards')?.value || 0;
        const redStat = stats.find((s: any) => s.name === 'redCards')?.value || 0;

        const player: LineupPlayer = {
          id: athlete.id || String(idx + 1),
          name: athlete.displayName || athlete.fullName || `Jogador ${idx + 1}`,
          shortName: athlete.shortName || athlete.displayName || `Jogador ${idx + 1}`,
          jersey: String(p.jersey || (p.starter ? idx + 1 : idx + 12)),
          position: posInfo.position,
          positionDetail: posInfo.positionDetail,
          positionAbbr: p.position?.abbreviation || 'JOG',
          starter: Boolean(p.starter),
          subbedIn: Boolean(p.subbedIn),
          subbedOut: Boolean(p.subbedOut),
          goals: goalsStat > 0 ? goalsStat : undefined,
          yellowCards: yellowStat > 0 ? yellowStat : undefined,
          redCards: redStat > 0 ? redStat : undefined,
          photoUrl: athlete.id ? `https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/${athlete.id}.png&w=96&h=96` : undefined,
        };

        if (p.starter) {
          starters.push(player);
        } else {
          bench.push(player);
        }
      });

      return {
        teamId: rosterItem.team?.id,
        teamName,
        formation,
        starters,
        bench,
      };
    };

    // Identifica mandante e visitante em rosters
    let homeRoster = rosters.find((r: any) => r.homeAway === 'home');
    let awayRoster = rosters.find((r: any) => r.homeAway === 'away');

    if (!homeRoster && rosters.length >= 2) {
      homeRoster = rosters[0];
      awayRoster = rosters[1];
    }

    const homeLineup = mapTeamLineup(homeRoster, match.team_home);
    const awayLineup = mapTeamLineup(awayRoster, match.team_away);

    const hasConfirmedStarters = homeLineup.starters.length > 0 || awayLineup.starters.length > 0;

    const result: MatchLineupResult = {
      success: true,
      isOfficial: hasConfirmedStarters,
      homeLineup,
      awayLineup,
      venue: sumData.gameInfo?.venue?.fullName,
      attendance: sumData.gameInfo?.attendance || undefined,
      referee: sumData.gameInfo?.officials?.[0]?.displayName || undefined,
    };

    lineupCache.set(cacheKey, { timestamp: Date.now(), data: result });
    return result;
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.warn(`[Lineup] Falha ao carregar escalação para ${match.match_title}:`, errMsg);

    return {
      success: false,
      isOfficial: false,
      homeLineup: { teamName: match.team_home, starters: [], bench: [] },
      awayLineup: { teamName: match.team_away, starters: [], bench: [] },
      message: 'Não foi possível carregar a súmula no momento. Tente novamente em instantes.',
    };
  }
}
