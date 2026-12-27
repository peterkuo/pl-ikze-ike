'use strict';

(() => {
  const STORAGE_KEY = 'pl-ikze-ike:state';
  const LANG_KEY = 'pl-ikze-ike:lang';
  const DEFAULT_STATE = Object.freeze({
    taxYear: '2026',
    status: 'standard',
    pitRate: 32,
    annualDepositPln: 10000,
    years: 20,
    annualReturnPct: 7,
    reinvestRefund: true,
    withdrawalMode: 'qualified',
    earlyPitRate: 32
  });

  const SAMPLE_STATE = Object.freeze({
    taxYear: '2026',
    status: 'jdg',
    pitRate: 32,
    annualDepositPln: 16956,
    years: 20,
    annualReturnPct: 7,
    reinvestRefund: true,
    withdrawalMode: 'qualified',
    earlyPitRate: 32
  });

  let state = { ...DEFAULT_STATE };
  let activeTab = 'calc';
  let undoSnapshot = null;
  let toastTimer = null;

  const $ = id => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = { ...DEFAULT_STATE, ...parsed };
      }
    } catch { /* ignore corrupted local storage */ }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore storage quota or private mode errors */ }
  }

  function parseHashParams() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return;
    const params = new URLSearchParams(raw);
    if (!params.has('y') && !params.has('d') && !params.has('p')) return;
    const next = { ...state };
    if (params.get('y') === '2025' || params.get('y') === '2026') next.taxYear = params.get('y');
    if (params.get('s') === 'jdg' || params.get('s') === 'standard') next.status = params.get('s');
    const pit = Number(params.get('p'));
    if (PIT_RATES.includes(pit)) next.pitRate = pit;
    const dep = Number(params.get('d'));
    if (Number.isFinite(dep) && dep >= 0 && dep <= 200000) next.annualDepositPln = dep;
    const yrs = Number(params.get('n'));
    if (Number.isFinite(yrs) && yrs >= 1 && yrs <= 50) next.years = Math.round(yrs);
    const ret = Number(params.get('r'));
    if (Number.isFinite(ret) && ret >= 0 && ret <= 25) next.annualReturnPct = ret;
    if (params.has('ri')) next.reinvestRefund = params.get('ri') === '1';
    if (params.get('w') === 'early' || params.get('w') === 'qualified') next.withdrawalMode = params.get('w');
    if (params.get('ep') === '12' || params.get('ep') === '32') next.earlyPitRate = Number(params.get('ep'));
    state = next;
  }

  function buildShareUrl() {
    const url = new URL(location.href);
    const params = new URLSearchParams();
    params.set('y', state.taxYear);
    params.set('s', state.status);
    params.set('p', String(state.pitRate));
    params.set('d', String(state.annualDepositPln));
    params.set('n', String(state.years));
    params.set('r', String(state.annualReturnPct));
    if (state.reinvestRefund) params.set('ri', '1');
    if (state.withdrawalMode === 'early') {
      params.set('w', 'early');
      params.set('ep', String(state.earlyPitRate));
    }
    url.hash = params.toString();
    return url.href;
  }

  function currentLang() {
    const lang = document.documentElement.lang;
    return Object.hasOwn(messages, lang) ? lang : 'en';
  }

  function t(key, vars = null) {
    const lang = currentLang();
    let str = messages[lang]?.[key] ?? messages.en[key] ?? '';
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  function formatPln(grosze, decimals = 2) {
    const lang = currentLang() === 'pl' ? 'pl-PL' : 'pl-PL';
    const pln = grosze / 100;
    const formatted = new Intl.NumberFormat(lang, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(pln);
    return `${formatted} zł`;
  }

  function formatPlnRounded(grosze) {
    return formatPln(Math.round(grosze / 100) * 100, 0);
  }

  function showToast(text, withUndo = false) {
    const toast = $('toast');
    const toastText = $('toastText');
    const undoBtn = $('undoBtn');
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = text;
    if (undoBtn) undoBtn.hidden = !withUndo;
    try {
      if (typeof toast.showPopover === 'function') {
        if (toast.matches(':popover-open')) toast.hidePopover();
        toast.showPopover();
      } else {
        toast.classList.add('show');
      }
    } catch {
      toast.classList.add('show');
    }
    toastTimer = setTimeout(() => {
      try {
        if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) toast.hidePopover();
      } catch { /* ignore */ }
      toast.classList.remove('show');
    }, withUndo ? 4200 : 2200);
  }

  function copyWithFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return copyWithFallback(text);
      }
    }
    return copyWithFallback(text);
  }

  function getSavedLang() {
    try { return localStorage.getItem(LANG_KEY); } catch { return null; }
  }

  function setSavedLang(val) {
    try {
      if (val) localStorage.setItem(LANG_KEY, val);
      else localStorage.removeItem(LANG_KEY);
    } catch { /* ignore */ }
  }

  function resolveLanguage() {
    const urlLang = matchLanguage(new URLSearchParams(location.search).get('lang'));
    if (urlLang) return urlLang;
    const saved = matchLanguage(getSavedLang());
    if (saved) return saved;
    return detectLanguage(navigator.languages, navigator.language);
  }

  function populateLanguageSelect() {
    const select = $('language');
    if (!select) return;
    const currentVal = matchLanguage(getSavedLang()) || 'auto';
    select.textContent = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = t('auto');
    select.appendChild(autoOpt);
    for (const code of APP_LANGS) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = messages[code].name;
      select.appendChild(opt);
    }
    select.value = currentVal;
  }

  function applyStaticTranslations() {
    const lang = currentLang();
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    document.title = t('appTitle');
    for (const el of document.querySelectorAll('[data-text]')) {
      const key = el.dataset.text;
      if (key && messages[lang]?.[key]) el.textContent = messages[lang][key];
    }
    const feedback = $('feedback');
    if (feedback) {
      feedback.href = `https://peterkuo.github.io/webApps/feedback/?app=pl-ikze-ike&lang=${encodeURIComponent(lang)}`;
    }
    populateLanguageSelect();
  }

  function syncTabUi() {
    const isCalc = activeTab === 'calc';
    const tabCalc = $('tabCalc');
    const tabSchedule = $('tabSchedule');
    const panelInputs = $('panelInputs');
    const panelVerdict = $('panelVerdict');
    const panelSchedule = $('panelSchedule');
    if (tabCalc) tabCalc.setAttribute('aria-selected', String(isCalc));
    if (tabSchedule) tabSchedule.setAttribute('aria-selected', String(!isCalc));
    if (panelInputs) panelInputs.classList.toggle('is-tab-hidden', !isCalc);
    if (panelVerdict) panelVerdict.classList.toggle('is-tab-hidden', !isCalc);
    if (panelSchedule) panelSchedule.classList.toggle('is-tab-hidden', isCalc);
    if (!isCalc) {
      const details = $('scheduleDetails');
      if (details) details.open = true;
    }
  }

  function syncControlStates() {
    for (const btn of document.querySelectorAll('[data-year]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.year === state.taxYear));
    }
    for (const btn of document.querySelectorAll('[data-status]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.status === state.status));
    }
    for (const btn of document.querySelectorAll('[data-pit]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.pit) === state.pitRate));
    }
    for (const btn of document.querySelectorAll('[data-withdraw]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.withdraw === state.withdrawalMode));
    }
    for (const btn of document.querySelectorAll('[data-earlypit]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.earlypit) === state.earlyPitRate));
    }
    const reinvestBtn = $('reinvestBtn');
    if (reinvestBtn) reinvestBtn.setAttribute('aria-pressed', String(Boolean(state.reinvestRefund)));
    const earlyWrap = $('earlyPitWrap');
    if (earlyWrap) earlyWrap.hidden = state.withdrawalMode !== 'early';
  }

  function render() {
    syncControlStates();
    const res = calculateComparison(state);
    const { config: cfg, limits } = res;

    // Law review due yellow banner (R130)
    const banner = $('lawReviewBanner');
    const bannerText = $('lawReviewText');
    const due = isLawReviewDue(new Date(), LAW_META);
    if (banner && bannerText) {
      banner.hidden = !due;
      if (due) {
        bannerText.textContent = t('lawReviewWarning', {
          taxYear: LAW_META.taxYear,
          reviewDue: LAW_META.reviewDue
        });
      }
    }

    // Presets & deposit display
    $('depositFormatted').textContent = formatPln(cfg.depositGrosze, 2);
    $('presetIkzeAmt').textContent = formatPln(limits.ikze, 2);
    $('presetIkeAmt').textContent = formatPln(limits.ike, 0);
    $('presetBothAmt').textContent = formatPln(limits.combined, 0);

    // Verdict header
    const diffAbs = formatPlnRounded(Math.abs(res.advantageGrosze));
    const verdictBadge = $('verdictTitle');
    const verdictReason = $('verdictReason');
    if (res.winner === 'ikze') {
      verdictBadge.textContent = t('verdictIkze');
      verdictReason.textContent = res.overflowToIke > 0
        ? t('verdictReasonOverflow', { ikzeMax: formatPln(limits.ikze, 0), diff: diffAbs })
        : t('verdictReasonIkze', { pit: cfg.pitRate, exit: IKZE_EXIT_RATE_PCT, diff: diffAbs });
    } else if (res.winner === 'ike') {
      verdictBadge.textContent = t('verdictIke');
      verdictReason.textContent = cfg.withdrawalMode === 'early'
        ? t('verdictReasonEarly', { earlyPit: cfg.earlyPitRate, diff: diffAbs })
        : t('verdictReasonIke', { pit: cfg.pitRate, diff: diffAbs });
    } else {
      verdictBadge.textContent = t('verdictTie');
      verdictReason.textContent = '';
    }
    $('verdictSubPit').textContent = t('verdictSubPit', {
      refund: formatPln(res.annualPitRefund, 2),
      combined: formatPln(limits.combined, 0)
    });

    // Side-by-side IKE vs IKZE boxes
    const exitPct = cfg.withdrawalMode === 'early' ? cfg.earlyPitRate : IKZE_EXIT_RATE_PCT;
    $('heroIkeTitle').textContent = t('heroIkeTitle');
    $('heroIkzeTitle').textContent = t('heroIkzeTitle', { pit: cfg.pitRate, exit: exitPct });

    $('ikeNetOut').textContent = formatPlnRounded(res.ike.netPayout);
    $('ikeContribSub').textContent = t('heroContribSub', { contrib: formatPlnRounded(res.ike.totalContrib) });

    $('ikzeNetOut').textContent = formatPlnRounded(res.ikze.strategyWealth);
    $('ikzePitSub').textContent = t('heroPitRefundSub', { refund: formatPlnRounded(res.refundBenefit) });
    const overSub = $('ikzeOverflowSub');
    if (res.overflowToIke > 0) {
      overSub.hidden = false;
      overSub.textContent = t('heroOverflowSub', { over: formatPlnRounded(res.ikze.overflowNetPayout) });
    } else {
      overSub.hidden = true;
    }

    $('cardIke').classList.toggle('is-winner', res.winner === 'ike');
    $('cardIkze').classList.toggle('is-winner', res.winner === 'ikze');
    $('ikeWinnerPill').hidden = res.winner !== 'ike';
    $('ikzeWinnerPill').hidden = res.winner !== 'ikze';

    // Statutory limit progress bars
    const statusLabel = cfg.status === 'jdg' ? 'JDG 1.8×' : '1.2×';
    $('limitIkeLabel').textContent = t('limitIkeLabel', { year: cfg.taxYear });
    $('limitIkzeLabel').textContent = t('limitIkzeLabel', { status: statusLabel });
    $('limitIkeRatio').textContent = `${formatPln(res.ikeDeposit, 0)} / ${formatPln(limits.ike, 0)}`;
    $('limitIkzeRatio').textContent = `${formatPln(res.ikzeDeposit, 2)} / ${formatPln(limits.ikze, 2)}`;

    const ikePct = Math.min(100, Math.round((cfg.depositGrosze / limits.ike) * 100));
    const ikzePct = Math.min(100, Math.round((cfg.depositGrosze / limits.ikze) * 100));
    const ikeBar = $('limitIkeBar');
    const ikzeBar = $('limitIkzeBar');
    ikeBar.style.width = `${ikePct}%`;
    ikzeBar.style.width = `${ikzePct}%`;
    ikeBar.classList.toggle('is-over', res.excessOverIke > 0);
    ikzeBar.classList.toggle('is-over', res.excessOverIkze > 0);

    const limitHint = $('limitHint');
    if (res.excessOverIke > 0) {
      limitHint.hidden = false;
      limitHint.textContent = t('overIkeHint', { year: cfg.taxYear, limit: formatPln(limits.ike, 0) });
    } else if (res.excessOverIkze > 0) {
      limitHint.hidden = false;
      limitHint.textContent = t('overIkzeHint', {
        year: cfg.taxYear,
        limit: formatPln(limits.ikze, 2),
        excess: formatPln(res.overflowToIke, 2)
      });
    } else {
      limitHint.hidden = true;
    }

    // Matrix table
    const ratePctText = (cfg.rateBps / 100).toFixed(1).replace(/\.0$/, '');
    $('matrixTitle').textContent = t('matrixTitle', { years: cfg.years, rate: ratePctText });
    $('printHeaderMeta').textContent = t('printHeaderMeta', {
      year: cfg.taxYear,
      status: cfg.status === 'jdg' ? t('statusJdg') : t('statusStandard'),
      pit: cfg.pitRate,
      years: cfg.years,
      rate: ratePctText
    });

    $('colIkzeHead').textContent = res.overflowToIke > 0 ? t('colIkzePlus') : t('colIkze');
    const fmtCompact = g => formatPln(g, g % 100 === 0 ? 0 : 2);
    $('mIkeDep').textContent = fmtCompact(res.ikeDeposit);
    $('mIkzeDep').textContent = fmtCompact(res.ikzeDeposit + res.overflowToIke);
    $('mTaxDep').textContent = fmtCompact(cfg.depositGrosze);

    $('mIkeContrib').textContent = formatPlnRounded(res.ike.totalContrib);
    $('mIkzeContrib').textContent = formatPlnRounded(res.ikze.totalContrib + res.overflowToIke * cfg.years);
    $('mTaxContrib').textContent = formatPlnRounded(res.taxable.totalContrib);

    $('mIkeRefund').textContent = formatPlnRounded(0);
    $('mIkzeRefund').textContent = formatPlnRounded(res.refundBenefit);
    $('mTaxRefund').textContent = formatPlnRounded(0);

    $('mIkeGross').textContent = formatPlnRounded(res.ike.grossFv);
    $('mIkzeGross').textContent = formatPlnRounded(res.ikze.grossFv + res.ikze.overflowGrossFv);
    $('mTaxGross').textContent = formatPlnRounded(res.taxable.grossFv);

    $('mIkeTax').textContent = formatPlnRounded(res.ike.tax);
    $('mIkzeTax').textContent = formatPlnRounded(res.ikze.tax + res.ikze.overflowTax);
    $('mTaxTax').textContent = formatPlnRounded(res.taxable.tax);

    $('mIkeNet').textContent = formatPlnRounded(res.ike.netPayout);
    $('mIkzeNet').textContent = formatPlnRounded(res.ikze.strategyWealth);
    $('mTaxNet').textContent = formatPlnRounded(res.taxable.netPayout);

    // Year-by-year schedule
    $('scheduleSummary').textContent = t('scheduleToggle', { years: cfg.years });
    const tbody = $('scheduleBody');
    tbody.textContent = '';
    for (const row of res.schedule) {
      const tr = document.createElement('tr');
      const cells = [
        String(row.year),
        formatPlnRounded(row.ikeNet),
        formatPlnRounded(row.ikzeWithRefund),
        formatPlnRounded(row.taxableNet)
      ];
      for (let i = 0; i < cells.length; i++) {
        const cell = document.createElement(i === 0 ? 'th' : 'td');
        cell.textContent = cells[i];
        if (i > 0) cell.dir = 'ltr';
        tr.appendChild(cell);
      }
      tbody.appendChild(tr);
    }

    saveState();
  }

  function syncInputsFromState() {
    $('depositInput').value = String(state.annualDepositPln);
    $('yearsInput').value = String(state.years);
    $('returnInput').value = String(state.annualReturnPct);
  }

  function buildTextSummary() {
    const res = calculateComparison(state);
    const { config: cfg } = res;
    const ratePctText = (cfg.rateBps / 100).toFixed(1).replace(/\.0$/, '');
    const verdict = res.winner === 'ikze' ? t('verdictIkze') : (res.winner === 'ike' ? t('verdictIke') : t('verdictTie'));
    return t('summaryTemplate', {
      year: cfg.taxYear,
      status: cfg.status === 'jdg' ? t('statusJdg') : t('statusStandard'),
      pit: cfg.pitRate,
      dep: formatPln(cfg.depositGrosze, 2),
      years: cfg.years,
      rate: ratePctText,
      verdict,
      ikeNet: formatPlnRounded(res.ike.netPayout),
      ikzeWealth: formatPlnRounded(res.ikze.strategyWealth),
      refund: formatPln(res.annualPitRefund, 2),
      taxableNet: formatPlnRounded(res.taxable.netPayout)
    });
  }

  async function handleShare() {
    const url = buildShareUrl();
    const summary = buildTextSummary();
    if (navigator.share) {
      try {
        await navigator.share({ title: t('appTitle'), text: summary, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(url);
    showToast(t(ok ? 'shareCopied' : 'shareFailed'));
  }

  function wireEvents() {
    // Tabs
    $('tabCalc').addEventListener('click', () => { activeTab = 'calc'; syncTabUi(); });
    $('tabSchedule').addEventListener('click', () => { activeTab = 'schedule'; syncTabUi(); });

    // Parameter buttons
    for (const btn of document.querySelectorAll('[data-year]')) {
      btn.addEventListener('click', () => { state.taxYear = btn.dataset.year; render(); });
    }
    for (const btn of document.querySelectorAll('[data-status]')) {
      btn.addEventListener('click', () => { state.status = btn.dataset.status; render(); });
    }
    for (const btn of document.querySelectorAll('[data-pit]')) {
      btn.addEventListener('click', () => { state.pitRate = Number(btn.dataset.pit); render(); });
    }
    for (const btn of document.querySelectorAll('[data-withdraw]')) {
      btn.addEventListener('click', () => { state.withdrawalMode = btn.dataset.withdraw; render(); });
    }
    for (const btn of document.querySelectorAll('[data-earlypit]')) {
      btn.addEventListener('click', () => { state.earlyPitRate = Number(btn.dataset.earlypit); render(); });
    }

    $('reinvestBtn').addEventListener('click', () => {
      state.reinvestRefund = !state.reinvestRefund;
      render();
    });

    // Presets
    for (const btn of document.querySelectorAll('[data-preset]')) {
      btn.addEventListener('click', () => {
        const limits = getLimitsFor(state.taxYear, state.status);
        const kind = btn.dataset.preset;
        const targetGrosze = kind === 'maxIkze' ? limits.ikze : (kind === 'maxIke' ? limits.ike : limits.combined);
        state.annualDepositPln = Number((targetGrosze / 100).toFixed(2));
        syncInputsFromState();
        render();
      });
    }

    // Inputs
    $('depositInput').addEventListener('input', e => {
      const val = Number(String(e.target.value).replace(',', '.'));
      state.annualDepositPln = Number.isFinite(val) ? Math.min(200000, Math.max(0, val)) : 0;
      render();
    });
    $('yearsInput').addEventListener('input', e => {
      const val = Number(e.target.value);
      state.years = Number.isFinite(val) ? Math.min(50, Math.max(1, Math.round(val))) : 1;
      render();
    });
    $('returnInput').addEventListener('input', e => {
      const val = Number(String(e.target.value).replace(',', '.'));
      state.annualReturnPct = Number.isFinite(val) ? Math.min(25, Math.max(0, val)) : 0;
      render();
    });

    // Sample & Reset with Undo
    $('loadSampleBtn').addEventListener('click', () => {
      undoSnapshot = { ...state };
      state = { ...SAMPLE_STATE };
      syncInputsFromState();
      render();
      showToast(t('sampleLoaded'), true);
    });
    $('resetBtn').addEventListener('click', () => {
      undoSnapshot = { ...state };
      state = { ...DEFAULT_STATE };
      syncInputsFromState();
      render();
      showToast(t('resetDone'), true);
    });
    $('undoBtn').addEventListener('click', () => {
      if (!undoSnapshot) return;
      state = { ...undoSnapshot };
      undoSnapshot = null;
      syncInputsFromState();
      render();
      try {
        const toast = $('toast');
        if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) toast.hidePopover();
        toast.classList.remove('show');
      } catch { /* ignore */ }
    });

    // Actions
    $('shareBtn').addEventListener('click', handleShare);
    $('share').addEventListener('click', handleShare);
    $('copyBtn').addEventListener('click', async () => {
      const ok = await copyText(buildTextSummary());
      showToast(t(ok ? 'copied' : 'copyFailed'));
    });
    $('printBtn').addEventListener('click', () => {
      window.print();
    });
    let wasScheduleOpen = false;
    window.addEventListener('beforeprint', () => {
      const details = $('scheduleDetails');
      if (!details) return;
      wasScheduleOpen = details.open;
      details.open = true;
    });
    window.addEventListener('afterprint', () => {
      const details = $('scheduleDetails');
      if (details && activeTab === 'calc') details.open = wasScheduleOpen;
    });

    // Help dialog & language
    const dialog = document.querySelector('dialog[aria-labelledby="guide"]');
    $('help').addEventListener('click', () => {
      if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    });
    $('language').addEventListener('change', e => {
      const val = e.target.value;
      setSavedLang(val === 'auto' ? null : val);
      const nextLang = resolveLanguage();
      document.documentElement.lang = nextLang;
      applyStaticTranslations();
      render();
    });
  }

  function init() {
    if ($('version') && typeof RELEASE !== 'undefined') $('version').textContent = RELEASE;
    loadState();
    parseHashParams();
    const lang = resolveLanguage();
    document.documentElement.lang = lang;
    applyStaticTranslations();
    syncInputsFromState();
    syncTabUi();
    wireEvents();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
