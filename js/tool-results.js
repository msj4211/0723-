// 자가 컨디션 체크 · 이어 리딩 가이드 결과 저장 (2026-12-02)
// - 도구 화면(iframe, 같은 주소)이 window.parent.ToolResults.save(...)로 결과를 저장한다
// - '저장한 결과'(#/records) 페이지에서 저장한 사람 본인 기록만 보고, 다시 열고, 지운다
// - 다시 열 때는 sessionStorage에 결과를 넣어 두고 도구 페이지로 이동한다
//   ear-check  → earCheckResult + earCheckOpenSaved (result.html을 바로 띄움)
//   ear-reading → earReadingRestore (체크 상태를 그대로 되살림)
window.ToolResults = (function () {
  var TOOLS = {
    'ear-check': { ko: '자가 컨디션 체크', en: 'Self Condition Check' },
    'ear-reading': { ko: '이어 리딩 가이드', en: 'Ear Reading Guide' }
  };
  function en() { return window.currentLanguage === 'en'; }
  function L(ko, e) { return en() ? e : ko; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function client() { return window.supabaseClient; }

  // 지금 저장할 수 있는지: 'ok' | 'login' (로그인 안 함) | 'pending' (승인 전)
  function canSave() {
    var s = window.AccessControl && window.AccessControl.getCurrentState();
    if (s === 'approved') return 'ok';
    if (s === 'pending' || s === 'suspended') return 'pending';
    return 'login';
  }

  // 결과 저장. id를 주면 그 기록을 고친다. → Promise<id>
  function save(tool, clientName, careDate, data, id) {
    if (!TOOLS[tool]) return Promise.reject(new Error('bad tool'));
    var row = {
      tool: tool,
      client_name: String(clientName || '').trim().slice(0, 40),
      care_date: String(careDate || '').slice(0, 20),
      data: data || {}
    };
    var q = id
      ? client().from('tool_results').update(row).eq('id', id).select('id').single()
      : client().from('tool_results').insert(row).select('id').single();
    return q.then(function (r) {
      if (r.error) throw r.error;
      return r.data.id;
    });
  }

  function openLogin() {
    if (window.Auth && window.Auth.openModal) window.Auth.openModal('login');
  }

  function openSaved(row) {
    try {
      if (row.tool === 'ear-check') {
        sessionStorage.setItem('earCheckResult', JSON.stringify(row.data || {}));
        sessionStorage.setItem('earCheckOpenSaved', row.id);
        window.location.hash = '#/ear-check';
      } else {
        sessionStorage.setItem('earReadingRestore', JSON.stringify({ id: row.id, data: row.data || {} }));
        window.location.hash = '#/ear-reading';
      }
    } catch (e) {
      window.alert(L('이 브라우저에서는 열 수 없어요.', 'This browser can’t open it.'));
    }
  }

  function fmtSaved(v) {
    var d = new Date(v);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function summary(row) {
    var d = row.data || {};
    if (row.tool === 'ear-reading') {
      var n = (d.sym || []).length, m = Object.keys(d.pts || {}).length;
      return L('증상 ' + n + '개 · 반응 혈자리 ' + m + '개', n + ' symptoms · ' + m + ' reacting points');
    }
    return d.age ? L('나이 ' + d.age, 'Age ' + d.age) : '';
  }

  // 저장한 결과 페이지
  function renderPage(container) {
    var tab = 'ear-check';
    try { tab = sessionStorage.getItem('recordsTab') || tab; } catch (e) {}
    var rows = [], q = '';
    container.innerHTML =
      '<div class="section-title"><h2>' + L('저장한 결과', 'Saved results') + '</h2></div>' +
      '<p class="rec-help">' + L('내가 저장한 결과만 보여요. 다른 원장님은 볼 수 없어요.', 'Only you can see results you saved.') + '</p>' +
      '<div class="rec-tabs" role="tablist"></div>' +
      '<input class="rec-search" type="search" placeholder="' + esc(L('고객 이름으로 찾기', 'Search by client name')) + '">' +
      '<div class="admin-card rec-list"><p class="admin-loading">' + L('불러오는 중…', 'Loading…') + '</p></div>';
    var tabs = container.querySelector('.rec-tabs');
    var list = container.querySelector('.rec-list');

    function drawTabs() {
      tabs.innerHTML = Object.keys(TOOLS).map(function (k) {
        var c = rows.filter(function (r) { return r.tool === k; }).length;
        return '<button type="button" role="tab" class="rec-tab' + (k === tab ? ' is-active' : '') + '" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' +
          esc(L(TOOLS[k].ko, TOOLS[k].en)) + ' <em>' + c + '</em></button>';
      }).join('');
    }
    function drawList() {
      var shown = rows.filter(function (r) {
        return r.tool === tab && (!q || (r.client_name || '').toLowerCase().indexOf(q) !== -1);
      });
      if (!shown.length) {
        var go = tab === 'ear-check' ? '#/ear-check' : '#/ear-reading';
        list.innerHTML = '<p class="admin-empty">' + (q ? L('찾는 고객이 없어요.', 'No matching client.') :
          L('아직 저장한 결과가 없어요.', 'No saved results yet.') + '<br><a href="' + go + '">' +
          esc(L(TOOLS[tab].ko, TOOLS[tab].en)) + L(' 하러 가기', ' — start now') + '</a>') + '</p>';
        return;
      }
      list.innerHTML = shown.map(function (r) {
        var s = summary(r);
        return '<div class="rec-row" data-id="' + esc(r.id) + '">' +
          '<div class="rec-main">' +
            '<strong>' + esc(r.client_name || L('이름 없음', 'No name')) + '</strong>' +
            (r.care_date ? '<span class="rec-date">' + esc(r.care_date) + '</span>' : '') +
            (s ? '<span class="rec-sum">' + esc(s) + '</span>' : '') +
            '<span class="rec-saved">' + L('저장 ', 'Saved ') + fmtSaved(r.updated_at || r.created_at) + '</span>' +
          '</div>' +
          '<div class="rec-actions">' +
            '<button type="button" class="admin-btn admin-btn--approve" data-act="open">' + L('열기', 'Open') + '</button>' +
            '<button type="button" class="admin-btn admin-btn--reject" data-act="delete">' + L('삭제', 'Delete') + '</button>' +
          '</div></div>';
      }).join('');
    }

    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (!b) return;
      tab = b.getAttribute('data-tab');
      try { sessionStorage.setItem('recordsTab', tab); } catch (err) {}
      drawTabs(); drawList();
    });
    container.querySelector('.rec-search').addEventListener('input', function (e) {
      q = e.target.value.trim().toLowerCase();
      drawList();
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var id = b.closest('.rec-row').getAttribute('data-id');
      var row = rows.filter(function (r) { return r.id === id; })[0];
      if (!row) return;
      if (b.getAttribute('data-act') === 'open') { openSaved(row); return; }
      if (!window.confirm(L('이 결과를 삭제할까요? 되돌릴 수 없어요.', 'Delete this result? This can’t be undone.'))) return;
      client().from('tool_results').delete().eq('id', id).then(function (r) {
        if (r.error) { window.alert(L('삭제하지 못했어요.', 'Couldn’t delete.')); return; }
        rows = rows.filter(function (x) { return x.id !== id; });
        drawTabs(); drawList();
      });
    });

    client().from('tool_results').select('id, tool, client_name, care_date, data, created_at, updated_at')
      .order('created_at', { ascending: false }).then(function (r) {
        if (r.error) { list.innerHTML = '<p class="admin-empty">' + L('불러오지 못했어요. 새로고침해 주세요.', 'Couldn’t load. Please refresh.') + '</p>'; return; }
        rows = r.data || [];
        drawTabs(); drawList();
      });
    drawTabs();
  }

  return { save: save, canSave: canSave, openLogin: openLogin, renderPage: renderPage };
})();
