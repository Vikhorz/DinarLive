import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../hooks/useLanguage';
import { formatMarketDate } from '../utils/marketDate';
import type { RateHistoryEntry, Translation } from '../types';

interface RateHistoryChartProps {
  history: RateHistoryEntry[];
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

export const RateHistoryChart: React.FC<RateHistoryChartProps> = ({ history, language, t }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; rate: number } | null>(null);
  const pointsRef = useRef<ChartPoint[]>([]);

  const processedData = useMemo(() => {
    if (!history || history.length === 0) return null;

    const validEntries = history.filter((entry) => Number.isFinite(Date.parse(entry.date)));
    if (validEntries.length === 0) return null;

    return validEntries
      .map((entry) => ({ ...entry, date: new Date(entry.date) }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [history]);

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
      const range = maxRate - minRate || 1;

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
        const label = Math.round(maxRate - (range / 4) * index);
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(label.toLocaleString(), 8, y + 4);
      }

      const chartPoints = processedData.map((entry, index) => {
        const x = padding.left + ((width - padding.left - padding.right) / (processedData.length - 1)) * index;
        const y = padding.top + (1 - (entry.rate - minRate) / range) * (height - padding.top - padding.bottom);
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
      chartPoints.forEach((point) => {
        const dayLabel = point.date.toLocaleDateString(language, { day: 'numeric', timeZone: 'UTC' });
        ctx.fillText(dayLabel, point.x - 6, height - 14);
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
  }, [processedData, language]);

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
    <div className="theme-chart theme-surface-card theme-border theme-shadow-soft relative w-full overflow-hidden rounded-lg border p-5">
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
            aria-label={t.rateHistoryTitle}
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
            <tbody>
              {processedData.map((entry, index) => (
                <tr key={`${entry.date.toISOString()}-${index}`} className="theme-border border-b last:border-b-0">
                  <td className="px-3 py-2">{formatDate(entry.date)}</td>
                  <td className="font-data px-3 py-2 text-right" dir="ltr">{formatRate(entry.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
