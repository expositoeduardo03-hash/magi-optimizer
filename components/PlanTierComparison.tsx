'use client';

import type { TierComparison, PlanTierRow } from '@/types';

interface Props {
  comparison: TierComparison;
}

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  orange:  { bg: 'bg-orange-50',  border: 'border-orange-200', text: 'text-orange-800', badge: 'bg-orange-100 text-orange-700' },
  green:   { bg: 'bg-green-50',   border: 'border-green-300',  text: 'text-green-800',  badge: 'bg-green-100 text-green-700' },
  blue:    { bg: 'bg-blue-50',    border: 'border-blue-300',   text: 'text-blue-800',   badge: 'bg-blue-100 text-blue-700' },
  teal:    { bg: 'bg-teal-50',    border: 'border-teal-200',   text: 'text-teal-800',   badge: 'bg-teal-100 text-teal-700' },
  gray:    { bg: 'bg-gray-50',    border: 'border-gray-200',   text: 'text-gray-700',   badge: 'bg-gray-100 text-gray-600' },
  yellow:  { bg: 'bg-yellow-50',  border: 'border-yellow-300', text: 'text-yellow-800', badge: 'bg-yellow-100 text-yellow-700' },
  purple:  { bg: 'bg-purple-50',  border: 'border-purple-200', text: 'text-purple-800', badge: 'bg-purple-100 text-purple-700' },
};

function usd(n: number) {
  return `$${n.toLocaleString('es-US')}`;
}

function TierCard({ row }: { row: PlanTierRow }) {
  const c = COLOR_MAP[row.color] ?? COLOR_MAP['gray'] ?? { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', badge: 'bg-gray-100 text-gray-600' };

  return (
    <div
      className={`relative rounded-lg border-2 p-4 ${c.bg} ${c.border} ${
        row.isRecommended ? 'ring-2 ring-offset-1 ring-blue-500' : ''
      }`}
    >
      {row.isRecommended && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">
            ★ Recomendado
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-start mb-3 mt-1">
        <div>
          <h4 className={`font-bold text-sm ${c.text}`}>{row.label}</h4>
          <span className={`text-xs px-2 py-0.5 rounded-full ${c.badge}`}>
            VA {row.actuarialValuePct}%
          </span>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Neto/mes</p>
          <p className={`text-xl font-bold ${row.netMonthlyPremium === 0 ? 'text-green-600' : c.text}`}>
            {row.netMonthlyPremium === 0 ? '$0 🎉' : usd(row.netMonthlyPremium)}
          </p>
        </div>
      </div>

      {/* Premium breakdown */}
      <div className="space-y-1 text-xs text-gray-600 border-t border-gray-200 pt-2 mb-2">
        <div className="flex justify-between">
          <span>Prima estimada</span>
          <span className="font-medium">
            {usd(row.estimatedMonthlyPremium)}
            {row.isEstimated && <span className="text-gray-400 ml-1">*</span>}
          </span>
        </div>
        <div className="flex justify-between text-green-700">
          <span>- Subsidio (APTC)</span>
          <span className="font-medium">-{usd(row.aptcMonthly)}</span>
        </div>
        <div className="flex justify-between font-semibold text-gray-800 border-t border-gray-200 pt-1">
          <span>= Prima neta</span>
          <span>{usd(row.netMonthlyPremium)}/mes</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span></span>
          <span>{usd(row.netMonthlyPremium * 12)}/año</span>
        </div>
      </div>

      {/* Benefits */}
      <div className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-500">Deducible</span>
          <span className="font-medium text-gray-700">{row.deductibleRange}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">OOP Máximo</span>
          <span className="font-medium text-gray-700">{row.oopMax}</span>
        </div>
      </div>

      {/* Note */}
      <p className={`text-xs mt-2 pt-2 border-t border-gray-200 ${c.text} leading-tight`}>
        {row.recommendationNote}
      </p>
    </div>
  );
}

export default function PlanTierComparison({ comparison }: Props) {
  const { rows, aptcMonthly, fplPercent, csrLevel } = comparison;

  if (rows.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-bold text-gray-800">Comparación de planes por tier</h3>
        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
          APTC: {usd(aptcMonthly)}/mes · {fplPercent}% FPL
          {csrLevel && ` · ${csrLevel} elegible`}
        </span>
      </div>

      {csrLevel && (
        <div className="mb-3 bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-xs text-green-800">
          <strong>CSR disponible:</strong> Elegible para Silver con beneficios mejorados ({csrLevel}).
          El CSR solo aplica a planes Silver — elegir Bronze o Gold anula este beneficio.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {rows.map((row) => (
          <TierCard key={row.id} row={row} />
        ))}
      </div>

      <p className="text-xs text-gray-400 mt-3">
        * Primas de Bronze, Gold y Platinum son estimados basados en multiplicadores típicos de CA.
        Verificar precios exactos en{' '}
        <span className="underline">CoveredCA.com Shop &amp; Compare</span>.
        El subsidio APTC es el mismo sin importar el tier elegido.
      </p>
    </div>
  );
}
