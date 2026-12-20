// ============================================================================
// FENG SHUI CORE ENGINE v2.0 (mrthongtin.com)
// Zero-dependency TypeScript engine cho 3 công cụ trọng điểm:
//   1. Hướng nhà theo tuổi (Bát Trạch + Chế độ Chung cư Cửa/Ban công + Hóa giải)
//   2. Thước Lỗ Ban tương tác (3 hệ 52,2 cm / 42,9 cm / 38,8 cm + Gợi ý số đẹp)
//   3. Tuổi mua nhà / làm nhà (Tam Tai - Kim Lâu - Hoang Ốc + 2 vợ chồng + Mượn tuổi)
// ============================================================================

import batTrachRaw from '@/data/phong-thuy/battrach-data.json';
import luBanRaw from '@/data/phong-thuy/luban-data.json';
import tuoiRaw from '@/data/phong-thuy/tuoi-lam-nha-data.json';
import { routes } from '@/lib/routes';

// ----------------------------------------------------------------------------
// SHARED TYPES
// ----------------------------------------------------------------------------
export type Gender = 'male' | 'female';
export type DirectionId = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
export type PropertyMode = 'apartment' | 'landed_house';
export type EvaluationSchool = 'balanced' | 'door_primary' | 'balcony_primary';
export type LuBanRulerId = '522' | '429' | '388';
export type BuildPurpose = 'buy_ready' | 'build_new';

