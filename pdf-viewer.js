/*!
 * OzPdf — عارض PDF مدمج للمنصة
 * - يعتمد على PDF.js (يُحمَّل عند أول استخدام من cdnjs بإصدار مثبّت)
 * - يستخدم أصناف .pv-* الموجودة في pv.css + أصناف الهيدر في pdf-viewer.css
 * - Router: يفتح العارض داخل نفس الصفحة/التاب عبر History API (?pdf=...&p=3)
 *
 * الاستخدام:
 *   OzPdf.Router.init({ host: '#view' });          // تفعيل التوجيه + اعتراض روابط .pdf
 *   OzPdf.Router.open('/files/exam.pdf', {title:'نماذج امتحانات الفيزياء'});
 *   OzPdf.mount(el, { url, title });                // أو تركيبه يدوياً في عنصر
 */
(function (global) {
  'use strict';

  const BASE = global.OZ_PDFJS_BASE || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

  /* ---------- أدوات صغيرة ---------- */
  const ICON = {
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    exit: '<path d="M3 8h3a2 2 0 0 0 2-2V3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M21 16h-3a2 2 0 0 0-2 2v3"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    cr: '<path d="M9 6l6 6-6 6"/>',
    cl: '<path d="M15 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    thumbs: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    dots: '<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/>',
    back: '<path d="M9 6l6 6-6 6"/>'
  };
  const ic = (n) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';

  function safeUrl(u) {
    try {
      const x = new URL(u, location.href);
      return /^https?:$/.test(x.protocol) ? x : null;
    } catch (e) { return null; }
  }
  // روابط Google Drive لا تسمح بقراءتها عبر PDF.js (CORS) → نعرضها بعارض Drive داخل نفس الإطار
  function driveId(u) {
    const m = String(u || '').match(/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/i);
    return m ? m[1] : '';
  }
  function nameFromUrl(u) {
    try {
      const seg = decodeURIComponent(new URL(u, location.href).pathname.split('/').pop() || '');
      return seg.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim() || 'مستند PDF';
    } catch (e) { return 'مستند PDF'; }
  }
  function fmtSize(b) {
    if (!b) return '';
    if (b < 1024) return b + ' بايت';
    if (b < 1048576) return Math.round(b / 1024) + ' ك.ب';
    return (b / 1048576).toFixed(1).replace(/\.0$/, '') + ' م.ب';
  }
  function fmtPages(n) {
    if (n === 1) return 'صفحة واحدة';
    if (n === 2) return 'صفحتان';
    return n + (n >= 3 && n <= 10 ? ' صفحات' : ' صفحة');
  }

  /* ---------- تحميل PDF.js ---------- */
  let libP = null;
  function loadLib() {
    if (libP) return libP;
    libP = new Promise((res, rej) => {
      const done = () => {
        const lib = global.pdfjsLib;
        if (!lib) return rej(new Error('pdfjs'));
        try {
          // worker عبر Blob لتفادي مشاكل الـ cross-origin
          const blob = new Blob(['importScripts("' + BASE + 'pdf.worker.min.js");'], { type: 'text/javascript' });
          lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
        } catch (e) { lib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js'; }
        res(lib);
      };
      if (global.pdfjsLib) return done();
      const s = document.createElement('script');
      s.src = BASE + 'pdf.min.js';
      s.async = true;
      s.onload = done;
      s.onerror = () => { libP = null; rej(new Error('pdfjs-load')); };
      document.head.appendChild(s);
    });
    return libP;
  }

  /* ---------- المكوّن ---------- */
  class OzPdf {
    constructor(host, o) {
      this.host = host;
      this.o = o || {};
      this.url = this.o.url;
      this.abs = new URL(this.url, location.href).href;
      this.drive = driveId(this.abs);
      this.title = this.o.title || nameFromUrl(this.url);
      this.ac = new AbortController();
      this.zoom = 'fit';
      this.scale = 1;
      this.gen = 0;
      this.pgs = [];
      this.sizes = [];
      this.cur = 1;
      this.n = 0;
      this.query = '';
      this.matches = [];
      this.mi = -1;
      this.sq = 0;
      this.dead = false;
      this.rtl = getComputedStyle(host).direction === 'rtl';
      this.build();
      this.load();
    }

    on(el, ev, fn, opt) {
      el.addEventListener(ev, fn, Object.assign({ signal: this.ac.signal }, opt || {}));
    }
    q(k) { return this.root.querySelector('[data-r="' + k + '"]'); }

    build() {
      const prev = this.rtl ? 'cr' : 'cl';
      const next = this.rtl ? 'cl' : 'cr';
      const root = document.createElement('section');
      root.className = 'pvw';
      if (this.o.color) root.style.setProperty('--c', this.o.color);
      root.innerHTML =
        '<header class="pvh">' +
          '<div class="pvh-id">' +
            '<span class="pvh-ic">' + ic('file') + '<b>PDF</b></span>' +
            '<div class="pvh-t"><h2 class="pvh-name" data-r="title"></h2>' +
              '<ul class="pvh-tags"><li data-r="stag" hidden></li><li data-r="ptag" hidden></li></ul></div>' +
          '</div>' +
          '<div class="pvh-acts">' +
            '<button type="button" class="pvh-b" data-r="fs">' + ic('full') + '<span class="l">قراءة بملء الشاشة</span><span class="s">ملء الشاشة</span></button>' +
            '<a class="pvh-b" data-r="dl" download>' + ic('dl') + '<span class="l">تحميل</span><span class="s">تحميل</span></a>' +
            '<a class="pvh-b" data-r="nt" target="_blank" rel="noopener noreferrer">' + ic('ext') + '<span class="l">فتح في تاب جديدة</span><span class="s">تاب جديدة</span></a>' +
          '</div>' +
        '</header>' +
        '<div class="pv" data-r="pv">' +
          '<div class="pv-bar">' +
            '<div class="pv-g pv-g-tools">' +
              '<button type="button" class="pv-b pv-js" data-r="thumbs" aria-label="المصغّرات" aria-pressed="false" title="المصغّرات">' + ic('thumbs') + '</button>' +
              '<button type="button" class="pv-b pv-js" data-r="find" aria-label="بحث في المستند" aria-pressed="false" title="بحث (Ctrl+F)">' + ic('search') + '</button>' +
              '<div class="pv-g pv-g-nav pv-js">' +
                '<button type="button" class="pv-b" data-r="prev" aria-label="الصفحة السابقة" title="السابقة">' + ic(prev) + '</button>' +
                '<label class="pv-pgbox"><input type="text" inputmode="numeric" data-r="pg" value="1" aria-label="رقم الصفحة"><span class="pv-pg-w">من</span><b data-r="tot">–</b></label>' +
                '<button type="button" class="pv-b" data-r="next" aria-label="الصفحة التالية" title="التالية">' + ic(next) + '</button>' +
              '</div>' +
              '<div class="pv-g pv-js">' +
                '<button type="button" class="pv-b" data-r="zo" aria-label="تصغير" title="تصغير">' + ic('minus') + '</button>' +
                '<select class="pv-zoom" data-r="zoom" aria-label="نسبة التكبير"></select>' +
                '<button type="button" class="pv-b" data-r="zi" aria-label="تكبير" title="تكبير">' + ic('plus') + '</button>' +
              '</div>' +
              '<span class="pv-from">' + ic('file') + '<span data-r="from"></span></span>' +
            '</div>' +
            '<div class="pv-g pv-g-end">' +
              '<a class="pv-tb" data-r="tb" target="_blank" rel="noopener noreferrer">' + ic('ext') + '<span>فتح في تاب</span></a>' +
              '<button type="button" class="pv-b" data-r="fsx" aria-label="إنهاء ملء الشاشة" title="إنهاء ملء الشاشة" hidden>' + ic('exit') + '</button>' +
              '<div class="pv-more pv-js">' +
                '<button type="button" class="pv-b" data-r="more" aria-label="المزيد" aria-haspopup="true" aria-expanded="false">' + ic('dots') + '</button>' +
                '<div class="pv-menu" data-r="menu" hidden>' +
                  '<button type="button" class="pv-mi" data-r="fitbtn">' + ic('full') + 'ملاءمة عرض الصفحة</button>' +
                  '<button type="button" class="pv-mi" data-r="night" aria-pressed="false">' + ic('moon') + 'الوضع الليلي للصفحات</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pv-find" data-r="findbar" hidden>' +
            '<input type="search" data-r="fq" placeholder="ابحث في المستند…" aria-label="بحث">' +
            '<span class="pv-count" data-r="fc"></span>' +
            '<button type="button" class="pv-b" data-r="fp" aria-label="النتيجة السابقة">' + ic('up') + '</button>' +
            '<button type="button" class="pv-b" data-r="fn" aria-label="النتيجة التالية">' + ic('down') + '</button>' +
            '<button type="button" class="pv-b" data-r="fx" aria-label="إغلاق البحث">' + ic('x') + '</button>' +
          '</div>' +
          '<div class="pv-body">' +
            '<aside class="pv-side" data-r="side" hidden aria-label="المصغّرات"></aside>' +
            '<div class="pv-pages" data-r="pages" tabindex="0" role="document" aria-label="صفحات المستند"><div class="pv-doc" data-r="doc"></div></div>' +
            '<div class="pv-state" data-r="state">' +
              '<div class="pv-sk"><i class="h"></i><i></i><i></i><i class="s"></i><i></i><i></i><i class="s"></i></div>' +
              '<div class="pv-msg"><b data-r="msg">جارٍ تحميل الملف…</b><span class="pv-prog"><i data-r="prog"></i></span></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      this.root = root;
      this.host.appendChild(root);

      this.pv = this.q('pv');
      this.pagesEl = this.q('pages');
      this.docEl = this.q('doc');
      this.stateEl = this.q('state');

      this.q('title').textContent = this.title;
      const host = new URL(this.abs).hostname;
      this.q('from').textContent = host;
      for (const k of ['dl', 'nt', 'tb']) this.q(k).href = this.abs;
      if (this.drive) this.q('dl').href = 'https://drive.google.com/uc?export=download&id=' + this.drive;

      // قائمة الزوم
      const sel = this.q('zoom');
      sel.innerHTML = '<option value="fit">100%</option>' +
        ZOOMS.map((z) => '<option value="' + z + '">' + Math.round(z * 100) + '%</option>').join('');

      this.bind();
    }

    bind() {
      const q = (k) => this.q(k);
      this.on(q('fs'), 'click', () => this.toggleFS());
      this.on(q('fsx'), 'click', () => this.toggleFS());
      this.on(q('dl'), 'click', (e) => this.download(e));
      this.on(q('prev'), 'click', () => this.goTo(this.cur - 1));
      this.on(q('next'), 'click', () => this.goTo(this.cur + 1));
      const pg = q('pg');
      this.on(pg, 'focus', () => pg.select());
      this.on(pg, 'keydown', (e) => { if (e.key === 'Enter') { this.goTo(parseInt(pg.value.replace(/[^\d]/g, ''), 10) || this.cur); pg.blur(); } });
      this.on(pg, 'change', () => this.goTo(parseInt(pg.value.replace(/[^\d]/g, ''), 10) || this.cur));
      this.on(q('zi'), 'click', () => this.stepZoom(1));
      this.on(q('zo'), 'click', () => this.stepZoom(-1));
      this.on(q('zoom'), 'change', (e) => this.setZoom(e.target.value === 'fit' ? 'fit' : parseFloat(e.target.value)));
      this.on(q('thumbs'), 'click', () => this.toggleSide());
      this.on(q('find'), 'click', () => this.toggleFind());
      this.on(q('fx'), 'click', () => this.toggleFind(false));
      this.on(q('fn'), 'click', () => this.goMatch(this.mi + 1));
      this.on(q('fp'), 'click', () => this.goMatch(this.mi - 1));
      let t;
      this.on(q('fq'), 'input', (e) => { clearTimeout(t); t = setTimeout(() => this.search(e.target.value), 250); });
      this.on(q('fq'), 'keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); this.goMatch(this.mi + (e.shiftKey ? -1 : 1)); }
      });
      // القائمة
      const more = q('more'), menu = q('menu');
      this.on(more, 'click', (e) => {
        e.stopPropagation();
        const open = menu.hidden;
        menu.hidden = !open;
        more.setAttribute('aria-expanded', String(open));
      });
      this.on(document, 'click', (e) => {
        if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; more.setAttribute('aria-expanded', 'false'); }
      });
      this.on(q('night'), 'click', (e) => {
        const on = this.pv.classList.toggle('pv-night');
        e.currentTarget.setAttribute('aria-pressed', String(on));
      });
      this.on(q('fitbtn'), 'click', () => { this.setZoom('fit'); menu.hidden = true; });

      // سكرول / تغيّر الحجم / لوحة المفاتيح
      let raf = 0;
      this.on(this.pagesEl, 'scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; this.updateCur(); }); }, { passive: true });
      this.on(this.pagesEl, 'wheel', (e) => {
        if (e.ctrlKey && this.pdf) { e.preventDefault(); this.stepZoom(e.deltaY < 0 ? 1 : -1); }
      }, { passive: false });
      this.on(this.pv, 'keydown', (e) => {
        const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && this.pdf) { e.preventDefault(); this.toggleFind(true); }
        else if (e.key === 'Escape') {
          if (!this.q('findbar').hidden) this.toggleFind(false);
          else if (this.pv.classList.contains('pv-max')) this.maxFallback(false);
        } else if (!typing && this.pdf) {
          if (e.key === '+' || e.key === '=') this.stepZoom(1);
          else if (e.key === '-') this.stepZoom(-1);
          else if (e.key === 'Home') { e.preventDefault(); this.goTo(1); }
          else if (e.key === 'End') { e.preventDefault(); this.goTo(this.n); }
        }
      });
      let lastW = 0, rt;
      this.ro = new ResizeObserver(() => {
        const w = this.pagesEl.clientWidth;
        if (!this.pdf || Math.abs(w - lastW) < 3) { lastW = w; return; }
        lastW = w;
        clearTimeout(rt);
        rt = setTimeout(() => { if (this.zoom === 'fit') this.layout(); }, 120);
      });
      this.ro.observe(this.pagesEl);
      const fsch = () => this.syncFS();
      this.on(document, 'fullscreenchange', fsch);
      this.on(document, 'webkitfullscreenchange', fsch);
    }

    /* ---------- التحميل ---------- */
    setState(msg, prog) {
      this.stateEl.hidden = false;
      if (msg) this.q('msg').textContent = msg;
      if (prog != null) this.q('prog').style.width = Math.max(6, Math.round(prog * 100)) + '%';
    }

    async load() {
      if (this.drive) { this.fallback(); return; }
      let lib;
      try {
        lib = await loadLib();
        this.lib = lib;
        this.task = lib.getDocument({ url: this.abs });
        this.task.onProgress = (p) => { if (p.total) this.setState(null, p.loaded / p.total); };
        this.pdf = await this.task.promise;
      } catch (e) {
        if (!this.dead) this.fallback();
        return;
      }
      if (this.dead) { this.pdf.destroy(); return; }
      this.n = this.pdf.numPages;
      this.q('tot').textContent = this.n;
      this.q('pg').parentNode.style.setProperty('--ch', Math.max(2, String(this.n).length));
      const tagPages = this.q('ptag');
      tagPages.textContent = fmtPages(this.n);
      tagPages.hidden = false;
      if (this.o.size) this.setSize(this.o.size);
      else this.pdf.getDownloadInfo().then((i) => i && this.setSize(i.length)).catch(() => {});

      const first = await this.pdf.getPage(1);
      const vp = first.getViewport({ scale: 1 });
      for (let i = 0; i < this.n; i++) this.sizes[i] = { w: vp.width, h: vp.height };
      this.initPages();
      this.stateEl.hidden = true;
      this.layout();
      this.updateCur();
      this.initResume();
      if (this.o.page > 1) requestAnimationFrame(() => this.goTo(this.o.page, true));
    }

    setSize(b) {
      const el = this.q('stag');
      el.textContent = fmtSize(b);
      el.hidden = !b;
    }

    fallback() {
      // تعذّر PDF.js (غالباً CORS) → نعرض عارض المتصفح داخل نفس الإطار
      this.pv.classList.add('pv-is-frame');
      this.docEl.innerHTML = '';
      const f = document.createElement('iframe');
      f.className = 'pv-iframe';
      f.title = this.title;
      f.src = this.drive ? 'https://drive.google.com/file/d/' + this.drive + '/preview' : this.abs;
      this.docEl.appendChild(f);
      this.stateEl.hidden = true;
    }

    /* ---------- الصفحات ---------- */
    initPages() {
      this.docEl.innerHTML = '';
      this.pgs = [];
      for (let i = 0; i < this.n; i++) {
        const el = document.createElement('div');
        el.className = 'pv-pg';
        el.dataset.n = i + 1;
        el.dataset.i = i;
        this.docEl.appendChild(el);
        this.pgs.push({ el, done: 0, busy: false, task: null, divs: null });
      }
      this.io = new IntersectionObserver((es) => {
        for (const e of es) {
          const i = +e.target.dataset.i;
          if (e.isIntersecting) this.renderPage(i); else this.release(i);
        }
      }, { root: this.pagesEl, rootMargin: '120% 0px' });
    }

    layout() {
      if (!this.pgs.length) return;
      const pe = this.pagesEl;
      const ratio = pe.scrollHeight > pe.clientHeight ? pe.scrollTop / pe.scrollHeight : 0;
      const avail = (pe.clientWidth || 360) - (innerWidth < 640 ? 16 : 24);
      this.scale = this.zoom === 'fit' ? Math.max(0.25, Math.min(1.6, avail / this.sizes[0].w)) : this.zoom;
      this.gen++;
      this.io.disconnect();
      this.pgs.forEach((p, i) => {
        if (p.task) { try { p.task.cancel(); } catch (e) {} }
        this.clearPage(i);
        p.done = 0;
        p.busy = false;
        const s = this.sizes[i];
        p.el.style.width = Math.round(s.w * this.scale) + 'px';
        p.el.style.height = Math.round(s.h * this.scale) + 'px';
      });
      this.pgs.forEach((p) => this.io.observe(p.el));
      this.syncZoomUI();
      pe.scrollTop = ratio * pe.scrollHeight;
    }

    clearPage(i) {
      const p = this.pgs[i];
      p.el.querySelectorAll('canvas,.pv-text').forEach((n) => n.remove());
      p.divs = null;
    }
    release(i) {
      const p = this.pgs[i];
      if (!p || !p.done) return;
      if (p.task) { try { p.task.cancel(); } catch (e) {} }
      this.clearPage(i);
      p.done = 0;
    }

    async renderPage(i) {
      const p = this.pgs[i];
      if (!p || p.busy || p.done === this.scale) return;
      p.busy = true;
      const gen = this.gen, scale = this.scale;
      try {
        const page = await this.pdf.getPage(i + 1);
        if (gen !== this.gen) return;
        const v1 = page.getViewport({ scale: 1 });
        const s = this.sizes[i];
        if (Math.abs(v1.width - s.w) > 1 || Math.abs(v1.height - s.h) > 1) { s.w = v1.width; s.h = v1.height; }
        const vp = page.getViewport({ scale });
        p.el.style.width = Math.round(vp.width) + 'px';
        p.el.style.height = Math.round(vp.height) + 'px';
        let dpr = Math.min(2.5, global.devicePixelRatio || 1);
        dpr = Math.min(dpr, Math.sqrt(16e6 / (vp.width * vp.height)));
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width * dpr);
        canvas.height = Math.floor(vp.height * dpr);
        const ctx = canvas.getContext('2d', { alpha: false });
        p.task = page.render({ canvasContext: ctx, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
        await p.task.promise;
        if (gen !== this.gen) return;
        this.clearPage(i);
        p.el.appendChild(canvas);
        const tl = document.createElement('div');
        tl.className = 'pv-text';
        tl.style.setProperty('--scale-factor', vp.scale);
        p.el.appendChild(tl);
        const tc = await page.getTextContent();
        if (gen !== this.gen) return;
        const divs = [];
        await this.lib.renderTextLayer({ textContentSource: tc, container: tl, viewport: vp, textDivs: divs }).promise;
        p.divs = divs;
        p.done = scale;
        if (this.query) this.markPage(i);
      } catch (e) {
        /* RenderingCancelledException وغيرها: نتجاهل */
      } finally {
        p.busy = false;
        if (gen === this.gen && p.done !== this.scale && !this.dead) {
          const r = p.el.getBoundingClientRect(), pr = this.pagesEl.getBoundingClientRect();
          if (r.bottom > pr.top - pr.height && r.top < pr.bottom + pr.height) this.renderPage(i);
        }
      }
    }

    /* ---------- التنقل ---------- */
    updateCur() {
      if (!this.pgs.length) return;
      const mid = this.pagesEl.scrollTop + this.pagesEl.clientHeight * 0.35;
      let c = 0;
      for (let i = 0; i < this.pgs.length; i++) { if (this.pgs[i].el.offsetTop <= mid) c = i; else break; }
      const n = c + 1;
      if (n === this.cur && this.q('pg').dataset.init) return;
      this.cur = n;
      this.q('pg').dataset.init = '1';
      const inp = this.q('pg');
      if (document.activeElement !== inp) inp.value = n;
      this.q('prev').disabled = n <= 1;
      this.q('next').disabled = n >= this.n;
      this.root.querySelectorAll('.pv-th').forEach((b) => {
        if (+b.dataset.n === n) { b.setAttribute('aria-current', 'page'); if (!this.q('side').hidden) b.scrollIntoView({ block: 'nearest' }); }
        else b.removeAttribute('aria-current');
      });
      clearTimeout(this.pt);
      this.pt = setTimeout(() => {
        try { localStorage.setItem('ozpdf:' + this.abs, String(this.cur)); } catch (e) {}
        if (this.o.onPage) this.o.onPage(this.cur);
      }, 400);
    }

    goTo(n, instant) {
      n = Math.max(1, Math.min(this.n, n | 0));
      const p = this.pgs[n - 1];
      if (!p) return;
      this.pagesEl.scrollTo({ top: p.el.offsetTop - 8, behavior: instant ? 'auto' : 'smooth' });
      this.q('pg').value = n;
    }

    /* ---------- الزوم ---------- */
    stepZoom(dir) {
      const cur = this.scale;
      let next;
      if (dir > 0) next = ZOOMS.find((z) => z > cur + 0.01) || ZOOMS[ZOOMS.length - 1];
      else next = [...ZOOMS].reverse().find((z) => z < cur - 0.01) || ZOOMS[0];
      this.setZoom(next);
    }
    setZoom(z) {
      if (!this.pdf) return;
      this.zoom = z;
      this.layout();
    }
    syncZoomUI() {
      const sel = this.q('zoom');
      const pct = Math.round(this.scale * 100) + '%';
      sel.options[0].textContent = pct;
      sel.value = this.zoom === 'fit' ? 'fit' : String(this.zoom);
      this.q('zi').disabled = this.scale >= ZOOMS[ZOOMS.length - 1] - 0.01;
      this.q('zo').disabled = this.scale <= ZOOMS[0] + 0.01;
    }

    /* ---------- المصغّرات ---------- */
    toggleSide() {
      const side = this.q('side');
      side.hidden = !side.hidden;
      this.q('thumbs').setAttribute('aria-pressed', String(!side.hidden));
      if (!side.hidden && !this.thumbsBuilt) this.buildThumbs();
    }
    buildThumbs() {
      this.thumbsBuilt = true;
      const side = this.q('side');
      const io = new IntersectionObserver((es) => {
        for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); this.renderThumb(e.target); }
      }, { root: side, rootMargin: '200px 0px' });
      this.tio = io;
      for (let i = 1; i <= this.n; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pv-th';
        b.dataset.n = i;
        b.setAttribute('aria-label', 'الانتقال إلى صفحة ' + i);
        const c = document.createElement('span');
        c.className = 'pv-th-c';
        const s = this.sizes[i - 1];
        c.style.aspectRatio = s.w + '/' + s.h;
        b.appendChild(c);
        b.appendChild(document.createTextNode(String(i)));
        if (i === this.cur) b.setAttribute('aria-current', 'page');
        this.on(b, 'click', () => { this.goTo(i); });
        side.appendChild(b);
        io.observe(b);
      }
    }
    async renderThumb(b) {
      try {
        const page = await this.pdf.getPage(+b.dataset.n);
        const v1 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 104 / v1.width });
        const dpr = Math.min(2, global.devicePixelRatio || 1);
        const cv = document.createElement('canvas');
        cv.width = Math.floor(vp.width * dpr);
        cv.height = Math.floor(vp.height * dpr);
        await page.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
        b.querySelector('.pv-th-c').appendChild(cv);
      } catch (e) {}
    }

    /* ---------- البحث ---------- */
    toggleFind(force) {
      const bar = this.q('findbar');
      const open = force == null ? bar.hidden : force;
      bar.hidden = !open;
      this.q('find').setAttribute('aria-pressed', String(open));
      if (open) { this.q('fq').focus(); this.q('fq').select(); }
      else { this.query = ''; this.q('fq').value = ''; this.q('fc').textContent = ''; this.matches = []; this.mi = -1; this.sq++; this.clearMarks(); }
    }
    async ensureText() {
      if (this.texts) return this.texts;
      const out = [];
      for (let i = 1; i <= this.n; i++) {
        const pg = await this.pdf.getPage(i);
        const tc = await pg.getTextContent();
        out.push(tc.items.filter((x) => typeof x.str === 'string').map((x) => x.str));
        if (this.dead) return null;
      }
      this.texts = out;
      return out;
    }
    async search(val) {
      const qv = val.trim();
      const my = ++this.sq;
      this.query = qv;
      this.matches = [];
      this.mi = -1;
      if (!qv) { this.q('fc').textContent = ''; this.clearMarks(); return; }
      this.q('fc').textContent = 'جارٍ البحث…';
      const texts = await this.ensureText();
      if (!texts || my !== this.sq) return;
      const ql = qv.toLowerCase();
      texts.forEach((items, p) => {
        let k = 0;
        items.forEach((s) => {
          const sl = s.toLowerCase();
          let from = 0, ix;
          while ((ix = sl.indexOf(ql, from)) > -1) { this.matches.push({ p, k: k++ }); from = ix + ql.length; }
        });
      });
      this.pgs.forEach((p, i) => { if (p.divs) this.markPage(i); });
      if (this.matches.length) this.goMatch(0);
      else this.q('fc').textContent = 'لا نتائج';
    }
    goMatch(idx) {
      const m = this.matches;
      if (!m.length) return;
      this.mi = (idx + m.length) % m.length;
      this.q('fc').textContent = (this.mi + 1) + ' / ' + m.length;
      const t = m[this.mi];
      if (this.pgs[t.p].divs) this.applySel(t.p);
      else this.goTo(t.p + 1);
    }
    markPage(i) {
      const p = this.pgs[i];
      if (!p.divs) return;
      const ql = this.query.toLowerCase();
      p.divs.forEach((d) => {
        if (d.dataset.t === undefined) d.dataset.t = d.textContent;
        const s = d.dataset.t, sl = s.toLowerCase();
        if (!ql || !sl.includes(ql)) {
          if (d.dataset.m) { d.textContent = s; delete d.dataset.m; }
          return;
        }
        d.textContent = '';
        let from = 0, ix;
        while ((ix = sl.indexOf(ql, from)) > -1) {
          if (ix > from) d.append(s.slice(from, ix));
          const h = document.createElement('span');
          h.className = 'pv-hl';
          h.textContent = s.slice(ix, ix + ql.length);
          d.append(h);
          from = ix + ql.length;
        }
        if (from < s.length) d.append(s.slice(from));
        d.dataset.m = '1';
      });
      this.applySel(i);
    }
    applySel(i) {
      const t = this.matches[this.mi];
      if (!t || t.p !== i) return;
      const p = this.pgs[i];
      p.el.querySelectorAll('.pv-hl.sel').forEach((n) => n.classList.remove('sel'));
      const h = p.el.querySelectorAll('.pv-hl')[t.k];
      if (!h) return;
      h.classList.add('sel');
      const r = h.getBoundingClientRect(), pr = this.pagesEl.getBoundingClientRect();
      if (r.top < pr.top + 20 || r.bottom > pr.bottom - 20) this.pagesEl.scrollTop += r.top - pr.top - pr.height / 2;
    }
    clearMarks() {
      this.pgs.forEach((p, i) => { if (p.divs) this.markPage(i); });
    }

    /* ---------- متابعة القراءة ---------- */
    initResume() {
      if (this.o.page > 1) return;
      let saved = 0;
      try { saved = parseInt(localStorage.getItem('ozpdf:' + this.abs), 10) || 0; } catch (e) {}
      if (saved < 2 || saved > this.n) return;
      const box = document.createElement('div');
      box.className = 'pv-resume';
      box.innerHTML = '<button type="button" class="pv-res-go"></button><button type="button" class="pv-res-x" aria-label="إخفاء">' + ic('x') + '</button>';
      box.querySelector('.pv-res-go').textContent = 'متابعة من صفحة ' + saved;
      this.on(box.querySelector('.pv-res-go'), 'click', () => { this.goTo(saved); box.remove(); });
      this.on(box.querySelector('.pv-res-x'), 'click', () => box.remove());
      this.pv.querySelector('.pv-body').appendChild(box);
      setTimeout(() => box.remove(), 9000);
    }

    /* ---------- ملء الشاشة / تحميل ---------- */
    isFS() {
      return document.fullscreenElement === this.pv || document.webkitFullscreenElement === this.pv || this.pv.classList.contains('pv-max');
    }
    toggleFS() {
      const pv = this.pv;
      if (this.isFS()) {
        if (pv.classList.contains('pv-max')) this.maxFallback(false);
        else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      const req = pv.requestFullscreen || pv.webkitRequestFullscreen;
      if (req) {
        const r = req.call(pv);
        if (r && r.catch) r.catch(() => this.maxFallback(true));
      } else this.maxFallback(true); // iPhone وما شابه
    }
    maxFallback(on) {
      this.pv.classList.toggle('pv-max', on);
      document.documentElement.classList.toggle('pv-lock', on);
      this.syncFS();
    }
    syncFS() {
      const on = this.isFS();
      this.q('fsx').hidden = !on;
      this.root.querySelector('[data-r="fs"]').setAttribute('aria-pressed', String(on));
      if (this.pdf && this.zoom === 'fit') setTimeout(() => this.layout(), 80);
    }
    fileName() {
      const base = nameFromUrl(this.url).replace(/[\\/:*?"<>|]+/g, ' ').trim();
      return (this.o.title ? this.o.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() : base) + '.pdf';
    }
    async download(e) {
      if (!this.pdf) return; // وضع الإطار: الرابط الأصلي
      e.preventDefault();
      try {
        const data = await this.pdf.getData();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
        a.download = this.fileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      } catch (err) {
        global.open(this.abs, '_blank', 'noopener');
      }
    }

    destroy() {
      this.dead = true;
      clearTimeout(this.pt);
      this.ac.abort();
      if (this.ro) this.ro.disconnect();
      if (this.io) this.io.disconnect();
      if (this.tio) this.tio.disconnect();
      if (this.isFS() && !this.pv.classList.contains('pv-max')) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
      document.documentElement.classList.remove('pv-lock');
      try { if (this.task) this.task.destroy(); } catch (e) {}
      this.root.remove();
    }
  }

  /* ---------- التوجيه (Routing) ---------- */
  const Router = {
    cfg: { host: null, param: 'pdf', intercept: true, color: null },
    inst: null,
    saved: null,
    cur: null,
    pushed: false,
    _init: false,

    init(cfg) {
      Object.assign(this.cfg, cfg || {});
      const h = this.cfg.host;
      this.cfg.host = typeof h === 'string' ? document.querySelector(h) : h;
      if (!this.cfg.host) throw new Error('OzPdf.Router: host not found');
      if (this._init) return;
      this._init = true;
      global.addEventListener('popstate', () => this.sync());
      if (this.cfg.intercept) document.addEventListener('click', (e) => this.onClick(e));
      this.sync();
    },

    read() {
      const sp = new URLSearchParams(location.search);
      const raw = sp.get(this.cfg.param);
      if (!raw || !safeUrl(raw)) return null;
      return { url: raw, title: sp.get('t') || '', page: parseInt(sp.get('p'), 10) || 0 };
    },

    buildUrl(url, meta) {
      const u = new URL(location.href);
      u.searchParams.set(this.cfg.param, url);
      if (meta && meta.title) u.searchParams.set('t', meta.title); else u.searchParams.delete('t');
      if (meta && meta.page > 1) u.searchParams.set('p', meta.page); else u.searchParams.delete('p');
      return u;
    },

    open(url, meta) {
      meta = meta || {};
      if (!safeUrl(url)) return false;
      const u = this.buildUrl(url, meta);
      if (this.cur === url) history.replaceState(history.state, '', u);
      else { history.pushState({ ozpdf: 1 }, '', u); this.pushed = true; }
      this.show(url, meta);
      return true;
    },

    show(url, meta) {
      const host = this.cfg.host;
      if (!this.saved) {
        this.saved = document.createDocumentFragment();
        while (host.firstChild) this.saved.appendChild(host.firstChild);
        this.prevTitle = document.title;
        this.prevScroll = global.scrollY;
      } else if (this.inst) {
        this.inst.destroy();
      }
      this.cur = url;
      const wrap = document.createElement('div');
      wrap.className = 'pvr wrap';
      wrap.innerHTML = '<button type="button" class="pvr-back">' + ic('back') + '<span>رجوع</span></button><div class="pvr-box"></div>';
      wrap.querySelector('.pvr-back').addEventListener('click', () => this.close());
      host.replaceChildren(wrap);
      const title = meta.title || nameFromUrl(url);
      document.title = title + ' — ' + this.prevTitle;
      this.inst = new OzPdf(wrap.querySelector('.pvr-box'), {
        url, title, size: meta.size, color: meta.color || this.cfg.color, page: meta.page || 0,
        onPage: (p) => this.pageChanged(p)
      });
      global.scrollTo(0, 0);
    },

    pageChanged(p) {
      if (!this.cur) return;
      const u = this.buildUrl(this.cur, { title: new URLSearchParams(location.search).get('t') || '', page: p });
      history.replaceState(history.state, '', u);
    },

    closeUi() {
      if (this.inst) this.inst.destroy();
      this.inst = null;
      if (this.saved) this.cfg.host.replaceChildren(this.saved);
      this.saved = null;
      this.cur = null;
      document.title = this.prevTitle || document.title;
      global.scrollTo(0, this.prevScroll || 0);
      document.dispatchEvent(new CustomEvent('ozpdf:close'));
    },

    close() {
      if (!this.cur) return;
      if (this.pushed && history.state && history.state.ozpdf) {
        this.pushed = false;
        history.back(); // popstate → sync → closeUi
      } else {
        const u = new URL(location.href);
        ['t', 'p'].concat(this.cfg.param).forEach((k) => u.searchParams.delete(k));
        history.replaceState(null, '', u);
        this.closeUi();
      }
    },

    sync() {
      const r = this.read();
      if (r) { if (this.cur !== r.url) this.show(r.url, r); }
      else if (this.saved) this.closeUi();
    },

    onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.closest('.pvw') || a.hasAttribute('data-no-pdf') || a.hasAttribute('download')) return;
      const forced = a.hasAttribute('data-pdf');
      let isPdf = forced;
      if (!isPdf) {
        if (a.target === '_blank') return;
        try { isPdf = /\.pdf$/i.test(new URL(a.href, location.href).pathname); } catch (err) {}
      }
      if (!isPdf) return;
      const url = forced && a.getAttribute('data-pdf') ? a.getAttribute('data-pdf') : a.href;
      const title = a.dataset.title || (a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120);
      if (this.open(url, { title, size: +a.dataset.size || 0, color: a.dataset.color || null })) e.preventDefault();
    }
  };

  global.OzPdf = {
    mount: (host, opts) => new OzPdf(host, opts),
    Router
  };
})(window);
