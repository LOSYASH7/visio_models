import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DetectedObject, ObjectDetection as CocoModel } from '@tensorflow-models/coco-ssd';
import { addToHistory } from '../../../utils/detectionHistory';
import './ObjectDetection.css';

type Mode = 'upload' | 'camera';
type ModelStatus = 'loading' | 'ready' | 'error';

interface Detection {
  label: string;
  score: number;
  bbox: [number, number, number, number]; // x, y, width, height (в пикселях исходного кадра)
}

const MAX_IMAGE_SIDE = 960;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const COLORS = ['#7cc4ff', '#f0a6ff', '#9be3c2', '#ffd38a', '#b9b6ff', '#ff9f9f', '#8ee6f0', '#e6f08e'];

// Модель грузится один раз и переиспользуется между открытиями вкладки
let modelPromise: Promise<CocoModel> | null = null;
function loadModel(): Promise<CocoModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      // Динамический импорт: TensorFlow.js (~1 МБ) не попадает в основной бандл
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const cocoSsd = await import('@tensorflow-models/coco-ssd');
      return cocoSsd.load({ base: 'lite_mobilenet_v2' });
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

function colorFor(label: string): string {
  let hash = 0;
  for (const ch of label) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

function toDetections(raw: DetectedObject[]): Detection[] {
  return raw.map((d) => ({ label: d.class, score: d.score, bbox: d.bbox }));
}

function drawBoxes(ctx: CanvasRenderingContext2D, detections: Detection[]) {
  // Канвас обычно показывается уменьшенным, поэтому толщину и шрифт считаем в экранных пикселях
  const shown = ctx.canvas.clientWidth || ctx.canvas.width;
  const scale = ctx.canvas.width / shown;
  const lineWidth = Math.round(3 * scale);
  const fontSize = Math.round(14 * scale);
  ctx.lineWidth = lineWidth;
  ctx.font = `600 ${fontSize}px Inter, sans-serif`;
  ctx.textBaseline = 'top';

  for (const det of detections) {
    const [x, y, w, h] = det.bbox;
    const color = colorFor(det.label);
    const text = `${det.label} ${Math.round(det.score * 100)}%`;
    const textW = ctx.measureText(text).width + 10;
    const textH = fontSize + 8;
    const labelY = y - textH < 0 ? y : y - textH;

    ctx.strokeStyle = color;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, labelY, textW, textH);
    ctx.fillStyle = '#0b0c0e';
    ctx.fillText(text, x + 5, labelY + 4);
  }
}

