import { useState, useEffect, useMemo } from 'react';
import { acehDistricts, fallbackPovertyData } from './data';
import { AcehDistrict, PovertyRecord } from './types';
import { Header } from './components/Header';
import { AcehMap } from './components/AcehMap';
import { PovertyChart } from './components/PovertyChart';
import { DataTable } from './components/DataTable';
import { Diagnostics } from './components/Diagnostics';
import { Layers, MapPin, ChevronRight, TrendingDown, Info, Landmark } from 'lucide-react';

export default function App() {
  // Connection states
  const [povertyData, setPovertyData] = useState<PovertyRecord[]>([]);
  const [isDataFallback, setIsDataFallback] = useState<boolean>(true);
  const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Dropdown / Selection states
  const [selectedDistrict, setSelectedDistrict] = useState<AcehDistrict | null>(null);

  // Nominatim geocoder states
  const [resolvedCoordinates, setResolvedCoordinates] = useState<[number, number] | null>(null);
  const [isNominatimLoading, setIsNominatimLoading] = useState<boolean>(false);
  const [nominatimQuery, setNominatimQuery] = useState<string>('');

  // Fetch Extreme Poverty statistics from Aceh Datastore
  const fetchAcehPovertyData = async () => {
    setApiStatus('loading');
    setErrorMessage('');
    try {
      // CKAN datastore search API with limit=1000 to fetch overall district rows for all years
      const response = await fetch(
        'https://data.acehprov.go.id/api/3/action/datastore_search?resource_id=c82cb544-9dd8-40ea-82dc-d11114f91c32&limit=500'
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} - Gagal menghubungi server Satu Data Aceh.`);
      }
      
      const json = await response.json();
      
      if (json.success && json.result && json.result.records) {
        const records = json.result.records;
        
        // Dynamically parse response based on case-insensitive key scanning to avoid CORS/spelling drops
        const parsed: PovertyRecord[] = records.map((rec: any, idx: number) => {
          const keys = Object.keys(rec);
          
          let kabupatenKota = 'Tidak Diketahui';
          let jumlah = 0;
          let persentase = 0;
          let tahun = 2023;

          // Find district name key
          const nameKey = keys.find(k => {
            const low = k.toLowerCase();
            return low === 'kabupaten_kota' || low === 'kabupatenkota' || low === 'nama_kabupaten_kota' || low === 'wilayah' || low.includes('kabupaten') || low.includes('kota');
          });
          if (nameKey) kabupatenKota = rec[nameKey];

          // Find extreme poverty count key
          const countKey = keys.find(k => {
            const low = k.toLowerCase();
            return low.includes('jumlah_penduduk_miskin_ekstrem') || low.includes('miskin_ekstrem') || (low.includes('jumlah') && low.includes('miskin'));
          });
          if (countKey) jumlah = Number(rec[countKey]) || 0;

          // Find percentage key
          const pctKey = keys.find(k => k.toLowerCase().includes('persentase') || k.toLowerCase().includes('persen'));
          if (pctKey) persentase = Number(rec[pctKey]) || 0;

          // Find year key
          const yearKey = keys.find(k => k.toLowerCase().includes('tahun') || k.toLowerCase() === 'year');
          if (yearKey) tahun = Number(rec[yearKey]) || 2023;

          // Standardize spelling to match dropdown keys (removes prefix 'Kab.' or 'Kabupaten' for clean cross-references)
          let cleanName = kabupatenKota;
          cleanName = cleanName.replace(/Kab(\.|\w+)?/gi, '').replace(/Kota/gi, '').trim();

          return {
            id: rec._id || `api-${idx}`,
            kabupatenKota: cleanName,
            jumlah,
            persentase,
            tahun
          };
        });

        if (parsed.length > 0) {
          setPovertyData(parsed);
          setIsDataFallback(false);
          setApiStatus('success');
        } else {
          throw new Error('Format data kosong atau tidak valid.');
        }
      } else {
        throw new Error('Gagal memproses manifest data CKAN.');
      }
    } catch (err: any) {
      console.warn("API Error, memotong koneksi ke cache lokal terintegrasi:", err);
      // Fallback gracefully to detailed offline cache data if blocked by browser CORS policies
      setPovertyData(fallbackPovertyData);
      setIsDataFallback(true);
      setApiStatus('error');
      setErrorMessage(err.message || 'Koneksi CORS ditolak oleh browser');
    }
  };

  // Initial mount load
  useEffect(() => {
    fetchAcehPovertyData();
    // Default select Banda Aceh capital on init to let users play instantly
    const defaultDistrict = acehDistricts.find(d => d.id === 'banda-aceh') || acehDistricts[0];
    handleSelectDistrict(defaultDistrict);
  }, []);

  // Handle dropdown onChange selection
  const handleSelectDistrict = async (district: AcehDistrict) => {
    setSelectedDistrict(district);
    setIsNominatimLoading(true);
    
    // Formulate OSM query
    const searchString = `indonesia, aceh, ${district.name}`;
    setNominatimQuery(searchString);

    try {
      // Nominatim search endpoint
      const encoded = encodeURIComponent(searchString);
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encoded}`;
      
      const res = await fetch(url, {
        headers: {
          'Accept-Language': 'id,en;q=0.9',
          'User-Agent': 'AcehPovertyVisualizer/1.0'
        }
      });

      if (!res.ok) {
        throw new Error(`Nominatim error status: ${res.status}`);
      }

      const rawGeo = await res.json();
      
      if (rawGeo && rawGeo.length > 0) {
        const lat = parseFloat(rawGeo[0].lat);
        const lng = parseFloat(rawGeo[0].lon);
        setResolvedCoordinates([lat, lng]);
      } else {
        // Fallback to internal static coordinate arrays
        setResolvedCoordinates([district.defaultLat, district.defaultLng]);
      }
    } catch (err) {
      console.warn("Nominatim rate limits, flying using accurate pre-cached local coordinates:", err);
      setResolvedCoordinates([district.defaultLat, district.defaultLng]);
    } finally {
      setIsNominatimLoading(false);
    }
  };

  // Click handler from data cards or lines
  const handleSelectDistrictByName = (name: string) => {
    // Normalise name comparison
    const found = acehDistricts.find(d => 
      name.toLowerCase().includes(d.name.toLowerCase()) || 
      d.name.toLowerCase().includes(name.toLowerCase())
    );
    if (found) {
      handleSelectDistrict(found);
    }
  };

  // Calculation KPI points for selected region (Comparing 2021 vs 2023 YoY Reduction)
  const statsSelected = useMemo(() => {
    if (!selectedDistrict) return null;
    
    const matched = povertyData.filter(pd => 
      pd.kabupatenKota.toLowerCase().includes(selectedDistrict.name.toLowerCase()) || 
      selectedDistrict.name.toLowerCase().includes(pd.kabupatenKota.toLowerCase())
    );

    const val2021 = matched.find(m => m.tahun === 2021)?.jumlah || 0;
    const val2022 = matched.find(m => m.tahun === 2022)?.jumlah || 0;
    const val2023 = matched.find(m => m.tahun === 2023)?.jumlah || 0;

    const pct2021 = matched.find(m => m.tahun === 2021)?.persentase || 0;
    const pct2023 = matched.find(m => m.tahun === 2023)?.persentase || 0;

    let decreaseJiwa = 0;
    let decreasePct = 0;
    if (val2021 > 0 && val2023 > 0) {
      decreaseJiwa = val2021 - val2023;
      decreasePct = Number(((val2021 - val2023) / val2021 * 100).toFixed(1));
    }

    return {
      j2021: val2021,
      j2022: val2022,
      j2023: val2023,
      p2021: pct2021,
      p2023: pct2023,
      decreaseJiwa,
      decreasePct
    };
  }, [selectedDistrict, povertyData]);

  // Overall Aceh Province Stats (all years)
  const statsAcehGlobal = useMemo(() => {
    const totalByYear = (year: number) => 
      povertyData
        .filter(pd => pd.tahun === year)
        .reduce((sum, current) => sum + current.jumlah, 0);

    const t21 = totalByYear(2021);
    const t22 = totalByYear(2022);
    const t23 = totalByYear(2023);

    let decreasePctGlobal = 0;
    if (t21 > 0) {
      decreasePctGlobal = Number(((t21 - t23) / t21 * 100).toFixed(1));
    }

    return {
      t2021: t21,
      t2022: t22,
      t2023: t23,
      decreaseGlobal: t21 - t23,
      decreasePctGlobal
    };
  }, [povertyData]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header 
        isFallback={isDataFallback} 
        onRefresh={fetchAcehPovertyData} 
        isFetching={apiStatus === 'loading'} 
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Upper Dashboard Informational Banner */}
        <div className="bg-gradient-to-r rounded-2xl p-5 md:p-6 text-white shadow-md mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)' }}>
          <div className="space-y-1">
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <Landmark className="w-5 h-5 text-blue-200" />
              Socio-Geospasial Kemiskinan Ekstrem Aceh
            </h2>
            <p className="text-xs text-blue-100 max-w-xl font-medium">
              Sinergi data spasial OpenStreetMap dan CKAN Satu Data untuk visualisasi akurat rincian kemiskinan provinsi paling barat Indonesia.
            </p>
          </div>
          
          {/* Aceh Province Highlight Stats */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 md:p-4 border border-white/20 flex flex-col">
            <span className="text-[10px] text-blue-200 font-bold uppercase tracking-wider block">Total Penduduk Miskin Ekstrem Se-Aceh (2023)</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl md:text-2xl font-black font-mono">
                {statsAcehGlobal.t2023.toLocaleString('id-ID')}
              </span>
              <span className="text-xs text-blue-100">jiwa</span>
            </div>
            <span className="text-[10px] text-blue-200 mt-0.5 font-medium flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5 text-blue-200" />
              Turun {statsAcehGlobal.decreasePctGlobal}% sejak 2021
            </span>
          </div>
        </div>

        {/* Bento Grid Split - Panel 1: Controls & Map Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* SIDEBAR COLUMN (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-6 justify-between">
            
            {/* Input Selection Card */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
                <div className="p-1 px-1.5 bg-blue-50 rounded-lg text-blue-600 font-extrabold text-sm">
                  1
                </div>
                <h3 className="font-bold text-slate-800 text-sm">Pilih Kabupaten / Kota</h3>
              </div>

              {/* Selector Label dropdown */}
              <div>
                <label htmlFor="district-select" className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Spesifikasi Wilayah Aceh:
                </label>
                <div className="relative">
                  <select
                    id="district-select"
                    value={selectedDistrict?.id || ''}
                    onChange={(e) => {
                      const matched = acehDistricts.find(d => d.id === e.target.value);
                      if (matched) handleSelectDistrict(matched);
                    }}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 hover:border-blue-500 rounded-lg py-3 px-3 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 appearance-none pr-10"
                  >
                    {acehDistricts.map((dist) => (
                      <option key={dist.id} value={dist.id}>
                        {dist.type === 'Kota' ? 'Kota ' : 'Kab. '}{dist.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <ChevronRight className="w-4 h-4 rotate-90" />
                  </div>
                </div>
              </div>

              {/* Coordinates Diagnostics Feed */}
              {selectedDistrict && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Sektor Wilayah:</span>
                    <span className="font-bold text-slate-700">{selectedDistrict.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium font-mono">Latitude:</span>
                    <span className="font-mono text-slate-700 font-semibold">
                      {resolvedCoordinates ? resolvedCoordinates[0].toFixed(5) : selectedDistrict.defaultLat.toFixed(5)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium font-mono">Longitude:</span>
                    <span className="font-mono text-slate-700 font-semibold">
                      {resolvedCoordinates ? resolvedCoordinates[1].toFixed(5) : selectedDistrict.defaultLng.toFixed(5)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Selected District KPI Cards */}
            {selectedDistrict && statsSelected && (
              <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm space-y-4 flex-1 flex flex-col justify-between">
                <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
                  <div className="p-1 px-1.5 bg-blue-50 rounded-lg text-blue-600 font-extrabold text-sm">
                    2
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm">KPI {selectedDistrict.fullName}</h3>
                </div>

                {/* Progress Indicators */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-center">
                    <span className="text-[9px] text-slate-500 block font-semibold uppercase tracking-wider">Tahun 2021</span>
                    <span className="text-sm font-bold font-mono text-slate-700 block mt-1">
                      {statsSelected.j2021.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[9px] text-slate-400 block font-bold font-mono mt-0.5">{statsSelected.p2021}%</span>
                  </div>
                  <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 text-center">
                    <span className="text-[9px] text-blue-800 block font-bold uppercase tracking-wider">Tahun 2023</span>
                    <span className="text-sm font-bold font-mono text-blue-900 block mt-1">
                      {statsSelected.j2023.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[9px] text-blue-600 block font-bold font-mono mt-0.5">{statsSelected.p2023}%</span>
                  </div>
                </div>

                {/* Overall YoY Reduction Rate */}
                <div className="bg-blue-600 rounded-xl p-3 text-white flex items-center justify-between shadow-md shadow-blue-600/10">
                  <div>
                    <span className="text-[9px] text-blue-200 font-bold uppercase tracking-wider block">YoY Reduction Rate</span>
                    <p className="text-xs text-white leading-tight font-medium mt-0.5">Penurunan Kemiskinan Ekstrem (2021-2023)</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black font-mono block">-{statsSelected.decreasePct}%</span>
                    <span className="text-[9px] text-blue-200 font-semibold italic block">-{statsSelected.decreaseJiwa.toLocaleString('id-ID')} jiwa</span>
                  </div>
                </div>

                {/* Micro tips */}
                <span className="text-[10px] text-slate-400 flex items-start gap-1 p-1 bg-slate-50 rounded">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>Tekan item pada grafik komparasi untuk beralih target analisis regional.</span>
                </span>
              </div>
            )}
            
          </div>

          {/* SPATIAL MAP (8 cols) */}
          <div className="lg:col-span-8">
            <AcehMap 
              districts={acehDistricts}
              selectedDistrict={selectedDistrict}
              onSelectDistrict={handleSelectDistrict}
              resolvedCoordinates={resolvedCoordinates}
              isNominatimLoading={isNominatimLoading}
              povertyData={povertyData}
            />
          </div>

        </div>

        {/* Bento Grid Split - Panel 2: Graphical Analytics & Tabular Data */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 items-stretch">
          
          {/* COMPARATIVE PROGRESS CHART */}
          <div>
            <PovertyChart 
              data={povertyData}
              selectedDistrict={selectedDistrict}
              onSelectDistrictByName={handleSelectDistrictByName}
            />
          </div>

          {/* DETAILED DATA TABLE */}
          <div>
            <DataTable 
              data={povertyData}
              selectedDistrict={selectedDistrict}
              onSelectDistrictByName={handleSelectDistrictByName}
            />
          </div>

        </div>

        {/* CONNECTION & SYSTEM DIAGNOSTICS */}
        <Diagnostics 
          apiStatus={apiStatus}
          geojsonStatus="idle"
          nominatimQuery={nominatimQuery}
          nominatimResolved={resolvedCoordinates}
          errorMessage={errorMessage}
          isFallback={isDataFallback}
        />

      </main>

      {/* Footer credits */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12 text-center text-xs text-slate-400 font-medium">
        <p>© 2026 Integrasi Peta & Statistik Kemiskinan Ekstrem Provinsi Aceh • Terintegrasi OpenStreetMap & Satu Data Aceh</p>
      </footer>
    </div>
  );
}
