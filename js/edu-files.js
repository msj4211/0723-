// 730스킨이어테라피 자료실 (2026-11-29)
// - #/files : 원장님이 골라 둔 승인 회원만 보는 교육자료 (PDF · 이미지)
// - #/admin-files : 관리자 전용 자료 올리기 · 볼 사람 고르기 · 내려받기 허용 고르기
// 내려받기를 허용하지 않은 자료는 사이트 화면에서만 넘겨 본다.
// 화면에 그릴 때 보는 사람 이름 워터마크를 그림 안에 같이 그려 넣는다.
window.EduFiles = (function () {
  var BUCKET = 'edu-files';
  var PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  var PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  // 한글 글꼴 표(CMap)와 기본 글꼴. 없으면 한글이 빠진 채로 그려진다
  var PDFJS_CMAPS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/';
  var PDFJS_FONTS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/';

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtDate(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d)) return '';
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function fmtSize(n) {
    if (!n) return '';
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + 'MB';
    return Math.max(1, Math.round(n / 1024)) + 'KB';
  }
  function viewerName(profile, session) {
    var p = profile || {};
    var meta = (session && session.user && session.user.user_metadata) || {};
    return (p.name && String(p.name).trim()) || meta.name || (p.nickname && String(p.nickname).trim()) ||
      ((session && session.user && session.user.email) || '').split('@')[0] || '730';
  }
  function typeOf(file) {
    var t = (file.type || '').toLowerCase(), n = (file.name || '').toLowerCase();
    if (t === 'application/pdf' || /\.pdf$/.test(n)) return { kind: 'pdf', mime: 'application/pdf', ext: 'pdf' };
    if (t === 'image/png' || /\.png$/.test(n)) return { kind: 'image', mime: 'image/png', ext: 'png' };
    if (t === 'image/webp' || /\.webp$/.test(n)) return { kind: 'image', mime: 'image/webp', ext: 'webp' };
    if (t === 'image/jpeg' || /\.jpe?g$/.test(n)) return { kind: 'image', mime: 'image/jpeg', ext: 'jpg' };
    return null;
  }

  // ===================== 열람 화면 =====================
  var pdfPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfPromise) return pdfPromise;
    pdfPromise = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = PDFJS;
      sc.onload = function () {
        if (!window.pdfjsLib) { reject(new Error('pdf')); return; }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        resolve(window.pdfjsLib);
      };
      sc.onerror = function () { reject(new Error('pdf')); };
      document.head.appendChild(sc);
    });
    pdfPromise.catch(function () { pdfPromise = null; });
    return pdfPromise;
  }

  // 그림 위에 이름 워터마크를 비스듬히 여러 번 그린다 (캡처해도 함께 찍히게)
  function stamp(ctx, w, h, text) {
    ctx.save();
    var size = Math.max(12, Math.round(Math.min(w, h) / 28));
    ctx.font = '600 ' + size + 'px sans-serif';
    ctx.fillStyle = 'rgba(120, 110, 95, 0.07)';
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 7);
    var stepX = ctx.measureText(text).width + size * 6, stepY = size * 11;
    var R = Math.sqrt(w * w + h * h);
    for (var y = -R; y < R; y += stepY) {
      for (var x = -R + ((y / stepY) % 2 ? stepX / 2 : 0); x < R; x += stepX) ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  // sources: [{ url, type: 'pdf'|'image' }] — 묶음 자료는 여러 파일을 위에서부터 차례로 보여 준다
  function openViewer(item, sources, name) {
    if (typeof sources === 'string') sources = [{ url: sources, type: item.file_type }];
    var mark = name + ' · 730스킨이어테라피 · ' + fmtDate(new Date());
    var ov = document.createElement('div');
    ov.className = 'file-viewer';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="file-viewer-bar"><b>' + esc(item.title) + '</b><span class="file-viewer-page"></span>' +
      '<button type="button" class="file-viewer-close" aria-label="닫기">✕</button></div>' +
      '<div class="file-viewer-body"><p class="file-viewer-msg">불러오는 중…</p></div>';
    document.body.appendChild(ov);
    document.body.classList.add('file-viewer-open');
    var body = ov.querySelector('.file-viewer-body');
    var pageLabel = ov.querySelector('.file-viewer-page');
    var observer = null, pdfDocs = [];

    function close() {
      if (observer) observer.disconnect();
      pdfDocs.forEach(function (d) { try { d.destroy(); } catch (e) {} });
      ov.remove();
      document.body.classList.remove('file-viewer-open');
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    ov.querySelector('.file-viewer-close').addEventListener('click', close);
    ov.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ov.addEventListener('dragstart', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function targetWidth() { return Math.min(body.clientWidth - 16, 980); }
    var tw = 0, holders = [];
    function updateLabel() {
      if (holders.length < 2) { pageLabel.textContent = ''; return; }
      var line = body.getBoundingClientRect().top + body.clientHeight / 3, cur = 1;
      for (var k = 0; k < holders.length; k++) {
        if (holders[k].getBoundingClientRect().top <= line) cur = k + 1; else break;
      }
      pageLabel.textContent = cur + ' / ' + holders.length;
    }
    function holder(h) {
      var hd = document.createElement('div');
      hd.className = 'file-page-holder';
      hd.style.width = tw + 'px';
      hd.style.height = h + 'px';
      return hd;
    }

    // 그림 한 장: 캔버스에 그리고 워터마크를 찍는다
    function addImage(src, hd) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var cw = Math.min(tw, img.naturalWidth);
          var ch = Math.round(img.naturalHeight * cw / img.naturalWidth);
          var c = document.createElement('canvas');
          c.className = 'file-page';
          c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
          c.style.width = cw + 'px'; c.style.height = ch + 'px';
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          stamp(ctx, c.width, c.height, mark);
          hd.style.height = ''; hd.innerHTML = ''; hd.appendChild(c);
          img.onload = img.onerror = null;
          resolve();
        };
        img.onerror = function () { hd.style.height = ''; hd.innerHTML = '<p class="file-viewer-msg">이 그림을 열지 못했어요</p>'; resolve(); };
        img.src = src.url;
      });
    }

    // PDF 한 개: 쪽마다 자리를 만들고, 화면 가까이 오면 그린다
    function addPdf(src, firstHolder, pdfjsLib) {
      return pdfjsLib.getDocument({
        url: src.url, disableRange: true, disableStream: true, isEvalSupported: false,
        cMapUrl: PDFJS_CMAPS, cMapPacked: true, standardFontDataUrl: PDFJS_FONTS, useSystemFonts: true
      }).promise.then(function (doc) {
        if (!ov.isConnected) { doc.destroy(); return; }
        pdfDocs.push(doc);
        var mine = [firstHolder];
        firstHolder.style.height = Math.round(tw * 1.414) + 'px';
        var after = firstHolder;
        for (var i = 2; i <= doc.numPages; i++) {
          var hd = holder(Math.round(tw * 1.414));
          after.parentNode.insertBefore(hd, after.nextSibling);
          after = hd;
          mine.push(hd);
        }
        var at = holders.indexOf(firstHolder);
        holders.splice.apply(holders, [at, 1].concat(mine));
        mine.forEach(function (hd, idx) {
          hd.dataset.page = idx + 1;
          hd.__render = function () {
            if (hd.dataset.done) return;
            hd.dataset.done = '1';
            doc.getPage(idx + 1).then(function (page) {
              var vp1 = page.getViewport({ scale: 1 });
              var scale = tw / vp1.width;
              var vp = page.getViewport({ scale: scale * dpr });
              var c = document.createElement('canvas');
              c.className = 'file-page';
              c.width = Math.round(vp.width); c.height = Math.round(vp.height);
              c.style.width = tw + 'px'; c.style.height = Math.round(vp.height / dpr) + 'px';
              var ctx = c.getContext('2d');
              return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
                stamp(ctx, c.width, c.height, mark);
                hd.style.height = ''; hd.innerHTML = ''; hd.appendChild(c);
                page.cleanup();
              });
            }).catch(function () { hd.dataset.done = ''; });
          };
          observer.observe(hd);
        });
        updateLabel();
      });
    }

    var needPdf = sources.some(function (x) { return x.type === 'pdf'; });
    (needPdf ? loadPdfJs() : Promise.resolve(null)).then(function (pdfjsLib) {
      if (!ov.isConnected) return;
      body.innerHTML = '';
      tw = targetWidth();
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting && en.target.__render) en.target.__render(); });
      }, { root: body, rootMargin: '600px 0px' });
      var slots = sources.map(function () { var hd = holder(Math.round(tw * 0.8)); body.appendChild(hd); holders.push(hd); return hd; });
      updateLabel();
      return Promise.all(sources.map(function (src, i) {
        return src.type === 'pdf' ? addPdf(src, slots[i], pdfjsLib) : addImage(src, slots[i]);
      }));
    }).catch(function () {
      if (ov.isConnected) body.innerHTML = '<p class="file-viewer-msg">자료를 열지 못했어요. 잠시 뒤 다시 열어 주세요</p>';
    });
    var ticking = false;
    body.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; updateLabel(); });
    }, { passive: true });
  }

  // 자료의 모든 파일 (첫 파일 + 묶인 파일)
  function partsOf(item) {
    var list = [{ path: item.storage_path, type: item.file_type, name: item.title }];
    (item.extra_files || []).forEach(function (x) { if (x && x.path) list.push({ path: x.path, type: x.type, name: x.name }); });
    return list;
  }
  // 열어 볼 주소들을 한꺼번에 받는다
  function signedSources(item, seconds) {
    return Promise.all(partsOf(item).map(function (p) {
      return signedUrl(p.path, seconds).then(function (s) {
        if (s.error || !s.data) throw new Error('sign');
        return { url: s.data.signedUrl, type: p.type };
      });
    }));
  }
  // 묶음 자료 내려받기: 파일들을 ZIP 하나로 묶어 받는다
  var jszipLoading = null;
  function loadJsZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (jszipLoading) return jszipLoading;
    jszipLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      sc.onload = function () { window.JSZip ? resolve(window.JSZip) : reject(new Error('jszip')); };
      sc.onerror = function () { jszipLoading = null; reject(new Error('jszip')); };
      document.head.appendChild(sc);
    });
    return jszipLoading;
  }
  function downloadBundle(item) {
    var parts = partsOf(item);
    var safe = function (v) { return String(v || '').replace(/[\\/:*?"<>|]+/g, ' ').trim(); };
    return loadJsZip().then(function (JSZip) {
      var zip = new JSZip(), used = {};
      return Promise.all(parts.map(function (p, i) {
        return signedUrl(p.path, 120).then(function (s) {
          if (s.error || !s.data) throw new Error('sign');
          return fetch(s.data.signedUrl).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.blob(); });
        }).then(function (blob) {
          var ext = (p.path.match(/\.([a-z0-9]+)$/i) || [])[1] || (p.type === 'pdf' ? 'pdf' : 'jpg');
          var base = safe(i === 0 ? item.title : (p.name || item.title + ' ' + (i + 1))).replace(/\.[a-z0-9]+$/i, '') || 'file';
          var fn = base + '.' + ext, k = 2;
          while (used[fn]) fn = base + ' (' + (k++) + ').' + ext;
          used[fn] = 1;
          zip.file(fn, blob);
        });
      })).then(function () { return zip.generateAsync({ type: 'blob' }); });
    }).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = safe(item.title) + '.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    });
  }
  function countLabel(item) {
    var parts = partsOf(item);
    if (parts.length < 2) return '';
    var imgs = parts.filter(function (p) { return p.type === 'image'; }).length, pdfs = parts.length - imgs;
    return [imgs ? '이미지 ' + imgs + '장' : '', pdfs ? 'PDF ' + pdfs + '개' : ''].filter(Boolean).join(' · ');
  }

  function signedUrl(path, seconds, download) {
    var opts = download ? { download: download } : undefined;
    return window.supabaseClient.storage.from(BUCKET).createSignedUrl(path, seconds, opts);
  }
  function downloadName(item) {
    var ext = (item.storage_path.match(/\.([a-z0-9]+)$/i) || [])[1] || (item.file_type === 'pdf' ? 'pdf' : 'jpg');
    return String(item.title).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.' + ext;
  }

  // ===================== 회원 페이지 =====================
  function renderMember(container, session, profile) {
    var client = window.supabaseClient;
    var name = viewerName(profile, session);
    container.innerHTML =
      '<div class="section-title"><h2>자료실</h2></div>' +
      '<p class="vid-lead">교육자료를 볼 수 있어요. 내려받기 표시가 없는 자료는 이 화면에서만 볼 수 있고, 다른 분께 공유할 수 없습니다</p>' +
      '<div class="file-list"><p class="admin-loading">불러오는 중…</p></div>';
    var listEl = container.querySelector('.file-list');

    client.rpc('list_my_files').then(function (r) {
      if (!listEl.isConnected) return;
      if (r.error) { listEl.innerHTML = '<p class="admin-empty">자료를 불러오지 못했어요. 잠시 뒤 다시 들어와 주세요</p>'; return; }
      var list = r.data || [];
      if (!list.length) {
        listEl.innerHTML = '<div class="vid-empty"><p>아직 볼 수 있는 자료가 없어요</p><p class="vid-empty-sub">교육에 참여하신 자료는 원장님이 열어 드리면 여기에 나타납니다</p></div>';
        return;
      }
      // ---- 폴더(교육 종류)별로 나눠 보기 (2026-12-22) ----
      // 자료의 '교육 종류'(category)가 그대로 폴더가 된다. 위쪽 폴더를 누르면 그 자료만 보인다
      var OTHER = '기타 자료';
      var PREFERRED = ['팀 교육', '이어테라피 팀 교육', '피부관리 교육'];
      var groups = [], byCat = {};
      list.forEach(function (f) {
        var c = (f.category || '').trim() || OTHER;
        if (!byCat[c]) { byCat[c] = []; groups.push(c); }
        byCat[c].push(f);
      });
      groups.sort(function (a, b) {
        var ia = PREFERRED.indexOf(a), ib = PREFERRED.indexOf(b);
        if (a === OTHER) return 1;
        if (b === OTHER) return -1;
        if (ia === -1) ia = 99;
        if (ib === -1) ib = 99;
        return ia - ib;
      });
      var FOLDER_KEY = 'eduFilesFolder';
      var current = '';
      try { current = sessionStorage.getItem(FOLDER_KEY) || ''; } catch (e) {}
      if (current && !byCat[current]) current = '';

      function cardHtml(f) {
        return '<article class="file-card">' +
          '<span class="file-icon file-icon--' + esc(f.file_type) + '">' + (f.file_type === 'pdf' ? 'PDF' : 'IMG') + '</span>' +
          '<div class="file-main"><h3 class="vid-title">' + esc(f.title) + '</h3>' +
          (f.description ? '<p class="vid-desc">' + esc(f.description).replace(/\n/g, '<br>') + '</p>' : '') +
          '<p class="file-meta">' + [countLabel(f), countLabel(f) ? '' : fmtSize(f.file_size), f.allow_download ? (countLabel(f) ? '한 번에 내려받기(ZIP)' : '내려받기 가능') : '화면에서만 보기'].filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join(' · ') + '</p>' +
          '<div class="file-actions"><button type="button" class="admin-btn admin-btn--approve" data-open="' + esc(f.id) + '">열어 보기</button>' +
          (f.allow_download ? '<button type="button" class="admin-btn" data-download="' + esc(f.id) + '">내려받기</button>' : '') +
          '</div></div></article>';
      }

      function folderButton(key, label, count) {
        var on = key === current;
        return '<button type="button" class="file-folder' + (on ? ' is-active' : '') + '" data-folder="' + esc(key) + '" aria-pressed="' + on + '">' +
          '<span class="file-folder-icon" aria-hidden="true">' + (key ? '📁' : '🗂️') + '</span>' +
          '<span class="file-folder-name">' + esc(label) + '</span>' +
          '<span class="file-folder-count">' + count + '개</span></button>';
      }

      function draw() {
        var folders = groups.length > 1
          ? '<nav class="file-folders" aria-label="자료 폴더">' + folderButton('', '전체', list.length) +
              groups.map(function (c) { return folderButton(c, c, byCat[c].length); }).join('') + '</nav>'
          : '';
        var shown = current ? [current] : groups;
        listEl.innerHTML = folders + shown.map(function (c) {
          var showTitle = !current && (groups.length > 1 || byCat[c][0].category);
          return '<section class="vid-group">' + (showTitle ? '<h3 class="vid-group-title">📁 ' + esc(c) + ' <small>' + byCat[c].length + '개</small></h3>' : '') +
            byCat[c].map(cardHtml).join('') + '</section>';
        }).join('');
      }
      draw();

      listEl.addEventListener('click', function (e) {
        var fb = e.target.closest('[data-folder]');
        if (!fb) return;
        current = fb.getAttribute('data-folder');
        try { sessionStorage.setItem(FOLDER_KEY, current); } catch (err) {}
        draw();
      });

      function find(id) { return list.filter(function (x) { return x.id === id; })[0]; }
      listEl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-open],[data-download]');
        if (!b) return;
        var dl = b.hasAttribute('data-download');
        var f = find(b.getAttribute(dl ? 'data-download' : 'data-open'));
        if (!f) return;
        b.disabled = true;
        var fail = function () { b.disabled = false; window.alert('자료를 열지 못했어요. 볼 수 있는 권한이 바뀌었을 수 있어요'); };
        var logIt = function () { client.rpc('log_file_open', { p_file_id: f.id, p_download: dl }).then(function () {}, function () {}); };
        if (dl && partsOf(f).length > 1) {
          var label = b.textContent;
          b.textContent = '묶는 중…';
          downloadBundle(f).then(function () { b.disabled = false; b.textContent = label; logIt(); }, function () { b.textContent = label; fail(); });
          return;
        }
        if (dl) {
          signedUrl(f.storage_path, 120, downloadName(f)).then(function (s) {
            b.disabled = false;
            if (s.error || !s.data) { fail(); return; }
            logIt();
            window.location.href = s.data.signedUrl;
          });
          return;
        }
        signedSources(f, 300).then(function (srcs) { b.disabled = false; logIt(); openViewer(f, srcs, name); }, fail);
      });
    });
  }

  // ---- 관리자 자료실 폴더 (2026-12-27) : 회원 자료실과 같은 방식으로 교육 종류별로 나눠 본다 ----
  var ADMIN_OTHER = '기타 자료';
  var ADMIN_PREFERRED = ['팀 교육', '이어테라피 팀 교육', '피부관리 교육'];
  function adminGroups(list) {
    var groups = [], byCat = {};
    list.forEach(function (f) {
      var c = (f.category || '').trim() || ADMIN_OTHER;
      if (!byCat[c]) { byCat[c] = []; groups.push(c); }
      byCat[c].push(f);
    });
    groups.sort(function (a, b) {
      if (a === ADMIN_OTHER) return 1;
      if (b === ADMIN_OTHER) return -1;
      var ia = ADMIN_PREFERRED.indexOf(a), ib = ADMIN_PREFERRED.indexOf(b);
      if (ia === -1) ia = 99;
      if (ib === -1) ib = 99;
      return ia - ib;
    });
    return { groups: groups, byCat: byCat };
  }
  function adminFolderBar(total, g, current) {
    function btn(key, label, count) {
      var on = key === current;
      return '<button type="button" class="file-folder' + (on ? ' is-active' : '') + '" data-admin-folder="' + esc(key) + '" aria-pressed="' + on + '">' +
        '<span class="file-folder-icon" aria-hidden="true">' + (key ? '📁' : '🗂️') + '</span>' +
        '<span class="file-folder-name">' + esc(label) + '</span>' +
        '<span class="file-folder-count">' + count + '개</span></button>';
    }
    return '<nav class="file-folders file-folders--admin" aria-label="자료 폴더">' + btn('', '전체', total) +
      g.groups.map(function (c) { return btn(c, c, g.byCat[c].length); }).join('') + '</nav>';
  }

  // ===================== 관리자 페이지 =====================
  function renderAdmin(container) {
    var client = window.supabaseClient;
    var files = [], members = [], opens = {}, picking = null, editing = null, busy = false;
    container.innerHTML =
      '<div class="section-title"><h2>자료실 관리</h2></div>' +
      '<div class="admin-card"><p class="admin-loading">불러오는 중…</p></div>';
    var card = container.querySelector('.admin-card');

    function memberLabel(m) {
      return (m.name || m.nickname || '(이름 없음)') + (m.nickname && m.name && m.nickname !== m.name ? ' (' + m.nickname + ')' : '');
    }
    function approved() { return members.filter(function (m) { return (m.education_status || 'pending') === 'approved'; }); }
    function categoryField(value) {
      var seen = {}, opts = [];
      ['팀 교육', '피부관리 교육'].concat(files.map(function (f) { return f.category; })).forEach(function (c) {
        if (c && !seen[c]) { seen[c] = true; opts.push(c); }
      });
      return '<label class="cert-form-field"><span>교육 종류</span><input name="category" list="file-cat-list" value="' + esc(value || '') + '" placeholder="예: 피부관리 교육">' +
        '<datalist id="file-cat-list">' + opts.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>';
    }
    function downloadField(on) {
      return '<label class="file-dl-toggle cert-form-field--wide"><input type="checkbox" name="allow_download"' + (on ? ' checked' : '') + '> ' +
        '<span><b>내려받기 허용</b><small>끄면 사이트 화면에서만 볼 수 있고, 보는 사람 이름이 워터마크로 찍혀요. 양식·안내문처럼 인쇄해서 쓸 자료만 켜 주세요</small></span></label>';
    }

    function uploadFormHtml() {
      return '<form class="cert-form vid-upload" novalidate>' +
        '<h3>새 자료 올리기</h3>' +
        '<div class="cert-form-grid">' +
        '<label class="cert-form-field"><span>제목</span><input name="title" placeholder="예: 트러블 케어 교재 1강"></label>' +
        categoryField(adminFolder && adminFolder !== ADMIN_OTHER ? adminFolder : '') +
        '<label class="cert-form-field cert-form-field--wide"><span>설명</span><textarea name="description" rows="2" placeholder="자료에 담긴 내용 (선택)"></textarea></label>' +
        downloadField(false) +
        '<div class="cert-form-field cert-form-field--wide"><span>파일 (PDF · jpg · png) <em>*</em></span>' +
          '<div class="files-pick">' +
            '<label class="admin-btn files-pick-btn">파일 고르기<input name="file" type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp" hidden></label>' +
            '<label class="admin-btn files-pick-btn files-pick-folder">폴더째 고르기<input name="folder" type="file" webkitdirectory directory multiple hidden></label>' +
            '<span class="files-picked">고른 파일 없음</span>' +
          '</div><ul class="files-picked-list" hidden></ul></div>' +
        '<label class="file-dl-toggle cert-form-field--wide"><input type="checkbox" name="bundle" checked> <span><b>여러 파일을 자료 하나로 묶기</b><small>폴더째 고르면 폴더마다 자료 하나, 파일 고르기로 여러 개 고르면 파일 이름에 든 인증점(지점명)끼리 자료 하나가 돼요. 원장님은 한 번 열어 다 보고, 한 번에(ZIP) 내려받아요</small></span></label>' +
        '<label class="file-dl-toggle cert-form-field--wide"><input type="checkbox" name="auto_publish" checked> <span><b>가맹점 폴더는 그 원장님께 바로 공개</b><small>폴더 이름이 인증점 지점명·샵 이름과 같으면(예: 구미점), 그 인증점에 연결된 원장님을 볼 사람으로 정하고 바로 공개해요</small></span></label>' +
        '<p class="vid-hint cert-form-field--wide files-multi-hint">가맹점별 폴더가 들어 있는 상위 폴더를 「폴더째 고르기」로 고르면 한 번에 다 올라가요. 묶으면 제목은 폴더 이름, 안 묶으면 「폴더 이름 · 파일 이름」이 돼요. 위 제목을 적으면 앞에 붙어요</p>' +
        '</div>' +
        '<div class="vid-progress" hidden><div class="vid-progress-bar"></div><span class="vid-progress-text"></span></div>' +
        '<p class="cert-form-msg" aria-live="polite"></p>' +
        '<p class="vid-hint">PPT나 워드 파일은 PDF로 저장해서 올려 주세요. 올린 뒤 아래에서 볼 사람을 고르고 공개하면 됩니다</p>' +
        '<div class="cert-form-actions"><button type="submit" class="admin-btn admin-btn--approve">올리기</button></div>' +
        '</form>';
    }
    function editHtml(f) {
      return '<form class="cert-form vid-edit" data-edit-form="' + esc(f.id) + '" novalidate>' +
        '<div class="cert-form-grid">' +
        '<label class="cert-form-field"><span>제목 <em>*</em></span><input name="title" value="' + esc(f.title) + '"></label>' +
        categoryField(f.category) +
        '<label class="cert-form-field cert-form-field--wide"><span>설명</span><textarea name="description" rows="2">' + esc(f.description || '') + '</textarea></label>' +
        downloadField(f.allow_download) +
        '<label class="cert-form-field"><span>보여주는 순서</span><input name="sort_order" type="number" value="' + (f.sort_order || 0) + '" placeholder="작을수록 앞"></label>' +
        '</div>' +
        '<p class="cert-form-msg" aria-live="polite"></p>' +
        '<div class="cert-form-actions"><button type="submit" class="admin-btn admin-btn--approve">저장</button>' +
        '<button type="button" class="admin-btn" data-cancel-edit>취소</button></div>' +
        '</form>';
    }
    function pickerHtml(f) {
      var chosen = {};
      (f.viewer_ids || []).forEach(function (id) { chosen[id] = true; });
      var list = approved();
      if (!list.length) return '<div class="vid-picker"><p class="admin-empty">승인된 회원이 아직 없어요</p></div>';
      return '<div class="vid-picker" data-picker="' + esc(f.id) + '">' +
        '<div class="vid-picker-tools"><input type="search" class="vid-picker-search" placeholder="이름·별명·이메일로 찾기">' +
        '<button type="button" class="admin-btn" data-pick-all>모두 선택</button><button type="button" class="admin-btn" data-pick-none>모두 해제</button></div>' +
        '<ul class="vid-picker-list">' + list.map(function (m) {
          var hay = [m.name, m.nickname, m.email].join(' ').toLowerCase();
          return '<li data-hay="' + esc(hay) + '"><label><input type="checkbox" value="' + esc(m.id) + '"' + (chosen[m.id] ? ' checked' : '') + '> ' +
            '<b>' + esc(memberLabel(m)) + '</b> <small>' + esc(m.email || '') + '</small></label></li>';
        }).join('') + '</ul>' +
        '<p class="cert-form-msg" aria-live="polite"></p>' +
        '<div class="cert-form-actions"><button type="button" class="admin-btn admin-btn--approve" data-pick-save>볼 사람 저장</button>' +
        '<button type="button" class="admin-btn" data-pick-close>닫기</button></div></div>';
    }

    var ADMIN_FOLDER_KEY = 'eduFilesAdminFolder';
    var adminFolder = '';
    try { adminFolder = sessionStorage.getItem(ADMIN_FOLDER_KEY) || ''; } catch (e) {}

    function draw() {
      // 폴더 목록은 맨 위, 그 아래 새 자료 올리기, 그 아래 자료 목록
      var g = adminGroups(files);
      if (adminFolder && !g.byCat[adminFolder]) adminFolder = '';
      var html = (files.length && g.groups.length > 1 ? adminFolderBar(files.length, g, adminFolder) : '') + uploadFormHtml();
      if (!files.length) {
        html += '<p class="admin-empty">아직 올린 자료가 없어요</p>';
      } else {
        var nameOf = {};
        members.forEach(function (m) { nameOf[m.id] = memberLabel(m); });
        var shownFiles = adminFolder ? g.byCat[adminFolder] : files;
        html += (adminFolder ? '<h3 class="vid-group-title file-admin-folder-title">📁 ' + esc(adminFolder) + ' <small>' + shownFiles.length + '개</small></h3>' : '') +
          '<ul class="admin-list">' + shownFiles.map(function (f) {
          var hasFile = !!f.storage_path;
          var badge = !hasFile ? 'suspended' : (f.is_active ? 'approved' : 'pending');
          var badgeText = !hasFile ? '파일 없음' : (f.is_active ? '공개 중' : '숨김');
          var ids = f.viewer_ids || [];
          var seen = 0;
          var rows = ids.map(function (id) {
            var o = opens[f.id + '|' + id], nm = esc(nameOf[id] || '알 수 없는 회원');
            if (!o) return '<li><b>' + nm + '</b><span class="vid-watch-no">아직 안 열어 봄</span></li>';
            seen++;
            return '<li><b>' + nm + '</b><span>' + o.open_count + '번 열어 봄 · 마지막 ' + esc(fmtDate(o.last_at)) +
              (o.downloaded_at ? ' · 내려받음 ' + esc(fmtDate(o.downloaded_at)) : '') + '</span></li>';
          }).join('');
          return '<li class="cert-admin-item vid-admin-item">' +
            '<div class="admin-order-head"><b>' + esc(f.title) + '</b> <span class="admin-status admin-status--' + badge + '">' + badgeText + '</span>' +
            ' <span class="file-dl-badge' + (f.allow_download ? ' on' : '') + '">' + (f.allow_download ? '내려받기 허용' : '화면에서만') + '</span></div>' +
            '<p class="admin-order-who">' + [f.category, countLabel(f) || (f.file_type === 'pdf' ? 'PDF' : (f.file_type === 'image' ? '이미지' : '')), countLabel(f) ? '' : fmtSize(f.file_size), '올린 날 ' + fmtDate(f.created_at)].filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join(' · ') + '</p>' +
            '<p class="apply-admin-meta">볼 수 있는 사람 ' + ids.length + '명' + (ids.length ? ': ' + esc(ids.slice(0, 8).map(function (id) { return nameOf[id] || '알 수 없는 회원'; }).join(', ')) + (ids.length > 8 ? ' 외 ' + (ids.length - 8) + '명' : '') : '') + '</p>' +
            (ids.length ? '<details class="vid-watch"><summary>열람 기록 · ' + seen + '/' + ids.length + '명 열어 봄</summary><ul>' + rows + '</ul></details>' : '') +
            '<div class="admin-order-edit">' +
            '<button type="button" class="admin-btn" data-pick="' + esc(f.id) + '">볼 사람 고르기</button>' +
            (hasFile ? '<button type="button" class="admin-btn' + (f.is_active ? '' : ' admin-btn--approve') + '" data-toggle="' + esc(f.id) + '">' + (f.is_active ? '숨기기' : '공개하기') + '</button>' : '') +
            (hasFile ? '<button type="button" class="admin-btn" data-preview="' + esc(f.id) + '">미리 보기</button>' : '') +
            '<button type="button" class="admin-btn" data-edit="' + esc(f.id) + '">수정</button>' +
            '<button type="button" class="admin-btn admin-btn--reject" data-delete="' + esc(f.id) + '">삭제</button>' +
            '</div>' +
            (editing === f.id ? editHtml(f) : '') +
            (picking === f.id ? pickerHtml(f) : '') +
            '</li>';
        }).join('') + '</ul>';
      }
      card.innerHTML = html;
    }

    // 폴더 누르면 그 폴더 자료만 보기
    card.addEventListener('click', function (e) {
      var fb = e.target.closest('[data-admin-folder]');
      if (!fb) return;
      adminFolder = fb.getAttribute('data-admin-folder');
      try { sessionStorage.setItem(ADMIN_FOLDER_KEY, adminFolder); } catch (err) {}
      draw();
    });

    function load() {
      return Promise.all([client.rpc('admin_list_files'), client.rpc('admin_list_members'), client.rpc('admin_list_file_opens')]).then(function (rs) {
        if (!card.isConnected) return;
        if (rs[0].error) { card.innerHTML = '<p class="admin-empty">불러오지 못했어요: ' + esc(rs[0].error.message) + '</p>'; return; }
        files = rs[0].data || [];
        members = (rs[1] && rs[1].data) || [];
        opens = {};
        ((rs[2] && rs[2].data) || []).forEach(function (o) { opens[o.file_id + '|' + o.user_id] = o; });
        if (!busy) draw();
      });
    }
    function find(id) { return files.filter(function (f) { return f.id === id; })[0]; }
    function save(f, patch) {
      var x = Object.assign({}, f, patch || {});
      return client.rpc('admin_save_file', {
        p_id: x.id, p_title: x.title, p_description: x.description || '', p_category: x.category || '',
        p_storage_path: patch && patch.storage_path ? patch.storage_path : null,
        p_file_type: patch && patch.file_type ? patch.file_type : null,
        p_file_size: patch && patch.file_size ? patch.file_size : null,
        p_allow_download: !!x.allow_download, p_is_active: !!x.is_active, p_sort_order: x.sort_order || 0
      });
    }
    function warn(e) { e.preventDefault(); e.returnValue = ''; }
    // 파일 이름에서 확장자를 뺀 부분 (제목으로 쓴다)
    function stemOf(n) { return String(n || '').replace(/\.[^.]+$/, '').trim() || '자료'; }
    // 폴더째 고른 파일의 바로 위 폴더 이름 (고른 맨 위 폴더 바로 안의 파일이면 없음)
    function folderOf(file) {
      var parts = String(file.webkitRelativePath || '').split('/');
      return parts.length >= 3 ? parts[parts.length - 2].trim() : '';
    }
    // 폴더 이름과 인증점(지점명·샵 이름)이 하나로 딱 맞으면, 그 인증점에 연결된 원장님 계정
    function shopOwnerFor(shops, folder) {
      var k = function (v) { return String(v || '').replace(/\s+/g, '').toLowerCase(); };
      var fk = k(folder);
      var hit = shops.filter(function (s) {
        return s.owner_user_id && (k(s.branch) === fk || k(s.shop_name) === fk || k(s.shop_name + s.branch) === fk || (fk.length >= 2 && k(s.branch).indexOf(fk) !== -1));
      });
      var ids = hit.map(function (s) { return s.owner_user_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      return ids.length === 1 ? ids[0] : null;
    }

    // 파일 고르기와 폴더째 고르기 중 마지막에 고른 것만 쓴다. 고른 개수를 보여 준다
    // 고른 파일 목록은 따로 들고 있다가(f.__picked) 올릴 때 쓴다. 목록에서 ✕로 하나씩 뺄 수 있다
    function drawPicked(f) {
      var list = f.__picked || [], fromFolder = !!f.__fromFolder;
      var out = f.querySelector('.files-picked'), ul = f.querySelector('.files-picked-list');
      if (ul) {
        ul.innerHTML = '';
        list.forEach(function (x, i) {
          var li = document.createElement('li');
          var g = fromFolder ? folderOf(x) : '';
          var nm = document.createElement('span');
          nm.className = 'files-picked-name';
          if (g) { var bb = document.createElement('b'); bb.textContent = g + ' / '; nm.appendChild(bb); }
          nm.appendChild(document.createTextNode(x.name));
          if (!typeOf(x)) { var sm = document.createElement('small'); sm.textContent = ' (올릴 수 없는 형식이라 건너뛰어요)'; nm.appendChild(sm); li.className = 'is-skip'; }
          li.appendChild(nm);
          var rm = document.createElement('button');
          rm.type = 'button'; rm.className = 'files-picked-remove'; rm.setAttribute('data-unpick', i);
          rm.setAttribute('aria-label', x.name + ' 빼기'); rm.textContent = '✕';
          li.appendChild(rm);
          ul.appendChild(li);
        });
        if (list.length > 1) {
          var clr = document.createElement('li');
          clr.className = 'files-picked-clear-row';
          clr.innerHTML = '<button type="button" class="files-picked-clear" data-unpick="all">모두 빼기</button>';
          ul.appendChild(clr);
        }
        ul.hidden = !list.length;
      }
      if (!out) return;
      if (!list.length) { out.textContent = '고른 파일 없음'; return; }
      if (fromFolder) {
        var groups = {};
        list.forEach(function (x) { var g = folderOf(x) || '(맨 위)'; groups[g] = (groups[g] || 0) + 1; });
        out.textContent = '폴더 ' + Object.keys(groups).length + '개 · 파일 ' + list.length + '개 (' + Object.keys(groups).map(function (g) { return g + ' ' + groups[g]; }).join(', ') + ')';
      } else out.textContent = list.length === 1 ? list[0].name : '파일 ' + list.length + '개';
    }
    card.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp.form || !inp.form.classList.contains('vid-upload') || inp.type !== 'file') return;
      var f = inp.form;
      f.__picked = Array.prototype.slice.call(inp.files || []).filter(function (x) { return !/^\./.test(x.name); });
      f.__fromFolder = inp.name === 'folder';
      inp.value = '';  // 같은 파일을 다시 골라도 바뀌게
      drawPicked(f);
    });
    card.addEventListener('click', function (e) {
      var rb = e.target.closest && e.target.closest('[data-unpick]');
      if (!rb) return;
      var f = rb.closest('form');
      if (!f || !f.__picked) return;
      var k = rb.getAttribute('data-unpick');
      if (k === 'all') f.__picked = [];
      else f.__picked.splice(Number(k), 1);
      drawPicked(f);
    });

    card.addEventListener('submit', function (e) {
      var f = e.target;
      if (f.classList.contains('vid-upload')) {
        e.preventDefault();
        var msg = f.querySelector('.cert-form-msg');
        var title = f.elements.title.value.trim();
        // 폴더째 고른 경우 폴더 안 파일 전부 (숨김 파일·지원 안 하는 파일은 건너뜀)
        var picked = (f.__picked || []).slice();
        var skipped = [];
        var files = picked.filter(function (x) {
          if (/^\./.test(x.name)) return false;
          if (!typeOf(x)) { skipped.push(x.name); return false; }
          return true;
        });
        if (!files.length) { msg.textContent = skipped.length ? '올릴 수 있는 파일이 없어요 (PDF·jpg·png만 가능)' : '올릴 파일이나 폴더를 골라 주세요'; return; }
        var btn = f.querySelector('button[type="submit"]');
        var bar = f.querySelector('.vid-progress'), fill = f.querySelector('.vid-progress-bar'), txt = f.querySelector('.vid-progress-text');
        var autoPublish = f.elements.auto_publish.checked;
        var common = {
          p_description: f.elements.description.value.trim(), p_category: f.elements.category.value.trim(),
          p_allow_download: f.elements.allow_download.checked, p_sort_order: 0
        };
        btn.disabled = true; busy = true; msg.textContent = '';
        bar.hidden = false;
        window.addEventListener('beforeunload', warn);
        var done = [], failed = [], published = [], unmatched = {};
        var bundle = f.elements.bundle.checked;
        var fromFolder = !!f.__fromFolder;
        // 올릴 단위: 묶으면 폴더마다 하나. 파일 고르기로 여러 개면 파일 이름에 든 인증점(지점명)끼리 하나,
        // 인증점 이름이 없으면 끝 숫자만 다른 같은 이름끼리 하나. 안 묶으면 파일마다 하나
        var units = [];
        var nk = function (v) { return String(v || '').replace(/\s+/g, '').toLowerCase(); };
        function shopInName(shops, fname) {
          var fk = nk(stemOf(fname)), best = null, bestLen = 0;
          shops.forEach(function (s) {
            [s.branch, s.shop_name].forEach(function (v) {
              var k = nk(v);
              if (k.length >= 2 && fk.indexOf(k) !== -1 && k.length > bestLen) { best = s; bestLen = k.length; }
            });
          });
          return best;
        }
        function buildUnits(shops) {
          if (!bundle) { files.forEach(function (x) { units.push({ group: folderOf(x), files: [x] }); }); return; }
          var byG = {}, order = [];
          files.forEach(function (x) {
            var g, label, owner;
            if (fromFolder) {
              g = folderOf(x);
              if (!g) { units.push({ group: '', files: [x] }); return; }
              label = g;
            } else {
              var s = shopInName(shops, x.name);
              if (s) { g = 'shop:' + (s.cert_no || s.shop_name + s.branch); label = s.branch || s.shop_name; owner = s.owner_user_id || null; }
              else { label = stemOf(x.name).replace(/[\s_\-]*(\(\d+\)|\d+)$/, '').trim() || stemOf(x.name); g = 'name:' + nk(label); }
            }
            if (!byG[g]) { byG[g] = { group: label, files: [], bundled: true, loose: !fromFolder, owner: owner }; order.push(g); }
            byG[g].files.push(x);
          });
          order.forEach(function (g) { units.push(byG[g]); });
        }
        var totalFiles = files.length, doneFiles = 0;
        client.rpc('admin_list_certified_shops').then(function (rs) {
          var shops = (rs && rs.data) || [];
          buildUnits(shops);
          var chain = Promise.resolve();
          units.forEach(function (u, ui) {
            chain = chain.then(function () {
              var first = u.files[0], t = typeOf(first);
              var name;
              if (u.bundled && u.loose && u.owner === undefined) name = units.length === 1 && title ? title : (title ? title + ' · ' : '') + u.group;
              else if (u.bundled && u.group) name = (title ? title + ' · ' : '') + u.group;
              else if (u.bundled) name = title || stemOf(first.name);
              else if (u.group) name = (title ? title + ' · ' : '') + u.group + ' · ' + stemOf(first.name);
              else name = units.length === 1 && title ? title : (title ? title + ' · ' : '') + stemOf(first.name);
              var base = Object.assign({ p_title: name.slice(0, 120), p_is_active: false }, common);
              var owner = u.loose ? (u.owner || null) : (u.group ? shopOwnerFor(shops, u.group) : null);
              if (u.group && !owner && !(u.loose && u.owner === undefined)) unmatched[u.group] = 1;
              var newId = null;
              var head = units.length > 1 ? (ui + 1) + '/' + units.length + ' ' : '';
              var upOne = function (file, objectName) {
                return window.EduVideos.uploadFile(file, objectName, function (p) {
                  fill.style.width = ((doneFiles + p) / totalFiles * 100).toFixed(1) + '%';
                  txt.textContent = head + '올리는 중 ' + Math.floor(p * 100) + '% · ' + (u.group ? u.group + '/' : '') + file.name + ' (' + fmtSize(file.size) + ')';
                }, BUCKET, typeOf(file).mime).then(function () { doneFiles++; });
              };
              return client.rpc('admin_save_file', Object.assign({ p_id: null, p_storage_path: null, p_file_type: null, p_file_size: null }, base)).then(function (r) {
                if (r.error) throw new Error(r.error.message);
                newId = r.data;
                var mainPath = newId + '/' + Date.now() + '-1.' + t.ext;
                return upOne(first, mainPath).then(function () {
                  var size = u.files.reduce(function (a, x) { return a + x.size; }, 0);
                  return client.rpc('admin_save_file', Object.assign({}, base, { p_id: newId, p_storage_path: mainPath, p_file_type: t.kind, p_file_size: size }));
                }).then(function (r1) {
                  if (r1 && r1.error) throw new Error(r1.error.message);
                  var more = Promise.resolve();
                  u.files.slice(1).forEach(function (x, k) {
                    more = more.then(function () {
                      var tx = typeOf(x), pth = newId + '/' + Date.now() + '-' + (k + 2) + '.' + tx.ext;
                      return upOne(x, pth).then(function () {
                        return client.rpc('admin_add_file_extra', { p_id: newId, p_path: pth, p_type: tx.kind, p_size: x.size, p_name: stemOf(x.name) });
                      }).then(function (rx) { if (rx && rx.error) throw new Error(rx.error.message); });
                    });
                  });
                  return more;
                }).then(function () {
                  if (!(owner && autoPublish)) return;
                  return client.rpc('admin_set_file_viewers', { p_file_id: newId, p_user_ids: [owner] }).then(function (rv) {
                    if (rv.error) throw new Error(rv.error.message);
                    return client.rpc('admin_save_file', Object.assign({}, base, { p_id: newId, p_storage_path: mainPath, p_file_type: t.kind,
                      p_file_size: u.files.reduce(function (a, x) { return a + x.size; }, 0), p_is_active: true }));
                  }).then(function (r3) { if (r3 && !r3.error) published.push(newId); });
                }).then(function () { done.push(newId); });
              }).catch(function (err) {
                failed.push((u.group ? u.group + '/' : '') + first.name + (u.files.length > 1 ? ' 외 ' + (u.files.length - 1) + '개' : '') + ' (' + window.EduVideos.uploadErrorText(err) + ')');
                if (newId) return client.rpc('admin_delete_file', { p_id: newId });
              });
            });
          });
          return chain;
        }).then(function () {
          window.removeEventListener('beforeunload', warn);
          busy = false; btn.disabled = false; bar.hidden = true; fill.style.width = '0';
          if (!done.length) { msg.textContent = '올리지 못했어요: ' + failed.join(', '); msg.style.wordBreak = 'break-all'; return; }
          picking = done.length === 1 && !published.length ? done[0] : null;
          return load().then(function () {
            var parts = ['자료 ' + done.length + '개를 올렸어요 (파일 ' + doneFiles + '개)'];
            if (published.length) parts.push(published.length + '개는 가맹점 원장님께 바로 공개했어요');
            var um = Object.keys(unmatched);
            if (um.length) parts.push('인증점과 이름이 맞지 않는 폴더(' + um.join(', ') + ')는 아래에서 볼 사람을 골라 공개해 주세요');
            else if (done.length > published.length) parts.push('나머지는 아래에서 볼 사람을 고르고 공개해 주세요');
            if (skipped.length) parts.push('건너뛴 파일: ' + skipped.join(', '));
            if (failed.length) parts.push('올리지 못한 파일: ' + failed.join(', '));
            var top = card.querySelector('.vid-upload .cert-form-msg');
            if (picking) {
              var note = card.querySelector('[data-picker] .cert-form-msg');
              if (note) note.textContent = '다 올라갔어요. 볼 사람을 고르고 저장한 뒤 공개하기를 눌러 주세요';
              var pk = card.querySelector('[data-picker]');
              if (pk) pk.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else if (top) { top.textContent = parts.join(' · '); top.style.wordBreak = 'keep-all'; }
          });
        });
        return;
      }
      if (f.hasAttribute('data-edit-form')) {
        e.preventDefault();
        var item = find(f.getAttribute('data-edit-form'));
        var m2 = f.querySelector('.cert-form-msg');
        if (!f.elements.title.value.trim()) { m2.textContent = '제목을 적어 주세요'; return; }
        save(item, {
          title: f.elements.title.value.trim(), category: f.elements.category.value.trim(),
          description: f.elements.description.value.trim(), allow_download: f.elements.allow_download.checked,
          sort_order: parseInt(f.elements.sort_order.value, 10) || 0
        }).then(function (r) {
          if (r.error) { m2.textContent = r.error.message; return; }
          editing = null; load();
        });
      }
    });

    card.addEventListener('input', function (e) {
      if (!e.target.classList.contains('vid-picker-search')) return;
      var q = e.target.value.trim().toLowerCase();
      e.target.closest('.vid-picker').querySelectorAll('li[data-hay]').forEach(function (li) {
        li.hidden = q && li.getAttribute('data-hay').indexOf(q) < 0;
      });
    });

    card.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-pick]'))) {
        picking = picking === t.getAttribute('data-pick') ? null : t.getAttribute('data-pick');
        editing = null; draw(); return;
      }
      if (e.target.closest('[data-pick-close]')) { picking = null; draw(); return; }
      if ((t = e.target.closest('[data-pick-all]')) || e.target.closest('[data-pick-none]')) {
        var on = !!t;
        e.target.closest('.vid-picker').querySelectorAll('li[data-hay]').forEach(function (li) {
          if (!li.hidden) li.querySelector('input').checked = on;
        });
        return;
      }
      if ((t = e.target.closest('[data-pick-save]'))) {
        var pk = t.closest('.vid-picker'), note = pk.querySelector('.cert-form-msg');
        var ids = Array.prototype.map.call(pk.querySelectorAll('input[type="checkbox"]:checked'), function (c) { return c.value; });
        t.disabled = true; note.textContent = '저장 중…';
        client.rpc('admin_set_file_viewers', { p_file_id: pk.getAttribute('data-picker'), p_user_ids: ids }).then(function (r) {
          t.disabled = false;
          if (r.error) { note.textContent = r.error.message; return; }
          picking = null; load();
        });
        return;
      }
      if ((t = e.target.closest('[data-toggle]'))) {
        var f = find(t.getAttribute('data-toggle'));
        if (!f.is_active && !(f.viewer_ids || []).length && !window.confirm('아직 고른 사람이 없어요. 그래도 공개할까요? (관리자만 볼 수 있어요)')) return;
        t.disabled = true;
        save(f, { is_active: !f.is_active }).then(function () { load(); });
        return;
      }
      if ((t = e.target.closest('[data-edit]'))) {
        editing = editing === t.getAttribute('data-edit') ? null : t.getAttribute('data-edit');
        picking = null; draw(); return;
      }
      if (e.target.closest('[data-cancel-edit]')) { editing = null; draw(); return; }
      if ((t = e.target.closest('[data-preview]'))) {
        var pv = find(t.getAttribute('data-preview'));
        signedSources(pv, 300).then(function (srcs) { openViewer(pv, srcs, '관리자 미리 보기'); },
          function () { window.alert('열지 못했어요. 잠시 뒤 다시 해 주세요'); });
        return;
      }
      if ((t = e.target.closest('[data-delete]'))) {
        var dv = find(t.getAttribute('data-delete'));
        if (!window.confirm('"' + dv.title + '" 자료를 지울까요? 파일도 함께 지워지고 되돌릴 수 없어요')) return;
        t.disabled = true;
        var paths = dv.storage_path ? partsOf(dv).map(function (p) { return p.path; }) : [];
        var rm = paths.length ? client.storage.from(BUCKET).remove(paths) : Promise.resolve({});
        rm.then(function (r) {
          if (r && r.error) throw new Error(r.error.message);
          return client.rpc('admin_delete_file', { p_id: dv.id });
        }).then(function (r) {
          if (r && r.error) throw new Error(r.error.message);
          load();
        }).catch(function (err) { t.disabled = false; window.alert('지우지 못했어요: ' + err.message); });
      }
    });

    load();
  }

  return { renderMember: renderMember, renderAdmin: renderAdmin };
})();
