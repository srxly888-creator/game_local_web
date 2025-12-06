import { useEffect, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

const ParentModeModal = ({
  open,
  mode = 'unlock',
  busy,
  error,
  onSubmitUnlock,
  onSubmitChangePassword,
  onClose,
}) => {
  const [password, setPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (open) {
      setPassword('');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [open, mode]);

  if (!open) return null;

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    onSubmitUnlock?.(password);
  };

  const handleChangePasswordSubmit = (e) => {
    e.preventDefault();
    onSubmitChangePassword?.({ oldPassword, newPassword, confirmPassword });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur">
      <div className="card-surface relative w-full max-w-md rounded-2xl p-6 shadow-soft">
        <button
          aria-label="close modal"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-1 text-slate-500 transition hover:bg-slate-100"
        >
          <X size={16} />
        </button>

        {mode === 'unlock' ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ShieldCheck />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">解锁家长模式</h3>
                <p className="text-sm text-slate-500">输入密码以查看全部游戏 (默认 1234)</p>
              </div>
            </div>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入密码"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              autoFocus
            />

            {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</div>}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Lock size={16} />
                {busy ? '验证中...' : '解锁'}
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
        ) : (
          <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">修改家长密码</h3>
                <p className="text-sm text-slate-500">为家长模式设置新密码</p>
              </div>
            </div>

            <div className="grid gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-500">旧密码</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500">新密码</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500">确认新密码</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</div>}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {busy ? '保存中...' : '保存'}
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
        )}
      </div>
    </div>
  );
};

export default ParentModeModal;
