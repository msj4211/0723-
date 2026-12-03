// 메인 화면 가입 안내 팝업(2026-12-01).
// - 로그인하지 않은 방문자가 메인(#/)에 들어오면 한 번 띄운다.
// - 메인에 들어올 때마다(새로고침·다른 페이지에서 메인으로 돌아올 때 포함) 뜬다.
//   '오늘 하루 그만 보기'에 체크하고 닫으면 그날 밤 12시까지 다시 뜨지 않는다(localStorage).
// - 문구는 js/translations.js 의 welcomePopup* / accessBenefit* 키를 쓴다.
// - 사이트 콘텐츠는 730스킨이어테라피 팀(유료 가맹) 멤버 전용이라는 것을 함께 알린다.
(function () {
  var HIDE_UNTIL_KEY = 'welcomePopupHideUntil';
  var timer = null;
  var overlay = null;

  function storageGet(store, key) {
    try { return window[store].getItem(key); } catch (e) { return null; }
  }
  function storageSet(store, key, value) {
    try { window[store].setItem(key, value); } catch (e) { /* 저장이 막힌 브라우저는 무시 */ }
  }

  function isHome() {
    var h = window.location.hash || '';
    return h === '' || h === '#' || h === '#/';
  }

  function hiddenToday() {
    var until = Number(storageGet('localStorage', HIDE_UNTIL_KEY) || 0);
    return until > Date.now();
  }

  function isLoggedOut() {
    return !!(window.AccessControl && window.AccessControl.getCurrentState() === 'loggedOut');
  }

  // 바로 체크할 수 있는 도구 화면 (링크로 받아서 처음 들어오는 경우가 많다)
  var FREE_TOOLS = ['ear-check', 'body-check'];
  function routeName() { return (window.location.hash || '').replace(/^#\/?/, '').split('?')[0]; }
  function isFreeTool() { return FREE_TOOLS.indexOf(routeName()) !== -1; }
  // 메인이 아니어도, 링크로 들어와 처음 본 화면이면 이번 방문에 한 번 띄운다
  var ENTRY_KEY = 'welcomePopupEntryShown';
  var entryRoute = routeName();
  function isEntryPage() {
    return routeName() === entryRoute && storageGet('sessionStorage', ENTRY_KEY) !== '1';
  }

  function shouldShow() {
    return (isHome() || isEntryPage()) && isLoggedOut() && !hiddenToday() && !overlay;
  }

  var hideTodayBox = null;

  // 닫을 때 '오늘 하루 그만 보기'가 체크돼 있으면 그날 자정까지 숨긴다.
  function close() {
    if (!overlay) return;
    if (hideTodayBox && hideTodayBox.checked) {
      var end = new Date();
      end.setHours(24, 0, 0, 0);
      storageSet('localStorage', HIDE_UNTIL_KEY, String(end.getTime()));
    }
    overlay.remove();
    overlay = null;
    hideTodayBox = null;
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', onKey);
  }

  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function show() {
    if (!shouldShow()) return;
    if (!isHome()) storageSet('sessionStorage', ENTRY_KEY, '1');
    var t = window.t;
    var onTool = isFreeTool();

    overlay = el('div', 'welcome-popup-overlay');
    var box = el('div', 'welcome-popup');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'welcome-popup-title');

    var closeBtn = el('button', 'welcome-popup-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t('welcomePopupClose'));
    closeBtn.addEventListener('click', close);
    box.appendChild(closeBtn);

    box.appendChild(el('p', 'welcome-popup-eyebrow', t('welcomePopupEyebrow')));
    var title = el('h2', 'welcome-popup-title');
    title.id = 'welcome-popup-title';
    title.innerHTML = t('welcomePopupTitle');
    box.appendChild(title);
    box.appendChild(el('p', 'welcome-popup-sub', t('welcomePopupSub')));

    var list = el('ul', 'welcome-popup-list');
    ['accessBenefit1', 'accessBenefit2', 'accessBenefit3', 'accessBenefit4', 'accessBenefit5'].forEach(function (key) {
      list.appendChild(el('li', null, t(key)));
    });
    box.appendChild(list);
    box.appendChild(el('p', 'welcome-popup-note', t('accessBenefitNote')));
    if (onTool) box.appendChild(el('p', 'welcome-popup-tool-note', t('welcomePopupToolNote')));

    var actions = el('div', 'welcome-popup-actions');
    // 사이트 콘텐츠는 팀(유료 가맹) 멤버 전용이라, 처음 온 사람에게는 팀 안내·신청(#/apply)을
    // 먼저 보여 주고, 이미 팀 멤버인 사람은 회원가입으로 가게 한다.
    var signup = el('button', 'welcome-popup-signup', t('welcomePopupSignup'));
    signup.type = 'button';
    signup.addEventListener('click', function () {
      close();
      window.location.hash = '#/apply';
    });
    var memberSignup = el('button', 'welcome-popup-later', t('welcomePopupMemberSignup'));
    memberSignup.type = 'button';
    memberSignup.addEventListener('click', function () {
      close();
      if (window.Auth) window.Auth.openModal('signup');
    });
    actions.appendChild(signup);
    actions.appendChild(memberSignup);
    if (onTool) {
      var toolGo = el('button', 'welcome-popup-tool-go', t('welcomePopupToolGo'));
      toolGo.type = 'button';
      toolGo.addEventListener('click', close);
      actions.appendChild(toolGo);
    }
    box.appendChild(actions);

    var footer = el('div', 'welcome-popup-footer');
    var label = el('label', 'welcome-popup-check');
    hideTodayBox = document.createElement('input');
    hideTodayBox.type = 'checkbox';
    label.appendChild(hideTodayBox);
    label.appendChild(el('span', null, t('welcomePopupHideToday')));
    var closeText = el('button', 'welcome-popup-close-text', t('welcomePopupClose'));
    closeText.type = 'button';
    closeText.addEventListener('click', close);
    footer.appendChild(label);
    footer.appendChild(closeText);
    box.appendChild(footer);

    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');
    document.addEventListener('keydown', onKey);
    signup.focus();
  }

  function schedule() {
    if (timer) window.clearTimeout(timer);
    // 메인 화면이 먼저 보이고 잠깐 뒤에 뜨게 한다.
    timer = window.setTimeout(show, 1200);
  }

  function init() {
    if (!window.AccessControl) return;
    window.AccessControl.onStateChange(function (state) {
      if (state === 'loggedOut') schedule();
      else close();
    });
    window.addEventListener('hashchange', function () {
      if (isHome()) schedule();
      else if (!isEntryPage()) close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
