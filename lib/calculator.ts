import fpl2025 from '@/data/fpl-2025-for-2026-coverage.json';
import fpl2026 from '@/data/fpl-2026-for-2027-coverage.json';
import applicablePcts from '@/data/applicable-percentages-2026.json';
import benchmarkData from '@/data/benchmark-silver-ca-2026.json';
import ageRatingData from '@/data/age-rating-factors-2026.json';
import tierData from '@/data/plan-tiers-ca-2026.json';

import type {
  Income,
  Deductions,
  ScenarioInputs,
  ScenarioResult,
  ComparisonResult,
  CSRLevel,
  PlanYear,
  PlanTierRow,
  TierComparison,
} from '@/types';

// ─── FPL helpers ──────────────────────────────────────────────────────────────

function getFPLData(planYear: PlanYear) {
  // ACA uses FPL from the prior year at open enrollment time
  // Plan year 2026 (open enrollment Nov 2025) → uses FPL 2025
  // Plan year 2027 (open enrollment Nov 2026) → uses FPL 2026
  return planYear === 2027 ? fpl2026 : fpl2025;
}

// ─── Age rating factor lookup ─────────────────────────────────────────────────

function getAgeRatingFactor(age: number): number {
  const factors = ageRatingData.single_age_factors;
  if (age <= 14) return factors['0_14'];
  if (age >= 64) return factors['64_plus'];
  const key = String(age) as keyof Omit<typeof factors, '0_14' | '64_plus'>;
  return factors[key] ?? factors['21'];
}

// ─── County → region lookup ───────────────────────────────────────────────────

const COUNTY_TO_REGION: Record<string, number> = {
  // Region 1 - North State
  Butte: 1, Humboldt: 1, Shasta: 1, Tehama: 1, Glenn: 1,
  Trinity: 1, 'Del Norte': 1, Lake: 1, Lassen: 1, Mendocino: 1,
  Modoc: 1, Nevada: 1, Plumas: 1, Sierra: 1, Siskiyou: 1, Sutter: 1, Yuba: 1,
  // Region 2 - North Bay / Wine Country
  Sonoma: 2, Marin: 2, Napa: 2, Solano: 2,
  // Region 3 - Sacramento Area
  Sacramento: 3, Placer: 3, 'El Dorado': 3, Yolo: 3,
  // Region 4 - East Bay (estimated)
  'Contra Costa': 4,
  // Region 5 - San Francisco (estimated)
  'San Francisco': 5,
  // Region 6 - Alameda
  Alameda: 6,
  // Region 7 - San Mateo (estimated)
  'San Mateo': 7,
  // Region 8 - Silicon Valley (estimated)
  'Santa Clara': 8,
  // Region 9 - Monterey Bay
  Monterey: 9, 'San Benito': 9, 'Santa Cruz': 9,
  // Region 10 - Central Valley
  'San Joaquin': 10, Stanislaus: 10, Merced: 10, Mariposa: 10, Tulare: 10,
  // Region 11 - Fresno Area
  Fresno: 11, Kings: 11, Madera: 11,
  // Region 12 - Central Coast
  Ventura: 12, 'Santa Barbara': 12, 'San Luis Obispo': 12,
  // Region 13 - Desert Southeast
  Imperial: 13, Inyo: 13, Mono: 13,
  // Region 14 - Kern (estimated)
  Kern: 14,
  // Region 15 / 16 - Los Angeles
  'Los Angeles (Este)': 15,
  'Los Angeles (Oeste)': 16,
  'Los Angeles': 15,
  // Region 17 - Inland Empire
  Riverside: 17, 'San Bernardino': 17,
  // Region 18 - Orange County
  Orange: 18,
  // Region 19 - San Diego
  'San Diego': 19,
};

export function getRegionForCounty(county: string): number | null {
  return COUNTY_TO_REGION[county] ?? null;
}

export function isRegionEstimated(county: string): boolean {
  const region = getRegionForCounty(county);
  if (region === null) return true;
  const regionData = benchmarkData.regions.find((r) => r.region === region);
  return regionData ? !regionData.data_available : true;
}

// ─── Benchmark Premium Lookup (age-adjusted, region-based) ───────────────────

export function lookupBenchmarkPremium(age: number, county: string): number {
  const region = COUNTY_TO_REGION[county] ?? 19; // default to SD
  const regionData = benchmarkData.regions.find((r) => r.region === region);
  const baseAge40 = regionData?.benchmark_silver_monthly_age_40 ?? 490;

  const ageFactorForAge = getAgeRatingFactor(Math.min(Math.max(0, age), 65));
  const ageFactorBase = ageRatingData.single_age_factors['40']; // 1.278

  const premium = baseAge40 * (ageFactorForAge / ageFactorBase);
  // NOTE: The CA $1/month universal credit was replaced in 2026 by a $190M
  // income-based state subsidy (~$45/mo avg) for clients at 100-165% FPL only.
  // We do NOT subtract here — the state subsidy is shown separately in the UI.
  return Math.round(premium);
}

// ─── MAGI Calculation ─────────────────────────────────────────────────────────

