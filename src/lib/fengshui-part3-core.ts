// ============================================================================
// FENG SHUI PART 3 CORE ENGINE v2.0 (mrthongtin.com)
// Hoàn thiện trọn đội hình 8 công cụ cụm Phong thủy & Xây dựng:
//   Tool 3 (Độc lập): Bố trí Bếp – Bàn thờ & Chấm điểm / Hóa giải lỗi mặt bằng
//   Tool 5 (Mới):     Phối màu nội thất (60-30-10 kèm HEX) & Cầu thang Sinh–Lão–Bệnh–Tử
//   Tool 8 (Nâng cấp):Dự toán hoàn thiện & Sửa chữa (kèm Deep-link sang Tool Dòng Tiền v3.0)
// ============================================================================

import kaRaw from '@/data/phong-thuy/kitchen-altar-taboos-data.json';
import csRaw from '@/data/phong-thuy/interior-colors-stairs-data.json';
import renoRaw from '@/data/phong-thuy/renovation-rates-data.json';
import { routes } from '@/lib/routes';

export type Gender = 'male' | 'female';
export type DirectionId = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
export type ElementType = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
export type RenovationModeId = keyof typeof renoRaw.modes;
export type RenovationTierId = 'rental_saving' | 'living_standard' | 'premium_luxury';

