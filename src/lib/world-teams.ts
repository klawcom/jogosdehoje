export interface ChampionshipCategory {
  id: string;
  name: string;
  shortName: string;
  country: string;
  flag: string;
  aliases: string[];
  popularTeams: string[];
}

export const WORLD_CHAMPIONSHIPS: ChampionshipCategory[] = [
  {
    id: 'brasileirao-a',
    name: 'Brasileirão Série A',
    shortName: 'Série A',
    country: 'Brasil',
    flag: '🇧🇷',
    aliases: [
      'brasileirao serie a',
      'brasileirão série a',
      'serie a brasil',
      'série a brasil',
      'campeonato brasileiro serie a',
      'campeonato brasileiro série a',
    ],
    popularTeams: [
      'Flamengo', 'Palmeiras', 'São Paulo', 'Corinthians', 'Santos',
      'Grêmio', 'Internacional', 'Atlético-MG', 'Cruzeiro', 'Vasco',
      'Fluminense', 'Botafogo', 'Bahia', 'Fortaleza', 'Athletico-PR',
      'Bragantino', 'Vitória', 'Juventude', 'Criciúma', 'Cuiabá'
    ]
  },
  {
    id: 'brasileirao-b',
    name: 'Brasileirão Série B',
    shortName: 'Série B',
    country: 'Brasil',
    flag: '🇧🇷',
    aliases: [
      'brasileirao serie b',
      'brasileirão série b',
      'serie b brasil',
      'série b brasil',
      'campeonato brasileiro serie b',
      'campeonato brasileiro série b',
      'segunda divisao',
      'segunda divisão'
    ],
    popularTeams: [
      'Sport', 'Ceará', 'Goiás', 'Coritiba', 'América-MG', 'Novorizontino',
      'Mirassol', 'Vila Nova', 'Avaí', 'Chapecoense', 'Ponte Preta',
      'Operário-PR', 'CRB', 'Paysandu', 'Botafogo-SP', 'Amazonas', 'Brusque', 'Ituano'
    ]
  },
  {
    id: 'copa-do-brasil',
    name: 'Copa do Brasil',
    shortName: 'Copa do Brasil',
    country: 'Brasil',
    flag: '🇧🇷',
    aliases: ['copa do brasil', 'copa brasil', 'cba'],
    popularTeams: ['Flamengo', 'Palmeiras', 'São Paulo', 'Corinthians', 'Grêmio', 'Atlético-MG', 'Cruzeiro', 'Fluminense', 'Vasco', 'Botafogo']
  },
  {
    id: 'champions-league',
    name: 'UEFA Champions League',
    shortName: 'Champions League',
    country: 'Europa',
    flag: '⭐',
    aliases: ['champions', 'uefa champions league', 'liga dos campeoes', 'liga dos campeões'],
    popularTeams: [
      'Real Madrid', 'Manchester City', 'Bayern de Munique', 'Barcelona',
      'Paris Saint-Germain', 'Liverpool', 'Arsenal', 'Inter de Milão',
      'Juventus', 'Borussia Dortmund', 'Atlético de Madrid', 'Bayer Leverkusen'
    ]
  },
  {
    id: 'libertadores',
    name: 'CONMEBOL Libertadores',
    shortName: 'Libertadores',
    country: 'América do Sul',
    flag: '🏆',
    aliases: ['libertadores', 'conmebol libertadores', 'copa libertadores'],
    popularTeams: [
      'Flamengo', 'Palmeiras', 'River Plate', 'Boca Juniors', 'São Paulo',
      'Fluminense', 'Atlético-MG', 'Botafogo', 'Grêmio', 'Peñarol',
      'Nacional (URU)', 'Olimpia', 'LDU Quito', 'Colo-Colo'
    ]
  },
  {
    id: 'premier-league',
    name: 'Premier League (Inglês)',
    shortName: 'Premier League',
    country: 'Inglaterra',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    aliases: ['premier league', 'campeonato ingles', 'campeonato inglês', 'liga inglesa'],
    popularTeams: [
      'Manchester City', 'Arsenal', 'Liverpool', 'Manchester United',
      'Chelsea', 'Tottenham', 'Aston Villa', 'Newcastle',
      'Brighton', 'West Ham', 'Everton', 'Wolverhampton',
      'Fulham', 'Brentford', 'Crystal Palace', 'Nottingham Forest'
    ]
  },
  {
    id: 'fa-cup',
    name: 'Copa da Inglaterra (FA Cup)',
    shortName: 'FA Cup',
    country: 'Inglaterra',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    aliases: ['fa cup', 'copa da inglaterra', 'copa inglesa', 'carabao cup', 'copa da liga inglesa'],
    popularTeams: ['Manchester City', 'Manchester United', 'Liverpool', 'Arsenal', 'Chelsea', 'Tottenham']
  },
  {
    id: 'la-liga',
    name: 'La Liga (Espanhol)',
    shortName: 'La Liga',
    country: 'Espanha',
    flag: '🇪🇸',
    aliases: ['la liga', 'laliga', 'campeonato espanhol', 'liga espanhola'],
    popularTeams: [
      'Real Madrid', 'Barcelona', 'Atlético de Madrid', 'Athletic Bilbao',
      'Real Sociedad', 'Villarreal', 'Real Betis', 'Sevilla',
      'Valencia', 'Girona', 'Celta de Vigo', 'Osasuna'
    ]
  },
  {
    id: 'copa-del-rey',
    name: 'Copa do Rei (Espanha)',
    shortName: 'Copa do Rei',
    country: 'Espanha',
    flag: '🇪🇸',
    aliases: ['copa do rei', 'copa del rey', 'copa da espanha'],
    popularTeams: ['Real Madrid', 'Barcelona', 'Atlético de Madrid', 'Athletic Bilbao', 'Real Sociedad', 'Real Betis']
  },
  {
    id: 'bundesliga',
    name: 'Bundesliga (Alemão)',
    shortName: 'Bundesliga',
    country: 'Alemanha',
    flag: '🇩🇪',
    aliases: ['bundesliga', 'campeonato alemao', 'campeonato alemão', 'liga alema', 'liga alemã'],
    popularTeams: [
      'Bayern de Munique', 'Borussia Dortmund', 'Bayer Leverkusen',
      'RB Leipzig', 'Eintracht Frankfurt', 'VfB Stuttgart',
      'Borussia Mönchengladbach', 'Wolfsburg', 'Freiburg', 'Hoffenheim'
    ]
  },
  {
    id: 'serie-a-italia',
    name: 'Serie A Italiana',
    shortName: 'Serie A Itália',
    country: 'Itália',
    flag: '🇮🇹',
    aliases: ['serie a italia', 'serie a italiana', 'campeonato italiano', 'calcio', 'liga italiana'],
    popularTeams: [
      'Inter de Milão', 'Milan', 'Juventus', 'Napoli',
      'Roma', 'Lazio', 'Atalanta', 'Fiorentina',
      'Bologna', 'Torino', 'Genoa', 'Monza'
    ]
  },
  {
    id: 'ligue-1',
    name: 'Ligue 1 (Francês)',
    shortName: 'Ligue 1',
    country: 'França',
    flag: '🇫🇷',
    aliases: ['ligue 1', 'campeonato frances', 'campeonato francês', 'liga francesa'],
    popularTeams: [
      'Paris Saint-Germain', 'Monaco', 'Olympique de Marselha',
      'Lyon', 'Lille', 'Rennes', 'Nice', 'Lens'
    ]
  },
  {
    id: 'liga-portugal',
    name: 'Liga Portugal',
    shortName: 'Liga Portugal',
    country: 'Portugal',
    flag: '🇵🇹',
    aliases: ['liga portugal', 'campeonato portugues', 'campeonato português', 'primeira liga'],
    popularTeams: [
      'Benfica', 'Porto', 'Sporting', 'Braga',
      'Vitória de Guimarães', 'Famalicão', 'Boavista', 'Rio Ave'
    ]
  },
  {
    id: 'europa-league',
    name: 'UEFA Europa League',
    shortName: 'Europa League',
    country: 'Europa',
    flag: '🟠',
    aliases: ['europa league', 'uefa europa league', 'liga europa'],
    popularTeams: ['Manchester United', 'Tottenham', 'Roma', 'Lazio', 'Athletic Bilbao', 'Porto', 'Ajax', 'Galatasaray']
  },
  {
    id: 'conference-league',
    name: 'UEFA Conference League',
    shortName: 'Conference League',
    country: 'Europa',
    flag: '🟢',
    aliases: ['conference league', 'uefa conference league'],
    popularTeams: ['Chelsea', 'Fiorentina', 'Real Betis', 'Panathinaikos', 'Heidenheim', 'Gent']
  },
  {
    id: 'sul-americana',
    name: 'CONMEBOL Sul-Americana',
    shortName: 'Sul-Americana',
    country: 'América do Sul',
    flag: '🟡',
    aliases: ['sul-americana', 'sudamericana', 'conmebol sul-americana', 'copa sul-americana'],
    popularTeams: ['Corinthians', 'Cruzeiro', 'Racing Club', 'Boca Juniors', 'Fortaleza', 'Athletico-PR', 'Lanús', 'Independiente']
  },
  {
    id: 'copa-do-mundo',
    name: 'Copa do Mundo FIFA',
    shortName: 'Copa do Mundo',
    country: 'Mundial',
    flag: '🌍',
    aliases: ['copa do mundo', 'fifa world cup', 'mundial fifa'],
    popularTeams: [
      'Brasil', 'Argentina', 'França', 'Inglaterra', 'Alemanha',
      'Espanha', 'Portugal', 'Itália', 'Holanda', 'Uruguai',
      'Colômbia', 'Bélgica', 'Croácia', 'Marrocos', 'Japão', 'Estados Unidos'
    ]
  },
  {
    id: 'copa-america',
    name: 'Copa América',
    shortName: 'Copa América',
    country: 'América do Sul',
    flag: '🏆',
    aliases: ['copa america', 'copa américa', 'conmebol copa america'],
    popularTeams: ['Brasil', 'Argentina', 'Uruguai', 'Colômbia', 'Chile', 'Paraguai']
  },
  {
    id: 'eurocopa',
    name: 'UEFA Eurocopa',
    shortName: 'Eurocopa',
    country: 'Europa',
    flag: '🇪🇺',
    aliases: ['eurocopa', 'uefa euro', 'euro 2024', 'euro 2028'],
    popularTeams: ['Espanha', 'Inglaterra', 'França', 'Alemanha', 'Portugal', 'Itália', 'Holanda']
  },
  {
    id: 'eliminatorias',
    name: 'Eliminatórias da Copa',
    shortName: 'Eliminatórias',
    country: 'Mundial',
    flag: '🌐',
    aliases: ['eliminatorias', 'eliminatórias', 'eliminatorias da copa', 'eliminatórias da copa'],
    popularTeams: ['Brasil', 'Argentina', 'Uruguai', 'Colômbia', 'França', 'Inglaterra']
  }
];

