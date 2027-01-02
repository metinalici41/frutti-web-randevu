(() => {
  const URL_PARAMS = new URLSearchParams(window.location.search);
  const IS_DEMO_PATH = /^\/demo(?:\/|$)/i.test(window.location.pathname || '');
  const IS_DEMO_MODE = URL_PARAMS.get('demo') === '1' || IS_DEMO_PATH;
  const PARAM_SALON = (URL_PARAMS.get('salon') || '').trim();
  const PARAM_TEL = (URL_PARAMS.get('tel') || '').trim();
  const PARAM_NAME = (URL_PARAMS.get('ad') || '').trim();
  const PARAM_KATEGORILER = (URL_PARAMS.get('kategoriler') || '').trim();
  const PARAM_KATEGORI = (URL_PARAMS.get('kategori') || '').trim().toLowerCase();
  const PARAM_DURUM = (URL_PARAMS.get('durum') || '').trim().toLowerCase();

  const CATEGORY_META = {
    erkek: { label: 'Bay', heading: 'Bay Kuaförü' },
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

  const IS_CUSTOM_MZPRIVE_HOST = /(^|\.)(mzprive|muhammetzengin)/i.test(window.location.hostname || '');

  const SALON_SLUGS = {
    zarif: 'frutti_kuafor',
    zarif_kuafor: 'frutti_kuafor',
    frutti: 'frutti_kuafor',
    frutti_kuafor: 'frutti_kuafor',
    mzprive: 'muhammetzenginprive',
    muhammetzenginprive: 'muhammetzenginprive',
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

  const RESOLVED_ISLETME_ID = PARAM_SALON || PATH_SALON || (IS_CUSTOM_MZPRIVE_HOST ? 'muhammetzenginprive' : 'frutti_kuafor');
  const IS_MZPRIVE = !IS_DEMO_MODE && RESOLVED_ISLETME_ID === 'muhammetzenginprive';

  const CONFIG = {
    // ?demo=1 ile açıldığında (video stüdyosu) veritabanına dokunmadan demo modunda çalışır.
    API_BASE_URL: IS_DEMO_MODE ? '' : 'https://n8n.metinruzgar.com/webhook',
    WEBHOOK_PREFIX: IS_MZPRIVE ? 'mzprive-' : '',
    ISLETME_ID: RESOLVED_ISLETME_ID,
    WHATSAPP_NUMBER: IS_MZPRIVE ? '905315464120' : '905397851188',
  };

  const DEFAULT_SALON = IS_MZPRIVE
    ? {
        isletme_id: 'muhammetzenginprive',
        isletme_adi: 'MUHAMMET ZENGİN PRIVÉ',
        adres: 'Çalışma saatleri • Pzt–Cmt 09:00 – 20:45',
        aktif_kategoriler: ['erkek'],
        konum_lat: 40.7811008,
        konum_lng: 29.9735989,
        konum_adres: 'Mars Kocaeli İş ve Yaşam Merkezi, Yahyakaptan, Kara Yolu Cd., 41050 İzmit/Kocaeli',
        konum_maps_url: 'https://www.google.com/maps/search/?api=1&query=MUHAMMMET%20ZENG%C4%B0N%20PRIV%C3%89&query_place_id=ChIJswZBGSVPyxQRXQmQcdaJvz0',
        konum_embed_url: 'https://maps.google.com/maps?cid=4449426510986611037&z=17&hl=tr&output=embed',
        acilis_saat: 9,
        kapanis_saat: 20.75,
        acilis_metin: '09:00',
        kapanis_metin: '20:45',
        durum_override: null,
        su_an_acik: null,
      }
    : {
        isletme_id: IS_DEMO_PATH ? 'demo_isletme' : 'frutti_kuafor',
        isletme_adi: IS_DEMO_PATH ? 'CANLI DEMO' : 'ZARİF KUAFÖR',
        adres: 'Çalışma saatleri • Pzt–Cmt 09:00 – 19:00',
        aktif_kategoriler: ['erkek', 'bayan'],
        konum_lat: 40.7654,
        konum_lng: 29.9408,
        konum_adres: IS_DEMO_PATH ? 'Canlı Demo Ortamı • metinruzgar.com' : 'İzmit Merkez, Kocaeli',
        acilis_saat: 9,
        kapanis_saat: 19,
        acilis_metin: '09:00',
        kapanis_metin: '19:00',
        durum_override: null,
        su_an_acik: null,
      };

  const DEFAULT_SERVICES = IS_MZPRIVE
    ? [
        { hizmet_id: 'sac_tirasi', hizmet_adi: 'Modern Saç Kesimi', sure_dakika: 45, fiyat_tl: 500, kategori: 'erkek' },
        { hizmet_id: 'sakal_tirasi', hizmet_adi: 'Sakal Tasarımı', sure_dakika: 30, fiyat_tl: 350, kategori: 'erkek' },
        { hizmet_id: 'sac_sakal', hizmet_adi: 'Modern Saç Kesimi & Sakal Tasarımı', sure_dakika: 60, fiyat_tl: 800, kategori: 'erkek' },
        { hizmet_id: 'yikama_fon', hizmet_adi: 'Saç Şekillendirme', sure_dakika: 30, fiyat_tl: 300, kategori: 'erkek' },
        { hizmet_id: 'bakim_uygulamalari', hizmet_adi: 'Bakım Uygulamaları', sure_dakika: 30, fiyat_tl: 400, kategori: 'erkek' },
        { hizmet_id: 'cocuk_kesim', hizmet_adi: 'Çocuk Saç Kesimi', sure_dakika: 30, fiyat_tl: 400, kategori: 'erkek' },
        { hizmet_id: 'vip_paketi', hizmet_adi: 'Premium Erkek Bakım Paketi', sure_dakika: 120, fiyat_tl: 1500, kategori: 'erkek' },
      ]
    : [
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

  // Bir paket secildiginde kapsadigi alt hizmetler veya ayni anda secilemeyen hizmetler
  const PACKAGE_INCLUDES = {
    sac_sakal: ['sac_tirasi', 'sakal_tirasi'],
    sac_sakal_maske: ['sac_tirasi', 'sakal_tirasi', 'sac_sakal'],
    damat_paketi: ['sac_tirasi', 'sakal_tirasi', 'sac_sakal', 'yikama_fon', 'sac_sakal_maske'],
    vip_paketi: ['sac_tirasi', 'sakal_tirasi', 'sac_sakal', 'yikama_fon', 'sac_sakal_maske', 'bakim_uygulamalari', 'damat_paketi'],
    bayan_gelin_basi: ['bayan_fon'],
  };

  const MUTUAL_EXCLUSIONS = [
    ['bayan_dip_boya', 'bayan_komple_boya'],
  ];

  const SERVICE_BG_ICONS = {
    sac_tirasi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 28 C15 17 20 9 33 9 C42 9 49 13 50 20 C50.5 23 49 26 47.5 28 C46 23 42 20 35 20 C27 20 21 22 18 28 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 16 C29 12.5 39 12.5 45 16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M25 19.5 C31 17 38 17 43 19.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M18 28 L18 35 C18 44.5 24 53 32 54.5 C40 53 46 44.5 46 35 L46 28" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 31 C15 31 14.5 34 15.5 37 C16 38.5 17 39.5 18 39.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M46 31 C49 31 49.5 34 48.5 37 C48 38.5 47 39.5 46 39.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    sakal_tirasi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 33 L18 24 C18 14.5 24 9.5 32 9.5 C40 9.5 46 14.5 46 24 L46 33" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23.5 16 C25.5 13.5 28.5 12.5 31.5 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/><path d="M18 27 C15 27 14.5 30 15.5 33 C16 34.5 17 35.5 18 35.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M46 27 C49 27 49.5 30 48.5 33 C48 34.5 47 35.5 46 35.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M17.5 32 C17 44 22.5 54.5 32 56 C41.5 54.5 47 44 46.5 32 L43.5 32 C42.5 37.5 39.5 40 36 39 C34 38.5 33 37.2 32 37.2 C31 37.2 30 38.5 28 39 C24.5 40 21.5 37.5 20.5 32 Z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M23.5 40.5 C26 37 29.5 37 32 39 C34.5 37 38 37 40.5 40.5 C38 42.8 34.5 42 32 40.6 C29.5 42 26 42.8 23.5 40.5 Z" fill="currentColor" fill-opacity="0.52" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
    sac_sakal: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 26 C15 16 21 9 32 9 C42 9 49 14 49 23 C49 26 48 28 46 30 L44 23 C41 19 36 18 31 18 C25 18 21 20 19 25 L17 30 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 33 C18 45 23 55 32 56 C41 55 46 45 46 33 L43 33 C42 38 39 40 36 39 C34 38.5 33 37.5 32 37.5 C31 37.5 30 38.5 28 39 C25 40 22 38 21 33 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 39.5 C26.5 36.5 29.5 37 32 38.5 C34.5 37 37.5 36.5 40 39.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    yikama_fon: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 24 C12 18 17 14 24 14 L42 18 L42 30 L24 34 C17 34 12 30 12 24 Z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 34 L19 49 C18.7 50.8 20 52 21.8 52 L25 52 C26.5 52 27.6 50.8 27.9 49.3 L30 33" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><circle cx="22" cy="24" r="3.5" stroke="currentColor" stroke-width="2"/><path d="M46 19 C49 17 52 17 55 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 24 C50 22 53 22 57 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 29 C49 27 52 27 55 29" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M46 39 C46 39 42 44.5 42 47 C42 49.2 43.8 51 46 51 C48.2 51 50 49.2 50 47 C50 44.5 46 39 46 39 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2"/></svg>`,
    sac_sakal_maske: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.5 24 C20.5 19.5 25 17.5 32 17.5 C39 17.5 43.5 19.5 43.5 24 L43.5 34 C43.5 43 38.5 50.5 32 52 C25.5 50.5 20.5 43 20.5 34 Z M23.3 28 C23.3 26.8 24.7 26.2 26.5 26.2 C28.3 26.2 29.7 26.8 29.7 28 C29.7 29.2 28.3 29.8 26.5 29.8 C24.7 29.8 23.3 29.2 23.3 28 Z M34.3 28 C34.3 26.8 35.7 26.2 37.5 26.2 C39.3 26.2 40.7 26.8 40.7 28 C40.7 29.2 39.3 29.8 37.5 29.8 C35.7 29.8 34.3 29.2 34.3 28 Z M32 32.5 C33.5 34 34.4 35.5 34 36.8 C33.6 37.5 32.9 37.7 32 37.7 C31.1 37.7 30.4 37.5 30 36.8 C29.6 35.5 30.5 34 32 32.5 Z M27.2 43.5 C27.2 42.3 29.3 41.6 32 41.6 C34.7 41.6 36.8 42.3 36.8 43.5 C36.8 44.7 34.7 45.4 32 45.4 C29.3 45.4 27.2 44.7 27.2 43.5 Z" fill="currentColor" fill-opacity="0.34" fill-rule="evenodd" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M53 14 L54.3 17.2 L57.5 18.5 L54.3 19.8 L53 23 L51.7 19.8 L48.5 18.5 L51.7 17.2 Z" fill="currentColor" fill-opacity="0.58"/><path d="M11 43 L12 45.6 L14.6 46.6 L12 47.6 L11 50.2 L10 47.6 L7.4 46.6 L10 45.6 Z" fill="currentColor" fill-opacity="0.48"/></svg>`,
    bakim_uygulamalari: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.5 24 C20.5 19.5 25 17.5 32 17.5 C39 17.5 43.5 19.5 43.5 24 L43.5 34 C43.5 43 38.5 50.5 32 52 C25.5 50.5 20.5 43 20.5 34 Z M23.3 28 C23.3 26.8 24.7 26.2 26.5 26.2 C28.3 26.2 29.7 26.8 29.7 28 C29.7 29.2 28.3 29.8 26.5 29.8 C24.7 29.8 23.3 29.2 23.3 28 Z M34.3 28 C34.3 26.8 35.7 26.2 37.5 26.2 C39.3 26.2 40.7 26.8 40.7 28 C40.7 29.2 39.3 29.8 37.5 29.8 C35.7 29.8 34.3 29.2 34.3 28 Z M32 32.5 C33.5 34 34.4 35.5 34 36.8 C33.6 37.5 32.9 37.7 32 37.7 C31.1 37.7 30.4 37.5 30 36.8 C29.6 35.5 30.5 34 32 32.5 Z M27.2 43.5 C27.2 42.3 29.3 41.6 32 41.6 C34.7 41.6 36.8 42.3 36.8 43.5 C36.8 44.7 34.7 45.4 32 45.4 C29.3 45.4 27.2 44.7 27.2 43.5 Z" fill="currentColor" fill-opacity="0.34" fill-rule="evenodd" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M53 14 L54.3 17.2 L57.5 18.5 L54.3 19.8 L53 23 L51.7 19.8 L48.5 18.5 L51.7 17.2 Z" fill="currentColor" fill-opacity="0.58"/><path d="M11 43 L12 45.6 L14.6 46.6 L12 47.6 L11 50.2 L10 47.6 L7.4 46.6 L10 45.6 Z" fill="currentColor" fill-opacity="0.48"/></svg>`,
    damat_paketi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M23 15 L12 20 C9.5 21.2 8.5 23.5 9 26.5 L12 53 C12.3 55 13.8 56 15.8 56 L48.2 56 C50.2 56 51.7 55 52 53 L55 26.5 C55.5 23.5 54.5 21.2 52 20 L41 15" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M23 15 L32 39 L20 31 L23.5 27 L19 25 L23 15 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M41 15 L32 39 L44 31 L40.5 27 L45 25 L41 15 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M23 15 L28.5 20.5 M41 15 L35.5 20.5 M32 39 L32 56" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M25.5 18.5 L30.5 21 L30.5 23 L25.5 25.5 Z" fill="currentColor" fill-opacity="0.65" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M38.5 18.5 L33.5 21 L33.5 23 L38.5 25.5 Z" fill="currentColor" fill-opacity="0.65" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="30.2" y="20.2" width="3.6" height="3.6" rx="1" fill="currentColor"/><path d="M39.5 38.5 L47.5 38.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M40.5 38.5 L43 34.5 L46.5 38.5" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="32" cy="29.5" r="1.2" fill="currentColor"/><circle cx="32" cy="34" r="1.2" fill="currentColor"/><circle cx="32" cy="44" r="1.6" fill="currentColor"/><circle cx="32" cy="50" r="1.6" fill="currentColor"/></svg>`,
    vip_paketi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11 45 L15 22 L25 32 L32 17 L39 32 L49 22 L53 45 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><rect x="12" y="45" width="40" height="6" rx="2.5" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="2.2"/><circle cx="15" cy="19" r="2.2" fill="currentColor"/><circle cx="32" cy="14" r="2.6" fill="currentColor"/><circle cx="49" cy="19" r="2.2" fill="currentColor"/></svg>`,
    bayan_sac_kesim: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M28 9 C18 9.5 11.5 17 11 28 C10.5 37 13 44 9.5 51 C14.5 54 20 52 22 46 C20.5 41 20.5 34 21.5 28 C25 26 29.5 23 33 19.5 C36 22.5 40 24.5 43.5 26 C44 33 43.5 41 42 46 C44 52 49.5 54 54.5 51 C51 44 53.5 37 53 28 C52.5 17 45 8.5 33 8.5 C31 8.5 29.5 8.7 28 9 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M16 24 C14.5 31 16.5 38 14.5 46 M48 24 C49.5 31 47.5 38 49.5 46 M23 14.5 C27 12.5 33 12 39 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M21.5 28 C21.5 38 25.5 46.5 32 47.5 C38.5 46.5 42.5 38 42.5 27" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M28.5 47.5 L28 53.5 M35.5 47.5 L36 53.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    bayan_fon: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 21 C10 15.5 14.5 12 21 12 L36 15.5 L36 26.5 L21 30 C14.5 30 10 26.5 10 21 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M36 15.5 L40.5 14.5 L40.5 27.5 L36 26.5 Z" fill="currentColor" fill-opacity="0.42" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19 30 L16 44 C15.7 45.6 16.9 47 18.5 47 L21.5 47 C23 47 24.1 45.9 24.4 44.4 L26.5 29" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="19.5" cy="21" r="3.2" stroke="currentColor" stroke-width="1.9"/><path d="M44 16 C47 13.5 51 18.5 54 16 M45 21.5 C48 19 52 24 55 21.5 M44 27 C47 24.5 51 29.5 54 27" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="35" y="34" width="16" height="9" rx="4.5" transform="rotate(-32 43 38.5)" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.1"/><path d="M36.5 43 L28 48.5 C26.8 49.3 26.5 50.8 27.3 52 C28.1 53.2 29.6 53.5 30.8 52.7 L39.5 47" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 33 L36.5 30.5 M43 31 L42 28.5 M48 31.5 L48.5 29 M46 44.5 L47.5 47 M51 41.5 L53 43.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    bayan_dip_boya: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 36 C12 20 18 12 27 12 C36 12 42 20 42 36 C38 39 34 39 31 36 L31 23 C29.5 20 27 19 27 19 C27 19 24.5 20 23 23 L23 36 C20 39 16 39 12 36 Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M27 12 L27 25 M27 16 L21 18 M27 20 L20 22 M27 16 L33 18 M27 20 L34 22" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M33 27 L41 21 L47 28 L38 33 Z" fill="currentColor" fill-opacity="0.45" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M43 30 L55 49 C55.8 50.3 55.4 52 54.1 52.8 C52.8 53.6 51.1 53.2 50.3 51.9 L39 32.5" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M18 43 C18 43 13 48.5 13 51.5 C13 54.2 15.2 56.2 18 56.2 C20.8 56.2 23 54.2 23 51.5 C23 48.5 18 43 18 43 Z" fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="2"/></svg>`,
    bayan_komple_boya: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 34 L48 34 L44.5 48 C43.6 51.2 40.8 53.5 37.5 53.5 L24.5 53.5 C21.2 53.5 18.4 51.2 17.5 48 Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M9 34 L51 34" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M14 37 C10 37 9.5 42 13.5 43.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M19 34 C21 29.5 26 28.5 30 31 C33 28.5 37.5 29.5 39.5 34" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M37 33 L47 13 C47.7 11.7 49.3 11.2 50.6 11.9 C51.9 12.6 52.3 14.2 51.6 15.5 L42 34" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M14 14 L21 10 L29 22 L23 26 Z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M25.5 24 L27.5 27" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="29" cy="29.5" r="1.6" fill="currentColor"/><path d="M53 20 L54.2 23.2 L57.4 24.4 L54.2 25.6 L53 28.8 L51.8 25.6 L48.6 24.4 L51.8 23.2 Z" fill="currentColor" fill-opacity="0.55"/></svg>`,
    bayan_ombre_balyaj: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M31 9 C21 9 15 16 15 27 C15 29 15.5 31 16.5 32.5 C21 29.5 26 28.5 31 30.5 C36 32.5 41 31.5 46 28.5 C46.8 26.5 47 24.5 47 22.5 C46 14 40 9 31 9 Z" fill="currentColor" fill-opacity="0.44" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M16.5 32.5 C19 39 14 46 17 53 C22 56 28 53 31 48 C34 53 40 56 45 53 C48 46 43 39 46 28.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 33 C24 39 20 45 23 50 M31 33 C33 38 30 43 31 48 M40 32 C38 38 42 44 39 50" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M52 15 L53.8 19.2 L58 21 L53.8 22.8 L52 27 L50.2 22.8 L46 21 L50.2 19.2 Z" fill="currentColor" fill-opacity="0.6"/><path d="M11 39 L12.2 42 L15.2 43.2 L12.2 44.4 L11 47.4 L9.8 44.4 L6.8 43.2 L9.8 42 Z" fill="currentColor" fill-opacity="0.5"/></svg>`,
    bayan_keratin_bakim: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 7 C22 7 16 13 17 21 C18 26 11.5 29 12.5 36 C13.5 42 18.5 44 15.5 51 C18 55.5 25 56.5 32 54 C39 56.5 46 55.5 48.5 51 C45.5 44 50.5 42 51.5 36 C52.5 29 46 26 47 21 C48 13 42 7 32 7 Z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M25 11 C21 17 25 22 20 29 C16 35 23 41 20 51 M32 10 C29 18 35 25 30 33 C26 40 34 46 31 53 M39 11 C43 17 39 22 44 29 C48 35 41 41 44 51" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M54 12 L55.4 15.5 L59 17 L55.4 18.5 L54 22 L52.6 18.5 L49 17 L52.6 15.5 Z" fill="currentColor" fill-opacity="0.6"/><path d="M9 43 L10.2 45.8 L13 47 L10.2 48.2 L9 51 L7.8 48.2 L5 47 L7.8 45.8 Z" fill="currentColor" fill-opacity="0.5"/></svg>`,
    bayan_gelin_basi: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 14 C25 11 29.5 11.5 32 15.5 C34.5 11.5 39 11 42 14 L38.5 27.5 L25.5 27.5 Z" fill="currentColor" fill-opacity="0.42" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M22 14 C18 15.5 16 18.5 17 22 C19.5 21.5 22 20 23.5 18.5 M42 14 C46 15.5 48 18.5 47 22 C44.5 21.5 42 20 40.5 18.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 15 L29 27 M36 15 L35 27" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/><path d="M24.5 27.5 L39.5 27.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="32" cy="27.5" r="2" fill="currentColor"/><path d="M25.5 27.5 C17 34 11 44 8.5 55 C14 58 19.5 56 24 57.5 C28.5 56 32 58 32 58 C32 58 35.5 56 40 57.5 C44.5 56 50 58 55.5 55 C53 44 47 34 38.5 27.5 Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M29 29 C24.5 39 20.5 48 18.5 56.5 M32 29.5 L32 57.5 M35 29 C39.5 39 43.5 48 45.5 56.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/><path d="M12 51.5 C18 53.5 25 52 32 53.5 C39 52 46 53.5 52 51.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2.5 2.5" opacity="0.7"/><path d="M52 10 L53.4 13.4 L56.8 14.8 L53.4 16.2 L52 19.6 L50.6 16.2 L47.2 14.8 L50.6 13.4 Z" fill="currentColor" fill-opacity="0.58"/><path d="M12 11 L13 13.5 L15.5 14.5 L13 15.5 L12 18 L11 15.5 L8.5 14.5 L11 13.5 Z" fill="currentColor" fill-opacity="0.45"/></svg>`,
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

  const DEFAULT_STAFF = IS_DEMO_MODE
    ? [
        { calisan_id: 'metin_001', calisan_adi: 'Metin', unvan: 'Bay Kuaförü', kisaltma: 'MT', kategori: 'erkek', aktif_izin: null, izinler: [] },
        { calisan_id: 'kerem_001', calisan_adi: 'Kerem', unvan: 'Bay Kuaförü', kisaltma: 'KR', kategori: 'erkek', aktif_izin: null, izinler: [] },
        { calisan_id: 'elif_001', calisan_adi: 'Elif', unvan: 'Bayan Kuaförü', kisaltma: 'EL', kategori: 'bayan', aktif_izin: null, izinler: [] },
        { calisan_id: 'selin_001', calisan_adi: 'Selin', unvan: 'Bayan Kuaförü', kisaltma: 'SL', kategori: 'bayan', aktif_izin: null, izinler: [] },
      ]
    : [
        { calisan_id: 'metin_001', calisan_adi: 'Metin', unvan: 'Bay Kuaförü', kisaltma: 'MT', kategori: 'erkek', aktif_izin: null, izinler: [] },
        { calisan_id: 'elif_001', calisan_adi: 'Elif', unvan: 'Bayan Kuaförü', kisaltma: 'EL', kategori: 'bayan', aktif_izin: null, izinler: [] },
      ];

  const GALLERY_ITEMS = IS_MZPRIVE
    ? {
        erkek: [
          { id: 'mzprive_gal_g1', img: '/gallery/mzprive-1.jpg', title: 'Modern Saç Kesimi & Stil', subtitle: 'Modern Saç Kesimi · 45 dk', serviceId: 'sac_tirasi' },
          { id: 'mzprive_gal_g2', img: '/gallery/mzprive-2.jpg', title: 'Saç & Sakal Tasarımı', subtitle: 'Modern Saç Kesimi & Sakal Tasarımı · 60 dk', serviceId: 'sac_sakal' },
          { id: 'mzprive_gal_g3', img: '/gallery/mzprive-3.jpg', title: 'Skin Fade & Çizgi Tasarım', subtitle: 'Modern Saç Kesimi · 45 dk', serviceId: 'sac_tirasi' },
          { id: 'mzprive_gal_g4', img: '/gallery/mzprive-4.jpg', title: 'Privé Salon & Koltuklar', subtitle: 'Kişiye Özel Premium Bakım Deneyimi', serviceId: 'vip_paketi' },
          { id: 'mzprive_gal_g5', img: '/gallery/mzprive-5.jpg', title: 'Konforlu VIP Lounge', subtitle: 'Misafir Dinlenme & İkram Alanı', serviceId: null },
          { id: 'mzprive_gal_g6', img: '/gallery/mzprive-6.jpg', title: 'Profesyonel Kesim & Şekillendirme', subtitle: 'Saç Şekillendirme · 30 dk', serviceId: 'yikama_fon' },
          { id: 'mzprive_gal_g7', img: '/gallery/mzprive-7.jpg', title: 'Muhammet Zengin Privé', subtitle: 'Kurucu · VIP Saç & Sakal Tasarım', serviceId: null },
          { id: 'mzprive_gal_g8', img: '/gallery/mzprive-8.jpg', title: 'Mars Kocaeli İş ve Yaşam Merkezi', subtitle: 'Yahyakaptan, Kara Yolu Cd. · İzmit', serviceId: null },
        ],
        bayan: [],
      }
    : {
        erkek: [
          { id: 'gal_def_e1', img: '/gallery/erkek-1.jpg', title: 'Modern Fade & Kesim', subtitle: 'Saç Kesimi · 45 dk', serviceId: 'sac_tirasi' },
          { id: 'gal_def_e2', img: '/gallery/erkek-2.jpg', title: 'Sakal Tasarımı', subtitle: 'Saç / Sakal Kesimi · 60 dk', serviceId: 'sac_sakal' },
          { id: 'gal_def_e3', img: '/gallery/erkek-3.jpg', title: 'Cilt & Buhar Maskesi', subtitle: 'Saç / Sakal / Maske · 90 dk', serviceId: 'sac_sakal_maske' },
          { id: 'gal_def_e4', img: '/gallery/erkek-4.jpg', title: 'Damat & VIP Bakım', subtitle: 'Damat Tıraşı · 120 dk', serviceId: 'damat_paketi' },
        ],
        bayan: [
          { id: 'gal_def_b1', img: '/gallery/bayan-1.jpg', title: 'Katlı Kesim & Fön', subtitle: 'Saç Kesimi / Yıkama · 45 dk', serviceId: 'bayan_sac_kesim' },
          { id: 'gal_def_b2', img: '/gallery/bayan-2.jpg', title: 'Ombre & Balyaj', subtitle: 'Ombre / Balyaj · 180 dk', serviceId: 'bayan_ombre_balyaj' },
          { id: 'gal_def_b3', img: '/gallery/bayan-3.jpg', title: 'Keratin & Saç Bakımı', subtitle: 'Keratin / Saç Bakımı · 90 dk', serviceId: 'bayan_keratin_bakim' },
          { id: 'gal_def_b4', img: '/gallery/bayan-4.jpg', title: 'Gelin Saçı & Makyaj', subtitle: 'Gelin Saçı / Makyaj · 180 dk', serviceId: 'bayan_gelin_basi' },
        ],
      };

  function buildDefaultGalleryList() {
    return ['erkek', 'bayan'].flatMap((kat) =>
      (GALLERY_ITEMS[kat] || []).map((item) => ({
        id: item.id,
        kategori: kat,
        mediaType: 'image',
        medyaUrl: item.img,
        kapakUrl: null,
        title: item.title,
        subtitle: item.subtitle,
        serviceId: item.serviceId || null,
      })),
    );
  }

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
    activeTab: 'hizmetler',
    salon: { ...DEFAULT_SALON, aktif_kategoriler: initialCategories },
    activeCategories: initialCategories,
    selectedCategory: initialSelectedCategory,
    services: [...DEFAULT_SERVICES],
    staff: [...DEFAULT_STAFF],
    gallery: buildDefaultGalleryList(),
    selectedServiceIds: [],
    selectedStaffId: DEFAULT_STAFF.find((c) => c.kategori === initialSelectedCategory || c.kategori === 'ikisi')?.calisan_id || null,
    selectedDateIso: null,
    selectedSlot: null,
    availableSlots: [],
    slotsError: '',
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

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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
    kvkkSalonOwner: document.getElementById('kvkkSalonOwner'),
    heroWatermarkText: document.getElementById('heroWatermarkText'),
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
    lightboxVideo: document.getElementById('lightboxVideo'),
    lightboxTitle: document.getElementById('lightboxTitle'),
    lightboxSub: document.getElementById('lightboxSub'),
    lightboxSelectServiceBtn: document.getElementById('lightboxSelectServiceBtn'),
    step1Footer: document.getElementById('step1Footer'),
    selectedServiceChips: document.getElementById('selectedServiceChips'),
    footerServiceSummary: document.getElementById('footerServiceSummary'),
    footerServicePrice: document.getElementById('footerServicePrice'),
    toStep2Btn: document.getElementById('toStep2Btn'),
    heroBackBtn: document.getElementById('heroBackBtn'),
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
    openKvkkModalBtn: document.getElementById('openKvkkModalBtn'),
    kvkkModal: document.getElementById('kvkkModal'),
    kvkkBackdrop: document.getElementById('kvkkBackdrop'),
    kvkkCloseBtn: document.getElementById('kvkkCloseBtn'),
    kvkkAcceptBtn: document.getElementById('kvkkAcceptBtn'),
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
    demoToPanelBtn: document.getElementById('demoToPanelBtn'),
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
    const visibleIds = new Set(visibleServices.map((s) => s.hizmet_id));
    state.selectedServiceIds = state.selectedServiceIds.filter((id) => visibleIds.has(id));
    const visibleStaff = getVisibleStaff();
    if (!visibleStaff.some((c) => c.calisan_id === state.selectedStaffId)) {
      state.selectedStaffId = visibleStaff[0]?.calisan_id || null;
      state.selectedSlot = null;
    }
  }

  function getSelectedServices() {
    const selectedSet = new Set(state.selectedServiceIds);
    return getVisibleServices().filter((s) => selectedSet.has(s.hizmet_id));
  }

  function getSelectedSummary() {
    const services = getSelectedServices();
    if (services.length === 0) return null;
    const totalDuration = services.reduce((acc, s) => acc + (Number(s.sure_dakika) || 0), 0);
    const totalPrice = services.reduce((acc, s) => acc + (Number(s.fiyat_tl) || 0), 0);
    return {
      services,
      ids: services.map((s) => s.hizmet_id),
      count: services.length,
      totalDuration,
      totalPrice,
      combinedName: services.map((s) => s.hizmet_adi).join(' + '),
      primaryId: services[0].hizmet_id,
      hasVip: services.some((s) => s.hizmet_id === 'vip_paketi'),
    };
  }

  function getIncludedBySelected(serviceId) {
    const selected = getSelectedServices();
    return selected.find((pkg) => (PACKAGE_INCLUDES[pkg.hizmet_id] || []).includes(serviceId)) || null;
  }

  function findConflictingSelected(serviceId) {
    const selected = getSelectedServices();
    const includedList = PACKAGE_INCLUDES[serviceId] || [];
    return selected.filter((s) => {
      if (s.hizmet_id === serviceId) return false;
      if (includedList.includes(s.hizmet_id)) return true;
      return MUTUAL_EXCLUSIONS.some((pair) => pair.includes(serviceId) && pair.includes(s.hizmet_id));
    });
  }

  function toggleServiceSelection(serviceId, { onlyAdd = false } = {}) {
    const svc = getVisibleServices().find((s) => s.hizmet_id === serviceId);
    if (!svc) return;

    if (state.selectedServiceIds.includes(serviceId)) {
      if (onlyAdd) return;
      state.selectedServiceIds = state.selectedServiceIds.filter((id) => id !== serviceId);
      renderServices();
      return;
    }

    const includedBy = getIncludedBySelected(serviceId);
    if (includedBy) {
      showToast(`${svc.hizmet_adi} zaten ${includedBy.hizmet_adi} içinde yer alıyor`);
      return;
    }

    const conflicts = findConflictingSelected(serviceId);
    const conflictSet = new Set(conflicts.map((c) => c.hizmet_id));
    const nextIds = [...state.selectedServiceIds.filter((id) => !conflictSet.has(id)), serviceId];

    const visibleMap = Object.fromEntries(getVisibleServices().map((s) => [s.hizmet_id, s]));
    const nextDuration = nextIds.reduce((acc, id) => acc + (Number(visibleMap[id]?.sure_dakika) || 0), 0);
    if (nextDuration > 540) {
      showToast('Seçilen hizmetlerin toplam süresi günlük çalışma saatini aşıyor');
      return;
    }

    state.selectedServiceIds = nextIds;
    renderServices();
    if (conflicts.length > 0) {
      const removedNames = conflicts.map((c) => c.hizmet_adi).join(', ');
      showToast(`${removedNames} kaldırıldı, ${svc.hizmet_adi} seçildi`);
    }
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
  let lastSalonSyncAt = 0;
  let salonSyncInFlight = false;
  let paramKodConsumed = false;
  let urlPrefillConsumed = false;

  function scrubSensitiveUrlParams() {
    if (IS_DEMO_MODE || (window.DemoSession && window.DemoSession.getSession().isTimedDemo)) return;
    try {
      const url = new URL(window.location.href);
      let changed = false;
      ['kod', 'tel', 'ad'].forEach((k) => {
        if (url.searchParams.has(k)) {
          url.searchParams.delete(k);
          changed = true;
        }
      });
      if (RAW_PATH_KOD && /^[a-f0-9]{8,32}$/.test(RAW_PATH_KOD) && PATH_SEGMENTS.length >= 2) {
        url.pathname = '/' + PATH_SEGMENTS[0];
        changed = true;
      }
      if (changed && window.history && typeof window.history.replaceState === 'function') {
        const qs = url.searchParams.toString();
        window.history.replaceState(null, '', url.pathname + (qs ? `?${qs}` : '') + url.hash);
      }
    } catch {}
  }

  async function loadSalonInfoFromApiIfEnabled(options = {}) {
    if (!CONFIG.API_BASE_URL || salonSyncInFlight) return;
    salonSyncInFlight = true;
    try {
      const base = CONFIG.API_BASE_URL.replace(/\/$/, '');
      const qs = new URLSearchParams({ isletme_id: CONFIG.ISLETME_ID });
      if (PARAM_KOD && !paramKodConsumed) qs.set('kod', PARAM_KOD);
      const url = `${base}/${CONFIG.WEBHOOK_PREFIX}web-salon-bilgisi?${qs.toString()}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      lastSalonSyncAt = Date.now();
      if (data.isletme_adi) {
        state.salon.isletme_adi = data.isletme_adi.toLocaleUpperCase('tr-TR');
      }
      if (data.whatsapp_telefon) {
        const cleanWa = String(data.whatsapp_telefon).replace(/\D/g, '');
        if (cleanWa) state.salon.whatsapp_telefon = cleanWa;
      }
      if (data.musteri_telefon && !urlPrefillConsumed) {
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
      if (data.konum_maps_url) {
        state.salon.konum_maps_url = String(data.konum_maps_url).trim();
      }
      if (data.konum_embed_url) {
        state.salon.konum_embed_url = String(data.konum_embed_url).trim();
      }
      if (data.acilis_saat !== undefined && data.acilis_saat !== null) {
        state.salon.acilis_saat = Number(data.acilis_saat);
      }
      if (data.kapanis_saat !== undefined && data.kapanis_saat !== null) {
        state.salon.kapanis_saat = Number(data.kapanis_saat);
      }
      if (data.acilis_metin) {
        state.salon.acilis_metin = String(data.acilis_metin).trim();
      }
      if (data.kapanis_metin) {
        state.salon.kapanis_metin = String(data.kapanis_metin).trim();
      }
      if (state.salon.acilis_metin && state.salon.kapanis_metin) {
        state.salon.adres = `Çalışma saatleri • Pzt–Cmt ${state.salon.acilis_metin} – ${state.salon.kapanis_metin}`;
      }
      state.salon.durum_override = (data.durum_override === 'acik' || data.durum_override === 'kapali')
        ? data.durum_override
        : null;
      state.salon.su_an_acik = typeof data.su_an_acik === 'boolean' ? data.su_an_acik : null;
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
        state.staff = data.calisanlar.map((c) => {
          const kategori = normalizeCategory(c.kategori);
          const defaultRole = kategori === 'bayan'
            ? 'Bayan Kuaförü'
            : 'Bay Kuaförü';
          const rawUnvan = String(c.unvan || '').trim().replace(/^Erkek\s+Kuaförü$/i, 'Bay Kuaförü');
          return {
            calisan_id: c.calisan_id,
            calisan_adi: c.calisan_adi,
            unvan: rawUnvan || defaultRole,
            kisaltma: c.calisan_adi.slice(0, 2).toLocaleUpperCase('tr-TR'),
            kategori,
            aktif_izin: c.aktif_izin || null,
            izinler: Array.isArray(c.izinler) ? c.izinler : [],
          };
        });
      }
      if (Array.isArray(data.galeri)) {
        state.gallery = data.galeri.map((g) => ({
          id: g.oge_id,
          kategori: normalizeCategory(g.kategori),
          mediaType: g.medya_tipi === 'video' ? 'video' : 'image',
          medyaUrl: g.medya_url,
          kapakUrl: g.kapak_url || null,
          title: g.baslik || '',
          subtitle: g.alt_baslik || '',
          serviceId: g.hizmet_id || null,
        }));
      }
      syncSelectionToCategory();
      renderSalonHeader();
      renderServices();
      renderStaffPreview();
      if (state.step === 2) {
        const prevDateIso = state.selectedDateIso;
        renderDateStrip();
        if (state.selectedDateIso !== prevDateIso) {
          state.selectedSlot = null;
          await fetchSlotsForCurrentSelection();
        }
      }
    } catch {
      if (CONFIG.API_BASE_URL && !options.silent) {
        showToast('Canlı bağlantı kurulamadı, demo verisi gösteriliyor');
      }
    } finally {
      salonSyncInFlight = false;
    }
  }

  function timeToMins(hhmm) {
    const parts = String(hhmm || '00:00').split(':');
    return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
  }

  function buildDemoSlots(dateIso, staffId, durationMins) {
    const nowIst = getIstanbulNowParts();
    const isToday = dateIso === nowIst.dateIso;
    const nowTotalMins = nowIst.hour * 60 + nowIst.minute;
    const closeMins = 19 * 60;
    const demoSession = window.DemoSession ? window.DemoSession.getSession() : { isTimedDemo: false };
    const busyRanges = [];

    if (demoSession.isTimedDemo && window.DemoSession) {
      const sandbox = window.DemoSession.loadSandbox();
      const appts = sandbox && Array.isArray(sandbox.randevular) ? sandbox.randevular : [];
      appts.forEach((a) => {
        if (a.tarih !== dateIso || String(a.calisan_id) !== String(staffId)) return;
        if (!['planlandi', 'basladi', 'tamamlandi'].includes(a.etkin_durum)) return;
        const startM = timeToMins(a.baslangic_saat);
        const endM = a.bitis_saat ? timeToMins(a.bitis_saat) : startM + 30;
        busyRanges.push([startM, endM]);
      });
    } else {
      const busyMap = {
        metin_001: ['10:00', '14:30', '16:00'],
        kerem_001: ['11:00', '15:00'],
        elif_001: ['11:30', '15:00'],
        selin_001: ['10:30', '14:00', '16:30'],
      };
      (busyMap[staffId] || ['11:00', '15:30']).forEach((lbl) => {
        const startM = timeToMins(lbl);
        busyRanges.push([startM, startM + 30]);
      });
      const legacyCatalog = window.DemoSession && window.DemoSession.loadLegacyCatalog
        ? window.DemoSession.loadLegacyCatalog()
        : null;
      if (legacyCatalog && Array.isArray(legacyCatalog.randevular)) {
        legacyCatalog.randevular.forEach((a) => {
          if (a.tarih !== dateIso || String(a.calisan_id) !== String(staffId)) return;
          if (!['planlandi', 'basladi', 'tamamlandi'].includes(a.etkin_durum)) return;
          const startM = timeToMins(a.baslangic_saat);
          const endM = a.bitis_saat ? timeToMins(a.bitis_saat) : startM + 30;
          busyRanges.push([startM, endM]);
        });
      }
    }

    const slots = [];
    for (let mins = 9 * 60; mins + durationMins <= closeMins; mins += 30) {
      const label = formatMinutesToHHMM(mins);
      if (isToday && mins <= nowTotalMins + 15) continue;
      const endMins = mins + durationMins;
      const endLabel = formatMinutesToHHMM(endMins);
      const overlaps = busyRanges.some(([bStart, bEnd]) => mins < bEnd && endMins > bStart);
      slots.push({
        saat: label,
        bitis_saat: endLabel,
        baslangic: `${dateIso}T${label}:00+03:00`,
        bitis: `${dateIso}T${endLabel}:00+03:00`,
        uygun: !overlaps,
      });
    }
    return slots;
  }

  async function fetchSlotsForCurrentSelection() {
    const summary = getSelectedSummary();
    const staff = getSelectedStaff();
    state.slotsError = '';
    if (!summary) return;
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
      state.availableSlots = buildDemoSlots(state.selectedDateIso, staff.calisan_id, summary.totalDuration);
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
        hizmet_id: summary.primaryId,
        hizmet_ids: summary.ids.join(','),
        tarih: state.selectedDateIso,
      });
      const res = await fetch(`${base}/${CONFIG.WEBHOOK_PREFIX}web-uygun-saatler?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.uygun_saatler)) {
        state.availableSlots = [];
        state.slotsError = 'Uygun saatler şu an alınamadı. Lütfen tekrar deneyin.';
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
      state.availableSlots = [];
      state.slotsError = 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.';
    }

    el.slotStatusHint.textContent = state.slotsError ? 'Bağlantı hatası' : '30 dk aralıklar';
    renderTimeGrid();
  }

  // ==================== RENDERING ====================
  function renderCategoryBadges() {
    if (!el.categoryBadges) return;
    if (state.activeCategories.length <= 1) {
      el.categoryBadges.innerHTML = '';
      el.categoryBadges.style.display = 'none';
      return;
    }
    el.categoryBadges.style.display = '';
    el.categoryBadges.innerHTML = state.activeCategories
      .map((cat) => {
        const active = cat === state.selectedCategory;
        const label = CATEGORY_META[cat]?.label || cat;
        return `<button type="button" class="tag-pill category-pill ${active ? 'active' : ''}" data-category="${escapeHtml(cat)}" role="tab" aria-selected="${active}">${escapeHtml(label)}</button>`;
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
      const targetSrc = state.salon.konum_embed_url
        || `https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=tr&output=embed`;
      if (el.salonMapFrame.getAttribute('src') !== targetSrc) {
        el.salonMapFrame.setAttribute('src', targetSrc);
      }
    }
    if (el.googleMapsBtn) {
      el.googleMapsBtn.href = state.salon.konum_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    if (el.appleMapsBtn) {
      el.appleMapsBtn.href = `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(title)}`;
    }
    if (el.yandexMapsBtn) {
      const yandexZoom = IS_MZPRIVE ? 17 : 16;
      el.yandexMapsBtn.href = `https://yandex.com.tr/maps/?pt=${lng},${lat}&z=${yandexZoom}&l=map`;
    }
  }

  function isSalonOpenNow() {
    if (PARAM_DURUM === 'acik') return true;
    if (PARAM_DURUM === 'kapali') return false;
    if (state.salon.durum_override === 'acik') return true;
    if (state.salon.durum_override === 'kapali') return false;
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
    const openLabel = state.salon.acilis_metin || '09:00';
    const closeLabel = state.salon.kapanis_metin || '19:00';
    if (open) {
      if (indicator) indicator.innerHTML = '';
      if (label) label.textContent = 'Açık';
      el.salonStatusBadge.setAttribute('title', `Şu an açık • ${closeLabel}'e kadar`);
    } else {
      if (indicator) {
        indicator.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      }
      if (label) label.textContent = 'Kapalı';
      el.salonStatusBadge.setAttribute(
        'title',
        state.salon.durum_override === 'kapali'
          ? `İşletme bugün için kapatıldı • Pzt–Cmt ${openLabel} – ${closeLabel}`
          : `Şu an kapalı • Pzt–Cmt ${openLabel} – ${closeLabel}`,
      );
    }
  }

  let activeLightboxServiceId = null;

  function getVisibleGalleryItems() {
    const targetCat = state.selectedCategory === 'bayan' ? 'bayan' : 'erkek';
    return (Array.isArray(state.gallery) ? state.gallery : []).filter((item) => item.kategori === targetCat);
  }

  function renderGallery() {
    if (!el.galleryGrid) return;
    const isBayan = state.selectedCategory === 'bayan';
    const items = getVisibleGalleryItems();
    if (el.galleryHint) {
      el.galleryHint.textContent = isBayan
        ? 'Bayan kesim, renklendirme ve bakım modelleri'
        : 'Bay saç modelleri, sakal tasarımı ve bakım örnekleri';
    }
    if (items.length === 0) {
      el.galleryGrid.innerHTML = '<div class="time-empty" style="grid-column:1 / -1;">Bu bölüm için henüz galeri öğesi eklenmemiş.</div>';
      return;
    }
    el.galleryGrid.innerHTML = items
      .map((item) => {
        const isVideo = item.mediaType === 'video';
        const thumbHtml = isVideo
          ? (item.kapakUrl
              ? `<img src="${escapeHtml(item.kapakUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
              : `<video class="gallery-tile-video" src="${escapeHtml(item.medyaUrl)}#t=0.1" muted playsinline preload="metadata"></video>`)
          : `<img src="${escapeHtml(item.medyaUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />`;
        const playBadge = isVideo
          ? '<span class="gallery-play-badge" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg></span>'
          : '';
        return `
        <button type="button" class="gallery-tile" data-gallery-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.title)}">
          ${thumbHtml}
          ${playBadge}
          <div class="gallery-tile-scrim"></div>
          <div class="gallery-tile-meta">
            <span class="gallery-tile-title">${escapeHtml(item.title)}</span>
            ${item.subtitle ? `<span class="gallery-tile-tag">${escapeHtml(item.subtitle)}</span>` : ''}
          </div>
        </button>
      `;
      })
      .join('');
  }

  function openGalleryLightbox(item) {
    if (!el.galleryLightbox || !item) return;
    activeLightboxServiceId = item.serviceId || null;
    const isVideo = item.mediaType === 'video';
    if (el.lightboxVideo) {
      el.lightboxVideo.pause();
      if (isVideo) {
        el.lightboxVideo.src = item.medyaUrl;
        el.lightboxVideo.classList.remove('hidden');
        const playPromise = el.lightboxVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
      } else {
        el.lightboxVideo.removeAttribute('src');
        el.lightboxVideo.load();
        el.lightboxVideo.classList.add('hidden');
      }
    }
    if (el.lightboxImg) {
      if (isVideo) {
        el.lightboxImg.classList.add('hidden');
        el.lightboxImg.removeAttribute('src');
      } else {
        el.lightboxImg.src = item.medyaUrl;
        el.lightboxImg.alt = item.title;
        el.lightboxImg.classList.remove('hidden');
      }
    }
    if (el.lightboxTitle) el.lightboxTitle.textContent = item.title || '';
    if (el.lightboxSub) el.lightboxSub.textContent = item.subtitle || '';
    if (el.lightboxSelectServiceBtn) {
      el.lightboxSelectServiceBtn.classList.toggle('hidden', !activeLightboxServiceId);
    }
    el.galleryLightbox.classList.remove('hidden');
  }

  function closeGalleryLightbox() {
    if (!el.galleryLightbox) return;
    if (el.lightboxVideo) {
      el.lightboxVideo.pause();
      el.lightboxVideo.removeAttribute('src');
      el.lightboxVideo.load();
      el.lightboxVideo.classList.add('hidden');
    }
    el.galleryLightbox.classList.add('hidden');
    activeLightboxServiceId = null;
  }

  function openKvkkModal() {
    if (!el.kvkkModal) return;
    el.kvkkModal.classList.remove('hidden');
  }

  function closeKvkkModal() {
    if (!el.kvkkModal) return;
    el.kvkkModal.classList.add('hidden');
  }

  function activateTab(tabName) {
    state.activeTab = tabName;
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
    if (el.kvkkSalonOwner && (IS_DEMO_MODE || state.salon.isletme_adi)) {
      el.kvkkSalonOwner.textContent = IS_DEMO_MODE
        ? `${state.salon.isletme_adi || 'Demo İşletme'} (Canlı Demo Ortamı)`
        : `${state.salon.isletme_adi} (İzmit / Kocaeli)`;
    }
    if (el.heroWatermarkText) {
      const wm = IS_MZPRIVE
        ? 'PRIVÉ'
        : String(state.salon.isletme_adi || 'ZARİF').trim().split(/\s+/)[0].slice(0, 12).toLocaleUpperCase('tr-TR');
      el.heroWatermarkText.textContent = wm || 'DEMO';
    }
    if (window.DemoSession && window.DemoSession.getSession().isTimedDemo && state.salon.isletme_adi) {
      document.title = `${state.salon.isletme_adi} • Canlı Randevu Demosu`;
    }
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
        const selected = state.selectedServiceIds.includes(s.hizmet_id);
        const includedBy = !selected ? getIncludedBySelected(s.hizmet_id) : null;
        const isVip = s.hizmet_id === 'vip_paketi';
        const iconSvg = selected || includedBy
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

        return `
          <div class="service-card ${selected ? 'selected' : ''} ${includedBy ? 'is-included' : ''} ${isVip ? 'is-vip' : ''}" data-service-id="${escapeHtml(s.hizmet_id)}" role="button" tabindex="0" aria-pressed="${selected}" ${includedBy ? 'aria-disabled="true"' : ''}>
            <div class="service-info">
              <div class="service-name">${escapeHtml(s.hizmet_adi)}</div>
              ${isVip ? '<div class="service-sub-note">Tüm bay bakım paketlerini kapsar</div>' : ''}
              <div class="service-meta-row">
                <span class="service-duration">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  ${Number(s.sure_dakika) || 0} dk
                </span>
                ${isVip ? '<span class="vip-pill">★ VIP</span>' : ''}
                ${includedBy ? '<span class="included-pill">Pakete dahil</span>' : ''}
              </div>
            </div>
            <div class="service-right">
              <span class="service-bg-icon" aria-hidden="true">${getServiceBgIcon(s.hizmet_id)}</span>
              <span class="service-price">${escapeHtml(formatMoney(s.fiyat_tl))}</span>
              <span class="service-add-btn" aria-hidden="true">${iconSvg}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const summary = getSelectedSummary();
    if (!summary) {
      el.step1Footer.classList.add('hidden');
      return;
    }

    el.step1Footer.classList.remove('hidden');
    el.selectedServiceChips.innerHTML = summary.services
      .map(
        (svc) => `
          <span class="service-chip ${svc.hizmet_id === 'vip_paketi' ? 'is-vip' : ''}">
            ${escapeHtml(svc.hizmet_adi)}
            <button type="button" class="chip-remove" data-remove-service-id="${escapeHtml(svc.hizmet_id)}" aria-label="${escapeHtml(svc.hizmet_adi)} hizmetini kaldır">&times;</button>
          </span>
        `,
      )
      .join('');
    el.footerServiceSummary.textContent = `${summary.count} hizmet · ${summary.totalDuration} dk`;
    el.footerServicePrice.textContent = formatMoney(summary.totalPrice);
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
      el.staffPreviewList.innerHTML = `<div class="staff-empty">${escapeHtml(label)} bölümü için aktif kuaför bulunamadı.</div>`;
      return;
    }
    el.staffPreviewList.innerHTML = visibleStaff
      .map((c) => {
        const leaveInfo = formatLeaveBadgeInfo(c);
        const onLeaveClass = leaveInfo && leaveInfo.tone === 'leave' ? 'is-on-leave' : '';
        return `
        <div class="staff-preview-card ${onLeaveClass}">
          <div class="staff-avatar">${escapeHtml(c.kisaltma)}</div>
          <div class="staff-preview-info">
            <div class="staff-preview-top">
              <div class="staff-name">${escapeHtml(c.calisan_adi)}</div>
              ${leaveInfo ? `<span class="staff-leave-badge is-${escapeHtml(leaveInfo.tone)}">${escapeHtml(leaveInfo.badge)}</span>` : ''}
            </div>
            <div class="staff-role">${escapeHtml(c.unvan)} &bull; Pzt–Cmt ${escapeHtml(state.salon.acilis_metin || '09:00')}–${escapeHtml(state.salon.kapanis_metin || '19:00')}</div>
            ${leaveInfo ? `<div class="staff-leave-detail is-${escapeHtml(leaveInfo.tone)}">${escapeHtml(leaveInfo.detail)}</div>` : ''}
          </div>
        </div>
      `;
      })
      .join('');
  }

  function renderStep2HeaderAndStaff() {
    const summary = getSelectedSummary();
    if (!summary) return;
    const visibleStaff = getVisibleStaff();
    if (!visibleStaff.some((c) => c.calisan_id === state.selectedStaffId)) {
      state.selectedStaffId = visibleStaff[0]?.calisan_id || null;
    }
    el.bannerServiceName.textContent = summary.combinedName;
    el.bannerServiceDuration.textContent = `${summary.totalDuration} dk`;
    el.bannerServicePrice.textContent = formatMoney(summary.totalPrice);
    el.step2FooterPrice.textContent = formatMoney(summary.totalPrice);

    if (visibleStaff.length === 0) {
      el.staffSelector.innerHTML = '<div class="staff-empty">Bu bölüm için aktif personel tanımlı değil.</div>';
      return;
    }

    el.staffSelector.innerHTML = visibleStaff
      .map((c) => {
        const leaveInfo = formatLeaveBadgeInfo(c);
        const showPillLeave = leaveInfo && (leaveInfo.tone === 'leave' || leaveInfo.tone === 'partial');
        return `
        <button type="button" class="staff-pill ${c.calisan_id === state.selectedStaffId ? 'selected' : ''}" data-staff-id="${escapeHtml(c.calisan_id)}">
          <span class="staff-avatar">${escapeHtml(c.kisaltma)}</span>
          <span>
            <span class="staff-name" style="display:flex;align-items:center;gap:6px;">
              <span>${escapeHtml(c.calisan_adi)}</span>
              ${showPillLeave ? `<span class="staff-pill-leave">${escapeHtml(leaveInfo.badge)}</span>` : ''}
            </span>
            <span class="staff-role" style="display:block;">${escapeHtml(c.unvan)}</span>
          </span>
        </button>
      `;
      })
      .join('');
  }

  function renderDateStrip() {
    const days = buildUpcomingDays(14);
    const todayIso = days[0]?.iso || '';
    const salonClosedToday = state.salon.durum_override === 'kapali';
    const salonOpenToday = state.salon.durum_override === 'acik';
    const isDayClosedBySalon = (d) =>
      (d.isSunday && !(salonOpenToday && d.iso === todayIso)) || (salonClosedToday && d.iso === todayIso);
    const selectedStaff = getSelectedStaff();
    const openDays = days.filter((d) => !isDayClosedBySalon(d) && !isDateFullyOnLeave(selectedStaff, d.iso));
    if (openDays.length === 0) {
      state.selectedDateIso = null;
    } else if (!state.selectedDateIso || !openDays.some((d) => d.iso === state.selectedDateIso)) {
      state.selectedDateIso = openDays[0].iso;
    }

    el.dateStrip.innerHTML = days
      .map((d) => {
        const isClosedDay = isDayClosedBySalon(d);
        const onLeave = !isClosedDay && isDateFullyOnLeave(selectedStaff, d.iso);
        const disabled = isClosedDay || onLeave;
        const selected = !disabled && d.iso === state.selectedDateIso;
        let subTag = `<span class="date-month">${escapeHtml(d.monthLabel)}</span>`;
        if (isClosedDay) {
          subTag = '<span class="date-closed-tag">Kapalı</span>';
        } else if (onLeave) {
          subTag = '<span class="date-leave-tag">İzinli</span>';
        }
        return `
          <button type="button" class="date-card ${selected ? 'selected' : ''} ${onLeave ? 'is-leave-day' : ''}" data-date-iso="${escapeHtml(d.iso)}" ${disabled ? 'disabled' : ''}>
            <span class="date-dow">${escapeHtml(d.dowLabel)}</span>
            <span class="date-day">${escapeHtml(d.day)}</span>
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
    if (state.slotsError) {
      el.timeGrid.innerHTML = `<div class="time-empty"><div>${escapeHtml(state.slotsError)}</div><button type="button" class="retry-slots-btn" style="margin-top:10px;padding:7px 14px;border-radius:999px;border:1px solid var(--primary);background:var(--primary-tint);color:var(--primary);font-size:12.5px;font-weight:700;cursor:pointer;">Tekrar Dene</button></div>`;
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
            data-time-slot="${escapeHtml(slot.saat)}"
            ${slot.uygun ? '' : 'disabled'}
          >${escapeHtml(slot.saat)}</button>
        `;
      })
      .join('');

    updateStep2Footer();
  }

  function updateStep2Footer() {
    const summary = getSelectedSummary();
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
    el.step2FooterPrice.textContent = formatMoney(summary?.totalPrice || 0);
    el.toStep3Btn.disabled = false;
    el.toStep3Btn.textContent = 'Devam Et';
  }

  function populateStep3() {
    const summary = getSelectedSummary();
    const staff = getSelectedStaff();
    const days = buildUpcomingDays(14);
    const dayObj = days.find((d) => d.iso === state.selectedDateIso);
    if (!summary || !staff || !dayObj || !state.selectedSlot) return;

    const endHour = state.selectedSlot.bitis_saat || computeEndTimeLabel(state.selectedSlot.saat, summary.totalDuration);
    el.confirmServiceName.textContent = summary.combinedName;
    el.confirmMetaLine.textContent = `${staff.calisan_adi} • ${summary.totalDuration} dakika`;
    el.confirmServicePrice.textContent = formatMoney(summary.totalPrice);
    el.confirmTotalPrice.textContent = formatMoney(summary.totalPrice);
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

    const waTarget = (state.salon && state.salon.whatsapp_telefon) || CONFIG.WHATSAPP_NUMBER;
    el.waCancelLink.href = `https://wa.me/${waTarget}?text=${encodeURIComponent('iptal')}`;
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
        const item = (state.gallery || []).find((x) => x.id === id);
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
          toggleServiceSelection(serviceId, { onlyAdd: true });
          showToast('Hizmet seçildi, Devam Et butonuna basabilirsiniz');
        }
        activateTab('hizmetler');
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeGalleryLightbox();
        closeKvkkModal();
      }
    });

    if (el.openKvkkModalBtn) {
      el.openKvkkModalBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openKvkkModal();
      });
    }
    if (el.kvkkBackdrop) el.kvkkBackdrop.addEventListener('click', closeKvkkModal);
    if (el.kvkkCloseBtn) el.kvkkCloseBtn.addEventListener('click', closeKvkkModal);
    if (el.kvkkAcceptBtn) {
      el.kvkkAcceptBtn.addEventListener('click', () => {
        if (el.kvkkCheck) el.kvkkCheck.checked = true;
        closeKvkkModal();
      });
    }

    if (el.heroBackBtn) {
      el.heroBackBtn.addEventListener('click', () => {
        if (state.activeTab && state.activeTab !== 'hizmetler') {
          activateTab('hizmetler');
          return;
        }
        if (document.referrer && window.history.length > 1) {
          window.history.back();
          return;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(`${state.salon.isletme_adi || 'Randevu'} ana ekranındasınız`);
      });
    }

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
      toggleServiceSelection(card.dataset.serviceId);
    });

    if (el.selectedServiceChips) {
      el.selectedServiceChips.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-remove-service-id]');
        if (!btn) return;
        e.stopPropagation();
        toggleServiceSelection(btn.dataset.removeServiceId);
      });
    }

    // Step 1 -> Step 2
    el.toStep2Btn.addEventListener('click', () => {
      if (!getSelectedSummary()) return;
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

    // Time slot selection & retry
    el.timeGrid.addEventListener('click', (e) => {
      const retryBtn = e.target.closest('.retry-slots-btn');
      if (retryBtn) {
        fetchSlotsForCurrentSelection();
        return;
      }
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

    const summary = getSelectedSummary();
    const staff = getSelectedStaff();
    const days = buildUpcomingDays(14);
    const dayObj = days.find((d) => d.iso === state.selectedDateIso);
    if (!summary || !staff || !dayObj || !state.selectedSlot) return;

    const endHHMM = state.selectedSlot.bitis_saat || computeEndTimeLabel(state.selectedSlot.saat, summary.totalDuration);
    const timeRange = `${state.selectedSlot.saat} – ${endHHMM}`;
    const dateLabel = `${dayObj.day} ${dayObj.monthLong} ${dayObj.year}`;

    if (!CONFIG.API_BASE_URL) {
      const demoSession = window.DemoSession ? window.DemoSession.getSession() : { isTimedDemo: false };
      let code = String(Math.floor(40000 + Math.random() * 59000));
      if (demoSession.isTimedDemo && window.DemoSession) {
        const created = window.DemoSession.addAppointment({
          calisan_id: staff.calisan_id,
          calisan_adi: staff.calisan_adi,
          hizmet_id: summary.primaryId,
          hizmet_adi: summary.combinedName,
          secilen_hizmetler: summary.services.map((s) => ({
            hizmet_id: s.hizmet_id,
            hizmet_adi: s.hizmet_adi,
            fiyat_tl: Number(s.fiyat_tl || 0),
          })),
          tarih: state.selectedDateIso,
          baslangic_saat: state.selectedSlot.saat,
          bitis_saat: endHHMM,
          fiyat_tl: summary.totalPrice,
          musteri_adi: name,
          musteri_telefon: phone90,
        });
        if (created && created.onay_kodu) code = created.onay_kodu;
        if (el.demoToPanelBtn) {
          el.demoToPanelBtn.href = window.DemoSession.getUrl('panel');
          el.demoToPanelBtn.classList.remove('hidden');
        }
      } else if (el.demoToPanelBtn) {
        el.demoToPanelBtn.classList.add('hidden');
      }
      renderReceipt({
        code,
        staffName: staff.calisan_adi,
        serviceName: summary.combinedName,
        dateLabel,
        timeRange,
        customerName: name,
        price: summary.totalPrice,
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
      const res = await fetch(`${base}/${CONFIG.WEBHOOK_PREFIX}web-randevu-olustur`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          isletme_id: CONFIG.ISLETME_ID,
          calisan_id: staff.calisan_id,
          hizmet_id: summary.primaryId,
          hizmet_ids: summary.ids,
          baslangic: state.selectedSlot.baslangic,
          musteri_adi: name,
          musteri_telefon: phone90,
          kvkk_onay: Boolean(consent),
          kvkk_versiyon: 'web_v1_2026',
          kod: !paramKodConsumed && PARAM_KOD ? PARAM_KOD : undefined,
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
        : summary.totalPrice;

      renderReceipt({
        code: String(data.randevu_id),
        staffName: data.calisan_adi || staff.calisan_adi,
        serviceName: data.hizmet_adi || summary.combinedName,
        dateLabel,
        timeRange,
        customerName: name,
        price: finalPrice,
        startIso: data.baslangic || state.selectedSlot.baslangic,
        endIso: data.bitis || state.selectedSlot.bitis,
      });
      paramKodConsumed = true;
      urlPrefillConsumed = true;
      state.prefilledPhone = '';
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
    if (urlPrefillConsumed) return;
    const phoneSource = state.prefilledPhone || PARAM_TEL;
    if (phoneSource && !el.customerPhone.value.trim()) {
      el.customerPhone.value = formatPhoneInput(phoneSource);
    }
    if (PARAM_NAME && !el.customerName.value.trim()) {
      el.customerName.value = PARAM_NAME;
    }
  }

  function resetFlow() {
    state.selectedServiceIds = [];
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

  async function applySandboxToAppState() {
    const isTimed = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
    if (!isTimed && !IS_DEMO_MODE) return;
    const sandbox = isTimed
      ? window.DemoSession.loadSandbox()
      : (window.DemoSession && window.DemoSession.loadLegacyCatalog ? window.DemoSession.loadLegacyCatalog() : null);

    if (!sandbox) {
      if (IS_DEMO_MODE && !isTimed) {
        state.salon.durum_override = null;
        state.services = DEFAULT_SERVICES.map((s) => ({ ...s }));
        state.staff = DEFAULT_STAFF.map((p) => ({ ...p }));
        state.gallery = buildDefaultGalleryList();
        syncSelectionToCategory();
      }
      return;
    }

    if (isTimed && sandbox.kullanici && sandbox.kullanici.isletme_adi) {
      state.salon.isletme_adi = sandbox.kullanici.isletme_adi;
    }
    if (sandbox.isletme_durum) {
      if (sandbox.isletme_durum.adres) state.salon.adres = sandbox.isletme_durum.adres;
      state.salon.durum_override = sandbox.isletme_durum.durum_override || (sandbox.isletme_durum.su_an_acik === false ? 'kapali' : (sandbox.isletme_durum.su_an_acik === true && sandbox.isletme_durum.otomatik_acik === false ? 'acik' : null));
      if (sandbox.isletme_durum.acilis_saat) state.salon.acilis_saat = sandbox.isletme_durum.acilis_saat;
      if (sandbox.isletme_durum.kapanis_saat) state.salon.kapanis_saat = sandbox.isletme_durum.kapanis_saat;
    }
    if (Array.isArray(sandbox.hizmetler) && sandbox.hizmetler.length) {
      state.services = sandbox.hizmetler
        .filter((s) => s.aktif !== false)
        .map((s) => ({
          hizmet_id: s.hizmet_id,
          hizmet_adi: s.hizmet_adi,
          sure_dakika: Number(s.sure_dakika || 30),
          fiyat_tl: Number(s.fiyat_tl || 0),
          kategori: normalizeCategory(s.kategori),
        }));
    }
    if (Array.isArray(sandbox.personeller) && sandbox.personeller.length) {
      state.staff = sandbox.personeller.map((p) => ({
        calisan_id: p.calisan_id,
        calisan_adi: p.calisan_adi,
        unvan: p.unvan || (p.kategori === 'bayan' ? 'Bayan Kuaförü' : 'Bay Kuaförü'),
        kisaltma: p.kisaltma || (window.DemoSession ? window.DemoSession.computeInitials(p.calisan_adi, 'ST') : String(p.calisan_adi || 'ST').slice(0, 2).toUpperCase()),
        kategori: normalizeCategory(p.kategori),
        aktif_izin: p.aktif_izin || null,
        izinler: Array.isArray(p.izinler) ? p.izinler : [],
      }));
      syncSelectionToCategory();
    }
    if (Array.isArray(sandbox.galeri)) {
      if (window.DemoSession && window.DemoSession.warmGalleryMedia) {
        await window.DemoSession.warmGalleryMedia(sandbox.galeri);
      }
      state.gallery = sandbox.galeri.map((g) => ({
        id: g.oge_id,
        kategori: normalizeCategory(g.kategori),
        mediaType: g.medya_tipi === 'video' ? 'video' : 'image',
        medyaUrl: window.DemoSession && window.DemoSession.resolveMediaUrl
          ? window.DemoSession.resolveMediaUrl(g.medya_url)
          : g.medya_url,
        kapakUrl: g.kapak_url
          ? (window.DemoSession && window.DemoSession.resolveMediaUrl
              ? window.DemoSession.resolveMediaUrl(g.kapak_url)
              : g.kapak_url)
          : null,
        title: g.baslik || '',
        subtitle: g.alt_baslik || '',
        serviceId: g.hizmet_id || null,
      }));
    }
  }

  // ==================== INIT ====================
  (async function bootstrapApp() {
    const demoSess = window.DemoSession
      ? await window.DemoSession.init('frutti')
      : { isTimedDemo: false, active: true };

    if (demoSess.isTimedDemo) {
      if (!demoSess.active) return;
      await applySandboxToAppState();
      if (demoSess.fullName && !el.customerName.value.trim()) {
        el.customerName.value = demoSess.fullName;
      }
      if (el.demoToPanelBtn && window.DemoSession) {
        el.demoToPanelBtn.href = window.DemoSession.getUrl('panel');
      }
    } else if (IS_DEMO_MODE) {
      await applySandboxToAppState();
    }

    renderSalonHeader();
    renderServices();
    renderStaffPreview();
    applyUrlPrefills();
    scrubSensitiveUrlParams();
    bindEvents();
    loadSalonInfoFromApiIfEnabled();
    setInterval(renderSalonStatus, 60000);

    async function refreshSalonOnReturn(opts = {}) {
      const force = Boolean(opts && opts.force);
      if (document.hidden && !force) return;
      if ((window.DemoSession && window.DemoSession.getSession().isTimedDemo) || IS_DEMO_MODE) {
        await applySandboxToAppState();
        renderSalonHeader();
        renderServices();
        renderStaffPreview();
        if (state.step === 2) fetchSlotsForCurrentSelection();
        return;
      }
      if (!CONFIG.API_BASE_URL) return;
      if (!force && Date.now() - lastSalonSyncAt < 15000) return;
      loadSalonInfoFromApiIfEnabled({ silent: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshSalonOnReturn();
    });
    window.addEventListener('focus', () => refreshSalonOnReturn());
    if (window.DemoSession && window.DemoSession.onSync) {
      window.DemoSession.onSync((ev) => {
        if (!ev) return;
        if (ev.type === 'legacy_catalog' || ev.type === 'legacy_reset' || ev.type === 'timed_sandbox' || ev.type === 'live_sync') {
          refreshSalonOnReturn({ force: true });
        }
      });
    } else {
      window.addEventListener('storage', (ev) => {
        if (ev.key && (ev.key.startsWith('mr_demo_sandbox_') || ev.key === 'mr_demo_legacy_catalog_v1' || ev.key === 'frutti_live_sync_ping')) {
          refreshSalonOnReturn({ force: true });
        }
      });
    }
  })();

  window.FruttiApp = {
    reset: resetFlow,
    getState: () => ({ ...state }),
  };
})();
