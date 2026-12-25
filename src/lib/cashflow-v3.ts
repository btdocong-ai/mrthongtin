/**
 * Tính dòng tiền Bản 3.0 (theo đặc tả "Tính dòng tiền v3.0", anh chốt 21/12/2026).
 * Đơn vị: VNĐ. Mọi số trên giao diện (KPI, hộp "Tôi đọc kết quả", bảng năm, khối giải pháp)
 * đều đọc chung một mảng monthlyRecords[] để không vênh số.
 *
 * Khác đặc tả có chủ đích (sửa lỗi logic):
 * - firstPositiveYear chỉ xét năm có tháng đã cho thuê (m > handoverMonths). Đặc tả gốc trả về
 *   "năm 1" với kịch bản HTLS vì 24 tháng đầu dòng tiền = 0. Từ năm đó dòng tiền phải dương tới hết
 *   kỳ vay (25/12/2026): dương lúc ưu đãi rồi âm lại thì không tính, xem earlyPositive.
 * - Năm thoát hàng không vượt quá thời hạn vay.
 */
import { cashflow as GIA_DINH } from '@/data/settings.json';

export type ScenarioPresetId = 'secondary_rent_now' | 'primary_htls' | 'exit_5y';
export type PropertyTypeId = 'apartment' | 'shophouse_townhouse' | 'serviced_house';
export type RepaymentMethod = 'equal_principal' | 'annuity';
export type ShockMode = 'flat_post_promo' | 'cyclical_window';

export interface LumpSumPrepayment {
  month: number;
  amount: number;
  penaltyRate: number;
}

export interface CashflowInput {
  scenarioPreset: ScenarioPresetId;
  propertyType: PropertyTypeId;

  propertyPrice: number;
  bankValuationRatio: number;
  ltvOnPrice: number;
  buyFeeRate: number;
  maintenanceFundRate: number;
  capexFurniture: number;

  handoverMonths: number;
  /** Số tháng làm nội thất & tìm khách đầu tiên sau khi nhận nhà (0 thứ cấp, 2–3 sơ cấp) */
  fitoutAndLeaseUpMonths: number;
  gracePeriodMonths: number;
  earlyPaymentDiscountPct: number;

  promoRate: number;
  promoMonths: number;
  floatingRate: number;
  loanYears: number;
  repaymentMethod: RepaymentMethod;

  shockMode: ShockMode;
  shockRateDelta: number;
  shockStartMonth: number;
  shockDurationMonths: number;
  lumpSumPrepayments: LumpSumPrepayment[];

  monthlyRent: number;
  rentGrowthRate: number;
  vacancyMonthsPerYear: number;
  operatingCostPct: number;
  managementFeePerMonth: number;
  brokerRenewalMonths: number;
  avgLeaseYears: number;
  fireInsurancePct: number;
  rentalTaxEnabled: boolean;
  rentalTaxThreshold: number;
  /** Doanh thu cho thuê từ căn khác mỗi năm (VNĐ), cộng vào khi so ngưỡng thuế */
  otherAnnualRentalIncome?: number;

  refitCycleYears: number;
  refitCostPct: number;
  inflationRate: number;
  showRealPurchasingPower: boolean;

  exitYear: number;
  expectedAppreciationRate: number;
  sellCostPct: number;
  earlyRepaymentPenaltyPct: number;
  savingsBenchmarkRate: number;
}

export interface PropertyPreset {
  label: string;
  defaultRentYieldPct: number;
  realismWarningYieldPct: number;
  vacancyMonthsPerYear: number;
  operatingCostPct: number;
  managementFeePerMonth: number;
  brokerRenewalMonths: number;
  avgLeaseYears: number;
  capexFurniturePct: number;
  refitCycleYears: number;
  refitCostPct: number;
  bankValuationRatio: number;
  fireInsurancePct: number;
  note: string;
}

export const PROPERTY_PRESETS: Record<PropertyTypeId, PropertyPreset> = {
  apartment: {
    label: 'Chung cư cao tầng',
    defaultRentYieldPct: GIA_DINH.tySuatThue, // cùng một nguồn với trang chủ, trang dự án
    realismWarningYieldPct: 5.8,
    vacancyMonthsPerYear: 1.0,
    operatingCostPct: 8,
    managementFeePerMonth: 1_800_000,
    brokerRenewalMonths: 0.5,
    avgLeaseYears: 1.5,
    capexFurniturePct: 4.5,
    refitCycleYears: 7,
    refitCostPct: 3.5,
    bankValuationRatio: 95,
    fireInsurancePct: 0.1,
    note: 'Căn hộ Hà Nội cho thuê dài hạn hiếm khi vượt tỷ suất 5,5–6%/năm; cần dự phòng làm mới nội thất sau 6–7 năm.',
  },
  shophouse_townhouse: {
    label: 'Liền kề / Shophouse KĐT mới',
    defaultRentYieldPct: 2.2,
    realismWarningYieldPct: 3.8,
    vacancyMonthsPerYear: 2.5,
    operatingCostPct: 6,
    managementFeePerMonth: 3_500_000,
    brokerRenewalMonths: 1.0,
    avgLeaseYears: 2.5,
    capexFurniturePct: 12.0,
    refitCycleYears: 10,
    refitCostPct: 4.0,
    bankValuationRatio: 85,
    fireInsurancePct: 0.08,
    note: 'Chi phí hoàn thiện nhà thô lớn và thời gian lấp đầy dân cư dài; động lực chính là tăng giá vốn theo hạ tầng.',
  },
  serviced_house: {
    label: 'Nhà phố / CCMN dòng tiền',
    defaultRentYieldPct: 7.2,
    realismWarningYieldPct: 9.5,
    vacancyMonthsPerYear: 1.2,
    operatingCostPct: 18,
    managementFeePerMonth: 2_500_000,
    brokerRenewalMonths: 0.5,
    avgLeaseYears: 1.0,
    capexFurniturePct: 8.0,
    refitCycleYears: 5,
    refitCostPct: 5.0,
    bankValuationRatio: 80,
    fireInsurancePct: 0.15,
    note: 'Tỷ suất gộp cao nhưng chi phí vận hành, hao mòn thiết bị và định giá ngân hàng chặt hơn.',
  },
};

export type SectionId = 'basic' | 'primary_htls_compare' | 'exit_strategy' | 'cashflow_table';

