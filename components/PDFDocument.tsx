// This file is only rendered client-side (no SSR) — imported via dynamic()
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer';
import { DISCLAIMERS } from '@/lib/disclaimers';
import type { ComparisonResult, TierComparison } from '@/types';

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica', color: '#1a1a1a' },
  watermark: {
    position: 'absolute', top: 280, left: 0, right: 0,
    textAlign: 'center', fontSize: 36, color: '#e0e0e0',
    transform: 'rotate(-30deg)', fontFamily: 'Helvetica-Bold',
  },
  header: { marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#2563eb', paddingBottom: 10 },
  headerTitle: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#2563eb', marginBottom: 4 },
  headerSub: { fontSize: 9, color: '#666666' },
  agentBox: { backgroundColor: '#f1f5f9', padding: 8, borderRadius: 4, marginBottom: 16 },
  agentText: { fontSize: 8, color: '#374151' },
  sectionTitle: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#1e40af', marginBottom: 8, marginTop: 14 },
  savingsBox: {
    backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#86efac',
    borderRadius: 4, padding: 12, marginBottom: 16, textAlign: 'center',
  },
  savingsLabel: { fontSize: 9, color: '#16a34a', marginBottom: 2 },
  savingsAmount: { fontSize: 22, fontFamily: 'Helvetica-Bold', color: '#15803d' },
  table: { marginBottom: 12 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#e0e7ff', padding: '4 6' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', padding: '3 6' },
  tableRowAlt: { flexDirection: 'row', backgroundColor: '#f9fafb', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', padding: '3 6' },
  cellLabel: { width: '44%', fontSize: 9, color: '#374151' },
  cellActual: { width: '28%', fontSize: 9, textAlign: 'right', color: '#374151' },
  cellOptimized: { width: '28%', fontSize: 9, textAlign: 'right', color: '#1d4ed8', fontFamily: 'Helvetica-Bold' },
  headerCellLabel: { width: '44%', fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#1e40af' },
  headerCellActual: { width: '28%', fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#1e40af', textAlign: 'right' },
  headerCellOptimized: { width: '28%', fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#1e40af', textAlign: 'right' },
  // Tier comparison table
  tierTable: { marginBottom: 8 },
  tierHeader: { flexDirection: 'row', backgroundColor: '#dbeafe', padding: '3 4' },
  tierRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', padding: '3 4' },
  tierRowAlt: { flexDirection: 'row', backgroundColor: '#f9fafb', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', padding: '3 4' },
  tierRowRec: { flexDirection: 'row', backgroundColor: '#eff6ff', borderBottomWidth: 1, borderBottomColor: '#bfdbfe', padding: '3 4' },
  tierColTier: { width: '22%', fontSize: 8 },
  tierColPremium: { width: '16%', fontSize: 8, textAlign: 'right' },
  tierColAptc: { width: '16%', fontSize: 8, textAlign: 'right', color: '#16a34a' },
  tierColNet: { width: '16%', fontSize: 8, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  tierColDeductible: { width: '18%', fontSize: 8, textAlign: 'right' },
  tierColOop: { width: '12%', fontSize: 8, textAlign: 'right' },
  tierHeaderText: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#1e40af' },
  tierRecBadge: { fontSize: 7, color: '#2563eb', fontFamily: 'Helvetica-Bold' },
  tierNote: { fontSize: 7, color: '#6b7280', marginTop: 4 },
  // Next steps
  nextStepsBox: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 4, padding: 10, marginTop: 10 },
  nextStepsTitle: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  nextStepItem: { fontSize: 9, color: '#374151', marginBottom: 3 },
  cpasSection: { marginTop: 6, borderTopWidth: 1, borderTopColor: '#e5e7eb', paddingTop: 6 },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40 },
  footerDisclaimer: { fontSize: 7, color: '#9ca3af', textAlign: 'center', lineHeight: 1.4 },
  footerDivider: { borderTopWidth: 1, borderTopColor: '#e5e7eb', marginBottom: 6 },
});

function usd(n: number): string {
  return `$${n.toLocaleString('en-US')}`;
}

function pct(n: number): string {
  return `${n.toFixed(1)}%`;
}

export interface MAGIDocumentProps {
  result: ComparisonResult;
  tierComparison: TierComparison;
  agentName: string;
  licenseNumber: string;
  clientName?: string;
  cpaTaxAdvisor?: string;
}

export default function MAGIOptimizerDocument({
  result,
  tierComparison,
  agentName,
  licenseNumber,
  clientName,
  cpaTaxAdvisor,
}: MAGIDocumentProps) {
  const { actual, optimized, annualSavings } = result;
  const rows: [string, string, string][] = [
    ['MAGI anual', usd(actual.magi), usd(optimized.magi)],
    ['% del FPL', pct(actual.fplPercent), pct(optimized.fplPercent)],
    ['% contribución requerida', actual.contributionPct !== null ? pct(actual.contributionPct) : 'Sin subsidio', optimized.contributionPct !== null ? pct(optimized.contributionPct) : 'Sin subsidio'],
    ['Subsidio máximo / mes', usd(actual.maxSubsidyMonthly), usd(optimized.maxSubsidyMonthly)],
    ['Costo neto benchmark / mes', usd(actual.netPremiumMonthly), usd(optimized.netPremiumMonthly)],
    ['Subsidio total anual', usd(actual.annualSubsidyTotal), usd(optimized.annualSubsidyTotal)],
    ['Costo neto anual', usd(actual.annualNetPremium), usd(optimized.annualNetPremium)],
    ['Elegibilidad CSR', actual.csrLevel ?? '—', optimized.csrLevel ?? '—'],
    ['Estatus Medi-Cal', actual.isMediCalEligible ? 'Posible elegibilidad' : 'No elegible', optimized.isMediCalEligible ? 'Posible elegibilidad' : 'No elegible'],
  ];

  return (
    <Document title="Análisis MAGI Optimizer">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.watermark}>{DISCLAIMERS.watermark}</Text>

        <View style={styles.header}>
          <Text style={styles.headerTitle}>MAGI Optimizer — Análisis de Escenarios</Text>
          <Text style={styles.headerSub}>
            {clientName ? `Cliente: ${clientName} | ` : ''}
            Fecha: {new Date().toLocaleDateString('es-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </Text>
        </View>

        <View style={styles.agentBox}>
          <Text style={styles.agentText}>{DISCLAIMERS.agentDisclosure(agentName, licenseNumber)}</Text>
        </View>

        <View style={styles.savingsBox}>
          <Text style={styles.savingsLabel}>Ahorro anual estimado</Text>
          <Text style={styles.savingsAmount}>
            {annualSavings > 0 ? `+${usd(annualSavings)}` : usd(annualSavings)}
          </Text>
        </View>

        {/* ── Comparación de escenarios ── */}
        <Text style={styles.sectionTitle}>Comparación de Escenarios</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.headerCellLabel}>Métrica</Text>
            <Text style={styles.headerCellActual}>Actual</Text>
            <Text style={styles.headerCellOptimized}>Optimizado</Text>
          </View>
          {rows.map(([label, act, opt], i) => (
            <View key={label} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
              <Text style={styles.cellLabel}>{label}</Text>
              <Text style={styles.cellActual}>{act}</Text>
              <Text style={styles.cellOptimized}>{opt}</Text>
            </View>
          ))}
        </View>

        {/* ── Comparación de tiers ── */}
        {tierComparison.rows.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>
              Comparación de Planes por Tier — Escenario Optimizado ({pct(tierComparison.fplPercent)} FPL)
            </Text>
            <View style={styles.tierTable}>
              <View style={styles.tierHeader}>
                <Text style={[styles.tierColTier, styles.tierHeaderText]}>Plan</Text>
                <Text style={[styles.tierColPremium, styles.tierHeaderText]}>Prima est.</Text>
                <Text style={[styles.tierColAptc, styles.tierHeaderText]}>- APTC</Text>
                <Text style={[styles.tierColNet, styles.tierHeaderText]}>= Neto/mes</Text>
                <Text style={[styles.tierColDeductible, styles.tierHeaderText]}>Deducible</Text>
                <Text style={[styles.tierColOop, styles.tierHeaderText]}>OOP Máx</Text>
              </View>
              {tierComparison.rows.map((row, i) => (
                <View key={row.id} style={row.isRecommended ? styles.tierRowRec : (i % 2 === 0 ? styles.tierRow : styles.tierRowAlt)}>
                  <View style={styles.tierColTier}>
                    <Text style={{ fontSize: 8, fontFamily: row.isRecommended ? 'Helvetica-Bold' : 'Helvetica' }}>
                      {row.isRecommended ? '★ ' : ''}{row.label}
                    </Text>
                    <Text style={{ fontSize: 7, color: '#6b7280' }}>VA {row.actuarialValuePct}%</Text>
                  </View>
                  <Text style={styles.tierColPremium}>
                    {usd(row.estimatedMonthlyPremium)}{row.isEstimated ? '*' : ''}
                  </Text>
                  <Text style={styles.tierColAptc}>-{usd(row.aptcMonthly)}</Text>
                  <Text style={[styles.tierColNet, { color: row.netMonthlyPremium === 0 ? '#16a34a' : '#1d4ed8' }]}>
                    {row.netMonthlyPremium === 0 ? '$0 ✓' : usd(row.netMonthlyPremium)}
                  </Text>
                  <Text style={styles.tierColDeductible}>{row.deductibleRange}</Text>
                  <Text style={styles.tierColOop}>{row.oopMax}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.tierNote}>
              * Primas de Bronze, Gold y Platinum son estimados (multiplicadores típicos CA). APTC es el mismo independientemente del tier elegido.{'\n'}
              CSR solo aplica a planes Silver. Verificar precios exactos en CoveredCA.com Shop &amp; Compare.
            </Text>
          </>
        )}

        {/* ── Próximos pasos ── */}
        <Text style={styles.sectionTitle}>Próximos Pasos</Text>
        <View style={styles.nextStepsBox}>
          <Text style={styles.nextStepsTitle}>Acciones a revisar con su CPA/EA:</Text>
          {[
            'Verificar elegibilidad para contribuciones IRA / SEP-IRA / Solo 401k',
            'Confirmar límite HSA (individual vs familia) y tipo de plan HDHP',
            'Estimar ingreso neto de autoempleo para cálculo SEP',
            'Solicitar cotización SLCSP actualizada en CoveredCA.com',
            'Coordinar inscripción en open enrollment (nov–ene)',
          ].map((step) => (
            <Text key={step} style={styles.nextStepItem}>☐  {step}</Text>
          ))}
          {cpaTaxAdvisor && (
            <View style={styles.cpasSection}>
              <Text style={styles.nextStepItem}>CPA / EA del cliente: {cpaTaxAdvisor}</Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.footerDivider} />
          <Text style={styles.footerDisclaimer}>{DISCLAIMERS.pdfFooter}</Text>
          <Text style={[styles.footerDisclaimer, { marginTop: 3 }]}>{DISCLAIMERS.dataSource}</Text>
        </View>
      </Page>
    </Document>
  );
}
