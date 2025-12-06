import { useEffect, useState } from 'react';
import { AlertTriangle, Edit3, FileWarning, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const fields = [
  { value: 'zhName', label: '中文名' },
  { value: 'enName', label: '英文名' },
  { value: 'score', label: '分数' },
  { value: 'ageLimit', label: '年龄' },
  { value: 'year', label: '年份' },
  { value: 'desc', label: '描述' },
  { value: 'platforms', label: '平台 (逗号分隔)' },
  { value: 'tags', label: '标签 (逗号分隔)' },
];

const CorrectionModal = ({ open, game, onClose, onSubmitCorrection, onFlagDuplicate, busy, error }) => {
  const [field, setField] = useState(fields[0].value);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (open) {
      setField(fields[0].value);
      setValue('');
    }
  }, [open, game]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitCorrection?.({ field, value });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="card-surface relative w-full max-w-xl rounded-2xl p-6 shadow-soft"
          >
            <button
              aria-label="close"
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full p-1 text-slate-500 transition hover:bg-slate-100"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Edit3 />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">纠错 / 标记重复</h3>
                {game && <p className="text-sm text-slate-500">{game.zhName}</p>}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-50 to-rose-50 px-3 py-2 text-xs text-slate-700">
                <AlertTriangle size={14} className="text-amber-600" />
                <span>提交后立即生效，历史会备份到纠错记录，可后续恢复。</span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-[11px] text-slate-500">错误字段</label>
                    <select
                      value={field}
                      onChange={(e) => setField(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    >
                      {fields.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">当前值</label>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 line-clamp-2">
                      {game ? JSON.stringify(game[field] ?? game?.[fields.find((f) => f.value === field)?.value], null, 0) : '-'}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-500">修改为</label>
                  <textarea
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    placeholder="输入修正值，如多个标签/平台用逗号分隔"
                  />
                </div>

                {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</div>}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {busy ? '提交中...' : '提交纠错'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onFlagDuplicate?.()}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    <FileWarning size={14} />
                    标记重复
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    取消
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CorrectionModal;
