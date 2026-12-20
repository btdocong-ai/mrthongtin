/**
 * Lịch sử giá theo quý · Bản 2.1.0 (đặc tả "tool biến động giá theo quý", anh chốt 21/12/2026).
 * Một bộ tính duy nhất cho KPI, biểu đồ, bảng và đoạn "Tôi đọc chu kỳ" để số liệu không lệch nhau.
 * Dữ liệu: src/data/lich-su-gia/series.json (khoá zone__type__segment__tier), meta.json (nguồn, mốc sự kiện).
 */

export type ZoneId = 'hanoi_all' | 'east' | 'west' | 'south' | 'north' | 'inner_city';
export type PropertyTypeId = 'apartment' | 'townhouse' | 'villa' | 'shophouse';
export type MarketSegment = 'all' | 'primary' | 'secondary';
export type PriceTier = 'all' | 'mid_end' | 'high_end';
export type TimeframeId = '1y' | '3y' | '5y';
export type ChartDisplayMode = 'price_per_m2' | 'index_100';
export type LiquidityLevel = 'hot' | 'balanced' | 'slow';
export type BenchmarkOverlayId = 'none' | 'savings_6pct';

export interface QuarterPricePoint {
  quarter: string; // '2026-Q4'
  label: string; // 'Q4/2026'
  median: number; // tr/m²
  p25: number;
  p75: number;
  liquidity: LiquidityLevel;
  volumeIndex: number; // 0–100
  avgRentalYieldPct: number;
  sampleCount?: number;
}

export interface MarketEvent {
  id: string;
  quarter: string;
  shortLabel: string;
  detail: string;
  impactZones: (ZoneId | 'all')[] | 'all';
  category: 'policy' | 'infra' | 'macro' | 'supply';
}

export interface DatasetMeta {
  isSampleData: boolean;
  lastUpdatedQuarter: string;
  updatedAt: string;
  methodologyNote: string;
}

export interface PriceHistoryState {
  zone: ZoneId;
  propertyType: PropertyTypeId;
  marketSegment: MarketSegment;
  priceTier: PriceTier;
  timeframe: TimeframeId;
  compareZone: ZoneId | 'none';
  displayMode: ChartDisplayMode;
  showPriceBand: boolean;
  showEventMarkers: boolean;
  showLiquidityBars: boolean;
  adjustInflation: boolean;
  inflationRatePct: number;
  benchmarkOverlay: BenchmarkOverlayId;
}

export const seriesKey = (zone: ZoneId, type: PropertyTypeId, seg: MarketSegment, tier: PriceTier = 'all') => `${zone}__${type}__${seg}__${tier}`;

export const ZONE_LABEL: Record<ZoneId, string> = {
  hanoi_all: 'Cả Hà Nội',
  east: 'Khu Đông',
  west: 'Khu Tây',
  south: 'Khu Nam',
  north: 'Khu Bắc',
  inner_city: 'Nội đô',
};
export const TYPE_LABEL: Record<PropertyTypeId, string> = { apartment: 'Căn hộ', townhouse: 'Liền kề', villa: 'Biệt thự', shophouse: 'Shophouse' };
export const SEGMENT_LABEL: Record<MarketSegment, string> = { all: 'Tất cả', primary: 'Sơ cấp', secondary: 'Thứ cấp' };
export const LIQ_LABEL: Record<LiquidityLevel, string> = { hot: 'Sôi động', balanced: 'Cân bằng', slow: 'Trầm lắng' };

export const TIMEFRAME_QUARTERS: Record<TimeframeId, number> = { '1y': 4, '3y': 12, '5y': 20 };

/** Trục Y bước chẵn đều: 1, 2, 2,5, 5, 10 × 10^n (sửa lỗi 53 → 56 → 59 → 61 → 64 của bản cũ) */
export function getNiceYAxisTicks(minVal: number, maxVal: number, targetTickCount = 5) {
  const rawRange = Math.max(1, maxVal - minVal);
  const roughStep = rawRange / (targetTickCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = nice * magnitude;
  const niceMin = Math.floor((minVal - step * 0.3) / step) * step;
  const niceMax = Math.ceil((maxVal + step * 0.3) / step) * step;
  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) ticks.push(Number(v.toFixed(1)));
  return { domain: [niceMin, niceMax] as [number, number], ticks, step };
}

