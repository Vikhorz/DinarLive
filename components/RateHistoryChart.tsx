import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../hooks/useLanguage';
import { historyForRange, historyRanges, rangeStart, type HistoryRange } from '../utils/history';
import { formatMarketDate } from '../utils/marketDate';
import type { RateHistoryEntry, Translation } from '../types';

interface RateHistoryChartProps {
  history: RateHistoryEntry[];
  asOf?: string;
  language: Language;
  t: Translation;
}

type ChartPoint = {
  x: number;
  y: number;
  date: Date;
  rate: number;
};

const CHART_HEIGHT = 280;

const getCssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const RateHistoryChart: React.FC<RateHistoryChartProps> = ({ history, language, t, asOf }) => {
  const [range, setRange] = useState<HistoryRange>('week');
  const days = useMemo(() => history
    .filter(entry => Number.isFinite(Date.parse(entry.date)) && Number.isFinite(entry.rate))
    .map(entry => ({ ...entry, date: new Date(entry.date).toISOString().slice(0, 10) }))
    .sort((a, b) => a.date.localeCompare(b.date)), [history]);
  const end = asOf ?? days.at(-1)?.date;
  const selected = useMemo(() => end ? historyForRange(days, range, end) : [], [days, range, end]);
  const total = end ? 1 + (Date.parse(end) - Date.parse(rangeStart(range, end))) / 86400000 : 0;
  const title = range === 'week' ? t.rateHistoryTitle : t.chartNavLabel + ' · ' + t.historyPeriods[range];

  return (
    <section className="history-panel panel">
      <div className="periods" role="group" aria-label={t.chartNavLabel}>
        {historyRanges.map(key => (
          <button key={key} aria-pressed={key === range} onClick={() => setRange(key)}>
            {t.historyPeriods[key]}
          </button>
        ))}
      </div>
      {selected.length > 0 && <p className="coverage">{t.recordedDays(selected.length, total)}</p>}
      <HistoryPlot history={selected} language={language} t={t} title={title} range={range} />
    </section>
  );
};