export const SCENARIO_PRESETS: Record<
  ScenarioPresetId,
  { label: string; subtitle: string; overrides: Partial<CashflowInput>; expandSections: SectionId[] }
> = {
  secondary_rent_now: {
    label: 'Mua cho thuê ngay',
    subtitle: 'Nhận nhà ngay, có dòng tiền thuê từ tháng 1',
    overrides: {
      handoverMonths: 0,
      fitoutAndLeaseUpMonths: 0,
      gracePeriodMonths: 0,
      // Cùng một nguồn với số lúc mới mở trang (settings.cashflow), bấm lại thẻ không đổi lãi
      promoRate: GIA_DINH.laiUuDai,
      promoMonths: GIA_DINH.thangUuDai,
      floatingRate: GIA_DINH.laiThaNoi,
      buyFeeRate: GIA_DINH.phiMua,
      maintenanceFundRate: 0,
      earlyPaymentDiscountPct: 0,
    },
    expandSections: ['basic', 'cashflow_table'],
  },
  primary_htls: {
    label: 'Dự án đang xây (HTLS 0%)',
    subtitle: 'Miễn lãi & ân hạn gốc khi chờ bàn giao, kiểm tra vách đá dòng tiền',
    overrides: {
      handoverMonths: 24,
      fitoutAndLeaseUpMonths: 3,
      gracePeriodMonths: 24,
      promoRate: 0,
      promoMonths: 24,
      floatingRate: 9.0,
      buyFeeRate: 0.5,
      maintenanceFundRate: 2.0,
      bankValuationRatio: 100,
      earlyPaymentDiscountPct: 12,
    },
    expandSections: ['basic', 'primary_htls_compare', 'cashflow_table'],
  },
  exit_5y: {
    label: 'Đầu tư 5 năm chốt lời',
    subtitle: 'Tính tổng lãi gồm dòng tiền + tăng giá vốn so với gửi tiết kiệm',
    overrides: {
      exitYear: 5,
      expectedAppreciationRate: 8.0,
      sellCostPct: 3.0,
      earlyRepaymentPenaltyPct: 0,
    },
    expandSections: ['basic', 'exit_strategy', 'cashflow_table'],
  },
};

/** Nạp thông số thị trường nền theo loại hình (tiền thuê tính theo tỷ suất mặc định). */
export function applyPropertyPreset(input: CashflowInput, type: PropertyTypeId): CashflowInput {
  const p = PROPERTY_PRESETS[type];
  return {
    ...input,
    propertyType: type,
    vacancyMonthsPerYear: p.vacancyMonthsPerYear,
    operatingCostPct: p.operatingCostPct,
    managementFeePerMonth: p.managementFeePerMonth,
    brokerRenewalMonths: p.brokerRenewalMonths,
    avgLeaseYears: p.avgLeaseYears,
    capexFurniture: Math.round((input.propertyPrice * p.capexFurniturePct) / 100 / 1e6) * 1e6,
    refitCycleYears: p.refitCycleYears,
    refitCostPct: p.refitCostPct,
    bankValuationRatio: p.bankValuationRatio,
    fireInsurancePct: p.fireInsurancePct,
    monthlyRent: Math.round((input.propertyPrice * p.defaultRentYieldPct) / 100 / 12 / 5e5) * 5e5,
  };
}

/**
 * Kịch bản chỉ ghi đè tham số cấu trúc giao dịch.
 * Rời kịch bản "Dự án đang xây" thì trả về cấu trúc nhà có sẵn (không chờ bàn giao, lãi thường, định giá theo
 * loại hình), để "Đầu tư 5 năm" không giữ nhầm 24 tháng chờ và lãi 0%.
 */
export function applyScenarioPreset(input: CashflowInput, id: ScenarioPresetId): CashflowInput {
  const s = SCENARIO_PRESETS[id];
  const roiHtls: Partial<CashflowInput> =
    input.scenarioPreset === 'primary_htls' && id !== 'primary_htls'
      ? { ...SCENARIO_PRESETS.secondary_rent_now.overrides, bankValuationRatio: PROPERTY_PRESETS[input.propertyType].bankValuationRatio }
      : {};
  const next = { ...input, ...roiHtls, ...s.overrides, scenarioPreset: id };
  next.shockStartMonth = next.promoMonths + 1;
  return next;
}

export interface MonthlyRecord {
  month: number;
  year: number;
  annualRate: number;
  balance: number;
  principal: number;
  interest: number;
  totalDebtService: number;
  extraPrepay: number;
  extraPrepayPenalty: number;
  effectiveGrossRent: number;
  operatingCosts: number;
  rentalTax: number;
  netRent: number;
  oneOffCapex: number;
  operatingCashflow: number;
  totalNetCashflow: number;
  cumulativeCashflow: number;
  realCumulativeCashflow: number;
  operatingProfitPnL: number;
  interestCoveragePct: number;
  principalCoveredByTenantPct: number;
}