const pct = (a: number, b: number) => ((a - b) / b) * 100;

export function computePriceAnalytics(
  fullSeries: QuarterPricePoint[],
  compareFullSeries: QuarterPricePoint[] | null,
  events: MarketEvent[],
  state: PriceHistoryState,
) {
  const n = TIMEFRAME_QUARTERS[state.timeframe];
  const windowSeries = fullSeries.slice(-n);
  const latestIdx = fullSeries.length - 1;
  const latest = fullSeries[latestIdx];
  const firstInWindow = windowSeries[0];

  // Quy đổi sức mua thực: đưa giá quý cũ về giá trị đồng tiền của quý mới nhất
  const qInfl = Math.pow(1 + state.inflationRatePct / 100, 0.25);
  const adj = (v: number, back: number) => (state.adjustInflation ? v * Math.pow(qInfl, back) : v);

  const compareMap = new Map<string, QuarterPricePoint>();
  (compareFullSeries ?? []).forEach((p) => compareMap.set(p.quarter, p));

  const isIndex = state.displayMode === 'index_100';
  const baseMain = adj(firstInWindow.median, windowSeries.length - 1);
  const firstCmp = compareMap.get(firstInWindow.quarter);
  const baseCmp = firstCmp ? adj(firstCmp.median, windowSeries.length - 1) : null;

  const rows = windowSeries.map((pt, idx) => {
    const fullIdx = fullSeries.findIndex((x) => x.quarter === pt.quarter);
    const prev = fullIdx > 0 ? fullSeries[fullIdx - 1] : null;
    const lastYear = fullIdx >= 4 ? fullSeries[fullIdx - 4] : null;
    const back = windowSeries.length - 1 - idx;

    const aMed = adj(pt.median, back), aP25 = adj(pt.p25, back), aP75 = adj(pt.p75, back);
    const cmp = compareMap.get(pt.quarter) ?? null;
    const aCmp = cmp ? adj(cmp.median, back) : null;

    const qoqPct = prev ? pct(pt.median, prev.median) : null;
    const yoyPct = lastYear ? pct(pt.median, lastYear.median) : null;
    const spreadAbs = cmp ? pt.median - cmp.median : null;
    const spreadPct = cmp ? pct(pt.median, cmp.median) : null;

    const chartMain = isIndex ? (aMed / baseMain) * 100 : aMed;
    const chartP25 = isIndex ? (aP25 / baseMain) * 100 : aP25;
    const chartP75 = isIndex ? (aP75 / baseMain) * 100 : aP75;
    const chartCompare = aCmp !== null ? (isIndex ? (baseCmp ? (aCmp / baseCmp) * 100 : null) : aCmp) : null;

    // Đường gửi tiết kiệm 6%/năm tính từ quý đầu khung
    const savingsIndex = Math.pow(1.06, idx / 4) * 100;
    const chartBenchmark = state.benchmarkOverlay === 'savings_6pct' ? (isIndex ? savingsIndex : baseMain * (savingsIndex / 100)) : null;

    const matched = events.filter((e) => {
      if (e.quarter !== pt.quarter) return false;
      const z = e.impactZones;
      return z === 'all' || z.includes('all') || z.includes(state.zone);
    });

    return {
      ...pt,
      qoqPct,
      yoyPct,
      spreadAbs,
      spreadPct,
      compareMedian: cmp ? cmp.median : null,
      chartMain: Number(chartMain.toFixed(1)),
      chartP25: Number(chartP25.toFixed(1)),
      chartP75: Number(chartP75.toFixed(1)),
      chartCompare: chartCompare !== null ? Number(chartCompare.toFixed(1)) : null,
      chartBenchmark: chartBenchmark !== null ? Number(chartBenchmark.toFixed(1)) : null,
      events: matched,
    };
  });

  const lyLatest = latestIdx >= 4 ? fullSeries[latestIdx - 4] : null;
  const yoyLatestPct = lyLatest ? pct(latest.median, lyLatest.median) : null;
  const quartersElapsed = Math.max(1, windowSeries.length - 1);
  const periodChangePct = pct(latest.median, firstInWindow.median);
  const cagrPct = (Math.pow(latest.median / firstInWindow.median, 4 / quartersElapsed) - 1) * 100;

  const latestRow = rows[rows.length - 1];
  const firstRow = rows[0];

  // Chống nhiễu: chỉ gắn nhãn Đỉnh/Đáy khi chênh QoQ giữa quý nhanh nhất và chậm nhất ≥ 1,5 điểm %
  const validQoq = rows.filter((r) => r.qoqPct !== null);
  const maxQoqRow = validQoq.reduce((a, b) => ((b.qoqPct ?? -999) > (a.qoqPct ?? -999) ? b : a), validQoq[0]);
  const minQoqRow = validQoq.reduce((a, b) => ((b.qoqPct ?? 999) < (a.qoqPct ?? 999) ? b : a), validQoq[0]);
  const qoqSpread = (maxQoqRow?.qoqPct ?? 0) - (minQoqRow?.qoqPct ?? 0);
  const showPeakTroughBadges = validQoq.length >= 2 && qoqSpread >= 1.5;

  const yieldDelta1Y = lyLatest ? latest.avgRentalYieldPct - lyLatest.avgRentalYieldPct : 0;

  const allChartNums = rows.flatMap((r) => [
    r.chartMain,
    ...(state.showPriceBand ? [r.chartP25, r.chartP75] : []),
    ...(r.chartCompare !== null ? [r.chartCompare] : []),
    ...(r.chartBenchmark !== null ? [r.chartBenchmark] : []),
  ]);
  const yAxis = getNiceYAxisTicks(Math.min(...allChartNums), Math.max(...allChartNums));

  const spreadTrend: 'widening' | 'narrowing' | 'stable' =
    latestRow.spreadAbs !== null && firstRow.spreadAbs !== null
      ? latestRow.spreadAbs > firstRow.spreadAbs + 0.3
        ? 'widening'
        : latestRow.spreadAbs < firstRow.spreadAbs - 0.3
          ? 'narrowing'
          : 'stable'
      : 'stable';

  return {
    kpis: {
      latestMedian: latest.median,
      latestBand: [latest.p25, latest.p75] as [number, number],
      latestLabel: latest.label,
      latestLiquidity: latest.liquidity,
      yoyPct: yoyLatestPct,
      yoyFromLabel: lyLatest?.label ?? null,
      periodMetricTitle: state.timeframe === '1y' ? `Từ ${firstInWindow.label} đến nay` : `Tăng cả kỳ ${state.timeframe === '3y' ? '3 năm' : '5 năm'}`,
      periodChangePct,
      periodSubtitle: state.timeframe === '1y' ? `${quartersElapsed} quý gần nhất` : `Bình quân ${fmtPctAbs(cagrPct)}/năm (CAGR)`,
      cagrPct,
      spreadPct: latestRow.spreadPct,
      spreadAbs: latestRow.spreadAbs,
      spreadStartAbs: firstRow.spreadAbs,
      spreadTrend,
      latestRentalYieldPct: latest.avgRentalYieldPct,
      yieldDelta1Y,
    },
    tableInsights: {
      showPeakTroughBadges,
      maxQoqQuarter: showPeakTroughBadges ? maxQoqRow.quarter : null,
      minQoqQuarter: showPeakTroughBadges ? minQoqRow.quarter : null,
      maxQoqPct: maxQoqRow?.qoqPct ?? null,
      minQoqPct: minQoqRow?.qoqPct ?? null,
      avgQoqPct: validQoq.reduce((s, r) => s + (r.qoqPct ?? 0), 0) / Math.max(1, validQoq.length),
    },
    yAxis,
    chartRows: rows,
    tableRows: [...rows].reverse(),
  };
}
export type PriceAnalytics = ReturnType<typeof computePriceAnalytics>;

