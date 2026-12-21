// ============================================================================
// FENG SHUI PART 2 CORE ENGINE v2.0 (mrthongtin.com)
//   4. Chọn tầng & Số căn chung cư (Ngũ hành Nạp Âm + Hà Đồ + Thực tế tòa nhà)
//   5. Xem ngày đẹp Cọc / Ký HĐMB / Nhập trạch (Âm lịch VN chuẩn + Giờ Hoàng Đạo)
// ============================================================================

import floorUnitRaw from '@/data/phong-thuy/floor-unit-data.json';
import datesRaw from '@/data/phong-thuy/auspicious-dates-data.json';
import { solarToLunarVN } from '@/lib/lunar-calendar-vn';
import { routes } from '@/lib/routes';

export type ElementType = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
export type LivingProfileId = 'balanced_liquid' | 'family_elderly' | 'high_view_quiet' | 'budget_value';
export type DatePurposeId = 'deposit' | 'sign_contract' | 'move_in';

// ============================================================================
// TOOL 4: CHỌN TẦNG & SỐ CĂN CHUNG CƯ
// ============================================================================

export function getNapAm(birthYear: number) {
  const idx60 = ((birthYear - 4) % 60 + 60) % 60;
  const canIdx = idx60 % 10;
  const chiIdx = idx60 % 12;
  const pair = floorUnitRaw.napAm30[Math.floor(idx60 / 2)];
  return {
    birthYear,
    canChi: `${floorUnitRaw.can[canIdx]} ${floorUnitRaw.chi[chiIdx]}`,
    napAmName: pair.name,
    element: pair.element as ElementType,
  };
}

export function evaluateElementRelation(floorElement: ElementType, ownerElement: ElementType) {
  const gen = floorUnitRaw.elementRelations.generates as Record<ElementType, ElementType>;
  const ctrl = floorUnitRaw.elementRelations.controls as Record<ElementType, ElementType>;

  if (gen[floorElement] === ownerElement) {
    return {
      relation: 'tuong_sinh' as const,
      label: 'Tương sinh (Đại cát)',
      score: 100,
      tier: 'excellent' as const,
      detail: `Tầng hành ${floorElement} sinh mệnh ${ownerElement} của gia chủ — nuôi dưỡng sinh khí tốt nhất.`,
    };
  }
  if (floorElement === ownerElement) {
    return {
      relation: 'binh_hoa' as const,
      label: 'Tương vượng (Rất tốt)',
      score: 88,
      tier: 'good' as const,
      detail: `Tầng hành ${floorElement} đồng hành cùng mệnh ${ownerElement} — ổn định, dễ an cư.`,
    };
  }
  if (ctrl[ownerElement] === floorElement) {
    return {
      relation: 'khac_xuat' as const,
      label: 'Bình hòa (Chế ngự được)',
      score: 68,
      tier: 'neutral' as const,
      detail: `Mệnh ${ownerElement} chế ngự được tầng hành ${floorElement} — hoàn toàn ở tốt nếu vị trí/tầm view đẹp.`,
    };
  }
  if (gen[ownerElement] === floorElement) {
    return {
      relation: 'sinh_xuat' as const,
      label: 'Trung bình (Sinh xuất)',
      score: 60,
      tier: 'neutral' as const,
      detail: `Mệnh ${ownerElement} sinh cho tầng hành ${floorElement} — chấp nhận được, có thể cân bằng bằng màu sắc nội thất.`,
    };
  }
  return {
    relation: 'tuong_khac' as const,
    label: 'Tương khắc (Nên tránh)',
    score: 25,
    tier: 'avoid' as const,
    detail: `Tầng hành ${floorElement} khắc mệnh ${ownerElement} — nên ưu tiên đổi sang tầng tương sinh/tương vượng cùng phân khúc.`,
  };
}

