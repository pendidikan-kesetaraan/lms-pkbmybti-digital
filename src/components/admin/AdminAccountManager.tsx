import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  UserPlus,
} from 'lucide-react';
import type { Jenjang, StudentAccount } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { formatDateTimeID } from '../../utils/formatters';

export const AdminAccountManager: React.FC = () => {
  const {
    db,
    generateStudents,
    updateStudent,
    publishStudent,
    publishAllDrafts,
    deleteStudent,
    pushToast,
  } = useLms();

  const [genCount, setGenCount] = useState<number>(3);
  const [genJenjang, setGenJenjang] = useState<'' | Jenjang>('Paket C');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'draft' | 'published'>('semua');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const draftCount = useMemo(
    () => db.students.filter((s) => s.status === 'draft').length,
    [db.students]
  );

  const filteredStudents = useMemo(() => {
    if (statusFilter === 'semua') return db.students;
    return db.students.filter((s) => s.status === statusFilter);
  }, [db.students, statusFilter]);

  const handleGenerate = () => {
    const created = generateStudents(genCount, genJenjang);
    pushToast({
      type: 'success',
      title: `${created.length} Akun Draft Baru Dibuat!`,
      description:
        'Anda dapat mengedit username & password langsung (inline) sebelum mempublikasikan ke siswa.',
    });
    setStatusFilter('semua');
  };

  const handlePublishAll = () => {
    const count = publishAllDrafts();
    if (count > 0) {
      pushToast({
        type: 'success',
        title: `${count} akun siswa berhasil dipublikasikan!`,
        description: 'Seluruh akun tersebut kini aktif dan dapat digunakan untuk login.',
      });
    }
  };

  const handleCopyCredentials = async (s: StudentAccount) => {
    const text = [
      `Halo ${s.biodata.namaLengkap || 'Warga Belajar'}, berikut kredensial login ${db.cmsConfig.title}:`,
      `• Jenjang  : ${s.biodata.jenjang || 'Silakan pilih di menu Profil'}`,
      `• Username : ${s.username}`,
      `• Password : ${s.password}`,
      `• Status   : ${s.status === 'published' ? 'Aktif (Published)' : 'Draft (Menunggu Publish)'}`,
      `Silakan masuk pada tab Siswa dan lengkapi Profil & Biodata Anda.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    setCopiedId(s.id);
    pushToast({
      type: 'success',
      title: 'Kredensial tersalin!',
      description: `Siap ditempel ke WhatsApp untuk @${s.username}.`,
    });
    setTimeout(() => setCopiedId((curr) => (curr === s.id ? null : curr)), 2000);
  };

  return (
    <div className="space-y-6 animate-stop-motion-enter">
      {/* Generator Card */}
      <div className="emboss-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="hero-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  Generator & Publisher Akun Siswa
                </h2>
                <p className="text-xs text-slate-500">
                  Buat 1–5 akun siswa sekaligus berstatus Draft, edit langsung username/password, lalu klik Publish agar bisa digunakan login.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Jumlah Akun (1–5)
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setGenCount(n)}
                    className={`h-10 w-10 rounded-xl font-mono text-sm font-extrabold transition-all ${
                      genCount === n
                        ? 'emboss-btn-primary text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Jenjang Awal (Opsional)
              </label>
              <select
                value={genJenjang}
                onChange={(e) => setGenJenjang(e.target.value as '' | Jenjang)}
                className="emboss-input h-10 rounded-xl px-3 text-xs font-bold"
              >
                <option value="">Kosongkan (Siswa Pilih)</option>
                <option value="Paket A">Paket A</option>
                <option value="Paket B">Paket B</option>
                <option value="Paket C">Paket C</option>
              </select>
            </div>

            <button
              id="admin-generate-accounts-btn"
              type="button"
              onClick={handleGenerate}
              className="emboss-btn-accent inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-extrabold"
            >
              <Sparkles className="h-4 w-4" />
              Generate {genCount} Akun Baru
            </button>
          </div>
        </div>
      </div>

      {/* Filter & Bulk Publish Bar */}
      <div className="emboss-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['semua', `Semua (${db.students.length})`],
              ['draft', `Draft (${draftCount})`],
              ['published', `Published (${db.students.length - draftCount})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                statusFilter === id
                  ? 'hero-gradient text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {draftCount > 0 && (
          <button
            type="button"
            onClick={handlePublishAll}
            className="emboss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            <CheckCheck className="h-4 w-4" />
            Publish Semua Draft ({draftCount})
          </button>
        )}
      </div>

      {/* Inline Editable Accounts Table */}
      <div className="emboss-card overflow-hidden rounded-3xl p-4 sm:p-6">
        <p className="mb-3 text-xs text-slate-500">
          Tips: Klik langsung pada kolom <strong>Username</strong>, <strong>Password</strong>,{' '}
          <strong>Nama</strong>, atau <strong>Jenjang</strong> untuk mengubah secara inline sebelum mempublikasikan akun.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-2 font-bold whitespace-nowrap">Status</th>
                <th className="py-2.5 pr-2 font-bold whitespace-nowrap">Username</th>
                <th className="py-2.5 pr-2 font-bold whitespace-nowrap">Password</th>
                <th className="py-2.5 pr-2 font-bold whitespace-nowrap">Nama Siswa</th>
                <th className="py-2.5 pr-2 font-bold whitespace-nowrap">Jenjang</th>
                <th className="py-2.5 text-right font-bold whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((s) => {
                const isPublished = s.status === 'published';
                return (
                  <tr
                    key={s.id}
                    className={!isPublished ? 'bg-amber-50/35' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-2.5 pr-2 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                          isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </span>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {formatDateTimeID(s.createdAt).split(' ')[0]}
                      </p>
                    </td>

                    <td className="py-2.5 pr-2">
                      <input
                        type="text"
                        value={s.username}
                        aria-label={`Username untuk ${s.id}`}
                        onChange={(e) =>
                          updateStudent(s.id, (prev) => ({
                            ...prev,
                            username: e.target.value.replace(/\s+/g, ''),
                          }))
                        }
                        className="emboss-input w-28 rounded-lg px-2 py-1.5 font-mono text-xs font-bold text-slate-900"
                      />
                    </td>

                    <td className="py-2.5 pr-2">
                      <input
                        type="text"
                        value={s.password}
                        aria-label={`Password untuk ${s.id}`}
                        onChange={(e) =>
                          updateStudent(s.id, (prev) => ({
                            ...prev,
                            password: e.target.value,
                          }))
                        }
                        className="emboss-input w-24 rounded-lg px-2 py-1.5 font-mono text-xs font-semibold text-slate-800"
                      />
                    </td>

                    <td className="py-2.5 pr-2">
                      <input
                        type="text"
                        value={s.biodata.namaLengkap}
                        placeholder="Nama calon siswa..."
                        onChange={(e) =>
                          updateStudent(s.id, (prev) => ({
                            ...prev,
                            biodata: { ...prev.biodata, namaLengkap: e.target.value },
                          }))
                        }
                        className="emboss-input w-36 rounded-lg px-2 py-1.5 text-xs"
                      />
                    </td>

                    <td className="py-2.5 pr-2">
                      <select
                        value={s.biodata.jenjang}
                        onChange={(e) =>
                          updateStudent(s.id, (prev) => ({
                            ...prev,
                            biodata: {
                              ...prev.biodata,
                              jenjang: e.target.value as '' | Jenjang,
                            },
                          }))
                        }
                        className="emboss-input rounded-lg px-2 py-1.5 text-xs font-bold"
                      >
                        <option value="">Belum pilih</option>
                        <option value="Paket A">Paket A</option>
                        <option value="Paket B">Paket B</option>
                        <option value="Paket C">Paket C</option>
                      </select>
                    </td>

                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopyCredentials(s)}
                          className="emboss-btn-soft inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-700"
                          title="Salin pesan kredensial untuk WA siswa"
                        >
                          {copiedId === s.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" /> Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>

                        {!isPublished ? (
                          <button
                            type="button"
                            onClick={() => {
                              publishStudent(s.id, true);
                              pushToast({
                                type: 'success',
                                title: `Akun @${s.username} berhasil di-Publish!`,
                              });
                            }}
                            className="emboss-btn-primary inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-extrabold"
                          >
                            <Send className="h-3.5 w-3.5" /> Publish ke Siswa
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              publishStudent(s.id, false);
                              pushToast({
                                type: 'info',
                                title: `Akun @${s.username} dikembalikan ke Draft.`,
                              });
                            }}
                            className="emboss-btn-soft inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-amber-800"
                            title="Nonaktifkan kembali ke Draft"
                          >
                            <Undo2 className="h-3.5 w-3.5" /> Draft
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Hapus permanen akun siswa @${s.username} beserta riwayatnya?`
                              )
                            ) {
                              deleteStudent(s.id);
                              pushToast({ type: 'info', title: `Akun @${s.username} dihapus.` });
                            }
                          }}
                          className="emboss-btn-soft shrink-0 rounded-lg p-1.5 text-rose-600"
                          title="Hapus akun"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
