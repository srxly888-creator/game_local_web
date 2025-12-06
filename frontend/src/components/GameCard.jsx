import { motion } from 'framer-motion';

const ageBadgeClass = (ageLimit) => {
  if (ageLimit >= 18) return 'age-badge age-18';
  if (ageLimit >= 16) return 'age-badge age-16';
  if (ageLimit >= 12) return 'age-badge age-12';
  if (ageLimit >= 7) return 'age-badge age-7';
  return 'age-badge age-all';
};

const scoreTone = (score) => {
  if (!score) return 'text-slate-400';
  if (score >= 90) return 'text-emerald-600';
  if (score >= 80) return 'text-blue-600';
  if (score >= 70) return 'text-amber-600';
  return 'text-slate-600';
};

const platformBadges = (platforms = []) => {
  const normalized = platforms.map((p) => (p || '').toString().toLowerCase());
  const hasPs = normalized.includes('ps');
  const hasXbox = normalized.includes('xbox');

  if (hasPs && hasXbox) return [{ label: 'PS + Xbox', className: 'platform-chip both' }];
  if (hasPs) return [{ label: 'PlayStation', className: 'platform-chip ps' }];
  if (hasXbox) return [{ label: 'Xbox', className: 'platform-chip xbox' }];
  return [];
};

const GameCard = ({ game, onOpenNotes, onOpenCorrection, onTagClick, formatYear }) => {
  const badges = platformBadges(game.platforms);
  const ageLimit = Number.isFinite(Number(game.ageLimit)) ? Number(game.ageLimit) : 0;
  const score = Number.isFinite(Number(game.score)) ? Number(game.score) : null;
  const notesCount = Array.isArray(game.notes) ? game.notes.length : 0;
  const yearLabel = formatYear ? formatYear(game.year) : game.year;
  const latestNote = Array.isArray(game.notes) && game.notes.length > 0 ? game.notes[0] : null;

  return (
    <motion.div
      className="card-surface relative overflow-hidden rounded-2xl p-4 shadow-sm"
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-blue-50/60 via-transparent to-emerald-50/60 opacity-70" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900">{game.zhName}</h3>
            {game.enName && <p className="text-xs text-slate-500">{game.enName}</p>}
            {yearLabel && (
              <span className="mt-2 inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                {yearLabel}
              </span>
            )}
          </div>
          <div className="text-right">
            <div className={`text-xl font-bold ${scoreTone(score)}`}>{score ?? '-'}</div>
            <div className="text-[11px] text-slate-500">评分</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {badges.map((badge) => (
            <span key={badge.label} className={badge.className}>
              {badge.label}
            </span>
          ))}
          <span className={ageBadgeClass(ageLimit)}>{ageLimit ? `${ageLimit}+` : '全年龄'}</span>
        </div>

        {Array.isArray(game.tags) && game.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {game.tags.slice(0, 6).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick?.(tag)}
                className="tag-pill tag-soft hover:border-blue-200 hover:bg-blue-50"
              >
                {tag}
              </button>
            ))}
            {game.tags.length > 6 && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                +{game.tags.length - 6}
              </span>
            )}
          </div>
        )}

        {game.desc && (
          <p className="mt-3 line-clamp-3 text-sm text-slate-600" title={game.desc}>
            {game.desc}
          </p>
        )}

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenNotes?.(game)}
            className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            添加/修改笔记
          </button>
          <button
            type="button"
            onClick={() => onOpenCorrection?.(game)}
            className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
          >
            纠错
          </button>
          {notesCount > 0 && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              {notesCount} 条
            </span>
          )}
        </div>

        {latestNote && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            {latestNote.played && <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">玩过</span>}
            {latestNote.fun && <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">好玩</span>}
            {latestNote.memo && (
              <span className="truncate rounded-full bg-slate-100 px-2 py-0.5 text-slate-700" title={latestNote.memo}>
                {latestNote.memo.slice(0, 40)}
                {latestNote.memo.length > 40 ? '…' : ''}
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default GameCard;
