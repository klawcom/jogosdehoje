import { useState, useEffect } from 'react';
import {
  Users,
  X,
  Bell,
  BellRing,
  Clock,
  AlertCircle,
  ShieldCheck,
  Loader2,
  RefreshCw,
  MapPin,
  UserCheck,
  Flame,
  Award,
} from 'lucide-react';
import { MatchItem } from '../lib/types';
import { TeamBadge } from './team-badge';
import { ModalPortal } from './ui/modal-portal';
import { getMatchStatus } from '../lib/match-status';
import { fetchMatchLineup, MatchLineupResult, LineupPlayer } from '../lib/lineups';

interface LineupModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: MatchItem | null;
  displayDate?: string;
  hasMatchAlert: boolean;
  onToggleMatchAlert: () => void;
}

export function LineupModal({
  isOpen,
  onClose,
  match,
  displayDate,
  hasMatchAlert,
  onToggleMatchAlert,
}: LineupModalProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'away'>('home');
  const [lineupData, setLineupData] = useState<MatchLineupResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Carrega escalação da ESPN / Fontes oficiais ao abrir o modal
  useEffect(() => {
    setActiveTab('home');
    if (!isOpen || !match) {
      setLineupData(null);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    fetchMatchLineup(match)
      .then((res) => {
        if (!isMounted) return;
        setLineupData(res);
      })
      .catch((err) => {
        console.warn('Erro ao carregar escalações:', err);
        if (!isMounted) return;
        setLineupData(null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, match]);

  if (!isOpen || !match) return null;

  const status = getMatchStatus(match);
  const isStartedOrLive = status.isLive || status.isFinished;

  const activeLineup =
    activeTab === 'home' ? lineupData?.homeLineup : lineupData?.awayLineup;

  const hasConfirmedStarters =
    Boolean(activeLineup && activeLineup.starters && activeLineup.starters.length > 0);

  // Agrupamento dos titulares por setores do campo
  const goalkeepers = activeLineup?.starters.filter((p) => p.position === 'Goleiro') || [];
  const defenders = activeLineup?.starters.filter((p) => p.position === 'Defensor') || [];
  const midfielders = activeLineup?.starters.filter((p) => p.position === 'Meio-campo') || [];
  const forwards = activeLineup?.starters.filter((p) => p.position === 'Atacante') || [];
  const others = activeLineup?.starters.filter((p) => p.position === 'Jogador') || [];

  const handleManualRefresh = () => {
    if (isLoading || !match) return;
    setIsLoading(true);
    fetchMatchLineup(match)
      .then((res) => {
        setLineupData(res);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/80 p-3 sm:p-4 backdrop-blur-md animate-in fade-in"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="my-auto w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl border border-border bg-card shadow-2xl overflow-hidden ring-1 ring-border text-foreground"
        >
        {/* Modal Top Header */}
        <div className="relative px-5 py-4 border-b border-border bg-muted/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-500/20">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base sm:text-lg tracking-tight truncate">
                Escalação da Partida
              </h3>
              <p className="text-xs text-muted-foreground truncate">
                {match.team_home} x {match.team_away}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isLoading}
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer disabled:opacity-50"
              title="Atualizar escalação e gols"
              aria-label="Atualizar escalação e gols"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div
            className={`flex items-center justify-between gap-2 rounded-2xl p-3 border ${
              lineupData?.isOfficial
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : hasConfirmedStarters
                ? 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold min-w-0">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 text-emerald-500 animate-spin shrink-0" />
                  <span className="truncate">Consultando súmula oficial e escalações...</span>
                </>
              ) : lineupData?.isOfficial ? (
                <>
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="truncate">
                    Escalação Oficial Confirmada
                    {activeLineup?.formation ? ` • Formação: ${activeLineup.formation}` : ''}
                  </span>
                </>
              ) : hasConfirmedStarters ? (
                <>
                  <Award className="h-4 w-4 text-sky-500 shrink-0" />
                  <span className="truncate">
                    Escalação Provável & Elenco Confirmado
                    {activeLineup?.formation ? ` • Formação: ${activeLineup.formation}` : ''}
                  </span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="truncate">Aguardando Confirmação Oficial</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleMatchAlert}
              className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                hasMatchAlert
                  ? 'bg-amber-400 text-amber-950 shadow-sm'
                  : 'bg-card text-foreground border border-border hover:bg-muted'
              }`}
              title="Avisar no celular quando sair a escalação"
            >
              {hasMatchAlert ? (
                <>
                  <BellRing className="h-3.5 w-3.5 fill-current animate-pulse" />
                  <span>Alerta Ativo</span>
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  <span>Avisar Escalação</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4">
          {/* Seção de Gols da Partida (quando houver gols marcados) */}
          {lineupData?.goals && lineupData.goals.length > 0 && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-transparent border border-emerald-500/30 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-foreground flex items-center gap-1.5">
                  <span className="text-base">⚽</span>
                  <span>Gols da Partida ({lineupData.goals.length})</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase bg-emerald-500/15 px-2 py-0.5 rounded-full">
                  Ao Vivo / Placar
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {lineupData.goals.map((g, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-card/90 border border-border/80 shadow-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded shrink-0">
                        {g.minute}
                      </span>
                      <div className="min-w-0">
                        <span className="font-extrabold text-foreground block truncate">
                          {g.player}
                        </span>
                        {g.assist && (
                          <span className="text-[10px] text-muted-foreground block truncate">
                            Assist: {g.assist}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground shrink-0 max-w-[100px] truncate">
                      {g.teamName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seletor de Time (Abas Mandante x Visitante) */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-muted/60 border border-border">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-card text-foreground shadow-sm border border-border ring-1 ring-primary/20'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <TeamBadge teamName={match.team_home} size="sm" />
              <span className="truncate">{match.team_home}</span>
              {lineupData?.homeLineup?.formation && (
                <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                  {lineupData.homeLineup.formation}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('away')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'away'
                  ? 'bg-card text-foreground shadow-sm border border-border ring-1 ring-primary/20'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <TeamBadge teamName={match.team_away} size="sm" />
              <span className="truncate">{match.team_away || 'Visitante'}</span>
              {lineupData?.awayLineup?.formation && (
                <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                  {lineupData.awayLineup.formation}
                </span>
              )}
            </button>
          </div>

          {/* Card Principal de Escalação */}
          <div className="relative rounded-3xl border border-emerald-500/25 bg-gradient-to-b from-emerald-950/40 via-emerald-900/15 to-card p-4 sm:p-5 overflow-hidden">
            <div className="pitch-field-lines opacity-15 pointer-events-none" />

            {/* Cabeçalho do Clube Selecionado */}
            <div className="relative z-10 flex flex-col items-center text-center pb-4 border-b border-border/60">
              <TeamBadge
                teamName={activeTab === 'home' ? match.team_home : match.team_away}
                size="lg"
              />
              <h4 className="mt-2 text-base font-black text-foreground">
                {activeTab === 'home' ? match.team_home : match.team_away}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {match.championship} • {match.time_br} (Brasília)
                {activeLineup?.formation && (
                  <span className="ml-2 font-bold text-emerald-600 dark:text-emerald-400">
                    • Formação: {activeLineup.formation}
                  </span>
                )}
              </p>
            </div>

            {/* Técnico / Treinador em Destaque */}
            {activeLineup?.coach && (
              <div className="relative z-10 mt-3 flex items-center justify-between p-2.5 px-3.5 rounded-2xl bg-card/85 border border-border/80 text-xs shadow-xs">
                <span className="text-muted-foreground flex items-center gap-1.5 font-bold">
                  <Users className="h-4 w-4 text-primary" />
                  <span>Técnico / Treinador:</span>
                </span>
                <span className="font-black text-foreground bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-xl">
                  {activeLineup.coach}
                </span>
              </div>
            )}

            {/* Corpo: Carregando, Confirmado ou Aguardando */}
            <div className="relative z-10 pt-4">
              {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                  <Loader2 className="h-8 w-8 text-emerald-500 animate-spin" />
                  <p className="text-sm font-bold text-foreground">
                    Carregando escalações oficiais...
                  </p>
                  <p className="text-xs text-muted-foreground max-w-xs">
                    Consultando súmula e elencos da partida em tempo real.
                  </p>
                </div>
              ) : hasConfirmedStarters && activeLineup ? (
                <div className="space-y-4">
                  {/* Informação de Cabeçalho dos Titulares */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-foreground flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-emerald-500" />
                      <span>Titulares em Campo ({activeLineup.starters.length})</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        lineupData?.isOfficial
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                          : 'text-sky-600 dark:text-sky-400 bg-sky-500/15 border-sky-500/30'
                      }`}
                    >
                      {lineupData?.isOfficial ? 'Súmula Oficial' : 'Escalação Provável'}
                    </span>
                  </div>

                  {/* Setor: Goleiro */}
                  {goalkeepers.length > 0 && (
                    <PlayerSection title="🧤 Goleiro" players={goalkeepers} />
                  )}

                  {/* Setor: Defensores */}
                  {defenders.length > 0 && (
                    <PlayerSection title="🛡️ Defensores" players={defenders} />
                  )}

                  {/* Setor: Meio-Campistas */}
                  {midfielders.length > 0 && (
                    <PlayerSection title="⚙️ Meio-Campistas" players={midfielders} />
                  )}

                  {/* Setor: Atacantes */}
                  {forwards.length > 0 && (
                    <PlayerSection title="⚡ Atacantes" players={forwards} />
                  )}

                  {/* Outros / Genérico */}
                  {others.length > 0 && (
                    <PlayerSection title="⚽ Jogadores de Linha" players={others} />
                  )}

                  {/* Banco de Reservas */}
                  {activeLineup.bench.length > 0 && (
                    <div className="pt-3 border-t border-border/60">
                      <h5 className="text-xs font-extrabold text-foreground mb-2 flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Banco de Reservas ({activeLineup.bench.length})</span>
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {activeLineup.bench.map((player) => (
                          <div
                            key={player.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl bg-card/80 border border-border/70 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-mono font-extrabold text-muted-foreground">
                                #{player.jersey}
                              </span>
                              <span className="font-semibold text-foreground truncate">
                                {player.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {player.subbedIn && (
                                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                                  Entrou
                                </span>
                              )}
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {player.positionAbbr}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Detalhes da Partida: Local / Estádio / Árbitro */}
                  {(lineupData?.venue || lineupData?.referee) && (
                    <div className="pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
                      {lineupData.venue && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-primary" />
                          <span>Local: <strong>{lineupData.venue}</strong></span>
                        </span>
                      )}
                      {lineupData.referee && (
                        <span className="flex items-center gap-1">
                          <span>Árbitro: <strong>{lineupData.referee}</strong></span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* Estado quando a escalação oficial ainda não saiu e nenhum dado foi encontrado */
                <div className="space-y-3">
                  <div className="rounded-2xl bg-card/85 p-4 border border-border/80 text-left space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                      <span>Divulgação Oficial da Súmula</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Pelos regulamentos oficiais da CBF, FIFA, UEFA, CONMEBOL e ligas nacionais, as escalações oficiais com titulares e suplentes são protocoladas junto à arbitragem e publicadas cerca de <strong>45 a 60 minutos antes</strong> do apito inicial.
                    </p>
                    <div className="pt-1.5 border-t border-border/60">
                      <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        🔔 Ative o alerta desta partida para ser avisado no celular com o apito oficial assim que a escalação entrar no ar!
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-5 py-3 border-t border-border bg-muted/30 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onToggleMatchAlert}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              hasMatchAlert
                ? 'bg-amber-400 text-amber-950 shadow-sm'
                : 'border border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {hasMatchAlert ? (
              <>
                <BellRing className="h-4 w-4 fill-current" />
                <span>Alerta Ativado</span>
              </>
            ) : (
              <>
                <Bell className="h-4 w-4" />
                <span>Ativar Alerta do Jogo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-primary px-5 py-1.5 text-xs font-extrabold text-primary-foreground shadow hover:opacity-95 transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}

function PlayerSection({
  title,
  players,
}: {
  title: string;
  players: LineupPlayer[];
}) {
  return (
    <div className="space-y-1.5">
      <h6 className="text-[11px] font-bold text-muted-foreground tracking-wide uppercase">
        {title} ({players.length})
      </h6>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {players.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-card/90 border border-border/80 text-xs shadow-xs hover:border-emerald-500/40 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 font-mono text-xs font-black text-emerald-700 dark:text-emerald-300">
                {p.jersey}
              </span>
              <div className="min-w-0">
                <span className="font-bold text-foreground block truncate">
                  {p.name}
                </span>
                <span className="text-[10px] text-muted-foreground block truncate">
                  {p.positionDetail}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {p.goals && p.goals > 0 && (
                <span
                  title={`${p.goals} gol(s) marcado(s)`}
                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-1.5 py-0.5 rounded-md"
                >
                  ⚽ {p.goals > 1 ? `x${p.goals}` : ''}
                </span>
              )}

              {p.yellowCards && p.yellowCards > 0 && (
                <span
                  title="Cartão Amarelo"
                  className="inline-block w-2.5 h-3.5 bg-amber-400 rounded-xs border border-amber-600 shadow-xs"
                />
              )}

              {p.redCards && p.redCards > 0 && (
                <span
                  title="Cartão Vermelho"
                  className="inline-block w-2.5 h-3.5 bg-rose-600 rounded-xs border border-rose-800 shadow-xs"
                />
              )}

              {p.subbedOut && (
                <span
                  title="Substituído durante a partida"
                  className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/20"
                >
                  Sub
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
