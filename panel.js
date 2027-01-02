(() => {
  'use strict';

  const API_BASE = 'https://n8n.metinruzgar.com/webhook';
  const URL_PARAMS = new URLSearchParams(window.location.search);
  const IS_DEMO_PATH = /^\/demo-panel(?:\/|$)/i.test(window.location.pathname || '');
  const IS_DEMO_MODE = URL_PARAMS.get('demo') === '1' || IS_DEMO_PATH;
  const IS_CUSTOM_MZPRIVE_HOST = /(^|\.)(mzprive|muhammetzengin)/i.test(window.location.hostname || '');
  const IS_MZPRIVE_PATH = /^\/(?:(?:mzprive|muhammetzenginprive)\/panel|panel\/(?:mzprive|muhammetzenginprive))(?:\/|$)/i.test(window.location.pathname || '');
  const PARAM_SALON = (URL_PARAMS.get('salon') || '').trim().toLowerCase();
  const IS_MZPRIVE = !IS_DEMO_MODE && (
    IS_CUSTOM_MZPRIVE_HOST
    || IS_MZPRIVE_PATH
    || PARAM_SALON === 'mzprive'
    || PARAM_SALON === 'muhammetzenginprive'
  );
  const ISLETME_ID = IS_MZPRIVE ? 'muhammetzenginprive' : 'frutti_kuafor';
  const WEBHOOK_PREFIX = IS_MZPRIVE ? 'mzprive-' : '';
  const STORAGE_PREFIX = IS_MZPRIVE ? 'mzprive_panel_' : 'frutti_panel_';
  const TOKEN_KEY = `${STORAGE_PREFIX}token`;
  const LAST_ACTIVE_KEY = `${STORAGE_PREFIX}last_active`;
  const LOGIN_AT_KEY = `${STORAGE_PREFIX}login_at`;
  const VIEW_MODE_KEY = `${STORAGE_PREFIX}view_mode`;
  const SESSION_IDLE_MS = 2 * 60 * 60 * 1000;
  const SESSION_ABSOLUTE_MS = 24 * 60 * 60 * 1000;
  const ACTIVITY_WRITE_THROTTLE_MS = 15 * 1000;
  const SERVER_KEEPALIVE_INTERVAL_MS = 25 * 60 * 1000;
  const SESSION_WATCH_INTERVAL_MS = 30 * 1000;

  const state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    phone: '',
    startDate: '',
    endDate: '',
    preset: 'month',
    selectedStaffId: '',
    statusFilter: 'all',
    searchQuery: '',
    data: null,
    editingAppt: null,
    editingCommissionStaff: null,
    priceCategoryFilter: 'all',
    editingService: null,
    galleryCategoryFilter: 'all',
    galleryUploadType: 'image',
    galleryValidation: { ready: false, valid: false, checks: [] },
    selectedGalleryFile: null,
    statusSaving: false,
    manualAppt: {
      staffId: '',
      serviceIds: [],
      slotsOpen: false,
      dateIso: '',
      slots: [],
      selectedSlot: null,
      slotsLoading: false,
      slotsError: '',
      slotsReqSeq: 0,
      saving: false,
    },
  };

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

  function servicesConflict(a, b) {
    if (a === b) return false;
    if ((PACKAGE_INCLUDES[a] || []).includes(b)) return true;
    if ((PACKAGE_INCLUDES[b] || []).includes(a)) return true;
    return MUTUAL_EXCLUSIONS.some((pair) => pair.includes(a) && pair.includes(b));
  }

  const GALLERY_QUOTA = IS_MZPRIVE
    ? {
        maxImages: 20,
        maxVideos: 4,
        maxVideoBytes: 30 * 1024 * 1024,
        maxVideoDurationSec: 30,
        maxTotalBytes: 100 * 1024 * 1024,
      }
    : null;

  const GALLERY_CRITERIA = {
    image: {
      title: 'Fotoğraf Yükleme Kriterleri',
      fileLabel: 'Fotoğraf Dosyası Seç',
      accept: 'image/jpeg,image/png,image/webp',
      maxBytes: 10 * 1024 * 1024,
      minSide: 600,
      minRatio: 0.5,
      maxRatio: 2.0,
      rules: [
        { key: 'format', label: 'Format', expected: 'JPG, PNG veya WEBP' },
        { key: 'size', label: 'Dosya Boyutu', expected: 'En fazla 10 MB (otomatik optimize)' },
        { key: 'resolution', label: 'Çözünürlük', expected: 'Kısa kenar en az 600 px (önerilen 1080×1350)' },
        { key: 'ratio', label: 'En / Boy Oranı', expected: '1:2 – 2:1 arası (önerilen 4:5 veya 1:1)' },
        ...(GALLERY_QUOTA ? [{ key: 'quota', label: 'Salon Kotası', expected: `En fazla ${GALLERY_QUOTA.maxImages} fotoğraf · Toplam ${Math.round(GALLERY_QUOTA.maxTotalBytes / (1024 * 1024))} MB alan` }] : []),
      ],
    },
    video: {
      title: 'Telefon Videosu Yükleme Kriterleri',
      fileLabel: 'Video Dosyası Seç',
      accept: 'video/*,.mp4,.mov,.webm,.m4v,.3gp',
      maxBytes: GALLERY_QUOTA ? GALLERY_QUOTA.maxVideoBytes : 100 * 1024 * 1024,
      minDuration: 1,
      maxDuration: GALLERY_QUOTA ? GALLERY_QUOTA.maxVideoDurationSec : 90,
      minSide: 360,
      minRatio: 0.35,
      maxRatio: 2.4,
      rules: [
        { key: 'format', label: 'Format', expected: 'Telefon videosu (MP4, MOV, WEBM, M4V)' },
        { key: 'size', label: 'Dosya Boyutu', expected: `En fazla ${GALLERY_QUOTA ? Math.round(GALLERY_QUOTA.maxVideoBytes / (1024 * 1024)) : 100} MB (parçalı hızlı yükleme)` },
        { key: 'duration', label: 'Video Süresi', expected: `1 – ${GALLERY_QUOTA ? GALLERY_QUOTA.maxVideoDurationSec : 90} saniye arası` },
        { key: 'resolution', label: 'Kadraj', expected: '9:16 dikey telefon çekimi önerilir (≥ 360p)' },
        ...(GALLERY_QUOTA ? [{ key: 'quota', label: 'Salon Kotası', expected: `En fazla ${GALLERY_QUOTA.maxVideos} video · Toplam ${Math.round(GALLERY_QUOTA.maxTotalBytes / (1024 * 1024))} MB alan` }] : []),
      ],
    },
  };

  const el = {
    toast: document.getElementById('toast'),
    loginView: document.getElementById('loginView'),
    dashboardView: document.getElementById('dashboardView'),
    phoneForm: document.getElementById('phoneForm'),
    phoneInput: document.getElementById('phoneInput'),
    sendCodeBtn: document.getElementById('sendCodeBtn'),
    codeForm: document.getElementById('codeForm'),
    otpInfoText: document.getElementById('otpInfoText'),
    codeInput: document.getElementById('codeInput'),
    verifyCodeBtn: document.getElementById('verifyCodeBtn'),
    resendCodeBtn: document.getElementById('resendCodeBtn'),
    changePhoneBtn: document.getElementById('changePhoneBtn'),
    loginError: document.getElementById('loginError'),

    salonTitle: document.getElementById('salonTitle'),
    brandBadgeSm: document.getElementById('brandBadgeSm'),
    backToBookingLink: document.getElementById('backToBookingLink'),
    roleBadge: document.getElementById('roleBadge'),
    userSubtitle: document.getElementById('userSubtitle'),
    refreshBtn: document.getElementById('refreshBtn'),
    viewModeBtn: document.getElementById('viewModeBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    salonStatusBtn: document.getElementById('salonStatusBtn'),
    openPricesBtn: document.getElementById('openPricesBtn'),
    openStaffBtn: document.getElementById('openStaffBtn'),
    openGalleryBtn: document.getElementById('openGalleryBtn'),
    openCreateApptBtn: document.getElementById('openCreateApptBtn'),
    openStaffFromCardBtn: document.getElementById('openStaffFromCardBtn'),

    presetRow: document.getElementById('presetRow'),
    startDateInput: document.getElementById('startDateInput'),
    endDateInput: document.getElementById('endDateInput'),
    applyDateBtn: document.getElementById('applyDateBtn'),
    staffFilterWrap: document.getElementById('staffFilterWrap'),

    kpiRevenue: document.getElementById('kpiRevenue'),
    kpiCompletedSub: document.getElementById('kpiCompletedSub'),
    kpiPendingRevenue: document.getElementById('kpiPendingRevenue'),
    kpiPendingSub: document.getElementById('kpiPendingSub'),
    kpiCommissionLabel: document.getElementById('kpiCommissionLabel'),
    kpiCommission: document.getElementById('kpiCommission'),
    kpiCommissionSub: document.getElementById('kpiCommissionSub'),
    kpiExtraLabel: document.getElementById('kpiExtraLabel'),
    kpiExtraValue: document.getElementById('kpiExtraValue'),
    kpiExtraSub: document.getElementById('kpiExtraSub'),

    staffSummaryCard: document.getElementById('staffSummaryCard'),
    staffSummaryList: document.getElementById('staffSummaryList'),
    pricesListModal: document.getElementById('pricesListModal'),
    pricesListModalBackdrop: document.getElementById('pricesListModalBackdrop'),
    pricesListModalClose: document.getElementById('pricesListModalClose'),
    priceCategoryTabs: document.getElementById('priceCategoryTabs'),
    servicePricesList: document.getElementById('servicePricesList'),
    serviceBreakdownCount: document.getElementById('serviceBreakdownCount'),
    serviceBreakdownList: document.getElementById('serviceBreakdownList'),

    appointmentsCountLabel: document.getElementById('appointmentsCountLabel'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    apptSearchInput: document.getElementById('apptSearchInput'),
    statusTabs: document.getElementById('statusTabs'),
    appointmentsList: document.getElementById('appointmentsList'),

    editModal: document.getElementById('editModal'),
    createApptModal: document.getElementById('createApptModal'),
    createApptModalBackdrop: document.getElementById('createApptModalBackdrop'),
    createApptModalClose: document.getElementById('createApptModalClose'),
    createApptCancelBtn: document.getElementById('createApptCancelBtn'),
    createApptForm: document.getElementById('createApptForm'),
    manualApptStaffChips: document.getElementById('manualApptStaffChips'),
    manualApptServicesGrid: document.getElementById('manualApptServicesGrid'),
    manualApptServiceSummary: document.getElementById('manualApptServiceSummary'),
    manualApptScheduledBox: document.getElementById('manualApptScheduledBox'),
    manualApptDateInput: document.getElementById('manualApptDateInput'),
    manualApptTimeBtn: document.getElementById('manualApptTimeBtn'),
    manualApptTimeBtnLabel: document.getElementById('manualApptTimeBtnLabel'),
    manualApptSlotsGrid: document.getElementById('manualApptSlotsGrid'),
    manualApptNameInput: document.getElementById('manualApptNameInput'),
    manualApptPhoneInput: document.getElementById('manualApptPhoneInput'),
    manualApptNoteInput: document.getElementById('manualApptNoteInput'),
    createApptModalError: document.getElementById('createApptModalError'),
    createApptSaveBtn: document.getElementById('createApptSaveBtn'),
    editModalBackdrop: document.getElementById('editModalBackdrop'),
    editModalClose: document.getElementById('editModalClose'),
    editModalMeta: document.getElementById('editModalMeta'),
    editForm: document.getElementById('editForm'),
    editStatusSelect: document.getElementById('editStatusSelect'),
    editPriceInput: document.getElementById('editPriceInput'),
    editNoteInput: document.getElementById('editNoteInput'),
    editModalError: document.getElementById('editModalError'),
    editCancelBtn: document.getElementById('editCancelBtn'),
    editSaveBtn: document.getElementById('editSaveBtn'),

    commissionModal: document.getElementById('commissionModal'),
    commissionModalBackdrop: document.getElementById('commissionModalBackdrop'),
    commissionModalClose: document.getElementById('commissionModalClose'),
    commissionModalMeta: document.getElementById('commissionModalMeta'),
    commissionForm: document.getElementById('commissionForm'),
    commissionRateInput: document.getElementById('commissionRateInput'),
    commissionModalError: document.getElementById('commissionModalError'),
    commissionCancelBtn: document.getElementById('commissionCancelBtn'),
    commissionSaveBtn: document.getElementById('commissionSaveBtn'),

    priceModal: document.getElementById('priceModal'),
    priceModalBackdrop: document.getElementById('priceModalBackdrop'),
    priceModalClose: document.getElementById('priceModalClose'),
    priceModalMeta: document.getElementById('priceModalMeta'),
    priceForm: document.getElementById('priceForm'),
    servicePriceInput: document.getElementById('servicePriceInput'),
    serviceDurationInput: document.getElementById('serviceDurationInput'),
    serviceActiveInput: document.getElementById('serviceActiveInput'),
    priceModalError: document.getElementById('priceModalError'),
    priceCancelBtn: document.getElementById('priceCancelBtn'),
    priceSaveBtn: document.getElementById('priceSaveBtn'),

    staffManageModal: document.getElementById('staffManageModal'),
    staffManageModalBackdrop: document.getElementById('staffManageModalBackdrop'),
    staffManageModalClose: document.getElementById('staffManageModalClose'),
    addStaffForm: document.getElementById('addStaffForm'),
    newStaffNameInput: document.getElementById('newStaffNameInput'),
    newStaffPhoneInput: document.getElementById('newStaffPhoneInput'),
    newStaffCategorySelect: document.getElementById('newStaffCategorySelect'),
    newStaffTitleInput: document.getElementById('newStaffTitleInput'),
    newStaffCommissionInput: document.getElementById('newStaffCommissionInput'),
    newStaffRoleSelect: document.getElementById('newStaffRoleSelect'),
    staffModalError: document.getElementById('staffModalError'),
    addStaffSaveBtn: document.getElementById('addStaffSaveBtn'),
    staffManageCount: document.getElementById('staffManageCount'),
    staffManageList: document.getElementById('staffManageList'),

    galleryManageModal: document.getElementById('galleryManageModal'),
    galleryManageModalBackdrop: document.getElementById('galleryManageModalBackdrop'),
    galleryManageModalClose: document.getElementById('galleryManageModalClose'),
    addGalleryForm: document.getElementById('addGalleryForm'),
    galleryUploadTypeTabs: document.getElementById('galleryUploadTypeTabs'),
    galleryQuotaBar: document.getElementById('galleryQuotaBar'),
    galleryCriteriaBox: document.getElementById('galleryCriteriaBox'),
    galleryCriteriaTitle: document.getElementById('galleryCriteriaTitle'),
    galleryCriteriaStatusBadge: document.getElementById('galleryCriteriaStatusBadge'),
    galleryCriteriaList: document.getElementById('galleryCriteriaList'),
    newGalleryCategorySelect: document.getElementById('newGalleryCategorySelect'),
    newGalleryServiceSelect: document.getElementById('newGalleryServiceSelect'),
    newGalleryFileLabel: document.getElementById('newGalleryFileLabel'),
    newGalleryCameraInput: document.getElementById('newGalleryCameraInput'),
    newGalleryFileInput: document.getElementById('newGalleryFileInput'),
    openCameraCaptureBtn: document.getElementById('openCameraCaptureBtn'),
    openGalleryPickerBtn: document.getElementById('openGalleryPickerBtn'),
    cameraCaptureIcon: document.getElementById('cameraCaptureIcon'),
    cameraCaptureTitle: document.getElementById('cameraCaptureTitle'),
    cameraCaptureSub: document.getElementById('cameraCaptureSub'),
    galleryPickerSub: document.getElementById('galleryPickerSub'),
    openInlineRecorderBtn: document.getElementById('openInlineRecorderBtn'),
    liveCameraBox: document.getElementById('liveCameraBox'),
    liveCameraVideo: document.getElementById('liveCameraVideo'),
    liveCameraTimer: document.getElementById('liveCameraTimer'),
    liveCameraAudioBtn: document.getElementById('liveCameraAudioBtn'),
    liveCameraFlipBtn: document.getElementById('liveCameraFlipBtn'),
    liveCameraCloseBtn: document.getElementById('liveCameraCloseBtn'),
    liveCameraShutterBtn: document.getElementById('liveCameraShutterBtn'),
    liveCameraHint: document.getElementById('liveCameraHint'),
    galleryUploadProgressWrap: document.getElementById('galleryUploadProgressWrap'),
    galleryUploadProgressBar: document.getElementById('galleryUploadProgressBar'),
    galleryUploadProgressText: document.getElementById('galleryUploadProgressText'),
    newGalleryPreviewWrap: document.getElementById('newGalleryPreviewWrap'),
    newGalleryPreviewImg: document.getElementById('newGalleryPreviewImg'),
    newGalleryPreviewVideo: document.getElementById('newGalleryPreviewVideo'),
    newGalleryFileMeta: document.getElementById('newGalleryFileMeta'),
    newGalleryTitleInput: document.getElementById('newGalleryTitleInput'),
    galleryModalError: document.getElementById('galleryModalError'),
    addGallerySaveBtn: document.getElementById('addGallerySaveBtn'),
    galleryManageCount: document.getElementById('galleryManageCount'),
    galleryManageTabs: document.getElementById('galleryManageTabs'),
    galleryManageList: document.getElementById('galleryManageList'),
  };

  function applyViewMode(mode, { persist = false } = {}) {
    const isMobile = mode === 'mobile';
    document.body.classList.toggle('mobile-mode', isMobile);
    if (el.viewModeBtn) {
      el.viewModeBtn.setAttribute('aria-pressed', String(isMobile));
      el.viewModeBtn.setAttribute('title', isMobile ? 'Geniş görünüme geç' : 'Mobil görünüme geç');
      const labelEl = el.viewModeBtn.querySelector('.view-mode-label');
      const iconEl = el.viewModeBtn.querySelector('.view-mode-icon');
      if (labelEl) labelEl.textContent = isMobile ? 'Geniş' : 'Mobil';
      if (iconEl) {
        iconEl.innerHTML = isMobile
          ? '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'
          : '<rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/>';
      }
    }
    if (persist) {
      localStorage.setItem(VIEW_MODE_KEY, isMobile ? 'mobile' : 'desktop');
    }
  }

  function buildDemoPanelData() {
    const now = getIstanbulDateParts();
    const todayIso = isoFromYMD(now.year, now.month, now.day);
    const base = {
      ok: true,
      kullanici: {
        calisan_id: 'metin_001',
        calisan_adi: 'Metin',
        unvan: 'Bay Kuaförü',
        isletme_adi: 'Zarif Kuaför',
        yetki: 'yonetici',
        komisyon_orani: 40,
      },
      isletme_durum: {
        su_an_acik: true,
        otomatik_acik: true,
        durum_override: null,
      },
      personeller: [
        { calisan_id: 'metin_001', calisan_adi: 'Metin', kategori: 'erkek', unvan: 'Bay Kuaförü', telefon: '', yetki: 'yonetici', komisyon_orani: 40 },
        { calisan_id: 'kerem_001', calisan_adi: 'Kerem', kategori: 'erkek', unvan: 'Bay Kuaförü', telefon: '', yetki: 'calisan', komisyon_orani: 40 },
        { calisan_id: 'elif_001', calisan_adi: 'Elif', kategori: 'bayan', unvan: 'Bayan Kuaförü', telefon: '', yetki: 'calisan', komisyon_orani: 40 },
        { calisan_id: 'selin_001', calisan_adi: 'Selin', kategori: 'bayan', unvan: 'Bayan Kuaförü', telefon: '', yetki: 'calisan', komisyon_orani: 40 },
      ],
      galeri: [
        { oge_id: 'gal_def_e1', kategori: 'erkek', medya_tipi: 'image', baslik: 'Modern Fade & Kesim', alt_baslik: 'Saç Kesimi · 45 dk', hizmet_id: 'sac_tirasi', medya_url: '/gallery/erkek-1.jpg', kapak_url: null },
        { oge_id: 'gal_def_e2', kategori: 'erkek', medya_tipi: 'image', baslik: 'Sakal Tasarımı', alt_baslik: 'Saç / Sakal Kesimi · 60 dk', hizmet_id: 'sac_sakal', medya_url: '/gallery/erkek-2.jpg', kapak_url: null },
        { oge_id: 'gal_def_e3', kategori: 'erkek', medya_tipi: 'image', baslik: 'Cilt & Buhar Maskesi', alt_baslik: 'Saç / Sakal / Maske · 90 dk', hizmet_id: 'sac_sakal_maske', medya_url: '/gallery/erkek-3.jpg', kapak_url: null },
        { oge_id: 'gal_def_e4', kategori: 'erkek', medya_tipi: 'image', baslik: 'Damat & VIP Bakım', alt_baslik: 'Damat Tıraşı · 120 dk', hizmet_id: 'damat_paketi', medya_url: '/gallery/erkek-4.jpg', kapak_url: null },
        { oge_id: 'gal_def_b1', kategori: 'bayan', medya_tipi: 'image', baslik: 'Katlı Kesim & Fön', alt_baslik: 'Saç Kesimi / Yıkama · 45 dk', hizmet_id: 'bayan_sac_kesim', medya_url: '/gallery/bayan-1.jpg', kapak_url: null },
        { oge_id: 'gal_def_b2', kategori: 'bayan', medya_tipi: 'image', baslik: 'Ombre & Balyaj', alt_baslik: 'Ombre / Balyaj · 180 dk', hizmet_id: 'bayan_ombre_balyaj', medya_url: '/gallery/bayan-2.jpg', kapak_url: null },
        { oge_id: 'gal_def_b3', kategori: 'bayan', medya_tipi: 'image', baslik: 'Keratin & Saç Bakımı', alt_baslik: 'Keratin / Saç Bakımı · 90 dk', hizmet_id: 'bayan_keratin_bakim', medya_url: '/gallery/bayan-3.jpg', kapak_url: null },
        { oge_id: 'gal_def_b4', kategori: 'bayan', medya_tipi: 'image', baslik: 'Gelin Saçı & Makyaj', alt_baslik: 'Gelin Saçı / Makyaj · 180 dk', hizmet_id: 'bayan_gelin_basi', medya_url: '/gallery/bayan-4.jpg', kapak_url: null },
      ],
      ozet: {
        gerceklesen_ciro: 14850,
        tamamlanan_adet: 20,
        bekleyen_ciro: 3150,
        bekleyen_adet: 4,
        toplam_komisyon: 5940,
        salon_net: 8910,
        iptal_adet: 1,
        gelmedi_adet: 0,
        toplam_randevu: 24,
      },
      personel_ozeti: [
        { calisan_id: 'metin_001', calisan_adi: 'Metin (Bay)', tamamlanan_adet: 7, komisyon_orani: 40, ciro: 4850, komisyon_tl: 1940, salon_net_tl: 2910 },
        { calisan_id: 'kerem_001', calisan_adi: 'Kerem (Bay)', tamamlanan_adet: 5, komisyon_orani: 40, ciro: 3800, komisyon_tl: 1520, salon_net_tl: 2280 },
        { calisan_id: 'elif_001', calisan_adi: 'Elif (Bayan)', tamamlanan_adet: 5, komisyon_orani: 40, ciro: 3700, komisyon_tl: 1480, salon_net_tl: 2220 },
        { calisan_id: 'selin_001', calisan_adi: 'Selin (Bayan)', tamamlanan_adet: 3, komisyon_orani: 40, ciro: 2500, komisyon_tl: 1000, salon_net_tl: 1500 },
      ],
      hizmet_dagilimi: [
        { hizmet_adi: 'Saç / Sakal Kesimi', adet: 8, ciro: 5600 },
        { hizmet_adi: 'Ombre / Balyaj', adet: 1, ciro: 4500 },
        { hizmet_adi: 'Keratin / Saç Bakımı', adet: 1, ciro: 2500 },
        { hizmet_adi: 'Saç Kesimi', adet: 6, ciro: 2250 },
      ],
      hizmetler: [
        { hizmet_id: 'sac_tirasi', hizmet_adi: 'Saç Kesimi', sure_dakika: 45, fiyat_tl: 400, kategori: 'erkek', aktif: true },
        { hizmet_id: 'sakal_tirasi', hizmet_adi: 'Sakal Tıraşı', sure_dakika: 30, fiyat_tl: 300, kategori: 'erkek', aktif: true },
        { hizmet_id: 'sac_sakal', hizmet_adi: 'Saç / Sakal Kesimi', sure_dakika: 60, fiyat_tl: 700, kategori: 'erkek', aktif: true },
        { hizmet_id: 'yikama_fon', hizmet_adi: 'Yıkama / Fön', sure_dakika: 30, fiyat_tl: 250, kategori: 'erkek', aktif: true },
        { hizmet_id: 'sac_sakal_maske', hizmet_adi: 'Saç / Sakal / Maske', sure_dakika: 90, fiyat_tl: 1000, kategori: 'erkek', aktif: true },
        { hizmet_id: 'damat_paketi', hizmet_adi: 'Damat Tıraşı', sure_dakika: 120, fiyat_tl: 3000, kategori: 'erkek', aktif: true },
        { hizmet_id: 'vip_paketi', hizmet_adi: 'VIP Bakım Paketi', sure_dakika: 180, fiyat_tl: 3500, kategori: 'erkek', aktif: true },
        { hizmet_id: 'bayan_sac_kesim', hizmet_adi: 'Saç Kesimi / Yıkama', sure_dakika: 45, fiyat_tl: 1000, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_fon', hizmet_adi: 'Fön / Şekillendirme', sure_dakika: 30, fiyat_tl: 500, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_dip_boya', hizmet_adi: 'Dip Boya', sure_dakika: 90, fiyat_tl: 1500, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_komple_boya', hizmet_adi: 'Komple Boya', sure_dakika: 120, fiyat_tl: 2000, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_ombre_balyaj', hizmet_adi: 'Ombre / Balyaj', sure_dakika: 180, fiyat_tl: 10000, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_keratin_bakim', hizmet_adi: 'Keratin / Saç Bakımı', sure_dakika: 90, fiyat_tl: 4000, kategori: 'bayan', aktif: true },
        { hizmet_id: 'bayan_gelin_basi', hizmet_adi: 'Gelin Saçı / Makyaj', sure_dakika: 180, fiyat_tl: 15000, kategori: 'bayan', aktif: true },
      ],
      randevular: [
        {
          randevu_id: 'demo_101',
          musteri_adi: 'Emre Yılmaz',
          musteri_telefon: '05324851920',
          hizmet_adi: 'Saç Kesimi + Yıkama / Fön',
          calisan_id: 'metin_001',
          calisan_adi: 'Metin',
          tarih: todayIso,
          baslangic_saat: '13:00',
          bitis_saat: '14:15',
          fiyat_tl: 650,
          etkin_durum: 'planlandi',
          odeme_notu: 'WhatsApp onaylı',
        },
        {
          randevu_id: 'demo_102',
          musteri_adi: 'Hakan Kaya',
          musteri_telefon: '05351234567',
          hizmet_adi: 'Saç / Sakal Kesimi',
          calisan_id: 'metin_001',
          calisan_adi: 'Metin',
          tarih: todayIso,
          baslangic_saat: '11:30',
          bitis_saat: '12:30',
          fiyat_tl: 700,
          etkin_durum: 'tamamlandi',
          odeme_notu: 'Kapı kaydı (/kayıt)',
        },
        {
          randevu_id: 'demo_103',
          musteri_adi: 'Zeynep Demir',
          musteri_telefon: '05429876543',
          hizmet_adi: 'Keratin / Saç Bakımı',
          calisan_id: 'elif_001',
          calisan_adi: 'Elif',
          tarih: todayIso,
          baslangic_saat: '10:00',
          bitis_saat: '11:30',
          fiyat_tl: 4000,
          etkin_durum: 'tamamlandi',
          odeme_notu: 'Kart ile ödendi',
        },
        {
          randevu_id: 'demo_104',
          musteri_adi: 'Burak Arslan',
          musteri_telefon: '05387654321',
          hizmet_adi: 'Saç / Sakal / Maske',
          calisan_id: 'kerem_001',
          calisan_adi: 'Kerem',
          tarih: todayIso,
          baslangic_saat: '15:30',
          bitis_saat: '17:00',
          fiyat_tl: 1000,
          etkin_durum: 'planlandi',
          odeme_notu: '',
        },
      ],
    };
    const isTimed = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
    const savedCat = !isTimed && window.DemoSession && window.DemoSession.loadLegacyCatalog
      ? window.DemoSession.loadLegacyCatalog()
      : null;
    if (savedCat) {
      if (savedCat.isletme_durum) {
        Object.assign(base.isletme_durum, savedCat.isletme_durum);
      }
      if (Array.isArray(savedCat.personeller) && savedCat.personeller.length) {
        base.personeller = savedCat.personeller;
        const summaryById = new Map((base.personel_ozeti || []).map((s) => [String(s.calisan_id), s]));
        base.personel_ozeti = savedCat.personeller.map((p) => {
          const prev = summaryById.get(String(p.calisan_id));
          if (prev) {
            const rate = Number(p.komisyon_orani ?? prev.komisyon_orani ?? 40);
            const kom = Math.round((prev.ciro * rate) / 100);
            return { ...prev, komisyon_orani: rate, komisyon_tl: kom, salon_net_tl: prev.ciro - kom };
          }
          return {
            calisan_id: p.calisan_id,
            calisan_adi: p.calisan_adi,
            tamamlanan_adet: 0,
            komisyon_orani: Number(p.komisyon_orani ?? 40),
            ciro: 0,
            komisyon_tl: 0,
            salon_net_tl: 0,
          };
        });
      }
      if (Array.isArray(savedCat.hizmetler) && savedCat.hizmetler.length) {
        base.hizmetler = savedCat.hizmetler;
      }
      if (Array.isArray(savedCat.galeri)) {
        base.galeri = savedCat.galeri;
      }
      if (Array.isArray(savedCat.randevular)) {
        const defaultIds = new Set(base.randevular.map((r) => String(r.randevu_id)));
        base.randevular = savedCat.randevular;
        const extraAppts = savedCat.randevular.filter((r) => !defaultIds.has(String(r.randevu_id)));
        const extraPending = extraAppts.filter((r) => r.etkin_durum === 'planlandi' || r.etkin_durum === 'basladi');
        base.ozet.bekleyen_ciro += extraPending.reduce((acc, r) => acc + Number(r.fiyat_tl || 0), 0);
        base.ozet.bekleyen_adet += extraPending.length;
        base.ozet.toplam_randevu += extraAppts.length;
      }
    }
    return base;
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2500);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatMoney(num) {
    return '₺' + Number(num || 0).toLocaleString('tr-TR');
  }

  function getIstanbulDateParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    return { year: Number(map.year), month: Number(map.month), day: Number(map.day) };
  }

  function isoFromYMD(y, m, d) {
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toISOString().slice(0, 10);
  }

  function applyPresetDates(preset) {
    const { year, month, day } = getIstanbulDateParts();
    const todayUtc = new Date(Date.UTC(year, month - 1, day));
    let start = todayUtc;
    let end = todayUtc;

    if (preset === 'yesterday') {
      const yst = new Date(todayUtc.getTime() - 86400000);
      start = yst;
      end = yst;
    } else if (preset === 'week') {
      const dow = (todayUtc.getUTCDay() + 6) % 7; // Monday=0
      start = new Date(todayUtc.getTime() - dow * 86400000);
      end = new Date(start.getTime() + 6 * 86400000);
    } else if (preset === 'month') {
      start = new Date(Date.UTC(year, month - 1, 1));
      end = new Date(Date.UTC(year, month, 0));
    } else if (preset === 'prev_month') {
      start = new Date(Date.UTC(year, month - 2, 1));
      end = new Date(Date.UTC(year, month - 1, 0));
    }

    state.preset = preset;
    state.startDate = start.toISOString().slice(0, 10);
    state.endDate = end.toISOString().slice(0, 10);
    el.startDateInput.value = state.startDate;
    el.endDateInput.value = state.endDate;

    el.presetRow.querySelectorAll('.preset-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === preset);
    });
  }

  let lastActivityWriteMs = 0;
  let lastServerTouchMs = 0;
  let keepaliveInFlight = false;

  function startClientSessionClock({ freshLogin = false } = {}) {
    if (IS_DEMO_MODE) return;
    const now = Date.now();
    if (freshLogin) {
      localStorage.setItem(LOGIN_AT_KEY, String(now));
      localStorage.setItem(LAST_ACTIVE_KEY, String(now));
      lastActivityWriteMs = now;
      lastServerTouchMs = now;
      return;
    }
    if (!state.token) return;
    const loginAt = Number(localStorage.getItem(LOGIN_AT_KEY) || 0);
    const lastActive = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
    if (!Number.isFinite(loginAt) || loginAt <= 0) {
      localStorage.setItem(LOGIN_AT_KEY, String(now));
    }
    if (!Number.isFinite(lastActive) || lastActive <= 0) {
      localStorage.setItem(LAST_ACTIVE_KEY, String(now));
      lastActivityWriteMs = now;
    } else {
      lastActivityWriteMs = lastActive;
    }
  }

  function expireClientSession(reasonMsg, { notifyServer = true } = {}) {
    if (IS_DEMO_MODE || !state.token) return;
    const expiredToken = state.token;
    switchToLogin();
    if (reasonMsg) {
      showLoginError(reasonMsg);
      showToast(reasonMsg);
    }
    if (notifyServer && expiredToken) {
      fetch(`${API_BASE}/${WEBHOOK_PREFIX}panel-cikis`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ token: expiredToken }),
      }).catch(() => {});
    }
  }

  function checkSessionExpiry() {
    if (IS_DEMO_MODE || !state.token) return false;
    if (!localStorage.getItem(TOKEN_KEY)) {
      switchToLogin();
      showToast('Oturum kapatıldı');
      return true;
    }
    const now = Date.now();
    const loginAt = Number(localStorage.getItem(LOGIN_AT_KEY) || 0);
    const lastActive = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
    if (loginAt > 0 && now - loginAt >= SESSION_ABSOLUTE_MS) {
      expireClientSession('Güvenlik nedeniyle 24 saatlik oturum süresi doldu. Lütfen tekrar giriş yapın.', { notifyServer: true });
      return true;
    }
    if (lastActive > 0 && now - lastActive >= SESSION_IDLE_MS) {
      expireClientSession('Güvenlik nedeniyle 2 saat hareketsizlik sonrası oturum kapatıldı.', { notifyServer: true });
      return true;
    }
    return false;
  }

  function recordUserActivity({ fromApi = false } = {}) {
    if (IS_DEMO_MODE || !state.token) return;
    if (!fromApi && checkSessionExpiry()) return;
    const now = Date.now();
    if (fromApi || now - lastActivityWriteMs >= ACTIVITY_WRITE_THROTTLE_MS) {
      lastActivityWriteMs = now;
      localStorage.setItem(LAST_ACTIVE_KEY, String(now));
    }
    if (fromApi) {
      lastServerTouchMs = now;
    } else if (
      !keepaliveInFlight
      && lastServerTouchMs > 0
      && state.startDate
      && state.endDate
      && now - lastServerTouchMs >= SERVER_KEEPALIVE_INTERVAL_MS
    ) {
      keepaliveInFlight = true;
      apiPost('panel-rapor', {
        token: state.token,
        baslangic: state.startDate,
        bitis: state.endDate,
        calisan_id: state.selectedStaffId,
      })
        .catch(() => {})
        .finally(() => {
          keepaliveInFlight = false;
        });
    }
  }

  async function apiPost(endpoint, payload) {
    const isPublicAuthEndpoint = endpoint === 'panel-kod-gonder' || endpoint === 'panel-kod-dogrula' || endpoint === 'panel-cikis';
    const res = await fetch(`${API_BASE}/${WEBHOOK_PREFIX}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.message || 'İşlem gerçekleştirilemedi.');
      err.status = res.status;
      err.code = data.error || '';
      if (!IS_DEMO_MODE && !isPublicAuthEndpoint && res.status === 401) {
        err.sessionHandled = true;
        expireClientSession(data.message || 'Oturum süresi doldu. Lütfen tekrar giriş yapın.', { notifyServer: false });
      }
      throw err;
    }
    if (!IS_DEMO_MODE && !isPublicAuthEndpoint) {
      recordUserActivity({ fromApi: true });
    }
    return data;
  }

  function showLoginError(msg) {
    if (!msg) {
      el.loginError.classList.add('hidden');
      el.loginError.textContent = '';
      return;
    }
    el.loginError.textContent = msg;
    el.loginError.classList.remove('hidden');
  }

  let otpCooldownTimer = null;
  let otpCooldownRemaining = 0;

  function clearOtpCooldown() {
    if (otpCooldownTimer) {
      clearInterval(otpCooldownTimer);
      otpCooldownTimer = null;
    }
    otpCooldownRemaining = 0;
    if (el.resendCodeBtn) {
      el.resendCodeBtn.disabled = false;
      el.resendCodeBtn.textContent = 'Kodu Tekrar Gönder';
    }
  }

  function startOtpCooldown(seconds = 30) {
    clearOtpCooldown();
    otpCooldownRemaining = seconds;
    const updateBtn = () => {
      if (!el.resendCodeBtn) return;
      if (otpCooldownRemaining > 0) {
        el.resendCodeBtn.disabled = true;
        el.resendCodeBtn.textContent = `Tekrar gönder (${otpCooldownRemaining} sn)`;
      } else {
        clearOtpCooldown();
      }
    };
    updateBtn();
    otpCooldownTimer = setInterval(() => {
      otpCooldownRemaining -= 1;
      updateBtn();
    }, 1000);
  }

  function switchToLogin() {
    clearOtpCooldown();
    closePriceModal();
    closePricesListModal();
    closeStaffManageModal();
    closeGalleryManageModal();
    closeCreateApptModal();
    closeEditModal();
    closeCommissionModal();
    state.token = '';
    state.data = null;
    state.editingAppt = null;
    state.editingCommissionStaff = null;
    state.editingService = null;
    state.searchQuery = '';
    lastActivityWriteMs = 0;
    lastServerTouchMs = 0;
    if (el.apptSearchInput) el.apptSearchInput.value = '';
    if (el.appointmentsList) el.appointmentsList.innerHTML = '';
    if (el.staffSummaryList) el.staffSummaryList.innerHTML = '';
    if (el.staffManageList) el.staffManageList.innerHTML = '';
    if (el.serviceBreakdownList) el.serviceBreakdownList.innerHTML = '';
    if (el.servicePricesList) el.servicePricesList.innerHTML = '';
    if (el.galleryManageList) el.galleryManageList.innerHTML = '';
    if (el.staffFilterWrap) el.staffFilterWrap.innerHTML = '';
    if (el.userSubtitle) el.userSubtitle.textContent = '—';
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LAST_ACTIVE_KEY);
    localStorage.removeItem(LOGIN_AT_KEY);
    el.dashboardView.classList.add('hidden');
    el.loginView.classList.remove('hidden');
    el.codeForm.classList.add('hidden');
    el.phoneForm.classList.remove('hidden');
    el.codeInput.value = '';
    showLoginError('');
  }

  function switchToDashboard() {
    el.loginView.classList.add('hidden');
    el.dashboardView.classList.remove('hidden');
  }

  function statusLabel(st) {
    if (st === 'tamamlandi' || st === 'otomatik_tamamlandi') return 'Tamamlandı';
    if (st === 'planlandi' || st === 'basladi') return 'Planlı';
    if (st === 'gelmedi') return 'Gelmedi';
    if (st === 'iptal') return 'İptal';
    return st || '—';
  }

  function categoryLabel(kat) {
    if (kat === 'bayan') return 'Bayan Kuaförü';
    if (kat === 'ikisi') return 'Bay & Bayan Kuaförü';
    return 'Bay Kuaförü';
  }

  function getFilteredAppointments() {
    let list = Array.isArray(state.data?.randevular) ? state.data.randevular : [];
    if (state.statusFilter === 'iptal_gelmedi') {
      list = list.filter((r) => r.etkin_durum === 'iptal' || r.etkin_durum === 'gelmedi');
    } else if (state.statusFilter === 'planlandi') {
      list = list.filter((r) => r.etkin_durum === 'planlandi' || r.etkin_durum === 'basladi');
    } else if (state.statusFilter !== 'all') {
      list = list.filter((r) => r.etkin_durum === state.statusFilter);
    }
    const q = (state.searchQuery || '').trim().toLocaleLowerCase('tr-TR');
    if (!q) return list;
    return list.filter((r) =>
      [r.musteri_adi, r.musteri_telefon, r.hizmet_adi, r.calisan_adi, r.odeme_notu, r.tarih]
        .some((v) => String(v || '').toLocaleLowerCase('tr-TR').includes(q)),
    );
  }

  function renderDashboard() {
    const d = state.data;
    if (!d) return;

    const u = d.kullanici || {};
    const isAdmin = u.yetki === 'yonetici';
    const oz = d.ozet || {};

    el.salonTitle.textContent = u.isletme_adi || (IS_MZPRIVE ? 'Muhammet Zengin Privé' : 'Zarif Kuaför');
    if (el.brandBadgeSm && IS_MZPRIVE) {
      el.brandBadgeSm.textContent = 'MZ';
    }
    el.roleBadge.textContent = isAdmin ? 'Yönetici' : 'Kuaför';
    const cleanUnvan = String(u.unvan || '').trim().replace(/^Erkek\s+Kuaförü$/i, 'Bay Kuaförü');
    el.userSubtitle.textContent = `${u.calisan_adi || ''}${cleanUnvan ? ' · ' + cleanUnvan : ''}`;

    // Staff Filter (Admin only)
    if (isAdmin && Array.isArray(d.personeller) && d.personeller.length > 0) {
      el.staffFilterWrap.classList.remove('hidden');
      const chips = [
        `<button type="button" class="staff-chip ${!state.selectedStaffId ? 'active' : ''}" data-staff-id="">Tüm Salon</button>`,
        ...d.personeller.map(
          (p) => `<button type="button" class="staff-chip ${state.selectedStaffId === p.calisan_id ? 'active' : ''}" data-staff-id="${escapeHtml(p.calisan_id)}">${escapeHtml(p.calisan_adi)}</button>`,
        ),
      ];
      el.staffFilterWrap.innerHTML = chips.join('');
    } else {
      el.staffFilterWrap.classList.add('hidden');
      el.staffFilterWrap.innerHTML = '';
    }

    // KPI Cards
    const isTimedDemo = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
    const kpiRevLabel = el.kpiRevenue ? el.kpiRevenue.parentElement?.querySelector('.kpi-label') : null;
    if (isTimedDemo) {
      if (kpiRevLabel) kpiRevLabel.textContent = 'Toplam İşlem Cirosu';
      el.kpiRevenue.textContent = formatMoney(oz.toplam_aktif_ciro ?? oz.gerceklesen_ciro);
      el.kpiCompletedSub.textContent = `${oz.toplam_aktif_adet || 0} işlem (${oz.tamamlanan_adet || 0} tamamlandı)`;
    } else {
      if (kpiRevLabel) kpiRevLabel.textContent = 'Gerçekleşen Ciro';
      el.kpiRevenue.textContent = formatMoney(oz.gerceklesen_ciro);
      el.kpiCompletedSub.textContent = `${oz.tamamlanan_adet || 0} tamamlanan işlem`;
    }

    el.kpiPendingRevenue.textContent = formatMoney(oz.bekleyen_ciro);
    el.kpiPendingSub.textContent = `${oz.bekleyen_adet || 0} bekleyen randevu`;

    const myRate = Number(u.komisyon_orani || 0);
    el.kpiCommissionLabel.textContent = isAdmin && !state.selectedStaffId ? 'Hakediş' : 'Hakediş / Kazanç';
    el.kpiCommission.textContent = formatMoney(oz.toplam_komisyon);
    if (isAdmin && !state.selectedStaffId) {
      el.kpiCommissionSub.textContent = 'Personel kazanç toplamı';
    } else {
      el.kpiCommissionSub.textContent = myRate > 0 ? `Kazanç: %${myRate}` : 'Kazanç tanımlı değil';
    }

    if (isAdmin) {
      el.kpiExtraLabel.textContent = 'Salon Net';
      el.kpiExtraValue.textContent = formatMoney(oz.salon_net);
      el.kpiExtraSub.textContent = `İptal: ${oz.iptal_adet || 0} · Gelmedi: ${oz.gelmedi_adet || 0}`;
    } else {
      el.kpiExtraLabel.textContent = 'İptal / Gelmedi';
      el.kpiExtraValue.textContent = `${oz.iptal_adet || 0} / ${oz.gelmedi_adet || 0}`;
      el.kpiExtraSub.textContent = `Toplam ${oz.toplam_randevu || 0} kayıt`;
    }

    // Staff Performance (Admin)
    const staffCardHint = el.staffSummaryCard ? el.staffSummaryCard.querySelector('.card-head .card-hint') : null;
    if (isAdmin && isTimedDemo) {
      el.staffSummaryCard.classList.remove('hidden');
      if (staffCardHint) {
        staffCardHint.textContent = 'Müşteri ekranında seçilen personel ve hizmetler üzerinden';
      }
      if (!Array.isArray(d.personel_ozeti) || d.personel_ozeti.length === 0) {
        el.staffSummaryList.innerHTML =
          '<div class="empty-state">Henüz işlem kaydı yok. Müşteri randevu ekranından hizmetleri işaretleyip personel seçerek randevu oluşturduğunuzda o personelin kazanç hesabı burada gösterilir.</div>';
      } else {
        el.staffSummaryList.innerHTML = d.personel_ozeti
          .map(
            (p) => `
            <div class="staff-sum-card">
              <div class="staff-sum-top">
                <div>
                  <div class="staff-sum-name">${escapeHtml(p.calisan_adi)}</div>
                  <div class="card-hint">${p.tamamlanan_adet || 0} işlem · Kazanç %${Number(p.komisyon_orani || 0)}</div>
                </div>
                <button type="button" class="btn-mini edit-commission-btn" data-staff-id="${escapeHtml(p.calisan_id)}" data-staff-name="${escapeHtml(p.calisan_adi)}" data-rate="${Number(p.komisyon_orani || 0)}">Kazanç %</button>
              </div>
              <div class="staff-sum-metrics">
                <div><span>Ciro</span><strong>${formatMoney(p.ciro)}</strong></div>
                <div><span>Hakediş</span><strong>${formatMoney(p.komisyon_tl)}</strong></div>
                <div><span>Salon Net</span><strong>${formatMoney(p.salon_net_tl)}</strong></div>
              </div>
            </div>
          `,
          )
          .join('');
      }
    } else if (isAdmin && Array.isArray(d.personel_ozeti) && d.personel_ozeti.length > 0) {
      el.staffSummaryCard.classList.remove('hidden');
      if (staffCardHint) {
        staffCardHint.textContent = 'Tamamlanan işlemler üzerinden';
      }
      el.staffSummaryList.innerHTML = d.personel_ozeti
        .map(
          (p) => `
          <div class="staff-sum-card">
            <div class="staff-sum-top">
              <div>
                <div class="staff-sum-name">${escapeHtml(p.calisan_adi)}</div>
                <div class="card-hint">${p.tamamlanan_adet || 0} işlem · Kazanç %${Number(p.komisyon_orani || 0)}</div>
              </div>
              <button type="button" class="btn-mini edit-commission-btn" data-staff-id="${escapeHtml(p.calisan_id)}" data-staff-name="${escapeHtml(p.calisan_adi)}" data-rate="${Number(p.komisyon_orani || 0)}">Kazanç %</button>
            </div>
            <div class="staff-sum-metrics">
              <div><span>Ciro</span><strong>${formatMoney(p.ciro)}</strong></div>
              <div><span>Hakediş</span><strong>${formatMoney(p.komisyon_tl)}</strong></div>
              <div><span>Salon Net</span><strong>${formatMoney(p.salon_net_tl)}</strong></div>
            </div>
          </div>
        `,
        )
        .join('');
    } else {
      el.staffSummaryCard.classList.add('hidden');
      el.staffSummaryList.innerHTML = '';
    }

    // Service Breakdown
    const hd = Array.isArray(d.hizmet_dagilimi) ? d.hizmet_dagilimi : [];
    el.serviceBreakdownCount.textContent = `${hd.length} hizmet`;
    if (hd.length === 0) {
      el.serviceBreakdownList.innerHTML = isTimedDemo
        ? '<div class="empty-state">Henüz seçilmiş hizmet kaydı yok. Müşteri ekranında işaretlediğiniz hizmetler anında buraya eklenir.</div>'
        : '<div class="empty-state">Seçili tarih aralığında tamamlanmış hizmet bulunmuyor.</div>';
    } else {
      const maxCiro = Math.max(...hd.map((h) => Number(h.ciro || 0)), 1);
      el.serviceBreakdownList.innerHTML = hd
        .map((h) => {
          const pct = Math.max(4, Math.round((Number(h.ciro || 0) / maxCiro) * 100));
          return `
            <div class="breakdown-row">
              <div class="breakdown-meta">
                <span>${escapeHtml(h.hizmet_adi)} (${h.adet} adet)</span>
                <strong>${formatMoney(h.ciro)}</strong>
              </div>
              <div class="breakdown-bar-bg">
                <div class="breakdown-bar-fill" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    renderSalonStatusButton();
    renderServicePrices();
    renderStaffManageSection();
    renderGalleryManageSection();
    renderAppointmentsList();
  }

  function renderSalonStatusButton() {
    const btn = el.salonStatusBtn;
    if (!btn) return;
    const durum = state.data?.isletme_durum;
    const isAdmin = state.data?.kullanici?.yetki === 'yonetici';

    if (!durum) {
      btn.classList.add('hidden');
      return;
    }

    const isOpen = Boolean(durum.su_an_acik);
    const dot = btn.querySelector('.status-toggle-dot');
    const label = btn.querySelector('.status-toggle-label');

    btn.classList.remove('hidden');
    btn.classList.toggle('is-open', isOpen);
    btn.classList.toggle('is-closed', !isOpen);
    btn.classList.toggle('is-admin', isAdmin);

    if (dot) {
      dot.innerHTML = isOpen
        ? ''
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
    if (label) {
      label.textContent = isOpen ? 'Açık' : 'Kapalı';
    }

    if (isAdmin) {
      btn.disabled = state.statusSaving;
      btn.setAttribute(
        'title',
        isOpen ? 'İşletme şu an AÇIK — kapatmak için tıklayın' : 'İşletme şu an KAPALI — açmak için tıklayın',
      );
    } else {
      btn.disabled = true;
      btn.setAttribute('title', 'İşletme durumu (yalnızca yönetici değiştirebilir)');
    }
  }

  function renderServicePrices() {
    const isAdmin = state.data?.kullanici?.yetki === 'yonetici';
    const services = Array.isArray(state.data?.hizmetler) ? state.data.hizmetler : [];

    if (!isAdmin || services.length === 0) {
      el.openPricesBtn.classList.add('hidden');
      closePricesListModal();
      el.servicePricesList.innerHTML = '';
      return;
    }

    el.openPricesBtn.classList.remove('hidden');

    const filtered = state.priceCategoryFilter === 'all'
      ? services
      : services.filter((s) => s.kategori === state.priceCategoryFilter);

    if (filtered.length === 0) {
      el.servicePricesList.innerHTML = '<div class="empty-state">Bu kategoride hizmet bulunmuyor.</div>';
      return;
    }

    el.servicePricesList.innerHTML = filtered
      .map((s) => {
        const isPassive = s.aktif === false;
        return `
        <div class="service-price-item ${isPassive ? 'is-passive' : ''}">
          <div class="service-price-info">
            <div class="service-price-name">${escapeHtml(s.hizmet_adi)}${isPassive ? '<span class="service-passive-badge">Pasif</span>' : ''}</div>
            <div class="service-price-meta">${Number(s.sure_dakika || 0)} dk · ${escapeHtml(categoryLabel(s.kategori))}</div>
          </div>
          <div class="service-price-right">
            <span class="service-price-val">${formatMoney(s.fiyat_tl)}</span>
            <button type="button" class="btn-mini edit-service-price-btn" data-service-id="${escapeHtml(s.hizmet_id)}">Düzenle</button>
          </div>
        </div>
      `;
      })
      .join('');
  }

  function renderAppointmentsList() {
    const filtered = getFilteredAppointments();
    el.appointmentsCountLabel.textContent = `${filtered.length} kayıt`;
    if (filtered.length === 0) {
      const isTimedDemo = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
      const totalAll = (state.data?.randevular || []).length;
      el.appointmentsList.innerHTML = isTimedDemo && totalAll === 0
        ? '<div class="empty-state">Henüz randevu veya işlem geçmişi yok. Müşteri randevu ekranından oluşturacağınız randevular anında burada listelenir.</div>'
        : '<div class="empty-state">Bu filtrede randevu kaydı bulunamadı.</div>';
      return;
    }

    el.appointmentsList.innerHTML = filtered
      .map((r) => {
        const badgeClass = escapeHtml(r.etkin_durum);
        const tel = r.musteri_telefon ? ` · ${escapeHtml(r.musteri_telefon)}` : '';
        return `
          <div class="appt-row">
            <div class="appt-main">
              <div class="appt-title-line">
                <span class="appt-customer">${escapeHtml(r.musteri_adi)}</span>
                <span class="appt-badge ${badgeClass}">${escapeHtml(statusLabel(r.etkin_durum))}</span>
              </div>
              <div class="appt-sub">${escapeHtml(r.hizmet_adi)} · ${escapeHtml(r.calisan_adi)}</div>
              <div class="appt-sub">${escapeHtml(r.tarih)} · ${escapeHtml(r.baslangic_saat)} – ${escapeHtml(r.bitis_saat)}${tel}</div>
              ${r.odeme_notu ? `<div class="appt-note">Not: ${escapeHtml(r.odeme_notu)}</div>` : ''}
            </div>
            <div class="appt-right">
              <div class="appt-price">${formatMoney(r.fiyat_tl)}</div>
              <button type="button" class="btn-mini edit-appt-btn" data-id="${escapeHtml(r.randevu_id)}">Düzenle</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function persistDemoBase() {
    if (!state.demoBase || !window.DemoSession) return;
    if (window.DemoSession.getSession().isTimedDemo) {
      state.demoBase = window.DemoSession.saveSandbox(state.demoBase);
    } else if (IS_DEMO_MODE && window.DemoSession.saveLegacyCatalog) {
      window.DemoSession.saveLegacyCatalog(state.demoBase);
    }
  }

  function notifyLiveSalonChanged() {
    if (window.DemoSession && window.DemoSession.pingLiveSync) {
      window.DemoSession.pingLiveSync();
    }
  }

  async function loadReport(options = {}) {
    const manual = Boolean(options && options.manual);
    if (IS_DEMO_MODE) {
      const isTimed = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
      if (isTimed && window.DemoSession) {
        state.demoBase = window.DemoSession.loadSandbox();
        state.data = window.DemoSession.recomputeSummaries(state.demoBase, {
          fromDate: state.startDate,
          toDate: state.endDate,
          staffId: state.selectedStaffId,
        });
        const salonName = state.demoBase?.kullanici?.isletme_adi;
        if (salonName) {
          document.title = `${salonName} — Yönetici Paneli`;
          if (el.brandBadgeSm) {
            el.brandBadgeSm.textContent = window.DemoSession.computeInitials(salonName, 'DM');
          }
        }
      } else {
        if (!state.demoBase) {
          state.demoBase = buildDemoPanelData();
        }
        const base = state.demoBase;
        if (state.selectedStaffId) {
          const staffSummary = (base.personel_ozeti || []).find((p) => p.calisan_id === state.selectedStaffId);
          const filteredAppts = (base.randevular || []).filter((r) => r.calisan_id === state.selectedStaffId);
          state.data = {
            ...base,
            ozet: staffSummary
              ? {
                  gerceklesen_ciro: staffSummary.ciro,
                  tamamlanan_adet: staffSummary.tamamlanan_adet,
                  bekleyen_ciro: filteredAppts.filter((r) => r.etkin_durum === 'planlandi' || r.etkin_durum === 'basladi').reduce((a, b) => a + Number(b.fiyat_tl || 0), 0),
                  bekleyen_adet: filteredAppts.filter((r) => r.etkin_durum === 'planlandi' || r.etkin_durum === 'basladi').length,
                  toplam_komisyon: staffSummary.komisyon_tl,
                  salon_net: staffSummary.salon_net_tl,
                  iptal_adet: 0,
                  gelmedi_adet: 0,
                  toplam_randevu: filteredAppts.length,
                }
              : base.ozet,
            randevular: filteredAppts,
          };
        } else {
          state.data = base;
        }
      }
      if (window.DemoSession && window.DemoSession.warmGalleryMedia && Array.isArray(state.data?.galeri)) {
        await window.DemoSession.warmGalleryMedia(state.data.galeri);
      }
      switchToDashboard();
      renderDashboard();
      if (manual) {
        showToast('Veriler güncellendi');
      }
      return;
    }
    if (!state.token) {
      switchToLogin();
      return;
    }
    if (manual && el.refreshBtn) {
      el.refreshBtn.disabled = true;
      el.refreshBtn.textContent = 'Yenileniyor...';
    }
    try {
      const data = await apiPost('panel-rapor', {
        token: state.token,
        baslangic: state.startDate,
        bitis: state.endDate,
        calisan_id: state.selectedStaffId,
      });
      state.data = data;
      switchToDashboard();
      renderDashboard();
      if (manual) {
        showToast('Veriler güncellendi');
      }
    } catch (err) {
      if (err.status === 401) {
        if (!err.sessionHandled) {
          showToast('Oturum süresi doldu');
          switchToLogin();
        }
      } else {
        showToast(err.message || 'Rapor yüklenemedi');
      }
    } finally {
      if (manual && el.refreshBtn) {
        el.refreshBtn.disabled = false;
        el.refreshBtn.textContent = 'Yenile';
      }
    }
  }

  function exportCsv() {
    const rows = getFilteredAppointments();
    if (rows.length === 0) {
      showToast('İndirilecek kayıt bulunmuyor');
      return;
    }
    const headers = ['Tarih', 'Saat', 'Kuaför', 'Müşteri', 'Telefon', 'Hizmet', 'Durum', 'Tutar TL', 'Not'];
    const escapeCsv = (val) => {
      let s = String(val ?? '');
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      headers.map(escapeCsv).join(';'),
      ...rows.map((r) => [
        r.tarih,
        `${r.baslangic_saat} - ${r.bitis_saat}`,
        r.calisan_adi,
        r.musteri_adi,
        r.musteri_telefon || '',
        r.hizmet_adi,
        statusLabel(r.etkin_durum),
        r.fiyat_tl ?? 0,
        r.odeme_notu || '',
      ].map(escapeCsv).join(';')),
    ];
    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = IS_DEMO_MODE
      ? `demo-rapor-${state.startDate}-${state.endDate}.csv`
      : `${IS_MZPRIVE ? 'muhammetzenginprive' : 'zarif'}-rapor-${state.startDate}-${state.endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function openEditModal(randevuId) {
    const appt = (state.data?.randevular || []).find((r) => String(r.randevu_id) === String(randevuId));
    if (!appt) return;
    state.editingAppt = appt;
    el.editModalMeta.textContent = `${appt.musteri_adi} · ${appt.hizmet_adi} (${appt.tarih} ${appt.baslangic_saat})`;
    el.editStatusSelect.value = ['tamamlandi', 'planlandi', 'gelmedi', 'iptal'].includes(appt.etkin_durum)
      ? appt.etkin_durum
      : 'tamamlandi';
    el.editPriceInput.value = Number(appt.fiyat_tl ?? 0);
    el.editNoteInput.value = appt.odeme_notu || '';
    el.editModalError.classList.add('hidden');
    el.editModal.classList.remove('hidden');
  }

  function closeEditModal() {
    state.editingAppt = null;
    el.editModal.classList.add('hidden');
  }

  // ==================== MANUAL APPOINTMENT CREATION ====================
  function getIstanbulNowFull() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    const hour = Number(map.hour) === 24 ? 0 : Number(map.hour || 0);
    const minute = Number(map.minute || 0);
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour,
      minute,
      totalMins: hour * 60 + minute,
      dateIso: `${map.year}-${map.month}-${map.day}`,
    };
  }

  function timeToMins(hhmm) {
    const parts = String(hhmm || '00:00').split(':');
    return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
  }

  function formatMinutesToHHMM(totalMins) {
    const clamped = Math.max(0, Math.round(totalMins));
    const h = Math.floor(clamped / 60) % 24;
    const m = clamped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function formatManualPhoneInput(val) {
    let digits = String(val || '').replace(/\D/g, '');
    if (digits.startsWith('90') && digits.length > 10) digits = '0' + digits.slice(2);
    if (digits.length > 0 && !digits.startsWith('0')) digits = '0' + digits;
    digits = digits.slice(0, 11);
    return [
      digits.slice(0, 4),
      digits.slice(4, 7),
      digits.slice(7, 9),
      digits.slice(9, 11),
    ].filter(Boolean).join(' ');
  }

  function normalizeManualPhone(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { ok: true, value: '' };
    let digits = trimmed.replace(/\D/g, '');
    if (digits.startsWith('90') && digits.length === 12) digits = '0' + digits.slice(2);
    else if (digits.startsWith('5') && digits.length === 10) digits = '0' + digits;
    if (/^05\d{9}$/.test(digits)) {
      return { ok: true, value: digits };
    }
    return { ok: false, error: 'Geçerli bir cep telefonu girin (05XX XXX XX XX) veya boş bırakın.' };
  }

  function getManualStaffList() {
    const d = state.data || {};
    const u = d.kullanici || {};
    const isAdmin = u.yetki === 'yonetici';
    const allStaff = Array.isArray(d.personeller) ? d.personeller : [];
    if (isAdmin && allStaff.length > 0) return allStaff;
    const selfInList = allStaff.find((p) => String(p.calisan_id) === String(u.calisan_id));
    if (selfInList) return [selfInList];
    const unvanStr = String(u.unvan || '').toLocaleLowerCase('tr-TR');
    const inferredCat = /bay\s*&\s*bayan|ikisi/.test(unvanStr)
      ? 'ikisi'
      : (/bayan|kadın/.test(unvanStr) ? 'bayan' : (/bay|erkek/.test(unvanStr) ? 'erkek' : 'ikisi'));
    return [{
      calisan_id: u.calisan_id || 'metin_001',
      calisan_adi: u.calisan_adi || 'Kuaför',
      unvan: u.unvan || '',
      kategori: u.kategori || inferredCat,
    }];
  }

  function getManualSelectedStaff() {
    if (!state.manualAppt.staffId) return null;
    const list = getManualStaffList();
    return list.find((p) => String(p.calisan_id) === String(state.manualAppt.staffId)) || null;
  }

  function getManualVisibleServices() {
    const staff = getManualSelectedStaff();
    const all = (Array.isArray(state.data?.hizmetler) ? state.data.hizmetler : [])
      .filter((s) => s.aktif !== false);
    if (!staff) return all;
    const cat = String(staff.kategori || '').toLowerCase();
    if (cat === 'erkek' || cat === 'bayan') {
      const scoped = all.filter((s) => String(s.kategori || 'erkek').toLowerCase() === cat);
      return scoped.length > 0 ? scoped : all;
    }
    return all;
  }

  function getManualSelectedServicesSummary() {
    const visible = getManualVisibleServices();
    const selected = state.manualAppt.serviceIds
      .map((id) => visible.find((s) => String(s.hizmet_id) === String(id)))
      .filter(Boolean);
    const totalDuration = selected.reduce((sum, s) => sum + Number(s.sure_dakika || 30), 0);
    const totalPrice = selected.reduce((sum, s) => sum + Number(s.fiyat_tl || 0), 0);
    const combinedName = selected.map((s) => s.hizmet_adi).join(' + ');
    return { selected, totalDuration, totalPrice, combinedName };
  }

  function setCreateApptError(msg) {
    if (!el.createApptModalError) return;
    if (!msg) {
      el.createApptModalError.textContent = '';
      el.createApptModalError.classList.add('hidden');
      return;
    }
    el.createApptModalError.textContent = msg;
    el.createApptModalError.classList.remove('hidden');
  }

  function renderManualStaffChips() {
    if (!el.manualApptStaffChips) return;
    const list = getManualStaffList();
    if (list.length === 1) {
      state.manualAppt.staffId = list[0].calisan_id || '';
    } else if (state.manualAppt.staffId && !list.some((p) => String(p.calisan_id) === String(state.manualAppt.staffId))) {
      state.manualAppt.staffId = '';
    }
    el.manualApptStaffChips.innerHTML = list
      .map((p) => {
        const active = String(p.calisan_id) === String(state.manualAppt.staffId);
        const catTag = p.kategori === 'bayan' ? 'Bayan' : (p.kategori === 'ikisi' ? 'Bay & Bayan' : 'Bay');
        return `<button type="button" class="manual-staff-chip${active ? ' active' : ''}" data-staff-id="${escapeHtml(p.calisan_id)}">${escapeHtml(p.calisan_adi)} <span class="manual-chip-sub">(${escapeHtml(catTag)})</span></button>`;
      })
      .join('');
  }

  function renderManualServicesGrid() {
    if (!el.manualApptServicesGrid) return;
    const staff = getManualSelectedStaff();
    if (!staff) {
      state.manualAppt.serviceIds = [];
      el.manualApptServicesGrid.innerHTML = '<div class="manual-slot-empty">Hizmetleri görmek için önce yukarıdan personel seçin.</div>';
      if (el.manualApptServiceSummary) {
        el.manualApptServiceSummary.classList.add('hidden');
        el.manualApptServiceSummary.classList.remove('has-selection');
      }
      return;
    }
    if (el.manualApptServiceSummary) {
      el.manualApptServiceSummary.classList.remove('hidden');
    }
    const visible = getManualVisibleServices();
    const visibleIds = new Set(visible.map((s) => String(s.hizmet_id)));
    state.manualAppt.serviceIds = state.manualAppt.serviceIds.filter((id) => visibleIds.has(String(id)));

    if (visible.length === 0) {
      el.manualApptServicesGrid.innerHTML = '<div class="empty-state">Aktif hizmet tanımlı değil.</div>';
    } else {
      el.manualApptServicesGrid.innerHTML = visible
        .map((s) => {
          const isSelected = state.manualAppt.serviceIds.includes(s.hizmet_id);
          const hasConflict = !isSelected && state.manualAppt.serviceIds.some((id) => servicesConflict(id, s.hizmet_id));
          return `
            <button type="button" class="manual-svc-card${isSelected ? ' selected' : ''}${hasConflict ? ' is-conflict' : ''}" data-hizmet-id="${escapeHtml(s.hizmet_id)}">
              <span class="manual-svc-name">${escapeHtml(s.hizmet_adi)}</span>
              <span class="manual-svc-meta">${Number(s.sure_dakika || 30)} dk · ${formatMoney(s.fiyat_tl)}</span>
            </button>
          `;
        })
        .join('');
    }

    const summary = getManualSelectedServicesSummary();
    if (el.manualApptServiceSummary) {
      if (summary.selected.length === 0) {
        el.manualApptServiceSummary.textContent = 'Lütfen en az bir hizmet seçin';
        el.manualApptServiceSummary.classList.remove('has-selection');
      } else {
        el.manualApptServiceSummary.textContent = `${summary.selected.length} hizmet · Toplam: ${summary.totalDuration} dk · ${formatMoney(summary.totalPrice)}`;
        el.manualApptServiceSummary.classList.add('has-selection');
      }
    }
  }

  function updateManualTimeBtn() {
    if (!el.manualApptTimeBtn) return;
    const ma = state.manualAppt;
    const hasSlot = Boolean(ma.selectedSlot && ma.selectedSlot.saat);
    el.manualApptTimeBtn.classList.toggle('is-open', Boolean(ma.slotsOpen));
    el.manualApptTimeBtn.classList.toggle('has-value', hasSlot);
    el.manualApptTimeBtn.setAttribute('aria-expanded', String(Boolean(ma.slotsOpen)));
    if (el.manualApptTimeBtnLabel) {
      if (hasSlot) {
        el.manualApptTimeBtnLabel.textContent = ma.selectedSlot.bitis_saat
          ? `${ma.selectedSlot.saat} – ${ma.selectedSlot.bitis_saat}`
          : ma.selectedSlot.saat;
      } else if (ma.slotsLoading) {
        el.manualApptTimeBtnLabel.textContent = 'Kontrol ediliyor...';
      } else {
        el.manualApptTimeBtnLabel.textContent = 'Saat Seç';
      }
    }
  }

  function setManualSlotsOpen(open) {
    state.manualAppt.slotsOpen = Boolean(open);
    if (el.manualApptSlotsGrid) {
      el.manualApptSlotsGrid.classList.toggle('hidden', !state.manualAppt.slotsOpen);
    }
    updateManualTimeBtn();
  }

  function getActiveAppointmentsForManualCheck() {
    const src = IS_DEMO_MODE
      ? (state.demoBase?.randevular || state.data?.randevular || [])
      : (state.data?.randevular || []);
    return src.filter((r) => ['planlandi', 'basladi', 'tamamlandi'].includes(r.etkin_durum));
  }

  function renderManualSlotsGrid() {
    if (!el.manualApptSlotsGrid) return;
    const ma = state.manualAppt;
    if (!getManualSelectedStaff()) {
      ma.selectedSlot = null;
      el.manualApptSlotsGrid.innerHTML = '<div class="manual-slot-empty">Uygun saatleri görmek için önce personel ve hizmet seçin.</div>';
      updateManualTimeBtn();
      return;
    }
    const summary = getManualSelectedServicesSummary();
    if (summary.selected.length === 0) {
      ma.selectedSlot = null;
      el.manualApptSlotsGrid.innerHTML = '<div class="manual-slot-empty">Uygun saatleri görmek için önce en az bir hizmet seçin.</div>';
      updateManualTimeBtn();
      return;
    }
    if (ma.slotsLoading) {
      el.manualApptSlotsGrid.innerHTML = '<div class="manual-slot-empty">Uygun saatler kontrol ediliyor...</div>';
      updateManualTimeBtn();
      return;
    }
    if (ma.slotsError) {
      ma.selectedSlot = null;
      el.manualApptSlotsGrid.innerHTML = `<div class="manual-slot-empty">${escapeHtml(ma.slotsError)}</div>`;
      updateManualTimeBtn();
      return;
    }
    const openSlots = ma.slots.filter((s) => s.uygun);
    if (ma.slots.length === 0 || openSlots.length === 0) {
      ma.selectedSlot = null;
      const isToday = ma.dateIso === getIstanbulNowFull().dateIso;
      const emptyMsg = isToday
        ? 'Bugün için uygun saat kalmadı. Soldan ileri bir tarih seçebilirsiniz.'
        : 'Bu gün için uygun saat kalmadı. Başka bir tarih veya personel seçebilirsiniz.';
      el.manualApptSlotsGrid.innerHTML = `<div class="manual-slot-empty">${emptyMsg}</div>`;
      updateManualTimeBtn();
      return;
    }
    if (ma.selectedSlot) {
      ma.selectedSlot = ma.slots.find((s) => s.saat === ma.selectedSlot.saat && s.uygun) || null;
    }
    el.manualApptSlotsGrid.innerHTML = ma.slots
      .map((slot) => {
        const selected = ma.selectedSlot && ma.selectedSlot.saat === slot.saat;
        return `<button type="button" class="manual-slot-btn${selected ? ' selected' : ''}" data-slot="${escapeHtml(slot.saat)}" ${slot.uygun ? '' : 'disabled'}>${escapeHtml(slot.saat)}</button>`;
      })
      .join('');
    updateManualTimeBtn();
  }

  async function loadManualApptSlots() {
    const ma = state.manualAppt;
    const staff = getManualSelectedStaff();
    const summary = getManualSelectedServicesSummary();
    ma.slotsError = '';
    if (!staff || !ma.dateIso || summary.selected.length === 0) {
      ma.slots = [];
      ma.selectedSlot = null;
      ma.slotsLoading = false;
      renderManualSlotsGrid();
      return;
    }

    const nowIst = getIstanbulNowFull();
    const [y, m, d] = ma.dateIso.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const durum = state.data?.isletme_durum || {};
    const isToday = ma.dateIso === nowIst.dateIso;
    if ((isToday && durum.durum_override === 'kapali') || (dow === 0 && !(isToday && durum.durum_override === 'acik'))) {
      ma.slots = [];
      ma.selectedSlot = null;
      ma.slotsLoading = false;
      ma.slotsError = 'İşletme bu tarihte kapalı görünüyor.';
      renderManualSlotsGrid();
      return;
    }

    if (IS_DEMO_MODE) {
      const busyRanges = [];
      getActiveAppointmentsForManualCheck().forEach((a) => {
        if (a.tarih !== ma.dateIso || String(a.calisan_id) !== String(staff.calisan_id)) return;
        const sm = timeToMins(a.baslangic_saat);
        const em = a.bitis_saat ? timeToMins(a.bitis_saat) : sm + 30;
        busyRanges.push([sm, em]);
      });
      const slots = [];
      for (let mins = 9 * 60; mins + summary.totalDuration <= 19 * 60; mins += 30) {
        if (isToday && mins <= nowIst.totalMins + 5) continue;
        const endMins = mins + summary.totalDuration;
        const lbl = formatMinutesToHHMM(mins);
        const endLbl = formatMinutesToHHMM(endMins);
        const overlaps = busyRanges.some(([bS, bE]) => mins < bE && endMins > bS);
        slots.push({
          saat: lbl,
          bitis_saat: endLbl,
          baslangic: `${ma.dateIso}T${lbl}:00+03:00`,
          bitis: `${ma.dateIso}T${endLbl}:00+03:00`,
          uygun: !overlaps,
        });
      }
      ma.slots = slots;
      ma.slotsLoading = false;
      renderManualSlotsGrid();
      return;
    }

    const reqSeq = ++ma.slotsReqSeq;
    ma.slotsLoading = true;
    renderManualSlotsGrid();

    try {
      const qs = new URLSearchParams({
        isletme_id: ISLETME_ID,
        calisan_id: staff.calisan_id,
        hizmet_id: summary.selected[0].hizmet_id,
        hizmet_ids: summary.selected.map((s) => s.hizmet_id).join(','),
        tarih: ma.dateIso,
      });
      const res = await fetch(`${API_BASE}/${WEBHOOK_PREFIX}web-uygun-saatler?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (reqSeq !== ma.slotsReqSeq) return;
      if (!res.ok || !Array.isArray(data.uygun_saatler)) {
        ma.slots = [];
        ma.slotsError = data.message || 'Uygun saatler şu an alınamadı.';
      } else {
        ma.slots = data.uygun_saatler.map((s) => ({
          saat: s.saat,
          bitis_saat: s.bitis_saat || '',
          baslangic: s.baslangic,
          bitis: s.bitis,
          uygun: s.uygun !== false,
        }));
      }
    } catch {
      if (reqSeq !== ma.slotsReqSeq) return;
      ma.slots = [];
      ma.slotsError = 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.';
    } finally {
      if (reqSeq === ma.slotsReqSeq) {
        ma.slotsLoading = false;
        renderManualSlotsGrid();
      }
    }
  }

  function openCreateApptModal() {
    if (!state.data || !el.createApptModal) return;
    const nowIst = getIstanbulNowFull();
    const staffList = getManualStaffList();
    const initialStaffId = staffList.length === 1 ? (staffList[0]?.calisan_id || '') : '';

    state.manualAppt = {
      staffId: initialStaffId,
      serviceIds: [],
      slotsOpen: false,
      dateIso: nowIst.dateIso,
      slots: [],
      selectedSlot: null,
      slotsLoading: false,
      slotsError: '',
      slotsReqSeq: (state.manualAppt.slotsReqSeq || 0) + 1,
      saving: false,
    };

    if (el.manualApptDateInput) {
      el.manualApptDateInput.min = nowIst.dateIso;
      el.manualApptDateInput.value = nowIst.dateIso;
    }
    if (el.manualApptNameInput) el.manualApptNameInput.value = '';
    if (el.manualApptPhoneInput) el.manualApptPhoneInput.value = '';
    if (el.manualApptNoteInput) el.manualApptNoteInput.value = '';
    if (el.createApptSaveBtn) {
      el.createApptSaveBtn.disabled = false;
      el.createApptSaveBtn.textContent = '✓ Randevuyu Oluştur';
    }
    setCreateApptError('');

    renderManualStaffChips();
    renderManualServicesGrid();
    setManualSlotsOpen(false);
    loadManualApptSlots();

    el.createApptModal.classList.remove('hidden');
  }

  function closeCreateApptModal() {
    if (el.createApptModal) el.createApptModal.classList.add('hidden');
    state.manualAppt.saving = false;
  }

  function openCommissionModal(staffId, staffName, rate) {
    state.editingCommissionStaff = { calisan_id: staffId, calisan_adi: staffName };
    el.commissionModalMeta.textContent = `${staffName} için tamamlanan işlemlerde uygulanacak kazanç yüzdesi`;
    el.commissionRateInput.value = Number(rate || 0);
    el.commissionModalError.classList.add('hidden');
    el.commissionModal.classList.remove('hidden');
  }

  function closeCommissionModal() {
    state.editingCommissionStaff = null;
    el.commissionModal.classList.add('hidden');
  }

  function openPricesListModal() {
    renderServicePrices();
    el.pricesListModal.classList.remove('hidden');
  }

  function closePricesListModal() {
    el.pricesListModal.classList.add('hidden');
  }

  function openPriceModal(hizmetId) {
    const svc = (state.data?.hizmetler || []).find((s) => String(s.hizmet_id) === String(hizmetId));
    if (!svc) return;
    state.editingService = svc;
    el.priceModalMeta.textContent = `${svc.hizmet_adi} · ${categoryLabel(svc.kategori)} (${Number(svc.sure_dakika || 0)} dk)`;
    el.servicePriceInput.value = Number(svc.fiyat_tl ?? 0);
    if (el.serviceDurationInput) {
      el.serviceDurationInput.value = Number(svc.sure_dakika || 30);
    }
    if (el.serviceActiveInput) {
      el.serviceActiveInput.checked = svc.aktif !== false;
    }
    el.priceModalError.classList.add('hidden');
    el.priceModal.classList.remove('hidden');
    el.servicePriceInput.focus();
    el.servicePriceInput.select();
  }

  function closePriceModal() {
    state.editingService = null;
    el.priceModal.classList.add('hidden');
  }

  function formatDisplayPhone(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    let local = digits;
    if (digits.startsWith('90') && digits.length === 12) local = '0' + digits.slice(2);
    else if (digits.startsWith('5') && digits.length === 10) local = '0' + digits;
    if (local.length === 11) {
      return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7, 9)} ${local.slice(9, 11)}`;
    }
    return raw || '—';
  }

  function renderStaffManageSection() {
    const isAdmin = state.data?.kullanici?.yetki === 'yonetici';
    if (!el.openStaffBtn) return;
    if (!isAdmin) {
      el.openStaffBtn.classList.add('hidden');
      closeStaffManageModal();
      return;
    }
    el.openStaffBtn.classList.remove('hidden');

    const staffList = Array.isArray(state.data?.personeller) ? state.data.personeller : [];
    const currentUserId = state.data?.kullanici?.calisan_id || '';
    if (el.staffManageCount) el.staffManageCount.textContent = String(staffList.length);
    if (!el.staffManageList) return;

    if (staffList.length === 0) {
      el.staffManageList.innerHTML = '<div class="empty-state">Kayıtlı aktif personel bulunmuyor.</div>';
      return;
    }

    el.staffManageList.innerHTML = staffList
      .map((p) => {
        const isSelf = p.calisan_id === currentUserId;
        const isStaffAdmin = p.yetki === 'yonetici';
        const roleLabel = isStaffAdmin ? 'Yönetici' : 'Kuaför';
        const nextRole = isStaffAdmin ? 'calisan' : 'yonetici';
        const roleBtnLabel = isStaffAdmin ? 'Yetkiyi Kaldır' : 'Yönetici Yap';
        const roleBtnClass = isStaffAdmin ? 'role-revoke' : 'role-grant';
        const unvanTxt = String(p.unvan || '').trim().replace(/^Erkek\s+Kuaförü$/i, 'Bay Kuaförü') || categoryLabel(p.kategori);
        const telTxt = p.telefon ? ` · ${formatDisplayPhone(p.telefon)}` : '';
        return `
          <div class="staff-manage-item">
            <div class="staff-manage-info">
              <div class="staff-manage-name">
                <span>${escapeHtml(p.calisan_adi)}</span>
                <span class="staff-role-pill${isStaffAdmin ? ' is-admin' : ''}">${escapeHtml(roleLabel)}</span>
              </div>
              <div class="staff-manage-meta">${escapeHtml(unvanTxt)}${escapeHtml(telTxt)} · Kazanç %${Number(p.komisyon_orani || 0)}</div>
            </div>
            ${
              isSelf
                ? '<span class="card-hint">Aktif oturum</span>'
                : `<div class="staff-manage-actions">
                    <button type="button" class="btn-mini ${roleBtnClass} toggle-staff-role-btn" data-staff-id="${escapeHtml(p.calisan_id)}" data-staff-name="${escapeHtml(p.calisan_adi)}" data-next-role="${nextRole}">${roleBtnLabel}</button>
                    <button type="button" class="btn-mini danger delete-staff-btn" data-staff-id="${escapeHtml(p.calisan_id)}" data-staff-name="${escapeHtml(p.calisan_adi)}">Sil</button>
                  </div>`
            }
          </div>
        `;
      })
      .join('');
  }

  function openStaffManageModal() {
    if (el.staffModalError) el.staffModalError.classList.add('hidden');
    renderStaffManageSection();
    if (el.staffManageModal) el.staffManageModal.classList.remove('hidden');
  }

  function closeStaffManageModal() {
    if (el.staffManageModal) el.staffManageModal.classList.add('hidden');
  }

  function populateGalleryServiceOptions() {
    if (!el.newGalleryServiceSelect) return;
    const cat = el.newGalleryCategorySelect ? el.newGalleryCategorySelect.value : 'erkek';
    const services = (Array.isArray(state.data?.hizmetler) ? state.data.hizmetler : [])
      .filter((s) => s.aktif !== false && s.kategori === cat);
    const prev = el.newGalleryServiceSelect.value;
    el.newGalleryServiceSelect.innerHTML = [
      '<option value="">Hizmet seçin (isteğe bağlı)</option>',
      ...services.map((s) => `<option value="${escapeHtml(s.hizmet_id)}">${escapeHtml(s.hizmet_adi)} (${Number(s.sure_dakika || 0)} dk)</option>`),
    ].join('');
    if (services.some((s) => s.hizmet_id === prev)) {
      el.newGalleryServiceSelect.value = prev;
    }
  }

  let previewObjectUrl = null;
  let galleryInspectSeq = 0;
  const IS_MOBILE_OS = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  let liveCamStream = null;
  let liveCamRecorder = null;
  let liveCamChunks = [];
  let liveCamTimerId = null;
  let liveCamStartMs = 0;
  let liveCamFacing = 'environment';
  let liveCamAudio = false;
  let liveCamWakeLock = null;

  function formatRecTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  async function acquireScreenWakeLock() {
    try {
      if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        return await navigator.wakeLock.request('screen');
      }
    } catch {}
    return null;
  }

  function releaseScreenWakeLock(lockObj) {
    try {
      if (lockObj && typeof lockObj.release === 'function') lockObj.release();
    } catch {}
  }

  function setGalleryUploadProgress(pct, text) {
    if (!el.galleryUploadProgressWrap) return;
    if (pct === null || pct === undefined) {
      el.galleryUploadProgressWrap.classList.add('hidden');
      if (el.galleryUploadProgressBar) el.galleryUploadProgressBar.style.width = '0%';
      return;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    el.galleryUploadProgressWrap.classList.remove('hidden');
    if (el.galleryUploadProgressBar) el.galleryUploadProgressBar.style.width = `${clamped}%`;
    if (el.galleryUploadProgressText) el.galleryUploadProgressText.textContent = text || `Yükleniyor %${clamped}...`;
  }

  function updateCaptureButtonsUi() {
    const isVideo = state.galleryUploadType === 'video';
    if (el.newGalleryCameraInput) {
      el.newGalleryCameraInput.setAttribute('accept', isVideo ? 'video/*' : 'image/*');
      el.newGalleryCameraInput.setAttribute('capture', 'environment');
    }
    if (el.cameraCaptureIcon) el.cameraCaptureIcon.textContent = isVideo ? '📹' : '📷';
    if (el.cameraCaptureTitle) el.cameraCaptureTitle.textContent = isVideo ? 'Video Çek' : 'Fotoğraf Çek';
    if (el.cameraCaptureSub) {
      el.cameraCaptureSub.textContent = isVideo
        ? 'Kamerayı açıp kesimi kaydet'
        : 'Kamerayı açıp fotoğraf çek';
    }
    if (el.galleryPickerSub) {
      el.galleryPickerSub.textContent = isVideo
        ? 'Telefondaki videoyu yükle'
        : 'Telefondaki fotoğrafı yükle';
    }
    if (el.openInlineRecorderBtn) {
      const canLive = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
      el.openInlineRecorderBtn.classList.toggle('hidden', !(IS_MOBILE_OS && canLive && isVideo));
    }
  }

  function stopLiveCameraStream() {
    if (liveCamTimerId) {
      clearInterval(liveCamTimerId);
      liveCamTimerId = null;
    }
    if (liveCamRecorder && liveCamRecorder.state === 'recording') {
      try {
        liveCamRecorder.onstop = null;
        liveCamRecorder.stop();
      } catch {}
    }
    liveCamRecorder = null;
    liveCamChunks = [];
    if (liveCamStream) {
      liveCamStream.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      liveCamStream = null;
    }
    releaseScreenWakeLock(liveCamWakeLock);
    liveCamWakeLock = null;
    if (el.liveCameraVideo) {
      el.liveCameraVideo.pause();
      el.liveCameraVideo.srcObject = null;
    }
    if (el.liveCameraShutterBtn) el.liveCameraShutterBtn.classList.remove('is-recording');
    if (el.liveCameraTimer) {
      el.liveCameraTimer.classList.remove('is-recording');
      el.liveCameraTimer.textContent = state.galleryUploadType === 'video' ? 'Hazır · 9:16' : 'Fotoğraf Modu';
    }
    if (el.liveCameraBox) el.liveCameraBox.classList.add('hidden');
  }

  function syncLiveCameraUi() {
    const isVideo = state.galleryUploadType === 'video';
    if (el.liveCameraAudioBtn) {
      el.liveCameraAudioBtn.classList.toggle('hidden', !isVideo);
      el.liveCameraAudioBtn.setAttribute('aria-pressed', String(liveCamAudio));
      el.liveCameraAudioBtn.textContent = liveCamAudio ? '🔊 Sesli' : '🔇 Sessiz';
    }
    if (el.liveCameraShutterBtn) {
      el.liveCameraShutterBtn.classList.toggle('is-photo', !isVideo);
    }
    if (el.liveCameraHint) {
      el.liveCameraHint.textContent = isVideo
        ? 'Kaydı başlatmak için kırmızı tuşa dokunun (maks. 90 sn)'
        : 'Fotoğraf çekmek için beyaz tuşa dokunun';
    }
    if (el.liveCameraVideo) {
      el.liveCameraVideo.classList.toggle('is-mirrored', liveCamFacing === 'user');
    }
  }

  async function openLiveCameraRecorder() {
    if (el.galleryModalError) el.galleryModalError.classList.add('hidden');
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      if (el.newGalleryCameraInput) {
        el.newGalleryCameraInput.value = '';
        el.newGalleryCameraInput.click();
      }
      return;
    }
    stopLiveCameraStream();
    const isVideo = state.galleryUploadType === 'video';
    try {
      const constraints = {
        video: {
          facingMode: { ideal: liveCamFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: isVideo && liveCamAudio,
      };
      try {
        liveCamStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch {
        liveCamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: isVideo && liveCamAudio });
      }
      if (el.liveCameraVideo) {
        el.liveCameraVideo.srcObject = liveCamStream;
        el.liveCameraVideo.play().catch(() => {});
      }
      syncLiveCameraUi();
      if (el.liveCameraTimer) {
        el.liveCameraTimer.textContent = isVideo ? 'Hazır · 9:16' : 'Fotoğraf Modu';
      }
      if (el.liveCameraBox) el.liveCameraBox.classList.remove('hidden');
      liveCamWakeLock = await acquireScreenWakeLock();
    } catch (err) {
      stopLiveCameraStream();
      if (el.galleryModalError) {
        el.galleryModalError.textContent = 'Kamera izni alınamadı. "Galeriden Seç" ile telefonunuzdaki videoyu yükleyebilirsiniz.';
        el.galleryModalError.classList.remove('hidden');
      }
    }
  }

  function pickSupportedRecorderMime() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  }

  async function handleLiveCameraShutter() {
    if (!liveCamStream) return;
    if (state.galleryUploadType === 'image') {
      const videoEl = el.liveCameraVideo;
      const w = videoEl?.videoWidth || 1080;
      const h = videoEl?.videoHeight || 1350;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (liveCamFacing === 'user') {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoEl, 0, 0, w, h);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      stopLiveCameraStream();
      if (blob) {
        const photoFile = new File([blob], `kesim-foto-${Date.now()}.jpg`, { type: 'image/jpeg' });
        await handleSelectedGalleryFile(photoFile);
      }
      return;
    }

    if (liveCamRecorder && liveCamRecorder.state === 'recording') {
      liveCamRecorder.stop();
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      if (el.galleryModalError) {
        el.galleryModalError.textContent = 'Bu tarayıcı canlı video kaydını desteklemiyor. Telefon kamerasından çekip yükleyin.';
        el.galleryModalError.classList.remove('hidden');
      }
      stopLiveCameraStream();
      return;
    }

    liveCamChunks = [];
    const chosenMime = pickSupportedRecorderMime();
    const recOpts = { videoBitsPerSecond: 2500000 };
    if (chosenMime) recOpts.mimeType = chosenMime;

    try {
      liveCamRecorder = new MediaRecorder(liveCamStream, recOpts);
    } catch {
      liveCamRecorder = new MediaRecorder(liveCamStream);
    }

    liveCamRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) liveCamChunks.push(ev.data);
    };

    liveCamRecorder.onstop = async () => {
      const elapsedSec = Math.max(1, (Date.now() - liveCamStartMs) / 1000);
      const actualMime = (liveCamRecorder?.mimeType || chosenMime || 'video/webm').split(';')[0];
      const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
      const chunks = liveCamChunks.slice();
      stopLiveCameraStream();
      if (!chunks.length) return;
      const blob = new Blob(chunks, { type: actualMime });
      const recordedFile = new File([blob], `kesim-video-${Date.now()}.${ext}`, { type: actualMime });
      recordedFile._recordedDurationSec = elapsedSec;
      await handleSelectedGalleryFile(recordedFile);
    };

    liveCamStartMs = Date.now();
    liveCamRecorder.start(250);
    if (el.liveCameraShutterBtn) el.liveCameraShutterBtn.classList.add('is-recording');
    if (el.liveCameraTimer) {
      el.liveCameraTimer.classList.add('is-recording');
      el.liveCameraTimer.textContent = '● 00:00 / 01:30';
    }
    if (el.liveCameraHint) el.liveCameraHint.textContent = 'Kaydı bitirmek için kırmızı kare tuşa dokunun';

    liveCamTimerId = setInterval(() => {
      const elapsed = (Date.now() - liveCamStartMs) / 1000;
      if (el.liveCameraTimer) {
        el.liveCameraTimer.textContent = `● ${formatRecTime(elapsed)} / ${formatRecTime(GALLERY_CRITERIA.video.maxDuration)}`;
      }
      if (elapsed >= GALLERY_CRITERIA.video.maxDuration && liveCamRecorder && liveCamRecorder.state === 'recording') {
        liveCamRecorder.stop();
      }
    }, 250);
  }

  function getGalleryQuotaUsage() {
    const items = Array.isArray(state.data?.galeri) ? state.data.galeri : [];
    const imageCount = items.filter((g) => g.medya_tipi !== 'video').length;
    const videoCount = items.filter((g) => g.medya_tipi === 'video').length;
    const usedBytes = items.reduce((sum, g) => sum + Math.max(0, Number(g.dosya_boyutu) || 0), 0);
    return { imageCount, videoCount, usedBytes };
  }

  function evaluateGalleryQuota(expectedType, estimatedBytes = 0) {
    if (!GALLERY_QUOTA) {
      return { ok: true, countFull: false, storageFull: false, actual: '', error: '' };
    }
    const { imageCount, videoCount, usedBytes } = getGalleryQuotaUsage();
    const isVideo = expectedType === 'video';
    const currentCount = isVideo ? videoCount : imageCount;
    const maxCount = isVideo ? GALLERY_QUOTA.maxVideos : GALLERY_QUOTA.maxImages;
    const totalMb = Math.round(GALLERY_QUOTA.maxTotalBytes / (1024 * 1024));
    const projectedBytes = usedBytes + Math.max(0, Number(estimatedBytes) || 0);
    const usedMb = (usedBytes / (1024 * 1024)).toFixed(1);
    const countFull = currentCount >= maxCount;
    const storageFull = projectedBytes > GALLERY_QUOTA.maxTotalBytes || usedBytes >= GALLERY_QUOTA.maxTotalBytes;
    const unitLabel = isVideo ? 'video' : 'fotoğraf';
    const actual = `${currentCount}/${maxCount} ${unitLabel} · ${usedMb}/${totalMb} MB`;
    let error = '';
    if (countFull) {
      error = isVideo
        ? `Video kotası doldu (en fazla ${maxCount} video). Yeni video eklemek için mevcut videolardan birini silin.`
        : `Fotoğraf kotası doldu (en fazla ${maxCount} fotoğraf). Yeni fotoğraf eklemek için mevcut fotoğraflardan birini silin.`;
    } else if (storageFull) {
      error = `Salon galeri depolama kotası (${totalMb} MB) doldu. Yeni medya eklemek için mevcut öğelerden silin.`;
    }
    return { ok: !countFull && !storageFull, countFull, storageFull, actual, error };
  }

  function renderGalleryQuotaBar() {
    if (!el.galleryQuotaBar) return;
    if (!GALLERY_QUOTA) {
      el.galleryQuotaBar.innerHTML = '';
      return;
    }
    const { imageCount, videoCount, usedBytes } = getGalleryQuotaUsage();
    const totalMb = Math.round(GALLERY_QUOTA.maxTotalBytes / (1024 * 1024));
    const usedMb = (usedBytes / (1024 * 1024)).toFixed(1);
    const imgFull = imageCount >= GALLERY_QUOTA.maxImages;
    const vidFull = videoCount >= GALLERY_QUOTA.maxVideos;
    const memFull = usedBytes >= GALLERY_QUOTA.maxTotalBytes;
    el.galleryQuotaBar.innerHTML = `
      <span class="quota-pill ${imgFull ? 'is-full' : 'is-ok'}">📷 Fotoğraf: ${imageCount} / ${GALLERY_QUOTA.maxImages}</span>
      <span class="quota-pill ${vidFull ? 'is-full' : 'is-ok'}">🎬 Video: ${videoCount} / ${GALLERY_QUOTA.maxVideos}</span>
      <span class="quota-pill ${memFull ? 'is-full' : ''}">💾 Alan: ${usedMb} / ${totalMb} MB</span>
    `;
  }

  function renderGalleryCriteria() {
    const spec = GALLERY_CRITERIA[state.galleryUploadType] || GALLERY_CRITERIA.image;
    const val = state.galleryValidation || { ready: false, valid: false, checks: [] };
    const preQuota = evaluateGalleryQuota(state.galleryUploadType, 0);

    renderGalleryQuotaBar();

    if (el.galleryCriteriaTitle) el.galleryCriteriaTitle.textContent = spec.title;
    if (el.newGalleryFileLabel) el.newGalleryFileLabel.textContent = spec.fileLabel;
    if (el.newGalleryFileInput) el.newGalleryFileInput.setAttribute('accept', spec.accept);
    updateCaptureButtonsUi();

    if (el.galleryCriteriaStatusBadge) {
      el.galleryCriteriaStatusBadge.classList.remove('neutral', 'ok', 'fail');
      if (!val.ready) {
        if (GALLERY_QUOTA && !preQuota.ok) {
          el.galleryCriteriaStatusBadge.classList.add('fail');
          el.galleryCriteriaStatusBadge.textContent = preQuota.countFull
            ? (state.galleryUploadType === 'video' ? `✕ Video Kotası Dolu (${GALLERY_QUOTA.maxVideos}/${GALLERY_QUOTA.maxVideos})` : `✕ Fotoğraf Kotası Dolu (${GALLERY_QUOTA.maxImages}/${GALLERY_QUOTA.maxImages})`)
            : '✕ Depolama Kotası Dolu';
        } else {
          el.galleryCriteriaStatusBadge.classList.add('neutral');
          el.galleryCriteriaStatusBadge.textContent = 'Kriterlere uygun dosya seçin';
        }
      } else if (val.valid) {
        el.galleryCriteriaStatusBadge.classList.add('ok');
        el.galleryCriteriaStatusBadge.textContent = '✓ Kriterlere Uygun';
      } else {
        el.galleryCriteriaStatusBadge.classList.add('fail');
        el.galleryCriteriaStatusBadge.textContent = '✕ Kriterlere Uygun Değil';
      }
    }

    if (el.galleryCriteriaList) {
      const checkByKey = Object.fromEntries((val.checks || []).map((c) => [c.key, c]));
      if (!checkByKey.quota && GALLERY_QUOTA) {
        checkByKey.quota = { key: 'quota', ok: preQuota.ok, actual: preQuota.actual };
      }
      el.galleryCriteriaList.innerHTML = spec.rules
        .map((rule) => {
          const measured = checkByKey[rule.key];
          const cls = measured ? (measured.ok ? 'pass' : 'fail') : '';
          const icon = measured ? (measured.ok ? '✓' : '✕') : '•';
          const detailHtml = measured && measured.actual
            ? ` <span class="criteria-actual">(${escapeHtml(measured.actual)})</span>`
            : '';
          return `
            <li class="criteria-item ${cls}">
              <span class="criteria-item-icon">${icon}</span>
              <span><strong>${escapeHtml(rule.label)}:</strong> ${escapeHtml(rule.expected)}${detailHtml}</span>
            </li>
          `;
        })
        .join('');
    }

    if (el.addGallerySaveBtn) {
      el.addGallerySaveBtn.disabled = !(val.ready && val.valid && preQuota.ok);
    }
  }

  function clearGalleryPreview() {
    galleryInspectSeq += 1;
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    state.selectedGalleryFile = null;
    state.galleryValidation = { ready: false, valid: false, checks: [] };
    if (el.newGalleryPreviewWrap) el.newGalleryPreviewWrap.classList.add('hidden');
    if (el.newGalleryPreviewImg) {
      el.newGalleryPreviewImg.classList.add('hidden');
      el.newGalleryPreviewImg.removeAttribute('src');
    }
    if (el.newGalleryPreviewVideo) {
      el.newGalleryPreviewVideo.pause();
      el.newGalleryPreviewVideo.classList.add('hidden');
      el.newGalleryPreviewVideo.removeAttribute('src');
      el.newGalleryPreviewVideo.load();
    }
    if (el.newGalleryFileMeta) el.newGalleryFileMeta.textContent = '';
    setGalleryUploadProgress(null);
    renderGalleryCriteria();
  }

  function setGalleryUploadType(type) {
    stopLiveCameraStream();
    const nextType = type === 'video' ? 'video' : 'image';
    state.galleryUploadType = nextType;
    if (el.galleryUploadTypeTabs) {
      el.galleryUploadTypeTabs.querySelectorAll('.upload-type-btn').forEach((btn) => {
        const active = btn.dataset.uploadType === nextType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (el.newGalleryFileInput) el.newGalleryFileInput.value = '';
    if (el.newGalleryCameraInput) el.newGalleryCameraInput.value = '';
    if (el.galleryModalError) el.galleryModalError.classList.add('hidden');
    clearGalleryPreview();
  }

  async function inspectSelectedGalleryFile(file, expectedType) {
    const spec = GALLERY_CRITERIA[expectedType] || GALLERY_CRITERIA.image;
    const cleanMime = (file.type || '').toLowerCase().split(';')[0];
    const isVideoMime = cleanMime.startsWith('video/') || /\.(mp4|webm|mov|m4v|3gp|3g2)$/i.test(file.name);
    const isImageMime = cleanMime.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
    const formatOk = expectedType === 'video'
      ? (['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp', 'video/3gpp2'].includes(cleanMime) || /\.(mp4|webm|mov|m4v|3gp|3g2)$/i.test(file.name))
      : (['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(cleanMime) || /\.(jpe?g|png|webp)$/i.test(file.name));

    const mb = file.size / (1024 * 1024);
    const sizeOk = file.size > 0 && file.size <= spec.maxBytes;
    const formatActual = formatOk
      ? ((file.name.split('.').pop() || '').toUpperCase() || file.type)
      : (isVideoMime && expectedType === 'image' ? 'Video seçildi — Fotoğraf gerekli' : (isImageMime && expectedType === 'video' ? 'Fotoğraf seçildi — Video gerekli' : 'Desteklenmeyen format'));

    if (!formatOk) {
      const checks = spec.rules.map((r) => {
        if (r.key === 'format') return { key: 'format', ok: false, actual: formatActual, error: `Seçilen dosya ${spec.rules[0].expected} formatında olmalıdır.` };
        if (r.key === 'size') return { key: 'size', ok: sizeOk, actual: `${mb.toFixed(1)} MB` };
        return { key: r.key, ok: false, actual: 'Kontrol edilemedi' };
      });
      return { ready: true, valid: false, checks, firstError: checks[0].error };
    }

    const objUrl = URL.createObjectURL(file);
    try {
      if (expectedType === 'image') {
        const dims = await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ ok: true, w: img.naturalWidth || 0, h: img.naturalHeight || 0 });
          img.onerror = () => resolve({ ok: false, w: 0, h: 0 });
          img.src = objUrl;
        });
        const minSide = Math.min(dims.w, dims.h);
        const ratio = dims.h > 0 ? dims.w / dims.h : 0;
        const resOk = dims.ok && minSide >= spec.minSide;
        const ratioOk = dims.ok && ratio >= spec.minRatio && ratio <= spec.maxRatio;
        const quotaCheck = evaluateGalleryQuota('image', Math.min(file.size, 450 * 1024));
        const checks = [
          { key: 'format', ok: true, actual: formatActual },
          { key: 'size', ok: sizeOk, actual: `${mb.toFixed(1)} MB`, error: !sizeOk ? 'Fotoğraf boyutu en fazla 10 MB olabilir.' : '' },
          { key: 'resolution', ok: resOk, actual: dims.ok ? `${dims.w}×${dims.h} px` : 'Okunamadı', error: !resOk ? `Fotoğraf çözünürlüğü çok düşük (kısa kenar en az ${spec.minSide} px olmalı).` : '' },
          { key: 'ratio', ok: ratioOk, actual: ratio > 0 ? `${ratio.toFixed(2)}:1` : 'Bilinmiyor', error: !ratioOk ? 'En/boy oranı çok dar veya çok geniş (1:2 – 2:1 arası olmalı).' : '' },
          ...(GALLERY_QUOTA ? [{ key: 'quota', ok: quotaCheck.ok, actual: quotaCheck.actual, error: quotaCheck.error }] : []),
        ];
        const firstErr = checks.find((c) => !c.ok)?.error || '';
        return { ready: true, valid: checks.every((c) => c.ok), checks, firstError: firstErr, metaText: `${dims.w}×${dims.h} px · ${mb.toFixed(1)} MB` };
      }

      const vMeta = await new Promise((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.muted = true;
        video.playsInline = true;
        let done = false;
        const finish = (res) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          video.removeAttribute('src');
          video.load();
          resolve(res);
        };
        const timer = setTimeout(() => finish({ ok: false, w: 0, h: 0, duration: 0 }), 5000);
        video.onloadedmetadata = () => {
          const w = video.videoWidth || 0;
          const h = video.videoHeight || 0;
          const rawDur = Number(video.duration || 0);
          if (Number.isFinite(rawDur) && rawDur > 0) {
            finish({ ok: true, w, h, duration: rawDur });
            return;
          }
          if (Number.isFinite(file._recordedDurationSec) && file._recordedDurationSec > 0) {
            finish({ ok: true, w, h, duration: Number(file._recordedDurationSec) });
            return;
          }
          // Chromium WebM blobs often report Infinity until seeked
          const resolveSeekDur = () => {
            const d2 = Number(video.duration || 0);
            finish({ ok: true, w: video.videoWidth || w, h: video.videoHeight || h, duration: Number.isFinite(d2) && d2 > 0 ? d2 : 0 });
          };
          video.ontimeupdate = resolveSeekDur;
          video.ondurationchange = () => {
            if (Number.isFinite(video.duration) && video.duration > 0) resolveSeekDur();
          };
          try {
            video.currentTime = 1e7;
          } catch {
            finish({ ok: true, w, h, duration: 0 });
          }
        };
        video.onerror = () => finish({ ok: false, w: 0, h: 0, duration: 0 });
        video.src = objUrl;
      });
      const dur = vMeta.duration;
      const durOk = vMeta.ok && Number.isFinite(dur) && dur >= spec.minDuration && dur <= spec.maxDuration;
      const minSide = Math.min(vMeta.w, vMeta.h);
      const ratio = vMeta.h > 0 ? vMeta.w / vMeta.h : 0;
      const resRatioOk = vMeta.ok && minSide >= spec.minSide && ratio >= spec.minRatio && ratio <= spec.maxRatio;
      const quotaCheck = evaluateGalleryQuota('video', file.size);
      const maxVideoMb = Math.round(spec.maxBytes / (1024 * 1024));
      const checks = [
        { key: 'format', ok: true, actual: formatActual },
        { key: 'size', ok: sizeOk, actual: `${mb.toFixed(1)} MB`, error: !sizeOk ? `Video boyutu en fazla ${maxVideoMb} MB olabilir.` : '' },
        {
          key: 'duration',
          ok: durOk,
          actual: vMeta.ok && Number.isFinite(dur) && dur > 0 ? `${dur.toFixed(1)} sn` : 'Okunamadı',
          error: !durOk ? `Video süresi ${spec.minDuration} ile ${spec.maxDuration} saniye arasında olmalıdır.` : '',
        },
        {
          key: 'resolution',
          ok: resRatioOk,
          actual: vMeta.ok && vMeta.w ? `${vMeta.w}×${vMeta.h} px` : 'Okunamadı',
          error: !resRatioOk ? `Video en az ${spec.minSide} px çözünürlükte telefon kadrajına uygun olmalıdır.` : '',
        },
        ...(GALLERY_QUOTA ? [{ key: 'quota', ok: quotaCheck.ok, actual: quotaCheck.actual, error: quotaCheck.error }] : []),
      ];
      const firstErr = checks.find((c) => !c.ok)?.error || '';
      return {
        ready: true,
        valid: checks.every((c) => c.ok),
        checks,
        firstError: firstErr,
        metaText: `${vMeta.w}×${vMeta.h} px · ${dur.toFixed(1)} sn · ${mb.toFixed(1)} MB`,
      };
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  function renderGalleryManageSection() {
    const isAdmin = state.data?.kullanici?.yetki === 'yonetici';
    if (!el.openGalleryBtn) return;
    if (!isAdmin) {
      el.openGalleryBtn.classList.add('hidden');
      closeGalleryManageModal();
      return;
    }
    el.openGalleryBtn.classList.remove('hidden');
    populateGalleryServiceOptions();

    const allItems = Array.isArray(state.data?.galeri) ? state.data.galeri : [];
    const filtered = state.galleryCategoryFilter === 'all'
      ? allItems
      : allItems.filter((g) => g.kategori === state.galleryCategoryFilter);

    if (el.galleryManageCount) el.galleryManageCount.textContent = String(allItems.length);
    renderGalleryQuotaBar();
    if (!el.galleryManageList) return;

    if (filtered.length === 0) {
      el.galleryManageList.innerHTML = '<div class="empty-state" style="grid-column:1 / -1;">Bu bölümde henüz galeri öğesi bulunmuyor.</div>';
      return;
    }

    el.galleryManageList.innerHTML = filtered
      .map((g) => {
        const isVideo = g.medya_tipi === 'video';
        const medyaSrc = window.DemoSession && window.DemoSession.resolveMediaUrl
          ? window.DemoSession.resolveMediaUrl(g.medya_url)
          : g.medya_url;
        const kapakSrc = g.kapak_url
          ? (window.DemoSession && window.DemoSession.resolveMediaUrl
              ? window.DemoSession.resolveMediaUrl(g.kapak_url)
              : g.kapak_url)
          : null;
        const thumbHtml = isVideo
          ? (kapakSrc
              ? `<img src="${escapeHtml(kapakSrc)}" alt="${escapeHtml(g.baslik)}" loading="lazy" />`
              : `<video src="${escapeHtml(medyaSrc)}#t=0.1" muted playsinline preload="metadata"></video>`)
          : `<img src="${escapeHtml(medyaSrc)}" alt="${escapeHtml(g.baslik)}" loading="lazy" />`;
        return `
          <div class="gallery-manage-card">
            <div class="gallery-manage-thumb">
              ${thumbHtml}
              ${isVideo ? '<span class="gallery-media-badge">Video</span>' : ''}
            </div>
            <div class="gallery-manage-body">
              <div class="gallery-manage-title">${escapeHtml(g.baslik)}</div>
              <div class="gallery-manage-foot">
                <span class="gallery-manage-cat">${escapeHtml(categoryLabel(g.kategori))}</span>
                <button type="button" class="btn-mini danger delete-gallery-btn" data-oge-id="${escapeHtml(g.oge_id)}" data-oge-title="${escapeHtml(g.baslik)}">Sil</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openGalleryManageModal(initialType) {
    if (el.galleryModalError) el.galleryModalError.classList.add('hidden');
    const meId = state.data?.kullanici?.calisan_id;
    const meStaff = (state.data?.personeller || []).find((p) => p.calisan_id === meId);
    if (meStaff && meStaff.kategori && el.newGalleryCategorySelect) {
      el.newGalleryCategorySelect.value = meStaff.kategori === 'bayan' ? 'bayan' : 'erkek';
    }
    if (initialType === 'video' || initialType === 'image') {
      setGalleryUploadType(initialType);
    } else {
      renderGalleryCriteria();
    }
    renderGalleryManageSection();
    if (el.galleryManageModal) el.galleryManageModal.classList.remove('hidden');
  }

  function closeGalleryManageModal() {
    stopLiveCameraStream();
    if (el.galleryManageModal) el.galleryManageModal.classList.add('hidden');
  }

  function uint8ArrayToBase64(bytes) {
    const chunkSize = 0x8000;
    const chunks = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(chunks.join(''));
  }

  async function compressImageToJpeg(file) {
    const objUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const elImg = new Image();
        elImg.onload = () => resolve(elImg);
        elImg.onerror = () => reject(new Error('Görsel okunamadı.'));
        elImg.src = objUrl;
      });
      const maxSide = 1280;
      const w0 = img.naturalWidth || img.width || 1000;
      const h0 = img.naturalHeight || img.height || 1000;
      const ratio = Math.min(1, maxSide / Math.max(w0, h0));
      const w = Math.max(1, Math.round(w0 * ratio));
      const h = Math.max(1, Math.round(h0 * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Görsel sıkıştırılamadı.'))),
          'image/jpeg',
          0.84,
        );
      });
      const buf = new Uint8Array(await blob.arrayBuffer());
      return { bytes: buf, mimeType: 'image/jpeg' };
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  async function extractVideoPosterBase64(file) {
    const objUrl = URL.createObjectURL(file);
    try {
      return await new Promise((resolve) => {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        let settled = false;
        const finish = (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          video.removeAttribute('src');
          video.load();
          resolve(val);
        };
        const timer = setTimeout(() => finish(''), 2500);
        video.onloadedmetadata = () => {
          const target = Number.isFinite(video.duration) && video.duration > 0 ? Math.min(0.4, video.duration * 0.25) : 0.1;
          try {
            video.currentTime = target;
          } catch {
            finish('');
          }
        };
        video.onseeked = () => {
          try {
            const vw = video.videoWidth || 480;
            const vh = video.videoHeight || 640;
            const maxW = 480;
            const scale = Math.min(1, maxW / Math.max(vw, vh));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(vw * scale));
            canvas.height = Math.max(1, Math.round(vh * scale));
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
              async (b) => {
                if (!b) return finish('');
                const arr = new Uint8Array(await b.arrayBuffer());
                finish(uint8ArrayToBase64(arr));
              },
              'image/jpeg',
              0.72,
            );
          } catch {
            finish('');
          }
        };
        video.onerror = () => finish('');
        video.src = objUrl;
      });
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  // ==================== EVENTS ====================
  async function handleSendOtp() {
    showLoginError('');
    const phone = el.phoneInput.value.trim();
    if (!phone) return;
    el.sendCodeBtn.disabled = true;
    el.resendCodeBtn.disabled = true;
    try {
      const res = await apiPost('panel-kod-gonder', { isletme_id: ISLETME_ID, telefon: phone });
      state.phone = phone;
      el.otpInfoText.textContent = res.message || "Numara sistemde kayıtlı ise WhatsApp'a 6 haneli giriş kodu gönderildi.";
      el.phoneForm.classList.add('hidden');
      el.codeForm.classList.remove('hidden');
      el.codeInput.focus();
      startOtpCooldown(30);
      showToast('Giriş kodu WhatsApp ile gönderildi');
    } catch (err) {
      if (err.status === 429) {
        startOtpCooldown(30);
      }
      showLoginError(err.message || 'Kod gönderilemedi.');
    } finally {
      el.sendCodeBtn.disabled = false;
      if (otpCooldownRemaining <= 0) {
        el.resendCodeBtn.disabled = false;
      }
    }
  }

  el.phoneForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendOtp();
  });

  el.resendCodeBtn.addEventListener('click', () => handleSendOtp());

  el.changePhoneBtn.addEventListener('click', () => {
    clearOtpCooldown();
    el.codeForm.classList.add('hidden');
    el.phoneForm.classList.remove('hidden');
    el.codeInput.value = '';
    showLoginError('');
  });

  el.codeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoginError('');
    const kod = el.codeInput.value.replace(/\D/g, '');
    el.verifyCodeBtn.disabled = true;
    try {
      const res = await apiPost('panel-kod-dogrula', {
        isletme_id: ISLETME_ID,
        telefon: state.phone || el.phoneInput.value.trim(),
        kod,
      });
      clearOtpCooldown();
      state.token = res.token;
      localStorage.setItem(TOKEN_KEY, res.token);
      startClientSessionClock({ freshLogin: true });
      showToast('Hoş geldiniz!');
      await loadReport();
    } catch (err) {
      showLoginError(err.message || 'Kod doğrulanamadı.');
    } finally {
      el.verifyCodeBtn.disabled = false;
    }
  });

  el.refreshBtn.addEventListener('click', () => loadReport({ manual: true }));
  if (el.viewModeBtn) {
    el.viewModeBtn.addEventListener('click', () => {
      const nextMode = document.body.classList.contains('mobile-mode') ? 'desktop' : 'mobile';
      applyViewMode(nextMode, { persist: true });
      showToast(nextMode === 'mobile' ? 'Mobil görünüm aktif' : 'Geniş görünüm aktif');
    });
  }
  el.logoutBtn.addEventListener('click', () => {
    if (IS_DEMO_MODE) {
      showToast('Demo modunda çıkış devre dışı');
      return;
    }
    const currentToken = state.token;
    switchToLogin();
    showToast('Çıkış yapıldı');
    if (currentToken) {
      apiPost('panel-cikis', { token: currentToken }).catch(() => {});
    }
  });

  el.presetRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.preset-pill');
    if (!btn) return;
    applyPresetDates(btn.dataset.preset);
    loadReport();
  });

  el.applyDateBtn.addEventListener('click', () => {
    const s = el.startDateInput.value;
    const en = el.endDateInput.value;
    if (!s || !en) return;
    if (en < s) {
      showToast('Bitiş tarihi başlangıçtan önce olamaz');
      return;
    }
    state.startDate = s;
    state.endDate = en;
    state.preset = '';
    el.presetRow.querySelectorAll('.preset-pill').forEach((b) => b.classList.remove('active'));
    loadReport();
  });

  el.staffFilterWrap.addEventListener('click', (e) => {
    const chip = e.target.closest('.staff-chip');
    if (!chip) return;
    state.selectedStaffId = chip.dataset.staffId || '';
    loadReport();
  });

  if (el.apptSearchInput) {
    el.apptSearchInput.addEventListener('input', () => {
      state.searchQuery = el.apptSearchInput.value || '';
      renderAppointmentsList();
    });
  }

  el.statusTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.status-tab');
    if (!tab) return;
    state.statusFilter = tab.dataset.status || 'all';
    el.statusTabs.querySelectorAll('.status-tab').forEach((t) => t.classList.toggle('active', t === tab));
    renderAppointmentsList();
  });

  el.exportCsvBtn.addEventListener('click', exportCsv);

  el.appointmentsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-appt-btn');
    if (btn) openEditModal(btn.dataset.id);
  });

  el.staffSummaryList.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-commission-btn');
    if (btn) openCommissionModal(btn.dataset.staffId, btn.dataset.staffName, btn.dataset.rate);
  });

  el.editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.editingAppt) return;
    if (IS_DEMO_MODE) {
      const targetId = String(state.editingAppt.randevu_id);
      const baseAppt = (state.demoBase?.randevular || []).find((r) => String(r.randevu_id) === targetId);
      const patch = {
        etkin_durum: el.editStatusSelect.value,
        fiyat_tl: Number(el.editPriceInput.value),
        odeme_notu: el.editNoteInput.value.trim(),
      };
      if (baseAppt) Object.assign(baseAppt, patch);
      Object.assign(state.editingAppt, patch);
      persistDemoBase();
      closeEditModal();
      showToast('Randevu güncellendi');
      await loadReport();
      return;
    }
    el.editModalError.classList.add('hidden');
    el.editSaveBtn.disabled = true;
    try {
      await apiPost('panel-randevu-guncelle', {
        token: state.token,
        randevu_id: state.editingAppt.randevu_id,
        durum: el.editStatusSelect.value,
        fiyat_tl: Number(el.editPriceInput.value),
        odeme_notu: el.editNoteInput.value.trim(),
      });
      closeEditModal();
      showToast('Randevu güncellendi');
      await loadReport();
    } catch (err) {
      el.editModalError.textContent = err.message || 'Güncellenemedi.';
      el.editModalError.classList.remove('hidden');
    } finally {
      el.editSaveBtn.disabled = false;
    }
  });

  el.commissionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.editingCommissionStaff) return;
    if (IS_DEMO_MODE) {
      const rateVal = Number(el.commissionRateInput.value);
      const targetStaffId = state.editingCommissionStaff.calisan_id;
      const stObj = (state.demoBase?.personeller || []).find((p) => p.calisan_id === targetStaffId);
      if (stObj) stObj.komisyon_orani = rateVal;
      const target = (state.demoBase?.personel_ozeti || []).find((p) => p.calisan_id === targetStaffId);
      if (target) {
        target.komisyon_orani = rateVal;
        target.komisyon_tl = Math.round((target.ciro * rateVal) / 100);
        target.salon_net_tl = target.ciro - target.komisyon_tl;
      }
      persistDemoBase();
      closeCommissionModal();
      showToast('Kazanç güncellendi');
      await loadReport();
      return;
    }
    el.commissionModalError.classList.add('hidden');
    el.commissionSaveBtn.disabled = true;
    try {
      await apiPost('panel-komisyon-guncelle', {
        token: state.token,
        calisan_id: state.editingCommissionStaff.calisan_id,
        komisyon_orani: Number(el.commissionRateInput.value),
      });
      closeCommissionModal();
      showToast('Kazanç güncellendi');
      await loadReport();
    } catch (err) {
      el.commissionModalError.textContent = err.message || 'Güncellenemedi.';
      el.commissionModalError.classList.remove('hidden');
    } finally {
      el.commissionSaveBtn.disabled = false;
    }
  });

  [el.editModalBackdrop, el.editModalClose, el.editCancelBtn].forEach((node) => {
    if (node) node.addEventListener('click', closeEditModal);
  });
  [el.createApptModalBackdrop, el.createApptModalClose, el.createApptCancelBtn].forEach((node) => {
    if (node) node.addEventListener('click', closeCreateApptModal);
  });
  if (el.openCreateApptBtn) {
    el.openCreateApptBtn.addEventListener('click', openCreateApptModal);
  }
  if (el.manualApptStaffChips) {
    el.manualApptStaffChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.manual-staff-chip');
      if (!chip) return;
      const nextId = chip.dataset.staffId || '';
      if (!nextId || nextId === state.manualAppt.staffId) return;
      state.manualAppt.staffId = nextId;
      renderManualStaffChips();
      renderManualServicesGrid();
      loadManualApptSlots();
    });
  }
  if (el.manualApptServicesGrid) {
    el.manualApptServicesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.manual-svc-card');
      if (!card) return;
      const svcId = card.dataset.hizmetId;
      if (!svcId) return;
      const idx = state.manualAppt.serviceIds.indexOf(svcId);
      if (idx !== -1) {
        state.manualAppt.serviceIds.splice(idx, 1);
      } else {
        const hadConflict = state.manualAppt.serviceIds.some((id) => servicesConflict(id, svcId));
        state.manualAppt.serviceIds = state.manualAppt.serviceIds.filter((id) => !servicesConflict(id, svcId));
        state.manualAppt.serviceIds.push(svcId);
        if (hadConflict) {
          showToast('Paket kapsamı nedeniyle çakışan hizmet değiştirildi');
        }
      }
      if (state.manualAppt.serviceIds.length === 0) {
        state.manualAppt.selectedSlot = null;
      }
      renderManualServicesGrid();
      loadManualApptSlots();
    });
  }
  if (el.manualApptTimeBtn) {
    el.manualApptTimeBtn.addEventListener('click', () => {
      setManualSlotsOpen(!state.manualAppt.slotsOpen);
    });
  }
  if (el.manualApptDateInput) {
    el.manualApptDateInput.addEventListener('change', () => {
      const val = el.manualApptDateInput.value;
      if (!val) return;
      state.manualAppt.dateIso = val;
      state.manualAppt.selectedSlot = null;
      setManualSlotsOpen(true);
      loadManualApptSlots();
    });
  }
  if (el.manualApptSlotsGrid) {
    el.manualApptSlotsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.manual-slot-btn');
      if (!btn || btn.disabled) return;
      const saat = btn.dataset.slot;
      const found = state.manualAppt.slots.find((s) => s.saat === saat && s.uygun);
      if (!found) return;
      state.manualAppt.selectedSlot = found;
      setCreateApptError('');
      renderManualSlotsGrid();
      setManualSlotsOpen(false);
    });
  }
  if (el.manualApptPhoneInput) {
    el.manualApptPhoneInput.addEventListener('input', () => {
      el.manualApptPhoneInput.value = formatManualPhoneInput(el.manualApptPhoneInput.value);
    });
  }
  if (el.createApptForm) {
    el.createApptForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ma = state.manualAppt;
      if (ma.saving) return;
      setCreateApptError('');

      const staff = getManualSelectedStaff();
      const summary = getManualSelectedServicesSummary();
      const musteriAdi = (el.manualApptNameInput?.value || '').trim();
      const phoneCheck = normalizeManualPhone(el.manualApptPhoneInput?.value || '');
      const odemeNotu = (el.manualApptNoteInput?.value || '').trim();

      if (!staff) {
        setCreateApptError('Lütfen bir personel seçin.');
        return;
      }
      if (summary.selected.length === 0) {
        setCreateApptError('Lütfen en az bir hizmet seçin.');
        return;
      }
      if (!ma.dateIso || !ma.selectedSlot) {
        setCreateApptError('Lütfen uygun bir saat seçin.');
        setManualSlotsOpen(true);
        if (el.manualApptTimeBtn) el.manualApptTimeBtn.focus();
        return;
      }
      if (musteriAdi.length < 2) {
        setCreateApptError('Lütfen müşteri adını girin (en az 2 karakter).');
        if (el.manualApptNameInput) el.manualApptNameInput.focus();
        return;
      }
      if (!phoneCheck.ok) {
        setCreateApptError(phoneCheck.error);
        if (el.manualApptPhoneInput) el.manualApptPhoneInput.focus();
        return;
      }

      const bookedDate = ma.dateIso;
      const startHHMM = ma.selectedSlot.saat;
      const endHHMM = ma.selectedSlot.bitis_saat || formatMinutesToHHMM(timeToMins(startHHMM) + summary.totalDuration);

      if (IS_DEMO_MODE) {
        const isTimed = Boolean(window.DemoSession && window.DemoSession.getSession().isTimedDemo);
        if (isTimed && window.DemoSession && window.DemoSession.addAppointment) {
          window.DemoSession.addAppointment({
            musteri_adi: musteriAdi,
            musteri_telefon: phoneCheck.value,
            hizmet_id: summary.selected[0].hizmet_id,
            hizmet_adi: summary.combinedName,
            secilen_hizmetler: summary.selected.map((s) => ({
              hizmet_id: s.hizmet_id,
              hizmet_adi: s.hizmet_adi,
              fiyat_tl: Number(s.fiyat_tl || 0),
            })),
            calisan_id: staff.calisan_id,
            calisan_adi: staff.calisan_adi,
            tarih: bookedDate,
            baslangic_saat: startHHMM,
            bitis_saat: endHHMM,
            fiyat_tl: summary.totalPrice,
            etkin_durum: 'planlandi',
            odeme_notu: odemeNotu || 'Panel manuel kayıt',
          });
        } else {
          if (!state.demoBase) state.demoBase = buildDemoPanelData();
          const newAppt = {
            randevu_id: `manual_${Date.now().toString(36)}`,
            musteri_adi: musteriAdi,
            musteri_telefon: phoneCheck.value,
            hizmet_id: summary.selected[0].hizmet_id,
            hizmet_adi: summary.combinedName,
            calisan_id: staff.calisan_id,
            calisan_adi: staff.calisan_adi,
            tarih: bookedDate,
            baslangic_saat: startHHMM,
            bitis_saat: endHHMM,
            fiyat_tl: summary.totalPrice,
            etkin_durum: 'planlandi',
            odeme_notu: odemeNotu || 'Panel manuel kayıt',
          };
          state.demoBase.randevular.unshift(newAppt);
          state.demoBase.ozet.bekleyen_ciro = Number(state.demoBase.ozet.bekleyen_ciro || 0) + summary.totalPrice;
          state.demoBase.ozet.bekleyen_adet = Number(state.demoBase.ozet.bekleyen_adet || 0) + 1;
          state.demoBase.ozet.toplam_randevu = Number(state.demoBase.ozet.toplam_randevu || 0) + 1;
          persistDemoBase();
        }

        if (bookedDate < state.startDate) {
          state.startDate = bookedDate;
          if (el.startDateInput) el.startDateInput.value = bookedDate;
        }
        if (bookedDate > state.endDate) {
          state.endDate = bookedDate;
          if (el.endDateInput) el.endDateInput.value = bookedDate;
        }
        if (state.selectedStaffId && state.selectedStaffId !== staff.calisan_id) {
          state.selectedStaffId = '';
        }
        closeCreateApptModal();
        await loadReport();
        showToast(`✓ ${musteriAdi} (${startHHMM}) takvime eklendi`);
        return;
      }

      ma.saving = true;
      if (el.createApptSaveBtn) {
        el.createApptSaveBtn.disabled = true;
        el.createApptSaveBtn.textContent = 'Kaydediliyor...';
      }
      try {
        const res = await apiPost('panel-randevu-ekle', {
          token: state.token,
          calisan_id: staff.calisan_id,
          hizmet_ids: summary.selected.map((s) => s.hizmet_id),
          hemen: false,
          baslangic: ma.selectedSlot.baslangic,
          musteri_adi: musteriAdi,
          musteri_telefon: phoneCheck.value,
          odeme_notu: odemeNotu,
        });
        notifyLiveSalonChanged();
        const createdDate = res.randevu?.tarih || bookedDate;
        if (createdDate && state.startDate && createdDate < state.startDate) {
          state.startDate = createdDate;
          if (el.startDateInput) el.startDateInput.value = createdDate;
        }
        if (createdDate && state.endDate && createdDate > state.endDate) {
          state.endDate = createdDate;
          if (el.endDateInput) el.endDateInput.value = createdDate;
        }
        if (state.selectedStaffId && state.selectedStaffId !== staff.calisan_id) {
          state.selectedStaffId = '';
        }
        closeCreateApptModal();
        await loadReport();
        showToast(res.message || `✓ ${musteriAdi} takvime eklendi`);
      } catch (err) {
        if (err.status === 401) {
          closeCreateApptModal();
          if (!err.sessionHandled) {
            showToast('Oturum süresi doldu');
            switchToLogin();
          }
          return;
        }
        setCreateApptError(err.message || 'Randevu oluşturulamadı.');
        if (err.status === 409) {
          setManualSlotsOpen(true);
          loadManualApptSlots();
        }
      } finally {
        ma.saving = false;
        if (el.createApptSaveBtn) {
          el.createApptSaveBtn.disabled = false;
          el.createApptSaveBtn.textContent = '✓ Randevuyu Oluştur';
        }
      }
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.createApptModal && !el.createApptModal.classList.contains('hidden')) {
      closeCreateApptModal();
    }
  });
  [el.commissionModalBackdrop, el.commissionModalClose, el.commissionCancelBtn].forEach((node) => {
    if (node) node.addEventListener('click', closeCommissionModal);
  });

  if (el.salonStatusBtn) {
    el.salonStatusBtn.addEventListener('click', async () => {
      const isAdmin = state.data?.kullanici?.yetki === 'yonetici';
      const durum = state.data?.isletme_durum;
      if (!isAdmin || !durum || state.statusSaving) return;

      const wantOpen = !Boolean(durum.su_an_acik);
      if (IS_DEMO_MODE) {
        const nextOverride = wantOpen ? 'acik' : 'kapali';
        durum.su_an_acik = wantOpen;
        durum.durum_override = nextOverride;
        if (state.demoBase && state.demoBase.isletme_durum) {
          state.demoBase.isletme_durum.su_an_acik = wantOpen;
          state.demoBase.isletme_durum.durum_override = nextOverride;
        }
        persistDemoBase();
        renderSalonStatusButton();
        showToast(wantOpen ? 'İşletme açıldı' : 'İşletme bugün için kapatıldı');
        return;
      }
      const targetDurum = wantOpen === Boolean(durum.otomatik_acik)
        ? 'otomatik'
        : (wantOpen ? 'acik' : 'kapali');

      state.statusSaving = true;
      renderSalonStatusButton();
      try {
        const res = await apiPost('panel-isletme-durum', {
          token: state.token,
          durum: targetDurum,
        });
        if (res.isletme_durum) {
          state.data.isletme_durum = res.isletme_durum;
        }
        notifyLiveSalonChanged();
        showToast(res.message || 'İşletme durumu güncellendi');
      } catch (err) {
        showToast(err.message || 'İşletme durumu güncellenemedi');
      } finally {
        state.statusSaving = false;
        renderSalonStatusButton();
      }
    });
  }

  el.openPricesBtn.addEventListener('click', openPricesListModal);
  if (el.openStaffBtn) el.openStaffBtn.addEventListener('click', openStaffManageModal);
  if (el.openStaffFromCardBtn) el.openStaffFromCardBtn.addEventListener('click', openStaffManageModal);
  if (el.openGalleryBtn) el.openGalleryBtn.addEventListener('click', () => openGalleryManageModal());

  [el.pricesListModalBackdrop, el.pricesListModalClose].forEach((node) => {
    if (node) node.addEventListener('click', closePricesListModal);
  });
  [el.staffManageModalBackdrop, el.staffManageModalClose].forEach((node) => {
    if (node) node.addEventListener('click', closeStaffManageModal);
  });
  [el.galleryManageModalBackdrop, el.galleryManageModalClose].forEach((node) => {
    if (node) node.addEventListener('click', closeGalleryManageModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.priceModal.classList.contains('hidden')) {
      closePriceModal();
    } else if (!el.pricesListModal.classList.contains('hidden')) {
      closePricesListModal();
    } else if (el.staffManageModal && !el.staffManageModal.classList.contains('hidden')) {
      closeStaffManageModal();
    } else if (el.galleryManageModal && !el.galleryManageModal.classList.contains('hidden')) {
      closeGalleryManageModal();
    } else if (!el.editModal.classList.contains('hidden')) {
      closeEditModal();
    } else if (!el.commissionModal.classList.contains('hidden')) {
      closeCommissionModal();
    }
  });

  el.priceCategoryTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.status-tab');
    if (!tab) return;
    state.priceCategoryFilter = tab.dataset.cat || 'all';
    el.priceCategoryTabs.querySelectorAll('.status-tab').forEach((t) => t.classList.toggle('active', t === tab));
    renderServicePrices();
  });

  el.servicePricesList.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-service-price-btn');
    if (btn) openPriceModal(btn.dataset.serviceId);
  });

  el.priceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.editingService) return;
    el.priceModalError.classList.add('hidden');
    const rawVal = el.servicePriceInput.value.trim();
    const numVal = rawVal === '' ? NaN : Number(rawVal);
    if (!Number.isFinite(numVal) || numVal < 0 || numVal > 100000) {
      el.priceModalError.textContent = 'Fiyat 0 ile 100.000 TL arasında olmalıdır.';
      el.priceModalError.classList.remove('hidden');
      return;
    }
    const rawSure = el.serviceDurationInput ? el.serviceDurationInput.value.trim() : '';
    const sureVal = rawSure === '' ? Number(state.editingService.sure_dakika || 30) : Number(rawSure);
    if (!Number.isFinite(sureVal) || sureVal < 10 || sureVal > 360) {
      el.priceModalError.textContent = 'Hizmet süresi 10 ile 360 dakika arasında olmalıdır.';
      el.priceModalError.classList.remove('hidden');
      return;
    }
    const aktifVal = el.serviceActiveInput ? Boolean(el.serviceActiveInput.checked) : true;
    if (IS_DEMO_MODE) {
      const patch = {
        fiyat_tl: Math.round(numVal),
        sure_dakika: Math.round(sureVal),
        aktif: aktifVal,
      };
      const baseSvc = (state.demoBase?.hizmetler || []).find((h) => h.hizmet_id === state.editingService.hizmet_id);
      if (baseSvc) Object.assign(baseSvc, patch);
      Object.assign(state.editingService, patch);
      persistDemoBase();
      closePriceModal();
      showToast('Hizmet güncellendi');
      await loadReport();
      return;
    }
    el.priceSaveBtn.disabled = true;
    try {
      await apiPost('panel-fiyat-guncelle', {
        token: state.token,
        hizmet_id: state.editingService.hizmet_id,
        fiyat_tl: Math.round(numVal),
        sure_dakika: Math.round(sureVal),
        aktif: aktifVal,
      });
      notifyLiveSalonChanged();
      closePriceModal();
      showToast('Hizmet güncellendi');
      await loadReport();
    } catch (err) {
      el.priceModalError.textContent = err.message || 'Güncellenemedi.';
      el.priceModalError.classList.remove('hidden');
    } finally {
      el.priceSaveBtn.disabled = false;
    }
  });

  [el.priceModalBackdrop, el.priceModalClose, el.priceCancelBtn].forEach((node) => {
    if (node) node.addEventListener('click', closePriceModal);
  });

  if (el.addStaffForm) {
    el.addStaffForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (el.staffModalError) el.staffModalError.classList.add('hidden');
      const calisan_adi = (el.newStaffNameInput?.value || '').trim();
      const telefon = (el.newStaffPhoneInput?.value || '').trim();
      const kategori = el.newStaffCategorySelect?.value || 'erkek';
      const unvan = (el.newStaffTitleInput?.value || '').trim();
      const komisyon_orani = Number(el.newStaffCommissionInput?.value || 0);
      const panel_yetki = el.newStaffRoleSelect?.value || 'calisan';

      if (IS_DEMO_MODE) {
        const newId = `demo_${Date.now().toString(36)}`;
        const resolvedUnvan = unvan || categoryLabel(kategori);
        state.demoBase.personeller.push({
          calisan_id: newId,
          calisan_adi,
          kategori,
          unvan: resolvedUnvan,
          kisaltma: window.DemoSession ? window.DemoSession.computeInitials(calisan_adi, 'ST') : calisan_adi.slice(0, 2).toUpperCase(),
          telefon,
          yetki: panel_yetki,
          komisyon_orani,
        });
        state.demoBase.personel_ozeti.push({
          calisan_id: newId,
          calisan_adi,
          tamamlanan_adet: 0,
          komisyon_orani,
          ciro: 0,
          komisyon_tl: 0,
          salon_net_tl: 0,
        });
        persistDemoBase();
        el.addStaffForm.reset();
        if (el.newStaffCommissionInput) el.newStaffCommissionInput.value = '40';
        showToast('Yeni personel eklendi');
        await loadReport();
        return;
      }

      if (el.addStaffSaveBtn) {
        el.addStaffSaveBtn.disabled = true;
        el.addStaffSaveBtn.textContent = 'Ekleniyor...';
      }
      try {
        await apiPost('panel-personel-ekle', {
          token: state.token,
          calisan_adi,
          telefon,
          kategori,
          unvan,
          komisyon_orani,
          panel_yetki,
        });
        notifyLiveSalonChanged();
        el.addStaffForm.reset();
        if (el.newStaffCommissionInput) el.newStaffCommissionInput.value = '40';
        showToast('Yeni personel eklendi');
        await loadReport();
      } catch (err) {
        if (el.staffModalError) {
          el.staffModalError.textContent = err.message || 'Personel eklenemedi.';
          el.staffModalError.classList.remove('hidden');
        }
      } finally {
        if (el.addStaffSaveBtn) {
          el.addStaffSaveBtn.disabled = false;
          el.addStaffSaveBtn.textContent = '+ Personel Ekle';
        }
      }
    });
  }

  if (el.staffManageList) {
    el.staffManageList.addEventListener('click', async (e) => {
      const roleBtn = e.target.closest('.toggle-staff-role-btn');
      if (roleBtn) {
        const staffId = roleBtn.dataset.staffId;
        const staffName = roleBtn.dataset.staffName || 'Bu personel';
        const nextRole = roleBtn.dataset.nextRole === 'yonetici' ? 'yonetici' : 'calisan';
        const confirmMsg = nextRole === 'yonetici'
          ? `${staffName} adlı çalışana Yönetici yetkisi verilsin mi?\n(Tüm salon raporlarını, hizmetleri, galeriyi ve personel yönetimini düzenleyebilir.)`
          : `${staffName} adlı kişinin Yönetici yetkisi kaldırılıp Kuaför (Çalışan) yapılsın mı?`;
        if (!window.confirm(confirmMsg)) return;

        if (el.staffModalError) el.staffModalError.classList.add('hidden');

        if (IS_DEMO_MODE) {
          if (!state.demoBase) state.demoBase = buildDemoPanelData();
          const target = (state.demoBase.personeller || []).find((p) => p.calisan_id === staffId);
          if (target) {
            target.yetki = nextRole;
          }
          persistDemoBase();
          showToast(
            nextRole === 'yonetici'
              ? `${staffName} artık Yönetici yetkisine sahip`
              : `${staffName} yetkisi Kuaför olarak güncellendi`,
          );
          await loadReport();
          return;
        }

        const prevText = roleBtn.textContent;
        roleBtn.disabled = true;
        roleBtn.textContent = '...';
        try {
          const res = await apiPost('panel-personel-yetki', {
            token: state.token,
            calisan_id: staffId,
            panel_yetki: nextRole,
          });
          notifyLiveSalonChanged();
          showToast(res.message || 'Personel yetkisi güncellendi');
          await loadReport();
        } catch (err) {
          roleBtn.disabled = false;
          roleBtn.textContent = prevText;
          if (el.staffModalError) {
            el.staffModalError.textContent = err.message || 'Personel yetkisi güncellenemedi.';
            el.staffModalError.classList.remove('hidden');
          } else {
            showToast(err.message || 'Personel yetkisi güncellenemedi.');
          }
        }
        return;
      }

      const btn = e.target.closest('.delete-staff-btn');
      if (!btn) return;
      const staffId = btn.dataset.staffId;
      const staffName = btn.dataset.staffName || 'Bu personeli';
      if (!window.confirm(`${staffName} listeden silinsin mi?`)) return;

      if (IS_DEMO_MODE) {
        state.demoBase.personeller = state.demoBase.personeller.filter((p) => p.calisan_id !== staffId);
        state.demoBase.personel_ozeti = state.demoBase.personel_ozeti.filter((p) => p.calisan_id !== staffId);
        persistDemoBase();
        if (state.selectedStaffId === staffId) state.selectedStaffId = '';
        showToast(`${staffName} silindi`);
        await loadReport();
        return;
      }

      btn.disabled = true;
      btn.textContent = '...';
      try {
        const res = await apiPost('panel-personel-sil', {
          token: state.token,
          calisan_id: staffId,
        });
        if (state.selectedStaffId === staffId) state.selectedStaffId = '';
        notifyLiveSalonChanged();
        showToast(res.message || 'Personel silindi');
        await loadReport();
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Sil';
        if (el.staffModalError) {
          el.staffModalError.textContent = err.message || 'Personel silinemedi.';
          el.staffModalError.classList.remove('hidden');
        } else {
          showToast(err.message || 'Personel silinemedi.');
        }
      }
    });
  }

  if (el.galleryUploadTypeTabs) {
    el.galleryUploadTypeTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.upload-type-btn');
      if (!btn) return;
      setGalleryUploadType(btn.dataset.uploadType);
    });
  }

  if (el.newGalleryCategorySelect) {
    el.newGalleryCategorySelect.addEventListener('change', populateGalleryServiceOptions);
  }

  async function handleSelectedGalleryFile(file) {
    clearGalleryPreview();
    if (el.galleryModalError) el.galleryModalError.classList.add('hidden');
    if (!file) return;

    const seq = ++galleryInspectSeq;
    const uploadType = state.galleryUploadType;
    const result = await inspectSelectedGalleryFile(file, uploadType);
    if (seq !== galleryInspectSeq) return;

    state.galleryValidation = result;
    renderGalleryCriteria();

    if (!result.valid) {
      if (el.galleryModalError) {
        el.galleryModalError.textContent = result.firstError || 'Seçilen dosya yükleme kriterlerine uygun değil.';
        el.galleryModalError.classList.remove('hidden');
      }
      return;
    }

    state.selectedGalleryFile = file;
    previewObjectUrl = URL.createObjectURL(file);
    if (el.newGalleryPreviewWrap) el.newGalleryPreviewWrap.classList.remove('hidden');
    if (uploadType === 'video' && el.newGalleryPreviewVideo) {
      el.newGalleryPreviewVideo.src = previewObjectUrl;
      el.newGalleryPreviewVideo.classList.remove('hidden');
    } else if (el.newGalleryPreviewImg) {
      el.newGalleryPreviewImg.src = previewObjectUrl;
      el.newGalleryPreviewImg.classList.remove('hidden');
    }
    if (el.newGalleryFileMeta) {
      el.newGalleryFileMeta.textContent = `${uploadType === 'video' ? 'Video' : 'Fotoğraf'} · ${file.name} (${result.metaText || ''})`;
    }
  }

  if (el.openCameraCaptureBtn) {
    el.openCameraCaptureBtn.addEventListener('click', () => {
      if (IS_MOBILE_OS && el.newGalleryCameraInput) {
        el.newGalleryCameraInput.value = '';
        el.newGalleryCameraInput.click();
      } else {
        openLiveCameraRecorder();
      }
    });
  }

  if (el.openInlineRecorderBtn) {
    el.openInlineRecorderBtn.addEventListener('click', () => {
      openLiveCameraRecorder();
    });
  }

  if (el.openGalleryPickerBtn) {
    el.openGalleryPickerBtn.addEventListener('click', () => {
      stopLiveCameraStream();
      if (el.newGalleryFileInput) {
        el.newGalleryFileInput.value = '';
        el.newGalleryFileInput.click();
      }
    });
  }

  if (el.liveCameraCloseBtn) {
    el.liveCameraCloseBtn.addEventListener('click', stopLiveCameraStream);
  }

  if (el.liveCameraFlipBtn) {
    el.liveCameraFlipBtn.addEventListener('click', () => {
      if (liveCamRecorder && liveCamRecorder.state === 'recording') return;
      liveCamFacing = liveCamFacing === 'environment' ? 'user' : 'environment';
      openLiveCameraRecorder();
    });
  }

  if (el.liveCameraAudioBtn) {
    el.liveCameraAudioBtn.addEventListener('click', () => {
      if (liveCamRecorder && liveCamRecorder.state === 'recording') return;
      liveCamAudio = !liveCamAudio;
      openLiveCameraRecorder();
    });
  }

  if (el.liveCameraShutterBtn) {
    el.liveCameraShutterBtn.addEventListener('click', handleLiveCameraShutter);
  }

  if (el.newGalleryFileInput) {
    el.newGalleryFileInput.addEventListener('change', async () => {
      const file = el.newGalleryFileInput.files && el.newGalleryFileInput.files[0];
      await handleSelectedGalleryFile(file);
    });
  }

  if (el.newGalleryCameraInput) {
    el.newGalleryCameraInput.addEventListener('change', async () => {
      const file = el.newGalleryCameraInput.files && el.newGalleryCameraInput.files[0];
      await handleSelectedGalleryFile(file);
    });
  }

  if (el.galleryManageTabs) {
    el.galleryManageTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.status-tab');
      if (!tab) return;
      state.galleryCategoryFilter = tab.dataset.cat || 'all';
      el.galleryManageTabs.querySelectorAll('.status-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderGalleryManageSection();
    });
  }

  if (el.addGalleryForm) {
    el.addGalleryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (el.galleryModalError) el.galleryModalError.classList.add('hidden');
      const file = state.selectedGalleryFile || (el.newGalleryFileInput?.files && el.newGalleryFileInput.files[0]);
      if (!file || !state.galleryValidation?.valid) {
        if (el.galleryModalError) {
          el.galleryModalError.textContent = state.galleryValidation?.firstError || 'Lütfen yukarıdaki yükleme kriterlerine uygun bir dosya seçin.';
          el.galleryModalError.classList.remove('hidden');
        }
        return;
      }

      const kategori = el.newGalleryCategorySelect?.value || 'erkek';
      const hizmet_id = el.newGalleryServiceSelect?.value || '';
      const rawTitle = (el.newGalleryTitleInput?.value || '').trim();
      const svcObj = (state.data?.hizmetler || []).find((s) => s.hizmet_id === hizmet_id);
      const isVideo = state.galleryUploadType === 'video';
      const baslik = rawTitle || (svcObj ? svcObj.hizmet_adi : (isVideo ? (kategori === 'bayan' ? 'Bayan Kesim & Stil' : 'Yeni Kesim Videosu') : (kategori === 'bayan' ? 'Bayan Modeli' : 'Bay Modeli')));
      const alt_baslik = svcObj ? `${svcObj.hizmet_adi} · ${Number(svcObj.sure_dakika || 0)} dk` : '';

      if (IS_DEMO_MODE) {
        if (!state.demoBase) state.demoBase = buildDemoPanelData();
        const ogeId = `demo_gal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        let medyaUrl = '';
        let kapakUrl = null;
        if (!isVideo) {
          let imgBlob = file;
          let fallbackUrl = '';
          try {
            const { bytes, mimeType } = await compressImageToJpeg(file);
            imgBlob = new Blob([bytes], { type: mimeType });
            fallbackUrl = bytes.length <= 450000
              ? `data:${mimeType};base64,${uint8ArrayToBase64(bytes)}`
              : URL.createObjectURL(imgBlob);
          } catch {
            fallbackUrl = URL.createObjectURL(file);
          }
          medyaUrl = window.DemoSession && window.DemoSession.storeDemoMedia
            ? await window.DemoSession.storeDemoMedia(ogeId, imgBlob, fallbackUrl)
            : fallbackUrl;
        } else {
          const kapakB64 = await extractVideoPosterBase64(file);
          kapakUrl = kapakB64 ? `data:image/jpeg;base64,${kapakB64}` : null;
          const fallbackVideoUrl = URL.createObjectURL(file);
          medyaUrl = window.DemoSession && window.DemoSession.storeDemoMedia
            ? await window.DemoSession.storeDemoMedia(ogeId, file, fallbackVideoUrl)
            : fallbackVideoUrl;
        }
        state.demoBase.galeri.unshift({
          oge_id: ogeId,
          kategori,
          medya_tipi: isVideo ? 'video' : 'image',
          baslik,
          alt_baslik,
          hizmet_id: hizmet_id || null,
          medya_url: medyaUrl,
          kapak_url: kapakUrl,
        });
        persistDemoBase();
        el.addGalleryForm.reset();
        clearGalleryPreview();
        showToast(isVideo ? 'Video galeriye eklendi' : 'Fotoğraf galeriye eklendi');
        await loadReport();
        return;
      }

      if (el.addGallerySaveBtn) {
        el.addGallerySaveBtn.disabled = true;
        el.addGallerySaveBtn.textContent = 'Hazırlanıyor...';
      }
      setGalleryUploadProgress(5, 'Dosya hazırlanıyor...');
      const uploadWakeLock = await acquireScreenWakeLock();

      let createdPartialId = null;
      try {
        if (!isVideo) {
          const { bytes, mimeType } = await compressImageToJpeg(file);
          setGalleryUploadProgress(40, 'Fotoğraf yükleniyor...');
          if (el.addGallerySaveBtn) el.addGallerySaveBtn.textContent = 'Yükleniyor...';
          await apiPost('panel-galeri-ekle', {
            token: state.token,
            kategori,
            medya_tipi: 'image',
            baslik,
            alt_baslik,
            hizmet_id,
            mime_type: mimeType,
            parcali: false,
            data_b64: uint8ArrayToBase64(bytes),
            kapak_b64: '',
          });
          setGalleryUploadProgress(100, 'Tamamlandı!');
        } else {
          const rawMime = (file.type || 'video/mp4').toLowerCase().split(';')[0];
          const mime_type = rawMime === 'video/x-m4v'
            ? 'video/mp4'
            : (['video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp', 'video/3gpp2'].includes(rawMime) ? rawMime : 'video/mp4');
          const bytes = new Uint8Array(await file.arrayBuffer());
          setGalleryUploadProgress(12, 'Video kapak görseli oluşturuluyor...');
          const kapak_b64 = await extractVideoPosterBase64(file);
          const singleLimit = 2 * 1024 * 1024;
          if (bytes.length <= singleLimit) {
            setGalleryUploadProgress(50, 'Video yükleniyor...');
            if (el.addGallerySaveBtn) el.addGallerySaveBtn.textContent = 'Yükleniyor...';
            await apiPost('panel-galeri-ekle', {
              token: state.token,
              kategori,
              medya_tipi: 'video',
              baslik,
              alt_baslik,
              hizmet_id,
              mime_type,
              parcali: false,
              data_b64: uint8ArrayToBase64(bytes),
              kapak_b64,
            });
            setGalleryUploadProgress(100, 'Tamamlandı!');
          } else {
            setGalleryUploadProgress(15, 'Parçalı yükleme başlatılıyor...');
            const initRes = await apiPost('panel-galeri-ekle', {
              token: state.token,
              kategori,
              medya_tipi: 'video',
              baslik,
              alt_baslik,
              hizmet_id,
              mime_type,
              parcali: true,
              data_b64: '',
              kapak_b64,
            });
            createdPartialId = initRes.oge && initRes.oge.oge_id;
            if (!createdPartialId) throw new Error('Video yükleme başlatılamadı.');

            const chunkBytes = 2 * 1024 * 1024;
            for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
              const end = Math.min(bytes.length, offset + chunkBytes);
              const pct = Math.round((end / bytes.length) * 100);
              setGalleryUploadProgress(pct, `Video yükleniyor %${pct}...`);
              if (el.addGallerySaveBtn) el.addGallerySaveBtn.textContent = `Yükleniyor %${pct}...`;
              await apiPost('panel-galeri-parca', {
                token: state.token,
                oge_id: createdPartialId,
                data_b64: uint8ArrayToBase64(bytes.subarray(offset, end)),
                tamamlandi: end >= bytes.length,
              });
            }
            createdPartialId = null;
          }
        }

        notifyLiveSalonChanged();
        el.addGalleryForm.reset();
        clearGalleryPreview();
        showToast(isVideo ? 'Video galeriye eklendi' : 'Fotoğraf galeriye eklendi');
        await loadReport();
      } catch (err) {
        if (createdPartialId) {
          apiPost('panel-galeri-sil', { token: state.token, oge_id: createdPartialId }).catch(() => {});
        }
        if (el.galleryModalError) {
          el.galleryModalError.textContent = err.message || 'Galeri öğesi yüklenemedi.';
          el.galleryModalError.classList.remove('hidden');
        }
      } finally {
        releaseScreenWakeLock(uploadWakeLock);
        setGalleryUploadProgress(null);
        if (el.addGallerySaveBtn) {
          el.addGallerySaveBtn.textContent = '🚀 Hemen Galeride Paylaş';
          el.addGallerySaveBtn.disabled = !(state.galleryValidation?.ready && state.galleryValidation?.valid);
        }
      }
    });
  }

  if (el.galleryManageList) {
    el.galleryManageList.addEventListener('click', async (e) => {
      const btn = e.target.closest('.delete-gallery-btn');
      if (!btn) return;
      const ogeId = btn.dataset.ogeId;
      const ogeTitle = btn.dataset.ogeTitle || 'Bu öğeyi';
      if (!window.confirm(`"${ogeTitle}" galeriden silinsin mi?`)) return;

      if (IS_DEMO_MODE) {
        state.demoBase.galeri = state.demoBase.galeri.filter((g) => g.oge_id !== ogeId);
        if (window.DemoSession && window.DemoSession.deleteDemoMedia) {
          window.DemoSession.deleteDemoMedia(ogeId);
        }
        persistDemoBase();
        showToast('Galeri öğesi silindi');
        await loadReport();
        return;
      }

      btn.disabled = true;
      btn.textContent = '...';
      try {
        const res = await apiPost('panel-galeri-sil', {
          token: state.token,
          oge_id: ogeId,
        });
        notifyLiveSalonChanged();
        showToast(res.message || 'Galeri öğesi silindi');
        await loadReport();
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Sil';
        if (el.galleryModalError) {
          el.galleryModalError.textContent = err.message || 'Galeri öğesi silinemedi.';
          el.galleryModalError.classList.remove('hidden');
        } else {
          showToast(err.message || 'Galeri öğesi silinemedi.');
        }
      }
    });
  }

  window.FruttiPanel = {
    reset() {
      if (!IS_DEMO_MODE) return;
      state.selectedStaffId = '';
      state.statusFilter = 'all';
      state.searchQuery = '';
      if (window.DemoSession && window.DemoSession.clearLegacyCatalog) {
        window.DemoSession.clearLegacyCatalog();
      }
      state.demoBase = buildDemoPanelData();
      state.data = state.demoBase;
      if (el.apptSearchInput) el.apptSearchInput.value = '';
      el.statusTabs.querySelectorAll('.status-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.status === 'all');
      });
      closePriceModal();
      closePricesListModal();
      closeStaffManageModal();
      closeGalleryManageModal();
      closeCreateApptModal();
      closeEditModal();
      closeCommissionModal();
      applyPresetDates('today');
      switchToDashboard();
      renderDashboard();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
  };

  // ==================== INIT ====================
  (async function bootstrapPanel() {
    const demoSess = window.DemoSession
      ? await window.DemoSession.init('panel')
      : { isTimedDemo: false, active: true };

    if (demoSess.isTimedDemo && !demoSess.active) {
      return;
    }

    const urlView = (URL_PARAMS.get('view') || '').trim().toLowerCase();
    const initialViewMode = urlView === 'mobile' || urlView === 'desktop'
      ? urlView
      : (localStorage.getItem(VIEW_MODE_KEY) || 'desktop');
    applyViewMode(initialViewMode, { persist: urlView === 'mobile' || urlView === 'desktop' });

    const bookingHref = demoSess.isTimedDemo && window.DemoSession
      ? window.DemoSession.getUrl('frutti')
      : (IS_DEMO_MODE
          ? (['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) ? '/index.html?demo=1' : '/demo?demo=1')
          : (IS_MZPRIVE ? (IS_CUSTOM_MZPRIVE_HOST ? '/' : '/mzprive') : '/zarif'));
    if (el.backToBookingLink) {
      el.backToBookingLink.href = bookingHref;
      el.backToBookingLink.addEventListener('click', (e) => {
        try {
          if (window.parent && window.parent !== window) {
            const bookingFrame = window.parent.document && window.parent.document.getElementById('bookingFrame');
            if (bookingFrame) {
              e.preventDefault();
              const shell = bookingFrame.closest('.phone-shell') || bookingFrame;
              shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
              shell.classList.add('is-spotlight');
              setTimeout(() => shell.classList.remove('is-spotlight'), 1400);
              showToast('Müşteri randevu ekranı sağ tarafta açık →');
            }
          }
        } catch {}
      });
    }
    const loginBackLink = document.querySelector('.login-footer a');
    if (loginBackLink) loginBackLink.href = bookingHref;

    if (demoSess.isTimedDemo) {
      const { year, month, day } = getIstanbulDateParts();
      const todayUtc = new Date(Date.UTC(year, month - 1, day));
      const futureUtc = new Date(todayUtc.getTime() + 14 * 86400000);
      state.preset = '';
      state.startDate = todayUtc.toISOString().slice(0, 10);
      state.endDate = futureUtc.toISOString().slice(0, 10);
      if (el.startDateInput) el.startDateInput.value = state.startDate;
      if (el.endDateInput) el.endDateInput.value = state.endDate;
      if (el.presetRow) {
        el.presetRow.querySelectorAll('.preset-pill').forEach((btn) => btn.classList.remove('active'));
      }
      await loadReport();
      window.addEventListener('storage', (ev) => {
        if (ev.key && ev.key.startsWith('mr_demo_sandbox_')) loadReport();
      });
      window.addEventListener('focus', () => loadReport());
    } else if (IS_DEMO_MODE) {
      applyPresetDates('today');
      await loadReport();
      if (window.DemoSession && window.DemoSession.onSync) {
        window.DemoSession.onSync((ev) => {
          if (ev && (ev.type === 'legacy_catalog' || ev.type === 'legacy_reset')) {
            state.demoBase = buildDemoPanelData();
            loadReport();
          }
        });
      } else {
        window.addEventListener('storage', (ev) => {
          if (ev.key === 'mr_demo_legacy_catalog_v1') {
            state.demoBase = buildDemoPanelData();
            loadReport();
          }
        });
      }
    } else {
      applyPresetDates('month');
      ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((evt) => {
        window.addEventListener(evt, () => recordUserActivity({ fromApi: false }), { passive: true });
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) checkSessionExpiry();
      });
      window.addEventListener('focus', () => {
        checkSessionExpiry();
      });
      window.addEventListener('storage', (ev) => {
        if (ev.key === TOKEN_KEY && !ev.newValue && state.token) {
          switchToLogin();
          showToast('Oturum diğer sekmede kapatıldı');
        } else if (ev.key === LAST_ACTIVE_KEY || ev.key === LOGIN_AT_KEY) {
          checkSessionExpiry();
        }
      });
      setInterval(checkSessionExpiry, SESSION_WATCH_INTERVAL_MS);
      if (state.token) {
        startClientSessionClock({ freshLogin: false });
        if (!checkSessionExpiry()) {
          loadReport();
        }
      }
    }
  })();
})();