/* ===== Định dạng tiếng Việt ===== */
export const fmtNum = (n: number, d = 1) => n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: d });
export const fmtNum1 = (n: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function fmtPct(n: number | null) {
  if (n === null || !isFinite(n)) return '–';
  const r = Math.round(n * 10) / 10;
  if (r === 0) return '0%';
  return `${r > 0 ? '+' : '−'}${fmtNum(Math.abs(r))}%`;
}
export function fmtPctAbs(n: number) {
  return `${fmtNum(Math.round(n * 10) / 10)}%`;
}
export function fmtSignedTr(n: number) {
  const r = Math.round(n * 10) / 10;
  if (r === 0) return '0 tr';
  return `${r > 0 ? '+' : '−'}${fmtNum(Math.abs(r))} tr`;
}

/** "Tôi đọc chu kỳ": 3 gạch đầu dòng tự sinh */
export function buildCycleNarrative(a: PriceAnalytics, zoneLabel: string, compareLabel: string | null) {
  const { kpis, chartRows } = a;
  const latest = chartRows[chartRows.length - 1];
  const yoy = kpis.yoyPct ?? 0;
  const out: string[] = [];

  const pace =
    yoy >= 15 ? 'đang tăng nóng, vượt xa tốc độ tăng thu nhập'
    : yoy >= 7 ? 'tăng đều và giữ nhịp tích cực'
    : yoy >= 0 ? 'đi ngang tích luỹ, biên độ tăng hẹp'
    : 'đang trong nhịp điều chỉnh giảm';
  const warn = yoy >= 10 && latest.liquidity === 'slow' ? ' Lưu ý: giá neo cao nhưng thanh khoản đang chậm lại, cần thận trọng khi mua đuổi.' : '';
  out.push(
    `<b>Nhịp thị trường:</b> ${zoneLabel} đạt trung vị ${fmtNum1(kpis.latestMedian)} tr/m² (phổ biến ${fmtNum(kpis.latestBand[0], 0)}–${fmtNum(kpis.latestBand[1], 0)} tr/m²), ${pace} (${fmtPct(kpis.yoyPct)} so với cùng kỳ).${warn}`,
  );

  if (compareLabel && kpis.spreadAbs !== null && kpis.spreadStartAbs !== null && kpis.spreadPct !== null) {
    const dir = kpis.spreadAbs >= 0 ? 'cao hơn' : 'thấp hơn';
    const trend = kpis.spreadTrend === 'widening' ? 'khoảng cách đang nới rộng' : kpis.spreadTrend === 'narrowing' ? 'khoảng cách đang thu hẹp' : 'mức chênh giữ ổn định';
    out.push(
      `<b>So với ${compareLabel}:</b> đang ${dir} ${fmtNum1(Math.abs(kpis.spreadAbs))} tr/m² (${fmtPct(kpis.spreadPct)}), ${trend} (từ ${fmtSignedTr(kpis.spreadStartAbs)} đến ${fmtSignedTr(kpis.spreadAbs)}/m² trong khung đang xem).`,
    );
  }

  if (kpis.yieldDelta1Y <= -0.3) {
    out.push(
      `<b>Tỷ suất thuê bị nén:</b> tỷ suất cho thuê bình quân giảm còn ${fmtNum(kpis.latestRentalYieldPct, 2)}%/năm (${fmtNum(kpis.yieldDelta1Y, 2)} điểm so với năm trước) do giá bán chạy nhanh hơn giá thuê. Mua giai đoạn này nên tính kỹ dòng tiền bù lãi.`,
    );
  } else {
    out.push(
      `<b>Mặt bằng khai thác:</b> tỷ suất cho thuê quanh ${fmtNum(kpis.latestRentalYieldPct, 2)}%/năm${kpis.yieldDelta1Y < 0 ? `, giảm nhẹ ${fmtNum(Math.abs(kpis.yieldDelta1Y), 2)} điểm so với năm trước` : ''}, còn cân bằng với mặt bằng giá hiện tại.`,
    );
  }
  return out;
}

/** Căn đại diện để nạp sẵn sang công cụ Tính dòng tiền */
export const TYPICAL_AREA_M2: Record<PropertyTypeId, number> = { apartment: 70, townhouse: 80, villa: 180, shophouse: 100 };
export function representativeUnit(a: PriceAnalytics, type: PropertyTypeId) {
  const area = TYPICAL_AREA_M2[type];
  const priceVnd = Math.round(a.kpis.latestMedian * area * 1_000_000);
  const rentVnd = Math.round((priceVnd * (a.kpis.latestRentalYieldPct / 100)) / 12 / 500_000) * 500_000;
  return { area, priceVnd, rentVnd, priceTy: Math.round(priceVnd / 1e8) / 10, rentTr: rentVnd / 1e6 };
}