export interface FloorUnitInput {
  birthYear: number;
  totalFloors: number;               // Tổng số tầng của tòa (VD: 25, 30, 35, 40)
  livingProfile: LivingProfileId;    // Khẩu vị thực tế khi chọn tầng
  specificUnitCode?: string;         // Tùy chọn: nhập mã căn cụ thể (VD: '1808', '12A06', '09')
  avoidTabooFloors?: boolean;        // Mặc định true: tránh tầng 4, 13, 14 nếu ưu tiên thanh khoản
}

export function analyzeFloorAndUnit(input: FloorUnitInput) {
  const napAm = getNapAm(input.birthYear);
  const totalFloors = Math.max(5, Math.min(60, Math.round(input.totalFloors)));
  const profile = floorUnitRaw.livingProfiles[input.livingProfile];
  const avoidTaboo = input.avoidTabooFloors ?? true;

  const digitMap = floorUnitRaw.haDoDigitElement as Record<string, ElementType>;
  const tailBreakdown = Object.entries(digitMap).map(([digit, el]) => ({
    digit: Number(digit),
    element: el,
    eval: evaluateElementRelation(el, napAm.element),
  }));

  const bestTails = tailBreakdown.filter((d) => d.eval.tier === 'excellent').map((d) => d.digit);
  const goodTails = tailBreakdown.filter((d) => d.eval.tier === 'good').map((d) => d.digit);
  const avoidTails = tailBreakdown.filter((d) => d.eval.tier === 'avoid').map((d) => d.digit);

  const floorList = [];
  for (let floor = 2; floor <= totalFloors; floor++) {
    const tail = floor % 10;
    const floorElement = digitMap[String(tail)];
    const fsEval = evaluateElementRelation(floorElement, napAm.element);

    const ratio = floor / totalFloors;
    let practicalScore = 75;
    const practicalTags: string[] = [];

    const [minR, maxR] = profile.idealRatioRange;
    if (ratio >= minR && ratio <= maxR) {
      practicalScore += 22;
      practicalTags.push('Đúng khoảng tầng lý tưởng');
    } else if (floor < profile.avoidLowBelow) {
      practicalScore -= 25;
      practicalTags.push('Tầng thấp · dễ ồn/bụi');
    } else if (floor === totalFloors && profile.avoidTopFloor) {
      practicalScore -= 30;
      practicalTags.push('Tầng áp mái · dễ nóng trần');
    } else if (floor === totalFloors - 1 && profile.avoidTopFloor) {
      practicalScore -= 8;
      practicalTags.push('Sát tầng mái');
    }

    const isTabooFloor = [4, 13, 14].includes(floor);
    if (isTabooFloor) {
      if (input.livingProfile === 'budget_value') {
        practicalScore += 10;
        practicalTags.push('Giá thường mềm hơn 3–5%');
      } else if (avoidTaboo) {
        practicalScore -= 22;
        practicalTags.push('Khách truyền thống hay ngại số này');
      }
    }

    const combinedScore = Math.round(fsEval.score * 0.55 + Math.max(0, Math.min(100, practicalScore)) * 0.45);

    const zoneLabel =
      floor <= 7
        ? 'Tầng thấp'
        : floor === totalFloors
        ? 'Tầng áp mái'
        : ratio <= 0.72
        ? 'Tầng trung (Vàng)'
        : 'Tầng cao';

    floorList.push({
      floor,
      tail,
      element: floorElement,
      fengShui: fsEval,
      zoneLabel,
      practicalScore: Math.max(0, Math.min(100, practicalScore)),
      practicalTags,
      isTabooFloor,
      combinedScore,
    });
  }

  // Sửa so với gói gốc: khi bật "Tránh tầng tâm lý" thì tầng 4, 13, 14 không vào top gợi ý
  // (gói gốc chỉ trừ 22 điểm, nên tầng 13 trong khoảng lý tưởng vẫn lọt top 6).
  const excludeTaboo = avoidTaboo && input.livingProfile !== 'budget_value';
  const topRecommendedFloors = [...floorList]
    .filter((f) => !(excludeTaboo && f.isTabooFloor))
    .sort((a, b) => b.combinedScore - a.combinedScore || a.floor - b.floor)
    .slice(0, 6);

  let unitAnalysis: null | {
    rawCode: string;
    digitsOnly: string;
    lastDigit: number;
    unitElement: ElementType;
    fengShui: ReturnType<typeof evaluateElementRelation>;
    digitSum: number;
    nutScore: number;
    folkReading: { sentiment: string; tag: string; note: string } | null;
    summary: string;
  } = null;

  if (input.specificUnitCode && input.specificUnitCode.trim().length > 0) {
    const rawCode = input.specificUnitCode.trim().toUpperCase();
    const digitsOnly = rawCode.replace(/\D/g, '');
    if (digitsOnly.length > 0) {
      const lastDigit = Number(digitsOnly[digitsOnly.length - 1]);
      const lastTwo = digitsOnly.slice(-2).padStart(2, '0');
      const unitElement = digitMap[String(lastDigit)];
      const fs = evaluateElementRelation(unitElement, napAm.element);
      const digitSum = digitsOnly.split('').reduce((s, ch) => s + Number(ch), 0);
      const nutScore = digitSum % 10 === 0 ? 10 : digitSum % 10;

      const folkMap = floorUnitRaw.folkNumberNotes as Record<string, { sentiment: string; tag: string; note: string }>;
      const folkReading = folkMap[lastTwo] ?? null;

      unitAnalysis = {
        rawCode,
        digitsOnly,
        lastDigit,
        unitElement,
        fengShui: fs,
        digitSum,
        nutScore,
        folkReading,
        summary: `Căn ${rawCode} có số đuôi ${lastDigit} (hành ${unitElement}) — ${fs.label.toLowerCase()} với mệnh ${napAm.element}. Tổng nút đạt ${nutScore === 10 ? '10 (Bù)' : `${nutScore} nút`}${folkReading ? ` · ${folkReading.tag}` : ''}.`,
      };
    }
  }

  return {
    ownerProfile: {
      ...napAm,
      bestTails,
      goodTails,
      avoidTails,
      haDoSummary: `Mệnh ${napAm.napAmName} (${napAm.element}): Tầng đại cát có đuôi ${bestTails.join(', ')} (Tương sinh) và ${goodTails.join(', ')} (Tương vượng); nên hạn chế tầng đuôi ${avoidTails.join(', ')} (Tương khắc).`,
    },
    livingProfileMeta: profile,
    topRecommendedFloors,
    allFloors: floorList,
    unitAnalysis,
    funnelLink: {
      url: routes.traCuu({ loai: 'Chung cư', tang: topRecommendedFloors.slice(0, 4).map((f) => f.floor).join(',') }),
      label: `Tìm căn hộ tầng đẹp (${topRecommendedFloors.slice(0, 4).map((f) => `T${f.floor}`).join(', ')})`,
    },
  };
}

