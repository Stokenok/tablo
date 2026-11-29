import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  PermanentTeam,
  Player,
  SportPreset,
  TiebreakerRule,
} from '../types';

interface DatabaseViewProps {
  players: Player[];
  permanentTeams: PermanentTeam[];
  presets: SportPreset[];
  onAddPlayer: (name: string, note: string) => void;
  onUpdatePlayer: (id: string, patch: Partial<Player>) => void;
  onRequestDeletePlayer: (player: Player) => void;
  onAddPermanentTeam: (name: string) => void;
  onUpdatePermanentTeam: (id: string, name: string) => void;
  onRequestDeletePermanentTeam: (team: PermanentTeam) => void;
  onSavePreset: (preset: Omit<SportPreset, 'id'> & { id?: string }) => void;
  onRequestDeletePreset: (preset: SportPreset) => void;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  players,
  permanentTeams,
  presets,
  onAddPlayer,
  onUpdatePlayer,
  onRequestDeletePlayer,
  onAddPermanentTeam,
  onUpdatePermanentTeam,
  onRequestDeletePermanentTeam,
  onSavePreset,
  onRequestDeletePreset,
}) => {
  const [subTab, setSubTab] = useState<'players' | 'teams' | 'sports'>('players');

  // Players state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerNote, setNewPlayerNote] = useState('');
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editPlayerName, setEditPlayerName] = useState('');
  const [editPlayerNote, setEditPlayerNote] = useState('');

  // Permanent Teams state
  const [newTeamName, setNewTeamName] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState('');

  // Presets state
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [presetWin, setPresetWin] = useState(2);
  const [presetDraw, setPresetDraw] = useState(0);
  const [presetLoss, setPresetLoss] = useState(0);
  const [presetTie, setPresetTie] = useState<TiebreakerRule>('diff_first');
  const [showPresetForm, setShowPresetForm] = useState(false);

  const handleCreatePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    onAddPlayer(newPlayerName.trim(), newPlayerNote.trim());
    setNewPlayerName('');
    setNewPlayerNote('');
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    onAddPermanentTeam(newTeamName.trim());
    setNewTeamName('');
  };

  const openNewPreset = () => {
    setEditingPresetId(null);
    setPresetName('');
    setPresetWin(2);
    setPresetDraw(0);
    setPresetLoss(0);
    setPresetTie('diff_first');
    setShowPresetForm(true);
  };

  const openEditPreset = (p: SportPreset) => {
    setEditingPresetId(p.id);
    setPresetName(p.name);
    setPresetWin(p.winPoints);
    setPresetDraw(p.drawPoints);
    setPresetLoss(p.lossPoints);
    setPresetTie(p.tiebreaker);
    setShowPresetForm(true);
  };

  const handleSubmitPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSavePreset({
      id: editingPresetId ?? undefined,
      name: presetName.trim(),
      winPoints: Number.isFinite(presetWin) ? presetWin : 0,
      drawPoints: Number.isFinite(presetDraw) ? presetDraw : 0,
      lossPoints: Number.isFinite(presetLoss) ? presetLoss : 0,
      tiebreaker: presetTie,
    });
    setShowPresetForm(false);
    setEditingPresetId(null);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            База даних
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Профілі гравців, постійні команди та шаблони правил для видів спорту.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 max-w-lg">
          <button
            type="button"
            onClick={() => setSubTab('players')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'players'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Гравці ({players.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('teams')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'teams'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Команди ({permanentTeams.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sports')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'sports'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Види спорту ({presets.length})
          </button>
        </div>
      </section>

      {/* PLAYERS TAB */}
      {subTab === 'players' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <form
            onSubmit={handleCreatePlayer}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Імʼя або нікнейм гравця"
              aria-label="Імʼя або нікнейм нового гравця"
              className="sm:col-span-5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newPlayerNote}
              onChange={(e) => setNewPlayerNote(e.target.value)}
              placeholder="Примітка (позиція, контакт)"
              aria-label="Примітка про гравця"
              className="sm:col-span-5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="sm:col-span-2 min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Додати</span>
            </button>
          </form>

          {players.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Список гравців порожній.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {players.map((player) => {
                const isEditing = editingPlayerId === player.id;
                return (
                  <div
                    key={player.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !player.isActive
                        ? 'bg-slate-50/70 dark:bg-slate-950/50 opacity-75'
                        : 'bg-white dark:bg-slate-900'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editPlayerName}
                          onChange={(e) => setEditPlayerName(e.target.value)}
                          aria-label="Редагувати імʼя гравця"
                          className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                        />
                        <input
                          type="text"
                          value={editPlayerNote}
                          onChange={(e) => setEditPlayerNote(e.target.value)}
                          placeholder="Примітка"
                          aria-label="Редагувати примітку гравця"
                          className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                        />
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {player.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {player.isActive ? 'Активний' : 'Прихований'}
                          {player.note ? ` · ${player.note}` : ''}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (editPlayerName.trim()) {
                                onUpdatePlayer(player.id, {
                                  name: editPlayerName.trim(),
                                  note: editPlayerNote.trim(),
                                });
                              }
                              setEditingPlayerId(null);
                            }}
                            className="min-h-[40px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                          >
                            Зберегти
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPlayerId(null)}
                            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            Скасувати
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePlayer(player.id, {
                                isActive: !player.isActive,
                              })
                            }
                            aria-label={
                              player.isActive
                                ? `Приховати гравця ${player.name}`
                                : `Активувати гравця ${player.name}`
                            }
                            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                          >
                            {player.isActive ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Приховати</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Показати</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlayerId(player.id);
                              setEditPlayerName(player.name);
                              setEditPlayerNote(player.note ?? '');
                            }}
                            aria-label={`Редагувати гравця ${player.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeletePlayer(player)}
                            aria-label={`Видалити гравця ${player.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PERMANENT TEAMS TAB */}
      {subTab === 'teams' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <form onSubmit={handleCreateTeam} className="flex gap-2.5">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Назва нової постійної команди"
              aria-label="Назва нової постійної команди"
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Додати</span>
            </button>
          </form>

          {permanentTeams.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Немає збережених постійних команд.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {permanentTeams.map((team) => {
                const isEditing = editingTeamId === team.id;
                return (
                  <div
                    key={team.id}
                    className="p-3.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTeamName}
                        onChange={(e) => setEditTeamName(e.target.value)}
                        aria-label="Редагувати назву команди"
                        className="flex-1 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {team.name}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (editTeamName.trim()) {
                                onUpdatePermanentTeam(
                                  team.id,
                                  editTeamName.trim()
                                );
                              }
                              setEditingTeamId(null);
                            }}
                            className="min-h-[40px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                          >
                            Зберегти
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTeamId(null)}
                            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            Скасувати
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTeamId(team.id);
                              setEditTeamName(team.name);
                            }}
                            aria-label={`Редагувати команду ${team.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeletePermanentTeam(team)}
                            aria-label={`Видалити команду ${team.name}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SPORTS PRESETS TAB */}
      {subTab === 'sports' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Шаблони видів спорту
            </h2>
            <button
              type="button"
              onClick={openNewPreset}
              className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Новий шаблон</span>
            </button>
          </div>

          {showPresetForm && (
            <form
              onSubmit={handleSubmitPreset}
              className="rounded-xl border border-blue-200 dark:border-blue-900 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-4"
            >
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {editingPresetId ? 'Редагувати шаблон' : 'Створити шаблон'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Назва виду спорту
                  </label>
                  <input
                    type="text"
                    required
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Волейбол"
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Перемога
                  </label>
                  <input
                    type="number"
                    value={presetWin}
                    onChange={(e) => setPresetWin(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Нічия
                  </label>
                  <input
                    type="number"
                    value={presetDraw}
                    onChange={(e) => setPresetDraw(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Поразка
                  </label>
                  <input
                    type="number"
                    value={presetLoss}
                    onChange={(e) => setPresetLoss(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Правило розподілу місць при рівності очок
                </label>
                <select
                  value={presetTie}
                  onChange={(e) =>
                    setPresetTie(e.target.value as TiebreakerRule)
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                >
                  <option value="diff_first">
                    Варіант А: Очки → Різниця → Особисті зустрічі → Забиті
                  </option>
                  <option value="h2h_first">
                    Варіант Б: Очки → Особисті зустрічі → Різниця → Забиті
                  </option>
                </select>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPresetForm(false)}
                  className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                >
                  Зберегти шаблон
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {preset.name}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                    Очки: {preset.winPoints} / {preset.drawPoints} /{' '}
                    {preset.lossPoints}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {preset.tiebreaker === 'diff_first'
                      ? 'Різниця → Особисті'
                      : 'Особисті → Різниця'}
                    {preset.isBuiltIn ? ' · Базовий' : ' · Власний'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditPreset(preset)}
                    aria-label={`Редагувати шаблон ${preset.name}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {!preset.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onRequestDeletePreset(preset)}
                      aria-label={`Видалити шаблон ${preset.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
