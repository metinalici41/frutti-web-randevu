(() => {
  'use strict';

  const API_BASE = 'https://n8n.metinruzgar.com/webhook';
  const ISLETME_ID = 'frutti_kuafor';
  const TOKEN_KEY = 'frutti_panel_token';
  const VIEW_MODE_KEY = 'frutti_panel_view_mode';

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
    statusSaving: false,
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
    roleBadge: document.getElementById('roleBadge'),
    userSubtitle: document.getElementById('userSubtitle'),
    refreshBtn: document.getElementById('refreshBtn'),
    viewModeBtn: document.getElementById('viewModeBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    salonStatusBtn: document.getElementById('salonStatusBtn'),
    openPricesBtn: document.getElementById('openPricesBtn'),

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

  async function apiPost(endpoint, payload) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.message || 'İşlem gerçekleştirilemedi.');
      err.status = res.status;
      err.code = data.error || '';
      throw err;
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
    closeEditModal();
    closeCommissionModal();
    state.token = '';
    state.searchQuery = '';
    if (el.apptSearchInput) el.apptSearchInput.value = '';
    localStorage.removeItem(TOKEN_KEY);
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
    return kat === 'bayan' ? 'Bayan Kuaförü' : 'Erkek Kuaförü';
  }

  function getFilteredAppointments() {
    let list = Array.isArray(state.data?.randevular) ? state.data.randevular : [];
    if (state.statusFilter === 'iptal_gelmedi') {
      list = list.filter((r) => r.etkin_durum === 'iptal' || r.etkin_durum === 'gelmedi');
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

    el.salonTitle.textContent = u.isletme_adi || 'Frutti Kuaför';
    el.roleBadge.textContent = isAdmin ? 'Yönetici' : 'Kuaför';
    el.userSubtitle.textContent = `${u.calisan_adi || ''}${u.unvan ? ' · ' + u.unvan : ''}`;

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
    el.kpiRevenue.textContent = formatMoney(oz.gerceklesen_ciro);
    el.kpiCompletedSub.textContent = `${oz.tamamlanan_adet || 0} tamamlanan işlem`;

    el.kpiPendingRevenue.textContent = formatMoney(oz.bekleyen_ciro);
    el.kpiPendingSub.textContent = `${oz.bekleyen_adet || 0} bekleyen randevu`;

    const myRate = Number(u.komisyon_orani || 0);
    el.kpiCommissionLabel.textContent = isAdmin && !state.selectedStaffId ? 'Hakediş' : 'Hakediş / Prim';
    el.kpiCommission.textContent = formatMoney(oz.toplam_komisyon);
    if (isAdmin && !state.selectedStaffId) {
      el.kpiCommissionSub.textContent = 'Personel prim toplamı';
    } else {
      el.kpiCommissionSub.textContent = myRate > 0 ? `Prim oranı: %${myRate}` : 'Prim oranı tanımlı değil';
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
    if (isAdmin && Array.isArray(d.personel_ozeti) && d.personel_ozeti.length > 0) {
      el.staffSummaryCard.classList.remove('hidden');
      el.staffSummaryList.innerHTML = d.personel_ozeti
        .map(
          (p) => `
          <div class="staff-sum-card">
            <div class="staff-sum-top">
              <div>
                <div class="staff-sum-name">${escapeHtml(p.calisan_adi)}</div>
                <div class="card-hint">${p.tamamlanan_adet || 0} işlem · Prim %${Number(p.komisyon_orani || 0)}</div>
              </div>
              <button type="button" class="btn-mini edit-commission-btn" data-staff-id="${escapeHtml(p.calisan_id)}" data-staff-name="${escapeHtml(p.calisan_adi)}" data-rate="${Number(p.komisyon_orani || 0)}">Prim %</button>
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
      el.serviceBreakdownList.innerHTML = '<div class="empty-state">Seçili tarih aralığında tamamlanmış hizmet bulunmuyor.</div>';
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
      el.appointmentsList.innerHTML = '<div class="empty-state">Bu filtrede randevu kaydı bulunamadı.</div>';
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

  async function loadReport(options = {}) {
    const manual = Boolean(options && options.manual);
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
        showToast('Oturum süresi doldu');
        switchToLogin();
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
    a.download = `frutti-rapor-${state.startDate}-${state.endDate}.csv`;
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

  function openCommissionModal(staffId, staffName, rate) {
    state.editingCommissionStaff = { calisan_id: staffId, calisan_adi: staffName };
    el.commissionModalMeta.textContent = `${staffName} için tamamlanan işlemlerde uygulanacak prim yüzdesi`;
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
    el.commissionModalError.classList.add('hidden');
    el.commissionSaveBtn.disabled = true;
    try {
      await apiPost('panel-komisyon-guncelle', {
        token: state.token,
        calisan_id: state.editingCommissionStaff.calisan_id,
        komisyon_orani: Number(el.commissionRateInput.value),
      });
      closeCommissionModal();
      showToast('Prim oranı güncellendi');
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
  [el.commissionModalBackdrop, el.commissionModalClose, el.commissionCancelBtn].forEach((node) => {
    if (node) node.addEventListener('click', closeCommissionModal);
  });

  if (el.salonStatusBtn) {
    el.salonStatusBtn.addEventListener('click', async () => {
      const isAdmin = state.data?.kullanici?.yetki === 'yonetici';
      const durum = state.data?.isletme_durum;
      if (!isAdmin || !durum || state.statusSaving) return;

      const wantOpen = !Boolean(durum.su_an_acik);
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

  [el.pricesListModalBackdrop, el.pricesListModalClose].forEach((node) => {
    if (node) node.addEventListener('click', closePricesListModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.priceModal.classList.contains('hidden')) {
      closePriceModal();
    } else if (!el.pricesListModal.classList.contains('hidden')) {
      closePricesListModal();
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
    el.priceSaveBtn.disabled = true;
    try {
      await apiPost('panel-fiyat-guncelle', {
        token: state.token,
        hizmet_id: state.editingService.hizmet_id,
        fiyat_tl: Math.round(numVal),
        sure_dakika: Math.round(sureVal),
        aktif: aktifVal,
      });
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

  // ==================== INIT ====================
  const urlView = (new URLSearchParams(window.location.search).get('view') || '').trim().toLowerCase();
  const initialViewMode = urlView === 'mobile' || urlView === 'desktop'
    ? urlView
    : (localStorage.getItem(VIEW_MODE_KEY) || 'desktop');
  applyViewMode(initialViewMode, { persist: urlView === 'mobile' || urlView === 'desktop' });
  applyPresetDates('month');
  if (state.token) {
    loadReport();
  }
})();