export interface TeamGroup {
  region: string;
  flag: string;
  teams: string[];
}

export const WORLD_TEAMS_CATALOG: TeamGroup[] = [
  {
    region: 'Brasil (Brasileirão Série A)',
    flag: '🇧🇷',
    teams: [
      'Flamengo', 'Palmeiras', 'São Paulo', 'Corinthians', 'Santos',
      'Grêmio', 'Internacional', 'Atlético-MG', 'Cruzeiro', 'Vasco',
      'Fluminense', 'Botafogo', 'Bahia', 'Fortaleza', 'Athletico-PR',
      'Bragantino', 'Vitória', 'Juventude', 'Cuiabá', 'Criciúma'
    ]
  },
  {
    region: 'Brasil (Brasileirão Série B)',
    flag: '🇧🇷',
    teams: [
      'Sport', 'Ceará', 'Goiás', 'Coritiba', 'América-MG', 'Novorizontino',
      'Mirassol', 'Vila Nova', 'Avaí', 'Chapecoense', 'Ponte Preta',
      'Operário-PR', 'CRB', 'Paysandu', 'Botafogo-SP', 'Amazonas',
      'Brusque', 'Ituano', 'Guarani', 'Remo'
    ]
  },
  {
    region: 'Inglaterra (Premier League)',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    teams: [
      'Manchester City', 'Arsenal', 'Liverpool', 'Manchester United',
      'Chelsea', 'Tottenham', 'Aston Villa', 'Newcastle',
      'Brighton', 'West Ham', 'Everton', 'Wolverhampton',
      'Fulham', 'Brentford', 'Crystal Palace', 'Nottingham Forest',
      'Bournemouth', 'Leicester City'
    ]
  },
  {
    region: 'Espanha (La Liga)',
    flag: '🇪🇸',
    teams: [
      'Real Madrid', 'Barcelona', 'Atlético de Madrid', 'Athletic Bilbao',
      'Real Sociedad', 'Villarreal', 'Real Betis', 'Sevilla',
      'Valencia', 'Girona', 'Celta de Vigo', 'Osasuna', 'Mallorca'
    ]
  },
  {
    region: 'Alemanha (Bundesliga)',
    flag: '🇩🇪',
    teams: [
      'Bayern de Munique', 'Borussia Dortmund', 'Bayer Leverkusen',
      'RB Leipzig', 'Eintracht Frankfurt', 'VfB Stuttgart',
      'Borussia Mönchengladbach', 'Wolfsburg', 'Freiburg', 'Hoffenheim'
    ]
  },
  {
    region: 'Itália (Serie A)',
    flag: '🇮🇹',
    teams: [
      'Inter de Milão', 'Milan', 'Juventus', 'Napoli',
      'Roma', 'Lazio', 'Atalanta', 'Fiorentina',
      'Bologna', 'Torino', 'Genoa', 'Monza'
    ]
  },
  {
    region: 'França (Ligue 1)',
    flag: '🇫🇷',
    teams: [
      'Paris Saint-Germain', 'Monaco', 'Olympique de Marselha',
      'Lyon', 'Lille', 'Rennes', 'Nice', 'Lens', 'Brest'
    ]
  },
  {
    region: 'Portugal (Liga Portugal)',
    flag: '🇵🇹',
    teams: [
      'Benfica', 'Porto', 'Sporting', 'Braga',
      'Vitória de Guimarães', 'Famalicão', 'Boavista', 'Rio Ave'
    ]
  },
  {
    region: 'América do Sul (Libertadores & Sul-Americana)',
    flag: '🌎',
    teams: [
      'Boca Juniors', 'River Plate', 'Racing Club', 'Independiente',
      'San Lorenzo', 'Vélez Sarsfield', 'Estudiantes', 'Peñarol',
      'Nacional (URU)', 'Olimpia', 'Cerro Porteño', 'LDU Quito',
      'Independiente del Valle', 'Colo-Colo', 'Bolívar'
    ]
  },
  {
    region: 'Seleções Mundiais',
    flag: '🌍',
    teams: [
      'Brasil', 'Argentina', 'França', 'Inglaterra', 'Alemanha',
      'Espanha', 'Portugal', 'Itália', 'Holanda', 'Bélgica',
      'Croácia', 'Uruguai', 'Colômbia', 'Marrocos', 'Japão',
      'Estados Unidos', 'México', 'Suíça', 'Dinamarca', 'Chile'
    ]
  }
];

