// All disclaimer and legal text lives here. Update once, reflects everywhere.
// Source: disclaimers-es-en.json — reviewed 2026-05. Pending legal review by CA attorney.

export const DISCLAIMERS = {
  watermark: 'MODELAJE DE ESCENARIOS — NO ES ASESORÍA FISCAL',

  bannerShort: '⚠️ Modelaje educativo. No es asesoría fiscal. Resultados estimados. Consulta CPA/EA antes de actuar.',

  main: 'Esta herramienta es para modelaje educativo de escenarios hipotéticos relacionados con elegibilidad de subsidios bajo el Affordable Care Act (Premium Tax Credit Section 36B IRC). No constituye asesoría fiscal, legal, contable, ni de inversión bajo Circular 230 del IRS o el California Business and Professions Code. El operador de esta herramienta es agente licenciado de seguros de salud y vida en California, no es Certified Public Accountant (CPA) ni Enrolled Agent (EA). Los cálculos son estimaciones y pueden diferir de los resultados oficiales de Covered California, IRS, o el California Department of Health Care Services (DHCS).',

  taxNotice: 'Los cálculos de MAGI son aproximados. La elegibilidad real para el Premium Tax Credit se determina en su declaración de impuestos federal (Formulario 8962). Antes de implementar cualquier estrategia, consulte con un CPA o Enrolled Agent licenciado en California.',

  magiNote: 'El MAGI para ACA = AGI + intereses exentos de impuestos + ingresos extranjeros excluidos + beneficios de Seguro Social NO gravables. Esta calculadora incluye los ajustes más comunes.',

  arpaExpiredNotice: '⚠️ Los subsidios mejorados (ARPA/IRA) expiraron el 12/31/2025. Para plan year 2026: hay cliff en 400% FPL (sin subsidio si MAGI > 400% FPL) y los porcentajes de contribución son más altos.',

  csrNote: 'Los Cost-Sharing Reductions (CSR) solo están disponibles en planes Silver inscritos a través del Marketplace oficial. Un cliente elegible para CSR casi siempre debe elegir Silver.',

  mediCalNote: 'La elegibilidad para Medi-Cal (Medicaid en California) se basa en ingresos del hogar y puede incluir factores adicionales. Verifique su elegibilidad en BenefitsCal.gov. California expandió Medi-Cal a todos independientemente del estatus migratorio (enero 2024).',

  seHealthInsuranceNote: 'La deducción de seguro médico para trabajadores independientes tiene una regla circular con el PTC (Form 8962). La estimación mostrada es aproximada. Refiera a CPA/EA para cálculo exacto.',

  agentDisclosure: (agentName: string, licenseNumber: string): string =>
    `Preparado por: ${agentName} | Número de licencia CDI: ${licenseNumber} | Este análisis es un modelaje de escenarios hipotéticos y no garantiza resultados. Las primas y subsidios finales están sujetos a verificación por Covered California.`,

  dataSource: 'Datos: FPL 2025 (HHS ASPE, para plan year 2026), Applicable Percentages (IRS Rev. Proc. 2025-25), Benchmark SLCSP Covered California 2026 (preliminar, sujeto a revisión DMHC), límites IRS 2026. Verificar vigencia antes del open enrollment.',

  pdfFooter: 'Documento generado con fines de modelaje educativo. No es una cotización oficial de seguro. Para inscripción oficial visite CoveredCA.com o contacte a su agente de seguros licenciado.',

  noStorageNotice: 'Esta herramienta no almacena ningún dato personal. Los cálculos se realizan únicamente en su dispositivo.',

  benchmarkEstimateNote: (region: number): string =>
    `La prima para la región ${region} es una estimación — los datos oficiales no están disponibles en este source. Verifique el monto exacto en CoveredCA.com Shop & Compare.`,
} as const;

export type DisclaimerKey = keyof typeof DISCLAIMERS;
