'use strict';

// Poland IKE vs IKZE Tax & Retirement Comparison Engine
// Legal basis: Ustawa o IKE i IKZE (Dz.U. 2004 nr 116 poz. 1205 z późn. zm.) &
// Obwieszczenia MRPiPS w sprawie wysokości kwot wpłat na IKE i IKZE w 2025 r. oraz 2026 r.
// All monetary values are computed in integer grosze (1 PLN = 100 grosze).

const LAW_META = Object.freeze({
  region: 'PL',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2026-12-31',
  authority: 'MRPiPS / Ministerstwo Finansów (RP)',
  officialUrl: 'https://www.gov.pl/web/rodzina/ike-ikze-limity-wplat'
});

const LIMITS_GROSZE = Object.freeze({
  '2025': Object.freeze({
    ike: 2_601_900,         // 26 019,00 PLN (3x avg wage)
    ikzeStandard: 1_040_760,// 10 407,60 PLN (1.2x avg wage)
    ikzeJdg: 1_561_140      // 15 611,40 PLN (1.8x avg wage)
  }),
  '2026': Object.freeze({
    ike: 2_826_000,         // 28 260,00 PLN (3x avg wage)
    ikzeStandard: 1_130_400,// 11 304,00 PLN (1.2x avg wage)
    ikzeJdg: 1_695_600      // 16 956,00 PLN (1.8x avg wage)
  })
});

const PIT_RATES = Object.freeze([12, 19, 32]);
const BELKA_RATE_PCT = 19;
const IKZE_EXIT_RATE_PCT = 10;
const MAX_DEPOSIT_GROSZE = 20_000_000; // 200 000 PLN/yr cap for UI sanity

