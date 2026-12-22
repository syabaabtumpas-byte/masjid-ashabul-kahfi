import { useEffect, useState, type ChangeEvent } from 'react';
import { Image as ImageIcon, Info, LoaderCircle, QrCode, Save, Trash2, Upload } from 'lucide-react';
import { processImage } from '../../lib/image';
import { uploadImage } from '../../lib/api';
import { assetUrl } from '../../lib/url';
import { AdminPageHead, type AdminTabProps } from '../../components/admin';

interface MediaForm {
  kajianPosterUrl: string;
  qrisImageUrl: string;
}

const pickForm = (settings: AdminTabProps['state']['settings']): MediaForm => ({
  kajianPosterUrl: settings.kajianPosterUrl || '',
  qrisImageUrl: settings.qrisImageUrl || '',
});

export default function MediaAdmin({ state, token, commit, saving, notify }: AdminTabProps) {
  const [form, setForm] = useState<MediaForm>(() => pickForm(state.settings));
  const [posterBusy, setPosterBusy] = useState(false);
  const [qrisBusy, setQrisBusy] = useState(false);

  useEffect(() => {
    setForm(pickForm(state.settings));
  }, [state.settings]);

  const dirty = JSON.stringify(form) !== JSON.stringify(pickForm(state.settings));

  const handleUpload = async (kind: 'poster' | 'qris', event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const isPoster = kind === 'poster';
    const setBusy = isPoster ? setPosterBusy : setQrisBusy;
    setBusy(true);
    try {
      const dataUrl = await processImage(
        file,
        isPoster
          ? { maxLength: 900_000, maxDim: 1400, preserveAlpha: false, quality: 0.86 }
          : { maxLength: 850_000, maxDim: 1200, preserveAlpha: true, quality: 0.9 },
      );
      const url = await uploadImage(token, dataUrl);
      setForm((prev) => ({
        ...prev,
        ...(isPoster ? { kajianPosterUrl: url } : { qrisImageUrl: url }),
      }));
      notify('success', isPoster
        ? 'Pamflet kajian terunggah. Klik Simpan Perubahan untuk menampilkannya.'
        : 'Gambar QRIS terunggah. Klik Simpan Perubahan untuk menampilkannya.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gambar gagal diunggah.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const next: MediaForm = {
      kajianPosterUrl: form.kajianPosterUrl.trim(),
      qrisImageUrl: form.qrisImageUrl.trim(),
    };
    const ok = await commit(
      (draft) => ({ ...draft, settings: { ...draft.settings, ...next } }),
      'Pamflet kajian dan QRIS masjid berhasil disimpan.',
    );
    if (ok) setForm(next);
  };

  return (
    <>
      <AdminPageHead
        title="Pamflet Kajian & QRIS Masjid"
        desc="Unggah pamflet kajian untuk halaman Ta'lim dan gambar QRIS untuk halaman Keuangan serta footer portal."
      />

      <div className="settings-layout">
        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><ImageIcon size={20} /></span>
            <div>
              <h2>Gambar Pamflet &amp; QRIS</h2>
              <p>Gambar dikompresi otomatis agar portal tetap cepat. Format PNG, JPG, atau WEBP, maksimal 12 MB sebelum dikompresi.</p>
            </div>
          </div>

          <div className="media-upload-grid">
            <div className="image-upload-card">
              <div className="media-preview">
                {form.kajianPosterUrl ? (
                  <img src={assetUrl(form.kajianPosterUrl)} alt="Pratinjau pamflet kajian" />
                ) : (
                  <span className="media-preview__empty">
                    <ImageIcon size={30} />
                    Belum ada pamflet kajian
                  </span>
                )}
              </div>
              <div className="image-upload-card__body">
                <strong>Pamflet Kajian</strong>
                <p>Tampil di halaman Ta'lim &amp; Kajian publik. Disarankan gambar potret atau persegi agar poster mudah dibaca.</p>
                <div className="image-upload-card__actions">
                  <label className="btn btn--outline btn--sm">
                    {posterBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                    {posterBusy ? 'Mengunggah…' : form.kajianPosterUrl ? 'Ganti Pamflet' : 'Unggah Pamflet'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleUpload('poster', e)}
                      hidden
                      disabled={posterBusy}
                    />
                  </label>
                  {form.kajianPosterUrl && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setForm((prev) => ({ ...prev, kajianPosterUrl: '' }))}
                    >
                      <Trash2 size={15} /> Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="image-upload-card">
              <div className="media-preview media-preview--qris">
                {form.qrisImageUrl ? (
                  <img src={assetUrl(form.qrisImageUrl)} alt="Pratinjau QRIS masjid" />
                ) : (
                  <span className="media-preview__empty">
                    <QrCode size={30} />
                    Belum ada gambar QRIS
                  </span>
                )}
              </div>
              <div className="image-upload-card__body">
                <strong>QRIS Masjid</strong>
                <p>Gunakan gambar QRIS resmi. Tampil di halaman Keuangan dan bagian Rekening Infaq di footer portal.</p>
                <div className="image-upload-card__actions">
                  <label className="btn btn--outline btn--sm">
                    {qrisBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                    {qrisBusy ? 'Mengunggah…' : form.qrisImageUrl ? 'Ganti QRIS' : 'Unggah QRIS'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleUpload('qris', e)}
                      hidden
                      disabled={qrisBusy}
                    />
                  </label>
                  {form.qrisImageUrl && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setForm((prev) => ({ ...prev, qrisImageUrl: '' }))}
                    >
                      <Trash2 size={15} /> Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="info-box">
            <Info size={18} />
            <p>Setelah gambar diunggah, tekan <strong>Simpan Perubahan</strong> agar pamflet dan QRIS tampil di portal jamaah. Jamaah dapat membuka gambar dalam ukuran penuh dengan menekannya.</p>
          </div>
        </section>
      </div>

      <div className="settings-savebar">
        <span>{dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan sudah tersimpan.'}</span>
        <div>
          <button
            type="button"
            className="btn btn--outline"
            disabled={!dirty || saving || posterBusy || qrisBusy}
            onClick={() => setForm(pickForm(state.settings))}
          >
            Batalkan
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!dirty || saving || posterBusy || qrisBusy}
            onClick={() => void save()}
          >
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} Simpan Perubahan
          </button>
        </div>
      </div>
    </>
  );
}
