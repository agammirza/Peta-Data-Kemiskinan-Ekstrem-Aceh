import React from 'react';
import { Network, CircleCheck, AlertTriangle, HelpCircle, HardDriveDownload } from 'lucide-react';

interface DiagnosticsProps {
  apiStatus: 'idle' | 'loading' | 'success' | 'error';
  geojsonStatus: 'idle' | 'loading' | 'success' | 'error';
  nominatimQuery: string;
  nominatimResolved: [number, number] | null;
  errorMessage: string;
  isFallback: boolean;
}

export const Diagnostics: React.FC<DiagnosticsProps> = ({
  apiStatus,
  nominatimQuery,
  nominatimResolved,
  errorMessage,
  isFallback
}) => {
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm mt-6">
      <div className="flex items-center gap-2 mb-3 border-b border-slate-100 pb-2.5">
        <Network className="w-5 h-5 text-slate-500" />
        <h3 className="text-sm font-semibold text-slate-800">API & Parameter Diagnostik</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
        {/* Dataset API Status */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider mb-1">
              API Portal Aceh (Datastore)
            </span>
            <span className="text-slate-800 font-semibold block break-all text-[11px]">
              ID: c82cb544-9dd8-40ea-82dc...
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-slate-500">Status Call:</span>
            {apiStatus === 'loading' && (
              <span className="text-sky-600 font-medium flex items-center gap-1">
                <span className="inline-block w-20 h-1 bg-slate-200 overflow-hidden relative rounded-full">
                  <span className="absolute inset-0 bg-sky-500 animate-[pulse_1s_infinite]" />
                </span>
                MEMUAT
              </span>
            )}
            {apiStatus === 'success' && !isFallback && (
              <span className="text-emerald-600 font-medium flex items-center gap-1 bg-emerald-50 px-1.5 py-0.5 rounded">
                <CircleCheck className="w-3.5 h-3.5" /> AKTIF
              </span>
            )}
            {(apiStatus === 'error' || isFallback) && (
              <span className="text-amber-600 font-medium flex items-center gap-1 bg-amber-50 px-1.5 py-0.5 rounded" title={errorMessage || 'CORS Policy Block'}>
                <AlertTriangle className="w-3.5 h-3.5" /> CACHED
              </span>
            )}
          </div>
        </div>

        {/* Nominatim API Status */}
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider mb-1">
              OSM Nominatim Geocoder
            </span>
            <span className="text-slate-600 block text-[11px] truncate">
              Query: {nominatimQuery || 'Menunggu pilihan...'}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-slate-500">Resolusi Lat/Lng:</span>
            {nominatimResolved ? (
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                [{nominatimResolved[0].toFixed(4)}, {nominatimResolved[1].toFixed(4)}]
              </span>
            ) : (
              <span className="text-slate-400">Belum dipanggil</span>
            )}
          </div>
        </div>

        {/* Client Fallback / CORS guide */}
        <div className="md:col-span-2 lg:col-span-1 bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider mb-1">
              Catatan Integrasi Preview
            </span>
            <p className="text-slate-500 font-sans tracking-tight text-[10px] leading-relaxed">
              API Kabupaten Aceh menggunakan format data CKAN. Jika terdapat batasan keamanan CORS di browser Anda, dashboard akan memuat Cache Lokal yang terintegrasi penuh.
            </p>
          </div>
          <p className="mt-2 text-slate-400 text-[9px] flex items-center gap-1 font-sans">
            <HelpCircle className="w-3 h-3 text-slate-400" /> Web Leaflet menggunakan tatanan koordinat WGS84.
          </p>
        </div>
      </div>
    </div>
  );
};