const ObjectDetection = ({ initialMode = 'upload' }: { initialMode?: Mode }) => {
  const { t } = useTranslation('dashboard');
  const [mode, setMode] = useState<Mode>(initialMode);
  const [modelStatus, setModelStatus] = useState<ModelStatus>('loading');
  const [processing, setProcessing] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [hasImage, setHasImage] = useState(false);
  const [imageVersion, setImageVersion] = useState(0);
  const [error, setError] = useState('');
  const [inferenceMs, setInferenceMs] = useState<number | null>(null);
  const [minScore, setMinScore] = useState(0.5);
  const [dragOver, setDragOver] = useState(false);

  const modelRef = useRef<CocoModel | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fileNameRef = useRef<string>('');
  const recordedVersionRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const minScoreRef = useRef(minScore);
  useEffect(() => {
    minScoreRef.current = minScore;
  }, [minScore]);

  const initModel = useCallback(() => {
    setModelStatus('loading');
    setError('');
    loadModel()
      .then((model) => {
        modelRef.current = model;
        setModelStatus('ready');
      })
      .catch((err) => {
        console.error('Model loading error:', err);
        setModelStatus('error');
        setError(t('detection.modelError'));
      });
  }, [t]);

  useEffect(() => {
    initModel();
  }, [initModel]);

  // Распознавание загруженного изображения
  const detectImage = useCallback(async (record: boolean) => {
    const model = modelRef.current;
    const img = imageRef.current;
    const canvas = canvasRef.current;
    if (!model || !img || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    setProcessing(true);
    try {
      const started = performance.now();
      const raw = await model.detect(canvas, 30, minScoreRef.current);
      const ms = Math.round(performance.now() - started);
      setInferenceMs(ms);
      const result = toDetections(raw);
      if (record) {
        const counts: Record<string, number> = {};
        result.forEach((d) => (counts[d.label] = (counts[d.label] || 0) + 1));
        addToHistory({
          source: 'image',
          fileName: fileNameRef.current,
          counts,
          avgScore: result.length ? result.reduce((a, d) => a + d.score, 0) / result.length : 0,
          inferenceMs: ms,
        });
      }
      setDetections(result);
      drawBoxes(ctx, result);
    } catch (err) {
      console.error('Detection error:', err);
      setError(t('detection.detectError'));
    } finally {
      setProcessing(false);
    }
  }, [t]);

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setError(t('detection.notImage'));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(t('detection.tooLarge'));
        return;
      }
      setError('');
      fileNameRef.current = file.name;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        imageRef.current = img;
        setHasImage(true);
        setImageVersion((v) => v + 1);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setError(t('detection.notImage'));
      };
      img.src = url;
    },
    [t],
  );

  // Прогон при новой картинке и при смене порога уверенности
  useEffect(() => {
    if (mode === 'upload' && hasImage && modelStatus === 'ready') {
      // В историю пишем только новую картинку, а не перерасчёт при движении ползунка
      const isNew = recordedVersionRef.current !== imageVersion;
      recordedVersionRef.current = imageVersion;
      void detectImage(isNew);
    }
  }, [imageVersion, minScore, mode, hasImage, modelStatus, detectImage]);

  // ===== Камера =====
  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const runCameraLoop = useCallback(() => {
    const model = modelRef.current;
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!model || !video || !overlay || !streamRef.current) return;

    const tick = async () => {
      if (!streamRef.current) return;
      if (video.readyState >= 2) {
        if (overlay.width !== video.videoWidth) overlay.width = video.videoWidth;
        if (overlay.height !== video.videoHeight) overlay.height = video.videoHeight;
        const started = performance.now();
        const raw = await model.detect(video, 20, minScoreRef.current);
        setInferenceMs(Math.round(performance.now() - started));
        const result = toDetections(raw);
        setDetections(result);
        const ctx = overlay.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, overlay.width, overlay.height);
          drawBoxes(ctx, result);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startCamera = useCallback(async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      runCameraLoop();
    } catch (err) {
      console.error('Camera error:', err);
      setError(t('detection.cameraError'));
      setMode('upload');
    }
  }, [runCameraLoop, t]);

  useEffect(() => {
    if (mode === 'camera' && modelStatus === 'ready') void startCamera();
    return stopCamera;
  }, [mode, modelStatus, startCamera, stopCamera]);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setDetections([]);
    setInferenceMs(null);
    setError('');
    setMode(next);
  };

  const handleReset = () => {
    setDetections([]);
    setInferenceMs(null);
    setError('');
    setHasImage(false);
    imageRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
    setMode('upload');
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (mode === 'upload') handleFile(e.dataTransfer.files?.[0]);
  };

  // Сводка по классам: person × 3, car × 1 ...
  const summary = Object.entries(
    detections.reduce<Record<string, number>>((acc, d) => {
      acc[d.label] = (acc[d.label] || 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  const statusText =
    modelStatus === 'ready'
      ? t('detection.modelReady')
      : modelStatus === 'loading'
        ? t('detection.modelLoading')
        : t('detection.modelFailed');

  return (
    <div className="yoloContainer">
      <div className="yoloHeader">
        <p className="yoloSubtitle">{t('detection.subtitle')}</p>

        <div className="serverStatus">
          <div
            className={`statusDot ${modelStatus === 'ready' ? 'online' : modelStatus === 'error' ? 'offline' : 'checking'}`}
          />
          <span className="statusText">{statusText}</span>
          {modelStatus === 'error' && (
            <button onClick={initModel} className="refreshBtn" title={t('detection.retry')}>
              🔄
            </button>
          )}
        </div>
      </div>

      {error && <div className="errorMessage">⚠️ {error}</div>}

      <div className="yoloContent">
        <div className="controlPanel">
          <div className="tabSelector">
            <button
              className={`tabButton ${mode === 'upload' ? 'active' : ''}`}
              onClick={() => switchMode('upload')}
            >
              {t('detection.uploadTab')}
            </button>
            <button
              className={`tabButton ${mode === 'camera' ? 'active' : ''}`}
              onClick={() => switchMode('camera')}
              disabled={modelStatus !== 'ready'}
            >
              {t('detection.cameraTab')}
            </button>
          </div>

          <div className="tabContent">
            {mode === 'upload' ? (
              <div className="uploadSection">
                <div className="inputGroup">
                  <label className="inputLabel" htmlFor="detection-file">
                    {t('detection.selectImage')}
                  </label>
                  <input
                    id="detection-file"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e: ChangeEvent<HTMLInputElement>) => handleFile(e.target.files?.[0])}
                    className="fileInput"
                    disabled={processing || modelStatus !== 'ready'}
                  />
                  <p className="inputHint">{t('detection.uploadHint')}</p>
                </div>
              </div>
            ) : (
              <div className="cameraSection">
                <div className="cameraStatus">
                  <div className="statusDot active" />
                  <span className="statusText">{t('detection.cameraActive')}</span>
                </div>
                <p className="cameraHint">{t('detection.cameraHint')}</p>
              </div>
            )}

            <div className="thresholdRow">
              <label htmlFor="detection-threshold">{t('detection.threshold')}</label>
              <input
                id="detection-threshold"
                type="range"
                min={0.2}
                max={0.9}
                step={0.05}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
              />
              <strong>{Math.round(minScore * 100)}%</strong>
            </div>
          </div>

          <div className="resetSection">
            <button onClick={handleReset} className="resetButton" disabled={processing}>
              ↻ {t('detection.reset')}
            </button>
          </div>
        </div>

        <div className="previewArea">
          <div
            className={`canvasWrapper ${dragOver ? 'dragOver' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (mode === 'upload') setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            {mode === 'upload' ? (
              <canvas ref={canvasRef} className="previewCanvas" style={{ display: hasImage ? 'block' : 'none' }} />
            ) : (
              <div className="liveWrapper">
                <video ref={videoRef} className="liveVideo" playsInline muted />
                <canvas ref={overlayRef} className="liveOverlay" />
              </div>
            )}

            {(processing || modelStatus === 'loading') && (
              <div className="processingOverlay">
                <div className="spinner"></div>
                <p className="processingText">
                  {modelStatus === 'loading' ? t('detection.modelLoading') : t('detection.processing')}
                </p>
              </div>
            )}

            {mode === 'upload' && !hasImage && modelStatus === 'ready' && (
              <div className="emptyState">
                <div className="emptyIcon">🎯</div>
                <p className="emptyText">{t('detection.empty')}</p>
              </div>
            )}
          </div>

          <div className="resultsPanel">
            <h3 className="resultsTitle">{t('detection.results')}</h3>

            <div className="resultsStats">
              <div className="statItem">
                <span className="statLabel">{t('detection.found')}</span>
                <span className="statValue">{detections.length}</span>
              </div>
              <div className="statItem">
                <span className="statLabel">{t('detection.time')}</span>
                <span className="statValue">{inferenceMs !== null ? `${inferenceMs} ms` : '—'}</span>
              </div>
              <div className="statItem">
                <span className="statLabel">{t('detection.model')}</span>
                <span className="statValue">COCO-SSD</span>
              </div>
            </div>

            {summary.length > 0 && (
              <div className="classSummary">
                {summary.map(([label, count]) => (
                  <span key={label} className="classChip">
                    <span className="classChipDot" style={{ background: colorFor(label) }} />
                    {label} × {count}
                  </span>
                ))}
              </div>
            )}

            <div className="detectionsList">
              {detections.length > 0 ? (
                detections.map((det, idx) => (
                  <div key={`${det.label}-${idx}`} className="detectionItem">
                    <div className="detectionHeader">
                      <span className="detectionClass">{det.label}</span>
                      <span className="detectionConfidence">{(det.score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="detectionBar">
                      <div
                        className="detectionFill"
                        style={{ width: `${det.score * 100}%`, background: colorFor(det.label) }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="noDetections">
                  <div className="noDetectionsIcon">🔍</div>
                  <p className="noDetectionsText">
                    {processing ? t('detection.processing') : t('detection.nothing')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetection;
