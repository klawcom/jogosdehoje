import { useState, useMemo, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  Search,
  Share2,
  ChevronLeft,
  ChevronRight,
  Star,
  X,
  SlidersHorizontal,
  Trophy,
  Heart,
  CalendarPlus,
  ChevronRight as ChevronRightIcon,
  Tv,
  Radio,
  Bell,
  BellRing,
  Users,
} from "lucide-react";
import { fetchMatchesServerFn, fetchLiveScoresServerFn } from "../lib/server-fn";
import { DaySchedule, MatchItem, ChannelType } from "../lib/types";
import { getChannelBadgeStyles } from "../lib/channel-helper";
import { ChannelLogo } from "../lib/channel-logos";
import { getMatchStatus } from "../lib/match-status";
import {
  shareMatchesOnWhatsApp,
  shareSingleMatchOnWhatsApp,
  shareFloatingButton,
} from "../lib/whatsapp";
import { getGoogleCalendarUrl } from "../lib/calendar";
import { WhatsAppIcon } from "../components/icons/whatsapp-icon";
import { SiteHeader } from "../components/site-header";
import { TeamBadge } from "../components/team-badge";
import { TeamDetailsModal } from "../components/team-details-modal";
import { WORLD_TEAMS_CATALOG, POPULAR_CLUBS_DATA } from "../lib/world-teams";
import { FloatingWhatsAppButton } from "../components/floating-whatsapp-button";
import { FavoritesModal } from "../components/favorites-modal";
import { NotificationModal } from "../components/notification-modal";
import { LineupModal } from "../components/lineup-modal";
import { fetchMatchLineup, MatchLineupResult } from "../lib/lineups";
import { usePushNotifications } from "../lib/push-notifications";
import { useFavorites } from "../lib/favorites";
import { useLikes } from "../lib/likes";
import { scrapeGoalMatches, getBrasiliaTimeString } from "../lib/scraper";
import { useTheme } from "../lib/theme";
import { enrichMatchesWithScores } from "../lib/live-scores";
import { trackVisit } from "../lib/analytics";
import { useAuth } from "../lib/auth";
import { playRefereeWhistle } from "../lib/whistle-audio";
import { AuthModal } from "../components/auth-modal";
import { SiteFooter } from "../components/site-footer";
import { ModalPortal } from "../components/ui/modal-portal";

