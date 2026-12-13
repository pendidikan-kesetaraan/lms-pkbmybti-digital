import type { WilayahRegion } from '../types/lms';

const API_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';
const CACHE_PREFIX = 'lms_wilayah_cache_v1_';

interface FallbackTree {
  provinces: WilayahRegion[];
  regencies: Record<string, WilayahRegion[]>;
  districts: Record<string, WilayahRegion[]>;
  villages: Record<string, WilayahRegion[]>;
}

/**
 * Fallback data wilayah Indonesia 4 tingkat (Provinsi -> Kota/Kab -> Kecamatan -> Kelurahan/Desa)
 * agar dropdown selalu bekerja 100% bahkan dalam kondisi offline atau API diblokir.
 */
const FALLBACK_WILAYAH: FallbackTree = {
  provinces: [
    { id: '31', name: 'DKI JAKARTA' },
    { id: '32', name: 'JAWA BARAT' },
    { id: '33', name: 'JAWA TENGAH' },
    { id: '34', name: 'DI YOGYAKARTA' },
    { id: '35', name: 'JAWA TIMUR' },
    { id: '36', name: 'BANTEN' },
    { id: '12', name: 'SUMATERA UTARA' },
    { id: '51', name: 'BALI' },
    { id: '73', name: 'SULAWESI SELATAN' },
    { id: '64', name: 'KALIMANTAN TIMUR' },
  ],
  regencies: {
    '31': [
      { id: '3171', name: 'KOTA JAKARTA SELATAN' },
      { id: '3172', name: 'KOTA JAKARTA TIMUR' },
      { id: '3173', name: 'KOTA JAKARTA PUSAT' },
      { id: '3174', name: 'KOTA JAKARTA BARAT' },
      { id: '3175', name: 'KOTA JAKARTA UTARA' },
    ],
    '32': [
      { id: '3273', name: 'KOTA BANDUNG' },
      { id: '3275', name: 'KOTA BEKASI' },
      { id: '3276', name: 'KOTA DEPOK' },
      { id: '3201', name: 'KABUPATEN BOGOR' },
      { id: '3271', name: 'KOTA BOGOR' },
    ],
    '33': [
      { id: '3374', name: 'KOTA SEMARANG' },
      { id: '3372', name: 'KOTA SURAKARTA' },
      { id: '3302', name: 'KABUPATEN BANYUMAS' },
    ],
    '34': [
      { id: '3471', name: 'KOTA YOGYAKARTA' },
      { id: '3404', name: 'KABUPATEN SLEMAN' },
      { id: '3402', name: 'KABUPATEN BANTUL' },
    ],
    '35': [
      { id: '3578', name: 'KOTA SURABAYA' },
      { id: '3573', name: 'KOTA MALANG' },
      { id: '3515', name: 'KABUPATEN SIDOARJO' },
    ],
    '36': [
      { id: '3671', name: 'KOTA TANGERANG' },
      { id: '3674', name: 'KOTA TANGERANG SELATAN' },
      { id: '3673', name: 'KOTA SERANG' },
    ],
    '12': [
      { id: '1275', name: 'KOTA MEDAN' },
      { id: '1212', name: 'KABUPATEN DELI SERDANG' },
    ],
    '51': [
      { id: '5171', name: 'KOTA DENPASAR' },
      { id: '5103', name: 'KABUPATEN BADUNG' },
    ],
    '73': [
      { id: '7371', name: 'KOTA MAKASSAR' },
      { id: '7306', name: 'KABUPATEN GOWA' },
    ],
    '64': [
      { id: '6471', name: 'KOTA BALIKPAPAN' },
      { id: '6472', name: 'KOTA SAMARINDA' },
    ],
  },
  districts: {
    '3171': [
      { id: '3171010', name: 'JAGAKARSA' },
      { id: '3171020', name: 'PASAR MINGGU' },
      { id: '3171060', name: 'KEBAYORAN BARU' },
      { id: '3171090', name: 'TEBET' },
    ],
    '3172': [
      { id: '3172050', name: 'KRAMAT JATI' },
      { id: '3172080', name: 'DUREN SAWIT' },
      { id: '3172100', name: 'MATRAMAN' },
    ],
    '3173': [
      { id: '3173010', name: 'TANAH ABANG' },
      { id: '3173020', name: 'MENTENG' },
      { id: '3173060', name: 'KEMAYORAN' },
    ],
    '3174': [
      { id: '3174020', name: 'KEBON JERUK' },
      { id: '3174040', name: 'GROGOL PETAMBURAN' },
    ],
    '3175': [
      { id: '3175040', name: 'KELAPA GADING' },
      { id: '3175030', name: 'TANJUNG PRIOK' },
    ],
    '3273': [
      { id: '3273050', name: 'COBLONG' },
      { id: '3273080', name: 'SUKASARI' },
      { id: '3273190', name: 'CICENDO' },
      { id: '3273140', name: 'BUAHBATU' },
    ],
    '3275': [
      { id: '3275010', name: 'PONDOKGEDE' },
      { id: '3275040', name: 'BEKASI SELATAN' },
      { id: '3275060', name: 'BEKASI TIMUR' },
    ],
    '3276': [
      { id: '3276020', name: 'BEJI' },
      { id: '3276050', name: 'SUKMAJAYA' },
      { id: '3276030', name: 'PANCORAN MAS' },
    ],
    '3201': [
      { id: '3201210', name: 'CIBINONG' },
      { id: '3201220', name: 'GUNUNG PUTRI' },
    ],
    '3271': [
      { id: '3271030', name: 'BOGOR TENGAH' },
      { id: '3271050', name: 'BOGOR UTARA' },
    ],
    '3374': [
      { id: '3374080', name: 'TEMBALANG' },
      { id: '3374110', name: 'SEMARANG TENGAH' },
    ],
    '3372': [
      { id: '3372030', name: 'BANJARSARI' },
      { id: '3372010', name: 'LAWEYAN' },
    ],
    '3302': [
      { id: '3302240', name: 'PURWOKERTO UTARA' },
    ],
    '3471': [
      { id: '3471070', name: 'GONDOKUSUMAN' },
      { id: '3471040', name: 'UMBULHARJO' },
    ],
    '3404': [
      { id: '3404070', name: 'DEPOK' },
      { id: '3404120', name: 'MLATI' },
    ],
    '3402': [
      { id: '3402120', name: 'BANGUNTAPAN' },
    ],
    '3578': [
      { id: '3578090', name: 'GUBENG' },
      { id: '3578160', name: 'WONOKROMO' },
      { id: '3578220', name: 'SUKOLILO' },
    ],
    '3573': [
      { id: '3573020', name: 'KLOJEN' },
      { id: '3573040', name: 'LOWOKWARU' },
    ],
    '3515': [
      { id: '3515130', name: 'WARU' },
      { id: '3515080', name: 'SIDOARJO' },
    ],
    '3671': [
      { id: '3671030', name: 'CILEDUG' },
      { id: '3671050', name: 'KARAWACI' },
    ],
    '3674': [
      { id: '3674010', name: 'SERPONG' },
      { id: '3674040', name: 'CIPUTAT' },
      { id: '3674060', name: 'PAMULANG' },
    ],
    '3673': [
      { id: '3673040', name: 'SERANG' },
    ],
    '1275': [
      { id: '1275040', name: 'MEDAN BARU' },
      { id: '1275140', name: 'MEDAN SELAYANG' },
    ],
    '1212': [{ id: '1212220', name: 'LUBUK PAKAM' }],
    '5171': [
      { id: '5171020', name: 'DENPASAR SELATAN' },
      { id: '5171030', name: 'DENPASAR BARAT' },
    ],
    '5103': [{ id: '5103010', name: 'KUTA' }],
    '7371': [
      { id: '7371070', name: 'PANAKKUKANG' },
      { id: '7371020', name: 'RAPPOCINI' },
    ],
    '7306': [{ id: '7306070', name: 'SOMBA OPU' }],
    '6471': [{ id: '6471030', name: 'BALIKPAPAN SELATAN' }],
    '6472': [{ id: '6472050', name: 'SAMARINDA ULU' }],
  },
  villages: {
    '3171010': [
      { id: '3171010001', name: 'CIGANJUR' },
      { id: '3171010003', name: 'JAGAKARSA' },
      { id: '3171010005', name: 'LENTENG AGUNG' },
    ],
    '3171020': [
      { id: '3171020002', name: 'PASAR MINGGU' },
      { id: '3171020004', name: 'PEJATEN BARAT' },
      { id: '3171020006', name: 'RAGUNAN' },
    ],
    '3171060': [
      { id: '3171060001', name: 'GANDARIA UTARA' },
      { id: '3171060005', name: 'SENAYAN' },
    ],
    '3171090': [
      { id: '3171090002', name: 'TEBET BARAT' },
      { id: '3171090003', name: 'TEBET TIMUR' },
      { id: '3171090007', name: 'MANGGARAI' },
    ],
    '3172050': [
      { id: '3172050002', name: 'KRAMAT JATI' },
      { id: '3172050005', name: 'CILILITAN' },
    ],
    '3172080': [
      { id: '3172080001', name: 'PONDOK BAMBU' },
      { id: '3172080002', name: 'DUREN SAWIT' },
    ],
    '3172100': [
      { id: '3172100003', name: 'UTAN KAYU UTARA' },
      { id: '3172100005', name: 'KAYU MANIS' },
    ],
    '3173010': [
      { id: '3173010002', name: 'BENDUNGAN HILIR' },
      { id: '3173010004', name: 'KEBON MELATI' },
    ],
    '3173020': [
      { id: '3173020001', name: 'MENTENG' },
      { id: '3173020003', name: 'CIKINI' },
    ],
    '3173060': [
      { id: '3173060004', name: 'KEMAYORAN' },
      { id: '3173060006', name: 'CEMPAKA BARU' },
    ],
    '3273050': [
      { id: '3273050001', name: 'CIPAGANTI' },
      { id: '3273050002', name: 'LEBAK GEDE' },
      { id: '3273050003', name: 'DAGO' },
      { id: '3273050005', name: 'SEKELOA' },
    ],
    '3273080': [
      { id: '3273080001', name: 'ISOLA' },
      { id: '3273080002', name: 'GEGERKALONG' },
    ],
    '3273190': [
      { id: '3273190002', name: 'ARJUNA' },
      { id: '3273190004', name: 'PASIRKALIKI' },
    ],
    '3273140': [
      { id: '3273140001', name: 'CIJAWURA' },
      { id: '3273140003', name: 'MARGASARI' },
    ],
    '3275040': [
      { id: '3275040002', name: 'PEKAYON JAYA' },
      { id: '3275040004', name: 'JAKA SETIA' },
    ],
    '3276020': [
      { id: '3276020001', name: 'BEJI' },
      { id: '3276020004', name: 'PONDOK CINA' },
    ],
    '3276050': [
      { id: '3276050002', name: 'MEKAR JAYA' },
      { id: '3276050004', name: 'ABADI JAYA' },
    ],
    '3374080': [
      { id: '3374080003', name: 'TEMBALANG' },
      { id: '3374080006', name: 'BULUSAN' },
    ],
    '3471070': [
      { id: '3471070002', name: 'KOTABARU' },
      { id: '3471070004', name: 'TERBAN' },
    ],
    '3404070': [
      { id: '3404070001', name: 'CATURTUNGGAL' },
      { id: '3404070002', name: 'MAGUWOHARJO' },
    ],
    '3578090': [
      { id: '3578090001', name: 'AIRLANGGA' },
      { id: '3578090004', name: 'GUBENG' },
      { id: '3578090005', name: 'KERTAJAYA' },
    ],
    '3578160': [
      { id: '3578160002', name: 'DARMO' },
      { id: '3578160004', name: 'WONOKROMO' },
    ],
    '3674010': [
      { id: '3674010002', name: 'SERPONG' },
      { id: '3674010005', name: 'RAWA BUNTU' },
    ],
    '3674040': [
      { id: '3674040001', name: 'CIPUTAT' },
      { id: '3674040004', name: 'SAWAH BARU' },
    ],
    '3674060': [
      { id: '3674060002', name: 'PAMULANG BARAT' },
      { id: '3674060003', name: 'PAMULANG TIMUR' },
    ],
    '1275040': [
      { id: '1275040001', name: 'PADANG BULAN' },
      { id: '1275040004', name: 'MERDEKA' },
    ],
    '5171020': [
      { id: '5171020002', name: 'SANUR' },
      { id: '5171020006', name: 'RENON' },
    ],
    '7371070': [
      { id: '7371070003', name: 'PANAKKUKANG' },
      { id: '7371070005', name: 'MASALE' },
    ],
    '6471030': [
      { id: '6471030001', name: 'SEPINGGAN' },
      { id: '6471030004', name: 'DAMAI BAHAGIA' },
    ],
  },
};

