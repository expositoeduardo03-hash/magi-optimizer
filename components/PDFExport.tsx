'use client';
// This component is imported with dynamic({ ssr: false }) from page.tsx,
// so react-pdf imports here are safe — they never run on the server.

import { useState, useEffect } from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import MAGIOptimizerDocument from './PDFDocument';
import type { ComparisonResult, TierComparison } from '@/types';

const STORAGE_KEY = 'magi_agent_info';

interface AgentInfo {
  agentName: string;
  licenseNumber: string;
}

function loadAgentInfo(): AgentInfo {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AgentInfo;
  } catch {
    // ignore
  }
  return { agentName: '', licenseNumber: '' };
}

interface Props {
  result: ComparisonResult;
  tierComparison: TierComparison;
}

export default function PDFExport({ result, tierComparison }: Props) {
  const [agentName, setAgentName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [cpaTaxAdvisor, setCpaTaxAdvisor] = useState('');

  // Load persisted agent info on mount
  useEffect(() => {
    const saved = loadAgentInfo();
    setAgentName(saved.agentName);
    setLicenseNumber(saved.licenseNumber);
  }, []);

  // Persist agent info whenever it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ agentName, licenseNumber }));
  }, [agentName, licenseNumber]);

  const fileName = `magi-optimizer-${clientName.replace(/\s+/g, '-').toLowerCase() || 'analisis'}-${new Date().toISOString().slice(0, 10)}.pdf`;

  return (
    <section aria-label="Exportar PDF" className="space-y-4 border border-gray-200 rounded-lg p-4 bg-gray-50">
      <h3 className="font-semibold text-gray-700">Exportar análisis como PDF</h3>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label-sm" htmlFor="pdf-agent">Nombre del agente</label>
          <input
            id="pdf-agent"
            type="text"
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
            className="input-field"
            placeholder="Juan García"
          />
        </div>
        <div>
          <label className="label-sm" htmlFor="pdf-license">Licencia CDI</label>
          <input
            id="pdf-license"
            type="text"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
            className="input-field"
            placeholder="0123456"
          />
        </div>
        <div>
          <label className="label-sm" htmlFor="pdf-client">Nombre del cliente (opcional)</label>
          <input
            id="pdf-client"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="input-field"
            placeholder="María López"
          />
        </div>
        <div>
          <label className="label-sm" htmlFor="pdf-cpa">CPA / EA del cliente (opcional)</label>
          <input
            id="pdf-cpa"
            type="text"
            value={cpaTaxAdvisor}
            onChange={(e) => setCpaTaxAdvisor(e.target.value)}
            className="input-field"
            placeholder="CPA Roberto Martínez"
          />
        </div>
      </div>

      <PDFDownloadLink
        document={
          <MAGIOptimizerDocument
            result={result}
            tierComparison={tierComparison}
            agentName={agentName || 'Sin nombre'}
            licenseNumber={licenseNumber || '—'}
            clientName={clientName || undefined}
            cpaTaxAdvisor={cpaTaxAdvisor || undefined}
          />
        }
        fileName={fileName}
      >
        {({ loading }) => (
          <button
            type="button"
            className={`btn-primary w-full ${loading ? 'opacity-60 cursor-wait' : ''}`}
            disabled={loading}
          >
            {loading ? 'Generando PDF...' : 'Descargar PDF'}
          </button>
        )}
      </PDFDownloadLink>
    </section>
  );
}
