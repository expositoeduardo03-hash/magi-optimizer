import { describe, it, expect } from 'vitest';
import {
  calculateMAGI,
  calculateFPLPercent,
  getContributionPercent,
  calculateSubsidy,
  getCSREligibility,
  isMediCalEligible,
  lookupBenchmarkPremium,
  runScenario,
} from '../calculator';
import type { Income, Deductions, ScenarioInputs } from '@/types';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const noDeductions: Deductions = {
  traditionalIRA: 0,
  sepIRA: 0,
  solo401k: 0,
  hsa: 0,
  simpleIRA: 0,
  selfEmployedHealthInsurance: 0,
  studentLoanInterest: 0,
  alimonyPaid: 0,
  other: 0,
};

const w2Income = (gross: number): Income => ({
  members: [{ id: '1', name: 'Test', age: 40, incomeType: 'w2', grossIncome: gross }],
  otherIncome: 0,
  nonTaxableSS: 0,
});

const selfEmployedIncome = (gross: number): Income => ({
  members: [{ id: '1', name: 'Test', age: 40, incomeType: 'self_employment', grossIncome: gross }],
  otherIncome: 0,
  nonTaxableSS: 0,
});

const baseScenario = (magi: number, householdSize = 1): ScenarioInputs => ({
  household: { size: householdSize, zipCode: '92024', county: 'San Diego', state: 'CA' },
  income: w2Income(magi),
  currentDeductions: noDeductions,
  projectedDeductions: noDeductions,
  primaryAge: 40,
  benchmarkPremiumMonthly: 489, // San Diego age 40, minus $1 CA credit
  planYear: 2026,
});

// ─── calculateMAGI ────────────────────────────────────────────────────────────

describe('calculateMAGI', () => {
  it('returns gross for W2 with no deductions', () => {
    expect(calculateMAGI(w2Income(50000), noDeductions)).toBe(50000);
  });

  it('subtracts traditional IRA contribution', () => {
    const deductions: Deductions = { ...noDeductions, traditionalIRA: 7500 };
    expect(calculateMAGI(w2Income(50000), deductions)).toBe(42500);
  });

  it('subtracts HSA contribution', () => {
    const deductions: Deductions = { ...noDeductions, hsa: 4400 };
    expect(calculateMAGI(w2Income(50000), deductions)).toBe(45600);
  });

  it('adds non-taxable SS benefits to MAGI', () => {
    const income: Income = { ...w2Income(30000), nonTaxableSS: 12000 };
    expect(calculateMAGI(income, noDeductions)).toBe(42000);
  });

  it('handles self-employment income (deducts 50% SE tax)', () => {
    const magi = calculateMAGI(selfEmployedIncome(100000), noDeductions);
    expect(magi).toBeLessThan(100000);
    expect(magi).toBeGreaterThan(92000);
  });

  it('mixed W2 + 1099 household', () => {
    const income: Income = {
      members: [
        { id: '1', name: 'Alice', age: 40, incomeType: 'w2', grossIncome: 40000 },
        { id: '2', name: 'Bob', age: 38, incomeType: '1099', grossIncome: 30000 },
      ],
      otherIncome: 5000,
      nonTaxableSS: 0,
    };
    const magi = calculateMAGI(income, noDeductions);
    expect(magi).toBeLessThan(75000);
    expect(magi).toBeGreaterThan(70000);
  });

  it('never returns negative MAGI', () => {
    const bigDeductions: Deductions = { ...noDeductions, traditionalIRA: 999999 };
    expect(calculateMAGI(w2Income(10000), bigDeductions)).toBe(0);
  });
});

// ─── calculateFPLPercent (FPL 2025 for plan year 2026) ───────────────────────

describe('calculateFPLPercent', () => {
  it('100% FPL for household size 1 at exactly $15,650 (FPL 2025)', () => {
    expect(calculateFPLPercent(15650, 1, 2026)).toBe(100);
  });

  it('138% threshold is ~$21,597 for household size 1', () => {
    const pct = calculateFPLPercent(21597, 1, 2026);
    expect(pct).toBeGreaterThanOrEqual(138);
    expect(pct).toBeLessThan(139);
  });

  it('400% FPL cliff for household size 1 is $62,600', () => {
    expect(calculateFPLPercent(62600, 1, 2026)).toBe(400);
  });

  it('400% FPL for household size 4 is $128,600', () => {
    expect(calculateFPLPercent(128600, 4, 2026)).toBe(400);
  });

  it('uses FPL 2026 when plan year is 2027', () => {
    // FPL 2026 household 1 = $15,960
    expect(calculateFPLPercent(15960, 1, 2027)).toBe(100);
  });
});