function parseUtcDateMs(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(now = new Date(), meta = LAW_META) {
  const dueMs = parseUtcDateMs(meta && meta.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtcMs > dueMs;
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function plnToGrosze(pln, fallbackGrosze = 1_000_000) {
  const n = Number(String(pln ?? '').replace(',', '.').replace(/\s+/g, ''));
  if (!Number.isFinite(n)) return fallbackGrosze;
  return Math.min(MAX_DEPOSIT_GROSZE, Math.max(0, Math.round(n * 100)));
}

function normalizeConfig(input = {}) {
  const taxYear = Object.hasOwn(LIMITS_GROSZE, String(input.taxYear)) ? String(input.taxYear) : '2026';
  const status = input.status === 'jdg' ? 'jdg' : 'standard';
  const pitRate = PIT_RATES.includes(Number(input.pitRate)) ? Number(input.pitRate) : 32;
  const depositGrosze = Number.isInteger(input.depositGrosze)
    ? clampInt(input.depositGrosze, 0, MAX_DEPOSIT_GROSZE, 1_000_000)
    : plnToGrosze(input.annualDepositPln ?? 10_000, 1_000_000);
  const years = clampInt(input.years, 1, 50, 20);
  const rateBps = clampInt(
    input.rateBps !== undefined ? input.rateBps : Number(input.annualReturnPct ?? 7) * 100,
    0,
    2500,
    700
  );
  const withdrawalMode = input.withdrawalMode === 'early' ? 'early' : 'qualified';
  const earlyPitRate = Number(input.earlyPitRate) === 12 ? 12 : 32;
  const reinvestRefund = Boolean(input.reinvestRefund);
  return {
    taxYear,
    status,
    pitRate,
    depositGrosze,
    years,
    rateBps,
    withdrawalMode,
    earlyPitRate,
    reinvestRefund
  };
}

function getLimitsFor(taxYear, status) {
  const y = Object.hasOwn(LIMITS_GROSZE, String(taxYear)) ? String(taxYear) : '2026';
  const row = LIMITS_GROSZE[y];
  const ikze = status === 'jdg' ? row.ikzeJdg : row.ikzeStandard;
  return {
    taxYear: y,
    ike: row.ike,
    ikze,
    combined: row.ike + ikze
  };
}

function computeTaxAndNet(grossFv, totalContrib, kind, withdrawalMode, earlyPitRate) {
  const gains = Math.max(0, grossFv - totalContrib);
  if (kind === 'ike') {
    const tax = withdrawalMode === 'early' ? Math.round((gains * BELKA_RATE_PCT) / 100) : 0;
    return { tax, netPayout: grossFv - tax };
  }
  if (kind === 'ikze') {
    const rate = withdrawalMode === 'early' ? earlyPitRate : IKZE_EXIT_RATE_PCT;
    const tax = Math.round((grossFv * rate) / 100);
    return { tax, netPayout: grossFv - tax };
  }
  // Standard taxable brokerage: 19% Belka tax on gains
  const tax = Math.round((gains * BELKA_RATE_PCT) / 100);
  return { tax, netPayout: grossFv - tax };
}

function calculateComparison(input = {}) {
  const cfg = normalizeConfig(input);
  const limits = getLimitsFor(cfg.taxYear, cfg.status);

  const ikeDeposit = Math.min(cfg.depositGrosze, limits.ike);
  const ikzeDeposit = Math.min(cfg.depositGrosze, limits.ikze);
  const overflowToIke = Math.max(0, Math.min(cfg.depositGrosze - ikzeDeposit, limits.ike));
  const excessOverIke = Math.max(0, cfg.depositGrosze - limits.ike);
  const excessOverIkze = Math.max(0, cfg.depositGrosze - limits.ikze);

  const annualPitRefund = Math.round((ikzeDeposit * cfg.pitRate) / 100);
  const remainingIkeRoom = Math.max(0, limits.ike - overflowToIke);
  const refundToIke = Math.min(annualPitRefund, remainingIkeRoom);
  const refundToTaxable = Math.max(0, annualPitRefund - refundToIke);

  let ikeBalance = 0;
  let ikzeBalance = 0;
  let taxableBalance = 0;
  let refundIkeBalance = 0;
  let refundTaxableBalance = 0;
  let overflowIkeBalance = 0;

  const schedule = [];
  for (let yr = 1; yr <= cfg.years; yr++) {
    ikeBalance = Math.round(((ikeBalance + ikeDeposit) * (10_000 + cfg.rateBps)) / 10_000);
    ikzeBalance = Math.round(((ikzeBalance + ikzeDeposit) * (10_000 + cfg.rateBps)) / 10_000);
    taxableBalance = Math.round(((taxableBalance + cfg.depositGrosze) * (10_000 + cfg.rateBps)) / 10_000);
    refundIkeBalance = Math.round(((refundIkeBalance + refundToIke) * (10_000 + cfg.rateBps)) / 10_000);
    refundTaxableBalance = Math.round(((refundTaxableBalance + refundToTaxable) * (10_000 + cfg.rateBps)) / 10_000);
    overflowIkeBalance = Math.round(((overflowIkeBalance + overflowToIke) * (10_000 + cfg.rateBps)) / 10_000);

    const ikeYr = computeTaxAndNet(ikeBalance, ikeDeposit * yr, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
    const ikzeYr = computeTaxAndNet(ikzeBalance, ikzeDeposit * yr, 'ikze', cfg.withdrawalMode, cfg.earlyPitRate);
    const overflowYr = computeTaxAndNet(overflowIkeBalance, overflowToIke * yr, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
    const taxYr = computeTaxAndNet(taxableBalance, cfg.depositGrosze * yr, 'taxable', cfg.withdrawalMode, cfg.earlyPitRate);
    const refundIkeYr = computeTaxAndNet(refundIkeBalance, refundToIke * yr, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
    const refundTaxYr = computeTaxAndNet(refundTaxableBalance, refundToTaxable * yr, 'taxable', cfg.withdrawalMode, cfg.earlyPitRate);
    const refundCumulYr = annualPitRefund * yr;
    const refundBenefitYr = cfg.reinvestRefund ? (refundIkeYr.netPayout + refundTaxYr.netPayout) : refundCumulYr;
    const ikzePlusRefundYr = ikzeYr.netPayout + overflowYr.netPayout + refundBenefitYr;

    schedule.push({
      year: yr,
      ikeNet: ikeYr.netPayout,
      ikzeNetOnly: ikzeYr.netPayout,
      ikzeWithRefund: ikzePlusRefundYr,
      taxableNet: taxYr.netPayout,
      refundCumul: refundCumulYr
    });
  }

  const ikeTotalContrib = ikeDeposit * cfg.years;
  const ikzeTotalContrib = ikzeDeposit * cfg.years;
  const overflowTotalContrib = overflowToIke * cfg.years;
  const taxableTotalContrib = cfg.depositGrosze * cfg.years;

  const ikeRes = computeTaxAndNet(ikeBalance, ikeTotalContrib, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
  const ikzeRes = computeTaxAndNet(ikzeBalance, ikzeTotalContrib, 'ikze', cfg.withdrawalMode, cfg.earlyPitRate);
  const taxableRes = computeTaxAndNet(taxableBalance, taxableTotalContrib, 'taxable', cfg.withdrawalMode, cfg.earlyPitRate);
  const overflowRes = computeTaxAndNet(overflowIkeBalance, overflowTotalContrib, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
  const refundIkeRes = computeTaxAndNet(refundIkeBalance, refundToIke * cfg.years, 'ike', cfg.withdrawalMode, cfg.earlyPitRate);
  const refundTaxRes = computeTaxAndNet(refundTaxableBalance, refundToTaxable * cfg.years, 'taxable', cfg.withdrawalMode, cfg.earlyPitRate);

  const totalPitRefund = annualPitRefund * cfg.years;
  const reinvestedRefundNet = refundIkeRes.netPayout + refundTaxRes.netPayout;
  const refundBenefit = cfg.reinvestRefund ? reinvestedRefundNet : totalPitRefund;
  const ikzeTotalWealth = ikzeRes.netPayout + refundBenefit;

  // For fair head-to-head when deposit exceeds IKZE limit, compare IKE-only vs (IKZE + overflow into IKE)
  const ikzeStrategyWealth = ikzeTotalWealth + overflowRes.netPayout;
  const advantageGrosze = ikzeStrategyWealth - ikeRes.netPayout;
  const winner = advantageGrosze > 0 ? 'ikze' : (advantageGrosze < 0 ? 'ike' : 'tie');

  const ikeBelkaSaved = cfg.withdrawalMode === 'qualified'
    ? Math.round((Math.max(0, ikeBalance - ikeTotalContrib) * BELKA_RATE_PCT) / 100)
    : 0;

  return {
    config: cfg,
    limits,
    ikeDeposit,
    ikzeDeposit,
    overflowToIke,
    excessOverIke,
    excessOverIkze,
    annualPitRefund,
    totalPitRefund,
    reinvestedRefundFv: reinvestedRefundNet,
    refundBenefit,
    ike: {
      totalContrib: ikeTotalContrib,
      grossFv: ikeBalance,
      tax: ikeRes.tax,
      netPayout: ikeRes.netPayout,
      belkaSaved: ikeBelkaSaved
    },
    ikze: {
      totalContrib: ikzeTotalContrib,
      grossFv: ikzeBalance,
      tax: ikzeRes.tax,
      netPayout: ikzeRes.netPayout,
      totalWealth: ikzeTotalWealth,
      overflowGrossFv: overflowIkeBalance,
      overflowTax: overflowRes.tax,
      overflowNetPayout: overflowRes.netPayout,
      strategyWealth: ikzeStrategyWealth
    },
    taxable: {
      totalContrib: taxableTotalContrib,
      grossFv: taxableBalance,
      tax: taxableRes.tax,
      netPayout: taxableRes.netPayout
    },
    advantageGrosze,
    winner,
    schedule
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    LIMITS_GROSZE,
    PIT_RATES,
    BELKA_RATE_PCT,
    IKZE_EXIT_RATE_PCT,
    MAX_DEPOSIT_GROSZE,
    parseUtcDateMs,
    isLawReviewDue,
    plnToGrosze,
    normalizeConfig,
    getLimitsFor,
    calculateComparison
  };
}
