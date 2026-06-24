import React from 'react';
import { ShieldCheck, MapPin, BarChart3, RefreshCw } from 'lucide-react';

interface HeaderProps {
  isFallback: boolean;
  onRefresh: () => void;
  isFetching: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isFallback, onRefresh, isFetching }) => {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-[1000] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo & Application Title */}
          <div className="flex items-start gap-3">
            <div className="bg-blue-600 text-white p-2.5 rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight text-[20px]">
                  AcehData Explorer
                </h1>
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  ● Live Data Stream
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-sans">
                Portal Pemetaan Terpadu & Grafik Perkembangan Penduduk Miskin Ekstrem • Provinsi Aceh
              </p>
            </div>
          </div>

          {/* Connection Status & Trigger Refresh */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${isFallback ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
                <span className="text-xs font-medium text-slate-700">
                  Sumber Data: {isFallback ? 'Cache Lokal (Graceful Offline)' : 'API Provinsi Aceh'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                {isFallback ? 'Koneksi API dibatasi CORS/Offline' : 'Sinkronisasi Real-time Aktif'}
              </p>
            </div>

            <button
              id="refresh-data-btn"
              onClick={onRefresh}
              disabled={isFetching}
              title="Perbarui data dari server Provinsi Aceh"
              className={`p-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-600 transition-colors cursor-pointer text-slate-600 ${isFetching ? 'animate-spin text-blue-600' : ''}`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