function HistoryPlot({ history, language, t, title, range }: RateHistoryChartProps & { title: string; range: HistoryRange }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; rate: number } | null>(null);
  const pointsRef = useRef<ChartPoint[]>([]);

  const processedData = useMemo(() => history.length
    ? history.map(entry => ({ ...entry, date: new Date(entry.date) }))
    : null, [history]);

  const stats = useMemo(() => {
    if (!processedData) return null;

    const rates = processedData.map((entry) => entry.rate);
    const total = rates.reduce((sum, value) => sum + value, 0);

    return {
      high: Math.max(...rates),
      low: Math.min(...rates),
      avg: Math.round(total / rates.length),
    };
  }, [processedData]);

  useEffect(() => {
    setTooltip(null);
    pointsRef.current = [];
    if (!processedData || processedData.length < 2 || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, rect.width);
      const height = CHART_HEIGHT;
      const padding = { top: 30, right: 24, bottom: 38, left: 62 };
      const rates = processedData.map((entry) => entry.rate);
      const min = Math.min(...rates);
      const max = Math.max(...rates);
      const rangePadding = (max - min) * 0.12 || 100;
      const minRate = min - rangePadding;
      const maxRate = max + rangePadding;
      const rateSpan = maxRate - minRate || 1;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const text = getCssVar('--surface-accent');
      const muted = getCssVar('--surface-text-muted');
      const grid = getCssVar('--chart-grid');
      const surface = getCssVar('--surface-muted');
      const fillStart = getCssVar('--chart-fill-start');
      const fillEnd = getCssVar('--chart-fill-end');

      ctx.fillStyle = surface;
      ctx.fillRect(0, 0, width, height);
      ctx.lineWidth = 1;
      ctx.strokeStyle = grid;
      ctx.fillStyle = muted;
      ctx.font = '700 11px "JetBrains Mono Variable", "Noto Kufi Arabic Variable", monospace';

      for (let index = 0; index <= 4; index += 1) {
        const y = padding.top + ((height - padding.top - padding.bottom) / 4) * index;
        const label = Math.round(maxRate - (rateSpan / 4) * index);
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(label.toLocaleString(), 8, y + 4);
      }

      const firstTime = processedData[0].date.getTime();
      const span = processedData[processedData.length - 1].date.getTime() - firstTime || 1;
      const chartPoints = processedData.map(entry => {
        const x = padding.left + (width - padding.left - padding.right) * (entry.date.getTime() - firstTime) / span;
        const y = padding.top + (1 - (entry.rate - minRate) / rateSpan) * (height - padding.top - padding.bottom);
        return { x, y, date: entry.date, rate: entry.rate };
      });
      pointsRef.current = chartPoints;

      const path = new Path2D();
      chartPoints.forEach((point, index) => {
        if (index === 0) {
          path.moveTo(point.x, point.y);
          return;
        }

        const previous = chartPoints[index - 1];
        const controlX = (previous.x + point.x) / 2;
        path.bezierCurveTo(controlX, previous.y, controlX, point.y, point.x, point.y);
      });

      const area = new Path2D(path);
      area.lineTo(chartPoints[chartPoints.length - 1].x, height - padding.bottom);
      area.lineTo(chartPoints[0].x, height - padding.bottom);
      area.closePath();

      const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
      gradient.addColorStop(0, fillStart);
      gradient.addColorStop(1, fillEnd);
      ctx.fillStyle = gradient;
      ctx.fill(area);

      ctx.strokeStyle = text;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(path);

      const endpoint = chartPoints[chartPoints.length - 1];
      ctx.beginPath();
      ctx.arc(endpoint.x, endpoint.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = text;
      ctx.fill();

      ctx.fillStyle = muted;
      ctx.font = '700 10px "JetBrains Mono Variable", "Noto Kufi Arabic Variable", monospace';
      const spacing = range === 'week' ? 22 : 48;
      let lastX = -Infinity;
      chartPoints.forEach((point, index) => {
        const last = index === chartPoints.length - 1;
        if (width > 1 && !last && index && (point.x - lastX < spacing || endpoint.x - point.x < spacing)) return;
        const label = range === 'week'
          ? point.date.toLocaleDateString(language, { day: 'numeric', timeZone: 'UTC' })
          : [point.date.getUTCDate(), point.date.getUTCMonth() + 1].map(n => String(n).padStart(2, '0')).join('/');
        ctx.fillText(label, point.x - label.length * 3, height - 14);
        lastX = point.x;
      });
    };

    draw();

    const resizeObserver = new ResizeObserver(draw);
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(draw);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [processedData, language, range]);

  // Pointer movement updates the tooltip independently of the daily table.
  const rows = useMemo(() => processedData?.map(entry => (
    <tr key={entry.date.toISOString()} className="theme-border border-b last:border-b-0">
      <td className="px-3 py-2">{formatMarketDate(entry.date, language)}</td>
      <td className="font-data px-3 py-2 text-right" dir="ltr">
        {entry.rate.toLocaleString(language === 'ku' ? 'en-US' : language)}
      </td>
    </tr>
  )), [processedData, language]);

  if (!processedData || !stats) {
    return <p className="theme-text-secondary py-4 text-center text-sm">{t.noHistoryData}</p>;
  }

  const formatDate = (date: Date) => formatMarketDate(date, language);
  const formatRate = (rate: number) => rate.toLocaleString(language === 'ku' ? 'en-US' : language);

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || pointsRef.current.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const closest = pointsRef.current.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best), pointsRef.current[0]);

    setTooltip({
      x: closest.x,
      y: closest.y,
      date: formatDate(closest.date),
      rate: closest.rate,
    });
  };

  return (
    <div className="theme-chart relative w-full">
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="theme-surface-muted theme-border rounded-lg border p-3">
          <p className="theme-text-secondary font-data text-[10px] font-black uppercase">{t.highLabel}</p>
          <p className="theme-text-primary font-data mt-1 text-sm font-black" dir="ltr">{formatRate(stats.high)}</p>
        </div>
        <div className="theme-surface-muted theme-border rounded-lg border p-3">
          <p className="theme-text-secondary font-data text-[10px] font-black uppercase">{t.lowLabel}</p>
          <p className="theme-text-primary font-data mt-1 text-sm font-black" dir="ltr">{formatRate(stats.low)}</p>
        </div>
        <div className="theme-surface-muted theme-border rounded-lg border p-3">
          <p className="theme-text-secondary font-data text-[10px] font-black uppercase">{t.averageLabel}</p>
          <p className="theme-text-primary font-data mt-1 text-sm font-black" dir="ltr">{formatRate(stats.avg)}</p>
        </div>
      </div>

      <p className="theme-text-secondary mb-4 text-sm">
        {processedData.length === 1
          ? t.chartSingleEntrySummary(formatDate(processedData[0].date), formatRate(processedData[0].rate))
          : t.chartRangeSummary(
              formatDate(processedData[0].date),
              formatDate(processedData[processedData.length - 1].date),
              formatRate(stats.avg),
            )}
      </p>

      {processedData.length > 1 && (
        <div className="relative" dir="ltr">
          <canvas
            ref={canvasRef}
            className="theme-surface-muted theme-border block h-[280px] w-full rounded-lg border"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTooltip(null)}
            aria-label={title}
          />

          {tooltip && (
            <div
              className="theme-tooltip pointer-events-none absolute rounded-lg border p-2 text-center shadow-xl"
              style={{
                left: `clamp(70px, ${tooltip.x}px, 100% - 70px)`,
                top: `${tooltip.y}px`,
                transform: tooltip.y < 68 ? 'translate(-50%, 12%)' : 'translate(-50%, -112%)',
              }}
            >
              <p className="font-data text-xs font-black">{formatRate(tooltip.rate)}</p>
              <p dir="auto" className="mt-1 whitespace-nowrap text-[9px] opacity-70">{tooltip.date}</p>
            </div>
          )}
        </div>
      )}

      <details className="theme-border mt-4 rounded-lg border">
        <summary className="theme-focus cursor-pointer px-4 py-3 text-sm font-bold">{t.dailyRatesDisclosure}</summary>
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="theme-border border-b">
                <th scope="col" className="px-3 py-2 font-bold">{t.dateColumn}</th>
                <th scope="col" className="px-3 py-2 text-right font-bold">{t.rateColumn}</th>
              </tr>
            </thead>
            <tbody>{rows}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
