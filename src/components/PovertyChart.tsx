import React, { useState, useMemo } from 'react';
import { PovertyRecord, AcehDistrict } from '../types';
import { BarChart3, TrendingUp, Calendar, ArrowUpDown, HelpCircle } from 'lucide-react';

interface PovertyChartProps {
  data: PovertyRecord[];
  selectedDistrict: AcehDistrict | null;
  onSelectDistrictByName: (name: string) => void;
}

type ChartMode = 'comparison' | 'trend';

export const PovertyChart: React.FC<PovertyChartProps> = ({
  data,
  selectedDistrict,
  onSelectDistrictByName
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('comparison');
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [hoveredBarId, setHoveredBarId] = useState<string | number | null>(null);

  // Available unique years in dataset
  const availableYears = useMemo(() => {
    const years: number[] = Array.from(new Set(data.map(d => d.tahun)));
    return years.sort((a, b) => b - a); // descending: 2023, 2022, 2021
  }, [data]);

  // Poverty data filtered by selected year (for comparison mode)
  const comparisonData = useMemo(() => {
    const yearFiltered = data.filter(d => d.tahun === selectedYear);
    
    // Sort logic
    return yearFiltered.sort((a, b) => {
      return sortOrder === 'desc' ? b.jumlah - a.jumlah : a.jumlah - b.jumlah;
    });
  }, [data, selectedYear, sortOrder]);

  // Max value for scale calculation in comparison mode
  const maxPovertyValue = useMemo(() => {
    if (comparisonData.length === 0) return 1;
    return Math.max(...comparisonData.map(d => d.jumlah));
  }, [comparisonData]);

  // Trend data for overall Aceh or the selected district (for trend mode)
  const trendData = useMemo(() => {
    const targetDistrictName = selectedDistrict ? selectedDistrict.name : null;
    
    if (targetDistrictName) {
      // Return trend data for selected district
      return data
        .filter(d => d.kabupatenKota.toLowerCase().includes(targetDistrictName.toLowerCase()))
        .sort((a, b) => a.tahun - b.tahun);
    } else {
      // Calculate province-wide total trend (sum of all districts per year)
      const yearMap = new Map<number, number>();
      data.forEach(d => {
        const current = yearMap.get(d.tahun) || 0;
        yearMap.set(d.tahun, current + d.jumlah);
      });
      
      return Array.from(yearMap.entries())
        .map(([tahun, jumlah]) => ({
          id: `trend-all-${tahun}`,
          kabupatenKota: 'Seluruh Provinsi Aceh',
          jumlah,
          tahun
        }))
        .sort((a, b) => a.tahun - b.tahun);
    }
  }, [data, selectedDistrict]);

  // Max value for trend plot scale
  const maxTrendValue = useMemo(() => {
    if (trendData.length === 0) return 1;
    return Math.max(...trendData.map(d => d.jumlah)) * 1.1; // 10% padding
  }, [trendData]);

  return (
    <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm h-full flex flex-col justify-between">
      
      {/* Chart Headers & Mode Switcher */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-50 pb-4">
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
              {chartMode === 'comparison' ? (
                <>
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  Komparasi Kemiskinan Ekstrem ({selectedYear})
                </>
              ) : (
                <>
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  Tren Pengurangan: {selectedDistrict ? selectedDistrict.fullName : 'Himpunan Provinsi Aceh'}
                </>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {chartMode === 'comparison' 
                ? 'Klik baris kabupaten untuk memindahkan zoom & marker peta'
                : 'Tinjauan historis tahun 2021 hingga 2023 (jiwa)'}
            </p>
          </div>

          <div className="flex bg-slate-100 p-0.5 rounded-lg self-start">
            <button
              id="chart-mode-comparison"
              onClick={() => setChartMode('comparison')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${chartMode === 'comparison' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Komparasi Wilayah
            </button>
            <button
              id="chart-mode-trend"
              onClick={() => setChartMode('trend')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${chartMode === 'trend' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Tren Perkembangan
            </button>
          </div>
        </div>

        {/* Filters and Controls */}
        {chartMode === 'comparison' && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 mt-4 mb-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            {/* Year Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Tahun:
              </span>
              <div className="flex gap-1">
                {availableYears.map(year => (
                  <button
                    key={year}
                    id={`btn-year-${year}`}
                    onClick={() => setSelectedYear(year)}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${selectedYear === year ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Order Button */}
            <button
              id="btn-toggle-sort"
              onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded text-xs font-semibold text-slate-700 cursor-pointer transition-all"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              Urutkan: {sortOrder === 'desc' ? 'Tertinggi' : 'Terendah'}
            </button>
          </div>
        )}
      </div>

      {/* Main Chart Rendering Area */}
      <div className="flex-1 mt-4">
        {chartMode === 'comparison' ? (
          /* COMPARISON VIEW: Horizontal Bar List */
          <div className="space-y-2.5 h-[340px] overflow-y-auto pr-2 custom-scrollbar">
            {comparisonData.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                <span className="animate-spin text-emerald-600 font-bold mb-2">●</span>
                <p className="text-xs">Memuat data analisis...</p>
              </div>
            ) : (
              comparisonData.map((rec) => {
                const isSelected = selectedDistrict && rec.kabupatenKota.toLowerCase().includes(selectedDistrict.name.toLowerCase());
                const percentWidth = Math.max(2, (rec.jumlah / maxPovertyValue) * 100);
                
                // Color grading based on risk index
                let barBgColor = 'bg-slate-200 group-hover:bg-slate-300';
                let activeBarColor = 'bg-slate-500';

                if (rec.jumlah > 10000) {
                  barBgColor = 'bg-rose-100 group-hover:bg-rose-200';
                  activeBarColor = 'bg-rose-500';
                } else if (rec.jumlah > 4000) {
                  barBgColor = 'bg-amber-100 group-hover:bg-amber-200';
                  activeBarColor = 'bg-amber-500';
                } else {
                  barBgColor = 'bg-emerald-100 group-hover:bg-emerald-200';
                  activeBarColor = 'bg-emerald-500';
                }

                return (
                  <div
                    key={rec.id}
                    id={`bar-container-${rec.id}`}
                    onClick={() => onSelectDistrictByName(rec.kabupatenKota)}
                    className={`group flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-all ${isSelected ? 'bg-blue-50/70 shadow-sm border border-blue-100' : 'hover:bg-slate-50/60 border border-transparent'}`}
                  >
                    {/* Region Label */}
                    <div className="w-[110px] sm:w-[130px] shrink-0 pr-1.5">
                      <span className={`text-xs block truncate ${isSelected ? 'font-bold text-blue-800' : 'font-medium text-slate-700'}`}>
                        {rec.kabupatenKota}
                      </span>
                    </div>

                    {/* Bar Area */}
                    <div className="flex-1 px-1.5">
                      <div className="h-4.5 w-full bg-slate-100 rounded overflow-hidden relative flex items-center">
                        <div
                          style={{ width: `${percentWidth}%` }}
                          className={`h-full rounded-r transition-all duration-500 ${isSelected ? 'bg-blue-600' : activeBarColor}`}
                        />
                        {/* Dynamic percentage tag overlay */}
                        {rec.persentase !== undefined && (
                          <span className="absolute left-2 text-[9px] font-bold text-slate-700 pointer-events-none drop-shadow-white">
                            {rec.persentase}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Value Badge */}
                    <div className="w-[85px] text-right shrink-0">
                      <span className={`text-xs font-mono block ${isSelected ? 'text-blue-700 font-bold' : 'text-slate-600'}`}>
                        {rec.jumlah.toLocaleString('id-ID')}
                        <span className="text-[10px] text-slate-400 font-sans ml-0.5"> jiwa</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* TREND VIEW: Multi-Year Line Chart */
          <div className="h-[340px] flex flex-col justify-between">
            {/* Legend or Title text */}
            <div className="text-center mb-1">
              <span className="text-xs bg-slate-50 border border-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium inline-block">
                Tinjauan wilayah: <strong className="text-slate-800">{selectedDistrict ? selectedDistrict.fullName : 'Seluruh Provinsi Aceh'}</strong>
              </span>
            </div>

            {/* Custom SVG line Chart */}
            <div className="flex-1 relative mt-3 mb-6 bg-slate-50/30 rounded-lg p-2 border border-slate-100 flex items-end justify-center">
              {trendData.length === 0 ? (
                <div className="text-slate-400 text-xs">Data tren tidak tersedia</div>
              ) : (
                <svg viewBox="0 0 500 240" className="w-[92%] h-full overflow-visible">
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((scale, idx) => {
                    const yVal = 20 + scale * 180;
                    const referenceAmount = Math.round(maxTrendValue * (1 - scale));
                    return (
                      <g key={idx} className="opacity-40">
                        <line x1="0" y1={yVal} x2="500" y2={yVal} stroke="#cbd5e1" strokeDasharray="3" strokeWidth="1" />
                        <text x="-5" y={yVal + 3} textAnchor="end" className="fill-slate-400 font-mono text-[9px]">
                          {referenceAmount.toLocaleString('id-ID')}
                        </text>
                      </g>
                    );
                  })}

                  {/* Connecting Line Nodes */}
                  {(() => {
                    const points = trendData.map((d, index) => {
                      const x = 50 + index * 200; // spacing: 50, 250, 450
                      const y = 200 - (d.jumlah / maxTrendValue) * 180; // normalized Y offset
                      return { x, y, ...d };
                    });

                    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

                    return (
                      <>
                        {/* Area shading below line */}
                        <path
                          d={`${linePath} L 450 200 L 50 200 Z`}
                          fill="url(#blue-gradient)"
                          className="opacity-15"
                        />

                        {/* Defs for gradients */}
                        <defs>
                          <linearGradient id="blue-gradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {/* The Stroke trendline */}
                        <path
                          d={linePath}
                          fill="none"
                          stroke="#2563eb"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {/* Point nodes */}
                        {points.map((p, i) => {
                          const isHovered = hoveredBarId === p.id;
                          return (
                            <g
                              key={p.id}
                              onMouseEnter={() => setHoveredBarId(p.id)}
                              onMouseLeave={() => setHoveredBarId(null)}
                              className="cursor-pointer group"
                            >
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={isHovered ? "8" : "6"}
                                className="fill-white stroke-blue-600 transition-all duration-150"
                                strokeWidth="3.5"
                              />
                              
                              {/* Year Text underneath the coordinates */}
                              <text x={p.x} y="225" textAnchor="middle" className="fill-slate-600 font-bold text-xs font-sans">
                                Tahun {p.tahun}
                              </text>

                              {/* Interactive Value Badge */}
                              <g transform={`translate(${p.x}, ${p.y - 18})`}>
                                <rect
                                  x="-45"
                                  y="-20"
                                  width="90"
                                  height="24"
                                  rx="6"
                                  className="fill-slate-800"
                                />
                                <text
                                  x="0"
                                  y="-4"
                                  fill="#ffffff"
                                  textAnchor="middle"
                                  className="font-mono text-[10px] font-bold"
                                >
                                  {p.jumlah.toLocaleString('id-ID')} jiwa
                                </text>
                              </g>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>

            {/* Explanatory trend text block */}
            <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-800">
              <span className="text-base font-bold bg-blue-600 text-white w-4 h-4 rounded-full flex items-center justify-center shrink-0">i</span>
              <div>
                <p className="font-semibold text-blue-900 leading-tight">
                  Tren Pengentasan Kemiskinan di Aceh :
                </p>
                <p className="text-blue-700 text-[11px] leading-relaxed mt-0.5">
                  Grafik menunjukkan tren penurunan angka kemiskinan ekstrem di Provinsi Aceh secara tahun-ke-tahun yang didukung oleh inisiatif pemberdayaan sosial dan stimulus daerah.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