const ALL_DIRS: DirectionId[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function getQuaiSo(birthYear: number, gender: Gender): number {
  const offset = birthYear - 1900;
  if (gender === 'male') {
    let r = ((1 - offset) % 9 + 9) % 9;
    if (r === 0) r = 9;
    if (r === 5) r = 2;
    return r;
  } else {
    let r = ((5 + offset) % 9 + 9) % 9;
    if (r === 0) r = 9;
    if (r === 5) r = 8;
    return r;
  }
}

// ============================================================================
// TOOL 3 (ĐỘC LẬP): BỐ TRÍ BẾP – BÀN THỜ & HÓA GIẢI LỖI MẶT BẰNG
// ============================================================================

export interface KitchenAltarInput {
  birthYear: number;
  gender: Gender;
  currentDoorDir?: DirectionId;         // Hướng cửa chính hiện tại (để chọn sao chế hóa)
  currentKitchenFaceDir?: DirectionId;  // Hướng mặt bếp (lưng người đứng nấu nhìn về) hiện tại
  currentAltarFaceDir?: DirectionId;    // Hướng mặt bàn thờ hiện tại
  checkedTabooIds?: string[];           // Danh sách lỗi mặt bằng khách tự tick kiểm tra
}

export function analyzeKitchenAltarAndRemedy(input: KitchenAltarInput) {
  const quaiSo = getQuaiSo(input.birthYear, input.gender);
  const qKey = String(quaiSo) as keyof typeof kaRaw.trigrams;
  const trigram = kaRaw.trigrams[qKey];
  const row = kaRaw.matrix[qKey];

  const dirEvals = ALL_DIRS.map((dir) => {
    const starId = row[dir] as keyof typeof kaRaw.starLabels;
    const star = kaRaw.starLabels[starId];
    return {
      dir,
      label: kaRaw.dirLabels[dir],
      starId,
      starLabel: star.label,
      isGood: star.isGood,
      rank: star.rank,
    };
  });

  const goodDirs = dirEvals.filter((d) => d.isGood).sort((a, b) => a.rank - b.rank);
  const badDirs = dirEvals.filter((d) => !d.isGood).sort((a, b) => a.rank - b.rank);

  // 1. Gợi ý cặp Bếp chuẩn "Tọa Hung Hướng Cát" (ưu tiên cặp đối diện nhau tự nhiên nhất)
  const kitchenPairs = badDirs.map((seat) => {
    const oppDir = kaRaw.oppositeDir[seat.dir] as DirectionId;
    const oppEval = dirEvals.find((d) => d.dir === oppDir)!;
    const idealFace = oppEval.isGood ? oppEval : goodDirs[0];
    return {
      seatDir: seat.dir,
      seatLabel: `${seat.label} (${seat.starLabel})`,
      faceDir: idealFace.dir,
      faceLabel: `${idealFace.label} (${idealFace.starLabel})`,
      isNaturalOpposite: oppEval.isGood,
      note: oppEval.isGood
        ? `Rất dễ bố trí thực tế: lưng bếp tựa cung ${seat.label} (${seat.starLabel}), mặt bếp quay thẳng về ${idealFace.label} (${idealFace.starLabel}).`
        : `Đặt vị trí bếp tại góc ${seat.label} (${seat.starLabel}) và xoay mặt bếp/núm vặn về ${idealFace.label} (${idealFace.starLabel}).`,
    };
  });

  // 2. Gợi ý Bàn thờ chuẩn "Tọa Cát Hướng Cát"
  const altarOptions = goodDirs.map((face) => {
    const oppDir = kaRaw.oppositeDir[face.dir] as DirectionId;
    const oppEval = dirEvals.find((d) => d.dir === oppDir)!;
    return {
      faceDir: face.dir,
      faceLabel: `${face.label} (${face.starLabel})`,
      priority: face.starId === 'phuc_vi' || face.starId === 'sinh_khi' ? 'Ưu tiên hàng đầu' : 'Rất tốt',
      seatNote: oppEval.isGood
        ? `Lưng tựa hướng ${oppEval.label} (${oppEval.starLabel}) — đạt trọn vẹn Tọa Cát Hướng Cát.`
        : `Nên đặt bàn thờ trong cung tốt của phòng khách và quay mặt về ${face.label} (${face.starLabel}).`,
    };
  });

  // 3. Kiểm tra thực trạng hướng bếp & bàn thờ hiện tại (nếu khách có chọn)
  const currentKitchenEval = input.currentKitchenFaceDir
    ? dirEvals.find((d) => d.dir === input.currentKitchenFaceDir)!
    : null;
  const currentAltarEval = input.currentAltarFaceDir
    ? dirEvals.find((d) => d.dir === input.currentAltarFaceDir)!
    : null;
  const currentDoorEval = input.currentDoorDir
    ? dirEvals.find((d) => d.dir === input.currentDoorDir)!
    : null;

  // 4. Chấm điểm mặt bằng dựa trên checklist lỗi đại kỵ thực tế
  const selectedSet = new Set(input.checkedTabooIds ?? []);
  const triggeredTaboos = kaRaw.layoutTaboos.filter((t) => selectedSet.has(t.id));
  const totalPenalty = triggeredTaboos.reduce((sum, t) => sum + t.penalty, 0);
  const doorPenalty = currentDoorEval && !currentDoorEval.isGood ? 8 : 0;
  const kitchenPenalty = currentKitchenEval && !currentKitchenEval.isGood ? 10 : 0;
  const altarPenalty = currentAltarEval && !currentAltarEval.isGood ? 10 : 0;

  const layoutScore = Math.max(20, 100 - totalPenalty - doorPenalty - kitchenPenalty - altarPenalty);
  const layoutGrade =
    layoutScore >= 85
      ? { label: 'Mặt bằng đẹp · Dễ an cư', tier: 'excellent' as const }
      : layoutScore >= 65
      ? { label: 'Ổn định · Chỉ cần tinh chỉnh nhẹ nội thất', tier: 'good' as const }
      : { label: 'Nhiều điểm xung · Nên áp dụng phương án hóa giải bên dưới', tier: 'need_fix' as const };

  return {
    ownerProfile: {
      birthYear: input.birthYear,
      quaiSo,
      cungPhi: trigram.name,
      element: trigram.element,
      groupLabel: trigram.groupLabel,
    },
    kitchenPairs,
    altarOptions,
    currentCheck: {
      door: currentDoorEval,
      kitchen: currentKitchenEval,
      altar: currentAltarEval,
      kitchenVerdict: currentKitchenEval
        ? currentKitchenEval.isGood
          ? `Hướng bếp ${currentKitchenEval.label} đạt ${currentKitchenEval.starLabel} — Rất tốt.`
          : `Hướng bếp ${currentKitchenEval.label} đang quay về ${currentKitchenEval.starLabel} — Nếu chưa chốt nội thất nên xoay sang ${goodDirs[0].label} hoặc ${goodDirs[1].label}.`
        : null,
      altarVerdict: currentAltarEval
        ? currentAltarEval.isGood
          ? `Hướng bàn thờ ${currentAltarEval.label} đạt ${currentAltarEval.starLabel} — Trang nghiêm, hợp mệnh.`
          : `Hướng bàn thờ ${currentAltarEval.label} đang quay về ${currentAltarEval.starLabel} — Rất dễ điều chỉnh bằng cách chuyển mảng tường quay về ${goodDirs[0].label} hoặc ${goodDirs[3].label}.`
        : null,
    },
    allTabooChecklist: kaRaw.layoutTaboos,
    triggeredTaboos,
    layoutScore,
    layoutGrade,
  };
}

// ============================================================================
// TOOL 5 (MỚI): PHỐI MÀU NỘI THẤT (60-30-10) & CẦU THANG (SINH–LÃO–BỆNH–TỬ)
// ============================================================================

export function getInteriorColorPalette(birthYear: number) {
  const idx60 = ((birthYear - 4) % 60 + 60) % 60;
  const canChi = `${csRaw.can[idx60 % 10]} ${csRaw.chi[idx60 % 12]}`;
  const napAm = csRaw.napAm30[Math.floor(idx60 / 2)];
  const element = napAm.element as ElementType;
  const palette = csRaw.palettesByElement[element];

  return {
    owner: {
      birthYear,
      canChi,
      napAmName: napAm.name,
      element,
    },
    palette,
    // Tạo chuỗi copy nhanh gửi cho Kiến trúc sư / đơn vị thi công nội thất
    architectBriefText:
      `Bảng màu nội thất chuẩn 60-30-10 cho gia chủ ${birthYear} (${napAm.name} - mệnh ${element}): ` +
      `60% Nền tường: ${palette.ratio60Wall.map((c) => `${c.name} (${c.hex})`).join(', ')} | ` +
      `30% Gỗ & Nội thất: ${palette.ratio30Furniture.map((c) => `${c.name} (${c.hex})`).join(', ')} | ` +
      `10% Điểm nhấn: ${palette.ratio10Accent.map((c) => `${c.name} (${c.hex})`).join(', ')}. ` +
      `Hạn chế mảng lớn: ${palette.avoidColors.join(', ')}.`,
  };
}

export interface StairInput {
  stepCount: number;        // Số bậc dự kiến (VD: 21, 22, 25)
  floorHeightMm?: number;   // Chiều cao tầng (mm), mặc định 3300 mm (3,3m) để kiểm tra độ dốc thực tế
}

export function analyzeStaircase(input: StairInput) {
  const steps = Math.max(1, Math.min(60, Math.round(input.stepCount)));
  const floorHeightMm = Math.max(2400, Math.min(5500, Math.round(input.floorHeightMm ?? 3300)));

  const rem = String(steps % 4) as keyof typeof csRaw.stairCycle;
  const cycleInfo = csRaw.stairCycle[rem];

  // Kiểm tra kỹ thuật kiến trúc: Chiều cao cổ bậc h (mm) & công thức Blondel (2h + b ≈ 600–630 mm)
  const riserMm = Number((floorHeightMm / steps).toFixed(1));
  const idealTreadMinMm = Math.max(240, Math.round(600 - 2 * riserMm));
  const idealTreadMaxMm = Math.min(320, Math.round(630 - 2 * riserMm));

  let ergonomics: { status: 'ideal' | 'acceptable' | 'too_steep' | 'too_shallow'; label: string; note: string };
  if (riserMm >= 155 && riserMm <= 178) {
    ergonomics = {
      status: 'ideal',
      label: 'Bước chân êm · Chuẩn kiến trúc',
      note: `Chiều cao cổ bậc ${riserMm} mm nằm trong dải vàng 155–178 mm, đi lại nhẹ nhàng cả với người lớn tuổi.`,
    };
  } else if (riserMm >= 145 && riserMm <= 190) {
    ergonomics = {
      status: 'acceptable',
      label: 'Chấp nhận được',
      note: `Cổ bậc ${riserMm} mm hơi ${riserMm > 178 ? 'dốc' : 'thoải'} nhẹ; vẫn dùng tốt cho nhà phố diện tích vừa.`,
    };
  } else if (riserMm > 190) {
    ergonomics = {
      status: 'too_steep',
      label: 'Quá dốc · Dễ mỏi gối',
      note: `Cổ bậc ${riserMm} mm vượt ngưỡng 190 mm; nên tăng thêm số bậc rơi vào cung Sinh để bước êm hơn.`,
    };
  } else {
    ergonomics = {
      status: 'too_shallow',
      label: 'Quá thoải · Tốn diện tích sàn',
      note: `Cổ bậc ${riserMm} mm khá thấp, chiếm nhiều diện tích hành lang thang; có thể giảm bớt bậc về cung Sinh gần nhất.`,
    };
  }

  // Tự động gợi ý các số bậc cung SINH (4n + 1) tối ưu nhất cho chiều cao tầng này
  const recommendedSinhOptions = [];
  for (let s = 13; s <= 37; s += 4) {
    const h = floorHeightMm / s;
    if (h >= 145 && h <= 195) {
      recommendedSinhOptions.push({
        steps: s,
        riserMm: Number(h.toFixed(1)),
        isGoldenZone: h >= 155 && h <= 178,
        treadRangeMm: `${Math.max(240, Math.round(600 - 2 * h))}–${Math.min(320, Math.round(630 - 2 * h))} mm`,
      });
    }
  }

  return {
    stepCount: steps,
    floorHeightMm,
    cycle: cycleInfo,
    riserMm,
    recommendedTreadRangeMm: `${idealTreadMinMm}–${idealTreadMaxMm} mm`,
    ergonomics,
    recommendedSinhOptions,
    practicalReminder: 'Lưu ý quan trọng: Tính số bậc riêng cho TỪNG VẾ TẦNG (từ sàn tầng dưới lên mặt sàn tầng trên, chiếu nghỉ tính như 1 bậc nếu bước chân lên đó).',
  };
}

// ============================================================================
// TOOL 8 (NÂNG CẤP): DỰ TOÁN HOÀN THIỆN & SỬA CHỮA -> DEEP-LINK DÒNG TIỀN
// ============================================================================

export interface RenovationEstimateInput {
  mode: RenovationModeId;
  tier: RenovationTierId;
  areaM2: number;
  propertyPriceVnd?: number;       // Tùy chọn: để tính % chi phí nội thất trên giá căn & đẩy sang Tool Dòng Tiền
  includeDesignFee?: boolean;      // Mặc định true (cộng/tách rõ phí thiết kế nếu khách muốn)
}

export function estimateRenovationBudget(input: RenovationEstimateInput) {
  const modeCfg = renoRaw.modes[input.mode];
  const tierCfg = modeCfg.tiers[input.tier];
  const area = Math.max(15, Math.min(1000, Math.round(input.areaM2)));

  const baseTotal = area * tierCfg.ratePerM2;
  // Biên độ dao động thực tế ±8% theo vật liệu thực tế
  const minEstimate = Math.round((baseTotal * 0.92) / 1_000_000) * 1_000_000;
  const midEstimate = Math.round(baseTotal / 1_000_000) * 1_000_000;
  const maxEstimate = Math.round((baseTotal * 1.08) / 1_000_000) * 1_000_000;

  const breakdown = modeCfg.breakdownWeights.map((w) => ({
    key: w.key,
    label: w.label,
    pct: w.pct,
    amountVnd: Math.round((midEstimate * (w.pct / 100)) / 1_000_000) * 1_000_000,
  }));

  const estimatedMonths = Math.max(1, Math.ceil(tierCfg.weeks / 4));
  const pctOfProperty =
    input.propertyPriceVnd && input.propertyPriceVnd > 0
      ? Number(((midEstimate / input.propertyPriceVnd) * 100).toFixed(1))
      : null;

  return {
    modeLabel: modeCfg.label,
    tierLabel: tierCfg.label,
    tierDesc: tierCfg.desc,
    areaM2: area,
    ratePerM2: tierCfg.ratePerM2,
    minEstimate,
    midEstimate,
    maxEstimate,
    estimatedWeeks: tierCfg.weeks,
    estimatedFitoutMonths: estimatedMonths,
    pctOfProperty,
    breakdown,
    // Deep-link đẩy thẳng chi phí nội thất & độ trễ thi công sang Tool Tính Dòng Tiền v3.0
    // Sửa so với gói gốc: tham số của Tính dòng tiền là capexFurniture (đơn vị TRIỆU), fitoutAndLeaseUpMonths, gia (TỶ).
    // Gói gốc gửi capexFurniture bằng đồng, fitoutMonths, price nên công cụ Dòng tiền không nhận đúng.
    toCashflowToolUrl: routes.tinhDongTien({
      noiThatTr: midEstimate / 1_000_000,
      thangHoanThien: estimatedMonths,
      gia: input.propertyPriceVnd ? Math.round(input.propertyPriceVnd / 1e8) / 10 : undefined,
    }),
    toCashflowCtaLabel: `Đẩy ${(midEstimate / 1_000_000).toFixed(0)} tr tiền hoàn thiện sang Tool Tính Dòng Tiền →`,
  };
}