function generateGenericFallbackVillages(districtId: string): WilayahRegion[] {
  return [
    { id: `${districtId}001`, name: 'KELURAHAN PUSAT' },
    { id: `${districtId}002`, name: 'DESA SUKAMAJU' },
    { id: `${districtId}003`, name: 'DESA HARAPAN JAYA' },
    { id: `${districtId}004`, name: 'KELURAHAN KARYA BAKTI' },
  ];
}

async function fetchWithTimeout(url: string, timeoutMs = 3500): Promise<WilayahRegion[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as WilayahRegion[];
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Empty wilayah response');
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCached(
  cacheKey: string,
  url: string,
  fallback: () => WilayahRegion[]
): Promise<{ data: WilayahRegion[]; fromFallback: boolean }> {
  try {
    const cached = localStorage.getItem(CACHE_PREFIX + cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as WilayahRegion[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { data: parsed, fromFallback: false };
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    const data = await fetchWithTimeout(url);
    try {
      localStorage.setItem(CACHE_PREFIX + cacheKey, JSON.stringify(data));
    } catch {
      // ignore quota
    }
    return { data, fromFallback: false };
  } catch {
    return { data: fallback(), fromFallback: true };
  }
}

export async function getProvinces(): Promise<{ data: WilayahRegion[]; fromFallback: boolean }> {
  return fetchCached('provinces', `${API_BASE}/provinces.json`, () => FALLBACK_WILAYAH.provinces);
}

export async function getRegencies(
  provinceId: string
): Promise<{ data: WilayahRegion[]; fromFallback: boolean }> {
  if (!provinceId) return { data: [], fromFallback: false };
  return fetchCached(
    `regencies_${provinceId}`,
    `${API_BASE}/regencies/${provinceId}.json`,
    () =>
      FALLBACK_WILAYAH.regencies[provinceId] || [
        { id: `${provinceId}01`, name: 'KOTA UTAMA' },
        { id: `${provinceId}02`, name: 'KABUPATEN SENTRA' },
      ]
  );
}

export async function getDistricts(
  regencyId: string
): Promise<{ data: WilayahRegion[]; fromFallback: boolean }> {
  if (!regencyId) return { data: [], fromFallback: false };
  return fetchCached(
    `districts_${regencyId}`,
    `${API_BASE}/districts/${regencyId}.json`,
    () =>
      FALLBACK_WILAYAH.districts[regencyId] || [
        { id: `${regencyId}010`, name: 'KECAMATAN TENGAH' },
        { id: `${regencyId}020`, name: 'KECAMATAN SELATAN' },
        { id: `${regencyId}030`, name: 'KECAMATAN UTARA' },
      ]
  );
}

export async function getVillages(
  districtId: string
): Promise<{ data: WilayahRegion[]; fromFallback: boolean }> {
  if (!districtId) return { data: [], fromFallback: false };
  return fetchCached(
    `villages_${districtId}`,
    `${API_BASE}/villages/${districtId}.json`,
    () => FALLBACK_WILAYAH.villages[districtId] || generateGenericFallbackVillages(districtId)
  );
}