export function calculateMAGI(income: Income, deductions: Deductions): number {
  const totalGross = income.members.reduce((sum, m) => sum + m.grossIncome, 0) + income.otherIncome;

  // 50% SE tax deduction on 1099/self-employment income
  const seIncome = income.members
    .filter((m) => m.incomeType === 'self_employment' || m.incomeType === '1099')
    .reduce((sum, m) => sum + m.grossIncome, 0);
  const seTaxDeduction = seIncome * 0.9235 * 0.153 * 0.5;

  const aboveLineDeductions =
    deductions.traditionalIRA +
    deductions.sepIRA +
    deductions.solo401k +
    deductions.hsa +
    deductions.simpleIRA +
    deductions.selfEmployedHealthInsurance +
    deductions.studentLoanInterest +
    deductions.alimonyPaid +
    deductions.other;

  const agi = totalGross - seTaxDeduction - aboveLineDeductions;

  // ACA MAGI adds back non-taxable SS benefits (common surprise for clients)
  const magi = agi + income.nonTaxableSS;
  return Math.max(0, Math.round(magi));
}

// ─── FPL Percent ──────────────────────────────────────────────────────────────

export function calculateFPLPercent(magi: number, householdSize: number, planYear: PlanYear = 2026): number {
  const fplData = getFPLData(planYear);
  const size = Math.min(Math.max(1, householdSize), 8);
  const key = String(size) as keyof typeof fplData.annual_100_fpl;
  const fpl100 = fplData.annual_100_fpl[key];

  if (fpl100 === undefined) return 0;
  return Math.round((magi / fpl100) * 100 * 10) / 10;
}

// ─── Contribution Percent (post-ARPA 2026, with linear interpolation) ────────
// Returns null when:
//   - Below 138% FPL (Medi-Cal eligible in CA — no APTC)
//   - Above 400% FPL (cliff returned post-ARPA)

export function getContributionPercent(fplPercent: number): number | null {
  if (fplPercent < 138) return null;   // Medi-Cal territory in CA
  if (fplPercent >= 400) return null;  // Cliff — no subsidy post-ARPA 2026

  for (const bracket of applicablePcts.applicable_percentage_table) {
    if (bracket.interpolation === 'no_subsidy') continue;
    const withinMax = bracket.fpl_band_max_pct === null || fplPercent < bracket.fpl_band_max_pct;
    if (fplPercent >= bracket.fpl_band_min_pct && withinMax) {
      if (bracket.interpolation === 'flat') {
        return bracket.initial_percentage ?? 0;
      }
      // Linear interpolation within band
      const t = (fplPercent - bracket.fpl_band_min_pct) /
                ((bracket.fpl_band_max_pct ?? fplPercent) - bracket.fpl_band_min_pct);
      return (bracket.initial_percentage ?? 0) + t * ((bracket.final_percentage ?? 0) - (bracket.initial_percentage ?? 0));
    }
  }
  return null;
}

// ─── Subsidy Calculation ──────────────────────────────────────────────────────

export function calculateSubsidy(
  magi: number,
  benchmarkPremiumMonthly: number,
  contributionPct: number | null
): number {
  if (contributionPct === null) return 0;
  const annualBenchmark = benchmarkPremiumMonthly * 12;
  const maxContribution = magi * (contributionPct / 100);
  const annualSubsidy = Math.max(0, annualBenchmark - maxContribution);
  return Math.round((annualSubsidy / 12) * 100) / 100;
}

// ─── CSR Eligibility ─────────────────────────────────────────────────────────

export function getCSREligibility(fplPercent: number): CSRLevel | null {
  if (fplPercent < 100 || fplPercent >= 250) return null;
  if (fplPercent < 150) return 'CSR94';
  if (fplPercent < 200) return 'CSR87';
  return 'CSR73';
}

// ─── Medi-Cal Eligibility (CA Medicaid, 138% FPL) ────────────────────────────

export function isMediCalEligible(fplPercent: number): boolean {
  return fplPercent > 0 && fplPercent < 138;
}

// ─── Full Scenario Runner ─────────────────────────────────────────────────────

export function runScenario(inputs: ScenarioInputs, useProjected = false): ScenarioResult {
  const deductions = useProjected ? inputs.projectedDeductions : inputs.currentDeductions;
  const magi = calculateMAGI(inputs.income, deductions);
  const fplPercent = calculateFPLPercent(magi, inputs.household.size, inputs.planYear);
  const contributionPct = getContributionPercent(fplPercent);
  const maxSubsidyMonthly = calculateSubsidy(magi, inputs.benchmarkPremiumMonthly, contributionPct);
  const netPremiumMonthly = Math.max(0, inputs.benchmarkPremiumMonthly - maxSubsidyMonthly);
  const csrLevel = getCSREligibility(fplPercent);
  const mediCalEligible = isMediCalEligible(fplPercent);
  const noSubsidyCliff = fplPercent >= 400;

  return {
    magi,
    fplPercent,
    contributionPct,
    maxSubsidyMonthly: Math.round(maxSubsidyMonthly * 100) / 100,
    netPremiumMonthly: Math.round(netPremiumMonthly * 100) / 100,
    csrLevel,
    isMediCalEligible: mediCalEligible,
    noSubsidyCliff,
    annualSubsidyTotal: Math.round(maxSubsidyMonthly * 12),
    annualNetPremium: Math.round(netPremiumMonthly * 12),
  };
}

