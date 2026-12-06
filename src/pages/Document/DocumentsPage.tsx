import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getDocuments, deleteDocument, uploadFile, getDownloadUrl } from '../../api/documents';
import type { Document, DocumentFilter } from '../../api/documents';
import { getDemoDocuments } from '../../api/demoDocuments';
import { useAuth } from '../../hooks/useAuth';
import { SEO } from '../../components/SEO';
import { useTranslation } from 'react-i18next';
import styles from './Documents.module.css';

const DocumentsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isGuest = Boolean(user?.isGuest);
  const { t, i18n } = useTranslation('dashboard');

  const filters: DocumentFilter = {
    status: searchParams.get('status') || '',
    search: searchParams.get('search') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    page: parseInt(searchParams.get('page') || '0'),
    size: parseInt(searchParams.get('size') || '10'),
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortDir: (searchParams.get('sortDir') as 'asc' | 'desc') || 'desc',
  };

  const setFilter = (key: keyof DocumentFilter, value: string | number) => {
    const newParams = new URLSearchParams(searchParams);
    if (value && value !== '') newParams.set(key, String(value));
    else newParams.delete(key);
    if (key !== 'page') newParams.set('page', '0');
    setSearchParams(newParams);
  };

  useEffect(() => {
    if (isGuest) {
      const res = getDemoDocuments(filters, i18n.language);
      setDocuments(res.content);
      setTotal(res.totalElements);
      return;
    }
    setLoading(true);
    getDocuments(filters)
      .then((res) => {
        setDocuments(res.data.content);
        setTotal(res.data.totalElements);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
    // filters вычисляются из searchParams, поэтому достаточно следить за ними
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isGuest, i18n.language]);

  const handleDelete = async (id: number) => {
    if (!confirm(t('documents.confirmDelete'))) return;
    await deleteDocument(id);
    setFilter('page', 0);
  };

  const handleFileChange = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setUploadingId(id);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || uploadingId === null) return;
    await uploadFile(uploadingId, selectedFile);
    setSelectedFile(null);
    setUploadingId(null);
    setFilter('page', filters.page);
  };

  const handleDownload = async (id: number) => {
    const res = await getDownloadUrl(id);
    window.open(res.data.url, '_blank');
  };

  const totalPages = Math.ceil(total / filters.size);
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <>
      <SEO title={`${t('documents.title')} | VISIO`} description={t('documents.title')} noindex />
      <div className={styles.page}>
        {isGuest && <div className={styles.notice}>{t('documents.guestNotice')}</div>}

        <div className={styles.filters}>
          <input
            className={`${styles.control} ${styles.search}`}
            type="text"
            placeholder={t('documents.search')}
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
          <select className={styles.control} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">{t('documents.allStatuses')}</option>
            <option value="draft">{t('documents.status.draft')}</option>
            <option value="published">{t('documents.status.published')}</option>
            <option value="archived">{t('documents.status.archived')}</option>
          </select>
          <input className={styles.control} type="date" value={filters.dateFrom} onChange={(e) => setFilter('dateFrom', e.target.value)} />
          <input className={styles.control} type="date" value={filters.dateTo} onChange={(e) => setFilter('dateTo', e.target.value)} />
          <select className={styles.control} value={filters.sortBy} onChange={(e) => setFilter('sortBy', e.target.value)}>
            <option value="createdAt">{t('documents.sortDate')}</option>
            <option value="title">{t('documents.sortTitle')}</option>
          </select>
          <select className={styles.control} value={filters.sortDir} onChange={(e) => setFilter('sortDir', e.target.value)}>
            <option value="desc">{t('documents.desc')}</option>
            <option value="asc">{t('documents.asc')}</option>
          </select>
          <select className={styles.control} value={filters.size} onChange={(e) => setFilter('size', Number(e.target.value))}>
            <option value="5">5 / {t('documents.perPage')}</option>
            <option value="10">10 / {t('documents.perPage')}</option>
            <option value="20">20 / {t('documents.perPage')}</option>
          </select>
        </div>

        <div className={styles.tableCard}>
          {loading && <div className={styles.loading}>{t('documents.loading')}</div>}
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('documents.col.title')}</th>
                <th>{t('documents.col.status')}</th>
                <th>{t('documents.col.date')}</th>
                <th>{t('documents.col.owner')}</th>
                <th>{t('documents.col.file')}</th>
                <th aria-label={t('documents.col.actions')} />
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <div className={styles.docTitle}>{doc.title}</div>
                    <div className={styles.docDesc}>{doc.description}</div>
                  </td>
                  <td>
                    <span className={`${styles.status} ${styles[`status_${doc.status}`] || ''}`}>
                      {t(`documents.status.${doc.status}`, doc.status)}
                    </span>
                  </td>
                  <td className={styles.muted}>{dateFmt.format(new Date(doc.createdAt))}</td>
                  <td>
                    <span className={styles.owner}>
                      <span className={styles.ownerAvatar}>{doc.owner.fio.charAt(0)}</span>
                      {doc.owner.fio}
                    </span>
                  </td>
                  <td>
                    {isGuest ? (
                      <span className={styles.muted}>{doc.fileKey ? 'PDF' : '—'}</span>
                    ) : doc.fileKey ? (
                      <button className={styles.btn} onClick={() => handleDownload(doc.id)}>
                        {t('documents.download')}
                      </button>
                    ) : (
                      <div className={styles.upload}>
                        <input type="file" className={styles.fileInput} onChange={(e) => handleFileChange(doc.id, e)} />
                        {uploadingId === doc.id && selectedFile && (
                          <button className={styles.btn} onClick={handleUpload}>
                            {t('documents.upload')}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className={styles.actions}>
                    {!isGuest && (isAdmin || doc.owner.id === user?.id) && (
                      <button className={`${styles.btn} ${styles.btnDanger}`} onClick={() => handleDelete(doc.id)}>
                        {t('documents.delete')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && documents.length === 0 && (
                <tr>
                  <td colSpan={6} className={styles.empty}>
                    {t('documents.empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className={styles.pagination}>
            <button className={styles.btn} disabled={filters.page === 0} onClick={() => setFilter('page', filters.page - 1)}>
              ←
            </button>
            <span className={styles.muted}>
              {filters.page + 1} / {totalPages}
            </span>
            <button className={styles.btn} disabled={filters.page + 1 >= totalPages} onClick={() => setFilter('page', filters.page + 1)}>
              →
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default DocumentsPage;
