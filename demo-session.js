(function (global) {
  'use strict';

  var VERIFY_ENDPOINT = 'https://n8n.metinruzgar.com/webhook/metinruzgar-demo-dogrula';
  var STORAGE_PREFIX = 'mr_demo_sandbox_';
  var METINRUZGAR_DEMO_URL = 'https://metinruzgar.com/#demo-hesap';

  var DEFAULT_SERVICES = [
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
  ];

  var DEFAULT_STAFF = [
    { calisan_id: 'metin_001', calisan_adi: 'Metin', kategori: 'erkek', unvan: 'Bay Kuaförü', kisaltma: 'MT', telefon: '905397851188', yetki: 'yonetici', komisyon_orani: 40, aktif_izin: null, izinler: [] },
    { calisan_id: 'kerem_001', calisan_adi: 'Kerem', kategori: 'erkek', unvan: 'Bay Kuaförü', kisaltma: 'KR', telefon: '905320001122', yetki: 'calisan', komisyon_orani: 40, aktif_izin: null, izinler: [] },
    { calisan_id: 'elif_001', calisan_adi: 'Elif', kategori: 'bayan', unvan: 'Bayan Kuaförü', kisaltma: 'EL', telefon: '905315464120', yetki: 'calisan', komisyon_orani: 40, aktif_izin: null, izinler: [] },
    { calisan_id: 'selin_001', calisan_adi: 'Selin', kategori: 'bayan', unvan: 'Bayan Kuaförü', kisaltma: 'SL', telefon: '905330002233', yetki: 'calisan', komisyon_orani: 40, aktif_izin: null, izinler: [] },
  ];

  var DEFAULT_GALLERY = [
    { oge_id: 'gal_def_e1', kategori: 'erkek', medya_tipi: 'image', baslik: 'Modern Fade & Kesim', alt_baslik: 'Saç Kesimi · 45 dk', hizmet_id: 'sac_tirasi', medya_url: '/gallery/erkek-1.jpg', kapak_url: null },
    { oge_id: 'gal_def_e2', kategori: 'erkek', medya_tipi: 'image', baslik: 'Sakal Tasarımı', alt_baslik: 'Saç / Sakal Kesimi · 60 dk', hizmet_id: 'sac_sakal', medya_url: '/gallery/erkek-2.jpg', kapak_url: null },
    { oge_id: 'gal_def_b1', kategori: 'bayan', medya_tipi: 'image', baslik: 'Katlı Kesim & Fön', alt_baslik: 'Saç Kesimi / Yıkama · 45 dk', hizmet_id: 'bayan_sac_kesim', medya_url: '/gallery/bayan-1.jpg', kapak_url: null },
    { oge_id: 'gal_def_b2', kategori: 'bayan', medya_tipi: 'image', baslik: 'Ombre & Balyaj', alt_baslik: 'Ombre / Balyaj · 180 dk', hizmet_id: 'bayan_ombre_balyaj', medya_url: '/gallery/bayan-2.jpg', kapak_url: null },
  ];

  var sessionState = {
    initialized: false,
    mode: 'live', // 'live' | 'legacy' | 'timed'
    active: true,
    expired: false,
    reason: '',
    dk: '',
    fullName: '',
    salonName: '',
    note: '',
    expiresAt: '',
    expiresAtMs: 0,
    serverOffsetMs: 0,
    remainingSeconds: 0,
    timerId: null,
  };

  function getTodayIso() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Istanbul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) {
        map[p.type] = p.value;
      });
      if (map.year && map.month && map.day) {
        return map.year + '-' + map.month + '-' + map.day;
      }
    } catch (_e) {}
    var d = new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function getIstanbulOpenState() {
    try {
      var now = new Date();
      var dayName = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Istanbul',
        weekday: 'short',
      }).format(now);
      var hourStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        hour12: false,
      }).format(now);
      var hour = parseInt(hourStr, 10);
      return dayName !== 'Sun' && hour >= 9 && hour < 19;
    } catch (_e) {
      return true;
    }
  }

  function computeInitials(name, fallback) {
    var parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return fallback || 'DM';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getStorageKey() {
    return STORAGE_PREFIX + sessionState.dk;
  }

  function buildSeedAppointments() {
    var today = getTodayIso();
    return [
      {
        randevu_id: '48219',
        musteri_adi: 'Emre Yılmaz',
        musteri_telefon: '05324851920',
        hizmet_id: 'sac_sakal',
        hizmet_adi: 'Saç / Sakal Kesimi',
        calisan_id: 'metin_001',
        calisan_adi: 'Metin',
        tarih: today,
        baslangic_saat: '10:00',
        bitis_saat: '11:00',
        fiyat_tl: 700,
        etkin_durum: 'tamamlandi',
        odeme_notu: 'Örnek tamamlanan randevu',
      },
      {
        randevu_id: '73904',
        musteri_adi: 'Zeynep Kaya',
        musteri_telefon: '05423334455',
        hizmet_id: 'bayan_sac_kesim',
        hizmet_adi: 'Saç Kesimi / Yıkama',
        calisan_id: 'elif_001',
        calisan_adi: 'Elif',
        tarih: today,
        baslangic_saat: '11:30',
        bitis_saat: '12:15',
        fiyat_tl: 1000,
        etkin_durum: 'planlandi',
        odeme_notu: 'Web demo onaylı',
      },
      {
        randevu_id: '61582',
        musteri_adi: 'Tolga Arslan',
        musteri_telefon: '05556667788',
        hizmet_id: 'sac_tirasi',
        hizmet_adi: 'Saç Kesimi',
        calisan_id: 'kerem_001',
        calisan_adi: 'Kerem',
        tarih: today,
        baslangic_saat: '15:00',
        bitis_saat: '15:45',
        fiyat_tl: 400,
        etkin_durum: 'tamamlandi',
        odeme_notu: 'Nakit',
      },
    ];
  }

  function recomputeSummaries(sandbox, opts) {
    if (!sandbox) return sandbox;
    var options = opts || {};
    var fromDate = options.fromDate || '';
    var toDate = options.toDate || '';
    var staffFilter = options.staffId || '';

    var allAppointments = Array.isArray(sandbox.randevular) ? sandbox.randevular : [];
    var staffList = Array.isArray(sandbox.personeller) ? sandbox.personeller : clone(DEFAULT_STAFF);
    var staffById = {};
    staffList.forEach(function (st) {
      staffById[String(st.calisan_id)] = st;
    });

    var scoped = allAppointments.filter(function (r) {
      if (fromDate && r.tarih && r.tarih < fromDate) return false;
      if (toDate && r.tarih && r.tarih > toDate) return false;
      if (staffFilter && String(r.calisan_id) !== String(staffFilter)) return false;
      return true;
    });

    var staffBuckets = {};
    staffList.forEach(function (st) {
      var rate = Number(st.komisyon_orani != null ? st.komisyon_orani : 40);
      var catSuffix = st.kategori === 'bayan' ? ' (Bayan)' : ' (Bay)';
      staffBuckets[String(st.calisan_id)] = {
        calisan_id: st.calisan_id,
        calisan_adi: st.calisan_adi + catSuffix,
        tamamlanan_adet: 0,
        komisyon_orani: rate,
        ciro: 0,
        komisyon_tl: 0,
        salon_net_tl: 0,
      };
    });

    var serviceMap = {};
    var gerceklesenCiro = 0;
    var tamamlananAdet = 0;
    var bekleyenCiro = 0;
    var bekleyenAdet = 0;
    var toplamKomisyon = 0;
    var iptalAdet = 0;
    var gelmediAdet = 0;

    scoped.forEach(function (r) {
      var fiyat = Number(r.fiyat_tl || 0);
      var st = staffById[String(r.calisan_id)];
      var rate = Number(st && st.komisyon_orani != null ? st.komisyon_orani : 40);
      var bucket = staffBuckets[String(r.calisan_id)];
      if (!bucket && r.calisan_id) {
        bucket = {
          calisan_id: r.calisan_id,
          calisan_adi: r.calisan_adi || 'Personel',
          tamamlanan_adet: 0,
          komisyon_orani: rate,
          ciro: 0,
          komisyon_tl: 0,
          salon_net_tl: 0,
        };
        staffBuckets[String(r.calisan_id)] = bucket;
      }

      if (r.etkin_durum === 'tamamlandi') {
        tamamlananAdet += 1;
        gerceklesenCiro += fiyat;
        var kom = Math.round((fiyat * rate) / 100);
        toplamKomisyon += kom;
        if (bucket) {
          bucket.tamamlanan_adet += 1;
          bucket.ciro += fiyat;
          bucket.komisyon_tl += kom;
          bucket.salon_net_tl = Math.max(0, bucket.ciro - bucket.komisyon_tl);
        }
        var svcKey = r.hizmet_adi || 'Hizmet';
        if (!serviceMap[svcKey]) serviceMap[svcKey] = { hizmet_adi: svcKey, adet: 0, ciro: 0 };
        serviceMap[svcKey].adet += 1;
        serviceMap[svcKey].ciro += fiyat;
      } else if (r.etkin_durum === 'iptal') {
        iptalAdet += 1;
      } else if (r.etkin_durum === 'gelmedi') {
        gelmediAdet += 1;
      } else {
        bekleyenAdet += 1;
        bekleyenCiro += fiyat;
      }
    });

    var out = clone(sandbox);
    var autoOpen = getIstanbulOpenState();
    if (!out.isletme_durum) {
      out.isletme_durum = {
        su_an_acik: autoOpen,
        otomatik_acik: autoOpen,
        durum_override: null,
      };
    } else {
      out.isletme_durum.otomatik_acik = autoOpen;
      if (out.isletme_durum.durum_override === 'acik') {
        out.isletme_durum.su_an_acik = true;
      } else if (out.isletme_durum.durum_override === 'kapali') {
        out.isletme_durum.su_an_acik = false;
      } else if (!out.isletme_durum.durum_override) {
        out.isletme_durum.su_an_acik = autoOpen;
      }
    }

    out.randevular = scoped.slice().sort(function (a, b) {
      var da = (a.tarih || '') + ' ' + (a.baslangic_saat || '');
      var db = (b.tarih || '') + ' ' + (b.baslangic_saat || '');
      return db.localeCompare(da);
    });
    out.personel_ozeti = Object.keys(staffBuckets).map(function (k) {
      return staffBuckets[k];
    });
    out.hizmet_dagilimi = Object.keys(serviceMap)
      .map(function (k) {
        return serviceMap[k];
      })
      .sort(function (a, b) {
        return b.ciro - a.ciro;
      });
    out.ozet = {
      gerceklesen_ciro: gerceklesenCiro,
      tamamlanan_adet: tamamlananAdet,
      bekleyen_ciro: bekleyenCiro,
      bekleyen_adet: bekleyenAdet,
      toplam_komisyon: toplamKomisyon,
      salon_net: Math.max(0, gerceklesenCiro - toplamKomisyon),
      iptal_adet: iptalAdet,
      gelmedi_adet: gelmediAdet,
      toplam_randevu: scoped.length,
    };
    return out;
  }

  function buildInitialSandbox() {
    var salonName = sessionState.salonName || 'Demo İşletme';
    var autoOpen = getIstanbulOpenState();
    var base = {
      ok: true,
      version: 2,
      dk: sessionState.dk,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      kullanici: {
        calisan_id: 'metin_001',
        calisan_adi: sessionState.fullName || 'Yönetici',
        unvan: 'İşletme Yöneticisi',
        isletme_adi: salonName,
        yetki: 'yonetici',
        komisyon_orani: 40,
      },
      isletme_durum: {
        su_an_acik: autoOpen,
        otomatik_acik: autoOpen,
        durum_override: null,
        acilis_saat: 9,
        kapanis_saat: 19,
        adres: 'Canlı 30 Dk Demo Ortamı • Pzt–Cmt 09:00 – 19:00',
      },
      personeller: clone(DEFAULT_STAFF),
      hizmetler: clone(DEFAULT_SERVICES),
      galeri: clone(DEFAULT_GALLERY),
      randevular: buildSeedAppointments(),
    };
    return recomputeSummaries(base);
  }

  function loadSandbox() {
    if (sessionState.mode !== 'timed' || !sessionState.dk) return null;
    try {
      var raw = global.localStorage.getItem(getStorageKey());
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.randevular)) {
          if (sessionState.salonName) {
            parsed.kullanici = parsed.kullanici || {};
            parsed.kullanici.isletme_adi = sessionState.salonName;
          }
          return recomputeSummaries(parsed);
        }
      }
    } catch (_err) {
      // Rebuild below
    }
    var fresh = buildInitialSandbox();
    saveSandbox(fresh);
    return fresh;
  }

  function saveSandbox(sandbox) {
    if (sessionState.mode !== 'timed' || !sessionState.dk || !sandbox) return sandbox;
    var toStore = clone(sandbox);
    toStore.updatedAt = new Date().toISOString();
    var normalized = recomputeSummaries(toStore);
    try {
      global.localStorage.setItem(getStorageKey(), JSON.stringify(normalized));
    } catch (_err) {
      // Ignore storage quota errors
    }
    return normalized;
  }

  function addAppointment(input) {
    var sandbox = loadSandbox();
    if (!sandbox) return null;
    var code = String(Math.floor(40000 + Math.random() * 59000));
    var newRow = {
      randevu_id: code,
      musteri_adi: String(input.musteri_adi || 'Demo Müşteri').trim(),
      musteri_telefon: String(input.musteri_telefon || '').trim(),
      hizmet_id: input.hizmet_id || 'sac_tirasi',
      hizmet_adi: String(input.hizmet_adi || 'Hizmet').trim(),
      calisan_id: input.calisan_id || 'metin_001',
      calisan_adi: String(input.calisan_adi || 'Metin').trim(),
      tarih: input.tarih || getTodayIso(),
      baslangic_saat: input.baslangic_saat || '10:00',
      bitis_saat: input.bitis_saat || '10:45',
      fiyat_tl: Number(input.fiyat_tl || 0),
      etkin_durum: 'planlandi',
      odeme_notu: 'Web demo üzerinden oluşturuldu',
    };
    sandbox.randevular.unshift(newRow);
    saveSandbox(sandbox);
    return {
      randevu: newRow,
      onay_kodu: code,
    };
  }

  function formatCountdown(secs) {
    var s = Math.max(0, Math.floor(Number(secs) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function getUrl(page) {
    var cleanPage = page === 'panel' ? 'demo-panel' : 'demo';
    if (!sessionState.dk) return '/' + cleanPage + '?demo=1';
    return '/' + cleanPage + '?dk=' + encodeURIComponent(sessionState.dk);
  }

  function stopCountdown() {
    if (sessionState.timerId) {
      global.clearInterval(sessionState.timerId);
      sessionState.timerId = null;
    }
  }

  function getRemainingSeconds() {
    if (!sessionState.expiresAtMs) return 0;
    var serverNow = Date.now() + sessionState.serverOffsetMs;
    return Math.max(0, Math.floor((sessionState.expiresAtMs - serverNow) / 1000));
  }

  function showExpiredScreen(opts) {
    if (sessionState.expired && global.document.getElementById('demoExpiredOverlay')) return;
    sessionState.active = false;
    sessionState.expired = true;
    stopCountdown();

    var info = opts || {};
    var reason = info.reason || sessionState.reason || 'expired';
    var salonTitle = sessionState.salonName ? escapeHtml(sessionState.salonName) + ' için açılan ' : '';
    var heading =
      reason === 'not_found' || reason === 'invalid_key'
        ? 'Demo Linki Geçersiz veya Süresi Dolmuş'
        : '30 Dakikalık Demo Süresi Sona Erdi';
    var bodyText =
      reason === 'not_found' || reason === 'invalid_key'
        ? 'Bu demo bağlantısı bulunamadı ya da geçerlilik süresini tamamladı. Ana siteden birkaç saniyede yeni bir 30 dakikalık canlı demo oturumu başlatabilirsiniz.'
        : salonTitle +
          'geçici canlı demo oturumu 30 dakika sonunda otomatik olarak pasif duruma geçirildi. Denemeye devam etmek için yeni bir demo bağlantısı talep edebilirsiniz.';

    var existing = global.document.getElementById('demoExpiredOverlay');
    if (existing) existing.remove();

    var overlay = global.document.createElement('div');
    overlay.id = 'demoExpiredOverlay';
    overlay.className = 'demo-expired-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<div class="demo-expired-card">' +
      '<div class="demo-expired-badge">⏱️ SÜRE DOLDU</div>' +
      '<h2>' +
      escapeHtml(heading) +
      '</h2>' +
      '<p>' +
      bodyText +
      '</p>' +
      '<div class="demo-expired-actions">' +
      '<a href="' +
      METINRUZGAR_DEMO_URL +
      '" class="demo-expired-cta">Yeni Demo Talebi Oluştur →</a>' +
      '<a href="https://metinruzgar.com" class="demo-expired-secondary">metinruzgar.com Ana Sayfa</a>' +
      '</div>' +
      '</div>';

    global.document.body.appendChild(overlay);
    global.document.body.style.overflow = 'hidden';

    var bar = global.document.getElementById('demoSessionBar');
    if (bar) {
      var timerEl = bar.querySelector('#demoCountdownText');
      if (timerEl) timerEl.textContent = '00:00 (Süre Doldu)';
    }
  }

  function mountBar(currentPage) {
    if (sessionState.mode !== 'timed') return;
    var existing = global.document.getElementById('demoSessionBar');
    if (existing) existing.remove();

    var targetPage = currentPage === 'panel' ? 'frutti' : 'panel';
    var targetLabel =
      currentPage === 'panel' ? 'Müşteri Randevu Ekranı →' : 'Yönetici Paneline Geç →';

    var bar = global.document.createElement('div');
    bar.id = 'demoSessionBar';
    bar.className = 'demo-session-bar';
    bar.innerHTML =
      '<div class="demo-bar-inner">' +
      '<div class="demo-bar-info">' +
      '<span class="demo-bar-dot" aria-hidden="true"></span>' +
      '<span><strong>' +
      escapeHtml(sessionState.salonName || 'Canlı Demo') +
      '</strong> • 30 Dk Etkileşimli Demo</span>' +
      '</div>' +
      '<div class="demo-bar-right">' +
      '<span class="demo-bar-timer">Kalan Süre: <strong id="demoCountdownText">' +
      formatCountdown(getRemainingSeconds()) +
      '</strong></span>' +
      '<a href="' +
      getUrl(targetPage) +
      '" class="demo-bar-switch">' +
      targetLabel +
      '</a>' +
      '</div>' +
      '</div>';

    global.document.body.insertBefore(bar, global.document.body.firstChild);

    stopCountdown();
    sessionState.timerId = global.setInterval(function () {
      var rem = getRemainingSeconds();
      sessionState.remainingSeconds = rem;
      var el = global.document.getElementById('demoCountdownText');
      if (el) el.textContent = formatCountdown(rem);
      if (rem <= 0) {
        showExpiredScreen({ reason: 'expired' });
      }
    }, 1000);
  }

  async function init(currentPage) {
    if (sessionState.initialized) {
      return cloneSession();
    }

    var params = new URLSearchParams(global.location.search || '');
    var pathName = String(global.location.pathname || '');
    var isDemoPath = /^\/(demo|demo-panel)(?:\/|$)/i.test(pathName);
    var isDemo = params.get('demo') === '1' || isDemoPath;
    var dk = (params.get('dk') || '').trim();

    if (!isDemo) {
      sessionState.initialized = true;
      sessionState.mode = 'live';
      sessionState.active = true;
      return cloneSession();
    }

    if (!dk) {
      sessionState.initialized = true;
      sessionState.mode = 'legacy';
      sessionState.active = true;
      return cloneSession();
    }

    sessionState.mode = 'timed';
    sessionState.dk = dk;

    try {
      var res = await fetch(VERIFY_ENDPOINT + '?dk=' + encodeURIComponent(dk), {
        method: 'GET',
        cache: 'no-store',
      });
      var data = await res.json();
      sessionState.initialized = true;

      if (!data || !data.active) {
        sessionState.active = false;
        sessionState.expired = true;
        sessionState.reason = (data && data.reason) || 'expired';
        sessionState.salonName = (data && data.salonName) || '';
        showExpiredScreen({ reason: sessionState.reason });
        return cloneSession();
      }

      sessionState.active = true;
      sessionState.expired = false;
      sessionState.reason = 'active';
      sessionState.fullName = data.fullName || '';
      sessionState.salonName = data.salonName || 'Demo İşletme';
      sessionState.note = data.note || '';
      sessionState.expiresAt = data.expiresAt || '';
      sessionState.expiresAtMs = Date.parse(sessionState.expiresAt) || Date.now() + 30 * 60 * 1000;

      var serverNowMs = Date.parse(data.serverNow || '');
      sessionState.serverOffsetMs = Number.isFinite(serverNowMs) ? serverNowMs - Date.now() : 0;
      sessionState.remainingSeconds =
        Number.isFinite(Number(data.remainingSeconds)) ? Number(data.remainingSeconds) : getRemainingSeconds();

      loadSandbox();
      mountBar(currentPage);
      return cloneSession();
    } catch (_err) {
      sessionState.initialized = true;
      sessionState.active = false;
      sessionState.expired = true;
      sessionState.reason = 'not_found';
      showExpiredScreen({ reason: 'not_found' });
      return cloneSession();
    }
  }

  function cloneSession() {
    return {
      mode: sessionState.mode,
      isTimedDemo: sessionState.mode === 'timed',
      isLegacyDemo: sessionState.mode === 'legacy',
      isAnyDemo: sessionState.mode === 'timed' || sessionState.mode === 'legacy',
      active: sessionState.active,
      expired: sessionState.expired,
      reason: sessionState.reason,
      dk: sessionState.dk,
      fullName: sessionState.fullName,
      salonName: sessionState.salonName,
      note: sessionState.note,
      expiresAt: sessionState.expiresAt,
      remainingSeconds: sessionState.remainingSeconds,
    };
  }

  global.DemoSession = {
    init: init,
    getSession: cloneSession,
    getUrl: getUrl,
    mountBar: mountBar,
    loadSandbox: loadSandbox,
    saveSandbox: saveSandbox,
    recomputeSummaries: recomputeSummaries,
    addAppointment: addAppointment,
    computeInitials: computeInitials,
    getTodayIso: getTodayIso,
  };
})(window);