/**
 * Informações complementares de clubes populares para enriquecer o modal
 */
export interface ClubInfo {
  name: string;
  shortName: string;
  country: string;
  city: string;
  stadium: string;
  foundationYear: number;
  primaryLeague: string;
}

export const POPULAR_CLUBS_DATA: Record<string, ClubInfo> = {
  flamengo: {
    name: 'Clube de Regatas do Flamengo',
    shortName: 'Flamengo',
    country: 'Brasil',
    city: 'Rio de Janeiro - RJ',
    stadium: 'Maracanã',
    foundationYear: 1895,
    primaryLeague: 'Brasileirão Série A',
  },
  palmeiras: {
    name: 'Sociedade Esportiva Palmeiras',
    shortName: 'Palmeiras',
    country: 'Brasil',
    city: 'São Paulo - SP',
    stadium: 'Allianz Parque',
    foundationYear: 1914,
    primaryLeague: 'Brasileirão Série A',
  },
  corinthians: {
    name: 'Sport Club Corinthians Paulista',
    shortName: 'Corinthians',
    country: 'Brasil',
    city: 'São Paulo - SP',
    stadium: 'Neo Química Arena',
    foundationYear: 1910,
    primaryLeague: 'Brasileirão Série A',
  },
  'são paulo': {
    name: 'São Paulo Futebol Clube',
    shortName: 'São Paulo',
    country: 'Brasil',
    city: 'São Paulo - SP',
    stadium: 'MorumBIS',
    foundationYear: 1930,
    primaryLeague: 'Brasileirão Série A',
  },
  santos: {
    name: 'Santos Futebol Clube',
    shortName: 'Santos',
    country: 'Brasil',
    city: 'Santos - SP',
    stadium: 'Vila Belmiro',
    foundationYear: 1912,
    primaryLeague: 'Brasileirão Série A',
  },
  vasco: {
    name: 'Club de Regatas Vasco da Gama',
    shortName: 'Vasco',
    country: 'Brasil',
    city: 'Rio de Janeiro - RJ',
    stadium: 'São Januário',
    foundationYear: 1898,
    primaryLeague: 'Brasileirão Série A',
  },
  grêmio: {
    name: 'Grêmio Foot-Ball Porto Alegrense',
    shortName: 'Grêmio',
    country: 'Brasil',
    city: 'Porto Alegre - RS',
    stadium: 'Arena do Grêmio',
    foundationYear: 1903,
    primaryLeague: 'Brasileirão Série A',
  },
  internacional: {
    name: 'Sport Club Internacional',
    shortName: 'Internacional',
    country: 'Brasil',
    city: 'Porto Alegre - RS',
    stadium: 'Beira-Rio',
    foundationYear: 1909,
    primaryLeague: 'Brasileirão Série A',
  },
  'atlético-mg': {
    name: 'Clube Atlético Mineiro',
    shortName: 'Atlético-MG',
    country: 'Brasil',
    city: 'Belo Horizonte - MG',
    stadium: 'Arena MRV',
    foundationYear: 1908,
    primaryLeague: 'Brasileirão Série A',
  },
  cruzeiro: {
    name: 'Cruzeiro Esporte Clube',
    shortName: 'Cruzeiro',
    country: 'Brasil',
    city: 'Belo Horizonte - MG',
    stadium: 'Mineirão',
    foundationYear: 1921,
    primaryLeague: 'Brasileirão Série A',
  },
  fluminense: {
    name: 'Fluminense Football Club',
    shortName: 'Fluminense',
    country: 'Brasil',
    city: 'Rio de Janeiro - RJ',
    stadium: 'Maracanã',
    foundationYear: 1902,
    primaryLeague: 'Brasileirão Série A',
  },
  botafogo: {
    name: 'Botafogo de Futebol e Regatas',
    shortName: 'Botafogo',
    country: 'Brasil',
    city: 'Rio de Janeiro - RJ',
    stadium: 'Nilton Santos',
    foundationYear: 1904,
    primaryLeague: 'Brasileirão Série A',
  },
  bahia: {
    name: 'Esporte Clube Bahia',
    shortName: 'Bahia',
    country: 'Brasil',
    city: 'Salvador - BA',
    stadium: 'Arena Fonte Nova',
    foundationYear: 1931,
    primaryLeague: 'Brasileirão Série A',
  },
  fortaleza: {
    name: 'Fortaleza Esporte Clube',
    shortName: 'Fortaleza',
    country: 'Brasil',
    city: 'Fortaleza - CE',
    stadium: 'Arena Castelão',
    foundationYear: 1918,
    primaryLeague: 'Brasileirão Série A',
  },
  'athletico-pr': {
    name: 'Club Athletico Paranaense',
    shortName: 'Athletico-PR',
    country: 'Brasil',
    city: 'Curitiba - PR',
    stadium: 'Ligga Arena',
    foundationYear: 1924,
    primaryLeague: 'Brasileirão Série A',
  },
  sport: {
    name: 'Sport Club do Recife',
    shortName: 'Sport',
    country: 'Brasil',
    city: 'Recife - PE',
    stadium: 'Ilha do Retiro',
    foundationYear: 1905,
    primaryLeague: 'Brasileirão Série B',
  },
  ceará: {
    name: 'Ceará Sporting Club',
    shortName: 'Ceará',
    country: 'Brasil',
    city: 'Fortaleza - CE',
    stadium: 'Arena Castelão',
    foundationYear: 1914,
    primaryLeague: 'Brasileirão Série B',
  },
  coritiba: {
    name: 'Coritiba Foot Ball Club',
    shortName: 'Coritiba',
    country: 'Brasil',
    city: 'Curitiba - PR',
    stadium: 'Couto Pereira',
    foundationYear: 1909,
    primaryLeague: 'Brasileirão Série B',
  },
  goiás: {
    name: 'Goiás Esporte Clube',
    shortName: 'Goiás',
    country: 'Brasil',
    city: 'Goiânia - GO',
    stadium: 'Serrinha',
    foundationYear: 1943,
    primaryLeague: 'Brasileirão Série B',
  },
  'real madrid': {
    name: 'Real Madrid Club de Fútbol',
    shortName: 'Real Madrid',
    country: 'Espanha',
    city: 'Madrid',
    stadium: 'Santiago Bernabéu',
    foundationYear: 1902,
    primaryLeague: 'La Liga (Espanha)',
  },
  barcelona: {
    name: 'Futbol Club Barcelona',
    shortName: 'Barcelona',
    country: 'Espanha',
    city: 'Barcelona',
    stadium: 'Camp Nou',
    foundationYear: 1899,
    primaryLeague: 'La Liga (Espanha)',
  },
  'manchester city': {
    name: 'Manchester City Football Club',
    shortName: 'Manchester City',
    country: 'Inglaterra',
    city: 'Manchester',
    stadium: 'Etihad Stadium',
    foundationYear: 1880,
    primaryLeague: 'Premier League',
  },
  liverpool: {
    name: 'Liverpool Football Club',
    shortName: 'Liverpool',
    country: 'Inglaterra',
    city: 'Liverpool',
    stadium: 'Anfield',
    foundationYear: 1892,
    primaryLeague: 'Premier League',
  },
  arsenal: {
    name: 'Arsenal Football Club',
    shortName: 'Arsenal',
    country: 'Inglaterra',
    city: 'Londres',
    stadium: 'Emirates Stadium',
    foundationYear: 1886,
    primaryLeague: 'Premier League',
  },
  'bayern de munique': {
    name: 'FC Bayern München',
    shortName: 'Bayern de Munique',
    country: 'Alemanha',
    city: 'Munique',
    stadium: 'Allianz Arena',
    foundationYear: 1900,
    primaryLeague: 'Bundesliga',
  },
  psg: {
    name: 'Paris Saint-Germain Football Club',
    shortName: 'PSG',
    country: 'França',
    city: 'Paris',
    stadium: 'Parc des Princes',
    foundationYear: 1970,
    primaryLeague: 'Ligue 1',
  },
};

