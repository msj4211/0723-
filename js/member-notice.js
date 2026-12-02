// 회원 공지 팝업 (2026-12-02)
// - 로그인한 승인 회원에게, 관리자 화면에서 켜 둔 공지를 팝업으로 보여 준다
// - 손님(로그인 안 한 방문자)에게는 뜨지 않는다 (서버 함수도 승인 회원에게만 돌려준다)
// - '닫기'는 이번 접속 동안만 숨긴다. '다시 보지 않기'에 체크하고 닫으면 그 공지는 다시 뜨지 않는다
//   (공지를 고쳐 저장하면 다시 뜬다)
// - 모양은 welcome-popup 스타일을 같이 쓴다
(function () {
  var SEEN_SESSION = 'memberNoticeClosed';
  var HIDE_PREFIX = 'memberNoticeHide:';
  var overlay = null, hideBox = null, queue = [], loadedFor = null, timer = null;

  function sGet(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
  function sSet(store, k, v) { try { window[store].setItem(k, v); } catch (e) { /* 무시 */ } }

  function key(n) { return n.id + '@' + n.updated_at; }
  function closedThisSession() {
    try { return JSON.parse(sGet('sessionStorage', SEEN_SESSION) || '[]'); } catch (e) { return []; }
  }
  function isHidden(n) {
    return sGet('localStorage', HIDE_PREFIX + key(n)) === '1' || closedThisSession().indexOf(key(n)) !== -1;
  }

  function el(tag, cls, text) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text != null) d.textContent = text;
    return d;
  }

  function close() {
    if (!overlay) return;
    var n = overlay.__notice;
    if (n) {
      if (hideBox && hideBox.checked) sSet('localStorage', HIDE_PREFIX + key(n), '1');
      var list = closedThisSession();
      list.push(key(n));
      sSet('sessionStorage', SEEN_SESSION, JSON.stringify(list));
    }
    overlay.remove();
    overlay = null;
    hideBox = null;
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', onKey);
    if (!opts.preview) window.setTimeout(next, 300);
  }
  var opts = {};
  function onKey(e) { if (e.key === 'Escape') close(); }

  // 공지 하나를 띄운다. preview=true면 관리자 미리보기(숨김 기록을 남기지 않음)
  function show(n, preview) {
    if (overlay) return;
    opts = { preview: !!preview };
    var en = window.currentLanguage === 'en';
    overlay = el('div', 'welcome-popup-overlay member-notice-overlay');
    overlay.__notice = preview ? null : n;
    var box = el('div', 'welcome-popup member-notice');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'member-notice-title');

    var x = el('button', 'welcome-popup-close', '×');
    x.type = 'button';
    x.setAttribute('aria-label', en ? 'Close' : '닫기');
    x.addEventListener('click', close);
    box.appendChild(x);

    box.appendChild(el('p', 'welcome-popup-eyebrow', en ? 'NOTICE' : '공지'));
    var h = el('h2', 'welcome-popup-title', n.title);
    h.id = 'member-notice-title';
    box.appendChild(h);
    if (n.body) box.appendChild(el('p', 'member-notice-body', n.body));

    if (n.link_url && /^https?:\/\//i.test(n.link_url)) {
      var actions = el('div', 'welcome-popup-actions');
      var a = el('a', 'welcome-popup-signup member-notice-link', n.link_label || (en ? 'Open' : '바로가기'));
      a.href = n.link_url;
      a.target = '_blank';
      a.rel = 'noopener';
      actions.appendChild(a);
      box.appendChild(actions);
    }

    var footer = el('div', 'welcome-popup-footer');
    if (!preview) {
      var label = el('label', 'welcome-popup-check');
      hideBox = document.createElement('input');
      hideBox.type = 'checkbox';
      label.appendChild(hideBox);
      label.appendChild(el('span', null, en ? "Don't show again" : '다시 보지 않기'));
      footer.appendChild(label);
    } else {
      footer.appendChild(el('span', 'member-notice-preview-tag', '미리보기'));
    }
    var c = el('button', 'welcome-popup-close-text', en ? 'Close' : '닫기');
    c.type = 'button';
    c.addEventListener('click', close);
    footer.appendChild(c);
    box.appendChild(footer);

    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');
    document.addEventListener('keydown', onKey);
    c.focus();
  }

  function next() {
    // 가입 안내 팝업이 떠 있으면 겹치지 않게 기다린다
    if (overlay || document.querySelector('.welcome-popup-overlay')) return;
    while (queue.length && isHidden(queue[0])) queue.shift();
    if (queue.length) show(queue.shift());
  }

  function load(session) {
    var client = window.supabaseClient;
    var uid = session && session.user && session.user.id;
    if (!client || !uid || loadedFor === uid) return;
    loadedFor = uid;
    client.rpc('list_active_notices').then(function (r) {
      if (r.error || !r.data) return;
      queue = r.data.slice().reverse(); // 오래된 공지부터
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(next, 1200);
    }, function () { /* 공지를 못 불러와도 사이트는 그대로 */ });
  }

  function init() {
    if (!window.AccessControl) return;
    window.AccessControl.onStateChange(function (state, profile, session) {
      if (state === 'approved') load(session);
      else { loadedFor = null; queue = []; if (overlay) { overlay.__notice = null; close(); } }
    });
  }

  window.MemberNotice = { preview: function (n) { show(n, true); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
