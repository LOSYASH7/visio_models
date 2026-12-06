import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../../types/user';
import { computeStats, loadHistory, sampleHistory } from '../../utils/detectionHistory';
import type { DetectionRecord } from '../../utils/detectionHistory';
import { IconArrowUpRight, IconCamera, IconFile, IconScan, IconUpload } from '../../components/ui/Icons';

interface HomeOverviewProps {
  user: User | null;
  onOpenDetection: (mode: 'upload' | 'camera') => void;
  onOpenDocuments: () => void;
}

const SERIES_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
const OTHER_COLOR = 'var(--c5)';

const CLASS_EMOJI: Record<string, string> = {
  person: '🧍', car: '🚗', bus: '🚌', truck: '🚚', bicycle: '🚲', motorcycle: '🏍️', dog: '🐕', cat: '🐈',
  bird: '🐦', laptop: '💻', 'cell phone': '📱', cup: '☕', bottle: '🍾', chair: '🪑', couch: '🛋️',
  'traffic light': '🚦', keyboard: '⌨️', mouse: '🖱️', tv: '📺', book: '📕',
};

function formatNumber(n: number, lng: string, digits = 0) {
  return new Intl.NumberFormat(lng, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

function recordTotal(r: DetectionRecord) {
  return Object.values(r.counts).reduce((a, b) => a + b, 0);
}

// Полукруглый «спидометр» из сегментов по классам
function Gauge({ parts }: { parts: Array<{ value: number; color: string }> }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 80;
  const cx = 100;
  const cy = 95;
  const gap = 0.035; // зазор между сегментами (радианы)
  let angle = Math.PI;
  const arcs = parts.map((p, i) => {
    const sweep = (p.value / total) * Math.PI;
    const start = angle + (i === 0 ? 0 : gap / 2);
    const end = angle + sweep - (i === parts.length - 1 ? 0 : gap / 2);
    angle += sweep;
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return { d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`, color: p.color };
  });
  return (
    <svg viewBox="0 0 200 105" className="vz-gauge" aria-hidden>
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} stroke="rgba(255,255,255,0.06)" strokeWidth="14" fill="none" />
      {arcs.map((a, i) => (
        <path key={i} d={a.d} stroke={a.color} strokeWidth="14" fill="none" strokeLinecap="butt" />
      ))}
    </svg>
  );
}

const HomeOverview = ({ user, onOpenDetection, onOpenDocuments }: HomeOverviewProps) => {
  const { t, i18n } = useTranslation('dashboard');
  const lng = i18n.language || 'en';
  const [filter, setFilter] = useState<'all' | 'image' | 'camera'>('all');

  const { history, isSample } = useMemo(() => {
    const real = loadHistory();
    return real.length ? { history: real, isSample: false } : { history: sampleHistory(), isSample: true };
  }, []);
  const stats = useMemo(() => computeStats(history), [history]);

  const topClasses = stats.byClass.slice(0, 3);
  const otherCount = stats.byClass.slice(3).reduce((a, [, n]) => a + n, 0);
  const gaugeParts = [
    ...topClasses.map(([, n], i) => ({ value: n, color: SERIES_COLORS[i] })),
    ...(otherCount ? [{ value: otherCount, color: OTHER_COLOR }] : []),
  ];
  const legend = [
    ...topClasses.map(([cls, n], i) => ({ label: cls, value: n, color: SERIES_COLORS[i] })),
    ...(otherCount ? [{ label: t('home.other'), value: otherCount, color: OTHER_COLOR }] : []),
  ];

  // Стек-график по дням: топ-4 класса + «остальные»
  const chartClasses = stats.byClass.slice(0, 4).map(([c]) => c);
  // «Красивый» максимум шкалы: 4 деления с шагом 1, 2, 5, 10, 20…
  const rawMax = Math.max(1, ...stats.byDay.map((d) => d.total));
  const pow = 10 ** Math.floor(Math.log10(rawMax / 4 || 1));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s * 4 >= rawMax) || rawMax / 4;
  const maxDay = Math.max(4, Math.ceil(step) * 4);
  const weekday = new Intl.DateTimeFormat(lng, { weekday: 'short' });
  const timeFmt = new Intl.DateTimeFormat(lng, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // Мини-график в главной карточке: объекты в последних 24 распознаваниях
  const spark = history.slice(0, 24).map(recordTotal).reverse();
  while (spark.length < 24) spark.unshift(0);
  const sparkMax = Math.max(1, ...spark);

  const recent = history.filter((r) => filter === 'all' || r.source === filter).slice(0, 6);
  const confidencePct = Math.round(stats.avgScore * 100);

  return (
    <div className="vz-home">
      {isSample && (
        <div className="vz-sample-note">
          <span className="vz-chip">{t('home.sample')}</span>
          {t('home.sampleHint')}
        </div>
      )}

      <div className="vz-grid">
        {/* ===== Левая колонка ===== */}
        <div className="vz-col">
          <div className="vz-card vz-stat">
            <div className="vz-card-head">
              <span>{t('home.images')}</span>
              <span className="vz-badge">+{stats.imagesToday} {t('home.today')}</span>
            </div>
            <div className="vz-stat-value">{formatNumber(stats.images, lng)}</div>
          </div>

          <div className="vz-card vz-stat">
            <div className="vz-card-head">
              <span>{t('home.objects')}</span>
              <span className="vz-badge">+{stats.objectsToday} {t('home.today')}</span>
            </div>
            <div className="vz-stat-value">{formatNumber(stats.objects, lng)}</div>
          </div>

          <div className="vz-card vz-gauge-card">
            <div className="vz-card-head">
              <span className="vz-card-title">{t('home.topClasses')}</span>
              <button className="vz-icon-btn" onClick={() => onOpenDetection('upload')} aria-label={t('home.startYOLO')}>
                <IconArrowUpRight size={16} />
              </button>
            </div>
            <div className="vz-gauge-wrap">
              <Gauge parts={gaugeParts} />
              <div className="vz-gauge-center">
                <div className="vz-gauge-value">{formatNumber(stats.objects, lng)}</div>
                <div className="vz-muted-sm">{t('home.objectsShort')}</div>
              </div>
            </div>
            <ul className="vz-legend">
              {legend.map((l) => (
                <li key={l.label}>
                  <span className="vz-dot" style={{ background: l.color }} />
                  <span className="vz-legend-label">{l.label}</span>
                  <span className="vz-legend-value">{Math.round((l.value / (stats.objects || 1)) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="vz-card">
            <div className="vz-card-head">
              <span className="vz-card-title">{t('home.quickActions')}</span>
            </div>
            <div className="vz-quick">
              <button className="vz-quick-btn" onClick={() => onOpenDetection('upload')}>
                <span className="vz-quick-icon"><IconUpload size={18} /></span>
                {t('home.actionPhoto')}
              </button>
              <button className="vz-quick-btn" onClick={() => onOpenDetection('camera')}>
                <span className="vz-quick-icon"><IconCamera size={18} /></span>
                {t('home.actionCamera')}
              </button>
              <button className="vz-quick-btn" onClick={onOpenDocuments}>
                <span className="vz-quick-icon"><IconFile size={18} /></span>
                {t('home.actionDocs')}
              </button>
            </div>
          </div>
        </div>

        {/* ===== Центральная колонка ===== */}
        <div className="vz-col">
          <div className="vz-card vz-hero">
            <div className="vz-card-head">
              <span>{t('home.heroTitle')}</span>
              <button className="vz-icon-btn vz-icon-btn--light" onClick={() => onOpenDetection('upload')} aria-label={t('home.startYOLO')}>
                <IconArrowUpRight size={16} />
              </button>
            </div>
            <div className="vz-hero-value">
              {formatNumber(stats.objects, lng)}
              <span className="vz-hero-unit"> {t('home.objectsShort')}</span>
            </div>
            <div className="vz-hero-foot">
              <div className="vz-hero-chips">
                <span className="vz-hero-chip">▲ {formatNumber(stats.objectsToday, lng)} {t('home.today')}</span>
                <span className="vz-hero-chip">
                  {t('home.hello')}, {user?.name || user?.fio || user?.email}
                </span>
              </div>
              <div className="vz-spark" aria-hidden>
                {spark.map((v, i) => (
                  <span key={i} style={{ height: `${18 + (v / sparkMax) * 82}%` }} />
                ))}
              </div>
            </div>
          </div>

          <div className="vz-row-2">
            <div className="vz-card vz-goal">
              <div className="vz-goal-fill" style={{ width: `${confidencePct}%` }} />
              <div className="vz-card-head">
                <span>{t('home.confidence')}</span>
              </div>
              <div className="vz-stat-value">
                {confidencePct}
                <span className="vz-unit">%</span>
              </div>
            </div>
            <div className="vz-card">
              <div className="vz-card-head">
                <span>{t('home.speed')}</span>
                <span className="vz-badge">TF.js</span>
              </div>
              <div className="vz-stat-value">
                {formatNumber(stats.avgMs, lng)}
                <span className="vz-unit"> ms</span>
              </div>
            </div>
          </div>

          <div className="vz-card vz-chart-card">
            <div className="vz-card-head">
              <span className="vz-card-title">{t('home.byDay')}</span>
              <span className="vz-muted-sm">{t('home.last7')}</span>
            </div>
            <div className="vz-chart">
              <div className="vz-chart-grid">
                {[1, 0.75, 0.5, 0.25, 0].map((f) => (
                  <div key={f} className="vz-chart-line">
                    <span>{Math.round(maxDay * f)}</span>
                  </div>
                ))}
              </div>
              <div className="vz-chart-bars">
                {stats.byDay.map((d) => {
                  const other = d.total - chartClasses.reduce((a, c) => a + (d.parts[c] || 0), 0);
                  const segments = [
                    ...chartClasses.map((c, i) => ({ v: d.parts[c] || 0, color: SERIES_COLORS[i] })),
                    { v: other, color: OTHER_COLOR },
                  ].filter((s) => s.v > 0);
                  return (
                    <div key={d.date.toISOString()} className="vz-bar-col">
                      <div className="vz-bar-track">
                        <div className="vz-bar" style={{ height: `${(d.total / maxDay) * 100}%` }} title={`${d.total}`}>
                          {segments.map((s, i) => (
                            <span key={i} style={{ flexGrow: s.v, background: s.color }} />
                          ))}
                        </div>
                      </div>
                      <span className="vz-bar-label">{weekday.format(d.date)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <ul className="vz-legend vz-legend--row">
              {chartClasses.map((c, i) => (
                <li key={c}>
                  <span className="vz-dot" style={{ background: SERIES_COLORS[i] }} />
                  {c}
                </li>
              ))}
              <li>
                <span className="vz-dot" style={{ background: OTHER_COLOR }} />
                {t('home.other')}
              </li>
            </ul>
          </div>
        </div>

        {/* ===== Правая колонка ===== */}
        <div className="vz-col">
          <div className="vz-card vz-history">
            <div className="vz-card-head">
              <span className="vz-card-title">{t('home.history')}</span>
              <button className="vz-icon-btn" onClick={() => onOpenDetection('upload')} aria-label={t('home.startYOLO')}>
                <IconArrowUpRight size={16} />
              </button>
            </div>
            <div className="vz-segmented">
              {(['all', 'image', 'camera'] as const).map((f) => (
                <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
                  {t(`home.filter.${f}`)}
                </button>
              ))}
            </div>
            <ul className="vz-list">
              {recent.length === 0 && <li className="vz-muted-sm">{t('home.noHistory')}</li>}
              {recent.map((r) => {
                const top = Object.entries(r.counts).sort((a, b) => b[1] - a[1]);
                const main = top[0]?.[0] || '—';
                return (
                  <li key={r.id} className="vz-list-item">
                    <span className="vz-list-icon">{CLASS_EMOJI[main] || '🎯'}</span>
                    <div className="vz-list-text">
                      <div className="vz-list-title">
                        {top.slice(0, 2).map(([c, n]) => `${c} × ${n}`).join(', ') || t('home.nothing')}
                      </div>
                      <div className="vz-muted-sm">
                        {r.source === 'camera' ? t('home.filter.camera') : r.fileName || t('home.filter.image')} ·{' '}
                        {timeFmt.format(new Date(r.createdAt))}
                      </div>
                    </div>
                    <span className="vz-list-value">+{recordTotal(r)}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="vz-card vz-model-card">
            <div className="vz-card-head">
              <span className="vz-model-brand">
                <IconScan size={18} /> COCO-SSD
              </span>
              <span className="vz-icon-btn vz-icon-btn--glass">
                <IconArrowUpRight size={16} />
              </span>
            </div>
            <div className="vz-model-value">
              80<span className="vz-unit"> {t('home.classesShort')}</span>
            </div>
            <div className="vz-model-chips">
              <span>TensorFlow.js</span>
              <span>mobilenet v2</span>
              <span>{t('home.offline')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeOverview;
