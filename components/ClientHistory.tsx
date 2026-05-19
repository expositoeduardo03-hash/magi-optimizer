'use client';

import { useState, useEffect, useCallback } from 'react';
import type { SavedClient, ScenarioInputs, ComparisonResult } from '@/types';

const STORAGE_KEY = 'magi_clients_v1';

function loadClients(): SavedClient[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedClient[]) : [];
  } catch {
    return [];
  }
}

function persistClients(clients: SavedClient[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

interface Props {
  currentInputs: ScenarioInputs | null;
  currentResult: ComparisonResult | null;
  onLoad: (inputs: ScenarioInputs) => void;
}

export default function ClientHistory({ currentInputs, currentResult, onLoad }: Props) {
  const [clients, setClients] = useState<SavedClient[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setClients(loadClients());
  }, []);

  const handleSave = useCallback(() => {
    if (!currentInputs || !currentResult || !clientName.trim()) return;
    const newClient: SavedClient = {
      id: String(Date.now()),
      clientName: clientName.trim(),
      savedAt: new Date().toISOString(),
      inputs: currentInputs,
      result: currentResult,
    };
    const updated = [newClient, ...clients];
    setClients(updated);
    persistClients(updated);
    setClientName('');
    setSaveModalOpen(false);
    setOpen(true);
  }, [clientName, clients, currentInputs, currentResult]);

  function handleDelete(id: string) {
    const updated = clients.filter((c) => c.id !== id);
    setClients(updated);
    persistClients(updated);
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('es-MX', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  function fmtUSD(n: number) {
    return `$${n.toLocaleString('es-US')}`;
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 font-semibold text-gray-800 hover:text-blue-600"
        >
          <span>Historial de clientes</span>
          {clients.length > 0 && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              {clients.length}
            </span>
          )}
          <span className="text-gray-400 text-sm">{open ? '▲' : '▼'}</span>
        </button>

        {currentInputs && currentResult && (
          <button
            type="button"
            onClick={() => {
              setClientName(currentInputs.income.members[0]?.name ?? '');
              setSaveModalOpen(true);
            }}
            className="btn-secondary text-xs px-3 py-1.5"
          >
            + Guardar cliente actual
          </button>
        )}
      </div>

      {/* Save modal */}
      {saveModalOpen && (
        <div className="px-4 py-3 bg-blue-50 border-t border-blue-100 flex gap-2 items-center">
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            placeholder="Nombre del cliente"
            className="input-field flex-1 text-sm"
            autoFocus
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={!clientName.trim()}
            className="btn-primary text-sm px-4 py-2 disabled:opacity-40"
          >
            Guardar
          </button>
          <button
            type="button"
            onClick={() => setSaveModalOpen(false)}
            className="text-gray-400 hover:text-gray-600 text-sm px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Client list */}
      {open && (
        <div className="divide-y divide-gray-100">
          {clients.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              No hay clientes guardados aún.
            </p>
          ) : (
            clients.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{c.clientName}</p>
                  <p className="text-xs text-gray-400">
                    {formatDate(c.savedAt)} · {c.inputs.household.county} · {c.inputs.planYear}
                  </p>
                  <div className="flex gap-3 mt-1 text-xs text-gray-600">
                    <span>
                      MAGI: <strong>{fmtUSD(c.result.actual.magi)}</strong>
                    </span>
                    <span>
                      {c.result.actual.fplPercent}% FPL
                    </span>
                    {c.result.annualSavings > 0 && (
                      <span className="text-green-600 font-medium">
                        Ahorro: {fmtUSD(c.result.annualSavings)}/año
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onLoad(c.inputs)}
                    className="text-xs text-blue-600 hover:underline whitespace-nowrap"
                  >
                    Cargar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-xs text-red-400 hover:text-red-600"
                    aria-label={`Eliminar ${c.clientName}`}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