export function getClubInfo(teamName: string): ClubInfo {
  if (!teamName) {
    return {
      name: 'Clube',
      shortName: 'Clube',
      country: 'Futebol',
      city: 'Brasil / Mundo',
      stadium: 'Estádio Oficial',
      foundationYear: 1900,
      primaryLeague: 'Competições Oficiais',
    };
  }

  const clean = teamName.toLowerCase().trim();
  if (POPULAR_CLUBS_DATA[clean]) {
    return POPULAR_CLUBS_DATA[clean];
  }

  // Tenta por prefixo ou palavra
  for (const [key, info] of Object.entries(POPULAR_CLUBS_DATA)) {
    if (clean.includes(key) || key.includes(clean)) {
      return info;
    }
  }

  return {
    name: teamName,
    shortName: teamName,
    country: 'Futebol',
    city: 'Brasil / Mundo',
    stadium: 'Estádio Oficial',
    foundationYear: 1900,
    primaryLeague: 'Competições Oficiais',
  };
}

/**
 * Normaliza o nome do campeonato para bater com o cadastro
 */
export function normalizeChampionshipName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Verifica se um campeonato bate com algum selecionado pelo usuário.
 * IMPORTANTE: Nunca associa campeonatos distintos do mesmo país (ex: Série A x Série B x Copa do Brasil).
 */
