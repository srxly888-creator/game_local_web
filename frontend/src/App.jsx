import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Gamepad2, Lock, RefreshCw, Unlock } from 'lucide-react';
import confetti from 'canvas-confetti';
import FilterBar from './components/FilterBar';
import GameTable from './components/GameTable';
import ParentModeModal from './components/ParentModeModal';
import NoteModal from './components/NoteModal';
import CorrectionModal from './components/CorrectionModal';

const AGE_OPTIONS = [
  { value: 'ALL', label: '不限' },
  { value: '7', label: '≥7' },
  { value: '12', label: '≥12' },
  { value: '16', label: '≥16' },
  { value: '18', label: '≥18' },
];

const PLATFORM_OPTIONS = [
  { value: 'ALL', label: '全平台' },
  { value: 'PS', label: 'PlayStation' },
  { value: 'Xbox', label: 'Xbox' },
  { value: 'BOTH', label: '双平台' },
];

const DEFAULT_VISIBLE = 60;
const YEAR_PRESETS = [
  { value: 'ALL', label: '全部年份' },
  { value: '2024+', label: '2024+' },
  { value: '2020+', label: '2020+' },
  { value: '2015-2019', label: '2015-2019' },
  { value: '2010-2014', label: '2010-2014' },
  { value: '<=2009', label: '2009及以前' },
];

const cleanYear = (year) => {
  if (!year && year !== 0) return '';
  const num = Number.parseFloat(year);
  if (Number.isNaN(num)) return `${year}`;
  if (Number.isInteger(num)) return `${num}`;
  return `${Math.round(num)}`;
};

const toYearNumber = (year) => {
  if (year === null || year === undefined) return null;
  const num = Number.parseFloat(year);
  if (Number.isNaN(num)) return null;
  return Math.round(num);
};