export function simulateCashflow(input: CashflowInput) {
  const totalMonths = Math.max(12, Math.round(input.loanYears) * 12);

  // 1. Vốn vay thực tế (tính đến độ vênh định giá ngân hàng)
  const maxBankLoan = input.propertyPrice * (input.bankValuationRatio / 100) * 0.8;
  const desiredLoan = input.propertyPrice * (input.ltvOnPrice / 100);
  const actualLoan = Math.min(desiredLoan, maxBankLoan);
  const valuationGapCash = Math.max(0, desiredLoan - maxBankLoan);

  const downPayment = input.propertyPrice - actualLoan;
  const buyFees = input.propertyPrice * (input.buyFeeRate / 100);
  const maintenanceFund = input.propertyPrice * (input.maintenanceFundRate / 100);
  const upfrontCashT0 = downPayment + buyFees + (input.handoverMonths === 0 ? maintenanceFund + input.capexFurniture : 0);
  const handoverCashNeeded = input.handoverMonths > 0 ? maintenanceFund + input.capexFurniture : 0;

  /** Tiền thuê bắt đầu từ tháng rentStartAfter + 1 */
  const rentStartAfter = input.handoverMonths + Math.max(0, input.fitoutAndLeaseUpMonths ?? 0);

  let balance = actualLoan;
  let cumulativeCashflow = 0;
  let maxCashBurn = 0;
  let maxCashBurnMonth = 0;
  let totalInterest = 0;
  let totalPrincipalPaid = 0;

  const monthlyRecords: MonthlyRecord[] = [];

  for (let m = 1; m <= totalMonths; m++) {
    const yearIndex = Math.ceil(m / 12);

    // A. Lãi suất tháng m (kèm thử sốc phẳng hoặc sốc chu kỳ)
    let annualRate = m <= input.promoMonths ? input.promoRate : input.floatingRate;
    if (m > input.promoMonths && input.shockRateDelta > 0) {
      if (input.shockMode === 'flat_post_promo') {
        annualRate += input.shockRateDelta;
      } else if (m >= input.shockStartMonth && m < input.shockStartMonth + input.shockDurationMonths) {
        annualRate += input.shockRateDelta;
      }
    }
    const r = annualRate / 100 / 12;

    // B. Gốc & lãi tháng m
    const interest = balance * r;
    let principal = 0;
    const remainingRepaymentMonths = totalMonths - m + 1;
    if (m > input.gracePeriodMonths && balance > 0) {
      if (input.repaymentMethod === 'equal_principal') {
        principal = balance / remainingRepaymentMonths;
      } else if (r === 0) {
        principal = balance / remainingRepaymentMonths;
      } else {
        const f = Math.pow(1 + r, remainingRepaymentMonths);
        const pmt = (balance * (r * f)) / (f - 1);
        principal = Math.max(0, pmt - interest);
      }
    }
    principal = Math.min(principal, balance);
    balance -= principal;

    // C. Trả bớt gốc đột xuất
    let extraPrepay = 0;
    let extraPrepayPenalty = 0;
    const prepayEvent = input.lumpSumPrepayments.find((p) => p.month === m);
    if (prepayEvent && balance > 0) {
      extraPrepay = Math.min(prepayEvent.amount, balance);
      extraPrepayPenalty = extraPrepay * (prepayEvent.penaltyRate / 100);
      balance -= extraPrepay;
    }

    const totalDebtService = principal + interest;

    // D. Doanh thu thuê & lỗ rò vận hành
    let effectiveGrossRent = 0;
    let operatingCosts = 0;
    let rentalTax = 0;
    let netRent = 0;
    let oneOffCapex = 0;

    if (input.handoverMonths > 0 && m === input.handoverMonths) oneOffCapex += handoverCashNeeded;

    // Đã nhận nhà nhưng còn làm nội thất, tìm khách đầu tiên: chưa có tiền thuê,
    // chủ nhà vẫn đóng phí quản lý đủ tháng và bảo hiểm cháy nổ (anh chốt 21/12/2026).
    if (m > input.handoverMonths && m <= rentStartAfter) {
      operatingCosts = input.managementFeePerMonth + (input.propertyPrice * (input.fireInsurancePct / 100)) / 12;
      netRent = -operatingCosts;
    }

    if (m > rentStartAfter) {
      const operatingYear = Math.floor((m - rentStartAfter - 1) / 12);
      const currentMonthlyRent = input.monthlyRent * Math.pow(1 + input.rentGrowthRate / 100, operatingYear);
      const occupancyRatio = (12 - input.vacancyMonthsPerYear) / 12;

      effectiveGrossRent = currentMonthlyRent * occupancyRatio;
      const annualGrossRent = currentMonthlyRent * (12 - input.vacancyMonthsPerYear);

      // Thuế cho thuê (anh chốt 21/12/2026): khi tổng doanh thu cho thuê năm (căn này + căn khác) vượt ngưỡng,
      // GTGT 5% trên toàn bộ doanh thu căn này, TNCN 5% chỉ trên phần vượt ngưỡng.
      if (input.rentalTaxEnabled && annualGrossRent > 0) {
        const totalAnnualRentForTax = annualGrossRent + (input.otherAnnualRentalIncome ?? 0);
        if (totalAnnualRentForTax > input.rentalTaxThreshold) {
          const vat = effectiveGrossRent * 0.05;
          const taxableExcessAnnual = Math.max(0, totalAnnualRentForTax - input.rentalTaxThreshold);
          const excessRatio = Math.min(annualGrossRent, taxableExcessAnnual) / annualGrossRent;
          const pit = effectiveGrossRent * excessRatio * 0.05;
          rentalTax = vat + pit;
        }
      }

      const maintenanceOpex = effectiveGrossRent * (input.operatingCostPct / 100);
      const vacancyMgmtFee = input.managementFeePerMonth * (input.vacancyMonthsPerYear / 12);
      const brokerTurnoverFee = input.avgLeaseYears > 0 ? (currentMonthlyRent * input.brokerRenewalMonths) / (input.avgLeaseYears * 12) : 0;
      const fireInsurance = (input.propertyPrice * (input.fireInsurancePct / 100)) / 12;

      operatingCosts = maintenanceOpex + vacancyMgmtFee + brokerTurnoverFee + fireInsurance;
      netRent = effectiveGrossRent - operatingCosts - rentalTax;

    }
    const monthsSinceHandover = m - input.handoverMonths;
    if (input.refitCycleYears > 0 && monthsSinceHandover > 0 && monthsSinceHandover % (input.refitCycleYears * 12) === 0 && m < totalMonths) {
      oneOffCapex += input.propertyPrice * (input.refitCostPct / 100);
    }

    // E. Dòng tiền ròng & quy đổi sức mua thực
    const operatingCashflow = netRent - totalDebtService;
    const totalNetCashflow = operatingCashflow - extraPrepay - extraPrepayPenalty - oneOffCapex;

    cumulativeCashflow += totalNetCashflow;
    if (cumulativeCashflow < -maxCashBurn) {
      maxCashBurn = Math.abs(cumulativeCashflow);
      maxCashBurnMonth = m;
    }

    totalInterest += interest;
    totalPrincipalPaid += principal + extraPrepay;

    const discountFactor = Math.pow(1 + input.inflationRate / 100, m / 12);

    // F. Tách Cashflow vs P&L
    const operatingProfitPnL = netRent - interest;
    const interestCoveragePct = interest > 0 ? Math.min(100, (netRent / interest) * 100) : 100;
    const principalCoveredByTenantPct = principal > 0 && netRent > interest ? Math.min(100, ((netRent - interest) / principal) * 100) : 0;

    monthlyRecords.push({
      month: m,
      year: yearIndex,
      annualRate,
      balance,
      principal,
      interest,
      totalDebtService,
      extraPrepay,
      extraPrepayPenalty,
      effectiveGrossRent,
      operatingCosts,
      rentalTax,
      netRent,
      oneOffCapex,
      operatingCashflow,
      totalNetCashflow,
      cumulativeCashflow,
      realCumulativeCashflow: cumulativeCashflow / discountFactor,
      operatingProfitPnL,
      interestCoveragePct,
      principalCoveredByTenantPct,
    });
  }

  const years = Math.round(totalMonths / 12);
  // 2. Các mốc quan trọng
  const firstRentMonth = monthlyRecords[Math.min(rentStartAfter, totalMonths - 1)];
  const postPromoMonth = monthlyRecords[Math.min(input.promoMonths, totalMonths - 1)];
  /** Các năm đã có tiền thuê, kèm dấu của dòng tiền năm */
  const rentYears: { year: number; ok: boolean }[] = [];
  for (let y = 1; y <= years; y++) {
    const ys = monthlyRecords.filter((r) => r.year === y);
    if (!ys.some((r) => r.month > rentStartAfter)) continue; // chưa có tiền thuê thì không tính
    rentYears.push({ year: y, ok: ys.reduce((acc, cur) => acc + cur.operatingCashflow, 0) >= 0 });
  }
  const lastNegative = rentYears.map((r) => r.ok).lastIndexOf(false);
  /** Năm đầu tiên dương và giữ dương tới hết kỳ vay */
  const firstPositiveYear = rentYears[lastNegative + 1]?.year ?? null;
  /** Dương ở những năm đầu (thường nhờ lãi ưu đãi) rồi âm trở lại */
  const earlyPositive = (() => {
    const firstNegative = rentYears.findIndex((r) => !r.ok);
    return firstNegative > 0 ? { from: rentYears[0].year, to: rentYears[firstNegative - 1].year } : null;
  })();
  const cumulativeBreakEvenYear = (() => {
    let sawNegative = false;
    for (let y = 1; y <= years; y++) {
      const endOfYear = monthlyRecords[y * 12 - 1];
      if (endOfYear.cumulativeCashflow < 0) sawNegative = true;
      if (sawNegative && endOfYear.cumulativeCashflow >= 0) return y;
    }
    return null;
  })();
  const survivalFund6Months = (postPromoMonth.totalDebtService + input.managementFeePerMonth) * 6;

  return {
    rentStartAfter,
    actualLoan,
    desiredLoan,
    maxBankLoan,
    valuationGapCash,
    downPayment,
    buyFees,
    maintenanceFund,
    upfrontCashT0,
    handoverCashNeeded,
    totalInitialCash: upfrontCashT0 + handoverCashNeeded,
    maxCashBurn,
    maxCashBurnMonth,
    survivalFund6Months,
    totalInterest,
    totalPrincipalPaid,
    firstRentMonth,
    postPromoMonth,
    firstPositiveYear,
    earlyPositive,
    cumulativeBreakEvenYear,
    monthlyRecords,
  };
}
export type SimResult = ReturnType<typeof simulateCashflow>;