// ─── Plan Tier Comparison ─────────────────────────────────────────────────────

export function calculateTierComparison(
  magi: number,
  benchmarkPremiumMonthly: number,
  fplPercent: number,
  csrLevel: CSRLevel | null
): TierComparison {
  const contributionPct = getContributionPercent(fplPercent);
  const aptcMonthly = calculateSubsidy(magi, benchmarkPremiumMonthly, contributionPct);

  const multipliers = tierData.tier_multipliers_vs_benchmark_silver;

  // Determine which Silver tier the client actually gets based on FPL
  function getActiveSilverId(): string {
    if (csrLevel === 'CSR94') return 'silver_csr94';
    if (csrLevel === 'CSR87') return 'silver_csr87';
    if (csrLevel === 'CSR73') return 'silver_csr73';
    return 'silver_standard';
  }
  const activeSilverId = getActiveSilverId();

  // Recommended tier logic
  function isRecommended(tierId: string): boolean {
    // CSR-eligible: always recommend the appropriate Silver
    if (csrLevel !== null) return tierId === activeSilverId;
    // No CSR (250%+ FPL): recommend Bronze if it nets to $0–$30, else Silver
    if (tierId === 'bronze') {
      const bronzeNet = Math.max(0, benchmarkPremiumMonthly * multipliers.bronze.multiplier - aptcMonthly);
      return bronzeNet <= 30;
    }
    if (tierId === 'silver_standard') {
      const bronzeNet = Math.max(0, benchmarkPremiumMonthly * multipliers.bronze.multiplier - aptcMonthly);
      return bronzeNet > 30;
    }
    return false;
  }

  function estimatedPremium(tierId: string): number {
    switch (tierId) {
      case 'bronze': return Math.round(benchmarkPremiumMonthly * multipliers.bronze.multiplier);
      case 'gold':   return Math.round(benchmarkPremiumMonthly * multipliers.gold.multiplier);
      case 'platinum': return Math.round(benchmarkPremiumMonthly * multipliers.platinum.multiplier);
      default: return benchmarkPremiumMonthly; // all Silver tiers use benchmark price
    }
  }

  const rows: PlanTierRow[] = tierData.tiers
    .filter((t) => {
      // Hide CSR tiers client isn't eligible for
      if (t.csr_level === 'CSR94' && csrLevel !== 'CSR94') return false;
      if (t.csr_level === 'CSR87' && csrLevel !== 'CSR87') return false;
      if (t.csr_level === 'CSR73' && csrLevel !== 'CSR73') return false;
      // Hide silver_standard when client has CSR (they'd use CSR silver instead)
      if (t.id === 'silver_standard' && csrLevel !== null) return false;
      return true;
    })
    .map((t) => {
      const estimated = estimatedPremium(t.id);
      const net = Math.max(0, estimated - aptcMonthly);
      return {
        id: t.id,
        label: t.label,
        actuarialValuePct: t.actuarial_value_pct,
        csrLevel: (t.csr_level as CSRLevel | null),
        fplRangeRequired: t.fpl_range_required,
        estimatedMonthlyPremium: estimated,
        aptcMonthly,
        netMonthlyPremium: Math.round(net),
        deductibleRange: t.deductible_range,
        oopMax: t.oop_max,
        color: t.color,
        recommendationNote: t.recommendation_note,
        isRecommended: isRecommended(t.id),
        isEligible: true,
        isEstimated: t.id !== 'silver_benchmark' && !t.id.startsWith('silver_csr') && t.id !== 'silver_standard',
      };
    });

  return { rows, aptcMonthly: Math.round(aptcMonthly * 100) / 100, fplPercent, csrLevel };
}

// ─── Comparison Runner ────────────────────────────────────────────────────────

export function runComparison(inputs: ScenarioInputs): ComparisonResult {
  const actual = runScenario(inputs, false);
  const optimized = runScenario(inputs, true);

  const annualSavings = actual.annualNetPremium - optimized.annualNetPremium;

  const d = inputs.projectedDeductions;
  const c = inputs.currentDeductions;
  const additionalDeductionsUsed: Deductions = {
    traditionalIRA: d.traditionalIRA - c.traditionalIRA,
    sepIRA: d.sepIRA - c.sepIRA,
    solo401k: d.solo401k - c.solo401k,
    hsa: d.hsa - c.hsa,
    simpleIRA: d.simpleIRA - c.simpleIRA,
    selfEmployedHealthInsurance: d.selfEmployedHealthInsurance - c.selfEmployedHealthInsurance,
    studentLoanInterest: d.studentLoanInterest - c.studentLoanInterest,
    alimonyPaid: d.alimonyPaid - c.alimonyPaid,
    other: d.other - c.other,
  };

  return { actual, optimized, annualSavings, additionalDeductionsUsed };
}
