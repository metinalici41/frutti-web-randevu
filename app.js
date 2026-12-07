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
    WHATSAPP_NUMBER: '905315464120',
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
    { hizmet_id: 'sac_tirasi', hizmet_adi: 'Saç Tıraşı', sure_dakika: 45, fiyat_tl: 500, kategori: 'erkek' },
    { hizmet_id: 'sakal_tirasi', hizmet_adi: 'Sakal Tıraşı', sure_dakika: 30, fiyat_tl: 300, kategori: 'erkek' },
    { hizmet_id: 'sac_sakal', hizmet_adi: 'Saç + Sakal', sure_dakika: 60, fiyat_tl: 700, kategori: 'erkek' },
    { hizmet_id: 'yikama_fon', hizmet_adi: 'Yıkama + Fön', sure_dakika: 30, fiyat_tl: 250, kategori: 'erkek' },
    { hizmet_id: 'sac_sakal_maske', hizmet_adi: 'Saç + Sakal + Maske', sure_dakika: 90, fiyat_tl: 950, kategori: 'erkek' },
    { hizmet_id: 'damat_paketi', hizmet_adi: 'Damat Tıraşı / Bakım Paketi', sure_dakika: 120, fiyat_tl: 2500, kategori: 'erkek' },
    { hizmet_id: 'vip_paketi', hizmet_adi: 'VIP Bakım Paketi', sure_dakika: 180, fiyat_tl: 3500, kategori: 'erkek' },
    { hizmet_id: 'bayan_sac_kesim', hizmet_adi: 'Saç Kesimi & Yıkama', sure_dakika: 45, fiyat_tl: 700, kategori: 'bayan' },
    { hizmet_id: 'bayan_fon', hizmet_adi: 'Fön & Şekillendirme', sure_dakika: 30, fiyat_tl: 350, kategori: 'bayan' },
    { hizmet_id: 'bayan_dip_boya', hizmet_adi: 'Dip Boya', sure_dakika: 90, fiyat_tl: 1200, kategori: 'bayan' },
    { hizmet_id: 'bayan_komple_boya', hizmet_adi: 'Komple Boya', sure_dakika: 120, fiyat_tl: 2000, kategori: 'bayan' },
    { hizmet_id: 'bayan_ombre_balyaj', hizmet_adi: 'Ombre / Balyaj', sure_dakika: 180, fiyat_tl: 4500, kategori: 'bayan' },
    { hizmet_id: 'bayan_keratin_bakim', hizmet_adi: 'Keratin & Saç Bakımı', sure_dakika: 90, fiyat_tl: 2500, kategori: 'bayan' },
    { hizmet_id: 'bayan_gelin_basi', hizmet_adi: 'Gelin Saçı & Makyaj', sure_dakika: 180, fiyat_tl: 6500, kategori: 'bayan' },
  ];

  const DEFAULT_STAFF = [
    { calisan_id: 'metin_001', calisan_adi: 'Metin', unvan: 'Kuaför', kisaltma: 'MT', kategori: 'erkek' },
    { calisan_id: 'tayfun_001', calisan_adi: 'Tayfun', unvan: 'Kuaför', kisaltma: 'TY', kategori: 'erkek' },
    { calisan_id: 'elif_001', calisan_adi: 'Elif', unvan: 'Bayan Kuaförü', kisaltma: 'EL', kategori: 'bayan' },
    { calisan_id: 'selin_001', calisan_adi: 'Selin', unvan: 'Saç & Renklendirme Uzmanı', kisaltma: 'SL', kategori: 'bayan' },
  ];

  const GALLERY_ITEMS = {
    erkek: [
      { id: 'e1', img: '/gallery/erkek-1.jpg', title: 'Modern Fade & Kesim', subtitle: 'Saç Tıraşı · 45 dk', serviceId: 'sac_tirasi' },
      { id: 'e2', img: '/gallery/erkek-2.jpg', title: 'Sakal Tasarımı', subtitle: 'Saç + Sakal · 60 dk', serviceId: 'sac_sakal' },
      { id: 'e3', img: '/gallery/erkek-3.jpg', title: 'Cilt & Buhar Maskesi', subtitle: 'Saç + Sakal + Maske · 90 dk', serviceId: 'sac_sakal_maske' },
      { id: 'e4', img: '/gallery/erkek-4.jpg', title: 'Damat & VIP Bakım', subtitle: 'Damat Paketi · 120 dk', serviceId: 'damat_paketi' },
    ],
    bayan: [
      { id: 'b1', img: '/gallery/bayan-1.jpg', title: 'Katlı Kesim & Fön', subtitle: 'Saç Kesimi & Yıkama · 45 dk', serviceId: 'bayan_sac_kesim' },
      { id: 'b2', img: '/gallery/bayan-2.jpg', title: 'Ombre & Balyaj', subtitle: 'Ombre / Balyaj · 180 dk', serviceId: 'bayan_ombre_balyaj' },
      { id: 'b3', img: '/gallery/bayan-3.jpg', title: 'Keratin & Saç Bakımı', subtitle: 'Keratin Bakımı · 90 dk', serviceId: 'bayan_keratin_bakim' },
      { id: 'b4', img: '/gallery/bayan-4.jpg', title: 'Gelin Saçı & Makyaj', subtitle: 'Gelin Paketi · 180 dk', serviceId: 'bayan_gelin_basi' },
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
    appleCalBtn: document.getElementById('appleCalBtn'),
    googleCalBtn: document.getElementById('googleCalBtn'),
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
          hizmet_adi: h.hizmet_adi,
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
            : (idx === 0 && c.calisan_id === 'metin_001' ? 'Kuaför' : 'Erkek Kuaförü');
          return {
            calisan_id: c.calisan_id,
            calisan_adi: c.calisan_adi,
            unvan: c.unvan || defaultRole,
            kisaltma: c.calisan_adi.slice(0, 2).toLocaleUpperCase('tr-TR'),
            kategori,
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
    if (!service || !state.selectedDateIso) return;
    if (!staff) {
      state.availableSlots = [];
      state.selectedSlot = null;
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
        <button type="button" class="gallery-tile" data-gallery-id="${item.id}">
          <img src="${item.img}" alt="${item.title}" loading="lazy" />
          <div class="gallery-tile-scrim" aria-hidden="true"></div>
          <div class="gallery-tile-meta">
            <span class="gallery-tile-title">${item.title}</span>
            <span class="gallery-tile-tag">${item.subtitle}</span>
          </div>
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
        const iconSvg = selected
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

        return `
          <div class="service-card ${selected ? 'selected' : ''}" data-service-id="${s.hizmet_id}" role="button" tabindex="0" aria-pressed="${selected}">
            <div class="service-info">
              <div class="service-name">${s.hizmet_adi}</div>
              <span class="service-duration">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                ${s.sure_dakika} dk
              </span>
            </div>
            <div class="service-right">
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
      <span class="service-chip">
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

  function renderStaffPreview() {
    const visibleStaff = getVisibleStaff();
    if (visibleStaff.length === 0) {
      const label = CATEGORY_META[state.selectedCategory]?.label || '';
      el.staffPreviewList.innerHTML = `<div class="staff-empty">${label} bölümü için aktif kuaför bulunamadı.</div>`;
      return;
    }
    el.staffPreviewList.innerHTML = visibleStaff
      .map(
        (c) => `
        <div class="staff-preview-card">
          <div class="staff-avatar">${c.kisaltma}</div>
          <div>
            <div class="staff-name">${c.calisan_adi}</div>
            <div class="staff-role">${c.unvan} &bull; Pzt–Cmt 09:00–19:00</div>
          </div>
        </div>
      `,
      )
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
      .map(
        (c) => `
        <button type="button" class="staff-pill ${c.calisan_id === state.selectedStaffId ? 'selected' : ''}" data-staff-id="${c.calisan_id}">
          <span class="staff-avatar">${c.kisaltma}</span>
          <span>
            <span class="staff-name" style="display:block;">${c.calisan_adi}</span>
            <span class="staff-role" style="display:block;">${c.unvan}</span>
          </span>
        </button>
      `,
      )
      .join('');
  }

  function renderDateStrip() {
    const days = buildUpcomingDays(14);
    const openDays = days.filter((d) => !d.isSunday);
    if (!state.selectedDateIso || !openDays.some((d) => d.iso === state.selectedDateIso)) {
      state.selectedDateIso = openDays[0].iso;
    }

    el.dateStrip.innerHTML = days
      .map((d) => {
        const selected = d.iso === state.selectedDateIso;
        return `
          <button type="button" class="date-card ${selected ? 'selected' : ''}" data-date-iso="${d.iso}" ${d.isSunday ? 'disabled' : ''}>
            <span class="date-dow">${d.dowLabel}</span>
            <span class="date-day">${d.day}</span>
            ${d.isSunday ? '<span class="date-closed-tag">Kapalı</span>' : `<span class="date-month">${d.monthLabel}</span>`}
          </button>
        `;
      })
      .join('');
  }

  function renderTimeGrid() {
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
    if (el.googleCalBtn) el.googleCalBtn.href = buildGoogleCalendarUrl(receipt);
  }

  function parseTimestampSafe(isoStr) {
    if (!isoStr) return null;
    const raw = String(isoStr).trim();
    let d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d;
    let normalized = raw.replace(' ', 'T');
    if (/([+-]\d{2})$/.test(normalized)) {
      normalized += ':00';
    } else if (/([+-]\d{2})(\d{2})$/.test(normalized)) {
      normalized = normalized.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
    }
    d = new Date(normalized);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function toIcsUtcStamp(isoStr) {
    const d = parseTimestampSafe(isoStr) || new Date();
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function escapeIcsText(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  }

  function buildIcsEndpointUrl(receipt, forceDownload) {
    const base = CONFIG.API_BASE_URL.replace(/\/$/, '');
    const addr = state.salon.konum_adres
      ? `${state.salon.isletme_adi}, ${state.salon.konum_adres}`
      : state.salon.isletme_adi;
    const params = new URLSearchParams({
      kod: String(receipt.code || ''),
      bas: String(receipt.startIso || ''),
      bit: String(receipt.endIso || ''),
      baslik: `${state.salon.isletme_adi} — ${receipt.serviceName} (${receipt.staffName})`,
      aciklama: `Kuaför: ${receipt.staffName}\nHizmet: ${receipt.serviceName}\nRandevu Kodu: ${receipt.code}\nÖdeme: Hizmet sonrası salonda (${formatMoney(receipt.price)})`,
      konum: addr,
    });
    if (forceDownload) params.set('dl', '1');
    return `${base}/web-takvim-ics?${params.toString()}`;
  }

  function triggerSilentCalendarSave(receipt) {
    if (!receipt) return;
    if (!CONFIG.API_BASE_URL) {
      downloadIcs(receipt);
      showToast('Takvim kaydı indirildi');
      return;
    }
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIos) {
      window.location.href = buildIcsEndpointUrl(receipt, false);
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.src = buildIcsEndpointUrl(receipt, true);
    document.body.appendChild(iframe);
    setTimeout(() => {
      if (iframe.parentNode) iframe.remove();
    }, 15000);
    showToast('Takvim kaydı indirildi');
  }

  function buildGoogleCalendarUrl(receipt) {
    const dates = `${toIcsUtcStamp(receipt.startIso)}/${toIcsUtcStamp(receipt.endIso)}`;
    const addr = state.salon.konum_adres
      ? `${state.salon.isletme_adi}, ${state.salon.konum_adres}`
      : state.salon.isletme_adi;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${state.salon.isletme_adi} — ${receipt.serviceName} (${receipt.staffName})`,
      dates,
      ctz: 'Europe/Istanbul',
      details: `Randevu Kodu: ${receipt.code}\nKuaför: ${receipt.staffName}\nHizmet: ${receipt.serviceName}\nÖdeme: Hizmet sonrası salonda (${formatMoney(receipt.price)})`,
      location: addr,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function downloadIcs(receipt) {
    const addr = state.salon.konum_adres
      ? `${state.salon.isletme_adi}, ${state.salon.konum_adres}`
      : state.salon.isletme_adi;
    const summary = escapeIcsText(`${state.salon.isletme_adi} — ${receipt.serviceName} (${receipt.staffName})`);
    const desc = escapeIcsText(`Kuaför ${receipt.staffName} • Randevu Kodu: ${receipt.code}`);
    const loc = escapeIcsText(addr);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Frutti Kuafor//Randevu//TR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:frutti-${receipt.code}@metinruzgar.com`,
      `DTSTAMP:${toIcsUtcStamp(new Date().toISOString())}`,
      `DTSTART:${toIcsUtcStamp(receipt.startIso)}`,
      `DTEND:${toIcsUtcStamp(receipt.endIso)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      `LOCATION:${loc}`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `frutti-randevu-${receipt.code}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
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

    // Calendar save without opening a new tab
    if (el.appleCalBtn) {
      el.appleCalBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (state.lastReceipt) {
          triggerSilentCalendarSave(state.lastReceipt);
        }
      });
    }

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
