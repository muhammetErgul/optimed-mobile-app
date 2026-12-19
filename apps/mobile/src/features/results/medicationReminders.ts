import type { MetricHistoryPoint } from '@optimed/shared';

export interface ParsedDoseTime {
  label: string;
  hour: number;
  minute: number;
}

const HH_MM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseDoseTimes(times: readonly string[]): ParsedDoseTime[] {
  const seen = new Set<string>();
  const parsed: ParsedDoseTime[] = [];

  for (const raw of times) {
    const trimmed = raw.trim();
    const match = HH_MM_REGEX.exec(trimmed);
    if (!match || seen.has(trimmed)) continue;
    seen.add(trimmed);
    parsed.push({
      label: trimmed,
      hour: Number(match[1]),
      minute: Number(match[2]),
    });
  }
  return parsed.sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
}

/**
 * KVKK lock-screen minimization: notification text intentionally omits diagnosis and full drug details.
 */
export function buildPrivacySafeReminderCopy(timeLabel: string): { title: string; body: string } {
  return {
    title: 'Optimed • İlaç Hatırlatıcısı',
    body: `Saat ${timeLabel} ilaç kullanım zamanınız geldi. Detaylar için uygulamayı açın.`,
  };
}

export interface ChartGeometry {
  minY: number;
  maxY: number;
  coords: {
    x: number;
    y: number;
    value: number;
    dateLabel: string;
    flag: MetricHistoryPoint['flag'];
  }[];
  refBand: { yTop: number; height: number } | null;
}

export function computeChartGeometry(
  points: readonly MetricHistoryPoint[],
  refMin: number | null,
  refMax: number | null,
  width: number,
  height: number,
  padX = 28,
  padY = 22,
): ChartGeometry {
  if (points.length === 0) {
    return { minY: 0, maxY: 1, coords: [], refBand: null };
  }

  const rawValues = points.map((p) => p.value);
  if (refMin !== null) rawValues.push(refMin);
  if (refMax !== null) rawValues.push(refMax);

  const rawMin = Math.min(...rawValues);
  const rawMax = Math.max(...rawValues);
  const span = rawMax - rawMin || Math.max(Math.abs(rawMax) * 0.2, 1);
  const minY = rawMin - span * 0.15;
  const maxY = rawMax + span * 0.15;

  const innerW = Math.max(width - padX * 2, 1);
  const innerH = Math.max(height - padY * 2, 1);

  const toY = (val: number): number => padY + ((maxY - val) / (maxY - minY)) * innerH;

  const coords = points.map((pt, idx) => {
    const ratio = points.length === 1 ? 0.5 : idx / (points.length - 1);
    const dt = new Date(pt.performedAt);
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    return {
      x: padX + ratio * innerW,
      y: toY(pt.value),
      value: pt.value,
      dateLabel: `${dd}.${mm}`,
      flag: pt.flag,
    };
  });

  let refBand: { yTop: number; height: number } | null = null;
  if (refMin !== null && refMax !== null && refMax >= refMin) {
    const yTop = toY(refMax);
    const yBottom = toY(refMin);
    refBand = { yTop, height: Math.max(yBottom - yTop, 2) };
  }

  return { minY, maxY, coords, refBand };
}
