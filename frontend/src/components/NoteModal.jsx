import { useEffect, useState } from 'react';
import { NotebookPen, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const NoteModal = ({ open, game, onClose, onSave, editingNote, onEditSelect, onResetEdit }) => {
  const [memo, setMemo] = useState('');
  const [played, setPlayed] = useState(false);
  const [fun, setFun] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingNote) {
        setMemo(editingNote.memo || '');
        setPlayed(!!editingNote.played);
        setFun(!!editingNote.fun);
      } else {
        setMemo('');
        setPlayed(false);
        setFun(false);
      }
      setError('');
    }
  }, [open, game, editingNote]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave?.({ memo, played, fun });
      setMemo('');
      setPlayed(false);
      setFun(false);
      onClose?.();
    } catch (err) {
      setError(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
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
            className="card-surface relative w-full max-w-lg rounded-2xl p-6 shadow-soft"
          >
            <button
              aria-label="close"
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full p-1 text-slate-500 transition hover:bg-slate-100"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <NotebookPen />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{editingNote ? '编辑笔记' : '添加笔记'}</h3>
                {game && <p className="text-sm text-slate-500">{game.zhName}</p>}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-50 to-emerald-50 px-3 py-2 text-xs text-slate-700">
                <Sparkles size={14} className="text-blue-500" />
                <span>标记是否玩过、是否好玩，并写下你的备忘。</span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={played}
                      onChange={(e) => setPlayed(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
                    />
                    玩过
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={fun}
                      onChange={(e) => setFun(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
                    />
                    好玩
                  </label>
                </div>

                <textarea
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  rows={4}
                  placeholder="写下通关进度、要查的攻略、好玩/不好玩的原因等..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />

                {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</div>}

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {saving ? '保存中...' : editingNote ? '更新笔记' : '保存'}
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

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 text-xs font-semibold text-slate-500">已有笔记</div>
                {Array.isArray(game?.notes) && game.notes.length > 0 ? (
                  <div className="space-y-2">
                    {game.notes.map((note) => (
                      <div key={note.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <div className="flex items-center gap-2">
                            {note.played && <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">玩过</span>}
                            {note.fun && <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">好玩</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span>{note.createdAt}</span>
                            <button
                              type="button"
                              onClick={() => onEditSelect?.(note)}
                              className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
                            >
                              编辑
                            </button>
                          </div>
                        </div>
                        {note.memo && <div className="mt-1 text-sm text-slate-800 whitespace-pre-wrap">{note.memo}</div>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">还没有笔记，写第一条吧。</div>
                )}
                {editingNote && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onResetEdit}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                    >
                      新建笔记
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default NoteModal;