export function isChampionshipMatching(championshipName: string, selectedList: string[]): boolean {
  if (!championshipName || !selectedList || selectedList.length === 0) return false;
  const normTarget = normalizeChampionshipName(championshipName);

  // Flags para proteção estrita de divisões do futebol brasileiro e internacional
  const isTargetSerieB = normTarget.includes('serie b') || normTarget.includes('segunda divisao');
  const isTargetSerieA = (normTarget.includes('serie a') || normTarget.includes('brasileirao') || normTarget.includes('brasileiro')) && !isTargetSerieB;
  const isTargetCopaBrasil = normTarget.includes('copa do brasil') || normTarget.includes('copa brasil');

  return selectedList.some((sel) => {
    const selNorm = normalizeChampionshipName(sel);

    const isSelSerieB = selNorm.includes('serie b') || selNorm.includes('segunda divisao') || sel === 'brasileirao-b';
    const isSelSerieA = (selNorm.includes('serie a') || selNorm.includes('brasileirao a') || sel === 'brasileirao-a') && !isSelSerieB;
    const isSelCopaBrasil = selNorm.includes('copa do brasil') || sel === 'copa-do-brasil';

    // Regra estrita: Nunca associar Série A com Série B
    if (isSelSerieA && isTargetSerieB) return false;
    if (isSelSerieB && isTargetSerieA) return false;

    // Regra estrita: Nunca associar Copa do Brasil com Brasileirão de pontos corridos
    if (isSelCopaBrasil && !isTargetCopaBrasil) return false;
    if (!isSelCopaBrasil && (isSelSerieA || isSelSerieB) && isTargetCopaBrasil) return false;

    // Checagem pelo catálogo oficial de campeonatos
    const category = WORLD_CHAMPIONSHIPS.find((c) => c.name === sel || c.id === sel);
    if (category) {
      const normCatName = normalizeChampionshipName(category.name);
      if (normTarget === normCatName) return true;
      if (normTarget.includes(normCatName)) return true;

      for (const alias of category.aliases) {
        const normAlias = normalizeChampionshipName(alias);
        if (normTarget === normAlias) return true;
        if (normTarget.includes(normAlias)) {
          // Proteção extra para não deixar alias fraco vazar
          if (category.id === 'brasileirao-a' && isTargetSerieB) continue;
          if (category.id === 'brasileirao-b' && !isTargetSerieB) continue;
          return true;
        }
      }
    }

    return normTarget === selNorm || normTarget.includes(selNorm);
  });
}

