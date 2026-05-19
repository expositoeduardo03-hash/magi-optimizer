'use client';

import { useState, useCallback } from 'react';
import { lookupBenchmarkPremium, getRegionForCounty, isRegionEstimated } from '@/lib/calculator';
import { DISCLAIMERS } from '@/lib/disclaimers';
import type { ScenarioInputs, IncomeMember, IncomeType, Deductions, PlanYear } from '@/types';

interface Props {
  onCalculate: (inputs: ScenarioInputs) => void;
  benchmarkPremiumMonthly: number;
  onBenchmarkChange: (v: number) => void;
  onReset: () => void;
}

const INCOME_TYPES: { value: IncomeType; label: string }[] = [
  { value: 'w2', label: 'W-2 (empleado)' },
  { value: 'self_employment', label: 'Autoempleo (Schedule C)' },
  { value: '1099', label: '1099-NEC / contrato' },
  { value: 'other', label: 'Otro (intereses, renta, etc.)' },
];

// All CA counties sorted alphabetically, mapped to their regions
const CA_COUNTIES = [
  'Alameda', 'Butte', 'Contra Costa', 'Del Norte', 'El Dorado',
  'Fresno', 'Glenn', 'Humboldt', 'Imperial', 'Inyo', 'Kern', 'Kings',
  'Lake', 'Lassen', 'Los Angeles (Este)', 'Los Angeles (Oeste)',
  'Madera', 'Marin', 'Mariposa', 'Mendocino', 'Merced', 'Modoc',
  'Mono', 'Monterey', 'Napa', 'Nevada', 'Orange', 'Placer', 'Plumas',
  'Riverside', 'Sacramento', 'San Benito', 'San Bernardino',
  'San Diego', 'San Francisco', 'San Joaquin', 'San Luis Obispo',
  'San Mateo', 'Santa Barbara', 'Santa Clara', 'Santa Cruz',
  'Shasta', 'Sierra', 'Siskiyou', 'Solano', 'Sonoma', 'Stanislaus',
  'Sutter', 'Tehama', 'Trinity', 'Tulare', 'Ventura', 'Yolo', 'Yuba',
] as const;

function emptyMember(id: string): IncomeMember {
  return { id, name: '', age: 30, incomeType: 'w2', grossIncome: 0 };
}

