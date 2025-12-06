import GameCard from './GameCard';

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

const GameTable = ({
  games,
  hasMore,
  onLoadMore,
  emptyCopy,
  onOpenNotes,
  onOpenCorrection,
  onTagClick,
  formatYear,
}) => {
  return (
    <div className="space-y-4">
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft md:block">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-gradient-to-r from-slate-50 via-white to-blue-50">
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">游戏</th>
              <th className="px-5 py-3">年份</th>
              <th className="px-5 py-3">平台 / 年龄</th>
              <th className="px-5 py-3">评分</th>
              <th className="px-5 py-3">标签</th>
              <th className="px-5 py-3">笔记</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {games.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                  {emptyCopy}
                </td>
              </tr>
            ) : (
              games.map((game) => {
                const badges = platformBadges(game.platforms);
                const ageLimit = Number.isFinite(Number(game.ageLimit)) ? Number(game.ageLimit) : 0;
                const score = Number.isFinite(Number(game.score)) ? Number(game.score) : null;
                const notesCount = Array.isArray(game.notes) ? game.notes.length : 0;
                const yearLabel = formatYear ? formatYear(game.year) : game.year;

                return (
                  <tr key={game.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{game.zhName}</div>
                      {game.enName && <div className="text-xs text-slate-500">{game.enName}</div>}
                      {game.desc && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500" title={game.desc}>
                          {game.desc}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">{yearLabel || '-'}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {badges.map((badge) => (
                          <span key={badge.label} className={`${badge.className} neon-ring`}>
                            {badge.label}
                          </span>
                        ))}
                        <span className={ageBadgeClass(ageLimit)}>{ageLimit ? `${ageLimit}+` : '全年龄'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className={`text-base font-bold ${scoreTone(score)}`}>{score ?? '-'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {(game.tags || []).slice(0, 6).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onTagClick?.(tag)}
                            className="tag-pill tag-soft hover:border-blue-200 hover:bg-blue-50"
                          >
                            {tag}
                          </button>
                        ))}
                        {Array.isArray(game.tags) && game.tags.length > 6 && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                            +{game.tags.length - 6}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenNotes?.(game)}
                            className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100"
                          >
                            添加/修改笔记
                          </button>
                          {notesCount > 0 && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              {notesCount} 条
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenCorrection?.(game)}
                            className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-100"
                          >
                            纠错
                          </button>
                        </div>
                        {notesCount > 0 && (
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                            {game.notes[0].played && <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">玩过</span>}
                            {game.notes[0].fun && <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">好玩</span>}
                            {game.notes[0].memo && (
                              <span className="truncate rounded-full bg-slate-100 px-2 py-0.5 text-slate-700" title={game.notes[0].memo}>
                                {game.notes[0].memo.slice(0, 30)}
                                {game.notes[0].memo.length > 30 ? '…' : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {games.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-500">{emptyCopy}</div>
        ) : (
          games.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onOpenNotes={onOpenNotes}
              onOpenCorrection={onOpenCorrection}
              onTagClick={onTagClick}
              formatYear={formatYear}
            />
          ))
        )}
      </div>

      {hasMore && (
        <div className="flex justify-center">
          <button
            onClick={onLoadMore}
            className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            加载更多
          </button>
        </div>
      )}
    </div>
  );
};

export default GameTable;
