// 관리자 > 회원 방문 기록 (2026-11-27)
// 로그인한 회원이 언제 어떤 페이지에 들어왔는지 본다.
window.AdminActivity = (function () {
  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(v) {
    var d = new Date(v);
    return (d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function dayKey(v) {
    var d = new Date(v);
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function ago(v) {
    var m = Math.floor((Date.now() - new Date(v).getTime()) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) return h + '시간 전';
    return Math.floor(h / 24) + '일 전';
  }
  function who(r) { return r.name || r.nickname || (r.email || '').split('@')[0] || '(이름 없음)'; }
  function label(p) { return window.Activity ? window.Activity.label(p) : p; }

  function render(container) {
    var client = window.supabaseClient;
    var days = 7, member = '', rows = [];
    container.innerHTML =
      '<div class="section-title"><h2>방문 기록</h2></div>' +
      '<div class="admin-card act-stats"><p class="admin-loading">불러오는 중…</p></div>' +
      '<h3 class="act-section">어디서 들어왔나요</h3>' +
      '<div class="admin-card act-sources"><p class="admin-loading">불러오는 중…</p></div>' +
      '<h3 class="act-section">방문자별 동선</h3>' +
      '<div class="admin-card act-journeys"><p class="admin-loading">불러오는 중…</p></div>' +
      '<h3 class="act-section">회원 방문 기록</h3>' +
      '<div class="admin-card act-card"><p class="admin-loading">불러오는 중…</p></div>' +
      '<details class="act-sms"><summary class="act-section">알림 문자 기록</summary><div class="admin-card act-sms-box"><p class="admin-loading">불러오는 중…</p></div></details>';
    var smsBox = container.querySelector('.act-sms-box');
    var SMS_EVENT = { signup: '새 회원 가입', team_application: '팀 신청', seminar_application: '세미나 신청', order: '전용몰 주문', approved: '승인 안내' };
    container.querySelector('.act-sms').addEventListener('toggle', function once(e) {
      if (!e.target.open) return;
      e.target.removeEventListener('toggle', once);
      client.rpc('admin_list_sms_log').then(function (r) {
        if (r.error) { smsBox.innerHTML = '<p class="admin-empty">불러오지 못했어요: ' + esc(r.error.message) + '</p>'; return; }
        var rows = r.data || [];
        if (!rows.length) { smsBox.innerHTML = '<p class="admin-empty">아직 보낸 문자가 없어요</p>'; return; }
        smsBox.innerHTML = '<ul class="act-log">' + rows.map(function (x) {
          var ok = x.status === 'queued' && (x.http_status === null || (x.http_status >= 200 && x.http_status < 300));
          var state = x.status === 'skipped' ? '안 보냄' : (x.status === 'error' ? '오류' : (x.http_status === null ? '보내는 중' : (ok ? '보냄' : '실패 ' + x.http_status)));
          return '<li><span class="act-time">' + esc(fmt(x.created_at)) + '</span><b>' + esc(SMS_EVENT[x.event] || x.event) + '</b>' +
            '<span>' + esc(x.to_masked || '') + '</span><span class="act-sms-state' + (ok ? '' : ' bad') + '">' + esc(state) + '</span>' +
            ((x.detail || (!ok && x.http_body)) ? '<small>' + esc(x.detail || x.http_body) + '</small>' : '') + '</li>';
        }).join('') + '</ul>';
      });
    });
    var statsBox = container.querySelector('.act-stats');
    var statDays = 7;

    function drawStats(st) {
      var daily = st.daily || [], pages = st.pages || [];
      var max = Math.max.apply(null, [1].concat(daily.map(function (d) { return d.visitors; })));
      statsBox.innerHTML =
        '<div class="act-tools"><label>기간 <select data-stat-days>' + [[7, '최근 7일'], [30, '최근 30일'], [90, '최근 90일']].map(function (o) {
          return '<option value="' + o[0] + '"' + (o[0] === statDays ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></label></div>' +
        '<div class="act-nums">' +
        '<div><span>오늘 방문자</span><b>' + st.today_visitors + '</b></div>' +
        '<div><span>오늘 조회수</span><b>' + st.today_views + '</b></div>' +
        '<div><span>기간 방문자</span><b>' + st.visitors + '</b></div>' +
        '<div><span>기간 조회수</span><b>' + st.views + '</b></div>' +
        '</div>' +
        '<div class="act-chart" role="img" aria-label="날짜별 방문자 수">' + daily.map(function (d) {
          var md = String(d.d).slice(5).replace('-', '.').replace(/^0/, '');
          return '<div class="act-bar" title="' + esc(md) + ' 방문자 ' + d.visitors + '명 · 조회 ' + d.views + '"><em>' + (d.visitors || '') + '</em>' +
            '<i style="height:' + Math.round(d.visitors / max * 100) + '%"></i><span>' + (daily.length <= 14 ? esc(md) : '') + '</span></div>';
        }).join('') + '</div>' +
        '<h4 class="act-h">많이 본 페이지</h4>' +
        (pages.length ? '<ol class="act-pages">' + pages.map(function (p) {
          return '<li><span>' + esc(label(p.path)) + '</span><b>' + p.views + '회</b><small>' + p.visitors + '명</small></li>';
        }).join('') + '</ol>' : '<p class="admin-empty">아직 기록이 없어요</p>') +
        '<p class="act-note">로그인 안 한 방문자도 포함해요. 방문자는 브라우저마다 따로 셉니다(같은 사람이 휴대폰과 컴퓨터로 들어오면 2명). 관리자 본인 방문은 세지 않아요. 기록은 이 기능이 생긴 뒤부터 쌓입니다</p>';
    }
    function loadStats() {
      client.rpc('admin_site_stats', { p_days: statDays }).then(function (r) {
        if (!statsBox.isConnected) return;
        if (r.error || !r.data) { statsBox.innerHTML = '<p class="admin-empty">방문 숫자를 불러오지 못했어요' + (r.error ? ': ' + esc(r.error.message) : '') + '</p>'; return; }
        drawStats(r.data);
      });
    }
    statsBox.addEventListener('change', function (e) {
      if (e.target.matches('[data-stat-days]')) { statDays = parseInt(e.target.value, 10) || 7; loadStats(); loadSources(); }
    });
    loadStats();

    // ---------- 유입 경로 (2026-12-20) ----------
    function srcLabel(src) { return window.Activity && window.Activity.sourceLabel ? window.Activity.sourceLabel(src) : (src || ''); }
    var sourcesBox = container.querySelector('.act-sources');
    function loadSources() {
      sourcesBox.innerHTML = '<p class="admin-loading">불러오는 중…</p>';
      client.rpc('admin_site_sources', { p_days: statDays }).then(function (r) {
        if (!sourcesBox.isConnected) return;
        if (r.error) { sourcesBox.innerHTML = '<p class="admin-empty">불러오지 못했어요: ' + esc(r.error.message) + '</p>'; return; }
        var rows = r.data || [];
        var total = rows.reduce(function (n, x) { return n + x.visitors; }, 0) || 1;
        sourcesBox.innerHTML = (rows.length ? '<ul class="act-src">' + rows.map(function (x) {
          var pct = Math.round(x.visitors / total * 100);
          return '<li><span class="act-src-name">' + esc(srcLabel(x.source)) + '</span>' +
            '<span class="act-src-bar"><i style="width:' + pct + '%"></i></span>' +
            '<b>' + x.visitors + '명</b><small>' + pct + '%</small></li>';
        }).join('') + '</ul>' : '<p class="admin-empty">아직 기록이 없어요</p>') +
          '<p class="act-note">위쪽 \'기간\'과 같은 기간이에요. 이 기능은 2026년 12월 20일부터 쌓입니다. 인스타·카카오톡 앱 안에서 링크를 누르면 그 앱으로 잡히고, 문자·메모 등에 붙인 링크나 주소를 직접 친 경우는 \'주소 직접 입력\'으로 잡혀요. 링크 끝에 ?utm_source=이름 을 붙이면 그 이름으로 따로 셀 수 있어요</p>';
      });
    }
    loadSources();

    // ---------- 방문자별 동선 (2026-12-20) ----------
    var jBox = container.querySelector('.act-journeys');
    var jDays = 7, jGuests = true;
    function loadJourneys() {
      jBox.innerHTML = '<p class="admin-loading">불러오는 중…</p>';
      client.rpc('admin_visitor_journeys', { p_days: jDays, p_guests_only: jGuests }).then(function (r) {
        if (!jBox.isConnected) return;
        var tools = '<div class="act-tools"><label>기간 <select data-j-days>' + [[1, '오늘'], [7, '최근 7일'], [30, '최근 30일']].map(function (o) {
            return '<option value="' + o[0] + '"' + (o[0] === jDays ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></label>' +
          '<label class="act-check"><input type="checkbox" data-j-guests' + (jGuests ? ' checked' : '') + '> 로그인한 회원 빼기</label></div>';
        if (r.error) { jBox.innerHTML = tools + '<p class="admin-empty">불러오지 못했어요: ' + esc(r.error.message) + '</p>'; return; }
        var list = r.data || [];
        if (!list.length) { jBox.innerHTML = tools + '<p class="admin-empty">이 기간에 들어온 방문자가 없어요</p>'; return; }
        var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        jBox.innerHTML = tools + '<ul class="act-journey-list">' + list.map(function (v, i) {
          var name = '방문자 ' + (i < 26 ? letters[i] : (i + 1));
          var steps = v.steps || [];
          var badge = v.source ? '<span class="act-badge">' + esc(srcLabel(v.source)) + '</span>' : '';
          var mem = v.member ? '<span class="act-badge act-badge--member">회원</span>' : '';
          return '<li><div class="act-j-head"><b>' + name + '</b><small>#' + esc(v.visitor) + '</small>' + badge + mem +
            '<span class="act-last">' + esc(fmt(v.first_at)) + (steps.length > 1 ? ' ~ ' + esc(fmt(v.last_at).split(' ')[1]) : '') + '</span></div>' +
            '<ol class="act-j-steps">' + steps.map(function (st) {
              return '<li><span class="act-time">' + esc(fmt(st.at).split(' ')[1]) + '</span>' + esc(label(st.path)) + '</li>';
            }).join('') + '</ol></li>';
        }).join('') + '</ul>' +
          '<p class="act-note">최근에 들어온 순서로 100명까지 보여요. 이름은 알 수 없고 브라우저마다 정해지는 번호(#)로만 구분해요. 같은 페이지를 10분 안에 다시 보면 한 번으로 남아요. \'회원\' 표시와 \'로그인한 회원 빼기\'는 2026년 12월 20일 이후 기록부터 정확해요</p>';
      });
    }
    jBox.addEventListener('change', function (e) {
      if (e.target.matches('[data-j-days]')) { jDays = parseInt(e.target.value, 10) || 7; loadJourneys(); }
      if (e.target.matches('[data-j-guests]')) { jGuests = e.target.checked; loadJourneys(); }
    });
    loadJourneys();
    var card = container.querySelector('.act-card');

    function draw() {
      // 회원별 요약
      var byUser = {}, order = [];
      rows.forEach(function (r) {
        if (!byUser[r.user_id]) { byUser[r.user_id] = { r: r, n: 0, pages: {} }; order.push(r.user_id); }
        var u = byUser[r.user_id];
        u.n++;
        u.pages[r.path] = (u.pages[r.path] || 0) + 1;
      });
      var list = member ? rows.filter(function (r) { return r.user_id === member; }) : rows;

      var html =
        '<div class="act-tools">' +
        '<label>기간 <select data-days>' + [[1, '오늘 포함 1일'], [7, '최근 7일'], [30, '최근 30일'], [90, '최근 90일']].map(function (o) {
          return '<option value="' + o[0] + '"' + (o[0] === days ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></label>' +
        '<label>회원 <select data-member><option value="">전체 회원</option>' + order.map(function (id) {
          var r = byUser[id].r;
          return '<option value="' + esc(id) + '"' + (id === member ? ' selected' : '') + '>' + esc(who(r)) + '</option>';
        }).join('') + '</select></label>' +
        '</div>';

      if (!rows.length) {
        card.innerHTML = html + '<p class="admin-empty">이 기간에 들어온 회원 기록이 없어요</p>' +
          '<p class="act-note">기록은 이 기능이 생긴 뒤부터 쌓입니다. 관리자 본인 방문은 남기지 않아요</p>';
        return;
      }

      if (!member) {
        html += '<h3 class="act-h">회원별 · ' + order.length + '명</h3><ul class="act-users">' + order.map(function (id) {
          var u = byUser[id];
          var top = Object.keys(u.pages).sort(function (a, b) { return u.pages[b] - u.pages[a]; }).slice(0, 3)
            .map(function (p) { return label(p); });
          return '<li><button type="button" class="act-user" data-pick="' + esc(id) + '">' +
            '<b>' + esc(who(u.r)) + '</b><span class="act-last">마지막 ' + esc(ago(u.r.created_at)) + '</span>' +
            '<span class="act-sub"><span>' + u.n + '번 방문</span> · ' + top.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join(', ') + '</span></button></li>';
        }).join('') + '</ul>';
      }

      html += '<h3 class="act-h">' + (member ? esc(who(byUser[member].r)) + ' 님 방문 기록' : '최근 기록') + '</h3>';
      var lastDay = '';
      html += '<ul class="act-log">' + list.slice(0, 400).map(function (r) {
        var dk = dayKey(r.created_at), head = '';
        if (dk !== lastDay) { head = '<li class="act-day">' + dk + '</li>'; lastDay = dk; }
        return head + '<li><span class="act-time">' + esc(fmt(r.created_at).split(' ')[1]) + '</span>' +
          (member ? '' : '<b>' + esc(who(r)) + '</b>') + '<span>' + esc(label(r.path)) + '</span></li>';
      }).join('') + '</ul>';
      if (list.length > 400) html += '<p class="act-note">최근 400건만 보여 줍니다</p>';
      html += '<p class="act-note">같은 페이지는 10분에 한 번만 남고, 관리자 본인 방문은 남기지 않아요. 기록은 1년 뒤 지워집니다</p>';
      card.innerHTML = html;
    }

    function load() {
      card.innerHTML = '<p class="admin-loading">불러오는 중…</p>';
      client.rpc('admin_list_page_views', { p_user_id: null, p_days: days }).then(function (r) {
        if (!card.isConnected) return;
        if (r.error) { card.innerHTML = '<p class="admin-empty">불러오지 못했어요: ' + esc(r.error.message) + '</p>'; return; }
        rows = r.data || [];
        if (member && !rows.some(function (x) { return x.user_id === member; })) member = '';
        draw();
      });
    }

    card.addEventListener('change', function (e) {
      if (e.target.matches('[data-days]')) { days = parseInt(e.target.value, 10) || 7; load(); }
      if (e.target.matches('[data-member]')) { member = e.target.value; draw(); }
    });
    card.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (b) { member = b.getAttribute('data-pick'); draw(); card.scrollIntoView({ behavior: 'smooth' }); }
    });
    load();
  }

  return { render: render };
})();
