'use client';

import type { ComparisonResult, TierComparison } from '@/types';
import PlanTierComparison from './PlanTierComparison';

interface Props {
  result: ComparisonResult;
  tierComparison: TierComparison;
}

const CSR_LABELS: Record<string, string> = {
  CSR94: 'CSR 94% — Deducible muy bajo',
  CSR87: 'CSR 87% — Deducible bajo',
  CSR73: 'CSR 73% — Deducible reducido',
};

function usd(n: number): string {
  return n.toLocaleString('es-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function pct(n: number): string {
  return `${n.toFixed(1)}%`;
}

interface ColProps {
  label: string;
  actual: string | React.ReactNode;
  optimized: string | React.ReactNode;
  highlight?: boolean;
}

function Row({ label, actual, optimized, highlight }: ColProps) {
  return (
    <tr className={highlight ? 'bg-blue-50' : 'even:bg-gray-50'}>
      <td className="py-2 px-3 text-sm text-gray-600 font-medium">{label}</td>
      <td className="py-2 px-3 text-sm text-right font-mono text-gray-800">{actual}</td>
      <td className="py-2 px-3 text-sm text-right font-mono text-blue-700 font-semibold">{optimized}</td>
    </tr>
  );
}

export default function ScenarioComparison({ result, tierComparison }: Props) {
  const { actual, optimized, annualSavings } = result;
  const savingsPositive = annualSavings > 0;

  return (
    <section aria-label="Comparación de escenarios" className="space-y-6">
      {/* ── Cliff warning ─────────────────────────────────────────── */}
      {actual.noSubsidyCliff && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-800">
          <strong>⚠️ Cliff en 400% FPL (post-ARPA 2026):</strong> Con el MAGI actual no hay subsidio.
          {!optimized.noSubsidyCliff && ' Las deducciones optimizadas sí recuperan el subsidio.'}
        </div>
      )}

      {/* ── Ahorro destacado ─────────────────────────────────────── */}
      <div
        className={`rounded-xl p-5 text-center ${
          savingsPositive ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'
        }`}
      >
        <p className="text-sm text-gray-600 mb-1">Ahorro anual estimado</p>
        <p
          className={`text-4xl font-bold ${savingsPositive ? 'text-green-600' : 'text-gray-500'}`}
          aria-live="polite"
        >
          {savingsPositive ? `+${usd(annualSavings)}` : usd(annualSavings)}
        </p>
        <p className="text-xs text-gray-500 mt-2">
          {savingsPositive
            ? 'en primas netas al optimizar deducciones above-the-line'
            : 'No hay diferencia en este escenario'}
        </p>
      </div>

      {/* ── Tabla comparativa ─────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="py-2 px-3 text-left font-semibold text-gray-700">Métrica</th>
              <th className="py-2 px-3 text-right font-semibold text-gray-700">Escenario actual</th>
              <th className="py-2 px-3 text-right font-semibold text-blue-700">Escenario optimizado</th>
            </tr>
          </thead>
          <tbody>
            <Row label="MAGI anual" actual={usd(actual.magi)} optimized={usd(optimized.magi)} />
            <Row label="% del FPL" actual={pct(actual.fplPercent)} optimized={pct(optimized.fplPercent)} />
            <Row
              label="% de contribución requerida"
              actual={actual.contributionPct !== null ? pct(actual.contributionPct) : <span className="text-red-600 font-semibold">Sin subsidio (cliff)</span>}
              optimized={optimized.contributionPct !== null ? pct(optimized.contributionPct) : <span className="text-red-600 font-semibold">Sin subsidio (cliff)</span>}
            />
            <Row label="Subsidio máximo mensual" actual={usd(actual.maxSubsidyMonthly)} optimized={usd(optimized.maxSubsidyMonthly)} highlight />
            <Row label="Costo neto plan benchmark/mes" actual={usd(actual.netPremiumMonthly)} optimized={usd(optimized.netPremiumMonthly)} highlight />
            <Row label="Subsidio total anual" actual={usd(actual.annualSubsidyTotal)} optimized={usd(optimized.annualSubsidyTotal)} />
            <Row label="Costo neto anual del plan" actual={usd(actual.annualNetPremium)} optimized={usd(optimized.annualNetPremium)} />
            <Row
              label="Elegibilidad CSR"
              actual={actual.csrLevel ? CSR_LABELS[actual.csrLevel] : '—'}
              optimized={optimized.csrLevel ? CSR_LABELS[optimized.csrLevel] : '—'}
            />
            <Row
              label="Estatus Medi-Cal"
              actual={actual.isMediCalEligible ? <span className="text-green-600 font-semibold">Posiblemente elegible</span> : 'No elegible'}
              optimized={optimized.isMediCalEligible ? <span className="text-green-600 font-semibold">Posiblemente elegible</span> : 'No elegible'}
            />
          </tbody>
        </table>
      </div>

      {/* ── Deducciones adicionales usadas ───────────────────────── */}
      {Object.values(result.additionalDeductionsUsed).some((v) => v > 0) && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
          <h3 className="font-semibold text-blue-800 mb-2 text-sm">Deducciones adicionales modeladas</h3>
          <ul className="space-y-1">
            {Object.entries(result.additionalDeductionsUsed).map(([key, val]) => {
              if (val <= 0) return null;
              const labels: Record<string, string> = {
                traditionalIRA: 'IRA Traditional',
                sepIRA: 'SEP-IRA',
                solo401k: 'Solo 401k pre-tax',
                hsa: 'HSA',
                simpleIRA: 'SIMPLE IRA',
                selfEmployedHealthInsurance: 'Seguro médico autoempleo',
                studentLoanInterest: 'Interés préstamo estudiantil',
                alimonyPaid: 'Pensión alimenticia',
                other: 'Otras',
              };
              return (
                <li key={key} className="flex justify-between text-sm text-blue-700">
                  <span>{labels[key] ?? key}</span>
                  <span className="font-semibold">{usd(val)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── Comparación de tiers ──────────────────────────────────── */}
      <div className="border-t border-gray-200 pt-6">
        <PlanTierComparison comparison={tierComparison} />
      </div>

      {/* ── Nota disclaimer inline ────────────────────────────────── */}
      <p className="text-xs text-gray-400 text-center">
        Estimación educativa. Consulte con un CPA o EA antes de tomar decisiones fiscales.
      </p>
    </section>
  );
}
