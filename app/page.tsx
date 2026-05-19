'use client';

import { useState, useCallback } from 'react';
import InputForm from '@/components/InputForm';
import ScenarioComparison from '@/components/ScenarioComparison';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import ClientHistory from '@/components/ClientHistory';
import dynamic from 'next/dynamic';
import { runComparison, lookupBenchmarkPremium, calculateTierComparison } from '@/lib/calculator';
import type { ScenarioInputs, ComparisonResult, TierComparison } from '@/types';

const PDFExport = dynamic(() => import('@/components/PDFExport'), {
  ssr: false,
  loading: () => null,
});

export default function HomePage() {
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [tierComparison, setTierComparison] = useState<TierComparison | null>(null);
  const [lastInputs, setLastInputs] = useState<ScenarioInputs | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [benchmark, setBenchmark] = useState(() => lookupBenchmarkPremium(30, 'San Diego'));
  const [formKey, setFormKey] = useState(0); // forces InputForm remount on history load

  function handleCalculate(inputs: ScenarioInputs) {
    setCalcError(null);
    try {
      const comparison = runComparison(inputs);
      const tiers = calculateTierComparison(
        comparison.optimized.magi,
        inputs.benchmarkPremiumMonthly,
        comparison.optimized.fplPercent,
        comparison.optimized.csrLevel
      );
      setResult(comparison);
      setTierComparison(tiers);
      setLastInputs(inputs);
      setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error inesperado al calcular.';
      setCalcError(msg);
    }
  }

  function handleReset() {
    setResult(null);
    setTierComparison(null);
    setLastInputs(null);
    setCalcError(null);
  }

  const handleLoadClient = useCallback((inputs: ScenarioInputs) => {
    setBenchmark(inputs.benchmarkPremiumMonthly);
    setFormKey((k) => k + 1); // remount form with new values
    handleCalculate(inputs);
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">MAGI Optimizer</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Modele escenarios de optimización de ingreso MAGI para maximizar subsidios ACA / Covered California.
        </p>
      </header>

      <DisclaimerBanner />

      {/* Client history — full width above the main grid */}
      <ClientHistory
        currentInputs={lastInputs}
        currentResult={result}
        onLoad={handleLoadClient}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div>
          <InputForm
            key={formKey}
            onCalculate={handleCalculate}
            benchmarkPremiumMonthly={benchmark}
            onBenchmarkChange={setBenchmark}
            onReset={handleReset}
          />
        </div>

        <div id="results" className="space-y-6">
          {calcError && (
            <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
              <strong>Error al calcular: </strong>{calcError}
            </div>
          )}

          {result && tierComparison ? (
            <>
              <h2 className="text-lg font-semibold text-gray-800">Resultados</h2>
              <ScenarioComparison result={result} tierComparison={tierComparison} />
              <PDFExport result={result} tierComparison={tierComparison} />
            </>
          ) : (
            !calcError && (
              <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
                <svg className="w-12 h-12 mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-sm">Complete el formulario para ver el análisis</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
