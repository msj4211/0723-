// 관리자 > 공지 팝업 (2026-12-02)
// 공지를 쓰고 켜면 로그인한 승인 회원에게 팝업으로 뜬다.
window.AdminNotices = (function () {
  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmt(v) {
    var d = new Date(v);
    return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
  }

  function render(container) {
    var client = window.supabaseClient;
    var rows = [];
    container.innerHTML =
      '<div class="section-title"><h2>공지 팝업</h2></div>' +
      '<p class="notice-help">켜 둔 공지는 로그인한 승인 회원에게 팝업으로 떠요. 손님에게는 뜨지 않아요.</p>' +
      '<button type="button" class="admin-btn admin-btn--approve notice-new">+ 새 공지 쓰기</button>' +
      '<div class="notice-form-box"></div>' +
      '<div class="admin-card notice-list"><p class="admin-loading">불러오는 중…</p></div>';
    var listBox = container.querySelector('.notice-list');
    var formBox = container.querySelector('.notice-form-box');

    function load() {
      client.rpc('admin_list_notices').then(function (r) {
        if (r.error) { listBox.innerHTML = '<p class="admin-empty">불러오지 못했어요. 새로고침해 주세요.</p>'; return; }
        rows = r.data || [];
        drawList();
      });
    }

    function drawList() {
      if (!rows.length) { listBox.innerHTML = '<p class="admin-empty">아직 공지가 없어요.</p>'; return; }
      listBox.innerHTML = rows.map(function (n) {
        return '<div class="notice-row" data-id="' + esc(n.id) + '">' +
          '<div class="notice-row-main">' +
            '<span class="notice-badge ' + (n.is_active ? 'on' : 'off') + '">' + (n.is_active ? '켜짐' : '꺼짐') + '</span>' +
            '<strong>' + esc(n.title) + '</strong>' +
            '<span class="notice-date">' + fmt(n.updated_at) + '</span>' +
          '</div>' +
          '<div class="notice-row-actions">' +
            '<button type="button" class="admin-btn" data-act="toggle">' + (n.is_active ? '끄기' : '켜기') + '</button>' +
            '<button type="button" class="admin-btn" data-act="preview">미리보기</button>' +
            '<button type="button" class="admin-btn" data-act="edit">수정</button>' +
            '<button type="button" class="admin-btn admin-btn--reject" data-act="delete">삭제</button>' +
          '</div></div>';
      }).join('');
    }

    function save(n, done) {
      client.rpc('admin_save_notice', {
        p_id: n.id || null, p_title: n.title, p_body: n.body || '',
        p_link_url: n.link_url || null, p_link_label: n.link_label || null, p_is_active: !!n.is_active
      }).then(function (r) {
        if (r.error) {
          var m = String(r.error.message || '');
          window.alert(/link must/.test(m) ? '링크는 https:// 로 시작해야 해요.' : /title/.test(m) ? '제목을 넣어 주세요.' : '저장하지 못했어요. 다시 시도해 주세요.');
          return;
        }
        if (done) done();
        load();
      });
    }

    function openForm(n) {
      n = n || { title: '', body: '', link_url: '', link_label: '', is_active: true };
      formBox.innerHTML =
        '<form class="admin-card notice-form">' +
          '<label>제목<input name="title" maxlength="80" required value="' + esc(n.title) + '"></label>' +
          '<label>내용<textarea name="body" rows="6" placeholder="줄을 바꾸면 팝업에서도 줄이 바뀌어요">' + esc(n.body) + '</textarea></label>' +
          '<label>버튼 링크 (선택)<input name="link_url" type="url" placeholder="https://" value="' + esc(n.link_url) + '"></label>' +
          '<label>버튼 문구 (선택)<input name="link_label" maxlength="30" placeholder="바로가기" value="' + esc(n.link_label) + '"></label>' +
          '<label class="notice-check"><input name="is_active" type="checkbox"' + (n.is_active ? ' checked' : '') + '> 저장하면 바로 켜기</label>' +
          '<div class="notice-form-actions">' +
            '<button type="button" class="admin-btn" data-act="cancel">취소</button>' +
            '<button type="button" class="admin-btn" data-act="preview">미리보기</button>' +
            '<button type="submit" class="admin-btn admin-btn--approve">저장</button>' +
          '</div></form>';
      var f = formBox.querySelector('form');
      function read() {
        return { id: n.id, title: f.title.value.trim(), body: f.body.value, link_url: f.link_url.value.trim(),
          link_label: f.link_label.value.trim(), is_active: f.is_active.checked };
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        save(read(), function () { formBox.innerHTML = ''; });
      });
      f.querySelector('[data-act="cancel"]').addEventListener('click', function () { formBox.innerHTML = ''; });
      f.querySelector('[data-act="preview"]').addEventListener('click', function () {
        var v = read();
        if (!v.title) { window.alert('제목을 넣어 주세요.'); return; }
        window.MemberNotice.preview(v);
      });
      f.title.focus();
    }

    container.querySelector('.notice-new').addEventListener('click', function () { openForm(); });
    listBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var id = b.closest('.notice-row').getAttribute('data-id');
      var n = rows.filter(function (x) { return x.id === id; })[0];
      if (!n) return;
      var act = b.getAttribute('data-act');
      if (act === 'toggle') save(Object.assign({}, n, { is_active: !n.is_active }));
      else if (act === 'preview') window.MemberNotice.preview(n);
      else if (act === 'edit') openForm(n);
      else if (act === 'delete' && window.confirm('이 공지를 삭제할까요?')) {
        client.rpc('admin_delete_notice', { p_id: id }).then(function (r) {
          if (r.error) window.alert('삭제하지 못했어요.');
          load();
        });
      }
    });
    load();
  }

  return { render: render };
})();
