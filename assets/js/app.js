(() => {
  'use strict';

  // ---------- State ----------
  const state = {
    pages: [],
    surahs: [],
    juz: [],
    currentPage: 1,
    totalPages: 0,
    zoom: 1,
    mode: 'single', // 'continuous' | 'single'
    theme: 'light',
    drawerOpen: false,
    settingsOpen: false,
    rendered: new Set(),
    navSuppress: false,
    navSuppressTimer: null,
  };

  // Images 1..16 are front matter (cover/contents/forewords).
  // Image page 17 = printed page 1 = Al-Fatihah. So printed = image - 16.
  const PRINTED_OFFSET = 16;
  const FIRST_IMAGE_PAGE = PRINTED_OFFSET + 1; // image 17 = printed page 1 = Al-Fatihah
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const toPrinted = (imagePage) => Math.max(1, imagePage - PRINTED_OFFSET);
  const toImage = (printedPage) => clamp(printedPage + PRINTED_OFFSET, FIRST_IMAGE_PAGE, state.totalPages || (printedPage + PRINTED_OFFSET));
  const printedTotal = () => Math.max(1, (state.totalPages || PRINTED_OFFSET) - PRINTED_OFFSET);

  // ---------- Elements ----------
  const $ = (id) => document.getElementById(id);
  const els = {
    pagesContainer: $('pagesContainer'),
    readerViewport: $('readerViewport'),
    pageInput: $('pageInput'),
    pageTotal: $('pageTotal'),
    btnGo: $('btnGo'),
    currentPageBadge: $('currentPageBadge'),
    totalPageBadge: $('totalPageBadge'),
    btnPrev: $('btnPrev'),
    btnNext: $('btnNext'),
    btnIndex: $('btnIndex'),
    btnCloseDrawer: $('btnCloseDrawer'),
    indexDrawer: $('indexDrawer'),
    drawerOverlay: $('drawerOverlay'),
    btnSettings: $('btnSettings'),
    settingsMenu: $('settingsMenu'),
    btnFullscreen: $('btnFullscreen'),
    btnZoomIn: $('btnZoomIn'),
    btnZoomOut: $('btnZoomOut'),
    btnZoomInM: $('btnZoomInM'),
    btnZoomOutM: $('btnZoomOutM'),
    zoomLabel: $('zoomLabel'),
    zoomLabelM: $('zoomLabelM'),
    surahList: $('surahList'),
    juzList: $('juzList'),
    pageGrid: $('pageGrid'),
    indexSearch: $('indexSearch'),
    drawerPageInput: $('drawerPageInput'),
    btnDrawerGo: $('btnDrawerGo'),
    drawerTotal: $('drawerTotal'),
    statusText: $('statusText'),
    resumeBanner: $('resumeBanner'),
    resumePageLabel: $('resumePageLabel'),
    btnResume: $('btnResume'),
    btnDismissResume: $('btnDismissResume'),
    btnScrollTop: $('btnScrollTop'),
    btnModeSingle: $('btnModeSingle'),
    btnModeContinuous: $('btnModeContinuous'),
    loadingOverlay: $('loadingOverlay'),
    loadingText: $('loadingText'),
  };

  // ---------- Utilities ----------
  const pad3 = (n) => String(n).padStart(4, '0');

  function setStatus(msg) {
    if (els.statusText) els.statusText.textContent = msg;
  }

  function showLoading(text) {
    if (!els.loadingOverlay) return;
    if (text && els.loadingText) els.loadingText.textContent = text;
    els.loadingOverlay.classList.remove('hidden');
  }

  function hideLoading() {
    if (els.loadingOverlay) els.loadingOverlay.classList.add('hidden');
  }

  // Resolve when the page image is actually painted (or timeout).
  function waitForPageImage(n, timeoutMs = 8000) {
    return new Promise((resolve) => {
      const wrap = document.getElementById(`page-${n}`);
      if (!wrap) { resolve(false); return; }
      const existing = wrap.querySelector('img');
      if (existing && existing.dataset.loaded === '1') { resolve(true); return; }

      loadImageForPage(n, true);
      const img = wrap.querySelector('img');
      if (!img) { resolve(false); return; }

      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      if (img.dataset.loaded === '1') { finish(true); return; }
      img.addEventListener('load', () => finish(true), { once: true });
      img.addEventListener('error', () => finish(false), { once: true });
    });
  }

  function savePrefs() {
    const prefs = {
      theme: state.theme,
      zoom: state.zoom,
      mode: state.mode,
      modeExplicit: state.modeExplicit === true,
      lastPage: state.currentPage,
      ts: Date.now(),
    };
    try { localStorage.setItem('quran_prefs', JSON.stringify(prefs)); } catch (_) {}
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem('quran_prefs');
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  // Hash stores the PRINTED page number (page 1 = Al-Fatihah), so URLs match the book.
  function getPageFromHash() {
    // Support both /?page=66 (SEO static pages) and /#page=66.
    const qp = new URLSearchParams(location.search).get('page');
    if (qp && /^\d+$/.test(qp)) return parseInt(qp, 10);
    const m = location.hash.match(/page=(\d+)/i);
    return m ? parseInt(m[1], 10) : null;
  }

  function setHashPage(imagePage, replace) {
    const hash = `#page=${toPrinted(imagePage)}`;
    history.replaceState(null, '', hash);
  }

  // Use Blogger sizing param to serve lighter images when zoom is low.
  // Original URLs contain `/s1600/`. We can switch to s1000/s1280/s1600.
  function imageUrlFor(url, zoom) {
    if (!url) return url;
    let size = 's1600';
    if (zoom <= 0.8) size = 's1000';
    else if (zoom <= 1.2) size = 's1600';
    else size = 's2000'; // request larger for high zoom (Blogger may cap)
    return url.replace(/\/s\d+\//, `/${size}/`);
  }

  // ---------- Theme ----------
  function applyTheme(theme) {
    state.theme = theme;
    document.body.classList.remove('theme-light', 'theme-sepia', 'theme-dark');
    document.body.classList.add(`theme-${theme}`);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0f0e' : (theme === 'sepia' ? '#f4ecd8' : '#0f766e'));
    savePrefs();
  }

  // ---------- Zoom ----------
  function applyZoom(zoom) {
    state.zoom = clamp(zoom, 0.5, 2.0);
    const pct = Math.round(state.zoom * 100) + '%';
    if (els.zoomLabel) els.zoomLabel.textContent = pct;
    if (els.zoomLabelM) els.zoomLabelM.textContent = pct;
    els.pagesContainer.style.maxWidth = (980 * state.zoom) + 'px';
    // upgrade currently visible images if zoom crossed threshold
    refreshVisibleImages();
    savePrefs();
  }

  function refreshVisibleImages() {
    document.querySelectorAll('.page-wrap img[data-src]').forEach(img => {
      // only adjust loaded/nearby images
      if (!img.dataset.loaded) return;
      const base = img.dataset.base;
      const desired = imageUrlFor(base, state.zoom);
      if (img.src !== desired) {
        // avoid jarring reload; only bump up if needed
        const currentSize = parseInt((img.src.match(/\/s(\d+)\//) || [0,0])[1], 10) || 0;
        const desiredSize = parseInt((desired.match(/\/s(\d+)\//) || [0,0])[1], 10) || 0;
        if (desiredSize > currentSize) img.src = desired;
      }
    });
  }
  // ---------- Rendering ----------
  function buildPageShell(index) {
    const n = index + 1;
    const wrap = document.createElement('article');
    wrap.className = 'page-wrap';
    wrap.id = `page-${n}`;
    wrap.dataset.page = String(n);

    const skel = document.createElement('div');
    skel.className = 'page-skeleton';
    if (n > PRINTED_OFFSET) {
      skel.innerHTML = `<span class="loader-spinner" aria-hidden="true"></span><span class="loader-text">جاري تحميل الصفحة ${n - PRINTED_OFFSET}</span>`;
    }
    wrap.appendChild(skel);

    const badge = document.createElement('div');
    badge.className = 'page-badge';
    if (n > PRINTED_OFFSET) badge.textContent = `Page ${n - PRINTED_OFFSET}`;
    else badge.style.display = 'none';
    wrap.appendChild(badge);

    return wrap;
  }

  function renderAllShells() {
    els.pagesContainer.innerHTML = '';
    const frag = document.createDocumentFragment();
    // Skip the 16 front-matter images (cover/contents/forewords) in the reader;
    // the reader starts at printed page 1 (image 17).
    for (let i = PRINTED_OFFSET; i < state.pages.length; i++) {
      frag.appendChild(buildPageShell(i));
    }
    els.pagesContainer.appendChild(frag);
  }

  function loadImageForPage(n, eager = false) {
    if (n < 1 || n > state.totalPages) return;
    const wrap = document.getElementById(`page-${n}`);
    if (!wrap) return;
    let img = wrap.querySelector('img');
    const base = state.pages[n - 1];
    const desired = imageUrlFor(base, state.zoom);

    if (!img) {
      img = document.createElement('img');
      img.alt = `Holy Quran with English Translation - Page ${n}`;
      img.loading = eager ? 'eager' : 'lazy';
      if (eager) img.fetchPriority = 'high';
      img.decoding = 'async';
      img.dataset.base = base;
      img.dataset.page = String(n);
      img.src = desired;
      img.addEventListener('load', () => {
        img.dataset.loaded = '1';
        const sk = wrap.querySelector('.page-skeleton');
        if (sk) sk.remove();
      }, { once: true });
      img.addEventListener('error', () => {
        const sk = wrap.querySelector('.page-skeleton');
        if (sk) sk.textContent = `تعذر تحميل الصفحة ${toPrinted(n)} - اضغط لإعادة المحاولة`;
        sk.style.cursor = 'pointer';
        sk.onclick = () => { sk.textContent = `جاري إعادة التحميل...`; img.src = imageUrlFor(base, state.zoom) + (imageUrlFor(base, state.zoom).includes('?') ? '&' : '?') + 'r=' + Date.now(); };
      });
      wrap.insertBefore(img, wrap.querySelector('.page-badge'));
    } else {
      if (eager) {
        img.loading = 'eager';
        img.fetchPriority = 'high';
      }
      // ensure src set
      if (!img.dataset.loaded && !img.getAttribute('src')) img.src = desired;
    }
    state.rendered.add(n);
  }

  function preloadAround(n, radius) {
    const start = Math.max(1, n - radius);
    const end = Math.min(state.totalPages, n + radius);
    for (let i = start; i <= end; i++) loadImageForPage(i);
  }

  function unloadFarFrom(n, keepRadius) {
    // Keep DOM light on low-memory devices by unloading far images (shell stays)
    const min = n - keepRadius;
    const max = n + keepRadius;
    document.querySelectorAll('.page-wrap img').forEach(img => {
      const p = parseInt(img.dataset.page, 10);
      if (p < min || p > max) {
        // remove image to free memory; skeleton will remain
        const wrap = img.closest('.page-wrap');
        img.remove();
        if (wrap && !wrap.querySelector('.page-skeleton')) {
          const skel = document.createElement('div');
          skel.className = 'page-skeleton';
          skel.textContent = p > PRINTED_OFFSET ? `صفحة ${p - PRINTED_OFFSET}` : '';
          wrap.insertBefore(skel, wrap.querySelector('.page-badge'));
        }
        state.rendered.delete(p);
      }
    });
  }

  // ---------- Navigation / Current page ----------
  function setCurrentPage(n, opts = {}) {
    const { scroll = false, preload = true, syncInput = true, anchor = 0 } = opts;
    state.currentPage = clamp(n, FIRST_IMAGE_PAGE, state.totalPages);
    const printed = toPrinted(state.currentPage);
    if (els.currentPageBadge) els.currentPageBadge.textContent = String(printed);
    if (syncInput && els.pageInput) els.pageInput.value = String(printed);
    if (els.drawerPageInput) els.drawerPageInput.value = String(printed);
    setHashPage(state.currentPage, true);
    savePrefs();

    if (state.mode === 'single') {
      document.querySelectorAll('.page-wrap.active').forEach(el => el.classList.remove('active'));
      const active = document.getElementById(`page-${state.currentPage}`);
      if (active) active.classList.add('active');
      loadImageForPage(state.currentPage);
      if (preload) preloadAround(state.currentPage, 2);
      if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (scroll) scrollToPage(state.currentPage, 'auto', anchor);
      if (preload) {
        preloadAround(state.currentPage, 3);
        // unload far pages to keep memory stable on mobile live session
      }
    }
  }

  function scrollToPage(n, behavior = 'smooth', anchor = 0) {
    const el = document.getElementById(`page-${n}`);
    if (el) {
      const headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 68;
      const extra = anchor > 0 ? anchor * el.offsetHeight : 0;
      const top = el.getBoundingClientRect().top + window.scrollY + extra - headerH - 16;
      window.scrollTo({ top: Math.max(0, top), behavior });
    }
  }

  function goToPage(n, scroll = true, anchor = 0) {
    n = clamp(parseInt(n, 10) || FIRST_IMAGE_PAGE, FIRST_IMAGE_PAGE, state.totalPages);
    // Prevent the intersection observer from overwriting the target while we jump.
    state.navSuppress = true;
    clearTimeout(state.navSuppressTimer);
    state.navSuppressTimer = setTimeout(() => { state.navSuppress = false; }, 10000);

    const wrap = document.getElementById(`page-${n}`);
    const img = wrap && wrap.querySelector('img');
    const alreadyLoaded = img && img.dataset.loaded === '1';
    if (!alreadyLoaded) showLoading(`جاري تحميل الصفحة ${toPrinted(n)}...`);

    setCurrentPage(n, { scroll, preload: true, syncInput: true, anchor });

    if (!alreadyLoaded) {
      waitForPageImage(n).then(() => {
        // Re-assert the target page in case the observer fired while loading.
        state.currentPage = n;
        if (els.currentPageBadge) els.currentPageBadge.textContent = String(toPrinted(n));
        if (els.pageInput) els.pageInput.value = String(toPrinted(n));
        if (els.drawerPageInput) els.drawerPageInput.value = String(toPrinted(n));
        setHashPage(n, true);
        savePrefs();
        if (state.mode === 'continuous') scrollToPage(n, 'auto', anchor);
        else scrollWithinPage(n, anchor);
        hideLoading();
      });
    } else if (state.mode === 'continuous') {
      requestAnimationFrame(() => scrollToPage(n, 'auto', anchor));
    } else if (anchor > 0) {
      requestAnimationFrame(() => scrollWithinPage(n, anchor));
    }
    closeDrawer();
  }

  function scrollWithinPage(n, anchor) {
    if (!anchor) return;
    const el = document.getElementById(`page-${n}`);
    if (!el) return;
    const headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 68;
    const top = el.getBoundingClientRect().top + window.scrollY + anchor * el.offsetHeight - headerH - 8;
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
  }

  // User-facing page numbers are printed book pages (1 = Al-Fatihah).
  function goToPrintedPage(p, scroll = true, anchor = 0) {
    const printed = clamp(parseInt(p, 10) || 1, 1, printedTotal());
    goToPage(toImage(printed), scroll, anchor);
  }

  function observeCurrentPage() {
    if (state.mode !== 'continuous') return;
    const observer = new IntersectionObserver((entries) => {
      // pick most visible
      let best = null;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
      }
      if (best) {
        if (state.navSuppress) return;
        const n = parseInt(best.target.dataset.page, 10);
        if (n && n !== state.currentPage) {
          state.currentPage = n;
          const printed = toPrinted(n);
          if (els.currentPageBadge) els.currentPageBadge.textContent = String(printed);
          if (els.pageInput && document.activeElement !== els.pageInput) els.pageInput.value = String(printed);
          if (els.drawerPageInput && document.activeElement !== els.drawerPageInput) els.drawerPageInput.value = String(printed);
          setHashPage(n, true);
          savePrefs();
          preloadAround(n, 3);
        }
      }
    }, { root: null, threshold: [0.25, 0.5, 0.75] });

    document.querySelectorAll('.page-wrap').forEach(el => observer.observe(el));
    state._pageObserver = observer;
  }

  function setupLazyLoader() {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          const n = parseInt(e.target.dataset.page, 10);
          if (n) {
            loadImageForPage(n);
            // preload neighbors
            loadImageForPage(n + 1);
            loadImageForPage(n - 1);
          }
        }
      }
    }, { rootMargin: '1200px 0px' });
    document.querySelectorAll('.page-wrap').forEach(el => io.observe(el));
    state._lazyObserver = io;
  }
  // ---------- Mode ----------
  function applyMode(mode, opts = {}) {
    const shouldScroll = opts.scroll !== false;
    state.mode = mode;
    if (opts.user === true) state.modeExplicit = true;
    els.readerViewport.classList.toggle('mode-single', mode === 'single');
    els.readerViewport.classList.toggle('mode-continuous', mode === 'continuous');
    if (mode === 'single') {
      document.querySelectorAll('.page-wrap').forEach(w => w.classList.toggle('active', parseInt(w.dataset.page,10) === state.currentPage));
      loadImageForPage(state.currentPage);
      preloadAround(state.currentPage, 2);
      if (shouldScroll) window.scrollTo({ top: 0 });
    } else {
      document.querySelectorAll('.page-wrap.active').forEach(w => w.classList.remove('active'));
      preloadAround(state.currentPage, 3);
      if (!state._pageObserver) observeCurrentPage();
      if (shouldScroll) setTimeout(() => scrollToPage(state.currentPage, 'auto'), 50);
    }
    savePrefs();
  }

  // ---------- Drawer / Settings ----------
  function openDrawer() {
    els.indexDrawer.classList.add('open');
    els.drawerOverlay.classList.add('open');
    els.indexDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    state.drawerOpen = true;
  }
  function closeDrawer() {
    els.indexDrawer.classList.remove('open');
    els.drawerOverlay.classList.remove('open');
    els.indexDrawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    state.drawerOpen = false;
  }
  function toggleDrawer() { state.drawerOpen ? closeDrawer() : openDrawer(); }
  function openSettings() { els.settingsMenu.classList.remove('hidden'); state.settingsOpen = true; }
  function closeSettings() { els.settingsMenu.classList.add('hidden'); state.settingsOpen = false; }
  function toggleSettings() { state.settingsOpen ? closeSettings() : openSettings(); }

  // ---------- Index (Surahs / Juz / Pages) ----------
  function renderSurahList(filter = '') {
    const q = filter.trim().toLowerCase();
    const items = state.surahs.filter(s => {
      if (!q) return true;
      return String(s.number) === q ||
        s.name_ar.includes(filter.trim()) ||
        s.name_en.toLowerCase().includes(q) ||
        (s.english_name || '').toLowerCase().includes(q);
    });
    if (!items.length) {
      els.surahList.innerHTML = '<div class="muted pad">لا توجد نتائج.</div>';
      return;
    }
    els.surahList.innerHTML = items.map(s => {
      const printed = s.printedPage || (s.startPage ? toPrinted(s.startPage) : null);
      const start = printed ? `<span class="go">ص ${printed}</span>` : `<span>—</span>`;
      const safeName = s.name_en.replace(/"/g,'&quot;');
      return `
        <button class="surah-item" data-surah="${s.number}" data-start="${s.startPage || ''}" data-anchor="${s.anchor || 0}">
          <span class="surah-num">${s.number}</span>
          <span class="surah-names">
            <span class="surah-name-ar">${s.name_ar}</span>
            <span class="surah-name-en">${safeName} — ${s.english_name || ''}</span>
          </span>
          <span class="surah-meta">${start}<br><span style="font-size:.68rem">${s.ayahs} آيات</span></span>
        </button>`;
    }).join('');

    els.surahList.querySelectorAll('.surah-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const start = parseInt(btn.dataset.start, 10);
        if (start) {
          const anchor = parseFloat(btn.dataset.anchor) || 0;
          goToPage(start, true, anchor);
        } else {
          // No mapped start page yet - prompt user to jump manually
          const n = prompt('لم يتم تعيين صفحة بداية هذه السورة بعد لهذه النسخة.\nأدخل رقم الصفحة المطبوعة (1 - ' + printedTotal() + '):', String(toPrinted(state.currentPage)));
          if (n) goToPrintedPage(parseInt(n,10), true);
        }
      });
    });
  }

  function renderJuzList() {
    els.juzList.innerHTML = state.juz.map(j => {
      const printed = j.printedPage || (j.startPage ? toPrinted(j.startPage) : null);
      return `
      <button class="juz-item" data-page="${j.startPage}">
        <span class="j">${j.name}</span>
        <span class="p">صفحة ${printed}</span>
      </button>`;
    }).join('');
    els.juzList.querySelectorAll('.juz-item').forEach(btn => {
      btn.addEventListener('click', () => goToPage(parseInt(btn.dataset.page,10), true));
    });
  }

  function renderPageGrid() {
    // Show quick buttons (every 10 printed pages) to avoid huge DOM
    const frag = document.createDocumentFragment();
    const total = printedTotal();
    const makeBtn = (p, label) => {
      const b = document.createElement('button');
      b.textContent = label || String(p);
      b.dataset.page = String(p);
      b.addEventListener('click', () => goToPrintedPage(p, true));
      return b;
    };
    frag.appendChild(makeBtn(1, '1'));
    for (let p = 10; p <= total; p += 10) frag.appendChild(makeBtn(p));
    if (total % 10 !== 0) frag.appendChild(makeBtn(total, String(total)));
    els.pageGrid.innerHTML = '';
    els.pageGrid.appendChild(frag);
  }

  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const panel = document.getElementById(btn.dataset.tab);
        if (panel) panel.classList.add('active');
      });
    });
  }

  // ---------- PWA install prompt ----------
  function setupInstallPrompt() {
    const btn = $('btnInstall');
    const hint = $('iosInstallHint');
    let deferred = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferred = e;
      if (btn) btn.hidden = false;
    });

    if (btn) {
      btn.addEventListener('click', async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (_) {}
        deferred = null;
        btn.hidden = true;
        closeSettings();
      });
    }

    window.addEventListener('appinstalled', () => {
      deferred = null;
      if (btn) btn.hidden = true;
    });

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (isIOS && !standalone && hint) hint.hidden = false;
  }

  // ---------- Events ----------
  function bindEvents() {
    // Manual interaction means the user is scrolling: let the observer track pages again.
    ['wheel', 'touchstart', 'mousedown'].forEach(ev => {
      window.addEventListener(ev, () => {
        state.navSuppress = false;
        clearTimeout(state.navSuppressTimer);
      }, { passive: true });
    });

    els.btnPrev.addEventListener('click', () => goToPage(state.currentPage - 1, true));
    els.btnNext.addEventListener('click', () => goToPage(state.currentPage + 1, true));

    els.btnGo.addEventListener('click', () => goToPrintedPage(els.pageInput.value, true));
    els.pageInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') goToPrintedPage(els.pageInput.value, true); });
    els.pageInput.addEventListener('change', () => goToPrintedPage(els.pageInput.value, true));

    els.btnDrawerGo.addEventListener('click', () => goToPrintedPage(els.drawerPageInput.value, true));
    els.drawerPageInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') goToPrintedPage(els.drawerPageInput.value, true); });

    els.btnIndex.addEventListener('click', toggleDrawer);
    els.btnCloseDrawer.addEventListener('click', closeDrawer);
    els.drawerOverlay.addEventListener('click', closeDrawer);

    els.btnSettings.addEventListener('click', (e) => { e.stopPropagation(); toggleSettings(); });
    document.addEventListener('click', (e) => {
      if (state.settingsOpen && !els.settingsMenu.contains(e.target) && e.target !== els.btnSettings) closeSettings();
    });

    document.querySelectorAll('[data-theme]').forEach(btn => {
      btn.addEventListener('click', () => { applyTheme(btn.dataset.theme); closeSettings(); });
    });

    setupInstallPrompt();

    els.btnModeSingle.addEventListener('click', () => { applyMode('single', { user: true }); closeSettings(); });
    els.btnModeContinuous.addEventListener('click', () => { applyMode('continuous', { user: true }); closeSettings(); });

    const zoomIn = () => applyZoom(state.zoom + 0.1);
    const zoomOut = () => applyZoom(state.zoom - 0.1);
    els.btnZoomIn.addEventListener('click', zoomIn);
    els.btnZoomOut.addEventListener('click', zoomOut);
    els.btnZoomInM.addEventListener('click', zoomIn);
    els.btnZoomOutM.addEventListener('click', zoomOut);

    els.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{});
      else document.exitFullscreen().catch(()=>{});
    });

    els.indexSearch.addEventListener('input', (e) => renderSurahList(e.target.value));

    window.addEventListener('hashchange', () => {
      const p = getPageFromHash();
      if (p) {
        const img = toImage(clamp(p, 1, printedTotal()));
        if (img !== state.currentPage) setCurrentPage(img, { scroll: true, preload: true, syncInput: true });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
      state.navSuppress = false;
      clearTimeout(state.navSuppressTimer);
      if (e.key === 'ArrowLeft') { goToPage(state.currentPage + 1, true); } // RTL: left = next visually
      else if (e.key === 'ArrowRight') { goToPage(state.currentPage - 1, true); }
      else if (e.key === 'Home') { goToPage(1, true); }
      else if (e.key === 'End') { goToPage(state.totalPages, true); }
      else if (e.key === 'Escape') { closeDrawer(); closeSettings(); }
    });

    // touch swipe (simple)
    let touchX = null, touchY = null;
    els.readerViewport.addEventListener('touchstart', (e) => {
      if (e.changedTouches.length !== 1) return;
      touchX = e.changedTouches[0].clientX;
      touchY = e.changedTouches[0].clientY;
    }, { passive: true });
    els.readerViewport.addEventListener('touchend', (e) => {
      if (touchX == null || touchY == null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      touchX = touchY = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      if (state.mode === 'single') {
        if (dx < 0) goToPage(state.currentPage + 1, true); // swipe left => next
        else goToPage(state.currentPage - 1, true);
      }
    }, { passive: true });

    window.addEventListener('scroll', () => {
      els.btnScrollTop.classList.toggle('hidden', window.scrollY < 600);
    }, { passive: true });
    els.btnScrollTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
  // ---------- Data loading ----------
  async function loadJSON(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
    return res.json();
  }

  function showResumeIfNeeded() {
    const prefs = loadPrefs();
    const hashPage = getPageFromHash();
    if (hashPage) return; // URL takes precedence
    if (prefs && prefs.lastPage && prefs.lastPage > 1 && prefs.lastPage <= state.totalPages) {
      els.resumePageLabel.textContent = `صفحة ${toPrinted(prefs.lastPage)}`;
      els.resumeBanner.classList.remove('hidden');
      els.btnResume.onclick = () => { els.resumeBanner.classList.add('hidden'); goToPage(prefs.lastPage, true); };
      els.btnDismissResume.onclick = () => { els.resumeBanner.classList.add('hidden'); setCurrentPage(1, { scroll: false, preload: true }); };
    }
  }

  async function init() {
    try {
      showLoading('جاري تحميل المصحف...');
      setStatus('جاري تحميل البيانات...');
      const [pages, surahs, juz] = await Promise.all([
        loadJSON('data/pages.json'),
        loadJSON('data/surahs.json'),
        loadJSON('data/juz.json').catch(() => [])
      ]);
      state.pages = pages;
      state.surahs = surahs;
      state.juz = (juz && juz.length) ? juz : [];
      state.totalPages = pages.length;

      const pt = printedTotal();
      els.totalPageBadge.textContent = String(pt);
      els.pageTotal.textContent = `/ ${pt}`;
      els.pageInput.max = String(pt);
      els.drawerPageInput.max = String(pt);
      els.drawerTotal.textContent = String(pt);

      // prefs
      const prefs = loadPrefs();
      if (prefs) {
        if (prefs.theme) applyTheme(prefs.theme);
        if (prefs.zoom) applyZoom(prefs.zoom);
        if (prefs.mode && prefs.modeExplicit) state.mode = prefs.mode;
      } else {
        applyTheme('light');
        applyZoom(1);
      }

      renderAllShells();
      renderSurahList();
      renderJuzList();
      renderPageGrid();
      setupTabs();
      bindEvents();
      setupLazyLoader();

      // start page (hash holds the printed page number, e.g. #page=1 = Al-Fatihah)
      const hashPage = getPageFromHash();
      const startPage = (hashPage && hashPage >= 1 && hashPage <= pt)
        ? toImage(hashPage)
        : toImage(1);

      setCurrentPage(startPage, { scroll: false, preload: true, syncInput: true });
      applyMode(state.mode, { scroll: false });
      observeCurrentPage();
      if (state.mode === 'continuous' && startPage > FIRST_IMAGE_PAGE) {
        scrollToPage(startPage, 'auto');
        requestAnimationFrame(() => requestAnimationFrame(() => scrollToPage(startPage, 'auto')));
        setTimeout(() => scrollToPage(startPage, 'auto'), 350);
      } else {
        window.scrollTo(0, 0);
      }

      if (!hashPage) showResumeIfNeeded();

      // preload first pages
      preloadAround(startPage, 3);
      setStatus(`جاهز • ${pt} صفحة`);
      // Hide the loading overlay only once the first page is actually visible.
      waitForPageImage(startPage, 12000).then(() => hideLoading());

      // register SW
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    } catch (err) {
      console.error(err);
      hideLoading();
      setStatus('تعذر تحميل البيانات');
      els.pagesContainer.innerHTML = `<div class="pad muted">حدث خطأ أثناء تحميل التطبيق. تأكد من وجود ملفات data/ ثم أعد المحاولة.<br><small>${String(err.message || err)}</small></div>`;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