/** Gộp theo năm cho bảng và biểu đồ (đọc từ cùng monthlyRecords). */
export function yearlyRows(sim: SimResult) {
  const rows: {
    year: number;
    endBalance: number;
    principal: number;
    interest: number;
    netRent: number;
    oneOff: number;
    operatingCashflow: number;
    totalNetCashflow: number;
    cumulative: number;
    realCumulative: number;
  }[] = [];
  for (const r of sim.monthlyRecords) {
    let row = rows[r.year - 1];
    if (!row) {
      row = { year: r.year, endBalance: 0, principal: 0, interest: 0, netRent: 0, oneOff: 0, operatingCashflow: 0, totalNetCashflow: 0, cumulative: 0, realCumulative: 0 };
      rows.push(row);
    }
    row.endBalance = r.balance;
    row.principal += r.principal + r.extraPrepay;
    row.interest += r.interest;
    row.netRent += r.netRent;
    row.oneOff += r.oneOffCapex + r.extraPrepay + r.extraPrepayPenalty;
    row.operatingCashflow += r.operatingCashflow;
    row.totalNetCashflow += r.totalNetCashflow;
    row.cumulative = r.cumulativeCashflow;
    row.realCumulative = r.realCumulativeCashflow;
  }
  return rows;
}

/* ===== Module A: Thoát hàng & ngưỡng thắng tiết kiệm ===== */
export function calculateExitStrategy(input: CashflowInput, sim: SimResult) {
  const exitYear = Math.max(1, Math.min(input.exitYear, Math.round(sim.monthlyRecords.length / 12)));
  const exitMonthIndex = Math.min(exitYear * 12, sim.monthlyRecords.length) - 1;
  const exitRec = sim.monthlyRecords[exitMonthIndex];

  const futurePropertyValue = input.propertyPrice * Math.pow(1 + input.expectedAppreciationRate / 100, exitYear);
  const sellCosts = futurePropertyValue * (input.sellCostPct / 100);
  const earlyPayoffPenalty = exitRec.balance * (input.earlyRepaymentPenaltyPct / 100);
  const netSaleProceeds = futurePropertyValue - sellCosts - exitRec.balance - earlyPayoffPenalty;

  const totalCashInvested = sim.totalInitialCash + Math.max(0, -exitRec.cumulativeCashflow);
  const netProfit = netSaleProceeds + Math.max(0, exitRec.cumulativeCashflow) - totalCashInvested;

  const savingsEndValue = sim.totalInitialCash * Math.pow(1 + input.savingsBenchmarkRate / 100, exitYear);
  const savingsProfit = savingsEndValue - sim.totalInitialCash;

  const annualizedRoePct =
    sim.totalInitialCash > 0
      ? (Math.pow(Math.max(0.01, (sim.totalInitialCash + netProfit) / sim.totalInitialCash), 1 / exitYear) - 1) * 100
      : 0;

  const requiredFutureValue =
    (sim.totalInitialCash + savingsProfit - exitRec.cumulativeCashflow + exitRec.balance + earlyPayoffPenalty) / (1 - input.sellCostPct / 100);
  const requiredAppreciationToBeatSavingsPct =
    requiredFutureValue > input.propertyPrice ? (Math.pow(requiredFutureValue / input.propertyPrice, 1 / exitYear) - 1) * 100 : 0;

  return {
    exitYear,
    futurePropertyValue,
    remainingDebt: exitRec.balance,
    sellCosts,
    earlyPayoffPenalty,
    netSaleProceeds,
    cumulativeAtExit: exitRec.cumulativeCashflow,
    totalCashInvested,
    netProfit,
    savingsProfit,
    beatSavingsBy: netProfit - savingsProfit,
    annualizedRoePct,
    requiredAppreciationToBeatSavingsPct,
  };
}
export type ExitResult = ReturnType<typeof calculateExitStrategy>;