// ============================================================================
// TOOL 5: XEM NGÀY ĐẸP CỌC / KÝ HĐMB / NHẬP TRẠCH
// ============================================================================

export interface AuspiciousDateInput {
  ownerBirthYear: number;
  year: number;                  // Năm dương lịch muốn tra (VD: 2026, 2027)
  month: number;                 // Tháng dương lịch 1..12
  purpose: DatePurposeId;        // 'deposit' | 'sign_contract' | 'move_in'
  onlyBusinessDays?: boolean;    // Mặc định true cho sign_contract (tránh Chủ nhật phòng công chứng đóng cửa)
  preferWeekends?: boolean;      // Mặc định false; bật true cho move_in nếu gia đình muốn chuyển nhà cuối tuần
}

export interface EvaluatedDay {
  solarDate: string;             // 'YYYY-MM-DD'
  solarDisplay: string;          // 'DD/MM/YYYY'
  weekday: number;               // 0 = CN .. 6 = T7
  weekdayLabel: string;
  lunarDisplay: string;          // '15/11 ÂL' (hoặc thêm 'nhuận')
  lunarDay: number;
  lunarMonth: number;
  dayCanChi: string;
  isHoangDao: boolean;
  spiritName: string;
  trucName: string;
  trucNote: string;
  isOwnerCompatible: boolean;
  compatibilityTag: string;
  score: number;
  rating: 'dai_cat' | 'tot' | 'trung_binh' | 'tranh';
  ratingLabel: string;
  disqualifyReasons: string[];
  goodHoursAll: Array<{ chi: string; range: string; isBusiness: boolean; isMorning: boolean }>;
  recommendedHours: Array<{ chi: string; range: string }>;
}