// ─── getContributionPercent (post-ARPA 2026 — linear interpolation) ──────────

describe('getContributionPercent', () => {
  it('returns null below 138% FPL (Medi-Cal in CA)', () => {
    expect(getContributionPercent(130)).toBeNull();
  });

  it('returns null at 400% FPL — cliff is back post-ARPA', () => {
    expect(getContributionPercent(400)).toBeNull();
  });

  it('returns null above 400% FPL', () => {
    expect(getContributionPercent(450)).toBeNull();
  });

  it('returns ~2.10% at 138% FPL (first eligible band)', () => {
    const result = getContributionPercent(138);
    expect(result).not.toBeNull();
    expect(result ?? 0).toBeGreaterThan(2);
    expect(result ?? 0).toBeLessThan(3.5);
  });

  it('linear interpolation at 175% FPL = ~5.395%', () => {
    // Band 150-200%: initial 4.19, final 6.60
    // t = (175-150)/(200-150) = 0.5
    // result = 4.19 + 0.5*(6.60-4.19) = 5.395
    const result = getContributionPercent(175);
    expect(result).not.toBeNull();
    expect(result ?? 0).toBeCloseTo(5.395, 1);
  });

  it('flat at 9.96% in 300-400% band', () => {
    expect(getContributionPercent(350)).toBeCloseTo(9.96, 2);
  });

  it('just below 400% still has subsidy', () => {
    expect(getContributionPercent(399.9)).not.toBeNull();
  });
});

// ─── calculateSubsidy ────────────────────────────────────────────────────────

describe('calculateSubsidy', () => {
  it('returns 0 when contributionPct is null (no subsidy / cliff)', () => {
    expect(calculateSubsidy(70000, 490, null)).toBe(0);
  });

  it('calculates subsidy correctly at 200% FPL', () => {
    // MAGI $31,300 (200% FPL), benchmark $490, contribution 6.60%
    // max contribution = $31,300 * 0.066 = $2,065.80/yr = $172.15/mo
    // subsidy = $490 - $172.15 = $317.85/mo
    const subsidy = calculateSubsidy(31300, 490, 6.60);
    expect(subsidy).toBeGreaterThan(300);
    expect(subsidy).toBeLessThan(350);
  });

  it('never returns negative', () => {
    expect(calculateSubsidy(1000000, 100, 9.96)).toBeGreaterThanOrEqual(0);
  });
});

// ─── getCSREligibility ────────────────────────────────────────────────────────

describe('getCSREligibility', () => {
  it('CSR94 at 100–149% FPL', () => {
    expect(getCSREligibility(130)).toBe('CSR94');
  });

  it('CSR87 at 150–199% FPL', () => {
    expect(getCSREligibility(175)).toBe('CSR87');
  });

  it('CSR73 at 200–249% FPL', () => {
    expect(getCSREligibility(220)).toBe('CSR73');
  });

  it('null at 250%+ FPL', () => {
    expect(getCSREligibility(250)).toBeNull();
  });

  it('null below 100% FPL', () => {
    expect(getCSREligibility(80)).toBeNull();
  });
});

// ─── isMediCalEligible ────────────────────────────────────────────────────────

describe('isMediCalEligible', () => {
  it('eligible at 137% FPL', () => {
    expect(isMediCalEligible(137)).toBe(true);
  });

  it('not eligible at exactly 138% FPL', () => {
    expect(isMediCalEligible(138)).toBe(false);
  });

  it('not eligible at 0% (prevents false positive)', () => {
    expect(isMediCalEligible(0)).toBe(false);
  });
});

// ─── lookupBenchmarkPremium ───────────────────────────────────────────────────