/* ===== Module B: Thanh toán sớm (chiết khấu) vs HTLS 0% ===== */
export function compareEarlyDiscountVsHTLS(input: CashflowInput) {
  const htlsYears = input.promoMonths / 12;
  const loanRatio = input.ltvOnPrice / 100;
  const discountRatio = input.earlyPaymentDiscountPct / 100;
  const impliedInterestRatePct = loanRatio > 0 && htlsYears > 0 ? (discountRatio / (loanRatio * htlsYears)) * 100 : 0;
  const discountedPrice = input.propertyPrice * (1 - discountRatio);
  const extraPricePaidForHTLS = input.propertyPrice - discountedPrice;
  const vn1 = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const verdict =
    impliedInterestRatePct > input.savingsBenchmarkRate + 1.5
      ? `Chiết khấu ${vn1(input.earlyPaymentDiscountPct)}% tương đương lãi ẩn ${vn1(impliedInterestRatePct)}%/năm, CAO hơn gửi tiết kiệm. Nếu sẵn tiền mặt, không phải đi vay ngoài, thanh toán sớm lợi hơn khoảng ${Math.round(extraPricePaidForHTLS / 1e6).toLocaleString('vi-VN')} tr giá gốc.`
      : `Lãi ẩn gói HTLS chỉ khoảng ${vn1(impliedInterestRatePct)}%/năm, hợp lý để giữ tiền mặt dự phòng hoặc xoay vòng đầu tư khác.`;
  return { discountedPrice, extraPricePaidForHTLS, impliedInterestRatePct, verdict };
}

/* ===== Module C: Khối giải pháp (nhánh dương / nhánh âm) ===== */
const tr1 = (x: number) => (x / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const tr0 = (x: number) => Math.round(x / 1e6).toLocaleString('vi-VN');
const ty2 = (x: number) => (x / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const pct1 = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 });

/**
 * Tháng tham chiếu cho KPI, hộp đọc kết quả và khối giải pháp: tháng đầu có tiền thuê;
 * với dự án đang xây thì là tháng đầu có tiền thuê sau khi hết ưu đãi (lùi theo thời gian làm nội thất).
 */
export function refMonthOf(input: CashflowInput, sim: SimResult) {
  if (input.handoverMonths <= 0) return sim.firstRentMonth;
  const last = sim.monthlyRecords.length - 1;
  return sim.monthlyRecords[Math.min(Math.max(input.promoMonths, sim.rentStartAfter), last)];
}

