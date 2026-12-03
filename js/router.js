(function () {
  var routes = {
    '': window.Pages.home,
    'ear-check': window.Pages.earCheck,
    'ear-reading': window.Pages.earReading,
    'diary': window.Pages.diary,
    'trouble': window.Pages.trouble,
    'body-check': window.Pages.bodyCheck,
    'consent': window.Pages.consent,
    'ear-point': window.Pages.earPoint,
    'ear-point-detail': window.Pages.earPointDetail,
    'seminar': window.Pages.seminar,
    'products': window.Pages.products,
    'recommend/sleep': window.Pages.recommendSleep,
    'recommend/calm': window.Pages.recommendCalm,
    'recommend/digest': window.Pages.recommendDigest,
    'recommend/fatigue': window.Pages.recommendFatigue,
    'recommend/shoulder': window.Pages.recommendShoulder,
    'recommend/women': window.Pages.recommendWomen,
    'search': window.Pages.search,
    'favorites': window.Pages.favorites,
    'mypage': window.Pages.mypage,
    'admin': window.Pages.admin,
    'admin-orders': window.Pages.adminOrders,
    'admin-apply': window.Pages.adminApply,
    'apply': window.Pages.apply,
    'certified': window.Pages.certified,
    'admin-certified': window.Pages.adminCertified,
    'videos': window.Pages.videos,
    'admin-videos': window.Pages.adminVideos,
    'privacy': window.Pages.privacy,
    'files': window.Pages.files,
    'admin-files': window.Pages.adminFiles,
    'admin-activity': window.Pages.adminActivity,
    'admin-notices': window.Pages.adminNotices,
    'records': window.Pages.records,
    'shop': window.Pages.shop,
    'product-detail': window.Pages.productDetail
  };

  // "#/ear-point/sleep"처럼 이어포인트 id가 뒤에 붙는 상세페이지 주소.
  // 나머지 라우트는 전부 고정 문자열이라 routes 맵 조회만으로 충분하지만,
  // 이 라우트만 id가 가변적이라 별도로 접두사를 떼어내 처리한다.
  var EAR_POINT_DETAIL_PREFIX = 'ear-point/';

  var app = document.getElementById('app');

  // #app 엘리먼트 자체는 라우트가 바뀌어도 DOM에서 사라지지 않고 계속
  // 재사용되기 때문에, "이 렌더링이 아직 화면에 유효한가"를 isConnected로
  // 판단할 수 없다. 라우트가 바뀔 때마다 값을 올려서, 비동기 작업(예:
  // 교육생 승인 상태 확인) 도중 다른 페이지로 이동했는지 감지하는 데 쓴다.
  window.__routeToken = 0;

  // "#/ear-point?point=knee"처럼 라우트 뒤에 쿼리 문자열이 붙을 수 있어,
  // 라우트 이름과 쿼리 문자열을 분리해서 돌려준다. "#/ear-point/sleep"
  // 같은 상세페이지 주소는 routeName을 'ear-point-detail'로 정규화하고
  // id를 pointId로 따로 돌려준다.
  function parseHash() {
    // 검색용 페이지(/certified/ 등)에서 # 없이 열면 그 페이지의 라우트로 시작한다
    var raw = window.location.hash ? window.location.hash.replace(/^#\/?/, '') : (window.SEO_ROUTE || '');
    var qIndex = raw.indexOf('?');
    var routeName = qIndex === -1 ? raw : raw.slice(0, qIndex);
    var queryString = qIndex === -1 ? '' : raw.slice(qIndex + 1);

    if (routeName.indexOf('product/') === 0) {
      var productId = routeName.slice('product/'.length);
      if (productId && productId.indexOf('/') === -1) {
        return { routeName: 'product-detail', queryString: queryString, pointId: productId };
      }
    }

    if (routeName.indexOf(EAR_POINT_DETAIL_PREFIX) === 0) {
      var pointId = routeName.slice(EAR_POINT_DETAIL_PREFIX.length);
      if (pointId && pointId.indexOf('/') === -1) {
        return { routeName: 'ear-point-detail', queryString: queryString, pointId: pointId };
      }
    }

    return {
      routeName: routes.hasOwnProperty(routeName) ? routeName : '',
      queryString: queryString,
      pointId: null
    };
  }

  function updateActiveNav(routeName) {
    var activeRoute = routeName === '' ? 'home' : routeName;
    if (activeRoute === 'ear-point-detail') activeRoute = 'ear-point';
    if (activeRoute === 'product-detail') activeRoute = 'shop';
    if (activeRoute === 'admin' || activeRoute === 'admin-orders' || activeRoute === 'admin-apply' || activeRoute === 'admin-certified' || activeRoute === 'admin-videos' || activeRoute === 'admin-files' || activeRoute === 'admin-activity' || activeRoute === 'admin-notices' || activeRoute === 'records' || activeRoute === 'favorites') activeRoute = 'mypage';
    document.querySelectorAll('[data-route]').forEach(function (link) {
      if (link.dataset.route === activeRoute) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
    // 묶음 메뉴(고객 관리 · 이어테라피) 안의 항목이 지금 페이지면 묶음 버튼도 표시한다.
    document.querySelectorAll('.nav-group').forEach(function (group) {
      group.classList.toggle('has-current', !!group.querySelector('.nav-sub a[aria-current="page"]'));
    });
  }

  function renderRoute() {
    window.__routeToken++;
    var parsed = parseHash();
    routes[parsed.routeName](app, parsed.queryString, parsed.pointId);
    updateActiveNav(parsed.routeName);
    // 라우트 콘텐츠는 매번 innerHTML로 새로 그려지므로, 현재 선택된 언어를
    // 새로 생긴 data-i18n 요소에도 다시 적용해야 한다.
    if (window.applyTranslations) window.applyTranslations(app);
    window.scrollTo(0, 0);
    if (window.HeaderScroll) window.HeaderScroll.reset();
  }

  window.addEventListener('hashchange', renderRoute);
  renderRoute();

  // 언어를 바꾸면, 글자를 그릴 때 언어를 정하는 화면(검색 결과, 전용몰, 관리자 등)이
  // 바뀐 언어로 다시 보이도록 지금 화면을 다시 그린다.
  // 다이어리·체크 같은 내장 도구 화면은 스스로 언어를 바꾸므로 다시 그리지 않는다.
  var SELF_TRANSLATING = { 'diary': 1, 'trouble': 1, 'consent': 1, 'ear-check': 1, 'ear-reading': 1, 'body-check': 1 };
  if (window.i18nOnLanguageChange) {
    window.i18nOnLanguageChange.push(function () {
      var parsed = parseHash();
      if (SELF_TRANSLATING[parsed.routeName]) return;
      var y = window.scrollY;
      window.__routeToken++;
      routes[parsed.routeName](app, parsed.queryString, parsed.pointId);
      updateActiveNav(parsed.routeName);
      if (window.applyTranslations) window.applyTranslations(app);
      window.scrollTo(0, y);
    });
  }

  var header = document.querySelector('.site-header');
  function syncHeaderHeight() {
    document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
  }
  syncHeaderHeight();

  if (window.ResizeObserver) {
    new ResizeObserver(syncHeaderHeight).observe(header);
  } else {
    window.addEventListener('resize', syncHeaderHeight);
  }
})();
