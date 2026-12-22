import { useEffect, useState, type ChangeEvent } from 'react';
import { Info, LoaderCircle, QrCode, Save, Trash2, Upload } from 'lucide-react';
import { processImage } from '../../lib/image';
import { uploadImage } from '../../lib/api';
import { assetUrl } from '../../lib/url';
import { AdminPageHead, type AdminTabProps } from '../../components/admin';

export default function MediaAdmin({ state, token, commit, saving, notify }: AdminTabProps) {
  const savedUrl = state.settings.qrisImageUrl || '';
  const [qrisUrl, setQrisUrl] = useState(savedUrl);
  const [qrisBusy, setQrisBusy] = useState(false);

  useEffect(() => {
    setQrisUrl(state.settings.qrisImageUrl || '');
  }, [state.settings.qrisImageUrl]);

  const dirty = qrisUrl.trim() !== savedUrl;

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setQrisBusy(true);
    try {
      const dataUrl = await processImage(
        file,
        { maxLength: 850_000, maxDim: 1200, preserveAlpha: true, quality: 0.9 },
      );
      const url = await uploadImage(token, dataUrl);
      setQrisUrl(url);
      notify('success', 'Gambar QRIS terunggah. Klik Simpan Perubahan untuk menampilkannya.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gambar gagal diunggah.');
    } finally {
      setQrisBusy(false);
    }
  };

  const save = async () => {
    const next = qrisUrl.trim();
    const ok = await commit(
      (draft) => ({ ...draft, settings: { ...draft.settings, qrisImageUrl: next } }),
      'Gambar QRIS masjid berhasil disimpan.',
    );
    if (ok) setQrisUrl(next);
  };

  return (
    <>
      <AdminPageHead
        title="QRIS Masjid"
        desc="Unggah gambar QRIS resmi untuk halaman Keuangan, footer portal, dan Mode TV."
      />

      <div className="settings-layout">
        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><QrCode size={20} /></span>
            <div>
              <h2>Gambar QRIS Masjid</h2>
              <p>Gambar dikompresi otomatis agar portal tetap cepat. Format PNG, JPG, atau WEBP, maksimal 12 MB sebelum dikompresi.</p>
            </div>
          </div>

          <div className="media-upload-grid media-upload-grid--single">
            <div className="image-upload-card">
              <div className="media-preview media-preview--qris">
                {qrisUrl ? (
                  <img src={assetUrl(qrisUrl)} alt="Pratinjau QRIS masjid" />
                ) : (
                  <span className="media-preview__empty">
                    <QrCode size={30} />
                    Belum ada gambar QRIS
                  </span>
                )}
              </div>
              <div className="image-upload-card__body">
                <strong>QRIS Masjid</strong>
                <p>Gunakan gambar QRIS resmi. Tampil di halaman Keuangan, bagian Rekening Infaq di footer, dan kartu QRIS pada Mode TV.</p>
                <div className="image-upload-card__actions">
                  <label className="btn btn--outline btn--sm">
                    {qrisBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                    {qrisBusy ? 'Mengunggah…' : qrisUrl ? 'Ganti QRIS' : 'Unggah QRIS'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleUpload(e)}
                      hidden
                      disabled={qrisBusy}
                    />
                  </label>
                  {qrisUrl && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setQrisUrl('')}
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
            <p>Pamflet kajian kini diunggah per jadwal di menu <strong>Ta'lim &amp; Kajian</strong>. Setiap pamflet tampil sesuai jadwal kajiannya di halaman Ta'lim, beranda, dan Mode TV.</p>
          </div>
        </section>
      </div>

      <div className="settings-savebar">
        <span>{dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan sudah tersimpan.'}</span>
        <div>
          <button
            type="button"
            className="btn btn--outline"
            disabled={!dirty || saving || qrisBusy}
            onClick={() => setQrisUrl(savedUrl)}
          >
            Batalkan
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!dirty || saving || qrisBusy}
            onClick={() => void save()}
          >
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} Simpan Perubahan
          </button>
        </div>
      </div>
    </>
  );
}