export function buildActionableSolutions(input: CashflowInput, sim: SimResult, exitStats: ExitResult, propertyPreset: PropertyPreset) {
  const refMonth = refMonthOf(input, sim);
  const currentCf = refMonth.operatingCashflow;

  // NHÁNH 1: DÒNG TIỀN DƯƠNG → TRÁNH BẪY VỐN CHẾT
  if (currentCf >= 0) {
    const stressSim = simulateCashflow({ ...input, shockRateDelta: input.shockRateDelta + 3 });
    const stressPostPromoCf = stressSim.postPromoMonth.operatingCashflow;
    const lowRoe = exitStats.annualizedRoePct < input.savingsBenchmarkRate;
    return {
      mode: 'POSITIVE' as const,
      currentCf,
      headline: `Dòng tiền đang dương +${tr1(currentCf)} tr/tháng. 3 kiểm tra để tránh bẫy vốn chết`,
      cards: [
        {
          id: 'check_roe',
          ok: !lowRoe,
          badge: lowRoe ? 'CẢNH BÁO VỐN CHẾT' : 'HIỆU QUẢ TỐT',
          title: 'So sánh ROE với tiết kiệm',
          metricBefore: `ROE ${pct1(exitStats.annualizedRoePct)}%/năm`,
          metricAfter: `Tiết kiệm ${pct1(input.savingsBenchmarkRate)}%/năm`,
          note: lowRoe
            ? `Bỏ nhiều tiền mặt giúp dòng tiền dương nhưng kéo ROE xuống thấp hơn gửi tiết kiệm. Căn này cần tăng giá tối thiểu ${pct1(exitStats.requiredAppreciationToBeatSavingsPct)}%/năm để xứng đáng.`
            : 'Hiệu suất vốn chủ đang vượt kênh gửi tiết kiệm. Có thể giữ cơ cấu vốn hiện tại.',
        },
        {
          id: 'check_stress',
          ok: stressPostPromoCf >= 0,
          badge: stressPostPromoCf >= 0 ? 'AN TOÀN CAO' : 'CẦN QUỸ ĐỆM',
          title: 'Sức chịu sốc lãi +3 điểm',
          metricBefore: `+${tr1(currentCf)} tr`,
          metricAfter: `${stressPostPromoCf >= 0 ? '+' : '−'}${tr1(Math.abs(stressPostPromoCf))} tr`,
          note:
            stressPostPromoCf >= 0
              ? 'Ngay cả khi lãi suất tăng sốc thêm 3%/năm, căn này vẫn tự nuôi được khoản vay.'
              : `Nếu lãi vọt thêm 3%, anh chị cần bù ${tr1(Math.abs(stressPostPromoCf))} tr/tháng. Nên giữ sẵn quỹ sinh tồn ${tr0(sim.survivalFund6Months)} tr.`,
        },
        {
          id: 'check_leverage',
          ok: true,
          badge: 'TỐI ƯU ĐÒN BẨY',
          title: 'Gợi ý giữ lại tiền mặt',
          metricBefore: `Vay ${pct1(input.ltvOnPrice)}%`,
          metricAfter: `Tăng vay lên ${Math.min(70, input.ltvOnPrice + 10)}%`,
          note: 'Nếu anh chị có kênh đầu tư hoặc kinh doanh sinh lời trên 10%/năm, giữ lại 10% tiền mặt thay vì dồn hết vào nhà giúp giảm rủi ro thanh khoản.',
        },
      ],
    };
  }

  // NHÁNH 2: DÒNG TIỀN ÂM → CÁC ĐÒN BẨY ĐƯA VỀ 0
  const debtServicePerDong = sim.actualLoan > 0 ? refMonth.totalDebtService / sim.actualLoan : 0;
  const breakEvenLoan = debtServicePerDong > 0 ? Math.max(0, refMonth.netRent / debtServicePerDong) : 0;
  const targetLtv = Math.max(0, Math.floor((breakEvenLoan / input.propertyPrice) * 100));
  const extraCashForLtv = Math.max(0, sim.actualLoan - breakEvenLoan);

  const switchToAnnuitySim = input.repaymentMethod === 'equal_principal' ? simulateCashflow({ ...input, repaymentMethod: 'annuity' }) : null;
  const extendTermYears = Math.min(35, Math.max(input.loanYears + 10, 30));
  const extendTermSim = simulateCashflow({ ...input, loanYears: extendTermYears });
  const extendRef = refMonthOf(input, extendTermSim);

  const netToGrossFactor = refMonth.effectiveGrossRent > 0 ? refMonth.netRent / refMonth.effectiveGrossRent : 0.78;
  const occupancyRatio = (12 - input.vacancyMonthsPerYear) / 12;
  const requiredExtraMonthlyRent = netToGrossFactor > 0 ? Math.abs(currentCf) / (netToGrossFactor * occupancyRatio) : 0;
  const targetMonthlyRent = input.monthlyRent + requiredExtraMonthlyRent;
  const targetGrossYieldPct = input.propertyPrice > 0 ? ((targetMonthlyRent * 12) / input.propertyPrice) * 100 : 0;
  const isRentTargetUnrealistic = targetGrossYieldPct > propertyPreset.realismWarningYieldPct;

  const comboLtv = Math.max(targetLtv, Math.round((input.ltvOnPrice + targetLtv) / 2));
  const comboRentBoostPct = 0.15;
  const upgradeFurnitureCost = Math.round((input.propertyPrice * 0.04) / 1e7) * 1e7;
  const comboSim = simulateCashflow({
    ...input,
    ltvOnPrice: comboLtv,
    monthlyRent: input.monthlyRent * (1 + comboRentBoostPct),
    capexFurniture: input.capexFurniture + upgradeFurnitureCost,
  });
  const comboRef = refMonthOf(input, comboSim);

  const annuityCard = switchToAnnuitySim
    ? {
        id: 'switch_annuity',
        badge: 'KHÔNG CẦN THÊM VỐN',
        title: 'Đổi sang Trả đều hằng tháng',
        subtitle: 'Gốc đều → Trả đều',
        before: currentCf,
        after: refMonthOf(input, switchToAnnuitySim).operatingCashflow,
        facts: [['Tổng lãi tăng thêm', `${ty2(switchToAnnuitySim.totalInterest - sim.totalInterest)} tỷ`]] as [string, string][],
        note: `Giảm áp lực trả tháng đầu ngay lập tức, đánh đổi tổng tiền lãi cả kỳ tăng thêm ${ty2(switchToAnnuitySim.totalInterest - sim.totalInterest)} tỷ.`,
      }
    : {
        id: 'extend_term',
        badge: 'ÍT TÁC DỤNG',
        title: 'Kéo dài kỳ hạn vay',
        subtitle: `${input.loanYears} năm lên ${extendTermYears} năm`,
        before: currentCf,
        after: extendRef.operatingCashflow,
        facts: [['Tổng lãi tăng thêm', `${ty2(extendTermSim.totalInterest - sim.totalInterest)} tỷ`]] as [string, string][],
        note: `Tổng lãi tăng thêm ${ty2(extendTermSim.totalInterest - sim.totalInterest)} tỷ. Không nên dùng đơn lẻ.`,
      };

  return {
    mode: 'NEGATIVE' as const,
    currentCf,
    headline: `Anh chị đang phải bù ${tr1(Math.abs(currentCf))} tr mỗi tháng. Đây là các cách đưa về 0`,
    cards: [
      {
        id: 'reduce_ltv',
        badge: 'CẦN THÊM VỐN',
        title: 'Giảm tỷ lệ vay',
        subtitle: `Từ ${pct1(input.ltvOnPrice)}% xuống ${targetLtv}%`,
        before: currentCf,
        after: 0,
        facts: [['Tiền mặt cần thêm', fmtMoneyV(extraCashForLtv)]] as [string, string][],
        note: `Cần thêm ${tr0(extraCashForLtv)} tr tiền mặt. Không phát sinh thêm rủi ro vận hành.`,
      },
      annuityCard,
      {
        id: 'increase_rent',
        badge: isRentTargetUnrealistic ? 'KHÓ KHẢ THI' : 'HIỆU QUẢ NHẤT',
        title: 'Tăng tiền thuê',
        subtitle: `${tr1(input.monthlyRent)} tr lên ${tr1(targetMonthlyRent)} tr/tháng`,
        before: currentCf,
        after: 0,
        facts: [['Tỷ suất cần đạt', `${pct1(targetGrossYieldPct)}%/năm`]] as [string, string][],
        note: isRentTargetUnrealistic
          ? `Mức này đòi hỏi tỷ suất ${pct1(targetGrossYieldPct)}%/năm, vượt xa mặt bằng thực tế (${propertyPreset.note})`
          : `Tỷ suất ${pct1(targetGrossYieldPct)}%/năm nằm trong vùng khả thi nếu đầu tư nội thất tốt hoặc chọn căn góc.`,
      },
    ],
    recommendedCombo: {
      title: `Kết hợp giảm vay xuống ${comboLtv}% + nâng cấp nội thất (+${tr0(upgradeFurnitureCost)} tr) để thuê ${tr1(input.monthlyRent * (1 + comboRentBoostPct))} tr/tháng`,
      monthlyCashflow: comboRef.operatingCashflow,
      totalCashNeeded: comboSim.totalInitialCash,
      positiveFromYear: comboSim.firstPositiveYear,
    },
  };
}

