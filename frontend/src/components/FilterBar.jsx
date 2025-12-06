import { Lock, Search, ShieldCheck, Tag, Unlock } from 'lucide-react';

const FilterBar = ({
  searchTerm,
  onSearchChange,
  ageFilter,
  ageOptions,
  onAgeFilterChange,
  availableTags,
  selectedTags,
  onTagToggle,
  onClearTags,
  isParentMode,
  onParentToggle,
  onChangePassword,
  onResetFilters,
  totalCount,
  yearFilter,
  yearOptions,
  onYearChange,
  hasActiveFilters,
  platformFilter,
  platformOptions,
  onPlatformChange,
}) => {
  const gridCols = isParentMode ? 'md:grid-cols-4' : 'md:grid-cols-2';
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="glass-panel flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl px-3 lg:min-w-[320px]">
            <Search size={16} className="text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              placeholder="搜索游戏名称、英文名或描述..."
            />
          </div>
          <span className="hidden text-xs text-slate-500 lg:inline-flex lg:items-center lg:gap-1">
            <ShieldCheck size={14} className="text-emerald-500" />
            {totalCount} 条结果
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden text-xs text-slate-500 lg:inline-flex lg:items-center lg:gap-1">
            <ShieldCheck size={14} className="text-emerald-500" />
            {totalCount} 条结果
          </div>
          <div className="hidden md:block">
            <button
              onClick={onResetFilters}
              className={`rounded-full px-3 py-2 text-xs font-semibold shadow-sm transition ${
                hasActiveFilters
                  ? 'bg-blue-600 text-white hover:bg-blue-500'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              重置筛选
            </button>
          </div>
          <div className="hidden md:flex items-center gap-2">
            {isParentMode && (
              <button
                onClick={onChangePassword}
                className="rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-200"
              >
                修改家长密码
              </button>
            )}
            <button
              onClick={onParentToggle}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-soft transition ${
                isParentMode
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isParentMode ? <Unlock size={14} /> : <Lock size={14} />}
              {isParentMode ? '已解锁' : '家长模式'}
            </button>
          </div>
        </div>
      </div>

      <div className={`grid gap-3 ${gridCols}`}>
        {isParentMode && (
          <div className="hidden rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm md:block">
            <label className="text-[11px] text-slate-500">平台</label>
            <select
              value={platformFilter}
              onChange={(e) => onPlatformChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              {platformOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {isParentMode && (
          <div className="hidden rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm md:block">
            <label className="text-[11px] text-slate-500">年龄下限</label>
            <select
              value={ageFilter}
              onChange={(e) => onAgeFilterChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              {ageOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <div className="flex items-center justify-between">
            <label className="text-[11px] text-slate-500">年份</label>
            <button
              onClick={onResetFilters}
              className="md:hidden rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              重置
            </button>
          </div>
          <select
            value={yearFilter}
            onChange={(e) => onYearChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          >
            {yearOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <label className="flex items-center gap-1 text-[11px] text-slate-500">
            <Tag size={12} />
            标签筛选
          </label>
          <div className="mt-2 flex flex-wrap gap-2 max-h-24 overflow-y-auto pr-1">
            {availableTags.length === 0 ? (
              <span className="text-xs text-slate-400">暂无标签</span>
            ) : (
              availableTags.map((tag, idx) => {
                const active = selectedTags.includes(tag.name);
                return (
                  <button
                    key={`${tag.name}-${idx}`}
                    onClick={() => onTagToggle(tag.name)}
                    className={`tag-pill ${active ? 'tag-soft active' : 'tag-soft'} whitespace-nowrap ${tag.name === '有笔记' ? 'ring-2 ring-blue-200' : ''}`}
                    type="button"
                  >
                    {tag.name}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20' : 'bg-white text-slate-500 border border-slate-200'}`}>
                      {tag.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
          {selectedTags.length > 0 && (
            <button
              onClick={onClearTags}
              className="mt-2 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
            >
              清空已选标签
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
