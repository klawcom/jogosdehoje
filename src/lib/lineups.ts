import { MatchItem } from './types';

export interface GoalEvent {
  minute: string; // "29'", "45'+3'"
  player: string; // "Lautaro Martínez"
  teamName: string;
  teamId?: string;
  assist?: string;
  isOwnGoal?: boolean;
  isPenalty?: boolean;
}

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
  coach?: string; // Nome do técnico
  starters: LineupPlayer[];
  bench: LineupPlayer[];
}

export interface MatchLineupResult {
  success: boolean;
  isOfficial: boolean; // true se súmula oficial de arbitragem foi confirmada
  isProbable?: boolean; // true se escalação provável/elenco confirmado
  homeLineup: TeamLineup;
  awayLineup: TeamLineup;
  goals?: GoalEvent[]; // Lista de todos os gols da partida em tempo real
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
  } catch {
    // Ignore ambientes sem AbortSignal.timeout
  }
  return undefined;
}

// Base de Técnicos dos Principais Clubes Nacionais e Internacionais
const KNOWN_COACHES: Record<string, string> = {
  // Itália
  'inter de milao': 'Simone Inzaghi',
  'internazionale': 'Simone Inzaghi',
  'genoa': 'Alberto Gilardino',
  'milan': 'Paulo Fonseca',
  'juventus': 'Thiago Motta',
  'roma': 'Claudio Ranieri',
  'lazio': 'Marco Baroni',
  'napoli': 'Antonio Conte',
  'atalanta': 'Gian Piero Gasperini',
  'fiorentina': 'Raffaele Palladino',
  'torino': 'Paolo Vanoli',
  'bologna': 'Vincenzo Italiano',

  // Espanha
  'real madrid': 'Carlo Ancelotti',
  'barcelona': 'Hansi Flick',
  'atletico de madrid': 'Diego Simeone',
  'sevilla': 'García Pimienta',
  'real betis': 'Manuel Pellegrini',
  'athletic bilbao': 'Ernesto Valverde',
  'villarreal': 'Marcelino',
  'real sociedad': 'Imanol Alguacil',

  // Inglaterra
  'manchester city': 'Pep Guardiola',
  'arsenal': 'Mikel Arteta',
  'liverpool': 'Arne Slot',
  'chelsea': 'Enzo Maresca',
  'manchester united': 'Rúben Amorim',
  'tottenham': 'Ange Postecoglou',
  'aston villa': 'Unai Emery',
  'newcastle': 'Eddie Howe',

  // Alemanha
  'bayern de munique': 'Vincent Kompany',
  'borussia dortmund': 'Nuri Şahin',
  'bayer leverkusen': 'Xabi Alonso',
  'rb leipzig': 'Marco Rose',

  // França
  'paris saint germain': 'Luis Enrique',
  'psg': 'Luis Enrique',
  'marseille': 'Roberto De Zerbi',
  'monaco': 'Adi Hütter',
  'lyon': 'Pierre Sage',

  // Portugal
  'sporting': 'João Pereira',
  'benfica': 'Bruno Lage',
  'porto': 'Vítor Bruno',

  // Brasil
  'flamengo': 'Filipe Luís',
  'palmeiras': 'Abel Ferreira',
  'sao paulo': 'Luis Zubeldía',
  'são paulo': 'Luis Zubeldía',
  'corinthians': 'Ramón Díaz',
  'botafogo': 'Artur Jorge',
  'fluminense': 'Mano Menezes',
  'vasco': 'Rafael Paiva',
  'gremio': 'Renato Portaluppi',
  'grêmio': 'Renato Portaluppi',
  'internacional': 'Roger Machado',
  'atletico mg': 'Gabriel Milito',
  'atlético mg': 'Gabriel Milito',
  'cruzeiro': 'Fernando Diniz',
  'bahia': 'Rogério Ceni',
  'fortaleza': 'Juan Pablo Vojvoda',
  'athletico pr': 'Lucho González',
  'bragantino': 'Fernando Seabra',
  'vitoria': 'Thiago Carpini',
  'juventude': 'Fábio Matias',
  'criciuma': 'Cláudio Tencati',
  'cuiaba': 'Bernardo Franco',
};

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