describe('lookupBenchmarkPremium', () => {
  it('returns lower premium for age 30 vs age 52 same county', () => {
    const age30 = lookupBenchmarkPremium(30, 'San Diego');
    const age52 = lookupBenchmarkPremium(52, 'San Diego');
    expect(age52).toBeGreaterThan(age30);
  });

  it('validates age 52 in San Diego ≈ $749 (from JSON example)', () => {
    // base $490, factor[52]=1.952, factor[40]=1.278 → $490*(1.952/1.278) - $1 ≈ $748
    const premium = lookupBenchmarkPremium(52, 'San Diego');
    expect(premium).toBeGreaterThan(720);
    expect(premium).toBeLessThan(780);
  });

  it('defaults to SD region for unknown county', () => {
    const known = lookupBenchmarkPremium(40, 'San Diego');
    const unknown = lookupBenchmarkPremium(40, 'Unknown County');
    expect(typeof unknown).toBe('number');
    expect(unknown).toBeGreaterThan(0);
    // Should default to SD base ($490)
    expect(known).toBe(unknown);
  });
});

// ─── runScenario edge cases ───────────────────────────────────────────────────

describe('runScenario', () => {
  it('at 400% FPL cliff — no subsidy post-ARPA', () => {
    const result = runScenario(baseScenario(62600, 1));
    expect(result.fplPercent).toBe(400);
    expect(result.contributionPct).toBeNull();
    expect(result.maxSubsidyMonthly).toBe(0);
    expect(result.noSubsidyCliff).toBe(true);
  });

  it('just below 400% FPL — no cliff flag, subsidy possible', () => {
    // $55,000 for household 1 = ~351% FPL → below cliff, contribution 9.96%
    // Required = $55k * 9.96% = $5,478/yr = $456.5/mo; benchmark $489 → subsidy ~$32
    const result = runScenario(baseScenario(55000, 1));
    expect(result.fplPercent).toBeLessThan(400);
    expect(result.noSubsidyCliff).toBe(false);
    expect(result.maxSubsidyMonthly).toBeGreaterThan(0);
  });

  it('Medi-Cal transition at 138% — household size 1 (FPL 2025)', () => {
    // Below 138%: $20,000 → ~127.8% FPL
    const below = runScenario(baseScenario(20000, 1));
    expect(below.isMediCalEligible).toBe(true);
    expect(below.contributionPct).toBeNull();
    expect(below.maxSubsidyMonthly).toBe(0);

    // At 138%: $21,597
    const at138 = runScenario(baseScenario(21597, 1));
    expect(at138.isMediCalEligible).toBe(false);
  });

  it('non-taxable SS income correctly raises MAGI', () => {
    const withSS: ScenarioInputs = {
      ...baseScenario(30000, 1),
      income: { ...w2Income(30000), nonTaxableSS: 15000 },
    };
    const result = runScenario(withSS);
    expect(result.magi).toBe(45000);
  });

  it('IRA deduction pushes household below 400% cliff', () => {
    const above400: ScenarioInputs = {
      ...baseScenario(65000, 1),
      projectedDeductions: { ...noDeductions, traditionalIRA: 7500 },
    };
    const actual = runScenario(above400, false);
    const optimized = runScenario(above400, true);

    expect(actual.magi).toBe(65000);
    expect(actual.noSubsidyCliff).toBe(true);
    expect(optimized.magi).toBe(57500);
    expect(optimized.noSubsidyCliff).toBe(false);
    expect(optimized.maxSubsidyMonthly).toBeGreaterThan(0);
  });

  it('mixed W2 + 1099 household runs without error', () => {
    const income: Income = {
      members: [
        { id: '1', name: 'Alice', age: 42, incomeType: 'w2', grossIncome: 28000 },
        { id: '2', name: 'Bob', age: 40, incomeType: '1099', grossIncome: 25000 },
      ],
      otherIncome: 0,
      nonTaxableSS: 0,
    };
    const inputs: ScenarioInputs = {
      household: { size: 2, zipCode: '92024', county: 'San Diego', state: 'CA' },
      income,
      currentDeductions: noDeductions,
      projectedDeductions: noDeductions,
      primaryAge: 42,
      benchmarkPremiumMonthly: 489,
      planYear: 2026,
    };
    const result = runScenario(inputs);
    expect(result.magi).toBeGreaterThan(0);
    expect(result.fplPercent).toBeGreaterThan(0);
  });
});
