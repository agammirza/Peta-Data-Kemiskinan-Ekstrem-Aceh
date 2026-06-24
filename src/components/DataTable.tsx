import React, { useState, useMemo } from 'react';
import { PovertyRecord, AcehDistrict } from '../types';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, HelpCircle, HardDriveDownload } from 'lucide-react';

interface DataTableProps {
  data: PovertyRecord[];
  selectedDistrict: AcehDistrict | null;
  onSelectDistrictByName: (name: string) => void;
}

export const DataTable: React.FC<DataTableProps> = ({
  data,
  selectedDistrict,
  onSelectDistrictByName
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [sortField, setSortField] = useState<'kabupatenKota' | 'jumlah' | 'persentase'>('jumlah');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Filter unique years
  const availableYears = useMemo(() => {
    const years: number[] = Array.from(new Set(data.map(d => d.tahun)));
    return years.sort((a, b) => b - a);
  }, [data]);

  // Handle Sort Change
  const triggerSort = (field: 'kabupatenKota' | 'jumlah' | 'persentase') => {
    if (sortField === field) {
      setSortAsc(p => !p);
    } else {
      setSortField(field);
      setSortAsc(false); // default desc for numbers, asc for text set below
    }
    setCurrentPage(1);
  };

  // Filter and Sort Table Rows
  const sortedAndFilteredRows = useMemo(() => {
    let rows = data.filter(d => d.tahun === selectedYear);

    // Apply Search Term
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      rows = rows.filter(r => r.kabupatenKota.toLowerCase().includes(q));
    }

    // Apply Sorting
    rows.sort((a, b) => {
      let valA: string | number = a[sortField] || 0;
      let valB: string | number = b[sortField] || 0;

      if (sortField === 'kabupatenKota') {
        const textA = String(valA).toLowerCase();
        const textB = String(valB).toLowerCase();
        return sortAsc ? textA.localeCompare(textB) : textB.localeCompare(textA);
      } else {
        const numA = Number(valA);
        const numB = Number(valB);
        return sortAsc ? numA - numB : numB - numA;
      }
    });

    return rows;
  }, [data, selectedYear, searchTerm, sortField, sortAsc]);

  // Pagination slicing
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedAndFilteredRows.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedAndFilteredRows, currentPage]);

  const totalPages = Math.ceil(sortedAndFilteredRows.length / itemsPerPage) || 1;

  // Simulate exporting CSV
  const handleExportCSV = () => {
    const headers = ['No', 'Kabupaten/Kota', 'Tahun', 'Jumlah Miskin Ekstrem (Jiwa)', 'Persentase (%)'];
    const rows = sortedAndFilteredRows.map((r, i) => [
      i + 1,
      r.kabupatenKota,
      r.tahun,
      r.jumlah,
      r.persentase !== undefined ? `${r.persentase}%` : '-'
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Data_Miskin_Ekstrem_Aceh_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm mt-6">
      
      {/* Table Header Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-50 pb-4 mb-4">
        <div>
          <h3 className="font-bold text-slate-800 text-base">
            Tabel Rincian Data Kemiskinan Ekstrem
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Data lengkap kemiskinan ekstrem di 23 kabupaten/kota se-Aceh
          </p>
        </div>

        {/* Year Tabs */}
        <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg self-start md:self-auto">
          {availableYears.map(year => (
            <button
              key={year}
              id={`table-year-${year}`}
              onClick={() => {
                setSelectedYear(year);
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${selectedYear === year ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Tahun {year}
            </button>
          ))}
        </div>
      </div>

      {/* Inputs controls (Search & Download) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between mb-4">
        
        {/* Search input field */}
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            id="table-search-input"
            type="text"
            placeholder="Cari Kabupaten atau Kota..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full text-xs pl-9 pr-4 py-2 border border-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg bg-slate-50/50"
          />
        </div>

        {/* CSV export download */}
        <button
          id="btn-export-csv"
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 bg-slate-800 hover:bg-slate-900 text-xs font-semibold text-white rounded-lg shadow-sm cursor-pointer transition-colors"
        >
          <HardDriveDownload className="w-3.5 h-3.5" />
          Unduh Format CSV
        </button>
      </div>

      {/* Main Responsive Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 font-semibold text-xs border-b border-slate-100">
              <th className="py-3 px-4 w-[60px]">No</th>
              
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => triggerSort('kabupatenKota')}
              >
                <div id="th-name-sort" className="flex items-center gap-1">
                  Kabupaten / Kota <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              
              <th className="py-3 px-4">Tahun</th>
              
              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors text-right"
                onClick={() => triggerSort('jumlah')}
              >
                <div id="th-pop-sort" className="flex items-center justify-end gap-1">
                  Jumlah Miskin (Jiwa) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              <th 
                className="py-3 px-4 cursor-pointer hover:text-slate-800 transition-colors text-right"
                onClick={() => triggerSort('persentase')}
              >
                <div id="th-pct-sort" className="flex items-center justify-end gap-1">
                  Persentase (%) <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-400 font-medium">
                  Tidak ada data yang cocok dengan kueri Anda.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, index) => {
                const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                const isSelected = selectedDistrict && row.kabupatenKota.toLowerCase().includes(selectedDistrict.name.toLowerCase());
                
                return (
                  <tr
                    key={row.id}
                    id={`table-row-${row.id}`}
                    onClick={() => onSelectDistrictByName(row.kabupatenKota)}
                    className={`text-slate-700 text-xs border-b border-slate-50 hover:bg-slate-50/50 cursor-pointer transition-colors ${isSelected ? 'bg-blue-50/40 select-none border-l-2 border-l-blue-600' : ''}`}
                  >
                    <td className="py-3.5 px-4 font-mono text-slate-400">{globalIndex}</td>
                    <td className={`py-3.5 px-4 ${isSelected ? 'font-bold text-blue-800' : 'font-medium'}`}>
                      {row.kabupatenKota}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono">{row.tahun}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-900 font-semibold">
                      {row.jumlah.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-900 font-bold">
                      {row.persentase !== undefined ? `${row.persentase}%` : '-'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-xs">
          <p className="text-slate-500">
            Menampilkan <strong className="text-slate-800">{((currentPage - 1) * itemsPerPage) + 1}</strong> hingga{' '}
            <strong className="text-slate-800">{Math.min(currentPage * itemsPerPage, sortedAndFilteredRows.length)}</strong> dari{' '}
            <strong className="text-slate-800">{sortedAndFilteredRows.length}</strong> Kota/Kabupaten
          </p>

          <div className="flex items-center gap-1">
            <button
              id="table-prev-page"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1 px-2.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-slate-600 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 inline-block align-middle" /> Prev
            </button>
            <span className="px-3 py-1 font-bold bg-slate-50 rounded-lg text-slate-700 border border-slate-100">
              {currentPage} / {totalPages}
            </span>
            <button
              id="table-next-page"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1 px-2.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-slate-600 rounded-lg transition-colors cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4 inline-block align-middle" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
