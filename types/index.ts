// ─── FPL Data Types ───────────────────────────────────────────────────────────

export interface FPLMeta {
  description: string;
  source: string;
  applies_to_plan_year: number;
  applies_to_state: string;
  last_updated: string;
  notes: string;
}

export interface FPLData {
  _meta: FPLMeta;
  annual_100_fpl: Record<string, number>;
  monthly_100_fpl: Record<string, number>;
  key_thresholds_for_household_size_1: Record<string, number>;
  key_thresholds_for_household_size_4: Record<string, number>;
}

// ─── Applicable Percentages ───────────────────────────────────────────────────

export interface ApplicablePercentageBracket {
  fpl_band_min_pct: number;
  fpl_band_max_pct: number | null;
  initial_percentage: number | null;
  final_percentage: number | null;
  interpolation: 'flat' | 'linear' | 'no_subsidy';
  note?: string;
}

// ─── Benchmark Premiums ───────────────────────────────────────────────────────

export interface BenchmarkRegion {
  region: number;
  counties: string[];
  benchmark_silver_monthly_age_40: number;
  benchmark_carrier: string;
  data_available: boolean;
  note?: string;
}

// ─── Calculator Input/Output Types ───────────────────────────────────────────

export type IncomeType = 'w2' | '1099' | 'self_employment' | 'other';
export type CSRLevel = 'CSR94' | 'CSR87' | 'CSR73';
export type PlanYear = 2026 | 2027;

export interface IncomeMember {
  id: string;
  name: string;
  age: number;
  incomeType: IncomeType;
  grossIncome: number;
}

export interface Income {
  members: IncomeMember[];
  otherIncome: number;
  nonTaxableSS: number;        // SS benefits non-taxable — ADDS to ACA MAGI
}

export interface Deductions {
  traditionalIRA: number;
  sepIRA: number;
  solo401k: number;               // Solo 401k employee pre-tax (1099/self-employment only)
  hsa: number;
  simpleIRA: number;
  selfEmployedHealthInsurance: number;
  studentLoanInterest: number;
  alimonyPaid: number;
  other: number;
}

export interface HouseholdInfo {
  size: number;
  zipCode: string;
  county: string;
  state: string;
}

export interface ScenarioInputs {
  household: HouseholdInfo;
  income: Income;
  currentDeductions: Deductions;
  projectedDeductions: Deductions;
  primaryAge: number;
  benchmarkPremiumMonthly: number;
  planYear: PlanYear;
}

export interface ScenarioResult {
  magi: number;
  fplPercent: number;
  contributionPct: number | null;   // null = no subsidy (cliff or Medi-Cal)
  maxSubsidyMonthly: number;
  netPremiumMonthly: number;
  csrLevel: CSRLevel | null;
  isMediCalEligible: boolean;
  noSubsidyCliff: boolean;          // true when above 400% FPL post-ARPA
  annualSubsidyTotal: number;
  annualNetPremium: number;
}

export interface ComparisonResult {
  actual: ScenarioResult;
  optimized: ScenarioResult;
  annualSavings: number;
  additionalDeductionsUsed: Deductions;
}

// ─── Plan Tier Comparison ─────────────────────────────────────────────────────

export interface PlanTierRow {
  id: string;
  label: string;
  actuarialValuePct: number;
  csrLevel: CSRLevel | null;
  fplRangeRequired: string | null;
  estimatedMonthlyPremium: number;
  aptcMonthly: number;
  netMonthlyPremium: number;
  deductibleRange: string;
  oopMax: string;
  color: string;
  recommendationNote: string;
  isRecommended: boolean;
  isEligible: boolean;         // false if CSR tier requires FPL range client doesn't meet
  isEstimated: boolean;        // true for Bronze/Gold/Platinum (multiplier-based)
}

export interface TierComparison {
  rows: PlanTierRow[];
  aptcMonthly: number;
  fplPercent: number;
  csrLevel: CSRLevel | null;
}

// ─── Client History ───────────────────────────────────────────────────────────

export interface SavedClient {
  id: string;
  clientName: string;
  savedAt: string;             // ISO date string
  inputs: ScenarioInputs;
  result: ComparisonResult;
}
