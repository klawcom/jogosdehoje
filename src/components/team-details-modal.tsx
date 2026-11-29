import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Star,
  Heart,
  Share2,
  Calendar,
  Clock,
  Trophy,
  MapPin,
  Shield,
  Tv,
  Bell,
  BellRing,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Flame,
  Award,
} from 'lucide-react';
import { MatchItem, StandingRow, StandingZone } from '../lib/types';
import { TeamBadge } from './team-badge';
import { ModalPortal } from './ui/modal-portal';
import { getClubInfo } from '../lib/world-teams';
import { useLikes } from '../lib/likes';
import { fetchBrasileiraoStandings } from '../lib/standings';
import { getChannelBadgeStyles } from '../lib/channel-helper';
import { ChannelLogo } from '../lib/channel-logos';
import { getMatchStatus } from '../lib/match-status';
import { WhatsAppIcon } from './icons/whatsapp-icon';
import { shareSingleMatchOnWhatsApp } from '../lib/whatsapp';

interface TeamDetailsModalProps {
  isOpen: boolean;
  teamName: string | null;
  onClose: () => void;
  allMatches?: MatchItem[];
  isFavorite: (team: string) => boolean;
  onToggleFavorite: (team: string) => void;
  isMatchAlertActive?: (matchId: string) => boolean;
  onToggleMatchAlert?: (matchId: string) => void;
  onOpenMatchDetails?: (match: MatchItem) => void;
  initialStanding?: StandingRow | null;
}

const ZONE_BADGES: Record<
  StandingZone,
  { label: string; bg: string; text: string; border: string }
> = {
  libertadores: {
    label: 'Libertadores (G-4)',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-500 dark:text-emerald-400',
    border: 'border-emerald-500/40',
  },
  'pre-libertadores': {
    label: 'Pré-Libertadores (G-6)',
    bg: 'bg-teal-500/15',
    text: 'text-teal-500 dark:text-teal-400',
    border: 'border-teal-500/40',
  },
  'sul-americana': {
    label: 'Copa Sul-Americana',
    bg: 'bg-blue-500/15',
    text: 'text-blue-500 dark:text-blue-400',
    border: 'border-blue-500/40',
  },
  rebaixamento: {
    label: 'Zona de Rebaixamento (Z-4)',
    bg: 'bg-rose-500/15',
    text: 'text-rose-500 dark:text-rose-400',
    border: 'border-rose-500/40',
  },
  none: {
    label: 'Meio de Tabela',
    bg: 'bg-muted/60',
    text: 'text-muted-foreground',
    border: 'border-border/60',
  },
};