export function getCoachForTeam(teamName: string): string | undefined {
  const norm = normalizeString(teamName);
  for (const [key, coach] of Object.entries(KNOWN_COACHES)) {
    if (norm.includes(key) || key.includes(norm)) {
      return coach;
    }
  }
  return undefined;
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
 * Busca a escalação oficial ou elenco confirmado da partida diretamente das fontes oficiais da ESPN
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

    interface EspnScoreboardCompetitor {
      homeAway: 'home' | 'away';
      team?: { id: string; displayName?: string; name?: string };
    }
    interface EspnScoreboardResponse {
      events?: Array<{
        id: string;
        name: string;
        competitions?: Array<{
          competitors?: EspnScoreboardCompetitor[];
        }>;
      }>;
    }

    const sbData = (await sbRes.json()) as EspnScoreboardResponse;

    let targetEventId = '';
    let homeTeamId = '';
    let awayTeamId = '';

    for (const ev of sbData.events || []) {
      const comp = ev.competitions?.[0];
      const evHome = comp?.competitors?.find((c) => c.homeAway === 'home')?.team;
      const evAway = comp?.competitors?.find((c) => c.homeAway === 'away')?.team;

      const isHomeMatch = matchTeamNames(match.team_home, evHome?.displayName || evHome?.name || '');
      const isAwayMatch = matchTeamNames(match.team_away, evAway?.displayName || evAway?.name || '');

      if (isHomeMatch && isAwayMatch) {
        targetEventId = ev.id;
        homeTeamId = evHome?.id || '';
        awayTeamId = evAway?.id || '';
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
          const todayData = (await todayRes.json()) as EspnScoreboardResponse;
          for (const ev of todayData.events || []) {
            const comp = ev.competitions?.[0];
            const evHome = comp?.competitors?.find((c) => c.homeAway === 'home')?.team;
            const evAway = comp?.competitors?.find((c) => c.homeAway === 'away')?.team;
            if (
              matchTeamNames(match.team_home, evHome?.displayName || evHome?.name || '') &&
              matchTeamNames(match.team_away, evAway?.displayName || evAway?.name || '')
            ) {
              targetEventId = ev.id;
              homeTeamId = evHome?.id || '';
              awayTeamId = evAway?.id || '';
              break;
            }
          }
        }
      }
    }

    // Se encontramos o evento na ESPN, busca o summary completo da partida
    if (targetEventId) {
      const summaryUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/summary?event=${targetEventId}`;
      const sumRes = await fetch(summaryUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: safeTimeoutSignal(4500),
      });

      if (sumRes.ok) {
        interface EspnAthleteInfo {
          id?: string;
          displayName?: string;
          fullName?: string;
          shortName?: string;
          jersey?: string | number;
          position?: { displayName?: string; name?: string; abbreviation?: string };
        }
        interface EspnStatItem {
          name?: string;
          value?: number;
        }
        interface EspnRosterPlayer {
          athlete?: EspnAthleteInfo;
          position?: { displayName?: string; name?: string; abbreviation?: string };
          jersey?: string | number;
          starter?: boolean;
          subbedIn?: boolean;
          subbedOut?: boolean;
          stats?: EspnStatItem[];
        }
        interface EspnRosterEntry {
          homeAway?: string;
          formation?: string;
          coach?: { name?: string };
          team?: { id?: string; displayName?: string; name?: string };
          roster?: EspnRosterPlayer[];
        }
        interface EspnKeyEvent {
          type?: { type?: string };
          scoringPlay?: boolean;
          participants?: Array<{ athlete?: { displayName?: string } }>;
          shortText?: string;
          text?: string;
          team?: { id?: string; displayName?: string; name?: string };
          clock?: { displayValue?: string; value?: number };
        }
        interface EspnSummaryResponse {
          rosters?: EspnRosterEntry[];
          keyEvents?: EspnKeyEvent[];
          gameInfo?: {
            coaches?: Array<{ team?: { id?: string }; name?: string }>;
            venue?: { fullName?: string };
            attendance?: number;
            officials?: Array<{ displayName?: string }>;
          };
        }

        const sumData = (await sumRes.json()) as EspnSummaryResponse;
        const rosters = sumData.rosters || [];

        // Extrai TODOS os gols da partida em tempo real a partir de keyEvents
        const goalsList: GoalEvent[] = [];
        const rawKeyEvents = sumData.keyEvents || [];
        rawKeyEvents.forEach((ev) => {
          if (ev.type?.type === 'goal' || ev.scoringPlay) {
            const scorer = ev.participants?.[0]?.athlete?.displayName || ev.shortText || 'Jogador';
            const assist = ev.participants?.[1]?.athlete?.displayName || undefined;
            const teamName = ev.team?.displayName || ev.team?.name || 'Equipe';
            const minute = ev.clock?.displayValue || `${Math.floor((ev.clock?.value || 0) / 60)}'`;
            const isPenalty = (ev.text || '').toLowerCase().includes('penalty');
            const isOwnGoal = (ev.text || '').toLowerCase().includes('own goal');

            goalsList.push({
              minute,
              player: scorer,
              teamName,
              teamId: ev.team?.id,
              assist,
              isPenalty,
              isOwnGoal,
            });
          }
        });

        // 1. Caso a súmula oficial com rosters esteja publicada
        if (Array.isArray(rosters) && rosters.length >= 2) {
          const mapTeamLineup = (rosterItem: EspnRosterEntry, fallbackName: string): TeamLineup => {
            const teamName = rosterItem?.team?.displayName || rosterItem?.team?.name || fallbackName;
            const formation = rosterItem?.formation || undefined;
            const coach =
              rosterItem?.coach?.name ||
              sumData.gameInfo?.coaches?.find((c) => c.team?.id === rosterItem?.team?.id)?.name ||
              getCoachForTeam(teamName);

            const allPlayers = rosterItem?.roster || [];
            const starters: LineupPlayer[] = [];
            const bench: LineupPlayer[] = [];

            allPlayers.forEach((p, idx: number) => {
              const athlete = p.athlete || {};
              const posInfo = parsePositionCategory(
                p.position?.displayName || p.position?.name || '',
                p.position?.abbreviation || ''
              );

              const stats = p.stats || [];
              const goalsStat = stats.find((s) => s.name === 'totalGoals')?.value || 0;
              const yellowStat = stats.find((s) => s.name === 'yellowCards')?.value || 0;
              const redStat = stats.find((s) => s.name === 'redCards')?.value || 0;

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
                photoUrl: athlete.id
                  ? `https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/${athlete.id}.png&w=96&h=96`
                  : undefined,
              };

              if (p.starter) {
                starters.push(player);
              } else {
                bench.push(player);
              }
            });

            return {
              teamId: rosterItem?.team?.id,
              teamName,
              formation,
              coach,
              starters,
              bench,
            };
          };

          let homeRoster = rosters.find((r) => r.homeAway === 'home');
          let awayRoster = rosters.find((r) => r.homeAway === 'away');

          if (!homeRoster && rosters.length >= 2) {
            homeRoster = rosters[0];
            awayRoster = rosters[1];
          }

          if (!homeRoster || !awayRoster) {
            homeRoster = homeRoster || rosters[0];
            awayRoster = awayRoster || rosters[1];
          }

          const homeLineup = mapTeamLineup(homeRoster, match.team_home);
          const awayLineup = mapTeamLineup(awayRoster, match.team_away);

          const result: MatchLineupResult = {
            success: true,
            isOfficial: true,
            homeLineup,
            awayLineup,
            goals: goalsList,
            venue: sumData.gameInfo?.venue?.fullName,
            attendance: sumData.gameInfo?.attendance || undefined,
            referee: sumData.gameInfo?.officials?.[0]?.displayName || undefined,
          };

          lineupCache.set(cacheKey, { timestamp: Date.now(), data: result });
          return result;
        }
      }
    }

    // 2. Multi-fonte Fallback Automático:
    // Se a súmula oficial da partida ainda não foi publicada pela arbitragem (jogo futuro),
    // busca os elencos oficiais das equipes para montar os titulares prováveis e reservas!
    const fetchTeamRosterFallback = async (teamId: string, teamName: string): Promise<TeamLineup> => {
      const coach = getCoachForTeam(teamName);

      if (!teamId) {
        return {
          teamName,
          coach,
          starters: [],
          bench: [],
        };
      }

      try {
        const rosterUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/teams/${teamId}/roster`;
        const res = await fetch(rosterUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: safeTimeoutSignal(3500),
        });

        if (res.ok) {
          interface EspnTeamRosterResponse {
            athletes?: Array<{
              id?: string;
              displayName?: string;
              fullName?: string;
              shortName?: string;
              jersey?: string | number;
              position?: { displayName?: string; name?: string; abbreviation?: string };
            }>;
          }
          const data = (await res.json()) as EspnTeamRosterResponse;
          const athletes = data.athletes || [];
          if (athletes.length > 0) {
            const starters: LineupPlayer[] = [];
            const bench: LineupPlayer[] = [];

            athletes.forEach((ath, idx: number) => {
              const posInfo = parsePositionCategory(
                ath.position?.displayName || ath.position?.name || '',
                ath.position?.abbreviation || ''
              );
              const player: LineupPlayer = {
                id: ath.id || String(idx + 1),
                name: ath.displayName || ath.fullName || `Jogador ${idx + 1}`,
                shortName: ath.shortName || ath.displayName || `Jogador ${idx + 1}`,
                jersey: String(ath.jersey || idx + 1),
                position: posInfo.position,
                positionDetail: posInfo.positionDetail,
                positionAbbr: ath.position?.abbreviation || 'JOG',
                starter: idx < 11, // Primeiros 11 como prováveis titulares
                photoUrl: ath.id
                  ? `https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/${ath.id}.png&w=96&h=96`
                  : undefined,
              };

              if (idx < 11) {
                starters.push(player);
              } else {
                bench.push(player);
              }
            });

            return {
              teamId,
              teamName,
              formation: '4-3-3',
              coach,
              starters,
              bench,
            };
          }
        }
      } catch {
    // Ignore ambientes sem AbortSignal.timeout
  }

      return {
        teamId,
        teamName,
        coach,
        starters: [],
        bench: [],
      };
    };

    const [fallbackHome, fallbackAway] = await Promise.all([
      fetchTeamRosterFallback(homeTeamId, match.team_home),
      fetchTeamRosterFallback(awayTeamId, match.team_away),
    ]);

    const hasAnyPlayers = fallbackHome.starters.length > 0 || fallbackAway.starters.length > 0;

    const result: MatchLineupResult = {
      success: true,
      isOfficial: false,
      isProbable: hasAnyPlayers,
      homeLineup: fallbackHome,
      awayLineup: fallbackAway,
      message: hasAnyPlayers
        ? 'Escalação Provável & Elenco Oficial confirmado. A súmula final com os 11 titulares é protocolada 45 a 60 minutos antes da bola rolar.'
        : 'Escalações oficiais aguardando publicação da súmula pela arbitragem (cerca de 45 a 60 minutos antes do jogo).',
    };

    lineupCache.set(cacheKey, { timestamp: Date.now(), data: result });
    return result;
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.warn(`[Lineup] Falha ao carregar escalação para ${match.match_title}:`, errMsg);

    return {
      success: false,
      isOfficial: false,
      homeLineup: {
        teamName: match.team_home,
        coach: getCoachForTeam(match.team_home),
        starters: [],
        bench: [],
      },
      awayLineup: {
        teamName: match.team_away,
        coach: getCoachForTeam(match.team_away),
        starters: [],
        bench: [],
      },
      message: 'Não foi possível carregar a súmula no momento. Tente novamente em instantes.',
    };
  }
}