export function findAuspiciousDates(input: AuspiciousDateInput) {
  const ownerChiIdx = ((input.ownerBirthYear - 4) % 12 + 12) % 12;
  const ownerCanIdx = ((input.ownerBirthYear - 4) % 10 + 10) % 10;
  const ownerCanChi = `${datesRaw.can[ownerCanIdx]} ${datesRaw.chi[ownerChiIdx]}`;

  const lucXungChi = (ownerChiIdx + 6) % 12;
  const lucHopChi = datesRaw.lucHopPairs[String(ownerChiIdx) as keyof typeof datesRaw.lucHopPairs];
  const tamHopGroup = datesRaw.tamHopGroups.find((g) => g.includes(ownerChiIdx)) ?? [];

  const onlyBusiness = input.onlyBusinessDays ?? (input.purpose === 'sign_contract');
  const preferWeekends = input.preferWeekends ?? false;

  const daysInMonth = new Date(input.year, input.month, 0).getDate();
  const allDays: EvaluatedDay[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const jsDate = new Date(input.year, input.month - 1, d);
    const weekday = jsDate.getDay();
    const lunar = solarToLunarVN(d, input.month, input.year);

    const dayCanChi = `${datesRaw.can[lunar.dayCanIdx]} ${datesRaw.chi[lunar.dayChiIdx]}`;
    const lunarDisplay = `${String(lunar.day).padStart(2, '0')}/${String(lunar.month).padStart(2, '0')}${lunar.isLeap ? ' nhuận' : ''} ÂL`;

    const thanhLongStart = ((lunar.month - 1) % 6) * 2;
    const spiritIdx = ((lunar.dayChiIdx - thanhLongStart) % 12 + 12) % 12;
    const spirit = datesRaw.hoangDaoSpirits[spiritIdx];

    const monthChiIdx = (lunar.month + 1) % 12;
    const trucIdx = ((lunar.dayChiIdx - monthChiIdx) % 12 + 12) % 12;
    const truc = datesRaw.truc12[trucIdx];
    const trucPurposeScore = truc[input.purpose];

    const disqualifyReasons: string[] = [];
    if (lunar.dayChiIdx === lucXungChi) {
      disqualifyReasons.push(`Xung tuổi gia chủ (${datesRaw.chi[lunar.dayChiIdx]} xung ${datesRaw.chi[ownerChiIdx]})`);
    }
    if (datesRaw.tamNuongDays.includes(lunar.day)) {
      disqualifyReasons.push(`Ngày Tam Nương (${lunar.day} ÂL)`);
    }
    if (datesRaw.nguyetKyDays.includes(lunar.day)) {
      disqualifyReasons.push(`Ngày Nguyệt Kỵ (${lunar.day} ÂL)`);
    }
    const satChuChi = datesRaw.satChuByLunarMonth[String(lunar.month) as keyof typeof datesRaw.satChuByLunarMonth];
    if (lunar.dayChiIdx === satChuChi) {
      disqualifyReasons.push(`Ngày Sát Chủ tháng ${lunar.month} ÂL`);
    }
    const thuTuChi = datesRaw.thuTuByLunarMonth[String(lunar.month) as keyof typeof datesRaw.thuTuByLunarMonth];
    if (lunar.dayChiIdx === thuTuChi) {
      disqualifyReasons.push(`Ngày Thụ Tử tháng ${lunar.month} ÂL`);
    }
    if (trucPurposeScore <= -2) {
      disqualifyReasons.push(`${truc.name} (kỵ việc lớn)`);
    }

    let compatibilityTag = 'Bình hòa với tuổi';
    let compatBonus = 0;
    if (lunar.dayChiIdx === lucHopChi) {
      compatibilityTag = 'Lục Hợp tuổi gia chủ';
      compatBonus = 15;
    } else if (tamHopGroup.includes(lunar.dayChiIdx) && lunar.dayChiIdx !== ownerChiIdx) {
      compatibilityTag = 'Tam Hợp tuổi gia chủ';
      compatBonus = 12;
    } else if (lunar.dayChiIdx === lucXungChi) {
      compatibilityTag = 'Lục Xung (Tránh)';
    }

    const goodHourIndices =
      datesRaw.hoangDaoHoursByDayChiMod6[String(lunar.dayChiIdx % 6) as keyof typeof datesRaw.hoangDaoHoursByDayChiMod6];
    const goodHoursAll = goodHourIndices.map((idx) => datesRaw.hourRanges[idx]);

    const recommendedHours = goodHoursAll
      .filter((h) => (input.purpose === 'move_in' ? h.isMorning : h.isBusiness))
      .map((h) => ({ chi: h.chi, range: h.range }));

    let score = 50;
    if (spirit.isHoangDao) score += 22;
    else score -= 12;

    score += trucPurposeScore * 8;
    score += compatBonus;

    if (input.purpose === 'sign_contract' && weekday === 0) {
      score -= 18;
    }
    if (preferWeekends && (weekday === 0 || weekday === 6)) {
      score += 8;
    }
    if (recommendedHours.length >= 2) {
      score += 5;
    }

    const hasHardDisqualify = disqualifyReasons.length > 0;
    if (hasHardDisqualify) {
      score = Math.min(35, score - 35);
    }
    score = Math.max(0, Math.min(100, score));

    let rating: EvaluatedDay['rating'] = 'trung_binh';
    let ratingLabel = 'Bình thường';
    if (hasHardDisqualify) {
      rating = 'tranh';
      ratingLabel = 'Nên tránh';
    } else if (score >= 82 && spirit.isHoangDao) {
      rating = 'dai_cat';
      ratingLabel = 'Đại cát';
    } else if (score >= 66) {
      rating = 'tot';
      ratingLabel = 'Ngày tốt';
    }

    allDays.push({
      solarDate: `${input.year}-${String(input.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      solarDisplay: `${String(d).padStart(2, '0')}/${String(input.month).padStart(2, '0')}/${input.year}`,
      weekday,
      weekdayLabel: datesRaw.weekdayLabels[weekday],
      lunarDisplay,
      lunarDay: lunar.day,
      lunarMonth: lunar.month,
      dayCanChi,
      isHoangDao: spirit.isHoangDao,
      spiritName: spirit.name,
      trucName: truc.name,
      trucNote: truc.note,
      isOwnerCompatible: lunar.dayChiIdx !== lucXungChi,
      compatibilityTag,
      score,
      rating,
      ratingLabel,
      disqualifyReasons,
      goodHoursAll,
      recommendedHours:
        recommendedHours.length > 0
          ? recommendedHours
          : goodHoursAll.slice(0, 3).map((h) => ({ chi: h.chi, range: h.range })),
    });
  }

  const recommendedDays = allDays
    .filter((day) => {
      if (day.rating === 'tranh' || day.rating === 'trung_binh') return false;
      if (onlyBusiness && day.weekday === 0) return false;
      return true;
    })
    .sort((a, b) => b.score - a.score || a.solarDate.localeCompare(b.solarDate));

  const purposeMeta = datesRaw.purposeMeta[input.purpose];

  return {
    owner: {
      birthYear: input.ownerBirthYear,
      canChi: ownerCanChi,
      avoidDayChi: datesRaw.chi[lucXungChi],
    },
    monthLabel: `Tháng ${String(input.month).padStart(2, '0')}/${input.year}`,
    purposeMeta,
    summary: {
      totalDays: allDays.length,
      recommendedCount: recommendedDays.length,
      daiCatCount: recommendedDays.filter((d) => d.rating === 'dai_cat').length,
      avoidCount: allDays.filter((d) => d.rating === 'tranh').length,
    },
    recommendedDays,
    allDays,
  };
}