export function TeamDetailsModal({
  isOpen,
  teamName,
  onClose,
  allMatches = [],
  isFavorite,
  onToggleFavorite,
  isMatchAlertActive,
  onToggleMatchAlert,
  onOpenMatchDetails,
  initialStanding = null,
}: TeamDetailsModalProps) {
  const [standing, setStanding] = useState<StandingRow | null>(initialStanding);
  const [isLoadingStanding, setIsLoadingStanding] = useState(false);

  const { isTeamLiked, getTeamLikeCount, toggleTeamLike } = useLikes();

  // Busca dados de classificação se ainda não fornecidos
  useEffect(() => {
    if (!teamName) {
      setStanding(null);
      return;
    }

    if (initialStanding) {
      setStanding(initialStanding);
      return;
    }

    setStanding(null);
    let isMounted = true;
    setIsLoadingStanding(true);

    fetchBrasileiraoStandings()
      .then((res) => {
        if (!isMounted) return;
        if (res && res.entries && res.entries.length > 0) {
          const clean = teamName.toLowerCase().trim();
          const found = res.entries.find((entry) => {
            const entryName = entry.teamName.toLowerCase().trim();
            return (
              entryName === clean ||
              entryName.includes(clean) ||
              clean.includes(entryName)
            );
          });
          if (found) {
            setStanding(found);
          } else {
            setStanding(null);
          }
        }
      })
      .catch(() => {
        if (isMounted) setStanding(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingStanding(false);
      });

    return () => {
      isMounted = false;
    };
  }, [teamName, initialStanding]);

  // Informações institucionais do clube
  const clubInfo = useMemo(() => {
    return getClubInfo(teamName || '');
  }, [teamName]);

  // Próximos jogos do time
  const upcomingMatches = useMemo(() => {
    if (!teamName) return [];
    const clean = teamName.toLowerCase().trim();
    return allMatches.filter((m) => {
      const home = m.team_home.toLowerCase().trim();
      const away = m.team_away.toLowerCase().trim();
      return (
        home === clean ||
        away === clean ||
        home.includes(clean) ||
        away.includes(clean)
      );
    });
  }, [teamName, allMatches]);

  if (!isOpen || !teamName) return null;

  const isFav = isFavorite(teamName);
  const isLiked = isTeamLiked(teamName);
  const likeCount = getTeamLikeCount(teamName);

  const handleShareTeam = () => {
    if (typeof window === 'undefined') return;
    const text = encodeURIComponent(
      `Confira os jogos e a posição de ${teamName} no Jogos ao Vivo: ${window.location.origin}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/85 p-3 sm:p-4 backdrop-blur-md animate-in fade-in"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="my-auto w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl border border-border bg-card shadow-2xl overflow-hidden ring-1 ring-border text-foreground animate-in zoom-in-95"
        >
        {/* TOP HERO HEADER */}
        <div className="relative px-5 pt-5 pb-4 border-b border-border bg-gradient-to-b from-primary/10 via-card to-card shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative">
                <TeamBadge teamName={teamName} size="lg" />
                {isFav && (
                  <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-md">
                    <Star className="h-3.5 w-3.5 fill-current" />
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">
                    {clubInfo.primaryLeague}
                  </span>
                  {standing && (
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        ZONE_BADGES[standing.zone]?.bg || 'bg-muted'
                      } ${ZONE_BADGES[standing.zone]?.text || 'text-foreground'} ${
                        ZONE_BADGES[standing.zone]?.border || 'border-border'
                      }`}
                    >
                      {standing.rank}º Lugar ({standing.points} pts)
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight truncate mt-1">
                  {clubInfo.shortName || teamName}
                </h3>
                <p className="text-xs text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
                  <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span>{clubInfo.stadium} • {clubInfo.city}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer shrink-0"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* ACTION BUTTONS STRIP */}
          <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-border/60">
            {/* Favoritar */}
            <button
              type="button"
              onClick={() => onToggleFavorite(teamName)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95 shadow-sm ${
                isFav
                  ? 'bg-amber-400 text-amber-950 border border-amber-300 shadow-amber-400/20'
                  : 'bg-background/80 border border-border text-foreground hover:bg-background'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'Favoritado' : 'Favoritar'}</span>
            </button>

            {/* Curtir */}
            <button
              type="button"
              onClick={() => toggleTeamLike(teamName)}
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-bold transition cursor-pointer active:scale-95 shadow-sm ${
                isLiked
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400'
                  : 'bg-background/80 border-border text-foreground hover:bg-background'
              }`}
              title={isLiked ? 'Descurtir time' : 'Curtir time'}
            >
              <Heart
                className={`h-4 w-4 ${isLiked ? 'fill-rose-500 text-rose-500 scale-105' : ''}`}
              />
              <span className="font-extrabold">{likeCount > 0 ? likeCount : 'Curtir'}</span>
            </button>

            {/* Compartilhar */}
            <button
              type="button"
              onClick={handleShareTeam}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 active:scale-95 transition cursor-pointer text-xs font-bold shadow-sm"
              title="Compartilhar no WhatsApp"
            >
              <WhatsAppIcon className="h-4 w-4 fill-current" />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* 1. CLASSIFICAÇÃO NO CAMPEONATO */}
          {standing ? (
            <section className="rounded-2xl border border-border bg-card/60 p-3.5 sm:p-4 backdrop-blur-sm shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
                    <Trophy className="h-3.5 w-3.5" />
                  </span>
                  <h4 className="text-xs sm:text-sm font-extrabold text-foreground uppercase tracking-wide">
                    Posição no Campeonato
                  </h4>
                </div>

                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                    ZONE_BADGES[standing.zone]?.bg
                  } ${ZONE_BADGES[standing.zone]?.text} ${
                    ZONE_BADGES[standing.zone]?.border
                  }`}
                >
                  {ZONE_BADGES[standing.zone]?.label}
                </span>
              </div>

              {/* Tabela de Estatísticas do Time */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Posição
                  </span>
                  <span className="text-base sm:text-lg font-black text-primary">
                    {standing.rank}º
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Pontos
                  </span>
                  <span className="text-base sm:text-lg font-black text-foreground">
                    {standing.points}
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Jogos
                  </span>
                  <span className="text-base sm:text-lg font-bold text-foreground">
                    {standing.gamesPlayed}
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Vitórias
                  </span>
                  <span className="text-base sm:text-lg font-bold text-emerald-500">
                    {standing.wins}
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Empates
                  </span>
                  <span className="text-base sm:text-lg font-bold text-amber-500">
                    {standing.draws}
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Derrotas
                  </span>
                  <span className="text-base sm:text-lg font-bold text-rose-500">
                    {standing.losses}
                  </span>
                </div>

                <div className="rounded-xl bg-background/80 border border-border p-2 col-span-4 sm:col-span-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Saldo (SG)
                  </span>
                  <span
                    className={`text-base sm:text-lg font-bold ${
                      standing.goalDifference > 0
                        ? 'text-emerald-500'
                        : standing.goalDifference < 0
                        ? 'text-rose-500'
                        : 'text-foreground'
                    }`}
                  >
                    {standing.goalDifference > 0 ? `+${standing.goalDifference}` : standing.goalDifference}
                  </span>
                </div>
              </div>

              {/* Botão para ver tabela completa */}
              <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Aproveitamento: <strong className="text-foreground">{standing.winPercentage}%</strong>
                </span>
                <a
                  href="/brasileirao"
                  className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                >
                  <span>Ver tabela completa</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-border bg-card/60 p-3.5 backdrop-blur-sm shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">
                    Competição Oficial
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {clubInfo.primaryLeague} • {clubInfo.city}
                  </p>
                </div>
              </div>
              <a
                href="/brasileirao"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Tabela Geral</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            </section>
          )}

          {/* 2. PRÓXIMOS JOGOS DO TIME */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-500">
                  <Clock className="h-3.5 w-3.5" />
                </span>
                <h4 className="text-xs sm:text-sm font-extrabold text-foreground uppercase tracking-wide">
                  Próximos Jogos de {clubInfo.shortName || teamName}
                </h4>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                {upcomingMatches.length} {upcomingMatches.length === 1 ? 'partida' : 'partidas'}
              </span>
            </div>

            {upcomingMatches.length > 0 ? (
              <div className="space-y-2.5">
                {upcomingMatches.map((match) => {
                  const status = getMatchStatus(match);
                  const isHome = match.team_home.toLowerCase().includes(teamName.toLowerCase());
                  const rivalName = isHome ? match.team_away : match.team_home;
                  const hasAlert = isMatchAlertActive ? isMatchAlertActive(match.id) : false;

                  return (
                    <div
                      key={match.id}
                      onClick={() => onOpenMatchDetails && onOpenMatchDetails(match)}
                      className="group rounded-2xl border border-border bg-card/90 p-3 hover:border-primary/50 transition cursor-pointer shadow-sm"
                    >
                      {/* Top: Campeonato + Status */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-semibold text-muted-foreground truncate">
                          {match.championship}
                        </span>
                        <div
                          className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-black ${status.badgeStyle.bg} ${status.badgeStyle.border} ${status.badgeStyle.text}`}
                        >
                          {status.isLive && (
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                            </span>
                          )}
                          <span>{status.label}</span>
                        </div>
                      </div>

                      {/* Confronto */}
                      <div className="flex items-center justify-between gap-3 py-1">
                        {/* Mandante */}
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <TeamBadge teamName={match.team_home} size="sm" />
                          <span
                            className={`text-xs sm:text-sm font-bold truncate ${
                              isHome ? 'text-primary font-black' : 'text-foreground'
                            }`}
                          >
                            {match.team_home}
                          </span>
                        </div>

                        {/* Placar ou Horário */}
                        <div className="text-center px-2 shrink-0">
                          {match.score_home != null && match.score_away != null ? (
                            <span className="text-sm font-black text-foreground bg-muted/80 px-2 py-0.5 rounded-md border border-border">
                              {match.score_home} x {match.score_away}
                            </span>
                          ) : (
                            <div className="flex flex-col items-center">
                              <span className="text-xs font-black text-foreground">
                                {match.time_br}
                              </span>
                              <span className="text-[9px] uppercase font-bold text-muted-foreground">
                                {match.date ? match.date.split('-').slice(1).reverse().join('/') : 'Brasília'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Visitante */}
                        <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                          <span
                            className={`text-xs sm:text-sm font-bold truncate ${
                              !isHome ? 'text-primary font-black' : 'text-foreground'
                            }`}
                          >
                            {match.team_away}
                          </span>
                          <TeamBadge teamName={match.team_away} size="sm" />
                        </div>
                      </div>

                      {/* Transmissão e Ações Rápidas */}
                      <div className="mt-2.5 pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
                          {match.channels && match.channels.length > 0 ? (
                            match.channels.map((ch, idx) => {
                              const badgeStyle = getChannelBadgeStyles(ch.type);
                              return (
                                <div
                                  key={`${ch.name}_${idx}`}
                                  className={`inline-flex items-center justify-center h-5 px-2 rounded border text-[10px] font-black uppercase ${badgeStyle.bg} ${badgeStyle.border} ${badgeStyle.text}`}
                                >
                                  <ChannelLogo name={ch.name} className="h-3 w-auto" />
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-[10px] text-muted-foreground italic">
                              A definir
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onToggleMatchAlert && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleMatchAlert(match.id);
                              }}
                              className={`flex h-6 w-6 items-center justify-center rounded-lg transition active:scale-95 cursor-pointer ${
                                hasAlert
                                  ? 'bg-amber-400 text-amber-950'
                                  : 'bg-muted/80 text-muted-foreground hover:text-amber-500'
                              }`}
                              title={hasAlert ? 'Alerta ativo' : 'Ativar alerta da partida'}
                            >
                              <Bell className="h-3 w-3" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              shareSingleMatchOnWhatsApp(match);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 active:scale-95 transition cursor-pointer"
                            title="Compartilhar no WhatsApp"
                          >
                            <WhatsAppIcon className="h-3 w-3 fill-current" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center">
                <Clock className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
                <p className="text-xs font-bold text-foreground">
                  Nenhum jogo confirmado na grade dos próximos dias
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs mx-auto">
                  Ative o alerta de {teamName} para receber uma notificação no celular assim que a partida for confirmada na TV!
                </p>
                {!isFav && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(teamName)}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-amber-950 text-xs font-bold hover:scale-105 active:scale-95 transition cursor-pointer shadow-sm"
                  >
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span>Ativar Alerta de {teamName}</span>
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* BOTTOM FOOTER */}
        <div className="px-5 py-3 border-t border-border bg-muted/30 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-muted-foreground">
            Jogos ao Vivo • Futebol em Tempo Real
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
