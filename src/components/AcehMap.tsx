import React, { useEffect, useRef } from 'react';
import { AcehDistrict, PovertyRecord } from '../types';
import { MapPin, Navigation, Eye, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface AcehMapProps {
  districts: AcehDistrict[];
  selectedDistrict: AcehDistrict | null;
  onSelectDistrict: (district: AcehDistrict) => void;
  resolvedCoordinates: [number, number] | null;
  isNominatimLoading: boolean;
  povertyData: PovertyRecord[];
}

export const AcehMap: React.FC<AcehMapProps> = ({
  districts,
  selectedDistrict,
  onSelectDistrict,
  resolvedCoordinates,
  isNominatimLoading,
  povertyData
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const localCirclesLayerRef = useRef<any>(null);

  // Initialize Map
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapContainerRef.current) return;

    // Center coordinates for Aceh province
    const initialCenter: [number, number] = [4.15, 96.6];
    const initialZoom = 7.3;

    // Create Leaflet instance
    mapRef.current = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false, // Customized controls positioned independently
      maxBounds: [
        [0.5, 93.0], // Southwest boundary
        [7.0, 99.5]  // Northeast boundary
      ]
    });

    // Elegant Light Gray map tiles (CARTO Voyager or OSM)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_labels_under/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(mapRef.current);

    // Initial layers
    localCirclesLayerRef.current = L.layerGroup().addTo(mapRef.current);
    markersLayerRef.current = L.layerGroup().addTo(mapRef.current);

    // Render interactive circles/polygons for all 23 districts in Aceh
    districts.forEach(dist => {
      // Find latest poverty statistics (2023) if available
      const stats = povertyData.find(pd => pd.kabupatenKota.toLowerCase().includes(dist.name.toLowerCase()) && pd.tahun === 2023);
      const countLabel = stats ? `${stats.jumlah.toLocaleString('id-ID')} jiwa` : 'No data';

      // Circle sizing depending on poverty volume
      const radius = stats ? Math.max(4000, Math.sqrt(stats.jumlah) * 150) : 6000;
      
      let strokeColor = '#10b981'; // Emerald
      let fillColor = '#34d399';
      if (stats && stats.jumlah > 10000) {
        strokeColor = '#e11d48'; // Rose
        fillColor = '#fb7185';
      } else if (stats && stats.jumlah > 4000) {
        strokeColor = '#d97706'; // Amber
        fillColor = '#fbbf24';
      }

      const dotCircle = L.circle([dist.defaultLat, dist.defaultLng], {
        color: strokeColor,
        fillColor: fillColor,
        fillOpacity: 0.35,
        weight: 1.5,
        radius: radius
      });

      // Bind dynamic info popup and mouse interactivity
      dotCircle.bindPopup(`
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11px; width: 140px;">
          <h5 style="margin: 0 0 2px 0; font-weight: 700; color: #0f172a; font-size: 12px;">${dist.fullName}</h5>
          <span style="font-size: 9px; text-transform: uppercase; font-weight: 800; background-color: #f1f5f9; padding: 1px 4px; border-radius: 3px; color: #64748b;">${dist.type}</span>
          <div style="margin-top: 6px; border-top: 1px solid #f1f5f9; padding-top: 5px;">
            <span style="color: #64748b; font-size: 10px;">Miskin Ekstrem (2023):</span>
            <div style="font-size: 13px; font-weight: 800; color: ${strokeColor};">${countLabel}</div>
          </div>
          <button id="map-select-${dist.id}" style="width: 100%; margin-top: 6px; background-color: #0f172a; color: #ffffff; border: none; padding: 4px; font-size: 10px; font-weight: 600; border-radius: 4px; cursor: pointer;">
            Pilih Kabupaten
          </button>
        </div>
      `);

      dotCircle.on('popupopen', () => {
        // Allow selection on button click inside Leaflet popup container
        const btn = document.getElementById(`map-select-${dist.id}`);
        if (btn) {
          btn.onclick = () => {
            onSelectDistrict(dist);
            mapRef.current.closePopup();
          };
        }
      });

      dotCircle.addTo(localCirclesLayerRef.current);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [districts, povertyData]);

  // Handle flyTo when selectedDistrict changes (via parent dropdown)
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapRef.current) return;

    if (selectedDistrict) {
      const lat = resolvedCoordinates ? resolvedCoordinates[0] : selectedDistrict.defaultLat;
      const lng = resolvedCoordinates ? resolvedCoordinates[1] : selectedDistrict.defaultLng;

      // 1. Zoom and fly camera
      mapRef.current.flyTo([lat, lng], 10.5, {
        duration: 1.5,
        easeLinearity: 0.25
      });

      // 2. Drop pin at precise coordinates
      markersLayerRef.current.clearLayers();

      const customIcon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
      });

      // Find Year 2023 Stats for marker tooltip
      const stats = povertyData.find(pd => pd.kabupatenKota.toLowerCase().includes(selectedDistrict.name.toLowerCase()) && pd.tahun === 2023);
      const countLabel = stats ? `${stats.jumlah.toLocaleString('id-ID')} Jiwa` : '-';

      const pinMarker = L.marker([lat, lng], { icon: customIcon })
        .bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11px; padding: 2px;">
            <h4 style="margin: 0; font-weight: 700; color: #2563eb; font-size: 13px;">${selectedDistrict.fullName}</h4>
            <div style="color: #64748b; font-size: 10px; margin-top: 2px;">Terpilih dari Dropdown</div>
            <div style="margin-top: 6px; border-top: 1px dotted #cbd5e1; padding-top: 4px; font-weight: 600;">
              Miskin Ekstrem (2023): <span style="font-weight: 800; color: #0f172a;">${countLabel}</span>
            </div>
            <div style="font-family: monospace; font-size: 9px; color: #94a3b8; margin-top: 4px;">
              Lat: ${lat.toFixed(5)} • Lng: ${lng.toFixed(5)}
            </div>
          </div>
        `)
        .addTo(markersLayerRef.current);

      // Open popup with brief delay after motion completes
      setTimeout(() => {
        if (mapRef.current && selectedDistrict) {
          pinMarker.openPopup();
        }
      }, 1400);

    } else {
      // Clear pins if nothing selected
      markersLayerRef.current.clearLayers();
    }
  }, [selectedDistrict, resolvedCoordinates, povertyData]);

  // Helper Controls
  const handleResetZoom = () => {
    if (mapRef.current) {
      mapRef.current.setView([4.15, 96.6], 7.3);
      markersLayerRef.current.clearLayers();
    }
  };

  const handleZoomIn = () => {
    if (mapRef.current) mapRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapRef.current) mapRef.current.zoomOut();
  };

  return (
    <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col h-[400px] lg:h-full justify-between">
      
      {/* Map Sub-Header */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div className="flex items-center gap-1.5">
          <MapPin className="text-blue-600 w-4.5 h-4.5" />
          <h3 className="font-bold text-slate-800 text-sm">Peta Geospasial Wilayah Aceh</h3>
        </div>
        
        {isNominatimLoading && (
          <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-mono font-bold animate-pulse flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 bg-sky-600 rounded-full animate-bounce" />
            MENCOCOKKAN GEO-NOMINATIM...
          </span>
        )}
      </div>

      {/* Actual Map Container */}
      <div className="flex-1 relative w-full rounded-lg overflow-hidden border border-slate-100 bg-slate-100">
        <div 
          id="aceh-map" 
          ref={mapContainerRef} 
          className="w-full h-full z-10" 
        />

        {/* Floating Custom Scale and Navigation Overlay */}
        <div className="absolute right-3 top-3 z-[400] flex flex-col gap-1.5">
          <button
            id="map-zoom-in"
            onClick={handleZoomIn}
            title="Perdekat peta"
            className="p-1 px-[7px] bg-white border border-slate-200 text-slate-700 hover:text-black font-extrabold text-sm rounded shadow-sm hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            id="map-zoom-out"
            onClick={handleZoomOut}
            title="Perjauh peta"
            className="p-1 px-[7px] bg-white border border-slate-200 text-slate-700 hover:text-black font-extrabold text-sm rounded shadow-sm hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            id="map-reset-view"
            onClick={handleResetZoom}
            title="Ulangi posisi default"
            className="p-1 px-[7px] bg-white border border-blue-100 text-blue-700 hover:bg-blue-50 rounded shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Legend overlays */}
        <div className="absolute left-3 bottom-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-100 px-2.5 py-1.5 rounded-lg shadow-sm text-[10px] font-sans flex flex-col gap-1">
          <span className="font-bold text-slate-800 border-b border-slate-100 pb-0.5 mb-0.5 uppercase tracking-wider text-[9px]">Indeks Miskin (2023)</span>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500 border border-rose-600" />
            <span className="text-slate-600 font-medium">&gt; 10.000 jiwa (Tinggi)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500 border border-amber-600" />
            <span className="text-slate-600 font-medium">4.000 - 10.000 jiwa (Sedang)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 border border-emerald-600" />
            <span className="text-slate-600 font-medium">&lt; 4.000 jiwa (Rendah)</span>
          </div>
        </div>
      </div>

    </div>
  );
};
