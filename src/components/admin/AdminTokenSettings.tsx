import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useLms } from '../../context/LmsContext';

export const AdminTokenSettings: React.FC = () => {
  const { db, updateAuthTokens, pushToast } = useLms();
  const [adminToken, setAdminToken] = useState(db.authConfig.adminToken);
  const [guruToken, setGuruToken] = useState(db.authConfig.guruToken);
  const [showTokens, setShowTokens] = useState(false);

  const generateRandomToken = (prefix: string) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = prefix;
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken.trim() || !guruToken.trim()) {
      pushToast({
        type: 'error',
        title: 'Token Admin dan Token Guru tidak boleh kosong.',
      });
      return;
    }
    updateAuthTokens({
      adminToken: adminToken.trim(),
      guruToken: guruToken.trim(),
    });
    pushToast({
      type: 'success',
      title: 'Token akses berhasil diperbarui!',
      description: 'Login berikutnya akan langsung menggunakan token baru ini.',
    });
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-6 animate-stop-motion-enter">
      <div className="emboss-card rounded-3xl p-6 sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="hero-gradient flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Pengaturan Token Akses Login
              </h2>
              <p className="text-xs text-slate-500">
                Ubah token login untuk Administrator maupun Guru secara manual kapan saja.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTokens((s) => !s)}
            className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
          >
            {showTokens ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showTokens ? 'Sembunyikan' : 'Tampilkan'}
          </button>
        </div>

        <div className="space-y-5">
          {/* Token Admin */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-indigo-700" />
                Token Login Admin (Default: <code>admin123</code>)
              </label>
              <button
                type="button"
                onClick={() => setAdminToken(generateRandomToken('ADM-'))}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline"
              >
                <RefreshCw className="h-3 w-3" /> Acak Token
              </button>
            </div>
            <input
              type={showTokens ? 'text' : 'password'}
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold"
              placeholder="Masukkan token Admin baru..."
            />
          </div>

          {/* Token Guru */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <KeyRound className="h-4 w-4 text-amber-600" />
                Token Login Guru (Default: <code>guru123</code>)
              </label>
              <button
                type="button"
                onClick={() => setGuruToken(generateRandomToken('GURU-'))}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline"
              >
                <RefreshCw className="h-3 w-3" /> Acak Token
              </button>
            </div>
            <input
              type={showTokens ? 'text' : 'password'}
              value={guruToken}
              onChange={(e) => setGuruToken(e.target.value)}
              className="emboss-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold"
              placeholder="Masukkan token Guru baru..."
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setAdminToken('admin123');
              setGuruToken('guru123');
            }}
            className="emboss-btn-soft rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600"
          >
            Isi Default (admin123 / guru123)
          </button>

          <button
            type="submit"
            className="emboss-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-extrabold"
          >
            <Save className="h-4 w-4" /> Simpan Token Akses
          </button>
        </div>
      </div>
    </form>
  );
};
