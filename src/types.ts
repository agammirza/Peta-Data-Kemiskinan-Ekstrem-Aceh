export type DistrictType = 'Kabupaten' | 'Kota';

export interface AcehDistrict {
  id: string;
  name: string;
  fullName: string; // e.g., "Kabupaten Aceh Barat" or "Kota Banda Aceh"
  type: DistrictType;
  defaultLat: number;
  defaultLng: number;
}

export interface PovertyRecord {
  id: string | number;
  kabupatenKota: string;
  jumlah: number; // Jumlah penduduk miskin ekstrem (Jiwa)
  persentase?: number; // Persentase (%)
  tahun: number;
}

export interface MapViewport {
  center: [number, number];
  zoom: number;
}
