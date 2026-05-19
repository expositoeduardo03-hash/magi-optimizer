import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { DISCLAIMERS } from '@/lib/disclaimers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MAGI Optimizer — Análisis de Subsidios ACA',
  description: 'Herramienta educativa para modelar escenarios de optimización de MAGI y subsidios del Marketplace de salud.',
};

export default function RootLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${inter.className} bg-gray-50 min-h-screen`}>
        <div className="bg-blue-700 text-white text-center text-xs py-2 px-4">
          <strong>Herramienta educativa. </strong>{DISCLAIMERS.watermark} — Consulte con un profesional licenciado.
        </div>
        <main className="max-w-5xl mx-auto px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-gray-200 mt-12 py-6 px-4">
          <div className="max-w-5xl mx-auto text-xs text-gray-400 space-y-1">
            <p>{DISCLAIMERS.dataSource}</p>
            <p>{DISCLAIMERS.taxNotice}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