export const ALL_DIRECTIONS: DirectionId[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// Helper: Can Chi & Ngũ hành Nạp Âm cơ bản
export function getCanChi(year: number) {
  const canIdx = ((year - 4) % 10 + 10) % 10;
  const chiIdx = ((year - 4) % 12 + 12) % 12;
  return {
    canIdx,
    chiIdx,
    can: tuoiRaw.can[canIdx],
    chi: tuoiRaw.chi[chiIdx],
    label: `${tuoiRaw.can[canIdx]} ${tuoiRaw.chi[chiIdx]}`,
  };
}

// ============================================================================
// TOOL 1: HƯỚNG NHÀ THEO TUỔI (BÁT TRẠCH + CHUNG CƯ + HÓA GIẢI)
// ============================================================================

/**
 * Tính Quái số (Cung Phi) chuẩn cho mọi năm sinh (cả 19xx và 20xx).
 * Lưu ý: Người sinh trước tiết Lập Xuân (~04/02 dương lịch) nên tính theo năm trước.
 */
export function getQuaiSo(birthYear: number, gender: Gender): number {
  const offset = birthYear - 1900;
  if (gender === 'male') {
    let r = ((1 - offset) % 9 + 9) % 9;
    if (r === 0) r = 9;
    if (r === 5) r = 2; // Nam trung cung quy về Khôn (2)
    return r;
  } else {
    let r = ((5 + offset) % 9 + 9) % 9;
    if (r === 0) r = 9;
    if (r === 5) r = 8; // Nữ trung cung quy về Cấn (8)
    return r;
  }
}

export interface HouseDirectionInput {
  birthYear: number;
  gender: Gender;
  propertyMode: PropertyMode;          // 'apartment' | 'landed_house'
  doorDirection: DirectionId;          // Hướng cửa chính (hoặc hướng nhà đất)
  balconyDirection?: DirectionId;      // Hướng ban công chính (chỉ dùng khi apartment)
  school?: EvaluationSchool;           // Mặc định 'balanced'
}

export function analyzeHouseDirection(input: HouseDirectionInput) {
  const quaiSo = getQuaiSo(input.birthYear, input.gender);
  const quaiKey = String(quaiSo) as keyof typeof batTrachRaw.trigrams;
  const trigram = batTrachRaw.trigrams[quaiKey];
  const matrixRow = batTrachRaw.matrix[quaiKey];
  const canChi = getCanChi(input.birthYear);

  // Phân loại toàn bộ 8 hướng
  const allDirections = ALL_DIRECTIONS.map((dir) => {
    const starId = matrixRow[dir] as keyof typeof batTrachRaw.stars;
    const star = batTrachRaw.stars[starId];
    const dirInfo = batTrachRaw.directions[dir];
    return {
      dir,
      label: dirInfo.label,
      degreeRange: dirInfo.degreeRange,
      element: dirInfo.element,
      starId,
      starLabel: star.label,
      isGood: star.isGood,
      rank: star.rank,
      summary: star.summary,
      climateScore: dirInfo.climateScore,
      climateTag: dirInfo.climateTag,
      climateNote: dirInfo.climateNote,
    };
  });

  const goodDirections = allDirections.filter((d) => d.isGood).sort((a, b) => a.rank - b.rank);
  const badDirections = allDirections.filter((d) => !d.isGood).sort((a, b) => a.rank - b.rank);

  const doorEval = allDirections.find((d) => d.dir === input.doorDirection)!;
  const balconyEval =
    input.propertyMode === 'apartment' && input.balconyDirection
      ? allDirections.find((d) => d.dir === input.balconyDirection)!
      : null;

  // Tìm hướng theo sao cụ thể để gợi ý bố trí Bếp / Bàn thờ / Hóa giải
  const findDirByStar = (starId: string) => allDirections.find((d) => d.starId === starId)!;

  // Chọn hướng xấu ưu tiên đặt Tọa bếp (Tọa hung hướng cát)
  const kitchenSeatDir = badDirections[badDirections.length - 1]; // Tọa vào hướng xấu (ưu tiên nặng)
  const kitchenFaceDir = goodDirections[0];                       // Quay mặt về Sinh Khí hoặc Thiên Y
  const altarFaceDir = findDirByStar('phuc_vi');
  const bedHeadDir = findDirByStar('thien_y');

  // Logic hóa giải nếu cửa chính (hoặc hướng đang chọn) phạm hướng xấu
  let remedyPlan: null | {
    headline: string;
    counterStarLabel: string;
    recommendedKitchenFace: string;
    recommendedAltarFace: string;
    matRemedy: string;
    practicalTips: string[];
  } = null;

  const school = input.school ?? 'balanced';
  const primaryCheckEval =
    input.propertyMode === 'apartment' && school === 'balcony_primary' && balconyEval
      ? balconyEval
      : doorEval;

  if (!primaryCheckEval.isGood) {
    const badStarMeta = batTrachRaw.stars[primaryCheckEval.starId as keyof typeof batTrachRaw.stars] as {
      counterStar?: string;
    };
    const counterStarId = badStarMeta.counterStar ?? 'thien_y';
    const counterDir = findDirByStar(counterStarId);
    const counterStarLabel = batTrachRaw.stars[counterStarId as keyof typeof batTrachRaw.stars].label;
    const matRemedy =
      batTrachRaw.elementMatRemedies[
        primaryCheckEval.element as keyof typeof batTrachRaw.elementMatRemedies
      ];

    remedyPlan = {
      headline: `Hướng ${primaryCheckEval.label} phạm ${primaryCheckEval.starLabel} — Có thể hóa giải bằng nguyên tắc "Đa cát thắng tiểu hung"`,
      counterStarLabel,
      recommendedKitchenFace: `${counterDir.label} (${counterStarLabel})`,
      recommendedAltarFace: `${altarFaceDir.label} (Phục Vị) hoặc ${counterDir.label} (${counterStarLabel})`,
      matRemedy,
      practicalTips: [
        `Dùng bếp hóa giải (${counterStarLabel} khắc chế ${primaryCheckEval.starLabel}): Đặt bếp tọa tại cung xấu (${kitchenSeatDir.label}) và mặt bếp (núm vặn) quay về hướng ${counterDir.label}.`,
        `Hóa giải ngũ hành tại cửa vào: ${matRemedy}`,
        `Ưu tiên quay bàn thờ hoặc đầu giường ngủ chính về hướng ${bedHeadDir.label} (Thiên Y) để giữ hòa khí và sức khỏe.`,
        ...(input.propertyMode === 'apartment'
          ? ['Với chung cư, có thể dùng bình phong/vách nan gỗ nhẹ ở sảnh vào để điều hướng luồng khí, vừa đẹp nội thất vừa giảm xung trực diện.']
          : ['Với nhà đất, có thể bố trí thêm cửa phụ hoặc xoay nhẹ góc cánh cửa chính (lập cực) nếu điều kiện mặt bằng cho phép.']),
      ],
    };
  }

  // Tổng hợp nhận định cho chung cư (kết hợp Bát Trạch + Vi khí hậu Hà Nội)
  const apartmentVerdict = (() => {
    if (input.propertyMode !== 'apartment' || !balconyEval) return null;
    if (doorEval.isGood && balconyEval.climateScore >= 4) {
      return {
        tier: 'excellent' as const,
        title: 'Căn hộ lý tưởng: Đẹp cả Bát Trạch lẫn Vi khí hậu',
        summary: `Cửa chính ${doorEval.label} hợp tuổi (${doorEval.starLabel}), đồng thời ban công ${balconyEval.label} (${balconyEval.climateTag.toLowerCase()}) giúp nhà mát mẻ và thanh khoản cao.`,
      };
    }
    if (!doorEval.isGood && balconyEval.climateScore >= 4) {
      return {
        tier: 'good_with_remedy' as const,
        title: 'Ban công thoáng mát — Không nên bỏ lỡ chỉ vì hướng cửa',
        summary: `Ban công ${balconyEval.label} là hướng khí hậu rất tốt (${balconyEval.climateTag.toLowerCase()}), giữ giá mạnh khi bán lại. Phần cửa ${doorEval.label} (${doorEval.starLabel}) hoàn toàn có thể hóa giải nhẹ nhàng bằng hướng bếp ${remedyPlan?.recommendedKitchenFace ?? `${findDirByStar('thien_y').label} (Thiên Y)`}.`,
      };
    }
    if (doorEval.isGood && balconyEval.climateScore <= 2) {
      return {
        tier: 'good_need_heat_fix' as const,
        title: 'Hợp tuổi Bát Trạch — Cần xử lý chống nắng ban công',
        summary: `Cửa chính ${doorEval.label} đạt ${doorEval.starLabel}. Tuy nhiên ban công ${balconyEval.label} nắng chiều khá gắt; nên ưu tiên tòa có kính Low-E, phim cách nhiệt và rèm 2 lớp.`,
      };
    }
    return {
      tier: 'caution' as const,
      title: 'Cần cân nhắc kỹ giữa giá bán, chống nắng và hóa giải',
      summary: `Cửa ${doorEval.label} chưa hợp tuổi (${doorEval.starLabel}) và ban công ${balconyEval.label} dễ nóng chiều. Chỉ nên chọn nếu đơn giá mềm hơn mặt bằng tòa tối thiểu 5–7% hoặc view/layout quá xuất sắc.`,
    };
  })();

  // Funnel link lọc sẵn 4 hướng hợp mệnh trên trang Tra cứu dự án
  const goodDirCodes = goodDirections.map((d) => d.dir).join(',');

  return {
    profile: {
      birthYear: input.birthYear,
      canChi: canChi.label,
      genderLabel: input.gender === 'male' ? 'Nam' : 'Nữ',
      quaiSo,
      cungPhi: trigram.name,
      element: trigram.element,
      group: trigram.group,
      groupLabel: trigram.groupLabel,
      lapXuanNote: 'Lưu ý: Người sinh trước tiết Lập Xuân (khoảng 04/02 dương lịch) thường tính theo năm âm lịch trước đó.',
    },
    doorEval,
    balconyEval,
    goodDirections,
    badDirections,
    layoutRecommendations: {
      kitchen: `Tọa ${kitchenSeatDir.label} (${kitchenSeatDir.starLabel}) — Hướng về ${kitchenFaceDir.label} (${kitchenFaceDir.starLabel})`,
      altar: `Quay về ${altarFaceDir.label} (Phục Vị) hoặc ${goodDirections[0].label} (${goodDirections[0].starLabel})`,
      masterBedHead: `Đầu giường tựa hướng ${bedHeadDir.label} (Thiên Y) hoặc ${goodDirections[2].label} (${goodDirections[2].starLabel})`,
    },
    remedyPlan,
    apartmentVerdict,
    funnelLink: {
      url: routes.traCuu({ huong: goodDirCodes, loai: input.propertyMode === 'apartment' ? 'Chung cư' : undefined }),
      label: `Xem các căn hướng hợp mệnh ${trigram.groupLabel} (${goodDirections.map((d) => d.label).join(', ')})`,
    },
  };
}

// ============================================================================
// TOOL 2: THƯỚC LỖ BAN TƯƠNG TÁC (52,2 cm / 42,9 cm / 38,8 cm)
// ============================================================================

export interface LuBanSingleResult {
  rulerId: LuBanRulerId;
  rulerName: string;
  usage: string;
  mm: number;
  bigCungName: string;
  smallCungName: string;
  isGood: boolean;
  meaning: string;
}

export function lookupLuBanSingle(mm: number, rulerId: LuBanRulerId): LuBanSingleResult {
  const safeMm = Math.max(0, mm);
  const ruler = luBanRaw.rulers[rulerId];
  const cycle = ruler.cycleMm;
  const posInCycle = safeMm % cycle;

  const bigCount = ruler.bigCungs.length;
  const bigWidth = cycle / bigCount;
  const bigIdx = Math.min(bigCount - 1, Math.floor(posInCycle / bigWidth));
  const bigCung = ruler.bigCungs[bigIdx];

  const posInBig = posInCycle - bigIdx * bigWidth;
  const smallCount = bigCung.smallCungs.length;
  const smallWidth = bigWidth / smallCount;
  const smallIdx = Math.min(smallCount - 1, Math.floor(posInBig / smallWidth));

  return {
    rulerId,
    rulerName: ruler.name,
    usage: ruler.usage,
    mm: safeMm,
    bigCungName: bigCung.name,
    smallCungName: bigCung.smallCungs[smallIdx],
    isGood: bigCung.isGood,
    meaning: bigCung.meaning,
  };
}

/**
 * Tra cứu đồng thời cả 3 hệ thước tại 1 kích thước (mm)
 */
export function lookupLuBanAll(mm: number) {
  const r522 = lookupLuBanSingle(mm, '522');
  const r429 = lookupLuBanSingle(mm, '429');
  const r388 = lookupLuBanSingle(mm, '388');
  return {
    mm,
    cm: Number((mm / 10).toFixed(1)),
    results: { '522': r522, '429': r429, '388': r388 },
    allGoodCount: [r522, r429, r388].filter((r) => r.isGood).length,
    presets: luBanRaw.presets,
  };
}

/**
 * Tìm kích thước ĐẸP gần nhất (lùi về nhỏ hơn & tiến lên lớn hơn) quanh kích thước người dùng nhập.
 * Rất hữu ích khi cửa/bàn thờ thực tế rơi vào cung xấu và chủ nhà muốn chỉnh ±2–5 cm.
 */
export function findNearestGoodLuBan(
  mm: number,
  primaryRuler: LuBanRulerId,
  alsoRequireRuler?: LuBanRulerId
) {
  const isTargetGood = (val: number) => {
    if (val <= 0) return false;
    const ok1 = lookupLuBanSingle(val, primaryRuler).isGood;
    if (!ok1) return false;
    return alsoRequireRuler ? lookupLuBanSingle(val, alsoRequireRuler).isGood : true;
  };

  const rounded = Math.round(mm);
  let nearestLower: number | null = null;
  let nearestHigher: number | null = null;

  // Quét bước 5mm (chuẩn thi công thực tế, dễ đo đạc hơn lẻ 1mm)
  for (let delta = 5; delta <= 300; delta += 5) {
    if (nearestLower === null && isTargetGood(rounded - delta)) {
      nearestLower = rounded - delta;
    }
    if (nearestHigher === null && isTargetGood(rounded + delta)) {
      nearestHigher = rounded + delta;
    }
    if (nearestLower !== null && nearestHigher !== null) break;
  }

  return {
    isCurrentGood: isTargetGood(rounded),
    nearestLower: nearestLower !== null ? { mm: nearestLower, deltaMm: nearestLower - rounded, detail: lookupLuBanSingle(nearestLower, primaryRuler) } : null,
    nearestHigher: nearestHigher !== null ? { mm: nearestHigher, deltaMm: nearestHigher - rounded, detail: lookupLuBanSingle(nearestHigher, primaryRuler) } : null,
  };
}

/**
 * Sinh danh sách các cung nằm trong cửa sổ hiển thị [startMm, endMm] để vẽ thanh thước kéo trượt mượt trên Canvas/SVG.
 */
export function getLuBanRulerSegments(rulerId: LuBanRulerId, startMm: number, endMm: number) {
  const ruler = luBanRaw.rulers[rulerId];
  const cycle = ruler.cycleMm;
  const bigCount = ruler.bigCungs.length;
  const bigWidth = cycle / bigCount;

  const firstCycleIdx = Math.max(0, Math.floor(startMm / cycle));
  const lastCycleIdx = Math.ceil(endMm / cycle);
  const segments: Array<{
    startMm: number;
    endMm: number;
    bigCungName: string;
    isGood: boolean;
    smallCungs: Array<{ name: string; startMm: number; endMm: number }>;
  }> = [];

  for (let c = firstCycleIdx; c <= lastCycleIdx; c++) {
    for (let b = 0; b < bigCount; b++) {
      const segStart = c * cycle + b * bigWidth;
      const segEnd = segStart + bigWidth;
      if (segEnd < startMm || segStart > endMm) continue;

      const bigCung = ruler.bigCungs[b];
      const smallWidth = bigWidth / bigCung.smallCungs.length;
      const smallCungs = bigCung.smallCungs.map((sName, sIdx) => ({
        name: sName,
        startMm: Number((segStart + sIdx * smallWidth).toFixed(2)),
        endMm: Number((segStart + (sIdx + 1) * smallWidth).toFixed(2)),
      }));

      segments.push({
        startMm: Number(segStart.toFixed(2)),
        endMm: Number(segEnd.toFixed(2)),
        bigCungName: bigCung.name,
        isGood: bigCung.isGood,
        smallCungs,
      });
    }
  }
  return segments;
}

// ============================================================================
// TOOL 3: TUỔI MUA NHÀ / LÀM NHÀ (XEM 2 VỢ CHỒNG + GỢI Ý MƯỢN TUỔI)
// ============================================================================

export function evaluateSinglePersonYear(birthYear: number, targetYear: number, purpose: BuildPurpose) {
  const tuoiMu = targetYear - birthYear + 1;
  const personCanChi = getCanChi(birthYear);
  const targetCanChi = getCanChi(targetYear);

  // 1. Kiểm tra Kim Lâu
  const klRem = tuoiMu % 9;
  const klInfo = tuoiRaw.kimLauTypes[String(klRem) as keyof typeof tuoiRaw.kimLauTypes] ?? null;
  const hasKimLau = klInfo !== null;

  // 2. Kiểm tra Hoang Ốc (Nhất Cát 1, Nhì Nghi 2, Tam Địa Sát 3, Tứ Tấn Tài 4, Ngũ Thọ Tử 5, Lục Hoang Ốc 6)
  const tens = Math.floor(tuoiMu / 10);
  const units = tuoiMu % 10;
  const hoIndex = ((tens + units - 1) % 6 + 6) % 6 + 1;
  const hoInfo = tuoiRaw.hoangOcCungs[String(hoIndex) as keyof typeof tuoiRaw.hoangOcCungs];
  const hasHoangOc = !hoInfo.isGood;

  // 3. Kiểm tra Tam Tai
  const tamTaiGroup = tuoiRaw.tamTaiGroups.find((g) => g.birthChis.includes(personCanChi.chiIdx))!;
  const tamTaiYearPos = tamTaiGroup.badChis.indexOf(targetCanChi.chiIdx); // -1 hoặc 0,1,2
  const hasTamTai = tamTaiYearPos !== -1;

  // Đánh giá tổng hợp theo mục đích (Mua nhà xây sẵn nhẹ hơn Động thổ xây mới)
  const badCount = [hasKimLau, hasHoangOc, hasTamTai].filter(Boolean).length;
  let status: 'excellent' | 'acceptable_for_buy' | 'avoid' = 'excellent';
  let verdictTitle = 'Năm đẹp — Có thể tự đứng tên làm lễ';
  let verdictNote = 'Không phạm cả 3 hạn lớn (Tam Tai, Kim Lâu, Hoang Ốc).';

  if (purpose === 'build_new') {
    if (badCount === 0) {
      status = 'excellent';
    } else {
      status = 'avoid';
      verdictTitle = `Phạm ${badCount} hạn khi động thổ — Nên mượn tuổi hoặc dời năm`;
      verdictNote = 'Khi xây mới/động thổ cần tránh tối đa Kim Lâu và Hoang Ốc để yên tâm thi công.';
    }
  } else {
    // Mua nhà/chung cư đã xây sẵn
    if (badCount === 0) {
      status = 'excellent';
      verdictTitle = 'Năm rất đẹp để mua nhà & nhập trạch';
    } else if (!hasKimLau && !hasHoangOc && hasTamTai) {
      status = 'acceptable_for_buy';
      verdictTitle = 'Vẫn có thể mua căn hộ/nhà xây sẵn';
      verdictNote = 'Chỉ phạm Tam Tai, không phạm Kim Lâu và Hoang Ốc. Mua nhà hoàn thiện không động thổ nên ảnh hưởng nhẹ — chỉ cần chọn ngày đẹp ký HĐMB và nhập trạch.';
    } else if (!hasKimLau && hasHoangOc && !hasTamTai) {
      status = 'acceptable_for_buy';
      verdictTitle = 'Cân nhắc đứng tên vợ/chồng hoặc chọn ngày nhập trạch đẹp';
      verdictNote = 'Phạm Hoang Ốc nhưng không phạm Kim Lâu. Nếu mua căn hộ đầu tư hoặc ở sẵn có thể linh hoạt xử lý bằng lễ nhập trạch hoặc dùng tuổi bạn đời.';
    } else {
      status = 'avoid';
      verdictTitle = 'Phạm Kim Lâu — Nên xem tuổi bạn đời hoặc mượn tuổi nhập trạch';
      verdictNote = 'Nên ưu tiên kiểm tra tuổi vợ/chồng trước; nếu cả hai đều phạm thì mượn tuổi làm lễ nhập trạch.';
    }
  }

  return {
    birthYear,
    canChi: personCanChi.label,
    tuoiMu,
    targetYear,
    targetCanChi: targetCanChi.label,
    kimLau: {
      isBad: hasKimLau,
      name: klInfo?.name ?? 'Không phạm Kim Lâu',
      detail: klInfo?.impact ?? 'Thuận lợi về bản thân và gia đạo.',
    },
    hoangOc: {
      isBad: hasHoangOc,
      cungIndex: hoIndex,
      name: hoInfo.name,
      detail: hoInfo.meaning,
    },
    tamTai: {
      isBad: hasTamTai,
      yearNumber: hasTamTai ? tamTaiYearPos + 1 : null,
      name: hasTamTai ? `Phạm Tam Tai (năm thứ ${tamTaiYearPos + 1}/3)` : 'Không phạm Tam Tai',
      detail: hasTamTai ? tamTaiGroup.label : 'Không rơi vào chu kỳ 3 năm Tam Tai.',
    },
    isCompletelyClean: badCount === 0,
    badCount,
    status,
    verdictTitle,
    verdictNote,
  };
}

export interface BuildBuyYearInput {
  ownerBirthYear: number;
  spouseBirthYear?: number | null;     // Tùy chọn: xem chung cả 2 vợ chồng
  targetYear: number;                  // Mặc định năm hiện tại hoặc năm dự kiến (VD: 2026, 2027)
  purpose: BuildPurpose;               // 'buy_ready' | 'build_new'
}

export function analyzeBuildBuyYear(input: BuildBuyYearInput) {
  const owner = evaluateSinglePersonYear(input.ownerBirthYear, input.targetYear, input.purpose);
  const spouse =
    input.spouseBirthYear && input.spouseBirthYear >= 1940
      ? evaluateSinglePersonYear(input.spouseBirthYear, input.targetYear, input.purpose)
      : null;

  // Quyết định tổng thể cho gia đình
  let familyDecision: {
    action: 'owner_proceed' | 'use_spouse' | 'borrow_age';
    headline: string;
    detail: string;
  };

  if (owner.status === 'excellent' || (input.purpose === 'buy_ready' && owner.status === 'acceptable_for_buy')) {
    familyDecision = {
      action: 'owner_proceed',
      headline: `Tuổi gia chủ (${owner.birthYear} - ${owner.canChi}) có thể đứng làm lễ năm ${input.targetYear}`,
      detail: owner.verdictNote,
    };
  } else if (spouse && (spouse.status === 'excellent' || (input.purpose === 'buy_ready' && spouse.status === 'acceptable_for_buy'))) {
    familyDecision = {
      action: 'use_spouse',
      headline: `Không cần mượn người ngoài — Dùng ngay tuổi bạn đời (${spouse.birthYear} - ${spouse.canChi})`,
      // Sửa so với gói gốc: chỉ ghi "rất đẹp" khi bạn đời sạch cả 3 hạn; nếu còn phạm nhẹ thì nói rõ để không gây hiểu nhầm
      detail: spouse.status === 'excellent'
        ? `Tuổi ${owner.birthYear} phạm hạn trong năm ${input.targetYear}, nhưng tuổi bạn đời ${spouse.birthYear} (${spouse.tuoiMu} tuổi mụ) sạch cả 3 hạn. Có thể để bạn đời đứng lễ động thổ/nhập trạch.`
        : `Tuổi ${owner.birthYear} phạm hạn trong năm ${input.targetYear}. Tuổi bạn đời ${spouse.birthYear} (${spouse.tuoiMu} tuổi mụ) không phạm Kim Lâu, đủ để đứng tên ký mua và làm lễ nhập trạch nhà xây sẵn. ${spouse.verdictNote}`,
    };
  } else {
    familyDecision = {
      action: 'borrow_age',
      headline: spouse
        ? `Cả hai vợ chồng đều phạm hạn năm ${input.targetYear} — Gợi ý mượn tuổi hoặc dời lịch`
        : `Tuổi ${owner.birthYear} phạm hạn năm ${input.targetYear} — Gợi ý mượn tuổi hoặc xem tuổi bạn đời`,
      detail: 'Bên dưới là danh sách 6 năm sinh đẹp nhất (sạch cả 3 hạn và không lục xung với gia chủ) để anh chị chọn người thân mượn tuổi.',
    };
  }

  // Tự động tìm TOP 6 năm sinh đẹp nhất để mượn tuổi (ưu tiên lớn tuổi hơn gia chủ, Tam Hợp / Lục Hợp, loại Lục Xung)
  const ownerChi = getCanChi(input.ownerBirthYear).chiIdx;
  const lucXungChi = (ownerChi + 6) % 12;
  const lucHopChi = tuoiRaw.lucHopPairs[String(ownerChi) as keyof typeof tuoiRaw.lucHopPairs];
  const tamHopGroup = tuoiRaw.tamHopGroups.find((g) => g.includes(ownerChi)) ?? [];

  const minCandidateYear = input.targetYear - 68;
  const maxCandidateYear = input.targetYear - 25;
  const candidates: Array<{
    birthYear: number;
    canChi: string;
    tuoiMu: number;
    hoangOcName: string;
    compatibilityTag: string;
    score: number;
  }> = [];

  for (let y = minCandidateYear; y <= maxCandidateYear; y++) {
    if (y === input.ownerBirthYear || y === input.spouseBirthYear) continue;
    const evalCand = evaluateSinglePersonYear(y, input.targetYear, 'build_new');
    if (!evalCand.isCompletelyClean) continue;

    const candChi = getCanChi(y).chiIdx;
    if (candChi === lucXungChi) continue; // Loại tuổi Lục Xung với gia chủ

    let score = 0;
    let compatibilityTag = 'Bình hòa, sạch cả 3 hạn';
    if (candChi === lucHopChi) {
      score += 30;
      compatibilityTag = 'Lục Hợp với gia chủ · Rất tốt';
    } else if (tamHopGroup.includes(candChi)) {
      score += 25;
      compatibilityTag = 'Tam Hợp với gia chủ · Rất tốt';
    }
    // Ưu tiên người lớn tuổi hơn gia chủ (nhưng không quá cao tuổi)
    if (y < input.ownerBirthYear) score += 15;
    // Ưu tiên độ tuổi sung sức 35–60
    if (evalCand.tuoiMu >= 35 && evalCand.tuoiMu <= 60) score += 10;

    candidates.push({
      birthYear: y,
      canChi: evalCand.canChi,
      tuoiMu: evalCand.tuoiMu,
      hoangOcName: evalCand.hoangOc.name,
      compatibilityTag,
      score,
    });
  }

  const borrowSuggestions = candidates
    .sort((a, b) => b.score - a.score || a.birthYear - b.birthYear)
    .slice(0, 6);

  // Lộ trình 5 năm kế tiếp cho gia chủ (và bạn đời nếu có) để dễ cân nhắc thời điểm mua/xây
  const next5Years = Array.from({ length: 5 }, (_, i) => {
    const yr = input.targetYear + i;
    const o = evaluateSinglePersonYear(input.ownerBirthYear, yr, input.purpose);
    const s = spouse ? evaluateSinglePersonYear(spouse.birthYear, yr, input.purpose) : null;
    return {
      year: yr,
      canChi: o.targetCanChi,
      ownerClean: o.isCompletelyClean,
      ownerStatus: o.status,
      spouseClean: s ? s.isCompletelyClean : null,
      spouseStatus: s ? s.status : null,
    };
  });

  return {
    owner,
    spouse,
    familyDecision,
    borrowSuggestions,
    muonTuoiChecklist: tuoiRaw.muonTuoiChecklist,
    next5Years,
  };
}
