(() => {
  const URL_PARAMS = new URLSearchParams(window.location.search);
  const IS_DEMO_MODE = URL_PARAMS.get('demo') === '1';
  const PARAM_SALON = (URL_PARAMS.get('salon') || '').trim();
  const PARAM_TEL = (URL_PARAMS.get('tel') || '').trim();
  const PARAM_NAME = (URL_PARAMS.get('ad') || '').trim();
  const PARAM_KATEGORILER = (URL_PARAMS.get('kategoriler') || '').trim();
  const PARAM_KATEGORI = (URL_PARAMS.get('kategori') || '').trim().toLowerCase();
  const PARAM_DURUM = (URL_PARAMS.get('durum') || '').trim().toLowerCase();

  const CATEGORY_META = {
    erkek: { label: 'Erkek', heading: 'Erkek Kuaförü' },
    bayan: { label: 'Bayan', heading: 'Bayan Kuaförü' },
  };

  function normalizeCategory(val) {
    const clean = String(val || '').trim().toLowerCase();
    if (clean === 'bayan') return 'bayan';
    if (clean === 'ikisi') return 'ikisi';
    return 'erkek';
  }

  function normalizeActiveCategories(list) {
    const raw = Array.isArray(list)
      ? list
      : String(list || '').split(',').map((s) => s.trim()).filter(Boolean);
    const seen = new Set();
    raw.forEach((item) => {
      const clean = String(item || '').trim().toLowerCase();
      if (clean === 'erkek' || clean === 'bayan') {
        seen.add(clean);
      }
    });
    return seen.size > 0 ? Array.from(seen) : ['erkek'];
  }

  const SALON_SLUGS = {
    frutti: 'frutti_kuafor',
    frutti_kuafor: 'frutti_kuafor',
  };
  const PATH_SEGMENTS = window.location.pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  const PATH_SEGMENT = (PATH_SEGMENTS[0] || '').toLowerCase();
  const PATH_SALON = PATH_SEGMENT && !PATH_SEGMENT.includes('.')
    ? (SALON_SLUGS[PATH_SEGMENT] || PATH_SEGMENT)
    : '';
  const RAW_PATH_KOD = (PATH_SEGMENTS[1] || '').toLowerCase();
  const PARAM_KOD = (URL_PARAMS.get('kod') || (/^[a-f0-9]{8,32}$/.test(RAW_PATH_KOD) ? RAW_PATH_KOD : '')).trim().toLowerCase();

  const CONFIG = {
    // ?demo=1 ile açıldığında (video stüdyosu) veritabanına dokunmadan demo modunda çalışır.
    API_BASE_URL: IS_DEMO_MODE ? '' : 'https://n8n.metinruzgar.com/webhook',
    ISLETME_ID: PARAM_SALON || PATH_SALON || 'frutti_kuafor',
    WHATSAPP_NUMBER: '905397851188',
  };

  const DEFAULT_SALON = {
    isletme_id: 'frutti_kuafor',
    isletme_adi: 'FRUTTİ KUAFÖR',
    adres: 'Çalışma saatleri • Pzt–Cmt 09:00 – 19:00',
    aktif_kategoriler: ['erkek', 'bayan'],
    konum_lat: 40.7654,
    konum_lng: 29.9408,
    konum_adres: 'İzmit Merkez, Kocaeli',
    acilis_saat: 9,
    kapanis_saat: 19,
  };

  const DEFAULT_SERVICES = [
    { hizmet_id: 'sac_tirasi', hizmet_adi: 'Saç Kesimi', sure_dakika: 45, fiyat_tl: 400, kategori: 'erkek' },
    { hizmet_id: 'sakal_tirasi', hizmet_adi: 'Sakal Tıraşı', sure_dakika: 30, fiyat_tl: 300, kategori: 'erkek' },
    { hizmet_id: 'sac_sakal', hizmet_adi: 'Saç / Sakal Kesimi', sure_dakika: 60, fiyat_tl: 700, kategori: 'erkek' },
    { hizmet_id: 'yikama_fon', hizmet_adi: 'Yıkama / Fön', sure_dakika: 30, fiyat_tl: 250, kategori: 'erkek' },
    { hizmet_id: 'sac_sakal_maske', hizmet_adi: 'Saç / Sakal / Maske', sure_dakika: 90, fiyat_tl: 1000, kategori: 'erkek' },
    { hizmet_id: 'damat_paketi', hizmet_adi: 'Damat Tıraşı', sure_dakika: 120, fiyat_tl: 3000, kategori: 'erkek' },
    { hizmet_id: 'vip_paketi', hizmet_adi: 'VIP Bakım Paketi', sure_dakika: 180, fiyat_tl: 3500, kategori: 'erkek' },
    { hizmet_id: 'bayan_sac_kesim', hizmet_adi: 'Saç Kesimi / Yıkama', sure_dakika: 45, fiyat_tl: 1000, kategori: 'bayan' },
    { hizmet_id: 'bayan_fon', hizmet_adi: 'Fön / Şekillendirme', sure_dakika: 30, fiyat_tl: 500, kategori: 'bayan' },
    { hizmet_id: 'bayan_dip_boya', hizmet_adi: 'Dip Boya', sure_dakika: 90, fiyat_tl: 1500, kategori: 'bayan' },
    { hizmet_id: 'bayan_komple_boya', hizmet_adi: 'Komple Boya', sure_dakika: 120, fiyat_tl: 2000, kategori: 'bayan' },
    { hizmet_id: 'bayan_ombre_balyaj', hizmet_adi: 'Ombre / Balyaj', sure_dakika: 180, fiyat_tl: 10000, kategori: 'bayan' },
    { hizmet_id: 'bayan_keratin_bakim', hizmet_adi: 'Keratin / Saç Bakımı', sure_dakika: 90, fiyat_tl: 4000, kategori: 'bayan' },
    { hizmet_id: 'bayan_gelin_basi', hizmet_adi: 'Gelin Saçı / Makyaj', sure_dakika: 180, fiyat_tl: 15000, kategori: 'bayan' },
  ];

  const SERVICE_BG_ICONS = {
    sac_tirasi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 28 C15 17 20 9 33 9 C42 9 49 13 50 20 C50.5 23 49 26 47.5 28 C46 23 42 20 35 20 C27 20 21 22 18 28 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 16 C29 12.5 39 12.5 45 16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M25 19.5 C31 17 38 17 43 19.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M18 28 L18 35 C18 44.5 24 53 32 54.5 C40 53 46 44.5 46 35 L46 28" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 31 C15 31 14.5 34 15.5 37 C16 38.5 17 39.5 18 39.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M46 31 C49 31 49.5 34 48.5 37 C48 38.5 47 39.5 46 39.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M23 30.5 C25 29.3 27.5 29.3 29.5 30.5 M34.5 30.5 C36.5 29.3 39 29.3 41 30.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="26.2" cy="34.2" r="1.7" fill="currentColor"/><circle cx="37.8" cy="34.2" r="1.7" fill="currentColor"/><path d="M32 33 L32 39.5 C32 40.5 33.2 40.8 34 40.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.5 45 C29.5 46.8 34.5 46.8 36.5 45" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    sakal_tirasi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 33 L18 24 C18 14.5 24 9.5 32 9.5 C40 9.5 46 14.5 46 24 L46 33" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23.5 16 C25.5 13.5 28.5 12.5 31.5 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/><path d="M18 27 C15 27 14.5 30 15.5 33 C16 34.5 17 35.5 18 35.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M46 27 C49 27 49.5 30 48.5 33 C48 34.5 47 35.5 46 35.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M23 25.5 C25 24.5 27.5 24.5 29.5 25.5 M34.5 25.5 C36.5 24.5 39 24.5 41 25.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="26.2" cy="29.2" r="1.6" fill="currentColor"/><circle cx="37.8" cy="29.2" r="1.6" fill="currentColor"/><path d="M32 29 L32 34" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M17.5 32 C17 44 22.5 54.5 32 56 C41.5 54.5 47 44 46.5 32 L43.5 32 C42.5 37.5 39.5 40 36 39 C34 38.5 33 37.2 32 37.2 C31 37.2 30 38.5 28 39 C24.5 40 21.5 37.5 20.5 32 Z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M23.5 40.5 C26 37 29.5 37 32 39 C34.5 37 38 37 40.5 40.5 C38 42.8 34.5 42 32 40.6 C29.5 42 26 42.8 23.5 40.5 Z" fill="currentColor" fill-opacity="0.52" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M28.5 44.5 C30.5 45.8 33.5 45.8 35.5 44.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    sac_sakal: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 26 C15 16 21 9 32 9 C42 9 49 14 49 23 C49 26 48 28 46 30 L44 23 C41 19 36 18 31 18 C25 18 21 20 19 25 L17 30 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 33 C18 45 23 55 32 56 C41 55 46 45 46 33 L43 33 C42 38 39 40 36 39 C34 38.5 33 37.5 32 37.5 C31 37.5 30 38.5 28 39 C25 40 22 38 21 33 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 39.5 C26.5 36.5 29.5 37 32 38.5 C34.5 37 37.5 36.5 40 39.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    yikama_fon: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 24 C12 18 17 14 24 14 L42 18 L42 30 L24 34 C17 34 12 30 12 24 Z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 34 L19 49 C18.7 50.8 20 52 21.8 52 L25 52 C26.5 52 27.6 50.8 27.9 49.3 L30 33" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><circle cx="22" cy="24" r="3.5" stroke="currentColor" stroke-width="2"/><path d="M46 19 C49 17 52 17 55 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 24 C50 22 53 22 57 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 29 C49 27 52 27 55 29" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 39 C46 39 42 44.5 42 47 C42 49.2 43.8 51 46 51 C48.2 51 50 49.2 50 47 C50 44.5 46 39 46 39 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2"/></svg>`,
    sac_sakal_maske: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 28 C18 16 24 11 32 11 C40 11 46 16 46 28 C46 42 40 53 32 53 C24 53 18 42 18 28 Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.3"/><ellipse cx="26.5" cy="28" rx="3.2" ry="2" fill="none" stroke="currentColor" stroke-width="1.9"/><ellipse cx="37.5" cy="28" rx="3.2" ry="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M27 40 C29.5 42 34.5 42 37 40" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M51 15 L52.5 19 L56.5 20.5 L52.5 22 L51 26 L49.5 22 L45.5 20.5 L49.5 19 Z" fill="currentColor" fill-opacity="0.6"/><path d="M12 42 L13 44.8 L15.8 45.8 L13 46.8 L12 49.6 L11 46.8 L8.2 45.8 L11 44.8 Z" fill="currentColor" fill-opacity="0.5"/></svg>`,
    damat_paketi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M23 15 L12 20 C9.5 21.2 8.5 23.5 9 26.5 L12 53 C12.3 55 13.8 56 15.8 56 L48.2 56 C50.2 56 51.7 55 52 53 L55 26.5 C55.5 23.5 54.5 21.2 52 20 L41 15" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M23 15 L32 39 L20 31 L23.5 27 L19 25 L23 15 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M41 15 L32 39 L44 31 L40.5 27 L45 25 L41 15 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M23 15 L28.5 20.5 M41 15 L35.5 20.5 M32 39 L32 56" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M25.5 18.5 L30.5 21 L30.5 23 L25.5 25.5 Z" fill="currentColor" fill-opacity="0.65" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M38.5 18.5 L33.5 21 L33.5 23 L38.5 25.5 Z" fill="currentColor" fill-opacity="0.65" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="30.2" y="20.2" width="3.6" height="3.6" rx="1" fill="currentColor"/><path d="M39.5 38.5 L47.5 38.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M40.5 38.5 L43 34.5 L46.5 38.5" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="32" cy="29.5" r="1.2" fill="currentColor"/><circle cx="32" cy="34" r="1.2" fill="currentColor"/><circle cx="32" cy="44" r="1.6" fill="currentColor"/><circle cx="32" cy="50" r="1.6" fill="currentColor"/></svg>`,
    vip_paketi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11 45 L15 22 L25 32 L32 17 L39 32 L49 22 L53 45 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><rect x="12" y="45" width="40" height="6" rx="2.5" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="2.2"/><circle cx="15" cy="19" r="2.2" fill="currentColor"/><circle cx="32" cy="14" r="2.6" fill="currentColor"/><circle cx="49" cy="19" r="2.2" fill="currentColor"/></svg>`,
    bayan_sac_kesim: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 10 C20 10 14 19 14 33 C14 43 11 49 16 53 C20 50 21 43 21 35 C21 26 25 22 32 22 C39 22 43 26 43 35 C43 43 44 50 48 53 C53 49 50 43 50 33 C50 19 44 10 32 10 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M24 16 C28 19 36 19 40 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M17 34 C16 40 16 45 18 48" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M47 34 C48 40 48 45 46 48" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    bayan_fon: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 24 C13 18 18 14 25 14 L42 18 L42 30 L25 34 C18 34 13 30 13 24 Z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 34 L19 49 C18.8 50.6 20 52 21.6 52 L24.8 52 C26.3 52 27.4 50.9 27.7 49.4 L29.5 33" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M46 18 C50 15 53 20 57 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 24 C50 21 53 26 57 23" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 30 C50 27 53 32 57 29" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M43 43 C47 39 51 45 55 41" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    bayan_dip_boya: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 50 L36 30 L41 35 L21 55 C19.5 56.5 17 56.5 15.5 55 C14 53.5 14 51.5 16 50 Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M35 29 L44 16 L54 26 L41 35 Z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M43 22 L49 28" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M21 15 C21 15 16 21.5 16 24.5 C16 27.3 18.2 29.5 21 29.5 C23.8 29.5 26 27.3 26 24.5 C26 21.5 21 15 21 15 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2"/></svg>`,
    bayan_komple_boya: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 31 L50 31 L46 47 C45 50 42.5 52 39 52 L25 52 C21.5 52 19 50 18 47 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M11 31 L53 31" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M36 31 L46 13 L51 16 L41 31" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M22 25 C25 22 29 22 32 25" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    bayan_ombre_balyaj: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 12 C28 18 22 30 30 38 C36 44 33 50 28 54 C39 51 44 42 38 33 C32 25 36 16 28 10 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 17 C31 23 27 31 33 38 C37 42 36 46 33 50" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M47 16 L48.8 20.5 L53.3 22.3 L48.8 24.1 L47 28.6 L45.2 24.1 L40.7 22.3 L45.2 20.5 Z" fill="currentColor" fill-opacity="0.55"/><path d="M16 36 L17.2 39 L20.2 40.2 L17.2 41.4 L16 44.4 L14.8 41.4 L11.8 40.2 L14.8 39 Z" fill="currentColor" fill-opacity="0.45"/></svg>`,
    bayan_keratin_bakim: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 10 C32 10 16 28.5 16 39 C16 47.8 23.2 55 32 55 C40.8 55 48 47.8 48 39 C48 28.5 32 10 32 10 Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M25 43 C25 35 31 30 39 30 C39 38 34 45 25 45 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M25 45 L35 35" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M48 16 L49.5 19.5 L53 21 L49.5 22.5 L48 26 L46.5 22.5 L43 21 L46.5 19.5 Z" fill="currentColor" fill-opacity="0.55"/></svg>`,
    bayan_gelin_basi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 43 C18 35 25 32 32 32 C39 32 46 35 52 43" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M14 41 L19 28 L26 35 L32 20 L38 35 L45 28 L50 41" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 13 L34.5 16.5 L32 20 L29.5 16.5 Z" fill="currentColor" fill-opacity="0.65"/><circle cx="19" cy="25.5" r="2" fill="currentColor"/><circle cx="45" cy="25.5" r="2" fill="currentColor"/><path d="M16 47 C24 44 40 44 48 47" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/></svg>`,
    default: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="46" r="7" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.3"/><circle cx="44" cy="46" r="7" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.3"/><path d="M25 41 L46 13 M39 41 L18 13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="31" r="2" fill="currentColor"/></svg>`,
  };

  function getServiceBgIcon(serviceId) {
    return SERVICE_BG_ICONS[serviceId] || SERVICE_BG_ICONS.default;
  }

  function formatServiceTitle(raw) {
    return String(raw || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => {
        if (/^[+&/\-–—.,]+$/.test(word)) return word;
        if (word.length >= 2 && word === word.toLocaleUpperCase('tr-TR') && /[A-ZÇĞİÖŞÜ]/.test(word)) {
          return word;
        }
        return word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1).toLocaleLowerCase('tr-TR');
      })
      .join(' ');
  }

  const DEFAULT_STAFF = [
    { calisan_id: 'metin_001', calisan_adi: 'Metin', unvan: 'Erkek Kuaförü', kisaltma: 'MT', kategori: 'erkek', aktif_izin: null, izinler: [] },
    { calisan_id: 'elif_001', calisan_adi: 'Elif', unvan: 'Bayan Kuaförü', kisaltma: 'EL', kategori: 'bayan', aktif_izin: null, izinler: [] },
  ];

  const GALLERY_ITEMS = {
    erkek: [
      { id: 'e1', img: '/gallery/erkek-1.jpg', title: 'Modern Fade & Kesim', subtitle: 'Saç Kesimi · 45 dk', serviceId: 'sac_tirasi' },
      { id: 'e2', img: '/gallery/erkek-2.jpg', title: 'Sakal Tasarımı', subtitle: 'Saç / Sakal Kesimi · 60 dk', serviceId: 'sac_sakal' },
      { id: 'e3', img: '/gallery/erkek-3.jpg', title: 'Cilt & Buhar Maskesi', subtitle: 'Saç / Sakal / Maske · 90 dk', serviceId: 'sac_sakal_maske' },
      { id: 'e4', img: '/gallery/erkek-4.jpg', title: 'Damat & VIP Bakım', subtitle: 'Damat Tıraşı · 120 dk', serviceId: 'damat_paketi' },
    ],
    bayan: [
      { id: 'b1', img: '/gallery/bayan-1.jpg', title: 'Katlı Kesim & Fön', subtitle: 'Saç Kesimi / Yıkama · 45 dk', serviceId: 'bayan_sac_kesim' },
      { id: 'b2', img: '/gallery/bayan-2.jpg', title: 'Ombre & Balyaj', subtitle: 'Ombre / Balyaj · 180 dk', serviceId: 'bayan_ombre_balyaj' },
      { id: 'b3', img: '/gallery/bayan-3.jpg', title: 'Keratin & Saç Bakımı', subtitle: 'Keratin / Saç Bakımı · 90 dk', serviceId: 'bayan_keratin_bakim' },
      { id: 'b4', img: '/gallery/bayan-4.jpg', title: 'Gelin Saçı & Makyaj', subtitle: 'Gelin Saçı / Makyaj · 180 dk', serviceId: 'bayan_gelin_basi' },
    ],
  };

  const MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const MONTHS_LONG = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const DAYS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  const initialCategories = PARAM_KATEGORILER
    ? normalizeActiveCategories(PARAM_KATEGORILER)
    : [...DEFAULT_SALON.aktif_kategoriler];
  const initialSelectedCategory = initialCategories.includes(PARAM_KATEGORI)
    ? PARAM_KATEGORI
    : initialCategories[0];

  const state = {
    step: 1,
    salon: { ...DEFAULT_SALON, aktif_kategoriler: initialCategories },
    activeCategories: initialCategories,
    selectedCategory: initialSelectedCategory,
    services: [...DEFAULT_SERVICES],
    staff: [...DEFAULT_STAFF],
    selectedServiceId: null,
    selectedStaffId: DEFAULT_STAFF.find((c) => c.kategori === initialSelectedCategory || c.kategori === 'ikisi')?.calisan_id || null,
    selectedDateIso: null,
    selectedSlot: null,
    availableSlots: [],
    lastReceipt: null,
    submitting: false,
    prefilledPhone: PARAM_TEL || '',
  };

  // ==================== ISTANBUL TIME HELPERS ====================
  function getIstanbulNowParts() {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day),
      hour: Number(parts.hour === '24' ? '00' : parts.hour),
      minute: Number(parts.minute),
      dateIso: `${parts.year}-${parts.month}-${parts.day}`,
    };
  }

  function buildUpcomingDays(count = 14) {
    const nowIst = getIstanbulNowParts();
    const baseUtc = new Date(Date.UTC(nowIst.year, nowIst.month - 1, nowIst.day));
    const days = [];

    for (let i = 0; i < count; i += 1) {
      const d = new Date(baseUtc.getTime() + i * 86400000);
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const day = d.getUTCDate();
      const dow = d.getUTCDay(); // 0 = Sunday
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        iso,
        year: y,
        month: m,
        day,
        dow,
        isSunday: dow === 0,
        dowLabel: DAYS_SHORT[dow],
        dowLong: DAYS_LONG[dow],
        monthLabel: MONTHS_SHORT[m - 1],
        monthLong: MONTHS_LONG[m - 1],
      });
    }
    return days;
  }

  function formatMoney(amount) {
    return `${new Intl.NumberFormat('tr-TR').format(Number(amount) || 0)} ₺`;
  }

  function formatMinutesToHHMM(totalMins) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function normalizePhoneTo90(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('90') && digits.length === 12) return digits;
    if (digits.startsWith('0') && digits.length === 11) return `9${digits}`;
    if (digits.startsWith('5') && digits.length === 10) return `90${digits}`;
    return digits;
  }

  function formatPhoneInput(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('90') && digits.length > 10) {
      digits = `0${digits.slice(2)}`;
    }
    if (digits.startsWith('5')) {
      digits = `0${digits}`;
    }
    digits = digits.slice(0, 11);
    const parts = [
      digits.slice(0, 4),
      digits.slice(4, 7),
      digits.slice(7, 9),
      digits.slice(9, 11),
    ].filter(Boolean);
    return parts.join(' ');
  }

  // ==================== DOM REFERENCES ====================
  const el = {
    toast: document.getElementById('toast'),
    screens: {
      1: document.getElementById('step-1'),
      2: document.getElementById('step-2'),
      3: document.getElementById('step-3'),
      4: document.getElementById('step-4'),
    },
    salonName: document.getElementById('salonName'),
    salonStatusBadge: document.getElementById('salonStatusBadge'),
    salonAddressText: document.getElementById('salonAddressText'),
    categoryBadges: document.getElementById('categoryBadges'),
    serviceSectionHeading: document.getElementById('serviceSectionHeading'),
    serviceCountLabel: document.getElementById('serviceCountLabel'),
    serviceList: document.getElementById('serviceList'),
    staffPreviewList: document.getElementById('staffPreviewList'),
    salonMapFrame: document.getElementById('salonMapFrame'),
    salonMapTitle: document.getElementById('salonMapTitle'),
    salonMapAddress: document.getElementById('salonMapAddress'),
    googleMapsBtn: document.getElementById('googleMapsBtn'),
    appleMapsBtn: document.getElementById('appleMapsBtn'),
    yandexMapsBtn: document.getElementById('yandexMapsBtn'),
    galleryHint: document.getElementById('galleryHint'),
    galleryGrid: document.getElementById('galleryGrid'),
    galleryLightbox: document.getElementById('galleryLightbox'),
    lightboxBackdrop: document.getElementById('lightboxBackdrop'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxTitle: document.getElementById('lightboxTitle'),
    lightboxSub: document.getElementById('lightboxSub'),
    lightboxSelectServiceBtn: document.getElementById('lightboxSelectServiceBtn'),
    step1Footer: document.getElementById('step1Footer'),
    selectedServiceChips: document.getElementById('selectedServiceChips'),
    footerServiceSummary: document.getElementById('footerServiceSummary'),
    footerServicePrice: document.getElementById('footerServicePrice'),
    toStep2Btn: document.getElementById('toStep2Btn'),
    favBtn: document.getElementById('favBtn'),
    shareBtn: document.getElementById('shareBtn'),

    backToStep1Btn: document.getElementById('backToStep1Btn'),
    bannerServiceName: document.getElementById('bannerServiceName'),
    bannerServiceDuration: document.getElementById('bannerServiceDuration'),
    bannerServicePrice: document.getElementById('bannerServicePrice'),
    staffSelector: document.getElementById('staffSelector'),
    dateStrip: document.getElementById('dateStrip'),
    timeGrid: document.getElementById('timeGrid'),
    slotStatusHint: document.getElementById('slotStatusHint'),
    miniSalonTitle: document.getElementById('miniSalonTitle'),
    step2FooterSummary: document.getElementById('step2FooterSummary'),
    step2FooterPrice: document.getElementById('step2FooterPrice'),
    toStep3Btn: document.getElementById('toStep3Btn'),

    backToStep2Btn: document.getElementById('backToStep2Btn'),
    confirmServiceName: document.getElementById('confirmServiceName'),
    confirmMetaLine: document.getElementById('confirmMetaLine'),
    confirmServicePrice: document.getElementById('confirmServicePrice'),
    confirmDateTimeLine: document.getElementById('confirmDateTimeLine'),
    confirmTotalPrice: document.getElementById('confirmTotalPrice'),
    customerName: document.getElementById('customerName'),
    customerPhone: document.getElementById('customerPhone'),
    kvkkCheck: document.getElementById('kvkkCheck'),
    formError: document.getElementById('formError'),
    submitBookingBtn: document.getElementById('submitBookingBtn'),

    receiptCode: document.getElementById('receiptCode'),
    receiptSalon: document.getElementById('receiptSalon'),
    receiptStaff: document.getElementById('receiptStaff'),
    receiptService: document.getElementById('receiptService'),
    receiptDate: document.getElementById('receiptDate'),
    receiptTime: document.getElementById('receiptTime'),
    receiptCustomer: document.getElementById('receiptCustomer'),
    receiptTotal: document.getElementById('receiptTotal'),
    waCancelLink: document.getElementById('waCancelLink'),
    newBookingBtn: document.getElementById('newBookingBtn'),
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2400);
  }

  function getVisibleServices() {
    return state.services.filter((s) => normalizeCategory(s.kategori) === state.selectedCategory);
  }

  function getVisibleStaff() {
    return state.staff.filter((c) => {
      const cat = normalizeCategory(c.kategori);
      return cat === state.selectedCategory || cat === 'ikisi';
    });
  }

  function syncSelectionToCategory() {
    if (!state.activeCategories.includes(state.selectedCategory)) {
      state.selectedCategory = state.activeCategories[0] || 'erkek';
    }
    const visibleServices = getVisibleServices();
    if (state.selectedServiceId && !visibleServices.some((s) => s.hizmet_id === state.selectedServiceId)) {
      state.selectedServiceId = null;
    }
    const visibleStaff = getVisibleStaff();
    if (!visibleStaff.some((c) => c.calisan_id === state.selectedStaffId)) {
      state.selectedStaffId = visibleStaff[0]?.calisan_id || null;
      state.selectedSlot = null;
    }
  }

  function getSelectedService() {
    return getVisibleServices().find((s) => s.hizmet_id === state.selectedServiceId) || null;
  }

  function getSelectedStaff() {
    const visibleStaff = getVisibleStaff();
    return visibleStaff.find((s) => s.calisan_id === state.selectedStaffId) || visibleStaff[0] || null;
  }

  function goToStep(stepNum) {
    state.step = stepNum;
    Object.entries(el.screens).forEach(([k, node]) => {
      node.classList.toggle('screen-active', Number(k) === stepNum);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ==================== API / SLOT LOGIC ====================
  async function loadSalonInfoFromApiIfEnabled() {
    if (!CONFIG.API_BASE_URL) return;
    try {
      const base = CONFIG.API_BASE_URL.replace(/\/$/, '');
      const qs = new URLSearchParams({ isletme_id: CONFIG.ISLETME_ID });
      if (PARAM_KOD) qs.set('kod', PARAM_KOD);
      const url = `${base}/web-salon-bilgisi?${qs.toString()}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (data.isletme_adi) {
        state.salon.isletme_adi = data.isletme_adi.toLocaleUpperCase('tr-TR');
      }
      if (data.musteri_telefon) {
        state.prefilledPhone = String(data.musteri_telefon).trim();
        applyUrlPrefills();
      }
      if (data.konum_lat && data.konum_lng) {
        state.salon.konum_lat = Number(data.konum_lat);
        state.salon.konum_lng = Number(data.konum_lng);
      }
      if (data.konum_adres) {
        state.salon.konum_adres = data.konum_adres;
      }
      if (!PARAM_KATEGORILER && Array.isArray(data.aktif_kategoriler) && data.aktif_kategoriler.length > 0) {
        state.activeCategories = normalizeActiveCategories(data.aktif_kategoriler);
        state.salon.aktif_kategoriler = [...state.activeCategories];
      }
      if (Array.isArray(data.hizmetler) && data.hizmetler.length > 0) {
        const priceLookup = Object.fromEntries(DEFAULT_SERVICES.map((s) => [s.hizmet_id, s.fiyat_tl]));
        state.services = data.hizmetler.map((h) => ({
          hizmet_id: h.hizmet_id,
          hizmet_adi: formatServiceTitle(h.hizmet_adi),
          sure_dakika: Number(h.sure_dakika),
          fiyat_tl: h.fiyat_tl !== null && h.fiyat_tl !== undefined
            ? Number(h.fiyat_tl)
            : (priceLookup[h.hizmet_id] || 500),
          kategori: normalizeCategory(h.kategori),
        }));
      }
      if (Array.isArray(data.calisanlar) && data.calisanlar.length > 0) {
        state.staff = data.calisanlar.map((c, idx) => {
          const kategori = normalizeCategory(c.kategori);
          const defaultRole = kategori === 'bayan'
            ? 'Bayan Kuaförü'
            : 'Erkek Kuaförü';
          return {
            calisan_id: c.calisan_id,
            calisan_adi: c.calisan_adi,
            unvan: c.unvan || defaultRole,
            kisaltma: c.calisan_adi.slice(0, 2).toLocaleUpperCase('tr-TR'),
            kategori,
            aktif_izin: c.aktif_izin || null,
            izinler: Array.isArray(c.izinler) ? c.izinler : [],
          };
        });
      }
      syncSelectionToCategory();
      renderSalonHeader();
      renderServices();
      renderStaffPreview();
    } catch {
      if (CONFIG.API_BASE_URL) {
        showToast('Canlı bağlantı kurulamadı, demo verisi gösteriliyor');
      }
    }
  }

  function buildDemoSlots(dateIso, staffId, durationMins) {
    const nowIst = getIstanbulNowParts();
    const isToday = dateIso === nowIst.dateIso;
    const nowTotalMins = nowIst.hour * 60 + nowIst.minute;
    const closeMins = 19 * 60;
    const busyMap = {
      tayfun_001: ['10:00', '14:30', '16:00'],
      elif_001: ['11:30', '15:00'],
      selin_001: ['10:30', '14:00', '17:00'],
    };
    const busySet = new Set(busyMap[staffId] || ['11:00', '15:30']);

    const slots = [];
    for (let mins = 9 * 60; mins + durationMins <= closeMins; mins += 30) {
      const label = formatMinutesToHHMM(mins);
      if (isToday && mins <= nowTotalMins + 15) continue;
      const endMins = mins + durationMins;
      const endLabel = formatMinutesToHHMM(endMins);
      slots.push({
        saat: label,
        bitis_saat: endLabel,
        baslangic: `${dateIso}T${label}:00+03:00`,
        bitis: `${dateIso}T${endLabel}:00+03:00`,
        uygun: !busySet.has(label),
      });
    }
    return slots;
  }

  async function fetchSlotsForCurrentSelection() {
    const service = getSelectedService();
    const staff = getSelectedStaff();
    if (!service) return;
    if (!staff || !state.selectedDateIso) {
      state.availableSlots = [];
      state.selectedSlot = null;
      if (el.slotStatusHint) {
        el.slotStatusHint.textContent = staff ? 'İzinli' : '—';
      }
      renderTimeGrid();
      return;
    }

    if (!CONFIG.API_BASE_URL) {
      state.availableSlots = buildDemoSlots(state.selectedDateIso, staff.calisan_id, service.sure_dakika);
      renderTimeGrid();
      return;
    }

    el.slotStatusHint.textContent = 'Kontrol ediliyor...';
    el.timeGrid.innerHTML = '<div class="time-empty">Uygun saatler getiriliyor...</div>';

    try {
      const base = CONFIG.API_BASE_URL.replace(/\/$/, '');
      const qs = new URLSearchParams({
        isletme_id: CONFIG.ISLETME_ID,
        calisan_id: staff.calisan_id,
        hizmet_id: service.hizmet_id,
        tarih: state.selectedDateIso,
      });
      const res = await fetch(`${base}/web-uygun-saatler?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.uygun_saatler)) {
        state.availableSlots = [];
      } else {
        state.availableSlots = data.uygun_saatler.map((s) => ({
          saat: s.saat,
          bitis_saat: s.bitis_saat || '',
          baslangic: s.baslangic,
          bitis: s.bitis,
          uygun: s.uygun !== false,
        }));
      }
    } catch {
      state.availableSlots = buildDemoSlots(state.selectedDateIso, staff.calisan_id, service.sure_dakika);
    }

    el.slotStatusHint.textContent = '30 dk aralıklar';
    renderTimeGrid();
  }

  // ==================== RENDERING ====================
  function renderCategoryBadges() {
    if (!el.categoryBadges) return;
    el.categoryBadges.innerHTML = state.activeCategories
      .map((cat) => {
        const active = cat === state.selectedCategory;
        const label = CATEGORY_META[cat]?.label || cat;
        return `<button type="button" class="tag-pill category-pill ${active ? 'active' : ''}" data-category="${cat}" role="tab" aria-selected="${active}">${label}</button>`;
      })
      .join('');
  }

  function renderSalonLocation() {
    const lat = Number(state.salon.konum_lat) || DEFAULT_SALON.konum_lat;
    const lng = Number(state.salon.konum_lng) || DEFAULT_SALON.konum_lng;
    const title = state.salon.isletme_adi || DEFAULT_SALON.isletme_adi;
    const addr = state.salon.konum_adres || DEFAULT_SALON.konum_adres;

    if (el.salonMapTitle) el.salonMapTitle.textContent = title;
    if (el.salonMapAddress) el.salonMapAddress.textContent = addr;
    if (el.salonMapFrame) {
      const targetSrc = `https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=tr&output=embed`;
      if (el.salonMapFrame.getAttribute('src') !== targetSrc) {
        el.salonMapFrame.setAttribute('src', targetSrc);
      }
    }
    if (el.googleMapsBtn) {
      el.googleMapsBtn.href = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    if (el.appleMapsBtn) {
      el.appleMapsBtn.href = `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(title)}`;
    }
    if (el.yandexMapsBtn) {
      el.yandexMapsBtn.href = `https://yandex.com.tr/maps/?pt=${lng},${lat}&z=16&l=map`;
    }
  }

  function isSalonOpenNow() {
    if (PARAM_DURUM === 'acik') return true;
    if (PARAM_DURUM === 'kapali') return false;
    const nowIst = getIstanbulNowParts();
    const dow = new Date(Date.UTC(nowIst.year, nowIst.month - 1, nowIst.day)).getUTCDay();
    if (dow === 0) return false;
    const nowMins = nowIst.hour * 60 + nowIst.minute;
    const openMins = (Number(state.salon.acilis_saat) || 9) * 60;
    const closeMins = (Number(state.salon.kapanis_saat) || 19) * 60;
    return nowMins >= openMins && nowMins < closeMins;
  }

  function renderSalonStatus() {
    if (!el.salonStatusBadge) return;
    const open = isSalonOpenNow();
    el.salonStatusBadge.classList.toggle('status-open', open);
    el.salonStatusBadge.classList.toggle('status-closed', !open);
    const indicator = el.salonStatusBadge.querySelector('.status-indicator');
    const label = el.salonStatusBadge.querySelector('.status-label');
    if (open) {
      if (indicator) indicator.innerHTML = '';
      if (label) label.textContent = 'Açık';
      el.salonStatusBadge.setAttribute('title', "Şu an açık • 19:00'a kadar");
    } else {
      if (indicator) {
        indicator.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      }
      if (label) label.textContent = 'Kapalı';
      el.salonStatusBadge.setAttribute('title', 'Şu an kapalı • Pzt–Cmt 09:00 – 19:00');
    }
  }

  let activeLightboxServiceId = null;

  function renderGallery() {
    if (!el.galleryGrid) return;
    const isBayan = state.selectedCategory === 'bayan';
    const items = GALLERY_ITEMS[isBayan ? 'bayan' : 'erkek'] || GALLERY_ITEMS.erkek;
    if (el.galleryHint) {
      el.galleryHint.textContent = isBayan
        ? 'Bayan kesim, renklendirme ve bakım modelleri'
        : 'Erkek saç modelleri, sakal tasarımı ve bakım örnekleri';
    }
    el.galleryGrid.innerHTML = items
      .map(
        (item) => `
        <button type="button" class="gallery-tile" data-gallery-id="${item.id}" aria-label="${item.title}">
          <img src="${item.img}" alt="${item.title}" loading="lazy" />
        </button>
      `,
      )
      .join('');
  }

  function openGalleryLightbox(item) {
    if (!el.galleryLightbox || !item) return;
    activeLightboxServiceId = item.serviceId || null;
    if (el.lightboxImg) {
      el.lightboxImg.src = item.img;
      el.lightboxImg.alt = item.title;
    }
    if (el.lightboxTitle) el.lightboxTitle.textContent = item.title;
    if (el.lightboxSub) el.lightboxSub.textContent = item.subtitle;
    el.galleryLightbox.classList.remove('hidden');
  }

  function closeGalleryLightbox() {
    if (!el.galleryLightbox) return;
    el.galleryLightbox.classList.add('hidden');
    activeLightboxServiceId = null;
  }

  function activateTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b.dataset.tab === tabName;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${tabName}`);
    });
  }

  function renderSalonHeader() {
    const meta = CATEGORY_META[state.selectedCategory] || CATEGORY_META.erkek;
    const visibleServices = getVisibleServices();
    el.salonName.textContent = state.salon.isletme_adi;
    el.salonAddressText.textContent = state.salon.adres;
    el.miniSalonTitle.textContent = state.salon.isletme_adi;
    if (el.serviceSectionHeading) {
      el.serviceSectionHeading.textContent = meta.heading;
    }
    el.serviceCountLabel.textContent = `${visibleServices.length} hizmet`;
    renderSalonStatus();
    renderCategoryBadges();
    renderGallery();
    renderSalonLocation();
  }

  function renderServices() {
    const visibleServices = getVisibleServices();
    el.serviceCountLabel.textContent = `${visibleServices.length} hizmet`;
    el.serviceList.innerHTML = visibleServices
      .map((s) => {
        const selected = state.selectedServiceId === s.hizmet_id;
        const isVip = s.hizmet_id === 'vip_paketi';
        const iconSvg = selected
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

        return `
          <div class="service-card ${selected ? 'selected' : ''} ${isVip ? 'is-vip' : ''}" data-service-id="${s.hizmet_id}" role="button" tabindex="0" aria-pressed="${selected}">
            <div class="service-info">
              <div class="service-name">${s.hizmet_adi}</div>
              <div class="service-meta-row">
                <span class="service-duration">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  ${s.sure_dakika} dk
                </span>
                ${isVip ? '<span class="vip-pill">★ VIP</span>' : ''}
              </div>
            </div>
            <div class="service-right">
              <span class="service-bg-icon" aria-hidden="true">${getServiceBgIcon(s.hizmet_id)}</span>
              <span class="service-price">${formatMoney(s.fiyat_tl)}</span>
              <span class="service-add-btn" aria-hidden="true">${iconSvg}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const service = getSelectedService();
    if (!service) {
      el.step1Footer.classList.add('hidden');
      return;
    }

    el.step1Footer.classList.remove('hidden');
    el.selectedServiceChips.innerHTML = `
      <span class="service-chip ${service.hizmet_id === 'vip_paketi' ? 'is-vip' : ''}">
        ${service.hizmet_adi}
        <button type="button" class="chip-remove" id="clearServiceChipBtn" aria-label="Hizmeti kaldır">&times;</button>
      </span>
    `;
    el.footerServiceSummary.textContent = `1 hizmet · ${service.sure_dakika} dk`;
    el.footerServicePrice.textContent = formatMoney(service.fiyat_tl);

    document.getElementById('clearServiceChipBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedServiceId = null;
      renderServices();
    });
  }

  function formatShortDateTr(dateIso) {
    if (!dateIso || typeof dateIso !== 'string') return '';
    const parts = dateIso.split('-');
    if (parts.length !== 3) return dateIso;
    const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    const day = Number(parts[2]);
    const monthIdx = Number(parts[1]) - 1;
    if (!day || monthIdx < 0 || monthIdx > 11) return `${parts[2]}.${parts[1]}`;
    return `${day} ${months[monthIdx]}`;
  }

  function formatLeaveBadgeInfo(staff) {
    if (!staff) return null;
    const active = staff.aktif_izin;
    const list = Array.isArray(staff.izinler) ? staff.izinler : [];

    if (active) {
      if (Number(active.gun_sayisi) > 1) {
        return {
          badge: 'İzinli',
          tone: 'leave',
          detail: `${formatShortDateTr(active.baslangic_tarih)} – ${formatShortDateTr(active.bitis_tarih)} arası izinli (${active.gun_sayisi} gün)`,
        };
      }
      if (active.tum_gun) {
        return {
          badge: 'Bugün İzinli',
          tone: 'leave',
          detail: `Bugün (${active.baslangic_gun}) izinli`,
        };
      }
      return {
        badge: 'İzinli',
        tone: 'partial',
        detail: `Bugün ${active.baslangic_saat} – ${active.bitis_saat} arası izinli`,
      };
    }

    if (list.length > 0) {
      const iz = list[0];
      if (Number(iz.gun_sayisi) > 1) {
        return {
          badge: 'İzin Planı',
          tone: 'upcoming',
          detail: `${formatShortDateTr(iz.baslangic_tarih)} – ${formatShortDateTr(iz.bitis_tarih)} arası izinli (${iz.gun_sayisi} gün)`,
        };
      }
      if (iz.tum_gun) {
        return {
          badge: 'İzin Planı',
          tone: 'upcoming',
          detail: `${iz.baslangic_gun} tarihinde izinli`,
        };
      }
      return {
        badge: 'İzin Planı',
        tone: 'upcoming',
        detail: `${iz.baslangic_gun} · ${iz.baslangic_saat} – ${iz.bitis_saat} arası izinli`,
      };
    }

    return null;
  }

  function isDateFullyOnLeave(staff, dateIso) {
    if (!staff || !dateIso || !Array.isArray(staff.izinler)) return false;
    return staff.izinler.some(
      (iz) => iz && iz.tum_gun && dateIso >= iz.baslangic_tarih && dateIso <= iz.bitis_tarih,
    );
  }

  function renderStaffPreview() {
    const visibleStaff = getVisibleStaff();
    if (visibleStaff.length === 0) {
      const label = CATEGORY_META[state.selectedCategory]?.label || '';
      el.staffPreviewList.innerHTML = `<div class="staff-empty">${label} bölümü için aktif kuaför bulunamadı.</div>`;
      return;
    }
    el.staffPreviewList.innerHTML = visibleStaff
      .map((c) => {
        const leaveInfo = formatLeaveBadgeInfo(c);
        const onLeaveClass = leaveInfo && leaveInfo.tone === 'leave' ? 'is-on-leave' : '';
        return `
        <div class="staff-preview-card ${onLeaveClass}">
          <div class="staff-avatar">${c.kisaltma}</div>
          <div class="staff-preview-info">
            <div class="staff-preview-top">
              <div class="staff-name">${c.calisan_adi}</div>
              ${leaveInfo ? `<span class="staff-leave-badge is-${leaveInfo.tone}">${leaveInfo.badge}</span>` : ''}
            </div>
            <div class="staff-role">${c.unvan} &bull; Pzt–Cmt 09:00–19:00</div>
            ${leaveInfo ? `<div class="staff-leave-detail is-${leaveInfo.tone}">${leaveInfo.detail}</div>` : ''}
          </div>
        </div>
      `;
      })
      .join('');
  }

  function renderStep2HeaderAndStaff() {
    const service = getSelectedService();
    if (!service) return;
    const visibleStaff = getVisibleStaff();
    if (!visibleStaff.some((c) => c.calisan_id === state.selectedStaffId)) {
      state.selectedStaffId = visibleStaff[0]?.calisan_id || null;
    }
    el.bannerServiceName.textContent = service.hizmet_adi;
    el.bannerServiceDuration.textContent = `${service.sure_dakika} dk`;
    el.bannerServicePrice.textContent = formatMoney(service.fiyat_tl);
    el.step2FooterPrice.textContent = formatMoney(service.fiyat_tl);

    if (visibleStaff.length === 0) {
      el.staffSelector.innerHTML = '<div class="staff-empty">Bu bölüm için aktif personel tanımlı değil.</div>';
      return;
    }

    el.staffSelector.innerHTML = visibleStaff
      .map((c) => {
        const leaveInfo = formatLeaveBadgeInfo(c);
        const showPillLeave = leaveInfo && (leaveInfo.tone === 'leave' || leaveInfo.tone === 'partial');
        return `
        <button type="button" class="staff-pill ${c.calisan_id === state.selectedStaffId ? 'selected' : ''}" data-staff-id="${c.calisan_id}">
          <span class="staff-avatar">${c.kisaltma}</span>
          <span>
            <span class="staff-name" style="display:flex;align-items:center;gap:6px;">
              <span>${c.calisan_adi}</span>
              ${showPillLeave ? `<span class="staff-pill-leave">${leaveInfo.badge}</span>` : ''}
            </span>
            <span class="staff-role" style="display:block;">${c.unvan}</span>
          </span>
        </button>
      `;
      })
      .join('');
  }

  function renderDateStrip() {
    const days = buildUpcomingDays(14);
    const selectedStaff = getSelectedStaff();
    const openDays = days.filter((d) => !d.isSunday && !isDateFullyOnLeave(selectedStaff, d.iso));
    if (openDays.length === 0) {
      state.selectedDateIso = null;
    } else if (!state.selectedDateIso || !openDays.some((d) => d.iso === state.selectedDateIso)) {
      state.selectedDateIso = openDays[0].iso;
    }

    el.dateStrip.innerHTML = days
      .map((d) => {
        const onLeave = !d.isSunday && isDateFullyOnLeave(selectedStaff, d.iso);
        const disabled = d.isSunday || onLeave;
        const selected = !disabled && d.iso === state.selectedDateIso;
        let subTag = `<span class="date-month">${d.monthLabel}</span>`;
        if (d.isSunday) {
          subTag = '<span class="date-closed-tag">Kapalı</span>';
        } else if (onLeave) {
          subTag = '<span class="date-leave-tag">İzinli</span>';
        }
        return `
          <button type="button" class="date-card ${selected ? 'selected' : ''} ${onLeave ? 'is-leave-day' : ''}" data-date-iso="${d.iso}" ${disabled ? 'disabled' : ''}>
            <span class="date-dow">${d.dowLabel}</span>
            <span class="date-day">${d.day}</span>
            ${subTag}
          </button>
        `;
      })
      .join('');
  }

  function renderTimeGrid() {
    if (!state.selectedDateIso) {
      el.timeGrid.innerHTML = '<div class="time-empty">Bu kuaför seçili tarih aralığında izinli görünüyor. Başka bir kuaför seçebilirsiniz.</div>';
      state.selectedSlot = null;
      updateStep2Footer();
      return;
    }
    const openCount = state.availableSlots.filter((s) => s.uygun).length;
    if (state.availableSlots.length === 0 || openCount === 0) {
      el.timeGrid.innerHTML = '<div class="time-empty">Bu gün için uygun saat kalmadı. Başka bir tarih veya kuaför seçebilirsiniz.</div>';
      state.selectedSlot = null;
      updateStep2Footer();
      return;
    }

    if (state.selectedSlot && !state.availableSlots.some((s) => s.saat === state.selectedSlot.saat && s.uygun)) {
      state.selectedSlot = null;
    }

    el.timeGrid.innerHTML = state.availableSlots
      .map((slot) => {
        const selected = state.selectedSlot && state.selectedSlot.saat === slot.saat;
        return `
          <button
            type="button"
            class="time-slot ${selected ? 'selected' : ''}"
            data-time-slot="${slot.saat}"
            ${slot.uygun ? '' : 'disabled'}
          >${slot.saat}</button>
        `;
      })
      .join('');

    updateStep2Footer();
  }

  function updateStep2Footer() {
    const service = getSelectedService();
    const days = buildUpcomingDays(14);
    const dayObj = days.find((d) => d.iso === state.selectedDateIso);

    if (!state.selectedSlot || !dayObj) {
      el.step2FooterSummary.textContent = dayObj
        ? `${dayObj.dowLabel}, ${dayObj.day} ${dayObj.monthLabel} · Saat seçin`
        : 'Tarih ve saat seçiniz';
      el.toStep3Btn.disabled = true;
      el.toStep3Btn.textContent = 'Saat Seçin';
      return;
    }

    el.step2FooterSummary.textContent = `${dayObj.dowLabel}, ${dayObj.day} ${dayObj.monthLabel}, ${state.selectedSlot.saat}`;
    el.step2FooterPrice.textContent = formatMoney(service?.fiyat_tl || 0);
    el.toStep3Btn.disabled = false;
    el.toStep3Btn.textContent = 'Devam Et';
  }

  function populateStep3() {
    const service = getSelectedService();
    const staff = getSelectedStaff();
    const days = buildUpcomingDays(14);
    const dayObj = days.find((d) => d.iso === state.selectedDateIso);
    if (!service || !staff || !dayObj || !state.selectedSlot) return;

    const endHour = state.selectedSlot.bitis_saat || computeEndTimeLabel(state.selectedSlot.saat, service.sure_dakika);
    el.confirmServiceName.textContent = service.hizmet_adi;
    el.confirmMetaLine.textContent = `${staff.calisan_adi} • ${service.sure_dakika} dakika`;
    el.confirmServicePrice.textContent = formatMoney(service.fiyat_tl);
    el.confirmTotalPrice.textContent = formatMoney(service.fiyat_tl);
    el.confirmDateTimeLine.textContent = `${dayObj.day} ${dayObj.monthLong} ${dayObj.dowLong} • ${state.selectedSlot.saat} – ${endHour}`;
    el.formError.classList.add('hidden');
    applyUrlPrefills();
  }

  function computeEndTimeLabel(startHHMM, durationMins) {
    const [h, m] = startHHMM.split(':').map(Number);
    return formatMinutesToHHMM(h * 60 + m + durationMins);
  }

  function renderReceipt(receipt) {
    state.lastReceipt = receipt;
    el.receiptCode.textContent = receipt.code;
    el.receiptSalon.textContent = state.salon.isletme_adi;
    el.receiptStaff.textContent = receipt.staffName;
    el.receiptService.textContent = receipt.serviceName;
    el.receiptDate.textContent = receipt.dateLabel;
    el.receiptTime.textContent = receipt.timeRange;
    el.receiptCustomer.textContent = receipt.customerName;
    el.receiptTotal.textContent = formatMoney(receipt.price);

    el.waCancelLink.href = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent('iptal')}`;
  }

  // ==================== EVENT HANDLERS ====================
  function bindEvents() {
    // Erkek / Bayan category switch
    if (el.categoryBadges) {
      el.categoryBadges.addEventListener('click', (e) => {
        const pill = e.target.closest('.category-pill');
        if (!pill) return;
        const nextCat = normalizeCategory(pill.dataset.category);
        if (nextCat === state.selectedCategory || !state.activeCategories.includes(nextCat)) return;
        state.selectedCategory = nextCat;
        syncSelectionToCategory();
        renderSalonHeader();
        renderServices();
        renderStaffPreview();
      });
    }

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    });

    // Gallery & Lightbox
    if (el.galleryGrid) {
      el.galleryGrid.addEventListener('click', (e) => {
        const tile = e.target.closest('.gallery-tile');
        if (!tile) return;
        const id = tile.dataset.galleryId;
        const items = GALLERY_ITEMS[state.selectedCategory === 'bayan' ? 'bayan' : 'erkek'] || [];
        const item = items.find((x) => x.id === id);
        if (item) openGalleryLightbox(item);
      });
    }
    if (el.lightboxBackdrop) el.lightboxBackdrop.addEventListener('click', closeGalleryLightbox);
    if (el.lightboxCloseBtn) el.lightboxCloseBtn.addEventListener('click', closeGalleryLightbox);
    if (el.lightboxSelectServiceBtn) {
      el.lightboxSelectServiceBtn.addEventListener('click', () => {
        const serviceId = activeLightboxServiceId;
        closeGalleryLightbox();
        if (serviceId && getVisibleServices().some((s) => s.hizmet_id === serviceId)) {
          state.selectedServiceId = serviceId;
          renderServices();
          showToast('Hizmet seçildi, Devam Et butonuna basabilirsiniz');
        }
        activateTab('hizmetler');
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeGalleryLightbox();
    });

    el.favBtn.addEventListener('click', () => {
      const liked = el.favBtn.classList.toggle('liked');
      el.favBtn.setAttribute('aria-pressed', String(liked));
      showToast(liked ? 'Salon favorilere eklendi' : 'Favorilerden çıkarıldı');
    });

    el.shareBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
        }
        showToast('Randevu bağlantısı kopyalandı');
      } catch {
        showToast('Bağlantı paylaşıma hazır');
      }
    });

    // Service selection
    el.serviceList.addEventListener('click', (e) => {
      const card = e.target.closest('.service-card');
      if (!card) return;
      const id = card.dataset.serviceId;
      state.selectedServiceId = state.selectedServiceId === id ? null : id;
      renderServices();
    });

    // Step 1 -> Step 2
    el.toStep2Btn.addEventListener('click', () => {
      if (!getSelectedService()) return;
      state.selectedSlot = null;
      renderStep2HeaderAndStaff();
      renderDateStrip();
      goToStep(2);
      fetchSlotsForCurrentSelection();
    });

    // Step 2 Back
    el.backToStep1Btn.addEventListener('click', () => goToStep(1));

    // Staff selection
    el.staffSelector.addEventListener('click', (e) => {
      const pill = e.target.closest('.staff-pill');
      if (!pill) return;
      const id = pill.dataset.staffId;
      if (id === state.selectedStaffId) return;
      state.selectedStaffId = id;
      state.selectedSlot = null;
      renderStep2HeaderAndStaff();
      renderDateStrip();
      fetchSlotsForCurrentSelection();
    });

    // Date selection
    el.dateStrip.addEventListener('click', (e) => {
      const card = e.target.closest('.date-card');
      if (!card || card.disabled) return;
      const iso = card.dataset.dateIso;
      if (iso === state.selectedDateIso) return;
      state.selectedDateIso = iso;
      state.selectedSlot = null;
      renderDateStrip();
      fetchSlotsForCurrentSelection();
    });

    // Time slot selection
    el.timeGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.time-slot');
      if (!btn || btn.disabled) return;
      const saat = btn.dataset.timeSlot;
      const slotObj = state.availableSlots.find((s) => s.saat === saat && s.uygun);
      if (!slotObj) return;
      state.selectedSlot = slotObj;
      renderTimeGrid();
    });

    // Step 2 -> Step 3
    el.toStep3Btn.addEventListener('click', () => {
      if (!state.selectedSlot) return;
      populateStep3();
      goToStep(3);
    });

    // Step 3 Back
    el.backToStep2Btn.addEventListener('click', () => goToStep(2));

    // Phone mask
    el.customerPhone.addEventListener('input', () => {
      el.customerPhone.value = formatPhoneInput(el.customerPhone.value);
    });

    // Submit booking
    el.submitBookingBtn.addEventListener('click', handleSubmitBooking);

    // Reset
    el.newBookingBtn.addEventListener('click', resetFlow);
  }

  async function handleSubmitBooking() {
    if (state.submitting) return;
    el.formError.classList.add('hidden');

    const name = el.customerName.value.trim().replace(/\s+/g, ' ');
    const phone90 = normalizePhoneTo90(el.customerPhone.value);
    const consent = el.kvkkCheck.checked;

    if (name.length < 2) {
      el.formError.textContent = 'Lütfen adınızı ve soyadınızı yazın.';
      el.formError.classList.remove('hidden');
      return;
    }
    if (!/^905[0-9]{9}$/.test(phone90)) {
      el.formError.textContent = 'Lütfen geçerli bir cep telefonu numarası girin (05XX XXX XX XX).';
      el.formError.classList.remove('hidden');
      return;
    }
    if (!consent) {
      el.formError.textContent = 'Devam etmek için bilgilendirme onay kutusunu işaretleyin.';
      el.formError.classList.remove('hidden');
      return;
    }

    const service = getSelectedService();
    const staff = getSelectedStaff();
    const days = buildUpcomingDays(14);
    const dayObj = days.find((d) => d.iso === state.selectedDateIso);
    if (!service || !staff || !dayObj || !state.selectedSlot) return;

    const endHHMM = state.selectedSlot.bitis_saat || computeEndTimeLabel(state.selectedSlot.saat, service.sure_dakika);
    const timeRange = `${state.selectedSlot.saat} – ${endHHMM}`;
    const dateLabel = `${dayObj.day} ${dayObj.monthLong} ${dayObj.year}`;

    if (!CONFIG.API_BASE_URL) {
      const code = String(Math.floor(40000 + Math.random() * 59000));
      renderReceipt({
        code,
        staffName: staff.calisan_adi,
        serviceName: service.hizmet_adi,
        dateLabel,
        timeRange,
        customerName: name,
        price: service.fiyat_tl,
        startIso: state.selectedSlot.baslangic,
        endIso: state.selectedSlot.bitis,
      });
      goToStep(4);
      return;
    }

    state.submitting = true;
    el.submitBookingBtn.disabled = true;
    el.submitBookingBtn.textContent = 'Randevu Oluşturuluyor...';

    try {
      const base = CONFIG.API_BASE_URL.replace(/\/$/, '');
      const res = await fetch(`${base}/web-randevu-olustur`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          isletme_id: CONFIG.ISLETME_ID,
          calisan_id: staff.calisan_id,
          hizmet_id: service.hizmet_id,
          baslangic: state.selectedSlot.baslangic,
          musteri_adi: name,
          musteri_telefon: phone90,
        }),
      });
      const data = await res.json();

      if (res.status === 409) {
        goToStep(2);
        await fetchSlotsForCurrentSelection();
        showToast(data.message || 'Seçilen saat doldu, lütfen başka bir saat seçin.');
        return;
      }

      if (!res.ok || !data.ok) {
        el.formError.textContent = data.message || 'Randevu kaydedilemedi. Lütfen tekrar deneyin.';
        el.formError.classList.remove('hidden');
        return;
      }

      const finalPrice = data.fiyat_tl !== null && data.fiyat_tl !== undefined
        ? Number(data.fiyat_tl)
        : service.fiyat_tl;

      renderReceipt({
        code: String(data.randevu_id),
        staffName: data.calisan_adi || staff.calisan_adi,
        serviceName: data.hizmet_adi || service.hizmet_adi,
        dateLabel,
        timeRange,
        customerName: name,
        price: finalPrice,
        startIso: data.baslangic || state.selectedSlot.baslangic,
        endIso: data.bitis || state.selectedSlot.bitis,
      });
      goToStep(4);
    } catch {
      el.formError.textContent = 'Sunucuya ulaşılamadı. Lütfen bağlantınızı kontrol edin.';
      el.formError.classList.remove('hidden');
    } finally {
      state.submitting = false;
      el.submitBookingBtn.disabled = false;
      el.submitBookingBtn.textContent = 'Randevuyu Onayla';
    }
  }

  function applyUrlPrefills() {
    const phoneSource = state.prefilledPhone || PARAM_TEL;
    if (phoneSource && !el.customerPhone.value.trim()) {
      el.customerPhone.value = formatPhoneInput(phoneSource);
    }
    if (PARAM_NAME && !el.customerName.value.trim()) {
      el.customerName.value = PARAM_NAME;
    }
  }

  function resetFlow() {
    state.selectedServiceId = null;
    syncSelectionToCategory();
    state.selectedDateIso = null;
    state.selectedSlot = null;
    state.lastReceipt = null;
    el.customerName.value = '';
    el.customerPhone.value = '';
    applyUrlPrefills();
    el.kvkkCheck.checked = false;
    el.formError.classList.add('hidden');
    renderSalonHeader();
    renderServices();
    renderStaffPreview();
    goToStep(1);
  }

  // ==================== INIT ====================
  renderSalonHeader();
  renderServices();
  renderStaffPreview();
  applyUrlPrefills();
  bindEvents();
  loadSalonInfoFromApiIfEnabled();
  setInterval(renderSalonStatus, 60000);

  window.FruttiApp = {
    reset: resetFlow,
    getState: () => ({ ...state }),
  };
})();