/** "2 năm đầu" hoặc "năm 3 đến năm 5": quãng dương sớm rồi âm trở lại */
export const earlyPositiveLabel = (e: { from: number; to: number }) =>
  e.from === 1 ? (e.to === 1 ? 'năm đầu' : `${e.to} năm đầu`) : e.from === e.to ? `năm ${e.from}` : `năm ${e.from} đến năm ${e.to}`;

/* ===== Hộp "Tôi đọc kết quả": 4 gạch đầu dòng ===== */
export function readResult(input: CashflowInput, sim: SimResult, exitStats: ExitResult): string[] {
  const ref = refMonthOf(input, sim);
  const cf = ref.operatingCashflow;
  const out: string[] = [];

  // 1. Tách Cashflow vs P&L
  if (ref.netRent >= ref.interest) {
    out.push(
      cf < 0
        ? `Tiền thuê ròng đã trả đủ 100% tiền lãi ngân hàng và dư ra trả hộ anh chị ${Math.round(ref.principalCoveredByTenantPct)}% tiền gốc. Số tiền bù ${tr1(Math.abs(cf))} tr/tháng không phải tiền lỗ, mà là khoản tích luỹ mua lại nợ gốc.`
        : `Tiền thuê ròng đã trả đủ 100% tiền lãi và ${Math.round(ref.principalCoveredByTenantPct)}% tiền gốc, còn dư ${tr1(cf)} tr/tháng. Người thuê đang trả nợ thay anh chị.`,
    );
  } else {
    out.push(
      `Lưu ý: Tiền thuê ròng chỉ mới gánh được ${Math.round(Math.max(0, ref.interestCoveragePct))}% tiền lãi, tức là đang âm cả chi phí vận hành. Cần hạ tỷ lệ vay hoặc kỳ vọng tăng giá vốn cao.`,
    );
  }

  // 2. Vách đá hết ưu đãi
  const total = sim.monthlyRecords.length;
  if (input.promoMonths > 0 && input.promoMonths < total) {
    const p = sim.postPromoMonth;
    if (p.month <= sim.rentStartAfter)
      out.push(
        `Hết ${input.promoMonths} tháng ưu đãi (tháng ${input.promoMonths + 1}), tiền trả ngân hàng lên ${tr1(p.totalDebtService)} tr/tháng trong khi căn còn làm nội thất, tìm khách (chưa có tiền thuê đến hết tháng ${sim.rentStartAfter}). Mỗi tháng đó anh chị tự gánh ${tr1(Math.abs(p.operatingCashflow))} tr gồm cả phí quản lý.`,
      );
    else out.push(
      `Hết ${input.promoMonths} tháng ưu đãi (tháng ${input.promoMonths + 1}), tiền trả ngân hàng tăng lên ${tr1(p.totalDebtService)} tr/tháng, trừ tiền thuê ròng lúc đó còn ${tr1(p.netRent)} tr, ` +
        (Math.abs(p.operatingCashflow) < 1e5
          ? 'vừa đủ hoà, không phải bù thêm.'
          : p.operatingCashflow < 0
            ? `mức bù thực tế là ${tr1(Math.abs(p.operatingCashflow))} tr/tháng.`
            : `anh chị vẫn dư ${tr1(p.operatingCashflow)} tr/tháng.`),
    );
  }

  // 3. Quỹ đệm & sinh tồn
  if (sim.maxCashBurn < 1e6) {
    out.push(`Dòng tiền luỹ kế không âm nên không phải bù tiền hằng tháng. Vẫn nên giữ Quỹ sinh tồn 6 tháng trống phòng ${fmtMoneyV(sim.survivalFund6Months)}.`);
  } else {
    const early = sim.earlyPositive;
    const pos = early
      ? `Dòng tiền chỉ dương ${earlyPositiveLabel(early)} rồi âm trở lại, ${sim.firstPositiveYear ? `đến năm ${sim.firstPositiveYear} mới dương ổn định` : 'chưa dương ổn định trong kỳ vay'}`
      : sim.firstPositiveYear
        ? `Trước khi chuyển dương từ năm ${sim.firstPositiveYear}`
        : 'Dòng tiền chưa chuyển dương trong kỳ vay';
    const be = sim.cumulativeBreakEvenYear ? ` (và hoàn lỗ luỹ kế ở năm ${sim.cumulativeBreakEvenYear})` : '';
    out.push(
      `${pos}${be}, anh chị cần chuẩn bị sẵn Quỹ đệm bù dòng tiền ${fmtMoneyV(sim.maxCashBurn)} + Quỹ sinh tồn 6 tháng trống phòng ${fmtMoneyV(sim.survivalFund6Months)}.`,
    );
  }

  // Năm có khoản chi lớn một lần (làm mới nhà, trả bớt gốc) mà tiền thuê không bù nổi
  const namChiLon = yearlyRows(sim).filter((r) => r.oneOff > 0 && r.totalNetCashflow < 0);
  if (namChiLon.length) {
    out.push(
      `Có ${namChiLon.length} năm phải chi lớn một lần (làm mới nhà, trả bớt gốc): ${namChiLon.slice(0, 4).map((r) => `năm ${r.year} âm ${fmtMoneyV(-r.totalNetCashflow)}`).join(', ')}. Anh chị để dành trước cho các năm này, đừng chỉ nhìn dòng tiền hằng tháng.`,
    );
  }

  // 4. Ngưỡng thắng gửi tiết kiệm
  out.push(
    `Nếu bán chốt lời sau ${exitStats.exitYear} năm, căn này chỉ cần tăng giá trung bình ${pct1(exitStats.requiredAppreciationToBeatSavingsPct)}%/năm là thắng toàn bộ kênh gửi tiết kiệm ${pct1(input.savingsBenchmarkRate)}%/năm.`,
  );
  return out;
}

/** Số liệu cấu hình chung trong CMS (mục Giả định Tính dòng tiền, settings.cashflow) */
export interface CashflowSettings {
  giaCan: number; tyLeVay: number; laiUuDai: number; thangUuDai: number; laiThaNoi: number; soNam: number;
  /** Tỷ suất thuê gộp trung bình (%/năm): dùng để ước tính tiền thuê khi chưa có giá thuê thật */
  tySuatThue: number;
  /** Cách trả nợ mặc định của mọi phép tính: 'nien-kim' (trả đều) hoặc 'goc-deu' */
  cachTra: string;
  thangTrong: number; chiPhiVanHanh: number; tangGiaThue: number; phiMua: number;
}