const hashPassword = async (text) => {
  const msgBuffer = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPlatformFlags = (platforms = []) => {
  const normalized = platforms.map((p) => (p || '').toString().toLowerCase());
  return {
    ps: normalized.includes('ps'),
    xbox: normalized.includes('xbox'),
  };
};

const launchConfetti = () => {
  const duration = 1200;
  const end = Date.now() + duration;
  const defaults = { startVelocity: 25, spread: 360, ticks: 60, zIndex: 20 };

  const frame = () => {
    const timeLeft = end - Date.now();
    if (timeLeft <= 0) return;

    const particleCount = 40 * (timeLeft / duration);
    confetti({ ...defaults, particleCount, origin: { x: 0.25, y: 0.3 } });
    confetti({ ...defaults, particleCount, origin: { x: 0.75, y: 0.3 } });
    requestAnimationFrame(frame);
  };

  frame();
};

const App = () => {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [platformFilter, setPlatformFilter] = useState('Xbox');
  const [ageFilter, setAgeFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [selectedTags, setSelectedTags] = useState([]);
  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE);
  const [isParentMode, setIsParentMode] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('unlock');
  const [modalError, setModalError] = useState('');
  const [modalBusy, setModalBusy] = useState(false);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [activeGame, setActiveGame] = useState(null);
  const [editingNote, setEditingNote] = useState(null);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionError, setCorrectionError] = useState('');
  const [correctionBusy, setCorrectionBusy] = useState(false);

  const matchesYearFilter = (filterValue, yearValue) => {
    if (filterValue === 'ALL') return true;
    const yearNum = toYearNumber(yearValue);
    if (!yearNum) return false;

    if (filterValue.endsWith('+')) {
      const base = Number.parseInt(filterValue.replace('+', ''), 10);
      if (Number.isNaN(base)) return true;
      return yearNum >= base;
    }

    if (filterValue.startsWith('<=') || filterValue.startsWith('≤')) {
      const base = Number.parseInt(filterValue.replace('<=', '').replace('≤', ''), 10);
      if (Number.isNaN(base)) return true;
      return yearNum <= base;
    }

    if (filterValue.includes('-')) {
      const [start, end] = filterValue.split('-').map((n) => Number.parseInt(n, 10));
      if (Number.isNaN(start) || Number.isNaN(end)) return true;
      return yearNum >= start && yearNum <= end;
    }

    const single = Number.parseInt(filterValue, 10);
    if (Number.isNaN(single)) return true;
    return yearNum === single;
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError('');

    fetch('/api/games')
      .then((res) => {
        if (!res.ok) throw new Error('网络错误');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setGames(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (cancelled) return;
        setFetchError('无法加载数据，请确认 Flask 后端已启动。');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const ageLowerBound = useMemo(() => {
    if (!isParentMode) return null;
    if (ageFilter === 'ALL') return null;
    return Number.parseInt(ageFilter, 10);
  }, [ageFilter, isParentMode]);

  const baseFiltered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return games.filter((game) => {
      if (game.pendingDelete) return false;
      const ageLimit = toNumber(game.ageLimit);
      const platforms = Array.isArray(game.platforms) ? game.platforms : [];
      const { ps, xbox } = getPlatformFlags(platforms);

      // Non-parent mode: only show <= 7
      if (!isParentMode && ageLimit > 7) return false;

      // Parent mode: lower bound filter
      if (isParentMode && ageLowerBound !== null && ageLimit < ageLowerBound) return false;

      if (term) {
        const zh = (game.zhName || '').toLowerCase();
        const en = (game.enName || '').toLowerCase();
        const desc = (game.desc || '').toLowerCase();
        if (![zh, en, desc].some((field) => field.includes(term))) return false;
      }

      if (platformFilter === 'PS' && !ps) return false;
      if (platformFilter === 'Xbox' && !xbox) return false;
      if (platformFilter === 'BOTH' && !(ps && xbox)) return false;

      if (!matchesYearFilter(yearFilter, game.year)) return false;

      return true;
    });
  }, [ageLowerBound, games, platformFilter, searchTerm, yearFilter, isParentMode]);

  const availableTags = useMemo(() => {
    const counts = {};
    let noteCount = 0;
    baseFiltered.forEach((game) => {
      const tags = Array.isArray(game.tags) ? game.tags : [];
      if (Array.isArray(game.notes) && game.notes.length > 0) {
        noteCount += 1;
      }
      tags.forEach((tag) => {
        if (!tag) return;
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });

    const tagList = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    const merged = [{ name: '有笔记', count: noteCount }, ...tagList];
    const seen = new Set();
    const deduped = [];
    merged.forEach((t) => {
      if (seen.has(t.name)) return;
      seen.add(t.name);
      deduped.push(t);
    });
    return deduped;
  }, [baseFiltered]);

  const filteredGames = useMemo(() => {
    const requireNotes = selectedTags.includes('有笔记');
    const normalTags = selectedTags.filter((t) => t !== '有笔记');

    const withTags = selectedTags.length
      ? baseFiltered.filter((game) => {
        const tags = Array.isArray(game.tags) ? game.tags : [];
        const hasNotes = Array.isArray(game.notes) && game.notes.length > 0;
        if (requireNotes && !hasNotes) return false;
        return normalTags.every((tag) => tags.includes(tag));
      })
      : baseFiltered;

    return [...withTags].sort((a, b) => {
      const sa = toNumber(b.score) - toNumber(a.score);
      if (sa !== 0) return sa;
      return (b.year || '').toString().localeCompare((a.year || '').toString());
    });
  }, [baseFiltered, selectedTags]);

  useEffect(() => {
    setVisibleCount(DEFAULT_VISIBLE);
  }, [searchTerm, platformFilter, ageFilter, yearFilter, selectedTags, isParentMode]);

  const datasetStats = useMemo(() => {
    const total = games.length;
    let ps = 0;
    let xbox = 0;
    let family = 0;

    games.forEach((game) => {
      const { ps: hasPs, xbox: hasXbox } = getPlatformFlags(game.platforms);
      const ageLimit = toNumber(game.ageLimit);
      if (hasPs) ps += 1;
      if (hasXbox) xbox += 1;
      if (ageLimit <= 7) family += 1;
    });

    return { total, ps, xbox, family };
  }, [games]);

  const yearOptions = useMemo(() => {
    const set = new Set();
    games.forEach((game) => {
      const formatted = cleanYear(game.year);
      if (formatted && formatted !== 'N/A' && formatted !== 'None' && formatted !== '0') {
        set.add(formatted);
      }
    });
    const values = Array.from(set).sort((a, b) => Number(b) - Number(a));
    const dynamicOptions = values.map((y) => ({ value: y, label: y }));
    const presetValues = YEAR_PRESETS.filter((p) => p.value !== 'ALL');
    const merged = [YEAR_PRESETS[0], ...presetValues, ...dynamicOptions];
    const seen = new Set();
    const deduped = [];
    merged.forEach((opt) => {
      if (seen.has(opt.value)) return;
      seen.add(opt.value);
      deduped.push(opt);
    });
    return deduped;
  }, [games]);

  const visibleGames = filteredGames.slice(0, visibleCount);
  const hasMore = filteredGames.length > visibleCount;

  const toggleTag = (tag) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setPlatformFilter(isParentMode ? 'ALL' : 'Xbox');
    setAgeFilter('ALL');
    setYearFilter('ALL');
    setSelectedTags([]);
  };

  const handleToggleParentMode = () => {
    if (isParentMode) {
      setIsParentMode(false);
      setAgeFilter('ALL');
      setPlatformFilter('Xbox');
      return;
    }

    setModalMode('unlock');
    setModalError('');
    setModalOpen(true);
  };

  const verifyPassword = async (password) => {
    const hash = await hashPassword(password);
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hash }),
    });

    const data = await res.json();
    return res.ok && data.success;
  };

  const changePassword = async (oldPassword, newPassword) => {
    const oldHash = await hashPassword(oldPassword);
    const newHash = await hashPassword(newPassword);

    const res = await fetch('/api/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldHash, newHash }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || '修改失败');
    }
  };

  const handleUnlock = async (password) => {
    setModalBusy(true);
    setModalError('');

    try {
      const ok = await verifyPassword(password);
      if (!ok) {
        setModalError('密码错误');
        return;
      }
      setIsParentMode(true);
      setPlatformFilter('ALL');
      setModalOpen(false);
      launchConfetti();
    } catch (err) {
      setModalError(err.message || '服务器错误');
    } finally {
      setModalBusy(false);
    }
  };

  const handleChangePassword = async ({ oldPassword, newPassword, confirmPassword }) => {
    if (newPassword !== confirmPassword) {
      setModalError('两次输入的新密码不一致');
      return;
    }

    setModalBusy(true);
    setModalError('');
    try {
      await changePassword(oldPassword, newPassword);
      setModalOpen(false);
    } catch (err) {
      setModalError(err.message || '修改失败');
    } finally {
      setModalBusy(false);
    }
  };

  const openChangePassword = () => {
    setModalMode('change');
    setModalError('');
    setModalOpen(true);
  };

  const handleOpenNotes = (game) => {
    setActiveGame(game);
    setEditingNote(null);
    setNoteModalOpen(true);
  };

  const handleOpenCorrection = (game) => {
    setActiveGame(game);
    setCorrectionError('');
    setCorrectionModalOpen(true);
  };

  const handleSaveNote = async ({ memo, played, fun }) => {
    if (editingNote) {
      const payload = {
        memo: memo || '',
        played: !!played,
        fun: !!fun,
      };

      const res = await fetch(`/api/games/${activeGame.id}/notes/${editingNote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || '保存失败');
      }

      if (data.note) {
        setGames((prev) =>
          prev.map((g) => {
            if (g.id !== activeGame.id) return g;
            const nextNotes = (g.notes || []).map((n) => (n.id === data.note.id ? data.note : n));
            return { ...g, notes: nextNotes };
          }),
        );
        setActiveGame((prev) => (prev ? { ...prev, notes: (prev.notes || []).map((n) => (n.id === data.note.id ? data.note : n)) } : prev));
      }
      setEditingNote(null);
      return;
    }

    if (!activeGame) return;
    const payload = {
      memo: memo || '',
      played: !!played,
      fun: !!fun,
    };

    const res = await fetch(`/api/games/${activeGame.id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || '保存失败');
    }

    if (data.note) {
      setGames((prev) =>
        prev.map((g) => {
          if (g.id !== activeGame.id) return g;
          const nextNotes = Array.isArray(g.notes) ? [data.note, ...g.notes] : [data.note];
          return { ...g, notes: nextNotes };
        }),
      );
      setActiveGame((prev) => (prev ? { ...prev, notes: [data.note, ...(prev.notes || [])] } : prev));
    }
  };

  const handleEditNote = (note) => {
    setEditingNote(note);
    setNoteModalOpen(true);
  };

  const mergeUpdatedGame = (updatedGame) => {
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== updatedGame.id) return g;
        return {
          ...g,
          ...updatedGame,
          notes: g.notes || [],
        };
      }),
    );
  };

  const handleSubmitCorrection = async ({ field, value }) => {
    if (!activeGame) return;
    setCorrectionBusy(true);
    setCorrectionError('');
    try {
      const res = await fetch(`/api/games/${activeGame.id}/correct`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ field, value }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || '保存失败');
      }
      if (data.game) {
        mergeUpdatedGame(data.game);
      }
      setCorrectionModalOpen(false);
    } catch (err) {
      setCorrectionError(err.message || '保存失败');
    } finally {
      setCorrectionBusy(false);
    }
  };

  const handleFlagDuplicate = async () => {
    if (!activeGame) return;
    setCorrectionBusy(true);
    setCorrectionError('');
    try {
      const res = await fetch(`/api/games/${activeGame.id}/flag_duplicate`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || '标记失败');
      }
      setGames((prev) => prev.filter((g) => g.id !== activeGame.id));
      setCorrectionModalOpen(false);
    } catch (err) {
      setCorrectionError(err.message || '标记失败');
    } finally {
      setCorrectionBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.18),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(16,185,129,0.18),transparent_40%),linear-gradient(90deg,rgba(59,130,246,0.05),rgba(16,185,129,0.05))] blur-3xl opacity-90 pointer-events-none" />
      <div className="relative max-w-6xl mx-auto px-4 pb-12">
        <header className="pt-10 pb-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-soft">
                <Gamepad2 size={26} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">PS & Xbox 游戏库</h1>
                <p className="text-sm text-slate-500">数据来自后端 API，支持家长模式筛选。</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
                <div className={`h-2.5 w-2.5 rounded-full ${isParentMode ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                <span className="text-xs text-slate-600">
                  {isParentMode ? '家长模式已解锁' : '家长模式未解锁'}
                </span>
              </div>
              <button
                onClick={handleToggleParentMode}
                className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-slate-800"
              >
                {isParentMode ? <Unlock size={16} /> : <Lock size={16} />}
                {isParentMode ? '锁定' : '解锁'}
              </button>
            </div>
          </div>

          <div className="hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-surface rounded-xl p-4">
              <p className="text-xs text-slate-500">总数</p>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-slate-900">{datasetStats.total}</span>
                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">更新</span>
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <p className="text-xs text-slate-500">PlayStation</p>
              <div className="text-2xl font-bold text-slate-900">{datasetStats.ps}</div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <p className="text-xs text-slate-500">Xbox</p>
              <div className="text-2xl font-bold text-slate-900">{datasetStats.xbox}</div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <p className="text-xs text-slate-500">7+ 合家欢</p>
              <div className="text-2xl font-bold text-slate-900">{datasetStats.family}</div>
            </div>
          </div>
        </header>

        <div className="card-surface rounded-2xl p-5 shadow-soft">
          <FilterBar
            ageFilter={ageFilter}
            ageOptions={AGE_OPTIONS}
            availableTags={availableTags}
            isParentMode={isParentMode}
            onAgeFilterChange={setAgeFilter}
            onChangePassword={openChangePassword}
            onClearTags={() => setSelectedTags([])}
            onParentToggle={handleToggleParentMode}
            onResetFilters={handleResetFilters}
            onPlatformChange={setPlatformFilter}
            onSearchChange={setSearchTerm}
            onTagToggle={toggleTag}
            onYearChange={setYearFilter}
            platformFilter={platformFilter}
            platformOptions={PLATFORM_OPTIONS}
            searchTerm={searchTerm}
            selectedTags={selectedTags}
            totalCount={filteredGames.length}
            yearFilter={yearFilter}
            yearOptions={yearOptions}
            hasActiveFilters={
              !!(
                searchTerm ||
                selectedTags.length ||
                (isParentMode ? platformFilter !== 'ALL' : platformFilter !== 'Xbox') ||
                (isParentMode && ageFilter !== 'ALL') ||
                yearFilter !== 'ALL'
              )
            }
          />

          {fetchError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
              <AlertCircle size={16} />
              <span className="text-sm">{fetchError}</span>
            </div>
          )}

          <div className="mt-5">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
                <RefreshCw className="animate-spin" size={16} />
                <span>数据加载中...</span>
              </div>
            ) : (
              <GameTable
                games={visibleGames}
                hasMore={hasMore}
                onLoadMore={() => setVisibleCount((prev) => prev + DEFAULT_VISIBLE)}
                onOpenNotes={handleOpenNotes}
                onOpenCorrection={handleOpenCorrection}
                onTagClick={toggleTag}
                formatYear={cleanYear}
                emptyCopy={
                  platformFilter === 'BOTH'
                    ? '暂未找到同时支持 PS 与 Xbox 的游戏'
                    : '没有找到匹配的游戏'
                }
              />
            )}
          </div>
        </div>
      </div>

      <ParentModeModal
        busy={modalBusy}
        error={modalError}
        mode={modalMode}
        onClose={() => setModalOpen(false)}
        onSubmitUnlock={handleUnlock}
        onSubmitChangePassword={handleChangePassword}
        open={modalOpen}
      />

      <NoteModal
        open={noteModalOpen}
        game={activeGame}
        editingNote={editingNote}
        onClose={() => setNoteModalOpen(false)}
        onSave={handleSaveNote}
        onEditSelect={(note) => handleEditNote(note)}
        onResetEdit={() => setEditingNote(null)}
      />

      <CorrectionModal
        open={correctionModalOpen}
        game={activeGame}
        onClose={() => setCorrectionModalOpen(false)}
        onSubmitCorrection={handleSubmitCorrection}
        onFlagDuplicate={handleFlagDuplicate}
        busy={correctionBusy}
        error={correctionError}
      />
    </div>
  );
};

export default App;