function emptyDeductions(): Deductions {
  return {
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
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string;
}

function Section({ title, children, defaultOpen = false, badge }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex justify-between items-center px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <span className="font-semibold text-gray-800">{title}</span>
          {badge && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{badge}</span>}
        </span>
        <span className="text-gray-500 text-sm">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-4 space-y-4">{children}</div>}
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="text-red-500 text-xs mt-1" role="alert">{msg}</p>;
}

export default function InputForm({ onCalculate, benchmarkPremiumMonthly, onBenchmarkChange, onReset }: Props) {
  const [householdSize, setHouseholdSize] = useState(1);
  const [zipCode, setZipCode] = useState('');
  const [county, setCounty] = useState('San Diego');
  const [planYear, setPlanYear] = useState<PlanYear>(2026);
  const [members, setMembers] = useState<IncomeMember[]>([emptyMember('1')]);
  const [otherIncome, setOtherIncome] = useState(0);
  const [nonTaxableSS, setNonTaxableSS] = useState(0);
  const [currentDeductions, setCurrentDeductions] = useState<Deductions>(emptyDeductions());
  const [projectedDeductions, setProjectedDeductions] = useState<Deductions>(emptyDeductions());
  const [benchmarkOverride, setBenchmarkOverride] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const syncBenchmark = useCallback(
    (age: number, cty: string) => {
      if (!benchmarkOverride) {
        onBenchmarkChange(lookupBenchmarkPremium(age, cty));
      }
    },
    [benchmarkOverride, onBenchmarkChange]
  );

  function handleReset() {
    setHouseholdSize(1);
    setZipCode('');
    setCounty('San Diego');
    setPlanYear(2026);
    setMembers([emptyMember('1')]);
    setOtherIncome(0);
    setNonTaxableSS(0);
    setCurrentDeductions(emptyDeductions());
    setProjectedDeductions(emptyDeductions());
    setBenchmarkOverride(false);
    setErrors({});
    onBenchmarkChange(lookupBenchmarkPremium(30, 'San Diego'));
    onReset();
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!zipCode.match(/^\d{5}$/)) e['zip'] = 'Ingresa un ZIP de 5 dígitos';
    if (householdSize < 1 || householdSize > 8) e['householdSize'] = 'Tamaño: 1–8 personas';
    members.forEach((m, i) => {
      if (!m.name.trim()) e[`name_${i}`] = 'Nombre requerido';
      if (m.age < 0 || m.age > 120) e[`age_${i}`] = 'Edad inválida';
      if (m.grossIncome < 0) e[`income_${i}`] = 'No puede ser negativo';
    });
    if (benchmarkPremiumMonthly <= 0) e['benchmark'] = 'Prima benchmark requerida (> $0)';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function addMember() {
    setMembers((ms) => [...ms, emptyMember(String(Date.now()))]);
  }

  function removeMember(id: string) {
    setMembers((ms) => ms.filter((m) => m.id !== id));
  }

  function updateMember(id: string, field: keyof IncomeMember, value: string | number) {
    setMembers((ms) =>
      ms.map((m) => {
        if (m.id !== id) return m;
        const updated = { ...m, [field]: value };
        if (field === 'age' && m.id === ms[0]?.id) {
          syncBenchmark(Number(value), county);
        }
        return updated;
      })
    );
  }

  function handleCountyChange(newCounty: string) {
    setCounty(newCounty);
    syncBenchmark(members[0]?.age ?? 30, newCounty);
  }

  function handleBenchmarkManualChange(val: number) {
    setBenchmarkOverride(true);
    onBenchmarkChange(val);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    onCalculate({
      household: { size: householdSize, zipCode, county, state: 'CA' },
      income: { members, otherIncome, nonTaxableSS },
      currentDeductions,
      projectedDeductions,
      primaryAge: members[0]?.age ?? 40,
      benchmarkPremiumMonthly,
      planYear,
    });
  }

  const deductionFields: { key: keyof Deductions; label: string; max?: number; note?: string }[] = [
    { key: 'traditionalIRA', label: 'IRA Traditional', max: 8600 },
    { key: 'sepIRA', label: 'SEP-IRA', max: 72000 },
    {
      key: 'solo401k',
      label: 'Solo 401k pre-tax (employee)',
      max: 32500,
      note: 'Solo para 1099/autoempleo. Pre-tax únicamente — Roth 401k no reduce MAGI. Máx $24,500 si menor de 50.',
    },
    { key: 'hsa', label: 'HSA (requiere HDHP)', max: 8750 },
    { key: 'simpleIRA', label: 'SIMPLE IRA', max: 20500 },
    {
      key: 'selfEmployedHealthInsurance',
      label: 'Seguro médico autoempleo',
      max: undefined,
      note: 'Regla circular con PTC — referir a CPA/EA',
    },
    { key: 'studentLoanInterest', label: 'Interés préstamo estudiantil', max: 2500 },
    { key: 'alimonyPaid', label: 'Pensión alimenticia (divorcios pre-2019)', max: undefined },
    { key: 'other', label: 'Otras deducciones above-the-line', max: undefined },
  ];

  const regionNum = getRegionForCounty(county);
  const regionEstimated = isRegionEstimated(county);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Formulario de análisis MAGI">

      {/* ARPA expired notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
        {DISCLAIMERS.arpaExpiredNotice}
      </div>

      {/* ── 1. Household ─────────────────────────────────────────── */}
      <Section title="1. Información del hogar" defaultOpen>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="planYear" className="label-sm">Año del plan</label>
            <select
              id="planYear"
              value={planYear}
              onChange={(e) => setPlanYear(Number(e.target.value) as PlanYear)}
              className="input-field"
            >
              <option value={2026}>2026 (enrollment actual)</option>
              <option value={2027}>2027 (open enrollment nov 2026)</option>
            </select>
          </div>
          <div>
            <label htmlFor="householdSize" className="label-sm">Tamaño del hogar</label>
            <input
              id="householdSize"
              type="number"
              min={1}
              max={8}
              value={householdSize}
              onChange={(e) => setHouseholdSize(Number(e.target.value))}
              className="input-field"
            />
            <FieldError msg={errors['householdSize']} />
          </div>
          <div>
            <label htmlFor="zipCode" className="label-sm">Código ZIP</label>
            <input
              id="zipCode"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
              placeholder="92024"
              className="input-field"
            />
            <FieldError msg={errors['zip']} />
          </div>
          <div>
            <label htmlFor="county" className="label-sm">Condado</label>
            <select
              id="county"
              value={county}
              onChange={(e) => handleCountyChange(e.target.value)}
              className="input-field"
            >
              {CA_COUNTIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {regionNum && (
              <p className="text-xs text-gray-400 mt-1">
                Región Covered CA: {regionNum}{regionEstimated ? ' — Prima estimada, verificar en CoveredCA.com' : ''}
              </p>
            )}
          </div>
        </div>

        {/* Benchmark premium */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="benchmark" className="label-sm">Prima benchmark SLCSP mensual ($)</label>
            {benchmarkOverride && (
              <button
                type="button"
                className="text-xs text-blue-600 hover:underline"
                onClick={() => {
                  setBenchmarkOverride(false);
                  onBenchmarkChange(lookupBenchmarkPremium(members[0]?.age ?? 30, county));
                }}
              >
                Restaurar auto-cálculo
              </button>
            )}
          </div>
          <input
            id="benchmark"
            type="number"
            min={1}
            value={benchmarkPremiumMonthly || ''}
            onChange={(e) => handleBenchmarkManualChange(Number(e.target.value))}
            className="input-field"
          />
          <p className="text-xs text-gray-500 mt-1">
            {benchmarkOverride
              ? 'Valor manual. Clic en "Restaurar" para recalcular por edad y condado.'
              : `Auto-calculado por edad (${members[0]?.age ?? 30} años) y condado. Include CA $1/mes credit. Verifique en CoveredCA.com.`}
          </p>
          <FieldError msg={errors['benchmark']} />
        </div>
      </Section>

      {/* ── 2. Ingresos ───────────────────────────────────────────── */}
      <Section title="2. Ingresos del hogar" defaultOpen>
        {members.map((m, i) => (
          <div key={m.id} className="border border-gray-100 rounded-md p-3 space-y-3 bg-gray-50">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-600">Miembro {i + 1}</span>
              {members.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMember(m.id)}
                  className="text-red-400 hover:text-red-600 text-xs"
                >
                  Eliminar
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Nombre</label>
                <input
                  type="text"
                  value={m.name}
                  onChange={(e) => updateMember(m.id, 'name', e.target.value)}
                  className="input-field"
                  aria-label={`Nombre miembro ${i + 1}`}
                />
                <FieldError msg={errors[`name_${i}`]} />
              </div>
              <div>
                <label className="label-sm">Edad</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={m.age}
                  onChange={(e) => updateMember(m.id, 'age', Number(e.target.value))}
                  className="input-field"
                  aria-label={`Edad miembro ${i + 1}`}
                />
                <FieldError msg={errors[`age_${i}`]} />
              </div>
              <div>
                <label className="label-sm">Tipo de ingreso</label>
                <select
                  value={m.incomeType}
                  onChange={(e) => updateMember(m.id, 'incomeType', e.target.value as IncomeType)}
                  className="input-field"
                >
                  {INCOME_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-sm">Ingreso bruto anual ($)</label>
                <input
                  type="number"
                  min={0}
                  value={m.grossIncome || ''}
                  onChange={(e) => updateMember(m.id, 'grossIncome', Number(e.target.value))}
                  className="input-field"
                  aria-label={`Ingreso miembro ${i + 1}`}
                />
                <FieldError msg={errors[`income_${i}`]} />
                {m.incomeType === 'w2' && (
                  <p className="text-xs text-blue-600 mt-1">
                    W-2: usa el monto de Box 1. El 401k pre-tax ya está descontado ahí — no lo agregues por separado.
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={addMember} className="btn-secondary text-sm">
            + Agregar miembro
          </button>
          <div>
            <label className="label-sm">Otros ingresos ($)</label>
            <input
              type="number"
              min={0}
              value={otherIncome || ''}
              onChange={(e) => setOtherIncome(Number(e.target.value))}
              placeholder="Intereses, renta…"
              className="input-field"
            />
          </div>
        </div>

        {/* Non-taxable SS — common "surprise" that adds to ACA MAGI */}
        <div className="border border-amber-100 rounded-md p-3 bg-amber-50">
          <label htmlFor="nonTaxableSS" className="label-sm text-amber-800">
            Beneficios de Seguro Social NO gravables ($)
          </label>
          <input
            id="nonTaxableSS"
            type="number"
            min={0}
            value={nonTaxableSS || ''}
            onChange={(e) => setNonTaxableSS(Number(e.target.value))}
            placeholder="$0"
            className="input-field"
          />
          <p className="text-xs text-amber-700 mt-1">
            ⚠️ Para ACA, el SS no gravable SÍ suma al MAGI aunque no sea taxable en impuestos. Ingresar monto anual.
          </p>
        </div>
      </Section>

      {/* ── 3. Deducciones actuales ───────────────────────────────── */}
      <Section title="3. Deducciones actuales" badge="lo que ya hace">
        <p className="text-xs text-gray-500">Deducciones above-the-line que ya toma este año fiscal.</p>
        <div className="space-y-3">
          {deductionFields.map(({ key, label, max, note }) => (
            <div key={key}>
              <div className="flex items-center gap-3">
                <label htmlFor={`curr_${key}`} className="flex-1 text-sm text-gray-700">{label}</label>
                <input
                  id={`curr_${key}`}
                  type="number"
                  min={0}
                  max={max}
                  value={currentDeductions[key] || ''}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCurrentDeductions((d) => ({ ...d, [key]: val }));
                    setProjectedDeductions((p) => ({ ...p, [key]: Math.max(p[key], val) }));
                  }}
                  className="input-field w-32 text-right"
                  placeholder="$0"
                />
              </div>
              {note && <p className="text-xs text-orange-600 ml-1 mt-1">⚠️ {note}</p>}
            </div>
          ))}
        </div>
      </Section>

      {/* ── 4. Deducciones optimizadas ────────────────────────────── */}
      <Section title="4. Escenario optimizado" badge="proyectado">
        <p className="text-xs text-gray-500">Modele cuánto podría contribuir. Los sliders muestran los límites máximos 2026.</p>
        <div className="space-y-5">
          {deductionFields.map(({ key, label, max, note }) => {
            const val = projectedDeductions[key];
            return (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <label htmlFor={`proj_${key}`} className="text-sm text-gray-700">{label}</label>
                  <span className="text-sm font-semibold text-blue-600">${val.toLocaleString('es-US')}</span>
                </div>
                {max !== undefined ? (
                  <>
                    <input
                      id={`proj_${key}`}
                      type="range"
                      min={0}
                      max={max}
                      step={100}
                      value={val}
                      onChange={(e) =>
                        setProjectedDeductions((d) => ({ ...d, [key]: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-600"
                    />
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>$0</span><span>${max.toLocaleString('es-US')} máx 2026</span>
                    </div>
                  </>
                ) : (
                  <input
                    id={`proj_${key}`}
                    type="number"
                    min={0}
                    value={val || ''}
                    onChange={(e) =>
                      setProjectedDeductions((d) => ({ ...d, [key]: Number(e.target.value) }))
                    }
                    className="input-field"
                    placeholder="$0"
                  />
                )}
                {note && <p className="text-xs text-orange-600 mt-1">⚠️ {note}</p>}
              </div>
            );
          })}
        </div>
      </Section>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary flex-1 text-base py-3">
          Calcular escenarios
        </button>
        <button type="button" onClick={handleReset} className="btn-secondary px-5 py-3 text-sm">
          Reiniciar
        </button>
      </div>
    </form>
  );
}