export const Route = createFileRoute("/")({
  component: JogosDeHoje,
  validateSearch: (search: Record<string, unknown>): { date?: string; live?: string } => {
    const res: { date?: string; live?: string } = {};
    const raw = search["date"];
    if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      res.date = raw;
    }
    if (search["live"] === "true") {
      res.live = "true";
    }
    return res;
  },
  loader: async () => {
    try {
      const data = await fetchMatchesServerFn();
      if (data && data.success && data.days && data.days.length > 0) {
        return data;
      }
    } catch (e) {
      console.warn("fetchMatchesServerFn loader warning:", e);
    }
    const local = await scrapeGoalMatches();
    return {
      success: local.success,
      days: local.days,
      lastUpdated: local.lastUpdated,
      source: local.source,
    };
  },
  errorComponent: () => (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
      <img
        src="/logo.png?v=6"
        alt="Logo Jogos ao Vivo"
        className="h-14 w-14 rounded-2xl object-cover shadow-lg ring-1 ring-emerald-400/40 mb-3"
      />
      <h2 className="text-lg font-black text-foreground mb-1">Jogos ao Vivo</h2>
      <p className="text-xs text-muted-foreground mb-4 max-w-xs">
        Atualizando programação de TV e placares em tempo real...
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow hover:scale-105 transition"
      >
        Recarregar página
      </button>
    </div>
  ),
  head: () => ({
    meta: [
      { title: "Jogos ao Vivo — Futebol na TV, Streaming, Placar e Gols em Tempo Real" },
      {
        name: "description",
        content:
          "Não perca nenhum lance! Acompanhe jogos de futebol ao vivo hoje, onde assistir na TV e Streaming, placar e gols em tempo real, escalações oficiais e alertas no celular.",
      },
      {
        name: "keywords",
        content:
          "jogos ao vivo, futebol ao vivo hoje, onde assistir futebol ao vivo, placar ao vivo, jogos na tv, escalacao oficial, gols ao vivo, campeonato brasileiro ao vivo, libertadores ao vivo, champions league ao vivo",
      },
      { property: 'og:title', content: 'Jogos ao Vivo — Futebol na TV, Streaming, Placar e Gols em Tempo Real' },
      {
        property: 'og:description',
        content: 'Confira todos os jogos de futebol ao vivo hoje, horários de Brasília, canais de TV e streaming e placar em tempo real.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
});

// Temas de cores que diferenciam as sequências de horários seguindo a paleta do site
interface TimeSlotTheme {
  name: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconBg: string;
  iconText: string;
  cardBorder: string;
  cardHover: string;
  cardGlow: string;
  cardBgGradient: string;
  timeBadgeBg: string;
  timeBadgeText: string;
  timeBadgeBorder: string;
}

function getTimeSlotTheme(slotIndex: number): TimeSlotTheme {
  const themes: TimeSlotTheme[] = [
    // 1. Esmeralda / Verde Estádio
    {
      name: "emerald",
      badgeBg: "bg-emerald-500/15 dark:bg-emerald-500/20",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      badgeBorder: "border-emerald-500/35 dark:border-emerald-500/45",
      iconBg: "bg-emerald-500 text-white",
      iconText: "text-white",
      cardBorder: "border-emerald-300/80 dark:border-emerald-500/35",
      cardHover: "hover:border-emerald-500 dark:hover:border-emerald-400",
      cardGlow: "shadow-sm hover:shadow-lg dark:hover:shadow-[0_0_24px_rgba(16,185,129,0.22)]",
      cardBgGradient: "bg-card/95 dark:bg-card/90",
      timeBadgeBg: "bg-emerald-500/15 dark:bg-emerald-500/20",
      timeBadgeText: "text-emerald-800 dark:text-emerald-300",
      timeBadgeBorder: "border-emerald-500/35 dark:border-emerald-500/45",
    },
    // 2. Azul Elétrico / TV Fechada
    {
      name: "sky",
      badgeBg: "bg-sky-500/15 dark:bg-sky-500/20",
      badgeText: "text-sky-700 dark:text-sky-300",
      badgeBorder: "border-sky-500/35 dark:border-sky-500/45",
      iconBg: "bg-sky-500 text-white",
      iconText: "text-white",
      cardBorder: "border-sky-300/80 dark:border-sky-500/35",
      cardHover: "hover:border-sky-500 dark:hover:border-sky-400",
      cardGlow: "shadow-sm hover:shadow-lg dark:hover:shadow-[0_0_24px_rgba(14,165,233,0.22)]",
      cardBgGradient: "bg-card/95 dark:bg-card/90",
      timeBadgeBg: "bg-sky-500/15 dark:bg-sky-500/20",
      timeBadgeText: "text-sky-800 dark:text-sky-300",
      timeBadgeBorder: "border-sky-500/35 dark:border-sky-500/45",
    },
    // 3. Violeta Vibrante / Streaming
    {
      name: "violet",
      badgeBg: "bg-violet-500/15 dark:bg-violet-500/20",
      badgeText: "text-violet-700 dark:text-violet-300",
      badgeBorder: "border-violet-500/35 dark:border-violet-500/45",
      iconBg: "bg-violet-500 text-white",
      iconText: "text-white",
      cardBorder: "border-violet-300/80 dark:border-violet-500/35",
      cardHover: "hover:border-violet-500 dark:hover:border-violet-400",
      cardGlow: "shadow-sm hover:shadow-lg dark:hover:shadow-[0_0_24px_rgba(168,85,247,0.22)]",
      cardBgGradient: "bg-card/95 dark:bg-card/90",
      timeBadgeBg: "bg-violet-500/15 dark:bg-violet-500/20",
      timeBadgeText: "text-violet-800 dark:text-violet-300",
      timeBadgeBorder: "border-violet-500/35 dark:border-violet-500/45",
    },
    // 4. Âmbar / Ouro Destaques
    {
      name: "amber",
      badgeBg: "bg-amber-500/15 dark:bg-amber-500/20",
      badgeText: "text-amber-700 dark:text-amber-300",
      badgeBorder: "border-amber-500/35 dark:border-amber-500/45",
      iconBg: "bg-amber-500 text-amber-950",
      iconText: "text-amber-950",
      cardBorder: "border-amber-300/80 dark:border-amber-500/35",
      cardHover: "hover:border-amber-500 dark:hover:border-amber-400",
      cardGlow: "shadow-sm hover:shadow-lg dark:hover:shadow-[0_0_24px_rgba(245,158,11,0.22)]",
      cardBgGradient: "bg-card/95 dark:bg-card/90",
      timeBadgeBg: "bg-amber-500/15 dark:bg-amber-500/20",
      timeBadgeText: "text-amber-800 dark:text-amber-300",
      timeBadgeBorder: "border-amber-500/35 dark:border-amber-500/45",
    },
    // 5. Turquesa / Teal
    {
      name: "teal",
      badgeBg: "bg-teal-500/15 dark:bg-teal-500/20",
      badgeText: "text-teal-700 dark:text-teal-300",
      badgeBorder: "border-teal-500/35 dark:border-teal-500/45",
      iconBg: "bg-teal-500 text-white",
      iconText: "text-white",
      cardBorder: "border-teal-300/80 dark:border-teal-500/35",
      cardHover: "hover:border-teal-500 dark:hover:border-teal-400",
      cardGlow: "shadow-sm hover:shadow-lg dark:hover:shadow-[0_0_24px_rgba(20,184,166,0.22)]",
      cardBgGradient: "bg-card/95 dark:bg-card/90",
      timeBadgeBg: "bg-teal-500/15 dark:bg-teal-500/20",
      timeBadgeText: "text-teal-800 dark:text-teal-300",
      timeBadgeBorder: "border-teal-500/35 dark:border-teal-500/45",
    },
  ];

  return themes[slotIndex % themes.length];
}

function JogosDeHoje() {
  const loaderData = Route.useLoaderData();
  const searchParams = Route.useSearch();

  const [days, setDays] = useState<DaySchedule[]>(loaderData?.days || []);
  const daysRef = useRef<DaySchedule[]>(days);

  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  // Guarda a data selecionada em string (YYYY-MM-DD) para imunidade a resets por background polling
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (searchParams?.date) return searchParams.date;
    const initialDays = loaderData?.days || [];
    const today = initialDays.find((d) => d.isToday);
    return today?.date || initialDays[0]?.date || '';
  });

  // Calcula o índice do dia atual selecionado com base na data fixa escolhida pelo usuário
  const selectedDayIndex = useMemo(() => {
    if (!days || days.length === 0) return 0;
    const foundIdx = days.findIndex((d) => d.date === selectedDate);
    return foundIdx >= 0 ? foundIdx : 0;
  }, [days, selectedDate]);

  const [lastUpdated, setLastUpdated] = useState<string>(
    loaderData?.lastUpdated || getBrasiliaTimeString()
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChampionship, setSelectedChampionship] = useState<string>("all");
  const [selectedChannelType, setSelectedChannelType] = useState<ChannelType | "all">("all");
  const [onlyLive, setOnlyLive] = useState(false);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [lineupMatch, setLineupMatch] = useState<MatchItem | null>(null);

  // Active match for details modal/page
  const [activeMatch, setActiveMatch] = useState<MatchItem | null>(null);

  // Active team for club details modal (posição, próximos jogos, favoritar, curtir)
  const [selectedTeamName, setSelectedTeamName] = useState<string | null>(null);

  const allMatchesAcrossDays = useMemo(() => days.flatMap((d) => d.matches), [days]);

  const { isDark, toggleTheme } = useTheme();
  const {
    favorites,
    toggleFavorite,
    isFavorite,
    favoriteChampionships,
    toggleFavoriteChampionship,
    isFavoriteChampionship,
    matchAlerts,
    toggleMatchAlert,
    isMatchAlertActive,
    matchHasFavorite,
    matchHasAlert,
  } = useFavorites();
  const { isLiked, getLikeCount, toggleLike } = useLikes();
  const { isSubscribed: isNotificationsActive } = usePushNotifications();
  const {
    requireAuth,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
    handleAuthSuccess,
    oauthError,
    clearOAuthError,
  } = useAuth();

  useEffect(() => {
    if (oauthError) {
      openAuthModal();
    }
  }, [oauthError, openAuthModal]);

  const handleToggleMatchAlertWithAuth = (matchId: string) => {
    requireAuth(() => {
      const willActivate = !isMatchAlertActive(matchId);
      toggleMatchAlert(matchId);
      if (willActivate) {
        playRefereeWhistle();
      }
    });
  };

  const handleToggleChampionshipAlertWithAuth = (championship: string) => {
    requireAuth(() => toggleFavoriteChampionship(championship));
  };

  // Registrar visita de página para dashboard analítico do gestor
  useEffect(() => {
    trackVisit('/');
  }, []);

  useEffect(() => {
    if (searchParams?.live === "true") {
      setOnlyLive(true);
    }
  }, [searchParams?.live]);

  // Sincroniza se a URL tiver sido alterada via navegação direta
  useEffect(() => {
    if (searchParams?.date) {
      setSelectedDate((prev) => (prev === searchParams.date ? prev : searchParams.date!));
    }
  }, [searchParams?.date]);

  const handleSelectDay = (targetDate: string) => {
    setSelectedDate(targetDate);
    if (typeof window !== "undefined") {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("date", targetDate);
        window.history.replaceState({}, "", url.toString());
      } catch {
        // Ignora falha ao atualizar query string em ambiente restrito
      }
    }
  };

  const selectDateByStr = (dateStr: string) => {
    handleSelectDay(dateStr);
  };

  // Silent background auto-update for live scores and status without page reload
  const hasDays = days.length > 0;
  useEffect(() => {
    if (!hasDays) return;
    let isCancelled = false;

    const updateLiveScores = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const allMatches = daysRef.current.flatMap((d) => d.matches);
        if (allMatches.length === 0) return;
        const summary = allMatches.map((m) => ({
          id: m.id,
          date: m.date,
          team_home: m.team_home,
          team_away: m.team_away,
        }));
        const res = await fetchLiveScoresServerFn({ data: summary });
        if (isCancelled) return;
        if (res && res.success && res.scores && Object.keys(res.scores).length > 0) {
          setDays((prevDays) =>
            prevDays.map((d) => ({
              ...d,
              matches: enrichMatchesWithScores(d.matches, res.scores),
            }))
          );
        }
      } catch {
        // Silent failure in background
      }
    };

    // Run immediately on mount/load
    updateLiveScores();

    const timer = setInterval(updateLiveScores, 30000);
    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, [hasDays]);

  const currentDay: DaySchedule | undefined = days[selectedDayIndex] || days[0];

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      let res: { days: DaySchedule[]; lastUpdated: string } | null = null;
      try {
        res = await fetchMatchesServerFn();
      } catch {
        res = await scrapeGoalMatches();
      }
      if (res && res.days && res.days.length > 0) {
        setDays(res.days);
        setLastUpdated(res.lastUpdated);
      }
    } catch (e) {
      console.warn("Erro ao atualizar:", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const availableChampionships = useMemo(() => {
    if (!currentDay) return [];
    const set = new Set<string>();
    currentDay.matches.forEach((m) => {
      if (m.championship) set.add(m.championship);
    });
    return Array.from(set).sort();
  }, [currentDay]);

  const liveMatchesCount = useMemo(() => {
    if (!currentDay) return 0;
    return currentDay.matches.filter((m) => getMatchStatus(m).isLive).length;
  }, [currentDay]);

  const filteredMatches = useMemo(() => {
    if (!currentDay) return [];

    return currentDay.matches.filter((match) => {
      if (onlyLive && !getMatchStatus(match).isLive) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = match.match_title.toLowerCase().includes(q);
        const matchesHome = match.team_home.toLowerCase().includes(q);
        const matchesAway = match.team_away.toLowerCase().includes(q);
        const matchesChamp = match.championship.toLowerCase().includes(q);
        if (!matchesTitle && !matchesHome && !matchesAway && !matchesChamp) {
          return false;
        }
      }

      if (selectedChampionship !== "all" && match.championship !== selectedChampionship) {
        return false;
      }

      if (selectedChannelType !== "all") {
        const hasType = match.channel_types.includes(selectedChannelType);
        if (!hasType) return false;
      }

      return true;
    });
  }, [currentDay, onlyLive, searchQuery, selectedChampionship, selectedChannelType]);

  // Busca inteligente em tempo real por times e partidas em todos os dias
  const searchSuggestions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q || q.length < 1) return { teams: [], otherDayMatches: [] };

    const matchedTeams = new Map<string, { name: string; league?: string }>();

    // 1. Procurar em todos os jogos cadastrados
    for (const m of allMatchesAcrossDays) {
      if (m.team_home.toLowerCase().includes(q)) {
        matchedTeams.set(m.team_home.toLowerCase(), {
          name: m.team_home,
          league: m.championship,
        });
      }
      if (m.team_away.toLowerCase().includes(q)) {
        matchedTeams.set(m.team_away.toLowerCase(), {
          name: m.team_away,
          league: m.championship,
        });
      }
    }

    // 2. Procurar no catálogo mundial de clubes
    for (const group of WORLD_TEAMS_CATALOG) {
      for (const t of group.teams) {
        if (t.toLowerCase().includes(q)) {
          matchedTeams.set(t.toLowerCase(), { name: t, league: group.region });
        }
      }
    }

    // 3. Procurar em POPULAR_CLUBS_DATA
    for (const [key, info] of Object.entries(POPULAR_CLUBS_DATA)) {
      if (
        key.includes(q) ||
        info.shortName.toLowerCase().includes(q) ||
        info.name.toLowerCase().includes(q)
      ) {
        matchedTeams.set(key, {
          name: info.shortName,
          league: info.primaryLeague,
        });
      }
    }

    const teams = Array.from(matchedTeams.values()).slice(0, 6);

    // Partidas em outros dias
    const otherDayMatches = allMatchesAcrossDays
      .filter((m) => {
        if (m.date === currentDay?.date) return false;
        return (
          m.team_home.toLowerCase().includes(q) ||
          m.team_away.toLowerCase().includes(q) ||
          m.championship.toLowerCase().includes(q)
        );
      })
      .slice(0, 3);

    return { teams, otherDayMatches };
  }, [searchQuery, allMatchesAcrossDays, currentDay?.date]);

  const favoriteMatches = useMemo(() => {
    return filteredMatches.filter((m) => matchHasFavorite(m));
  }, [filteredMatches, matchHasFavorite]);

  // SEQUÊNCIA DE CARDS POR HORÁRIO
  const groupedByTime = useMemo(() => {
    const timeMap = new Map<string, MatchItem[]>();
    const sorted = [...filteredMatches].sort((a, b) => a.time_br.localeCompare(b.time_br));

    for (const match of sorted) {
      const timeKey = match.time_br || "00:00";
      if (!timeMap.has(timeKey)) {
        timeMap.set(timeKey, []);
      }
      timeMap.get(timeKey)?.push(match);
    }

    const groups: { time: string; matches: MatchItem[] }[] = [];
    timeMap.forEach((matches, time) => {
      groups.push({ time, matches });
    });

    groups.sort((a, b) => a.time.localeCompare(b.time));
    return groups;
  }, [filteredMatches]);

  const canGoPrev = selectedDayIndex > 0;
  const canGoNext = selectedDayIndex < days.length - 1;

  const handlePrevDay = () => {
    if (canGoPrev && days[selectedDayIndex - 1]) {
      handleSelectDay(days[selectedDayIndex - 1].date);
    }
  };

  const handleNextDay = () => {
    if (canGoNext && days[selectedDayIndex + 1]) {
      handleSelectDay(days[selectedDayIndex + 1].date);
    }
  };

  const handleShareWhatsApp = () => {
    if (!currentDay) return;
    shareMatchesOnWhatsApp(currentDay.displayDate, filteredMatches);
  };

  const hasActiveFilters =
    onlyLive ||
    searchQuery.trim() !== "" ||
    selectedChampionship !== "all" ||
    selectedChannelType !== "all";

  const clearFilters = () => {
    setOnlyLive(false);
    setSearchQuery("");
    setSelectedChampionship("all");
    setSelectedChannelType("all");
  };

  return (
    <div className="min-h-screen text-foreground pb-24 md:pb-16 antialiased selection:bg-primary/20 selection:text-primary">
      {/* HEADER: Jogos de Hoje */}
      <SiteHeader
        activePage="matches"
        lastUpdated={lastUpdated}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        refreshTitle="Atualizar jogos agora"
        isDark={isDark}
        onToggleTheme={toggleTheme}
        favoritesCount={favorites.length}
        onOpenFavorites={() => setShowFavoritesModal(true)}
        onOpenNotifications={() => setShowNotificationModal(true)}
        isNotificationsActive={isNotificationsActive}
        liveMatchesCount={liveMatchesCount}
        isLiveActive={onlyLive}
        onToggleLive={() => setOnlyLive((prev) => !prev)}
        days={days}
        selectedDate={currentDay?.date}
        onSelectDate={selectDateByStr}
      />

      {/* MAIN CONTAINER */}
      <main className="relative z-10 mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-5">
        {/* DESKTOP CONTROL DASHBOARD: Date Selector + Search & Channel Filters */}
        <div className="mb-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch">
          {/* DATE SELECTOR BAR */}
          <section className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-border bg-card/95 p-3 sm:p-3.5 backdrop-blur-md shadow-md">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrevDay}
                disabled={!canGoPrev}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70 text-foreground transition hover:border-primary hover:bg-background disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                title="Dia anterior"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="text-center min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5">
                  {currentDay?.isToday && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-black text-primary-foreground tracking-wide uppercase shadow-sm">
                      HOJE
                    </span>
                  )}
                  {currentDay?.isTomorrow && (
                    <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-black text-white tracking-wide uppercase shadow-sm">
                      AMANHÃ
                    </span>
                  )}
                  <h2 className="text-sm sm:text-base font-extrabold text-foreground truncate">
                    {currentDay?.displayDate || "Jogos de Hoje"}
                  </h2>
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
                  <span>
                    {filteredMatches.length}{" "}
                    {filteredMatches.length === 1 ? "jogo encontrado" : "jogos encontrados"}
                  </span>
                  {liveMatchesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyLive((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black border transition cursor-pointer ${
                        onlyLive
                          ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40 hover:bg-rose-500/25"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
                      {liveMatchesCount} ao vivo
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextDay}
                disabled={!canGoNext}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70 text-foreground transition hover:border-primary hover:bg-background disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                title="Próximo dia"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Date Pills */}
            {days.length > 1 && (
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 pt-2.5 border-t border-border/60">
                {days.map((d, idx) => {
                  const isActive = idx === selectedDayIndex;
                  const pillLabel = d.isToday
                    ? "Hoje"
                    : d.isTomorrow
                    ? "Amanhã"
                    : d.dayOfWeek;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => handleSelectDay(d.date)}
                      className={`shrink-0 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-[0_0_14px_rgba(16,185,129,0.4)]"
                          : "bg-background/70 text-muted-foreground hover:text-foreground hover:bg-background border border-border/70"
                      }`}
                    >
                      {pillLabel} ({d.shortDate})
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* SEARCH & CHANNEL FILTERS */}
          <section className="lg:col-span-7 flex flex-col justify-between gap-2.5 rounded-2xl border border-border bg-card/95 p-3 sm:p-3.5 backdrop-blur-md shadow-md relative z-30">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar time ou campeonato (ex: Flamengo, Real Madrid, City, Série A, Série B...)"
                className="w-full rounded-xl border border-border bg-background/70 pl-10 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {/* DROPDOWN DE SUGESTÕES INTELIGENTES AO DIGITAR */}
              {searchQuery.trim().length > 0 &&
                (searchSuggestions.teams.length > 0 ||
                  searchSuggestions.otherDayMatches.length > 0) && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95">
                    {/* Times encontrados */}
                    {searchSuggestions.teams.length > 0 && (
                      <div className="mb-2.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                          <Star className="h-3 w-3 text-amber-400" />
                          Times encontrados (toque para ver informações, próximos jogos e classificação):
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {searchSuggestions.teams.map((t) => (
                            <button
                              key={t.name}
                              type="button"
                              onClick={() => {
                                setSelectedTeamName(t.name);
                              }}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/60 p-2 text-left hover:border-primary/50 hover:bg-background transition cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamBadge teamName={t.name} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-foreground truncate">
                                    {t.name}
                                  </p>
                                  {t.league && (
                                    <p className="text-[10px] text-muted-foreground truncate">
                                      {t.league}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-primary shrink-0 flex items-center gap-0.5">
                                Ver time
                                <ChevronRight className="h-3 w-3" />
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Partidas em outras datas da programação */}
                    {searchSuggestions.otherDayMatches.length > 0 && (
                      <div className="pt-2 border-t border-border/60">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1.5">
                          <Clock className="h-3 w-3 text-sky-400" />
                          Partidas encontradas em outras datas:
                        </span>
                        <div className="space-y-1">
                          {searchSuggestions.otherDayMatches.map((m) => {
                            const dateLabel = m.date
                              ? m.date.split("-").slice(1).reverse().join("/")
                              : "Data";
                            return (
                              <button
                                key={`sug_m_${m.id}`}
                                type="button"
                                onClick={() => {
                                  selectDateByStr(m.date);
                                }}
                                className="w-full flex items-center justify-between gap-2 rounded-lg bg-background/40 hover:bg-background border border-border/60 px-2.5 py-1.5 text-xs text-left transition cursor-pointer"
                              >
                                <span className="font-semibold text-foreground truncate">
                                  {m.team_home} x {m.team_away}
                                </span>
                                <span className="text-[10px] font-bold text-sky-500 shrink-0">
                                  {dateLabel} às {m.time_br}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* Filter: Channel Type */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground mr-1 flex items-center gap-1">
                  <SlidersHorizontal className="h-3 w-3" /> Transmissão:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedChannelType("all")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    selectedChannelType === "all"
                      ? "bg-foreground text-background"
                      : "bg-background/60 text-muted-foreground border border-border hover:text-foreground"
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannelType("aberta")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                    selectedChannelType === "aberta"
                      ? "bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                      : "bg-background/60 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10"
                  }`}
                >
                  <Tv className="h-3 w-3" /> TV Aberta
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannelType("fechada")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                    selectedChannelType === "fechada"
                      ? "bg-sky-500 text-white shadow-[0_0_10px_rgba(14,165,233,0.3)]"
                      : "bg-background/60 text-sky-600 dark:text-sky-400 border border-sky-500/30 hover:bg-sky-500/10"
                  }`}
                >
                  TV Fechada
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannelType("streaming")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                    selectedChannelType === "streaming"
                      ? "bg-violet-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                      : "bg-background/60 text-violet-600 dark:text-violet-400 border border-violet-500/30 hover:bg-violet-500/10"
                  }`}
                >
                  Streaming
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-primary hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="h-3 w-3" /> Limpar filtros
                </button>
              )}
            </div>
          </section>
        </div>

        {/* CHAMPIONSHIP FILTER STRIP (wraps neatly on desktop, smooth scroll on mobile) */}
        {availableChampionships.length > 1 && (
          <section className="mb-5 rounded-2xl border border-border bg-card/90 px-3 py-2.5 backdrop-blur-md shadow-sm">
            <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap no-scrollbar">
              <span className="text-[11px] font-semibold text-muted-foreground shrink-0 flex items-center gap-1 mr-1">
                <Trophy className="h-3.5 w-3.5 text-amber-500" /> Campeonato:
              </span>
              <button
                type="button"
                onClick={() => setSelectedChampionship("all")}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  selectedChampionship === "all"
                    ? "bg-primary/20 text-primary border border-primary/40"
                    : "bg-background/60 text-muted-foreground border border-border/70 hover:text-foreground"
                }`}
              >
                Todos ({availableChampionships.length})
              </button>
              {availableChampionships.map((champ) => {
                const isSelected = selectedChampionship === champ;
                return (
                  <button
                    key={champ}
                    type="button"
                    onClick={() => setSelectedChampionship(champ)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-primary/20 text-primary border border-primary/50"
                        : "bg-background/60 text-muted-foreground border border-border/70 hover:text-foreground hover:border-primary/30"
                    }`}
                  >
                    {champ}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* PINNED FAVORITE TEAMS */}
        {favoriteMatches.length > 0 && (
          <section className="mb-6 rounded-2xl border-2 border-amber-500/60 bg-card/95 p-3.5 sm:p-4 shadow-[0_0_28px_rgba(245,158,11,0.18)] backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400 text-amber-950 font-bold shadow-sm">
                  <Star className="h-3.5 w-3.5 fill-amber-950" />
                </div>
                <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                  Seus Times em Campo
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.2 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    {favoriteMatches.length}
                  </span>
                </h3>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteMatches.map((match) => (
                <CompactMatchCard
                  key={`fav_${match.id}`}
                  match={match}
                  isFavorite={isFavorite}
                  onToggleFavorite={toggleFavorite}
                  onOpenDetails={() => setActiveMatch(match)}
                  onOpenTeamDetails={(team) => setSelectedTeamName(team)}
                  hasMatchAlert={isMatchAlertActive(match.id)}
                  onToggleMatchAlert={() => handleToggleMatchAlertWithAuth(match.id)}
                  onOpenLineup={() => setLineupMatch(match)}
                  theme={getTimeSlotTheme(3)} // Gold/Amber theme for favorites
                  highlightFavorite
                />
              ))}
            </div>
          </section>
        )}

        {/* SEQUÊNCIA DE CARDS POR HORÁRIO COM CORES DIFERENCIADAS */}
        {groupedByTime.length > 0 ? (
          <div className="space-y-5">
            {groupedByTime.map(({ time, matches }, slotIdx) => {
              const theme = getTimeSlotTheme(slotIdx);

              return (
                <section key={time} className="space-y-2.5">
                  {/* Time slot header */}
                  <div className="flex items-center justify-between border-b border-border/80 pb-1.5 px-1">
                    <div className="flex items-center gap-2">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${theme.iconBg} ${theme.iconText} shadow-sm ring-1 ring-white/10`}>
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                      <h3 className="font-black text-sm sm:text-base text-foreground tracking-wide flex items-center gap-1.5">
                        <span className={theme.badgeText}>{time}</span>
                        <span className="text-[11px] font-medium text-muted-foreground">(Brasília)</span>
                      </h3>
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${theme.badgeBg} ${theme.badgeText} border ${theme.badgeBorder}`}>
                      {matches.length} {matches.length === 1 ? "jogo" : "jogos"}
                    </span>
                  </div>

                  {/* Cards na sequência com diferenciação visual elegante */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {matches.map((match) => (
                      <CompactMatchCard
                        key={match.id}
                        match={match}
                        isFavorite={isFavorite}
                        onToggleFavorite={toggleFavorite}
                        onOpenDetails={() => setActiveMatch(match)}
                        onOpenTeamDetails={(team) => setSelectedTeamName(team)}
                        hasMatchAlert={isMatchAlertActive(match.id)}
                        onToggleMatchAlert={() => handleToggleMatchAlertWithAuth(match.id)}
                        onOpenLineup={() => setLineupMatch(match)}
                        theme={theme}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="my-10 rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center backdrop-blur">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">Nenhum jogo encontrado</h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
              Nenhuma partida corresponde aos filtros selecionados para este dia.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow hover:scale-105 transition"
              >
                Limpar todos os filtros
              </button>
            )}
          </div>
        )}
      </main>

      {/* FLOATING ACTION BUTTON */}
      <FloatingWhatsAppButton
        onClick={handleShareWhatsApp}
        title="Compartilhar jogos no WhatsApp"
      />

      {/* MATCH DETAILS FULL MODAL */}
      {activeMatch && (
        <MatchDetailsModal
          match={activeMatch}
          displayDate={currentDay?.displayDate}
          onClose={() => setActiveMatch(null)}
          isFavorite={isFavorite}
          onToggleFavorite={toggleFavorite}
          isLiked={isLiked(activeMatch.id)}
          likeCount={getLikeCount(activeMatch.id)}
          onToggleLike={() => toggleLike(activeMatch.id)}
          hasMatchAlert={isMatchAlertActive(activeMatch.id)}
          onToggleMatchAlert={() => handleToggleMatchAlertWithAuth(activeMatch.id)}
          onOpenLineup={() => setLineupMatch(activeMatch)}
          onOpenTeamDetails={(team) => setSelectedTeamName(team)}
        />
      )}

      {/* TEAM DETAILS FULL MODAL (Próximos jogos, posição, favoritar, curtir) */}
      <TeamDetailsModal
        isOpen={Boolean(selectedTeamName)}
        teamName={selectedTeamName}
        onClose={() => setSelectedTeamName(null)}
        allMatches={allMatchesAcrossDays}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        isMatchAlertActive={isMatchAlertActive}
        onToggleMatchAlert={handleToggleMatchAlertWithAuth}
        onOpenMatchDetails={(match) => setActiveMatch(match)}
      />

      {/* FAVORITE TEAMS & CHAMPIONSHIPS MODAL */}
      <FavoritesModal
        isOpen={showFavoritesModal}
        onClose={() => setShowFavoritesModal(false)}
        favorites={favorites}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        favoriteChampionships={favoriteChampionships}
        isFavoriteChampionship={isFavoriteChampionship}
        onToggleFavoriteChampionship={handleToggleChampionshipAlertWithAuth}
        onOpenNotifications={() => setShowNotificationModal(true)}
      />

      {/* RODAPÉ OFICIAL COM LGPD, DIREITOS E PROPÓSITO LIMPO */}
      <SiteFooter onOpenNotifications={() => setShowNotificationModal(true)} />

      {/* NOTIFICATIONS & PUSH ALERTS MODAL */}
      <NotificationModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
        favorites={favorites}
        favoriteChampionships={favoriteChampionships}
        onOpenFavorites={() => setShowFavoritesModal(true)}
      />

      {/* LINEUP MODAL */}
      <LineupModal
        isOpen={Boolean(lineupMatch)}
        onClose={() => setLineupMatch(null)}
        match={lineupMatch}
        displayDate={currentDay?.displayDate}
        hasMatchAlert={lineupMatch ? isMatchAlertActive(lineupMatch.id) : false}
        onToggleMatchAlert={() => lineupMatch && handleToggleMatchAlertWithAuth(lineupMatch.id)}
      />

      {/* AUTHENTICATION MODAL */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          clearOAuthError();
          closeAuthModal();
        }}
        onSuccess={(u) => {
          clearOAuthError();
          handleAuthSuccess(u);
        }}
        initialError={oauthError}
        title="Entre com sua Conta Real"
        subtitle="Autentique com Google, Apple, Microsoft ou E-mail verificado para ativar alertas."
      />
    </div>
  );
}

// ----------------------------------------------------------------------
// COMPACT MATCH CARD
// ----------------------------------------------------------------------
function CompactMatchCard({
  match,
  isFavorite,
  onToggleFavorite,
  onOpenDetails,
  onOpenTeamDetails,
  hasMatchAlert = false,
  onToggleMatchAlert,
  onOpenLineup,
  theme,
  highlightFavorite = false,
}: {
  match: MatchItem;
  isFavorite: (team: string) => boolean;
  onToggleFavorite: (team: string) => void;
  onOpenDetails: () => void;
  onOpenTeamDetails?: (teamName: string) => void;
  hasMatchAlert?: boolean;
  onToggleMatchAlert?: () => void;
  onOpenLineup?: () => void;
  theme: TimeSlotTheme;
  highlightFavorite?: boolean;
}) {
  const homeFav = isFavorite(match.team_home);
  const awayFav = isFavorite(match.team_away);
  const status = getMatchStatus(match);

  return (
    <div
      onClick={onOpenDetails}
      className={`group relative flex flex-col justify-between rounded-xl border p-3 cursor-pointer transition-all active:scale-[0.99] hover:scale-[1.01] ${
        highlightFavorite
          ? "border-amber-500/60 bg-card/95 shadow-[0_0_20px_rgba(245,158,11,0.16)]"
          : status.isFinished
          ? "border-border/70 bg-card/80 opacity-85 hover:opacity-100 transition-opacity"
          : `${theme.cardBorder} ${theme.cardBgGradient} backdrop-blur-md ${theme.cardHover} ${theme.cardGlow}`
      }`}
    >
      {/* Top row: Championship + Status do Jogo (Ao vivo / Em breve / Encerrado) */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold text-muted-foreground truncate max-w-[170px]">
          {match.championship}
        </span>

        {/* Status Badge Dinâmico */}
        <div
          className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-black ${status.badgeStyle.bg} ${status.badgeStyle.border} ${status.badgeStyle.text}`}
        >
          {status.isLive && (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
          )}
          {status.isUpcoming && <Clock className="h-3 w-3" />}
          <span>{status.label}</span>
        </div>
      </div>

      {/* Main confrontation: Teams with official crests / circular initials and larger fonts */}
      <div className="space-y-1.5 py-0.5">
        {/* Team Home */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamBadge
              teamName={match.team_home}
              size="md"
              onClick={() => onOpenTeamDetails?.(match.team_home)}
            />
            <span
              onClick={(e) => {
                e.stopPropagation();
                onOpenTeamDetails?.(match.team_home);
              }}
              title={`Toque para ver informações de ${match.team_home}`}
              className={`text-[15px] sm:text-base font-bold tracking-tight truncate cursor-pointer hover:underline hover:text-primary transition ${
                homeFav
                  ? "text-amber-600 dark:text-amber-300 font-extrabold"
                  : status.isFinished
                  ? "text-muted-foreground"
                  : "text-foreground"
              }`}
            >
              {match.team_home}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {match.score_home != null && (
              <span className="flex h-6 min-w-[24px] px-2 items-center justify-center rounded-md bg-muted/90 text-foreground font-black text-xs sm:text-sm border border-border/80 shadow-sm">
                {match.score_home}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(match.team_home);
              }}
              className="p-1 text-muted-foreground hover:text-amber-400 transition"
              title={homeFav ? "Remover dos favoritos" : "Favoritar time"}
            >
              <Star
                className={`h-3.5 w-3.5 ${homeFav ? "fill-amber-400 text-amber-400" : "opacity-30 group-hover:opacity-100"}`}
              />
            </button>
          </div>
        </div>

        {/* Team Away */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamBadge
              teamName={match.team_away}
              size="md"
              onClick={() => onOpenTeamDetails?.(match.team_away)}
            />
            <span
              onClick={(e) => {
                e.stopPropagation();
                onOpenTeamDetails?.(match.team_away);
              }}
              title={`Toque para ver informações de ${match.team_away || 'A definir'}`}
              className={`text-[15px] sm:text-base font-bold tracking-tight truncate cursor-pointer hover:underline hover:text-primary transition ${
                awayFav
                  ? "text-amber-600 dark:text-amber-300 font-extrabold"
                  : status.isFinished
                  ? "text-muted-foreground"
                  : "text-foreground"
              }`}
            >
              {match.team_away || "A definir"}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {match.score_away != null && (
              <span className="flex h-6 min-w-[24px] px-2 items-center justify-center rounded-md bg-muted/90 text-foreground font-black text-xs sm:text-sm border border-border/80 shadow-sm">
                {match.score_away}
              </span>
            )}
            {match.team_away && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(match.team_away);
                }}
                className="p-1 text-muted-foreground hover:text-amber-400 transition"
                title={awayFav ? "Remover dos favoritos" : "Favoritar time"}
              >
                <Star
                  className={`h-3.5 w-3.5 ${awayFav ? "fill-amber-400 text-amber-400" : "opacity-30 group-hover:opacity-100"}`}
                />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* COMPACT BOTTOM ROW: Channels in uniform size, quick share & details chevron */}
      <div className="mt-2.5 pt-2 border-t border-border/40 flex items-center justify-between gap-2">
        {/* Uniform channel badges (exact same height and font size) */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {match.channels && match.channels.length > 0 ? (
            match.channels.map((ch, idx) => {
              const styles = getChannelBadgeStyles(ch.type);
              return (
                <div
                  key={`${ch.name}_${idx}`}
                  className={`inline-flex items-center justify-center h-6 px-2.5 rounded-md border text-[11px] font-black uppercase tracking-wider ${styles.bg} ${styles.border} ${styles.text}`}
                >
                  <ChannelLogo name={ch.name} className="h-3.5 w-auto" />
                </div>
              );
            })
          ) : (
            <span className="text-[11px] text-muted-foreground italic">A definir</span>
          )}
        </div>

        {/* Quick action buttons on card: Escalação, Alerta, WhatsApp, Calendar & Details indicator */}
        <div className="flex items-center gap-1 shrink-0">
          {onOpenLineup && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLineup();
              }}
              className="flex items-center gap-1 h-7 px-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 active:scale-95 transition cursor-pointer text-[10px] font-bold"
              title="Ver escalação do jogo"
            >
              <Users className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Escalação</span>
            </button>
          )}

          {onToggleMatchAlert && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMatchAlert();
              }}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95 cursor-pointer ${
                hasMatchAlert
                  ? 'bg-amber-400 text-amber-950 shadow-sm ring-1 ring-amber-300'
                  : 'bg-muted/80 text-muted-foreground hover:text-amber-500 hover:bg-muted'
              }`}
              title={
                hasMatchAlert
                  ? 'Alerta ativo para esta partida (clique para desativar)'
                  : 'Ativar alerta no celular para esta partida'
              }
            >
              <Bell className={`h-3.5 w-3.5 ${hasMatchAlert ? 'fill-current animate-pulse' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              shareSingleMatchOnWhatsApp(match);
            }}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
            title="Compartilhar no WhatsApp"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 fill-current" />
          </button>

          <a
            href={getGoogleCalendarUrl(match)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
            title="Salvar lembrete na agenda (Google Calendar)"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
          </a>

          <div className="flex items-center gap-0.5 text-muted-foreground group-hover:text-primary transition-colors pl-0.5">
            <span className="text-[10px] font-bold hidden sm:inline">Detalhes</span>
            <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// MATCH DETAILS FULL MODAL / PAGE
// ----------------------------------------------------------------------
function MatchDetailsModal({
  match,
  displayDate,
  onClose,
  isFavorite,
  onToggleFavorite,
  isLiked,
  likeCount,
  onToggleLike,
  hasMatchAlert = false,
  onToggleMatchAlert,
  onOpenLineup,
  onOpenTeamDetails,
}: {
  match: MatchItem;
  displayDate?: string;
  onClose: () => void;
  isFavorite: (team: string) => boolean;
  onToggleFavorite: (team: string) => void;
  isLiked: boolean;
  likeCount: number;
  onToggleLike: () => void;
  hasMatchAlert?: boolean;
  onToggleMatchAlert?: () => void;
  onOpenLineup?: () => void;
  onOpenTeamDetails?: (teamName: string) => void;
}) {
  const homeFav = isFavorite(match.team_home);
  const awayFav = isFavorite(match.team_away);
  const status = getMatchStatus(match);
  const calendarUrl = getGoogleCalendarUrl(match, displayDate);

  const [matchLineup, setMatchLineup] = useState<MatchLineupResult | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetchMatchLineup(match)
      .then((res) => {
        if (isMounted) setMatchLineup(res);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [match]);

  return (
    <ModalPortal onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-3 sm:p-4 backdrop-blur-md animate-in fade-in"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative my-auto w-full max-w-lg rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 overflow-hidden"
        >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-36 bg-[radial-gradient(ellipse_at_top,_oklch(0.78_0.22_145_/_0.25),_transparent_70%)] pointer-events-none" />

        {/* Modal Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-border/70 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-foreground uppercase tracking-wider">
                {match.championship}
              </p>
              <p className="text-[11px] text-muted-foreground">{displayDate}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-background/60 text-muted-foreground hover:text-foreground transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* HERO CONFRONTATION: Big Escudos & Team Names */}
        <div className="relative z-10 my-6 rounded-2xl bg-muted/40 border border-border/80 p-5 text-center shadow-inner">
          <div className="flex items-center justify-around gap-2">
            {/* Team Home */}
            <div className="flex-1 flex flex-col items-center">
              <div className="relative mb-2">
                <TeamBadge
                  teamName={match.team_home}
                  size="lg"
                  onClick={() => {
                    onClose();
                    onOpenTeamDetails?.(match.team_home);
                  }}
                />
                {homeFav && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 shadow">
                    <Star className="h-3 w-3 fill-amber-950 text-amber-950" />
                  </span>
                )}
              </div>
              <h4
                onClick={() => {
                  onClose();
                  onOpenTeamDetails?.(match.team_home);
                }}
                className="text-base sm:text-lg font-black text-foreground leading-tight cursor-pointer hover:underline hover:text-primary transition"
                title={`Toque para ver informações de ${match.team_home}`}
              >
                {match.team_home}
              </h4>
              <button
                type="button"
                onClick={() => onToggleFavorite(match.team_home)}
                className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                  homeFav
                    ? "bg-amber-400 text-amber-950"
                    : "bg-card text-muted-foreground border border-border hover:text-foreground"
                }`}
              >
                <Star className={`h-3 w-3 ${homeFav ? "fill-amber-950" : ""}`} />
                {homeFav ? "Favoritado" : "Favoritar"}
              </button>
            </div>

            {/* Status, Placar ou Horário */}
            <div className="flex flex-col items-center justify-center px-2">
              <div
                className={`rounded-full border px-3 py-1 text-xs font-black flex items-center gap-1.5 ${status.badgeStyle.bg} ${status.badgeStyle.border} ${status.badgeStyle.text}`}
              >
                {status.isLive && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                )}
                <span>{status.label}</span>
              </div>

              {/* Placar (ex.: 2 x 1) no lugar do VS para jogos ao vivo e encerrados com resultado */}
              {match.score_home != null && match.score_away != null ? (
                <div className="my-2 flex flex-col items-center">
                  <div className="px-5 py-2 rounded-2xl bg-card border-2 border-primary/40 shadow-lg">
                    <span className="text-3xl sm:text-4xl font-black text-foreground tracking-widest">
                      {match.score_home} x {match.score_away}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-semibold mt-1.5 flex items-center gap-1">
                    {status.isLive && (
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                      </span>
                    )}
                    <span>{status.isLive ? "Placar ao vivo" : status.isFinished ? "Placar final" : "Resultado"}</span>
                    <span>• Início: {match.time_br} (Brasília)</span>
                  </span>
                </div>
              ) : (
                <>
                  <span className="text-sm font-extrabold text-foreground mt-1">
                    {match.time_br}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                    Brasília
                  </span>
                  <span className="text-xs font-black text-muted-foreground/60 my-1">VS</span>
                </>
              )}
            </div>

            {/* Team Away */}
            <div className="flex-1 flex flex-col items-center">
              <div className="relative mb-2">
                <TeamBadge
                  teamName={match.team_away}
                  size="lg"
                  onClick={() => {
                    if (match.team_away) {
                      onClose();
                      onOpenTeamDetails?.(match.team_away);
                    }
                  }}
                />
                {awayFav && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 shadow">
                    <Star className="h-3 w-3 fill-amber-950 text-amber-950" />
                  </span>
                )}
              </div>
              <h4
                onClick={() => {
                  if (match.team_away) {
                    onClose();
                    onOpenTeamDetails?.(match.team_away);
                  }
                }}
                className="text-base sm:text-lg font-black text-foreground leading-tight cursor-pointer hover:underline hover:text-primary transition"
                title={`Toque para ver informações de ${match.team_away || 'A definir'}`}
              >
                {match.team_away || "A definir"}
              </h4>
              {match.team_away && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(match.team_away)}
                  className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                    awayFav
                      ? "bg-amber-400 text-amber-950"
                      : "bg-card text-muted-foreground border border-border hover:text-foreground"
                  }`}
                >
                  <Star className={`h-3 w-3 ${awayFav ? "fill-amber-950" : ""}`} />
                  {awayFav ? "Favoritado" : "Favoritar"}
                </button>
              )}
            </div>
          </div>

          {/* Autores dos Gols da Partida em Tempo Real */}
          {matchLineup?.goals && matchLineup.goals.length > 0 && (
            <div className="mt-4 pt-3 border-t border-border/60 text-left">
              <span className="text-[11px] font-black text-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <span>⚽</span>
                <span>Gols Marcados ({matchLineup.goals.length})</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {matchLineup.goals.map((g, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-1.5 px-2.5 rounded-xl bg-card border border-border/80 text-xs shadow-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                        {g.minute}
                      </span>
                      <span className="font-extrabold text-foreground truncate">
                        {g.player}
                      </span>
                      {g.isPenalty && (
                        <span className="text-[9px] px-1 bg-amber-500/20 text-amber-600 rounded">
                          Pênalti
                        </span>
                      )}
                      {g.isOwnGoal && (
                        <span className="text-[9px] px-1 bg-rose-500/20 text-rose-600 rounded">
                          Contra
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground truncate shrink-0 max-w-[90px]">
                      {g.teamName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Técnicos das Equipes */}
          {(matchLineup?.homeLineup?.coach || matchLineup?.awayLineup?.coach) && (
            <div className="mt-3 pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {matchLineup?.homeLineup?.coach && (
                <span>
                  Técnico {match.team_home}: <strong className="text-foreground">{matchLineup.homeLineup.coach}</strong>
                </span>
              )}
              {matchLineup?.awayLineup?.coach && (
                <span>
                  Técnico {match.team_away}: <strong className="text-foreground">{matchLineup.awayLineup.coach}</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* WHERE TO WATCH */}
        <div className="relative z-10 mb-5 rounded-2xl border border-border/80 bg-background/50 p-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <Tv className="h-3.5 w-3.5 text-primary" /> Onde Assistir ao Vivo
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {match.channels.map((ch, idx) => {
              const styles = getChannelBadgeStyles(ch.type);
              return (
                <div
                  key={`${ch.name}_modal_${idx}`}
                  className={`flex items-center justify-between rounded-xl border p-2.5 ${styles.bg} ${styles.border}`}
                >
                  <div className="flex items-center gap-2">
                    <ChannelLogo name={ch.name} className="h-4 w-auto" />
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider ${styles.text}`}>
                    {styles.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* LINHA INFERIOR: AÇÕES ALINHADAS (Curtir, Escalação, Alerta, Google Calendar, WhatsApp, Fechar) */}
        <div className="relative z-10 pt-3 border-t border-border/60 flex items-center justify-between gap-2 min-w-0">
          {/* Lado esquerdo: Ações rápidas */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* 1. Curtir: apenas ícone de coração com contador de curtidas */}
            <button
              type="button"
              onClick={onToggleLike}
              title={isLiked ? "Descurtir jogo" : "Curtir jogo"}
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 h-10 px-3 rounded-xl border text-xs font-bold transition cursor-pointer active:scale-95 ${
                isLiked
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400 shadow-sm"
                  : "bg-muted/40 border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
              aria-label={isLiked ? "Descurtir jogo" : "Curtir jogo"}
            >
              <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500 text-rose-500 scale-105" : ""}`} />
              <span className="font-extrabold">{likeCount > 0 ? likeCount : 'Curtir'}</span>
            </button>

            {/* 2. Escalação da partida */}
            {onOpenLineup && (
              <button
                type="button"
                onClick={onOpenLineup}
                title="Ver escalação oficial e provável da partida"
                className="inline-flex shrink-0 h-10 items-center justify-center gap-1.5 px-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 active:scale-95 transition cursor-pointer text-xs font-bold shadow-sm"
              >
                <Users className="h-4 w-4" />
                <span>Escalação</span>
              </button>
            )}

            {/* 3. Alerta Individual da Partida */}
            {onToggleMatchAlert && (
              <button
                type="button"
                onClick={onToggleMatchAlert}
                title={hasMatchAlert ? "Alerta individual ativo" : "Ativar alerta no celular para este jogo"}
                className={`inline-flex shrink-0 h-10 items-center justify-center gap-1.5 px-3 rounded-xl border text-xs font-bold transition cursor-pointer active:scale-95 shadow-sm ${
                  hasMatchAlert
                    ? "bg-amber-400 text-amber-950 border-amber-300 shadow-amber-400/20 ring-1 ring-amber-300"
                    : "border-border bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {hasMatchAlert ? (
                  <BellRing className="h-4 w-4 fill-current animate-pulse" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {hasMatchAlert ? "Alerta Ativo" : "Alerta do Jogo"}
                </span>
              </button>
            )}

            {/* 4. Lembrete na agenda (Google Calendar) */}
            <button
              type="button"
              onClick={() => window.open(calendarUrl, "_blank", "noopener,noreferrer")}
              title="Lembrete na agenda (Google Calendar)"
              className="inline-flex shrink-0 h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 hover:border-blue-500/50 hover:scale-105 active:scale-95 transition cursor-pointer shadow-sm"
              aria-label="Lembrete na agenda (Google Calendar)"
            >
              <CalendarPlus className="h-4 w-4" />
            </button>

            {/* 5. WhatsApp */}
            <button
              type="button"
              onClick={() => shareSingleMatchOnWhatsApp(match, displayDate)}
              title="Compartilhar no WhatsApp"
              className="inline-flex shrink-0 h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 hover:scale-105 active:scale-95 transition cursor-pointer shadow-sm"
              aria-label="Compartilhar no WhatsApp"
            >
              <WhatsAppIcon className="h-4 w-4 fill-current" />
            </button>
          </div>

          {/* Lado direito: Botão Fechar */}
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-border/70 bg-muted/30 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer active:scale-95 shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