/** Tiền thuê ước tính (triệu/tháng) của căn giá `giaTy` theo tỷ suất gộp %/năm */
export const thueUocTinh = (giaTy: number, tySuat: number) => Math.round((giaTy * 1000 * tySuat) / 100 / 12 * 10) / 10;
/** Bốn mức lãi bấm nhanh, dùng chung mọi ô ở trang chủ */
export const mucLaiNhanh = (laiNhanh: number) => [...new Set([6.5, 7.5, laiNhanh, 10])].sort((a, b) => a - b);
export const CACH_TRA_LABEL: Record<string, string> = { 'nien-kim': 'trả đều hằng tháng', 'goc-deu': 'trả gốc đều' };

/**
 * Bộ số mặc định DÙNG CHUNG cho công cụ đầy đủ, ô Tính nhanh và dòng tiền trang dự án:
 * giá căn từ CMS → loại hình Chung cư → kịch bản Mua cho thuê ngay → các giả định còn lại từ CMS.
 */
export function defaultInputFromSettings(c: CashflowSettings): CashflowInput {
  let d: CashflowInput = {
    scenarioPreset: 'secondary_rent_now',
    propertyType: 'apartment',
    propertyPrice: c.giaCan * 1e9,
    bankValuationRatio: 95,
    ltvOnPrice: c.tyLeVay,
    buyFeeRate: c.phiMua,
    maintenanceFundRate: 0,
    capexFurniture: 0,
    handoverMonths: 0,
    fitoutAndLeaseUpMonths: 0,
    gracePeriodMonths: 0,
    earlyPaymentDiscountPct: 0,
    promoRate: c.laiUuDai,
    promoMonths: c.thangUuDai,
    floatingRate: c.laiThaNoi,
    loanYears: c.soNam,
    repaymentMethod: c.cachTra === 'goc-deu' ? 'equal_principal' : 'annuity',
    shockMode: 'flat_post_promo',
    shockRateDelta: 0,
    shockStartMonth: c.thangUuDai + 1,
    shockDurationMonths: 24,
    lumpSumPrepayments: [],
    monthlyRent: thueUocTinh(c.giaCan, c.tySuatThue) * 1e6,
    rentGrowthRate: c.tangGiaThue,
    vacancyMonthsPerYear: c.thangTrong,
    operatingCostPct: c.chiPhiVanHanh,
    managementFeePerMonth: 1_800_000,
    brokerRenewalMonths: 0.5,
    avgLeaseYears: 1.5,
    fireInsurancePct: 0.1,
    rentalTaxEnabled: true,
    rentalTaxThreshold: 1_000_000_000, // anh chốt 21/12/2026: ngưỡng chịu thuế cho thuê 1 tỷ/năm
    otherAnnualRentalIncome: 0,
    refitCycleYears: 7,
    refitCostPct: 3.5,
    inflationRate: 4,
    showRealPurchasingPower: false,
    exitYear: 5,
    expectedAppreciationRate: 6,
    sellCostPct: 3,
    earlyRepaymentPenaltyPct: 1,
    savingsBenchmarkRate: 6,
  };
  d = applyScenarioPreset(applyPropertyPreset(d, 'apartment'), 'secondary_rent_now');
  Object.assign(d, {
    ltvOnPrice: c.tyLeVay,
    promoRate: c.laiUuDai,
    promoMonths: c.thangUuDai,
    floatingRate: c.laiThaNoi,
    loanYears: c.soNam,
    monthlyRent: thueUocTinh(c.giaCan, c.tySuatThue) * 1e6,
    vacancyMonthsPerYear: c.thangTrong,
    operatingCostPct: c.chiPhiVanHanh,
    rentGrowthRate: c.tangGiaThue,
    buyFeeRate: c.phiMua,
    shockStartMonth: c.thangUuDai + 1,
  });
  return d;
}

/**
 * Tính nhanh 1 căn (ô Tính nhanh trang chủ, thẻ dòng tiền trang dự án, quiz): lãi cố định, trả đều,
 * mọi giả định khác lấy y như công cụ đầy đủ. Đầu vào: giá TỶ, thuê TRIỆU/tháng. Kết quả tính bằng TRIỆU.
 * Mở công cụ đầy đủ với ?gia=&tyLeVay=&tienThue=&laiUuDai=&laiThaNoi=&thangUuDai=0&soNam=&cachTra=nien-kim sẽ ra đúng số này.
 */
export function quickCashflow(c: CashflowSettings, giaTy: number, ltv: number, lai: number, soNam: number, thueTr: number) {
  const input: CashflowInput = {
    ...defaultInputFromSettings(c),
    propertyPrice: giaTy * 1e9,
    ltvOnPrice: ltv,
    monthlyRent: thueTr * 1e6,
    promoRate: lai,
    floatingRate: lai,
    promoMonths: 0,
    shockStartMonth: 1,
    loanYears: Math.max(1, Math.min(35, Math.round(soNam))),
    repaymentMethod: 'annuity',
  };
  const sim = simulateCashflow(input);
  const m1 = sim.firstRentMonth;
  return {
    tra: m1.totalDebtService / 1e6,
    thueRong: m1.netRent / 1e6,
    dongTien: m1.operatingCashflow / 1e6,
    vay: sim.actualLoan / 1e6,
    namDuong: sim.firstPositiveYear,
  };
}
/* ===== Định dạng ===== */
export const fmtTrV = (vnd: number, sign = false) =>
  `${sign ? (vnd >= 0 ? '+' : '−') : vnd < 0 ? '−' : ''}${(Math.abs(vnd) / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`;
export const fmtTyV = (vnd: number, sign = false) =>
  `${sign ? (vnd >= 0 ? '+' : '−') : vnd < 0 ? '−' : ''}${(Math.abs(vnd) / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
export const fmtMoneyV = (vnd: number, sign = false) => (Math.abs(vnd) >= 1e9 ? fmtTyV(vnd, sign) : fmtTrV(vnd, sign));
export const fmtPctV = (x: number, d = 1) => `${x.toLocaleString('vi-VN', { maximumFractionDigits: d })}%`;
