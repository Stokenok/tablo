import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  Database,
  Plus,
  Settings,
  Trophy,
} from 'lucide-react';
import type {
  AppData,
  Match,
  PermanentTeam,
  Player,
  SportPreset,
  ThemeMode,
  Tournament,
  TournamentTeam,
} from './types';
import {
  addTeamToTournament,
  generateNextRound,
  removeMatchFromTournament,
  removeTeamFromTournament,
} from './domain/scheduler';
import { formatDefaultTournamentTitle } from './domain/presets';
import {
  loadFromIndexedDB,
  loadLocalSync,
  makeUid,
  saveToIndexedDB,
} from './storage/db';
import { TournamentsView } from './components/TournamentsView';
import { ArchiveView } from './components/ArchiveView';
import { StatsView } from './components/StatsView';
import { DatabaseView } from './components/DatabaseView';
import { SettingsView } from './components/SettingsView';
import {
  TournamentCreateModal,
  type CreateTournamentInput,
} from './components/TournamentCreateModal';
import { RosterEditorModal } from './components/RosterEditorModal';
import { AddTeamModal, type AddTeamInput } from './components/AddTeamModal';
import { ShareModal, type SharePayload } from './components/ShareModal';
import { ConfirmDialog } from './components/ConfirmDialog';

type NavSection = 'tournaments' | 'archive' | 'stats' | 'database' | 'settings';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  destructive: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => loadLocalSync());
  const [section, setSection] = useState<NavSection>('tournaments');
  const [createOpen, setCreateOpen] = useState(false);
  const [addTeamOpen, setAddTeamOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterTeamId, setRosterTeamId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null
  );

  // Hydrate from IndexedDB if newer/available
  useEffect(() => {
    let mounted = true;
    loadFromIndexedDB().then((idbData) => {
      if (mounted && idbData) {
        setAppData(idbData);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist changes to IndexedDB + localStorage
  useEffect(() => {
    void saveToIndexedDB(appData);
  }, [appData]);

  // Apply light/dark theme on <html>
  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const root = document.documentElement;
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };

    applyTheme(appData.settings.theme);

    if (appData.settings.theme === 'system' && typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyTheme('system');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [appData.settings.theme]);

  const activeTournament = useMemo(
    () =>
      appData.tournaments.find((t) => t.id === appData.activeTournamentId) ??
      appData.tournaments[0] ??
      null,
    [appData.tournaments, appData.activeTournamentId]
  );

  const lastTournament = appData.tournaments[0] ?? null;

  const handleCreateTournament = (input: CreateTournamentInput) => {
    const newPermanentTeams: PermanentTeam[] = [...appData.permanentTeams];
    const tournamentTeams: TournamentTeam[] = input.teams.map((draft, idx) => {
      if (draft.mode === 'permanent') {
        const perm = newPermanentTeams.find(
          (pt) => pt.id === draft.permanentTeamId
        );
        return {
          id: makeUid(`tt-${idx + 1}`),
          name: perm?.name ?? `Команда ${idx + 1}`,
          permanentTeamId: perm?.id,
          members: draft.members,
        };
      }
      const cleanName = draft.customName.trim();
      let permId: string | undefined;
      if (draft.saveToPermanent) {
        const existing = newPermanentTeams.find(
          (pt) => pt.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) {
          permId = existing.id;
        } else {
          const created: PermanentTeam = {
            id: makeUid('pt'),
            name: cleanName,
            createdAt: new Date().toISOString(),
          };
          newPermanentTeams.push(created);
          permId = created.id;
        }
      }
      return {
        id: makeUid(`tt-${idx + 1}`),
        name: cleanName,
        permanentTeamId: permId,
        members: draft.members,
      };
    });

    const round1 = generateNextRound(tournamentTeams, [], () => makeUid('m'));
    const newTournament: Tournament = {
      id: makeUid('tour'),
      title: input.title,
      createdAt: new Date().toISOString(),
      sportPresetId: input.sportPresetId,
      sportName: input.sportName,
      winPoints: input.winPoints,
      drawPoints: input.drawPoints,
      lossPoints: input.lossPoints,
      tiebreaker: input.tiebreaker,
      teams: tournamentTeams,
      rounds: [round1],
      status: 'active',
    };

    setAppData((prev) => ({
      ...prev,
      permanentTeams: newPermanentTeams,
      tournaments: [newTournament, ...prev.tournaments],
      activeTournamentId: newTournament.id,
    }));
    setCreateOpen(false);
    setSection('tournaments');
  };

  const handleRepeatLastDirect = () => {
    if (!lastTournament) {
      setCreateOpen(true);
      return;
    }
    const clonedTeams: TournamentTeam[] = lastTournament.teams.map((t, idx) => ({
      id: makeUid(`tt-${idx + 1}`),
      name: t.name,
      permanentTeamId: t.permanentTeamId,
      members: t.members.map((m) => ({
        ...m,
        fromMatchNumber: 1,
        toMatchNumber: null,
      })),
    }));
    const round1 = generateNextRound(clonedTeams, [], () => makeUid('m'));
    const cloned: Tournament = {
      id: makeUid('tour'),
      title: formatDefaultTournamentTitle(lastTournament.sportName),
      createdAt: new Date().toISOString(),
      sportPresetId: lastTournament.sportPresetId,
      sportName: lastTournament.sportName,
      winPoints: lastTournament.winPoints,
      drawPoints: lastTournament.drawPoints,
      lossPoints: lastTournament.lossPoints,
      tiebreaker: lastTournament.tiebreaker,
      teams: clonedTeams,
      rounds: [round1],
      status: 'active',
    };

    setAppData((prev) => ({
      ...prev,
      tournaments: [cloned, ...prev.tournaments],
      activeTournamentId: cloned.id,
    }));
    setSection('tournaments');
  };

  const handleAddRound = (tournamentId: string) => {
    setAppData((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) => {
        if (t.id !== tournamentId) return t;
        const nextRound = generateNextRound(t.teams, t.rounds, () =>
          makeUid('m')
        );
        return { ...t, rounds: [...t.rounds, nextRound] };
      }),
    }));
  };

  const handleRequestDeleteLastRound = (tournamentId: string) => {
    const t = appData.tournaments.find((item) => item.id === tournamentId);
    if (!t || t.rounds.length <= 1) return;
    const lastNum = t.rounds[t.rounds.length - 1].roundNumber;
    setPendingConfirm({
      title: `Видалити Тур ${lastNum}?`,
      message: `Останній тур і всі введені в ньому результати матчів буде видалено. Дані попередніх турів збережуться.`,
      confirmLabel: 'Видалити тур',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          tournaments: prev.tournaments.map((item) =>
            item.id === tournamentId && item.rounds.length > 1
              ? { ...item, rounds: item.rounds.slice(0, -1) }
              : item
          ),
        }));
        setPendingConfirm(null);
      },
    });
  };

  const handleRequestDeleteMatch = (tournamentId: string, match: Match) => {
    const t = appData.tournaments.find((item) => item.id === tournamentId);
    if (!t) return;
    const homeName =
      t.teams.find((tm) => tm.id === match.homeTeamId)?.name ?? 'Команда 1';
    const awayName =
      t.teams.find((tm) => tm.id === match.awayTeamId)?.name ?? 'Команда 2';
    setPendingConfirm({
      title: `Видалити матч #${match.matchNumber}?`,
      message: `Матч «${homeName} — ${awayName}» буде видалено, а турнірна таблиця й нумерація матчів перерахуються автоматично.`,
      confirmLabel: 'Видалити матч',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          tournaments: prev.tournaments.map((item) =>
            item.id === tournamentId
              ? removeMatchFromTournament(item, match.id)
              : item
          ),
        }));
        setPendingConfirm(null);
      },
    });
  };

  const handleRequestRemoveTeam = (team: TournamentTeam) => {
    if (!activeTournament || activeTournament.teams.length <= 2) return;
    const targetTournamentId = activeTournament.id;
    setPendingConfirm({
      title: `Зняти команду «${team.name}»?`,
      message: `Усі матчі команди «${team.name}» у цьому турнірі буде видалено, а турнірна таблиця й розклад автоматично перерахуються вже без неї.`,
      confirmLabel: 'Зняти команду',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          tournaments: prev.tournaments.map((item) =>
            item.id === targetTournamentId
              ? removeTeamFromTournament(item, team.id, () => makeUid('m'))
              : item
          ),
        }));
        setRosterOpen(false);
        setRosterTeamId(null);
        setPendingConfirm(null);
      },
    });
  };

  const handleUpdateMatchScore = (
    tournamentId: string,
    matchId: string,
    homeScore: number | null,
    awayScore: number | null
  ) => {
    setAppData((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) => {
        if (t.id !== tournamentId) return t;
        return {
          ...t,
          rounds: t.rounds.map((r) => ({
            ...r,
            matches: r.matches.map((m) =>
              m.id === matchId ? { ...m, homeScore, awayScore } : m
            ),
          })),
        };
      }),
    }));
  };

  const handleToggleTournamentStatus = (tournamentId: string) => {
    setAppData((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) =>
        t.id === tournamentId
          ? { ...t, status: t.status === 'active' ? 'completed' : 'active' }
          : t
      ),
    }));
  };

  const handleRenameTournament = (tournamentId: string, newTitle: string) => {
    const clean = newTitle.trim();
    if (!clean) return;
    setAppData((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) =>
        t.id === tournamentId ? { ...t, title: clean } : t
      ),
    }));
  };

  const handleAddTeamToTournament = (input: AddTeamInput) => {
    if (!activeTournament) return;
    const targetTournamentId = activeTournament.id;
    const newPermanentTeams: PermanentTeam[] = [...appData.permanentTeams];
    let teamName = input.customName.trim();
    let permId: string | undefined;

    if (input.mode === 'permanent') {
      const found = newPermanentTeams.find(
        (pt) => pt.id === input.permanentTeamId
      );
      if (found) {
        teamName = found.name;
        permId = found.id;
      }
    } else if (input.saveToPermanent && teamName) {
      const existing = newPermanentTeams.find(
        (pt) => pt.name.trim().toLowerCase() === teamName.toLowerCase()
      );
      if (existing) {
        permId = existing.id;
      } else {
        const created: PermanentTeam = {
          id: makeUid('pt'),
          name: teamName,
          createdAt: new Date().toISOString(),
        };
        newPermanentTeams.push(created);
        permId = created.id;
      }
    }

    if (!teamName) return;

    const newTeam: TournamentTeam = {
      id: makeUid(`tt-${activeTournament.teams.length + 1}`),
      name: teamName,
      permanentTeamId: permId,
      members: [],
    };

    setAppData((prev) => ({
      ...prev,
      permanentTeams: newPermanentTeams,
      tournaments: prev.tournaments.map((t) =>
        t.id === targetTournamentId
          ? addTeamToTournament(t, newTeam, () => makeUid('m'))
          : t
      ),
    }));

    setAddTeamOpen(false);
    if (rosterOpen) {
      setRosterTeamId(newTeam.id);
    }
  };

  const handleRequestDeleteTournament = (tournament: Tournament) => {
    setPendingConfirm({
      title: 'Видалити турнір?',
      message: `Турнір «${tournament.title}» та всі його матчі буде остаточно видалено з локальної історії.`,
      confirmLabel: 'Видалити',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => {
          const remaining = prev.tournaments.filter(
            (item) => item.id !== tournament.id
          );
          const nextActive =
            prev.activeTournamentId === tournament.id
              ? remaining[0]?.id ?? null
              : prev.activeTournamentId;
          return {
            ...prev,
            tournaments: remaining,
            activeTournamentId: nextActive,
          };
        });
        setPendingConfirm(null);
      },
    });
  };

  const handleUpdateTournamentTeams = (teams: TournamentTeam[]) => {
    if (!activeTournament) return;
    setAppData((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) =>
        t.id === activeTournament.id ? { ...t, teams } : t
      ),
    }));
  };

  const handleQuickCreatePlayer = (name: string, saveToDb: boolean): Player => {
    const newPlayer: Player = {
      id: makeUid('pl'),
      name,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    if (saveToDb) {
      setAppData((prev) => ({
        ...prev,
        players: [...prev.players, newPlayer],
      }));
    }
    return newPlayer;
  };

  const handleRenamePlayer = (playerId: string, newName: string) => {
    setAppData((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, name: newName } : p
      ),
      tournaments: prev.tournaments.map((t) => ({
        ...t,
        teams: t.teams.map((tm) => ({
          ...tm,
          members: tm.members.map((m) =>
            m.playerId === playerId ? { ...m, playerName: newName } : m
          ),
        })),
      })),
    }));
  };

  // Database handlers
  const handleAddPlayer = (name: string, note: string) => {
    const player: Player = {
      id: makeUid('pl'),
      name,
      note: note || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({ ...prev, players: [...prev.players, player] }));
  };

  const handleUpdatePlayer = (id: string, patch: Partial<Player>) => {
    setAppData((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleRequestDeletePlayer = (player: Player) => {
    setPendingConfirm({
      title: 'Видалити гравця з бази?',
      message: `Профіль «${player.name}» буде видалено з бази. Статистика вже зіграних матчів залишиться під його іменем.`,
      confirmLabel: 'Видалити',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          players: prev.players.filter((p) => p.id !== player.id),
        }));
        setPendingConfirm(null);
      },
    });
  };

  const handleAddPermanentTeam = (name: string) => {
    const team: PermanentTeam = {
      id: makeUid('pt'),
      name,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      permanentTeams: [...prev.permanentTeams, team],
    }));
  };

  const handleUpdatePermanentTeam = (id: string, name: string) => {
    setAppData((prev) => ({
      ...prev,
      permanentTeams: prev.permanentTeams.map((t) =>
        t.id === id ? { ...t, name } : t
      ),
    }));
  };

  const handleRequestDeletePermanentTeam = (team: PermanentTeam) => {
    setPendingConfirm({
      title: 'Видалити постійну команду?',
      message: `Команда «${team.name}» буде видалена зі списку постійних команд. Минулі турніри залишаться незмінними.`,
      confirmLabel: 'Видалити',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          permanentTeams: prev.permanentTeams.filter((t) => t.id !== team.id),
        }));
        setPendingConfirm(null);
      },
    });
  };

  const handleSavePreset = (
    input: Omit<SportPreset, 'id'> & { id?: string }
  ) => {
    setAppData((prev) => {
      if (input.id) {
        return {
          ...prev,
          presets: prev.presets.map((p) =>
            p.id === input.id ? { ...p, ...input } : p
          ),
        };
      }
      const created: SportPreset = {
        ...input,
        id: makeUid('preset'),
        isBuiltIn: false,
      };
      return { ...prev, presets: [...prev.presets, created] };
    });
  };

  const handleRequestDeletePreset = (preset: SportPreset) => {
    setPendingConfirm({
      title: 'Видалити шаблон виду спорту?',
      message: `Шаблон «${preset.name}» буде видалено.`,
      confirmLabel: 'Видалити',
      destructive: true,
      onConfirm: () => {
        setAppData((prev) => ({
          ...prev,
          presets: prev.presets.filter((p) => p.id !== preset.id),
        }));
        setPendingConfirm(null);
      },
    });
  };

  const handleRequestRestoreData = (newData: AppData, sourceLabel: string) => {
    setPendingConfirm({
      title: 'Відновити дані з бекапу?',
      message: `Усі поточні локальні дані (турніри, гравці, команди та налаштування) будуть замінені даними з ${sourceLabel}. Цю дію неможливо скасувати.`,
      confirmLabel: 'Замінити та відновити',
      destructive: true,
      onConfirm: () => {
        setAppData(newData);
        setPendingConfirm(null);
      },
    });
  };

  const navItems: Array<{
    id: NavSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'tournaments', label: 'Турніри', Icon: Trophy },
    { id: 'archive', label: 'Архів', Icon: Archive },
    { id: 'stats', label: 'Статистика', Icon: BarChart3 },
    { id: 'database', label: 'База', Icon: Database },
    { id: 'settings', label: 'Налаштування', Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-8">
      {/* Desktop & Mobile Top Navigation (3-zone contract on desktop, compact 52px bar on mobile) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-[54px] md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setSection('tournaments')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            ТАБЛО
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Головна навігація"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map(({ id, label }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-[40px] md:min-h-[42px] px-3.5 sm:px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Новий турнір</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8">
        {section === 'tournaments' && (
          <TournamentsView
            tournaments={appData.tournaments}
            players={appData.players}
            activeTournamentId={appData.activeTournamentId}
            onSelectTournament={(id) =>
              setAppData((prev) => ({ ...prev, activeTournamentId: id }))
            }
            onOpenCreate={() => setCreateOpen(true)}
            onRepeatLast={handleRepeatLastDirect}
            onOpenRoster={(teamId) => {
              setRosterTeamId(teamId ?? null);
              setRosterOpen(true);
            }}
            onOpenAddTeam={() => setAddTeamOpen(true)}
            onRenameTournament={handleRenameTournament}
            onAddRound={handleAddRound}
            onRequestDeleteLastRound={handleRequestDeleteLastRound}
            onRequestDeleteMatch={handleRequestDeleteMatch}
            onUpdateMatchScore={handleUpdateMatchScore}
            onToggleTournamentStatus={handleToggleTournamentStatus}
            onRequestDeleteTournament={handleRequestDeleteTournament}
            onOpenShare={(payload) => setSharePayload(payload)}
            onOpenArchive={() => setSection('archive')}
          />
        )}

        {section === 'archive' && (
          <ArchiveView
            tournaments={appData.tournaments}
            players={appData.players}
            presets={appData.presets}
            onOpenInManager={(id) => {
              setAppData((prev) => ({ ...prev, activeTournamentId: id }));
              setSection('tournaments');
            }}
            onRenameTournament={handleRenameTournament}
            onRequestDeleteTournament={handleRequestDeleteTournament}
            onOpenShare={(payload) => setSharePayload(payload)}
          />
        )}

        {section === 'stats' && (
          <StatsView
            tournaments={appData.tournaments}
            players={appData.players}
            presets={appData.presets}
            onOpenShare={(payload) => setSharePayload(payload)}
          />
        )}

        {section === 'database' && (
          <DatabaseView
            players={appData.players}
            permanentTeams={appData.permanentTeams}
            presets={appData.presets}
            onAddPlayer={handleAddPlayer}
            onUpdatePlayer={handleUpdatePlayer}
            onRequestDeletePlayer={handleRequestDeletePlayer}
            onAddPermanentTeam={handleAddPermanentTeam}
            onUpdatePermanentTeam={handleUpdatePermanentTeam}
            onRequestDeletePermanentTeam={handleRequestDeletePermanentTeam}
            onSavePreset={handleSavePreset}
            onRequestDeletePreset={handleRequestDeletePreset}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            appData={appData}
            onChangeTheme={(theme) =>
              setAppData((prev) => ({
                ...prev,
                settings: { ...prev.settings, theme },
              }))
            }
            onSaveClientId={(googleClientId) =>
              setAppData((prev) => ({
                ...prev,
                settings: { ...prev.settings, googleClientId },
              }))
            }
            onRequestRestoreData={handleRequestRestoreData}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (5 sections, total sticky height <= 15% of mobile viewport) */}
      <nav
        aria-label="Мобільна навігація"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map(({ id, label, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`h-full px-0.5 flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[10px] sm:text-[11px] font-semibold tracking-tight whitespace-nowrap leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <TournamentCreateModal
        open={createOpen}
        presets={appData.presets}
        permanentTeams={appData.permanentTeams}
        lastTournament={lastTournament}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateTournament}
      />

      {activeTournament && (
        <RosterEditorModal
          open={rosterOpen}
          initialTeamId={rosterTeamId}
          tournament={activeTournament}
          allTournaments={appData.tournaments}
          playersDb={appData.players}
          onClose={() => {
            setRosterOpen(false);
            setRosterTeamId(null);
          }}
          onUpdateTeams={handleUpdateTournamentTeams}
          onQuickCreatePlayer={handleQuickCreatePlayer}
          onRenamePlayer={handleRenamePlayer}
          onRequestRemoveTeam={handleRequestRemoveTeam}
          onOpenAddTeam={() => setAddTeamOpen(true)}
        />
      )}

      {activeTournament && (
        <AddTeamModal
          open={addTeamOpen}
          tournament={activeTournament}
          permanentTeams={appData.permanentTeams}
          onClose={() => setAddTeamOpen(false)}
          onAddTeam={handleAddTeamToTournament}
        />
      )}

      <ShareModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      <ConfirmDialog
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        message={pendingConfirm?.message ?? ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        destructive={pendingConfirm?.destructive ?? true}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
