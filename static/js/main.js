/* main.js — BAEMLABS v2 */
(() => {
  const $  = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- smooth scroll ---------- */
  const initSmooth = () => {
    if (!window.Lenis) return;
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1.05, smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    $$('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -90 });
      });
    });
    window.__lenis = lenis;
  };

  /* ---------- island ---------- */
  const initIsland = () => {
    const island = $('#island');
    if (!island) return;
    const onScroll = () => island.classList.toggle('scrolled', window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  };

  /* ---------- GSAP ---------- */
  const initMotion = () => {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .from('.hero-title',            { y: 90, opacity: 0, duration: 1.2 }, 0)
      .from('.hero-sub',              { y: 24, opacity: 0, duration: .8  }, .2)
      .from('.hero-actions > *',      { y: 18, opacity: 0, duration: .6, stagger: .08 }, .35)
      .from('.hero-stats > div',      { y: 20, opacity: 0, duration: .6, stagger: .08 }, .45)
      .from('.float-card',            { scale: .86, opacity: 0, duration: .9, stagger: .08 }, .25);

    gsap.utils.toArray('.float-card').forEach(card => {
      const depth = parseFloat(card.dataset.depth || '0.5');
      gsap.to(card, {
        yPercent: -18 * depth,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.1 }
      });
    });

    if (window.matchMedia('(min-width: 900px)').matches) {
      ScrollTrigger.create({
        trigger: '.about', start: 'top top', end: '+=90%',
        pin: '.about-inner', pinSpacing: true, scrub: true, anticipatePin: 1
      });
    }

    $$('.reveal').forEach(el => {
      gsap.from(el, {
        y: 28, opacity: 0, duration: .8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    $$('.man-item').forEach((el, i) => {
      gsap.from(el, {
        y: 40, opacity: 0, duration: .7, delay: i * .08, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  };

  /* ---------- tabs ---------- */
  const initTabs = () => {
    $$('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        $$('.tab').forEach(t => t.classList.toggle('active', t === tab));
        $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + key));
        if (window.gsap) {
          gsap.fromTo('#panel-' + key,
            { y: 22, opacity: 0 },
            { y: 0, opacity: 1, duration: .55, ease: 'power3.out' });
        }
      });
    });
  };

  /* ---------- chips ---------- */
  const initChips = () => {
    $$('.quality-grid').forEach(grid => {
      grid.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        $$('.chip', grid).forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });
  };

  /* ---------- helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g,
    m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const fmtSize = bytes => {
    if (!bytes) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0, n = bytes;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(n >= 10 ? 0 : 1)} ${units[i]}`;
  };

  const statusProgress = (label, pct, extra = '') => {
    const p = Math.min(Math.max(pct || 0, 0), 100);
    return `<div class="prog-head"><span>${esc(label)}</span><b>${p}%</b></div>
      <div class="prog-track"><span style="width:${p}%"></span></div>
      ${extra ? `<div class="prog-sub">${esc(extra)}</div>` : ''}`;
  };
  const statusError    = msg => `<div class="status-error"><span>ERROR</span><p>${esc(msg)}</p></div>`;
  const statusSkeleton = () => `<div class="skeleton"></div><div class="skeleton short"></div>`;
  const statusDone     = (name, size, tid) => `
    <div class="status-done"><span class="done-dot"></span><div>
      <b>SIAP</b>
      <p>${esc(name || 'file')}${size ? ' · ' + fmtSize(size) : ''}</p>
      <a class="tiny-download" href="/api/file/${tid}">TEKAN JIKA BELUM TERUNDUH</a>
    </div></div>`;

  async function postJSON(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return r.json();
  }

  async function pollTask(tid, box) {
    box.classList.add('show');
    box.innerHTML = statusProgress('MENYIAPKAN', 0);
    const autoDownload = true;

    while (true) {
      let t;
      try {
        t = await (await fetch('/api/progress/' + tid)).json();
      } catch {
        box.innerHTML = statusError('Koneksi ke server terputus.');
        return;
      }
      if (t.status === 'error')     { box.innerHTML = statusError(t.error || 'Gagal memproses file.'); return; }
      if (t.status === 'not_found') { box.innerHTML = statusError('Task tidak ditemukan.'); return; }

      const pct = t.percent || 0;
      const label = t.status === 'processing'  ? 'MEMPROSES'
                  : t.status === 'compressing' ? 'MENGKOMPRES'
                  : 'MENGUNDUH';
      const extra = [
        t.speed ? fmtSize(t.speed) + '/s' : '',
        t.eta   ? 'ETA ' + t.eta + 's' : ''
      ].filter(Boolean).join(' · ');

      box.innerHTML = statusProgress(label, pct, extra);

      if (t.status === 'done') {
        box.innerHTML = statusDone(t.download_name, t.size, tid);
        if (autoDownload) {
          const a = document.createElement('a');
          a.href = '/api/file/' + tid;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        return;
      }
      await new Promise(r => setTimeout(r, 900));
    }
  }

  /* ---------- tool 01 ---------- */
  const initDownloader = () => {
    const btn = $('#dl-start');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const url = $('#dl-url').value.trim();
      const box = $('#dl-status');
      if (!url) {
        box.classList.add('show');
        box.innerHTML = statusError('Tempel link dulu.');
        return;
      }
      const q = $('#dl-quality .chip.active')?.dataset.q || '1080p';
      box.classList.add('show');
      box.innerHTML = statusSkeleton();
      const data = await postJSON('/api/download', { url, quality: q });
      if (data.error) { box.innerHTML = statusError(data.error); return; }
      pollTask(data.task_id, box);
    });
  };

  /* ---------- tool 02 ---------- */
  const initScanner = () => {
    const btn  = $('#scan-start');
    const box  = $('#scan-results');
    if (!btn || !box) return;

    btn.addEventListener('click', async () => {
      const url = $('#scan-url').value.trim();
      if (!url) {
        box.classList.add('show');
        box.innerHTML = statusError('Tempel link halaman dulu.');
        return;
      }
      box.classList.add('show');
      box.innerHTML = statusSkeleton();
      btn.disabled = true;
      try {
        const res = await postJSON('/api/scan', { url });
        if (res.error) { box.innerHTML = statusError(res.error); return; }
        renderScan(res, url);
      } catch (e) {
        box.innerHTML = statusError(e.message);
      } finally {
        btn.disabled = false;
      }
    });

    function renderScan(res, pageUrl) {
      let html = '';
      if (res.title) html += `<div class="scan-title"><span>HASIL</span><h4>${esc(res.title)}</h4></div>`;

      if (res.ytdlp?.length) {
        html += `<p class="mini-label">PILIH RESOLUSI</p><div class="scan-list">`;
        res.ytdlp.forEach(f => {
          html += `<button class="scan-item"
            data-url="${esc(pageUrl)}"
            data-quality="${esc(f.label)}">
            <span class="scan-badge">${esc(f.label)}</span>
            <span class="trunc">${esc((f.ext || 'video').toUpperCase())}</span>
            <span class="scan-size">${f.filesize ? fmtSize(f.filesize) : 'AUTO'}</span>
          </button>`;
        });
        html += `</div>`;
      }

      if (res.direct?.length) {
        html += `<p class="mini-label">MEDIA LANGSUNG DARI HALAMAN</p><div class="scan-list">`;
        res.direct.forEach(m => {
          html += `<button class="scan-item direct" data-direct="${esc(m.url)}">
            <span class="scan-badge">DIRECT</span>
            <span class="trunc">${esc(m.label)}</span>
          </button>`;
        });
        html += `</div>`;
      }

      if (!html) {
        html = `<div class="empty-state">${esc(res.note || 'Tidak ada media ditemukan.')}</div>`;
      } else if (res.note) {
        html += `<p class="note">${esc(res.note)}</p>`;
      }

      box.innerHTML = html;

      box.querySelectorAll('.scan-item').forEach(el => {
        el.addEventListener('click', async () => {
          box.querySelectorAll(':scope > .status-card').forEach(n => n.remove());
          const status = document.createElement('div');
          status.className = 'status-card show';
          status.innerHTML = statusSkeleton();
          box.appendChild(status);

          let data;
          if (el.dataset.direct) {
            data = await postJSON('/api/direct',  { url: el.dataset.direct });
          } else {
            data = await postJSON('/api/download', { url: el.dataset.url, quality: el.dataset.quality });
          }
          if (data.error) { status.innerHTML = statusError(data.error); return; }
          pollTask(data.task_id, status);
        });
      });
    }
  };

  /* ---------- tool 03 ---------- */
  const initAudio = () => {
    const btn = $('#aud-start');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const url = $('#aud-url').value.trim();
      const box = $('#aud-status');
      if (!url) {
        box.classList.add('show');
        box.innerHTML = statusError('Tempel link dulu.');
        return;
      }
      const bitrate = $('#aud-quality').value || '192';
      box.classList.add('show');
      box.innerHTML = statusSkeleton();
      const data = await postJSON('/api/audio', { url, bitrate });
      if (data.error) { box.innerHTML = statusError(data.error); return; }
      pollTask(data.task_id, box);
    });
  };

  /* ---------- tool 06 ---------- */
  const initCompressor = () => {
    const drop  = $('#c-drop');
    const input = $('#c-file');
    const name  = $('#c-name');
    const btn   = $('#c-start');
    const box   = $('#c-status');
    if (!drop || !input || !btn) return;

    let current = null;

    const setFile = file => {
      if (!file) return;
      current = file;
      drop.classList.add('has-file');
      name.textContent = `${file.name} · ${fmtSize(file.size)}`;
    };

    drop.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      input.click();
    });
    input.addEventListener('change', () => setFile(input.files[0]));

    ['dragover', 'dragenter'].forEach(ev =>
      drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('dragging'); }));
    ['dragleave', 'drop'].forEach(ev =>
      drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('dragging'); }));
    drop.addEventListener('drop', e => {
      const f = e.dataTransfer.files[0];
      if (f && f.type.startsWith('video/')) setFile(f);
    });

    btn.addEventListener('click', async () => {
      const file = current || input.files[0];
      if (!file) {
        box.classList.add('show');
        box.innerHTML = statusError('Pilih video dulu.');
        return;
      }
      const fd = new FormData();
      fd.append('file', file);
      fd.append('quality', $('#c-quality').value);

      box.classList.add('show');
      box.innerHTML = statusSkeleton();
      btn.disabled = true;
      try {
        const res  = await fetch('/api/compress', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.error) { box.innerHTML = statusError(data.error); return; }
        pollTask(data.task_id, box);
      } finally {
        btn.disabled = false;
      }
    });
  };

  /* ---------- embeds ---------- */
  const initEmbeds = () => {
    $$('[data-reload]').forEach(btn => {
      btn.addEventListener('click', () => {
        const frame = document.getElementById(btn.dataset.reload);
        if (!frame) return;
        const src = frame.getAttribute('src');
        frame.setAttribute('src', 'about:blank');
        setTimeout(() => frame.setAttribute('src', src), 120);
      });
    });
    $('#tt-open')?.addEventListener('click', () =>
      window.open('https://www.tiktok.com/explore', '_blank'));
    $('#wa-open')?.addEventListener('click', () =>
      window.open('https://web.whatsapp.com/', '_blank'));
  };

  /* ---------- boot ---------- */
  const boot = () => {
    initSmooth();
    initIsland();
    initMotion();
    initTabs();
    initChips();
    initDownloader();
    initScanner();
    initAudio();
    initCompressor();
    initEmbeds();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
