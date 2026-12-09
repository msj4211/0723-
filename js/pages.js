window.Pages = (function () {
  // ── 공용 XSS 방어 헬퍼 ──────────────────────────────────────────
  // DB(ear_points/ear_point_details/ear_point_related_points)에서 온 값은
  // 원장님이 Supabase 대시보드/SQL Editor에서 직접 입력한다 — 일반 회원은
  // RLS상 이 테이블들에 쓰기 권한이 전혀 없지만, 그래도 텍스트/속성값에
  // '<'/'"' 등이 실수로 섞여 들어가도 HTML로 해석되지 않도록 innerHTML에
  // 넣기 전에 항상 이 함수를 거친다. 회원이 직접 입력하는 개인 메모는
  // 이 함수를 쓰지 않고 계속 textContent로만 표시한다(초기화 상태 유지).
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // href/src에 쓰기 전 스킴을 검증한다. http/https만 허용하고
  // javascript:/data:/vbscript:/file: 등은 전부 차단한다. images/귀.png
  // 같은 상대 경로도 계속 지원해야 하므로, 브라우저의 실제 URL 파서(new
  // URL)로 현재 페이지를 기준 삼아 해석한 뒤 최종 스킴만 확인한다 —
  // "java\tscript:"처럼 문자를 끼워 넣는 흔한 우회도 URL 파서 자체가
  // 공백류 문자를 제거하고 해석하므로 정규식 방식보다 안전하다. 유효하면
  // 원래 문자열(상대 경로 형태 그대로)을 돌려주고, 아니면 null을 돌려준다.
  function safeUrl(value) {
    if (!value) return null;
    var trimmed = String(value).trim();
    if (!trimmed) return null;
    var parsed;
    try {
      parsed = new URL(trimmed, window.location.href);
    } catch (e) {
      return null;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return trimmed;
  }

  function renderHome(container) {
    var purposeCards = [
      // 2026-11-27 메인 버튼을 3개로 줄임. 마음(calm)·피로(fatigue)·목어깨(shoulder)
      // 페이지(#/recommend/...)는 지우지 않고 남겨 두었다 — 다시 넣을 때 아래에 한 줄씩 추가하면 된다.
      //   { key: 'purposeCalm', tone: 'mint', href: '#/recommend/calm' },
      //   { key: 'purposeFatigue', tone: 'coral', href: '#/recommend/fatigue' },
      //   { key: 'purposeShoulder', tone: 'blue', href: '#/recommend/shoulder' },
      { key: 'purposeSleep', tone: 'lavender', href: '#/recommend/sleep' },
      { key: 'purposeDigest', tone: 'yellow', href: '#/recommend/digest' },
      { key: 'purposeWomen', tone: 'pink', href: '#/recommend/women' }
    ];

    var purposeCardsHtml = purposeCards.map(function (card) {
      return '<a href="' + (card.href || '#/ear-point') + '" class="purpose-card purpose-card--' + card.tone + ' reveal">' +
        '<p data-i18n="' + card.key + '">' + window.t(card.key) + '</p>' +
        '</a>';
    }).join('');

    var rollingBannerPhrases = [
      '어려운 피부 앞에서 혼자 고민하지 않게',
      '피부 겉 너머, 몸과 마음까지',
      '고객의 마음을 먼저 읽는 관리',
      '730스킨이어테라피 팀'
    ];

    // 두 그룹을 나란히 이어붙이고 트랙을 -50% 만큼 옮기면, 그룹1이 화면
    // 밖으로 나가는 순간 그룹2가 정확히 그 자리를 채워서 이음새 없이
    // 무한 반복되는 것처럼 보인다.
    var rollingBannerGroupHtml = rollingBannerPhrases.map(function (phrase) {
      return '<span class="rolling-banner-item">' + phrase + '</span>' +
        '<span class="rolling-banner-dot" aria-hidden="true">●</span>';
    }).join('');

    var rollingBannerHtml =
      '<div class="rolling-banner" aria-hidden="true">' +
      '<div class="rolling-banner-track">' +
      '<div class="rolling-banner-group">' + rollingBannerGroupHtml + '</div>' +
      '<div class="rolling-banner-group">' + rollingBannerGroupHtml + '</div>' +
      '</div>' +
      '</div>';

    container.innerHTML = `
      <div class="home-page">
        <section class="hero">
          <div class="hero-inner">
            <div class="hero-content">
              <p class="hero-eyebrow" data-i18n="heroEyebrow">730 SKIN EAR THERAPY</p>
              <h2 class="hero-title" data-i18n="heroTitle">${window.t('heroTitle')}</h2>
              <p class="hero-desc" data-i18n="heroDesc">${window.t('heroDesc')}</p>
              <div class="hero-actions">
                <a href="#/apply" class="hero-btn-primary" data-i18n="heroBtnTeam">${window.t('heroBtnTeam')}</a>
                <a href="#/ear-check" class="hero-btn-secondary" data-i18n="heroBtnPrimary">${window.t('heroBtnPrimary')}</a>
                <a href="#/body-check" class="hero-btn-secondary" data-i18n="heroBtnBodyCheck">${window.t('heroBtnBodyCheck')}</a>
                <a href="#/ear-point" class="hero-btn-secondary" data-i18n="heroBtnSecondary">이어포인트 둘러보기</a>
              </div>
              <p class="hero-check-note" data-i18n="heroEarCheckNote"><b>셀프 컨디션 체크</b>란? 최근 7일 동안의 수면·스트레스·긴장·호흡·속 편안함을 체크해서, 요즘 내 몸 컨디션을 살펴보는 체크예요</p>
              <p class="hero-check-note hero-check-note--next" data-i18n="heroBodyCheckNote"><b>속편한 체크</b>란? 위·장·간·폐·심장·신장 중 요즘 어디가 지쳐 있는지, 생활 속 신호로 살펴보는 체크예요</p>
            </div>
            <div class="hero-visual">
              <img
                src="./images/hero-ear-photo.jpg"
                alt="꽃과 함께 연출된 귀 이미지"
                data-i18n-alt="heroVisualAlt"
                class="hero-visual-image"
              >
            </div>
          </div>
        </section>

        ${rollingBannerHtml}

        <section class="purpose-section">
          <div class="section-heading">
            <h2 data-i18n="purposeHeading">${window.t('purposeHeading')}</h2>
            <p data-i18n="purposeDesc">${window.t('purposeDesc')}</p>
          </div>
          <div class="purpose-grid">${purposeCardsHtml}</div>
        </section>
      </div>
    `;

    if (window.Landing) window.Landing.init(container.querySelector('.home-page'));

    // Landing.init이 .home-page 끝에 자기 섹션을 추가로 붙이므로, 푸터는
    // 그 뒤에 삽입해야 항상 페이지 맨 마지막에 온다.
    container.querySelector('.home-page').insertAdjacentHTML('beforeend', `
      <footer class="home-footer">
        <div class="home-footer-top">
          <div class="home-footer-brand">730 SKIN EAR THERAPY</div>

          <div class="home-footer-nav">
            <p class="home-footer-heading" data-i18n="footerNavHeading">메뉴 바로가기</p>
            <ul class="home-footer-nav-list">
              <li><a href="#/ear-check" data-i18n="footerNavEarCheck">셀프 컨디션 체크</a></li>
              <li><a href="#/body-check" data-i18n="navBodyCheck">속편한 체크</a></li>
              <li><a href="#/ear-point" data-i18n="navEarPoints">이어포인트</a></li>
              <li><a href="#/products" data-i18n="navProducts">상품</a></li>
              <li><a href="#/seminar" data-i18n="footerNavSeminar">세미나 신청</a></li>
            </ul>
          </div>

          <div class="home-footer-social">
            <p class="home-footer-heading" data-i18n="footerSocialHeading">외부 채널</p>
            <ul class="home-footer-social-list">
              <li><a href="https://www.instagram.com/730_skin/" target="_blank" rel="noopener" data-i18n="instagram">Instagram</a></li>
              <li><a href="https://smartstore.naver.com/730pelises" target="_blank" rel="noopener" data-i18n="smartStore">Naver Smart Store</a></li>
            </ul>
          </div>
        </div>

        <div class="home-footer-divider"></div>

        <div class="home-footer-bottom">
          <ul class="home-footer-legal">
            <li data-i18n="terms">이용약관</li>
            <li><a href="#/privacy" data-i18n="privacy">개인정보 처리방침</a></li>
          </ul>
          <p class="home-footer-copyright">© 2026 730 SKIN EAR THERAPY All rights reserved</p>
        </div>
      </footer>
    `);
  }

  // iframe으로 띄우는 도구 페이지(셀프 컨디션 체크·이어 리딩 가이드·PMS 다이어리)는
  // 브라우저가 옛 버전을 저장해 두고 계속 보여주는 경우가 있다. 도구 페이지를
  // 고칠 때마다 이 값을 바꾸면(예: 날짜) 모든 방문자가 새 버전을 바로 받는다.
  var TOOL_PAGE_VERSION = '20261209b';

  function renderEarCheckEmbed(container, queryString) {
    // 이어밸런스 체크(옛 별도 저장소 730skin-check)를 이 저장소의 /ear-check/
    // 폴더로 통합했다 — 이제 항상 같은 origin(현재 페이지 자신)에서 로드되므로
    // 로컬/배포를 구분해 다른 origin을 계산해줄 필요가 없다. 예전 외부 주소
    // (http://localhost:8001/, https://msj4211.github.io/730skin-check/)는
    // 더 이상 쓰지 않는다.
    var EAR_CHECK_ORIGIN = window.location.origin;
    var EAR_CHECK_SRC = '/ear-check/?v=' + TOOL_PAGE_VERSION;
    // '저장한 결과'에서 연 경우: 결과지(result.html)를 바로 띄운다 (tool-results.js 참고)
    try {
      var openSaved = sessionStorage.getItem('earCheckOpenSaved');
      if (openSaved) {
        sessionStorage.removeItem('earCheckOpenSaved');
        sessionStorage.setItem('earCheckSavedId', openSaved);
        EAR_CHECK_SRC = '/ear-check/result.html?v=' + TOOL_PAGE_VERSION;
      }
    } catch (e) {}
    // 원장님 개인 링크(#/ear-check?to=코드)로 들어오면 담당 원장님을 미리 골라 둔다
    var toMatch = /(?:^|&)to=([A-Za-z0-9-]{6,30})(?:&|$)/.exec(queryString || '');
    if (toMatch && EAR_CHECK_SRC.indexOf('/ear-check/?') === 0) EAR_CHECK_SRC += '&to=' + toMatch[1];

    container.innerHTML = `
      <div class="iframe-page">
        <iframe
          class="embed-frame"
          src="${EAR_CHECK_SRC}"
          title="셀프 컨디션 체크 결과지"
          loading="lazy"></iframe>
      </div>
    `;

    var frame = container.querySelector('.embed-frame');
    var hasLoadedOnce = false;
    var myToken = window.__routeToken;
    function isStale() { return myToken !== window.__routeToken; }

    // 이전 라우트 진입 때 등록해둔 리스너/훅이 남아있으면 정리한다(재진입 시 중복 방지).
    if (window.__earCheckMessageHandler) {
      window.removeEventListener('message', window.__earCheckMessageHandler);
      window.__earCheckMessageHandler = null;
    }
    if (window.__earCheckLanguageHook && window.i18nOnLanguageChange) {
      var prevHookIdx = window.i18nOnLanguageChange.indexOf(window.__earCheckLanguageHook);
      if (prevHookIdx !== -1) window.i18nOnLanguageChange.splice(prevHookIdx, 1);
      window.__earCheckLanguageHook = null;
    }

    // 메인 사이트 헤더의 한국어/EN 버튼으로 정해진 현재 언어를 iframe에
    // 그대로 전달한다. targetOrigin을 730skin-check의 실제 배포 주소로
    // 고정해(별표 사용 안 함) 다른 origin으로는 이 메시지가 새어나가지
    // 않게 한다.
    function sendLanguage() {
      if (isStale() || !frame.contentWindow) return;
      frame.contentWindow.postMessage({
        source: '730-main-site',
        type: 'language-change',
        language: window.currentLanguage
      }, EAR_CHECK_ORIGIN);
    }

    // 체크리스트 → 결과지로 iframe 내부에서 페이지가 바뀌면 콘텐츠 높이도 크게
    // 달라진다(체크리스트는 길고, 결과지는 훨씬 짧다). contentDocument 직접 접근은
    // 로컬 개발 서버처럼 부모와 origin이 다른 환경에서 항상 실패하므로, iframe
    // 문서(730skin-check/index.html, result.html)가 보내는 postMessage로 실제
    // 높이를 전달받아 반영한다 — origin에 상관없이 항상 동작한다.
    // 높이 메시지·ready 메시지 둘 다 730skin-check(EAR_CHECK_ORIGIN)에서
    // 왔는지, 그리고 실제로 이 iframe(frame.contentWindow)에서 왔는지
    // 확인한 뒤에만 처리한다. 라우트를 벗어난 뒤에도 이 리스너가 한동안
    // 등록된 채 남아있을 수 있어(다음 진입 시 위에서 정리됨), 메시지가
    // 들어오는 시점에 isStale()이면 스스로 리스너를 제거해 정리한다.
    var messageHandler = function (e) {
      if (isStale()) {
        window.removeEventListener('message', messageHandler);
        return;
      }
      if (e.origin !== EAR_CHECK_ORIGIN) return;
      if (e.source !== frame.contentWindow) return;
      if (!e.data) return;

      if (e.data.source === '730skin-check-embed') {
        if (!frame.isConnected) return;
        if (typeof e.data.height === 'number' && e.data.height > 0) {
          frame.style.minHeight = '0';
          frame.style.height = e.data.height + 'px';
        }
        return;
      }

      // index.html이 처음 뜨거나, "결과 확인하기"로 result.html이 새로
      // 로드될 때마다 730skin-check가 이 메시지를 보내온다 — 그때마다
      // 현재 언어를 다시 알려줘서 result.html도 같은 언어로 보이게 한다.
      if (e.data.source === '730-skin-check' && e.data.type === 'ready') {
        sendLanguage();
      }
    };
    window.__earCheckMessageHandler = messageHandler;
    window.addEventListener('message', messageHandler);

    // 메인 사이트 언어가 바뀌면(헤더의 한국어/EN 버튼) iframe을 새로고침하지
    // 않고 postMessage로만 알려서, 작성 중이던 이름·나이·날짜·성별·응답이
    // 초기화되지 않게 한다. 기존 __earPointLanguageHook 등과 동일하게
    // 라우트를 재방문할 때마다 이전 훅이 계속 쌓이지 않도록 매번 교체한다.
    var languageHook = function () {
      if (isStale()) {
        if (window.i18nOnLanguageChange) {
          var idx = window.i18nOnLanguageChange.indexOf(languageHook);
          if (idx !== -1) window.i18nOnLanguageChange.splice(idx, 1);
        }
        return;
      }
      sendLanguage();
    };
    window.__earCheckLanguageHook = languageHook;
    if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(languageHook);

    frame.addEventListener('load', function () {
      if (isStale()) return;

      // 같은 origin으로 배포된 경우, postMessage 스크립트가 실행되기 전
      // 첫 시점에 한 번 더 시도해 초기 여백을 최소화하는 보조 수단이다.
      try {
        var docHeight = frame.contentDocument.documentElement.scrollHeight;
        frame.style.minHeight = '0';
        frame.style.height = docHeight + 'px';
      } catch (e) {
        // cross-origin: 접근 불가, 위 postMessage 응답을 기다린다.
      }

      // iframe 문서가 새로 뜰 때마다(첫 로드, 또는 결과 확인하기로 인한
      // result.html 이동) 현재 언어를 알려준다. iframe 쪽도 ready
      // 메시지로 다시 요청하므로 이중으로 보장된다.
      sendLanguage();

      // 730skin-check는 "결과 확인하기" 클릭 시 result.html로 실제 페이지
      // 이동을 하므로, 그 순간 iframe에도 load 이벤트가 다시 발생한다.
      // cross-origin이라 iframe 내부(#ear-check-result 같은 요소)에는
      // 접근할 수 없지만, 이 load 이벤트 자체는 부모 문서에서 항상 감지되므로
      // 이걸 "결과 화면이 떴다"는 신호로 사용해 iframe을 화면 안으로 스크롤한다.
      // 첫 로드(설문 화면이 처음 뜨는 시점)는 라우터가 이미 맨 위로 스크롤해둔
      // 상태라 건너뛴다.
      if (hasLoadedOnce) {
        window.requestAnimationFrame(function () {
          frame.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      hasLoadedOnce = true;
    });
  }

  // 이어 리딩 가이드: 고객 이야기 + 이어리플렉서 반응 혈자리로 상태 흐름을 읽고
  // 이어테라피볼 부착 혈자리를 추천하는 도구. /ear-reading/ 페이지를 iframe으로
  // 띄우며, checkEducationAccess()로 감싸 승인된 교육생에게만 보인다.
  // 도구 안에서 결과 칸이 고정(sticky)되도록 iframe은 화면 높이만큼만 잡고
  // 안쪽에서 스크롤한다.
  // PMS 다이어리: 먹은 것·트러블·생리 주기를 같이 기록하는 고객용 도구.
  // 기록은 고객 휴대폰(브라우저)에만 저장되고 서버로 보내지 않는다.
  // /diary/ 주소로 직접 열어도(로그인 없이) 쓸 수 있다.
  function renderDiaryEmbed(container) {
    container.innerHTML = `
      <div class="iframe-page is-fullheight">
        <iframe
          class="embed-frame diary-frame"
          src="/diary/?v=${TOOL_PAGE_VERSION}"
          title="730 PMS 다이어리"
          loading="lazy"></iframe>
      </div>
    `;
    setupEmbedHeaderAutoHide(container.querySelector('.diary-frame'));
  }

  // 트러블 다이어리: 남녀 모두 쓰는 일반 트러블 기록(생리 주기 없음).
  // 기록은 고객 휴대폰에만 저장된다. /trouble/ 주소로 로그인 없이도 쓸 수 있다.
  function renderTroubleEmbed(container) {
    container.innerHTML = `
      <div class="iframe-page is-fullheight">
        <iframe
          class="embed-frame diary-frame"
          src="/trouble/?v=${TOOL_PAGE_VERSION}"
          title="730 트러블 다이어리"
          loading="lazy"></iframe>
      </div>
    `;
    setupEmbedHeaderAutoHide(container.querySelector('.diary-frame'));
  }

  // 속편한 체크: 고객이 장부(위·간·심장·비장·폐·신장·담낭·장·방광)를 골라 직접 체크하는 자가 체크.
  // 담당 원장님을 고르면 결과가 그 원장님의 '저장한 결과'로 간다. 로그인 없이도 쓸 수 있다(비회원 메뉴·홈 바로가기에도 있음).
  function renderBodyCheckEmbed(container, queryString) {
    // 원장님 개인 링크(#/body-check?to=코드)로 들어오면 담당 원장님을 미리 골라 둔다
    // #/body-check?organ=lung 처럼 장부를 붙이면 그 체크리스트가 바로 열린다
    var toMatch = /(?:^|&)to=([A-Za-z0-9-]{6,30})(?:&|$)/.exec(queryString || '');
    var organMatch = /(?:^|&)organ=([a-z]{2,20})(?:&|$)/.exec(queryString || '');
    var src = '/body-check/?v=' + TOOL_PAGE_VERSION + (toMatch ? '&to=' + toMatch[1] : '') + (organMatch ? '#' + organMatch[1] : '');
    container.innerHTML = `
      <div class="iframe-page is-fullheight">
        <iframe
          class="embed-frame diary-frame body-check-frame"
          src="${src}"
          title="730 속편한 체크"
          loading="lazy"></iframe>
      </div>
    `;
    var bcFrame = container.querySelector('.body-check-frame');
    setupEmbedHeaderAutoHide(bcFrame);
    // 헤더의 한국어/EN을 바꾸면 속편한 체크에도 알려 준다 (같은 사이트 주소로만 보낸다)
    if (window.i18nOnLanguageChange) {
      if (window.__bodyCheckLangHook) {
        var hi = window.i18nOnLanguageChange.indexOf(window.__bodyCheckLangHook);
        if (hi !== -1) window.i18nOnLanguageChange.splice(hi, 1);
      }
      window.__bodyCheckLangHook = function () {
        if (!bcFrame.isConnected || !bcFrame.contentWindow) return;
        bcFrame.contentWindow.postMessage({ source: '730-main-site', type: 'language-change', language: window.currentLanguage }, window.location.origin);
      };
      window.i18nOnLanguageChange.push(window.__bodyCheckLangHook);
    }
  }

  // 고객 관리 동의서: 승인된 원장님이 고객에게 보여주거나 인쇄해 서명받는 양식.
  function renderConsentEmbed(container) {
    container.innerHTML = `
      <div class="iframe-page is-fullheight">
        <iframe
          class="embed-frame diary-frame consent-frame"
          src="/consent/?v=${TOOL_PAGE_VERSION}"
          title="730 관리 동의서"
          loading="lazy"></iframe>
      </div>
    `;
    setupEmbedHeaderAutoHide(container.querySelector('.consent-frame'));
  }

  function renderEarReadingEmbed(container) {
    container.innerHTML = `
      <div class="iframe-page is-fullheight">
        <iframe
          class="embed-frame ear-reading-frame"
          src="/ear-reading/?v=${TOOL_PAGE_VERSION}"
          title="730 이어 리딩 가이드"
          loading="lazy"></iframe>
      </div>
    `;
    setupEmbedHeaderAutoHide(container.querySelector('.ear-reading-frame'));
  }

  // 화면 높이에 맞춘 도구(이어 리딩 가이드·PMS 다이어리·트러블 다이어리)는
  // iframe 안에서 스크롤되므로 바깥 창의 스크롤로는 상단바가 숨지 않는다.
  // iframe 안의 스크롤 위치를 받아서, 도구 맨 위 근처에서만 상단바를 보여주고
  // 아래를 보는 동안에는 숨긴 채 도구가 화면 전체를 쓰게 한다.
  // (같은 주소의 도구라 iframe 스크롤을 직접 듣고, 이어 리딩 가이드가 보내는
  //  er-scroll 메시지도 그대로 받는다.)
  function setupEmbedHeaderAutoHide(frame) {
    if (!frame) return;
    var lastY = 0, focused = false, busy = false;
    function setFocus(on) {
      if (on === focused || busy) return;
      focused = on; busy = true;
      document.body.classList.toggle('er-focus', on);
      var hdr = document.querySelector('.site-header');
      if (hdr) hdr.classList.toggle('is-hidden', on);
      // 상단바가 빠진 자리만큼 도구를 위로 올리는 건 CSS(body.er-focus #app)가 한다.
      window.scrollTo(0, 0);
      setTimeout(function () {
        busy = false;
        if (lastY > 80) setFocus(true);
        else if (lastY <= 40) setFocus(false);
      }, 450);
    }
    // 스크롤 방향과 상관없이 위치로만 정한다.
    function handleY(y) {
      if (!frame.isConnected) { document.body.classList.remove('er-focus'); return; }
      lastY = y;
      if (y > 80) setFocus(true);
      else if (y <= 40) setFocus(false);
    }
    function onMessage(e) {
      if (!frame.isConnected) {
        window.removeEventListener('message', onMessage);
        document.body.classList.remove('er-focus');
        return;
      }
      if (e.source !== frame.contentWindow || e.origin !== window.location.origin) return;
      var d = e.data;
      if (!d || d.type !== 'er-scroll') return;
      handleY(d.y);
    }
    window.addEventListener('message', onMessage);
    var ticking = false;
    frame.addEventListener('load', function () {
      try {
        var w = frame.contentWindow;
        w.addEventListener('scroll', function () {
          if (ticking) return; ticking = true;
          w.requestAnimationFrame(function () { ticking = false; handleY(Math.max(w.scrollY, 0)); });
        }, { passive: true });
      } catch (err) {}
    });
  }

  // 이어포인트 이름/설명/이미지는 js/ear-points-data.js가 Supabase(RLS로
  // 승인된 교육생만 조회 가능)에서 불러온다. 실제 ear_points 테이블에는
  // id/name/description/image_url만 있어서(영문 이름·정렬순서·키워드 컬럼
  // 없음), 여기서는 그 4개 필드만 그대로 그린다 — 언어를 영어로 바꿔도
  // 이 DB 기반 이름/설명 자체는 바뀌지 않는다(사이트 UI 문구만 번역됨).
  // 메인 화면 '오늘 어떤 관리가 필요하신가요' 버튼(#/ear-point?care=digest 등)을
  // 눌렀을 때, 이어포인트 목록에서 그 관리와 관련된 카드만 골라 보여준다.
  // 새 데이터를 만들지 않고 이미 등록된 이어포인트 카드(ear_points)를 그대로
  // 쓴다 — ids는 지금 등록된 카드 id, keywords는 나중에 대시보드에서 새로
  // 추가하는 카드도 이름으로 자동으로 묶이게 하기 위한 것이다.
  // exclude는 '목' 키워드가 '발목'·'손목'에 잘못 걸리는 것처럼 엉뚱하게
  // 묶이는 이름을 빼기 위한 것이다.
  var CARE_GROUPS = {
    calm: {
      ids: ['anxiety', 'holiday-syndrome', 'sleep'],
      keywords: ['불안', '스트레스', '우울', '긴장', '화병', '공황', '자율신경'],
      exclude: []
    },
    digest: {
      ids: ['stomach', 'bloating', 'abdominal-pain', 'reflux-esophagitis', 'appetite-control', 'holiday-syndrome'],
      keywords: ['소화', '복통', '복부', '식도', '변비', '설사', '식욕', '속쓰림', '체기', '구토', '멀미', '과민성'],
      exclude: []
    },
    fatigue: {
      ids: ['holiday-syndrome', 'anemia', 'immune', 'edema', 'sleep'],
      keywords: ['피로', '빈혈', '면역', '기력', '무기력', '부종'],
      exclude: []
    },
    shoulder: {
      ids: ['fibromyalgia', 'acute-pain', 'mid-back-pain'],
      keywords: ['어깨', '목', '거북목', '경추', '오십견', '두통', '담'],
      exclude: ['발목', '손목', '담배', '담낭', '담석']
    },
    women: {
      ids: ['menstrual-pain', 'endometriosis', 'infertility', 'edema'],
      keywords: ['생리', '자궁', '난임', '불임', '갱년기', 'PMS', '여성', '유방', '질염', '난소', '임신'],
      exclude: []
    }
  };

  var CARE_TEXT_KEYS = {
    calm: { title: 'careCalmTitle', desc: 'careCalmDesc' },
    digest: { title: 'careDigestTitle', desc: 'careDigestDesc' },
    fatigue: { title: 'careFatigueTitle', desc: 'careFatigueDesc' },
    shoulder: { title: 'careShoulderTitle', desc: 'careShoulderDesc' },
    women: { title: 'careWomenTitle', desc: 'careWomenDesc' }
  };

  function matchesCareGroup(point, group) {
    if (group.ids.indexOf(point.id) !== -1) return true;
    var name = String(point.name_ko || point.name || '');
    var cleaned = name;
    group.exclude.forEach(function (word) { cleaned = cleaned.split(word).join(''); });
    return group.keywords.some(function (word) { return cleaned.indexOf(word) !== -1; });
  }

  function filterByCare(points, careKey) {
    var group = CARE_GROUPS[careKey];
    if (!group) return points;
    var matched = points.filter(function (p) { return matchesCareGroup(p, group); });
    // ids에 적은 순서(대표 카드)가 먼저 오고, 키워드로 묶인 카드는 그 뒤에 온다.
    matched.sort(function (a, b) {
      var ia = group.ids.indexOf(a.id), ib = group.ids.indexOf(b.id);
      if (ia === -1) ia = 999;
      if (ib === -1) ib = 999;
      return ia - ib;
    });
    return matched;
  }

  // ===== 이어포인트 맛보기(비회원·승인 대기) =====
  // ear_points 테이블은 승인 회원만 읽을 수 있어서, 맛보기 카드 2개는 여기 직접 적어 둔다
  // (이름·설명은 supabase/migrations의 처음 등록 문구와 같다). 공개 카드를 바꾸려면
  // EAR_POINT_PREVIEW_OPEN을, 모자이크로 보일 카드 그림은 EAR_POINT_PREVIEW_BLURRED를 고치면 된다.
  var EAR_POINT_PREVIEW_OPEN = [
    { name: '숙면', name_en: 'Deep Sleep', desc: '깊고 편안한 수면을 돕는 이어포인트입니다', desc_en: 'An ear point that supports deep, restful sleep', image: 'images/충분한수면.PNG' },
    { name: '생리통', name_en: 'Menstrual Pain', desc: '생리 기간의 아랫배 통증과 불편감 완화를 돕는 이어포인트입니다', desc_en: 'An ear point that helps ease lower abdominal pain and discomfort during periods', image: 'images/ear-points/menstrual-pain.jpg' }
  ];
  var EAR_POINT_PREVIEW_BLURRED = [
    'images/ear-points/bloating.jpg', 'images/ear-points/anxiety.jpg', 'images/ear-points/abdominal-pain.jpg',
    'images/ear-points/holiday-syndrome.jpg', 'images/ear-points/low-back-pain.jpg', 'images/ear-points/acne.jpg',
    'images/ear-points/edema.jpg', 'images/ear-points/fibromyalgia.jpg', 'images/ear-points/allergy.jpg',
    'images/ear-points/reflux-esophagitis.jpg'
  ];

  function renderEarPointPreview(container, reason) {
    var t = window.t;
    var en = window.currentLanguage === 'en';
    var pending = reason === 'pending';

    var openCards = EAR_POINT_PREVIEW_OPEN.map(function (p, i) {
      var name = en ? p.name_en : p.name;
      var desc = en ? p.desc_en : p.desc;
      return '<div class="point-card point-card--preview">' +
        '<button type="button" class="point-card-link ep-zoom" data-index="' + i + '" aria-label="' + escapeHtml(name) + '">' +
          '<div class="point-media"><img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(name) + '">' +
          '<span class="ep-badge">' + escapeHtml(t('epPreviewBadge')) + '</span></div>' +
          '<p class="point-name">' + escapeHtml(name) + '</p>' +
          '<p class="point-desc">' + escapeHtml(desc) + '</p>' +
        '</button>' +
      '</div>';
    }).join('');

    var blurredCards = EAR_POINT_PREVIEW_BLURRED.map(function (src) {
      return '<div class="point-card point-card--locked">' +
        '<button type="button" class="point-card-link ep-locked" aria-label="' + escapeHtml(t('epLockedAria')) + '">' +
          '<div class="point-media"><img src="' + escapeHtml(src) + '" alt="" aria-hidden="true">' +
          '<span class="ep-lock" aria-hidden="true">🔒</span></div>' +
          '<p class="point-name"><span class="ep-bar ep-bar--name"></span></p>' +
          '<p class="point-desc"><span class="ep-bar"></span><span class="ep-bar ep-bar--short"></span></p>' +
        '</button>' +
      '</div>';
    }).join('');

    var ctaHtml = pending
      ? '<p class="ep-cta-text">' + t('epPendingText') + '</p>'
      : '<p class="ep-cta-text">' + t('epCtaText') + '</p>' +
        '<div class="ep-cta-actions">' +
          '<a class="access-state-btn" href="#/apply">' + escapeHtml(t('accessTeamBtn')) + '</a>' +
          '<button type="button" class="access-state-btn access-state-btn--secondary ep-signup">' + escapeHtml(t('accessSignupBtn')) + '</button>' +
          '<button type="button" class="access-state-btn access-state-btn--secondary ep-login">' + escapeHtml(t('accessLoginBtn')) + '</button>' +
        '</div>';

    container.innerHTML =
      '<section class="page-section ep-preview">' +
        '<div class="section-title"><h2>' + escapeHtml(t('navEarPoints')) + '</h2>' +
        '<p class="ep-intro">' + t('epIntro') + '</p></div>' +
        '<div class="point-grid">' + openCards + blurredCards + '</div>' +
        '<div class="ep-cta">' + ctaHtml + '</div>' +
      '</section>' +
      '<div class="ep-lightbox" hidden><button type="button" class="ep-lightbox-close" aria-label="close">×</button><img alt=""></div>';

    function openSignup() { if (window.Auth) window.Auth.openModal(pending ? undefined : 'signup'); }

    container.querySelectorAll('.ep-locked').forEach(function (b) {
      b.addEventListener('click', function () {
        if (pending) {
          var cta = container.querySelector('.ep-cta');
          if (cta) cta.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.location.hash = '#/apply';
        }
      });
    });
    var signupBtn = container.querySelector('.ep-signup');
    if (signupBtn) signupBtn.addEventListener('click', openSignup);
    var loginBtn = container.querySelector('.ep-login');
    if (loginBtn) loginBtn.addEventListener('click', function () { if (window.Auth) window.Auth.openModal(); });

    // 공개 카드는 눌러서 그림을 크게 볼 수 있다.
    var box = container.querySelector('.ep-lightbox');
    var boxImg = box.querySelector('img');
    container.querySelectorAll('.ep-zoom').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = EAR_POINT_PREVIEW_OPEN[Number(b.dataset.index)];
        boxImg.src = p.image;
        boxImg.alt = en ? p.name_en : p.name;
        box.hidden = false;
      });
    });
    box.addEventListener('click', function () { box.hidden = true; });
  }

  function renderEarPointList(container, queryString) {
    var careKey = new URLSearchParams(queryString || '').get('care');
    var careText = CARE_TEXT_KEYS[careKey] || null;

    var headerHtml = careText
      ? '<div class="section-title care-header">' +
          '<a href="#/ear-point" class="care-all-link" data-i18n="careSeeAll">' + window.t('careSeeAll') + '</a>' +
          '<h2 data-i18n="' + careText.title + '">' + window.t(careText.title) + '</h2>' +
          '<p class="care-desc" data-i18n="' + careText.desc + '">' + window.t(careText.desc) + '</p>' +
        '</div>'
      : '<div class="section-title"><h2 data-i18n="navEarPoints">' + window.t('navEarPoints') + '</h2></div>';

    container.innerHTML =
      '<section class="page-section">' +
      headerHtml +
      '<div class="point-grid" id="ear-point-grid"><p class="products-loading">' + window.t('productsLoading') + '</p></div>' +
      (careText ? '<p class="care-notice" data-i18n="sdNotice">' + window.t('sdNotice') + '</p>' : '') +
      '</section>';

    var grid = container.querySelector('#ear-point-grid');
    var myToken = window.__routeToken;

    window.EarPointsRepo.load().then(function (points) {
      if (myToken !== window.__routeToken) return;
      if (careText && points && points.length) {
        var careCards = filterByCare(points, careKey);
        if (careCards.length === 0) {
          grid.innerHTML = '<p class="point-grid-empty" data-i18n="careEmpty">' + window.t('careEmpty') + '</p>';
          return;
        }
        renderCards(careCards);
        return;
      }
      renderCards(points);
    });

    function renderCards(points) {
      if (!points || points.length === 0) {
        grid.innerHTML = '<p class="point-grid-empty" data-i18n="earPointsEmpty">' + window.t('earPointsEmpty') + '</p>';
        return;
      }

      var cards = points.map(function (p) {
        var safeImg = safeUrl(p.imageUrl);
        var safeName = escapeHtml(p.name);
        var safeDesc = escapeHtml(p.desc);
        var safeId = escapeHtml(p.id);
        var media = safeImg
          ? '<img src="' + escapeHtml(safeImg) + '" alt="' + safeName + '">'
          : '<div class="point-media-placeholder" aria-hidden="true"></div>';
        var detailHref = '#/ear-point/' + encodeURIComponent(p.id);
        // 하트 버튼은 카드 클릭(상세페이지 이동)과 별개로 동작해야 해서,
        // <a> 안에 <button>을 중첩하지 않고 형제 요소로 둔다 — 이렇게 하면
        // 하트를 눌러도 이벤트가 링크로 버블링되지 않아 stopPropagation
        // 없이도 자연스럽게 분리된다. 위치는 .point-card에 준
        // position:relative로 기존과 동일하게 유지한다(style.css 참고).
        return '<div class="point-card" data-point-id="' + safeId + '" data-point-name="' + safeName + '">' +
          '<a class="point-card-link" href="' + detailHref + '" aria-label="' + safeName + window.t('pointCardDetailAriaSuffix') + '">' +
          '<div class="point-media">' +
          media +
          '</div>' +
          '<p class="point-name">' + safeName + '</p>' +
          '<p class="like-count" aria-live="polite" data-i18n="likeCountLoading">' + window.t('likeCountLoading') + '</p>' +
          '<p class="point-desc">' + safeDesc + '</p>' +
          '</a>' +
          '<button type="button" class="like-btn" aria-label="' + safeName + window.t('likeAriaLabelSuffix') + '" aria-pressed="false">♡</button>' +
          '</div>';
      }).join('');

      grid.innerHTML = cards || '';

      if (window.EarPointLikes) window.EarPointLikes.init(container);

      // 이름/설명은 언어와 무관하게 고정이지만, 하트 버튼의 aria-label
      // 접미사("관심 표시"/"interest")는 언어별로 다르므로 언어가 바뀌면
      // 다시 붙여준다. 라우트를 재방문할 때마다 이전 훅이 계속 쌓이지
      // 않도록 매번 교체한다.
      if (window.__earPointLanguageHook && window.i18nOnLanguageChange) {
        var hookIdx = window.i18nOnLanguageChange.indexOf(window.__earPointLanguageHook);
        if (hookIdx !== -1) window.i18nOnLanguageChange.splice(hookIdx, 1);
      }
      window.__earPointLanguageHook = function () {
        container.querySelectorAll('.point-card').forEach(function (card) {
          var nameText = card.querySelector('.point-name').textContent;
          card.querySelector('.like-btn').setAttribute('aria-label', nameText + window.t('likeAriaLabelSuffix'));
        });
      };
      if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__earPointLanguageHook);

      // 검색 결과에서 "point=knee" 같은 쿼리로 들어온 경우, 해당 카드로
      // 스크롤하고 잠깐 강조 표시한다.
      var params = new URLSearchParams(queryString || '');
      var highlightId = params.get('point');
      if (highlightId) {
        var targetCard = container.querySelector('.point-card[data-point-id="' + CSS.escape(highlightId) + '"]');
        if (targetCard) {
          window.requestAnimationFrame(function () {
            targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            targetCard.classList.add('point-card--highlight');
            window.setTimeout(function () {
              targetCard.classList.remove('point-card--highlight');
            }, 2000);
          });
        }
      }
    }
  }

  // ── 이어포인트 상세페이지 ──────────────────────────────────────
  // js/router.js → Pages.earPointDetail → AccessControl.checkEducationAccess를
  // 거친 뒤에만 이 함수가 호출된다(맨 아래 return의 earPointDetail 참고).
  // 즉 승인 확인 자체가 이 함수 실행 여부를 결정하므로, "승인 상태를
  // 확인하기 전에는 상세정보·이미지·개인 메모를 렌더링하지 않는다"는
  // 요구사항은 호출 순서로 보장된다 — 메뉴에서 숨기는 것과 무관하게,
  // 주소를 직접 입력해 들어와도 항상 이 순서를 거친다.
  //
  // 콘텐츠(선택하는 이유/위치 설명/함께 활용하는 혈자리/적용 순서/관리
  // 참고사항/피해야 하는 상황/영상)는 원장님이 Supabase 대시보드(SQL
  // Editor 또는 Table Editor, service_role 권한)에서 직접 입력한다. 이
  // 파일은 값이 없는 섹션을 숨길 뿐, 어떤 의학 정보도 대신 만들어 채우지
  // 않는다.
  function renderEarPointDetail(container, session, pointId) {
    var userId = session.user.id;
    var myToken = window.__routeToken;
    function isStale() {
      return myToken !== window.__routeToken;
    }

    container.innerHTML = '<div class="epd-page"><p class="epd-loading" data-i18n="epdLoading">' + window.t('epdLoading') + '</p></div>';

    function renderState(modifier, titleKey, descKey) {
      container.innerHTML =
        '<div class="epd-page">' +
        '<div class="epd-state ' + modifier + '">' +
        '<p class="epd-state-title" data-i18n="' + titleKey + '">' + window.t(titleKey) + '</p>' +
        '<p class="epd-state-desc" data-i18n="' + descKey + '">' + window.t(descKey) + '</p>' +
        '<a href="#/ear-point" class="epd-state-btn" data-i18n="epdBackToList">' + window.t('epdBackToList') + '</a>' +
        '</div>' +
        '</div>';
    }

    Promise.all([
      window.EarPointsRepo.load(),
      window.EarPointDetailRepo.loadDetail(pointId),
      window.EarPointDetailRepo.loadRelated(pointId, 3),
      window.EarPointDetailRepo.loadNote(userId, pointId)
    ]).then(function (results) {
      if (isStale()) return;

      var points = results[0] || [];
      var detailRes = results[1];
      var relatedRes = results[2];
      var noteRes = results[3];

      var point = points.filter(function (p) { return p.id === pointId; })[0];
      if (!point) {
        renderState('epd-state--notfound', 'epdNotFoundTitle', 'epdNotFoundDesc');
        return;
      }

      renderDetail(point, points, detailRes, relatedRes, noteRes);
    }).catch(function (err) {
      console.error('[EarPointDetail] 상세페이지 데이터 조회 중 예외:', err);
      if (!isStale()) renderState('epd-state--error', 'epdErrorTitle', 'epdErrorDesc');
    });

    function stepLabel(n) {
      return window.currentLanguage === 'en' ? ('Step ' + n) : (n + '단계');
    }

    function buildHero(point) {
      var safeImg = safeUrl(point.imageUrl);
      var safeName = escapeHtml(point.name);
      var media = safeImg
        ? '<img src="' + escapeHtml(safeImg) + '" alt="' + safeName + '" class="epd-hero-img">'
        : '<div class="point-media-placeholder" aria-hidden="true"></div>';
      return (
        '<section class="epd-hero point-card" data-point-id="' + escapeHtml(point.id) + '" data-point-name="' + safeName + '">' +
        '<div class="epd-hero-media point-media">' + media + '</div>' +
        '<div class="epd-hero-info">' +
        '<h1 class="epd-hero-name">' + safeName + '</h1>' +
        '<p class="epd-hero-desc">' + escapeHtml(point.desc) + '</p>' +
        '<div class="epd-save-row">' +
        '<button type="button" class="like-btn epd-save-heart" aria-pressed="false" aria-label="' + safeName + window.t('likeAriaLabelSuffix') + '">♡</button>' +
        '<span class="like-count epd-save-label" aria-live="polite">' + window.t('likeCountLoading') + '</span>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    }

    function buildLocationSection(point, detail) {
      var safeImg = safeUrl(point.imageUrl);
      var safeName = escapeHtml(point.name);
      var img = safeImg
        ? '<img src="' + escapeHtml(safeImg) + '" alt="' + safeName + '" class="epd-location-image">'
        : '<div class="point-media-placeholder" aria-hidden="true"></div>';
      var zoomBtn = safeImg
        ? '<button type="button" class="epd-zoom-btn" data-i18n-aria-label="epdImageZoomBtn" aria-label="' + window.t('epdImageZoomBtn') + '"><span aria-hidden="true">⤢</span></button>'
        : '';
      var text = detail.locationGuide ? '<p class="epd-location-text">' + escapeHtml(detail.locationGuide) + '</p>' : '';

      return (
        '<section class="epd-section" aria-labelledby="epd-location-title">' +
        '<h2 id="epd-location-title" class="epd-section-title" data-i18n="epdLocationTitle">' + window.t('epdLocationTitle') + '</h2>' +
        '<div class="epd-location-body">' +
        '<div class="epd-location-image-wrap">' + img + zoomBtn + '</div>' +
        text +
        '</div>' +
        '</section>'
      );
    }

    function buildReasonSection(detail) {
      if (!detail.selectionReason) return '';
      return (
        '<section class="epd-section" aria-labelledby="epd-reason-title">' +
        '<h2 id="epd-reason-title" class="epd-section-title" data-i18n="epdReasonTitle">' + window.t('epdReasonTitle') + '</h2>' +
        '<p class="epd-reason-text">' + escapeHtml(detail.selectionReason) + '</p>' +
        '</section>'
      );
    }

    function buildComboSection(detail) {
      if (!detail.comboPoints.length) return '';
      var items = detail.comboPoints.map(function (item, idx) {
        var panelId = 'epd-combo-panel-' + idx;
        return (
          '<div class="epd-accordion-item">' +
          '<button type="button" class="epd-accordion-trigger" aria-expanded="false" aria-controls="' + panelId + '">' +
          '<span class="epd-accordion-name">' + escapeHtml(item.name) + '</span>' +
          '<span class="epd-accordion-icon" aria-hidden="true">+</span>' +
          '</button>' +
          '<div class="epd-accordion-panel" id="' + panelId + '" hidden>' +
          '<p>' + escapeHtml(item.reason || '') + '</p>' +
          '</div>' +
          '</div>'
        );
      }).join('');
      return (
        '<section class="epd-section" aria-labelledby="epd-combo-title">' +
        '<h2 id="epd-combo-title" class="epd-section-title" data-i18n="epdComboTitle">' + window.t('epdComboTitle') + '</h2>' +
        '<div class="epd-accordion">' + items + '</div>' +
        '</section>'
      );
    }

    function buildStepsSection(detail) {
      if (!detail.usageSteps.length) return '';
      var items = detail.usageSteps.map(function (step, idx) {
        return (
          '<li class="epd-step-item">' +
          '<span class="epd-step-number">' + stepLabel(idx + 1) + '</span>' +
          '<span class="epd-step-text">' + escapeHtml(step) + '</span>' +
          '</li>'
        );
      }).join('');
      return (
        '<section class="epd-section" aria-labelledby="epd-steps-title">' +
        '<h2 id="epd-steps-title" class="epd-section-title" data-i18n="epdStepsTitle">' + window.t('epdStepsTitle') + '</h2>' +
        '<ol class="epd-steps-list">' + items + '</ol>' +
        '</section>'
      );
    }

    function buildTipsSection(detail) {
      if (!detail.managementTips.length) return '';
      var items = detail.managementTips.map(function (tip) { return '<li>' + escapeHtml(tip) + '</li>'; }).join('');
      return (
        '<section class="epd-section" aria-labelledby="epd-tips-title">' +
        '<h2 id="epd-tips-title" class="epd-section-title" data-i18n="epdTipsTitle">' + window.t('epdTipsTitle') + '</h2>' +
        '<ul class="epd-tips-list">' + items + '</ul>' +
        '</section>'
      );
    }

    function buildAvoidSection(detail) {
      if (!detail.avoidWhen.length) return '';
      var items = detail.avoidWhen.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');
      return (
        '<section class="epd-section" aria-labelledby="epd-avoid-title">' +
        '<div class="epd-avoid-box">' +
        '<h2 id="epd-avoid-title" class="epd-avoid-title"><span class="epd-avoid-icon" aria-hidden="true">△</span><span data-i18n="epdAvoidTitle">' + window.t('epdAvoidTitle') + '</span></h2>' +
        '<ul class="epd-avoid-list">' + items + '</ul>' +
        '</div>' +
        '</section>'
      );
    }

    // video_url은 http/https로 확인된 안전한 값일 때만 섹션 전체를 그린다 —
    // safeUrl()이 null을 돌려주면(javascript:/data: 등 위험한 스킴, 빈 값,
    // 파싱 실패 등) 영상 섹션을 아예 표시하지 않는다.
    function buildVideoSection(detail) {
      var safeVideoUrl = safeUrl(detail.videoUrl);
      if (!safeVideoUrl) return '';
      var titleHtml = detail.videoTitle ? '<p class="epd-video-title">' + escapeHtml(detail.videoTitle) + '</p>' : '';
      var descHtml = detail.videoDescription ? '<p class="epd-video-desc">' + escapeHtml(detail.videoDescription) + '</p>' : '';
      return (
        '<section class="epd-section" aria-labelledby="epd-video-title">' +
        '<h2 id="epd-video-title" class="epd-section-title" data-i18n="epdVideoTitle">' + window.t('epdVideoTitle') + '</h2>' +
        '<a class="epd-video-card" href="' + escapeHtml(safeVideoUrl) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="epd-video-play" aria-hidden="true">▶</span>' +
        '<span class="epd-video-info">' + titleHtml + descHtml + '<span class="epd-video-link-label" data-i18n="epdVideoPlayBtn">' + window.t('epdVideoPlayBtn') + '</span></span>' +
        '</a>' +
        '</section>'
      );
    }

    function buildNotesSection() {
      return (
        '<section class="epd-section epd-notes-section" aria-labelledby="epd-notes-title">' +
        '<h2 id="epd-notes-title" class="epd-section-title" data-i18n="epdNoteTitle">' + window.t('epdNoteTitle') + '</h2>' +
        '<p class="epd-notes-desc" data-i18n="epdNoteDesc">' + window.t('epdNoteDesc') + '</p>' +
        '<p class="epd-notes-privacy" data-i18n="epdNotePrivacyNotice">' + window.t('epdNotePrivacyNotice') + '</p>' +
        '<div class="epd-note-view" hidden>' +
        '<p class="epd-note-view-text"></p>' +
        '<div class="epd-note-view-actions">' +
        '<button type="button" class="epd-note-edit-btn" data-i18n="epdNoteEditBtn">' + window.t('epdNoteEditBtn') + '</button>' +
        '<button type="button" class="epd-note-delete-btn" data-i18n="epdNoteDeleteBtn">' + window.t('epdNoteDeleteBtn') + '</button>' +
        '</div>' +
        '</div>' +
        '<div class="epd-note-edit">' +
        '<textarea class="epd-note-textarea" maxlength="1000" data-i18n-placeholder="epdNotePlaceholder" placeholder="' + window.t('epdNotePlaceholder') + '"></textarea>' +
        '<div class="epd-note-edit-footer">' +
        '<span class="epd-note-char-count">0 / 1000</span>' +
        '<div class="epd-note-edit-actions">' +
        '<button type="button" class="epd-note-cancel-btn" data-i18n="epdNoteCancelBtn" hidden>' + window.t('epdNoteCancelBtn') + '</button>' +
        '<button type="button" class="epd-note-save-btn" data-i18n="epdNoteSaveBtn">' + window.t('epdNoteSaveBtn') + '</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<p class="epd-note-status" aria-live="polite"></p>' +
        '</section>'
      );
    }

    function buildRelatedPointsSection(relatedRows, allPoints) {
      var cards = relatedRows.map(function (rel) {
        var basePoint = allPoints.filter(function (p) { return p.id === rel.id; })[0];
        if (!basePoint) return '';
        var safeImg = safeUrl(basePoint.imageUrl);
        var safeName = escapeHtml(basePoint.name);
        var media = safeImg
          ? '<img src="' + escapeHtml(safeImg) + '" alt="' + safeName + '">'
          : '<div class="point-media-placeholder" aria-hidden="true"></div>';
        return (
          '<a class="epd-related-card" href="#/ear-point/' + encodeURIComponent(basePoint.id) + '">' +
          '<div class="epd-related-media">' + media + '</div>' +
          '<p class="epd-related-name">' + safeName + '</p>' +
          '</a>'
        );
      }).join('');

      if (!cards) return '';

      return (
        '<section class="epd-section" aria-labelledby="epd-related-title">' +
        '<h2 id="epd-related-title" class="epd-section-title" data-i18n="epdRelatedPointsTitle">' + window.t('epdRelatedPointsTitle') + '</h2>' +
        '<div class="epd-related-grid">' + cards + '</div>' +
        '</section>'
      );
    }

    function initAccordion(root) {
      root.querySelectorAll('.epd-accordion-trigger').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var expanded = btn.getAttribute('aria-expanded') === 'true';
          var panel = root.querySelector('#' + btn.getAttribute('aria-controls'));
          btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
          if (panel) panel.hidden = expanded;
        });
      });
    }

    function initImageZoom(root) {
      var zoomBtn = root.querySelector('.epd-zoom-btn');
      var img = root.querySelector('.epd-location-image');
      if (!zoomBtn || !img) return;

      zoomBtn.addEventListener('click', function () {
        // img.src/img.alt는 렌더링된 DOM에서 다시 읽어온 "순수 텍스트"라
        // innerHTML 문자열 조합에 그대로 넣으면 또 이스케이프가 필요해진다
        // — 이 함수는 애초에 innerHTML 대신 DOM 프로퍼티 대입만 써서
        // HTML 파싱 자체가 일어나지 않게 한다(이스케이프가 필요 없는 방식).
        var overlay = document.createElement('div');
        overlay.className = 'epd-lightbox';

        var backdrop = document.createElement('div');
        backdrop.className = 'epd-lightbox-backdrop';

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'epd-lightbox-close';
        closeBtn.setAttribute('data-i18n-aria-label', 'epdImageZoomClose');
        closeBtn.setAttribute('aria-label', window.t('epdImageZoomClose'));
        closeBtn.textContent = '×';

        var lightboxImg = document.createElement('img');
        lightboxImg.className = 'epd-lightbox-img';
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;

        overlay.appendChild(backdrop);
        overlay.appendChild(closeBtn);
        overlay.appendChild(lightboxImg);
        document.body.appendChild(overlay);
        document.body.classList.add('no-scroll');

        function close() {
          overlay.remove();
          document.body.classList.remove('no-scroll');
          document.removeEventListener('keydown', onKeydown);
          zoomBtn.focus();
        }
        function onKeydown(e) {
          if (e.key === 'Escape') close();
        }

        backdrop.addEventListener('click', close);
        closeBtn.addEventListener('click', close);
        document.addEventListener('keydown', onKeydown);
      });
    }

    // 메모는 회원 1명 x 이어포인트 1개당 1개(user_ear_point_notes의
    // (user_id, ear_point_id) 기본키)뿐이라, 다른 회원의 메모는 RLS로도
    // 애초에 조회되지 않는다 — 이 함수는 그 위에 화면 상태(보기/편집)만
    // 관리한다. 표시는 항상 textContent로 채워, 회원이 직접 입력한 메모
    // 내용이 실수로 HTML로 해석되는 일이 없게 한다.
    function initNotes(root, noteRes) {
      var viewBox = root.querySelector('.epd-note-view');
      var viewText = root.querySelector('.epd-note-view-text');
      var editBox = root.querySelector('.epd-note-edit');
      var textarea = root.querySelector('.epd-note-textarea');
      var charCount = root.querySelector('.epd-note-char-count');
      var statusEl = root.querySelector('.epd-note-status');
      var saveBtn = root.querySelector('.epd-note-save-btn');
      var cancelBtn = root.querySelector('.epd-note-cancel-btn');
      var editBtn = root.querySelector('.epd-note-edit-btn');
      var deleteBtn = root.querySelector('.epd-note-delete-btn');
      var MAX_LEN = 1000;

      var currentNoteText = noteRes.data ? noteRes.data.note : '';

      function setStatus(text, isError) {
        statusEl.textContent = text || '';
        statusEl.className = 'epd-note-status' + (isError ? ' epd-note-status--error' : text ? ' epd-note-status--success' : '');
      }

      function updateCharCount() {
        charCount.textContent = textarea.value.length + ' / ' + MAX_LEN;
      }

      function showViewMode(text) {
        currentNoteText = text;
        viewText.textContent = text;
        viewBox.hidden = false;
        editBox.hidden = true;
      }

      function showEditMode(prefill, showCancel) {
        textarea.value = prefill || '';
        updateCharCount();
        viewBox.hidden = true;
        editBox.hidden = false;
        cancelBtn.hidden = !showCancel;
      }

      if (noteRes.error) {
        setStatus(window.t('epdNoteLoadError'), true);
      }

      if (currentNoteText) {
        showViewMode(currentNoteText);
      } else {
        showEditMode('', false);
      }

      textarea.addEventListener('input', updateCharCount);

      editBtn.addEventListener('click', function () {
        showEditMode(currentNoteText, true);
        setStatus('');
      });

      cancelBtn.addEventListener('click', function () {
        showViewMode(currentNoteText);
        setStatus('');
      });

      saveBtn.addEventListener('click', function () {
        if (saveBtn.dataset.busy === 'true') return;
        var value = textarea.value.trim();
        if (!value) {
          setStatus(window.t('epdNoteEmptyError'), true);
          return;
        }

        saveBtn.dataset.busy = 'true';
        saveBtn.disabled = true;
        setStatus(window.t('epdNoteSaving'), false);

        window.EarPointDetailRepo.saveNote(userId, pointId, value).then(function (res) {
          saveBtn.dataset.busy = 'false';
          saveBtn.disabled = false;
          if (res.error) {
            console.error('[EarPointDetail] 메모 저장 실패:', res.error);
            // 저장 실패 시 입력값은 textarea에 그대로 남겨 다시 시도할 수 있게 한다.
            setStatus(window.t('epdNoteError'), true);
            return;
          }
          showViewMode(value);
          setStatus(window.t('epdNoteSaved'), false);
        });
      });

      deleteBtn.addEventListener('click', function () {
        if (deleteBtn.dataset.busy === 'true') return;
        if (!window.confirm(window.t('epdNoteConfirmDelete'))) return;

        deleteBtn.dataset.busy = 'true';
        deleteBtn.disabled = true;

        window.EarPointDetailRepo.deleteNote(userId, pointId).then(function (res) {
          deleteBtn.dataset.busy = 'false';
          deleteBtn.disabled = false;
          if (res.error) {
            console.error('[EarPointDetail] 메모 삭제 실패:', res.error);
            setStatus(window.t('epdNoteDeleteError'), true);
            return;
          }
          showEditMode('', false);
          setStatus(window.t('epdNoteDeleted'), false);
        });
      });
    }

    function renderDetail(point, allPoints, detailRes, relatedRes, noteRes) {
      var detail = detailRes.data || {
        selectionReason: '',
        locationGuide: '',
        comboPoints: [],
        usageSteps: [],
        managementTips: [],
        avoidWhen: [],
        videoTitle: '',
        videoUrl: '',
        videoDescription: ''
      };
      var relatedRows = relatedRes.data || [];

      // ear_point_details에 아직 행 자체가 없는 경우(row가 null)는 "콘텐츠
      // 준비 전"이라 정상 상태이므로 오류로 취급하지 않는다. detailRes.error가
      // 실제로 채워진 경우만 조회 실패로 보고 작게 안내한다 — 기존 카드
      // 정보(이름/설명/이미지)는 이 경우에도 그대로 정상 표시한다.
      var detailErrorHtml = detailRes.error
        ? '<p class="epd-inline-error" data-i18n="epdDetailLoadError">' + window.t('epdDetailLoadError') + '</p>'
        : '';

      container.innerHTML =
        '<div class="epd-page">' +
        '<a href="#/ear-point" class="epd-back-link">' +
        '<span aria-hidden="true">‹</span> ' +
        '<span data-i18n="epdBackToList">' + window.t('epdBackToList') + '</span>' +
        '</a>' +
        buildHero(point) +
        detailErrorHtml +
        buildLocationSection(point, detail) +
        buildReasonSection(detail) +
        buildComboSection(detail) +
        buildStepsSection(detail) +
        buildTipsSection(detail) +
        buildAvoidSection(detail) +
        buildVideoSection(detail) +
        buildNotesSection() +
        buildRelatedPointsSection(relatedRows, allPoints) +
        '</div>';

      if (window.EarPointLikes) window.EarPointLikes.init(container);
      initAccordion(container);
      initImageZoom(container);
      initNotes(container, noteRes);

      // 언어를 바꿔도 대부분의 정적 문구는 위 마크업의 data-i18n 속성 덕분에
      // (router.js가 호출하는 applyTranslations 경로를 통해) 자동으로
      // 갱신된다. 다만 "1단계"/"Step 1" 같은 순서 라벨과 하트 버튼의
      // aria-label 접미사는 window.t() 결과를 렌더링 시점에 문자열로
      // 합쳐서 만든 값이라 data-i18n만으로는 안 바뀐다 — 이 두 가지만
      // 별도로 갱신한다. renderEarPointList의 __earPointLanguageHook과
      // 동일한 패턴: 라우트를 재방문할 때마다 이전 훅이 계속 쌓이지 않도록
      // 먼저 제거한 뒤 다시 등록하고, isStale()로 다른 라우트/다른
      // pointId로 이동한 뒤에는 실행되지 않게 막는다. Supabase 조회를
      // 전혀 하지 않으므로 메모를 중복 저장·삭제할 일도 없다.
      if (window.__earPointDetailLanguageHook && window.i18nOnLanguageChange) {
        var epdHookIdx = window.i18nOnLanguageChange.indexOf(window.__earPointDetailLanguageHook);
        if (epdHookIdx !== -1) window.i18nOnLanguageChange.splice(epdHookIdx, 1);
      }
      window.__earPointDetailLanguageHook = function () {
        if (isStale()) return;
        // setAttribute는 HTML을 파싱하지 않는 DOM API라 escapeHtml을 쓰면
        // 안 된다(썼다간 "A &amp; B"처럼 엔티티가 그대로 노출된다) — 원본
        // 텍스트를 그대로 넣는다.
        var heartBtn = container.querySelector('.epd-save-heart');
        if (heartBtn) heartBtn.setAttribute('aria-label', point.name + window.t('likeAriaLabelSuffix'));
        container.querySelectorAll('.epd-step-number').forEach(function (el, idx) {
          el.textContent = stepLabel(idx + 1);
        });
      };
      if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__earPointDetailLanguageHook);
    }
  }

  // 신문/교감/내분비/뇌간 4개는 public.ear_points에 실제로 존재하는 행이
  // 아니다(이번 작업 지침상 ear_points에 새 데이터를 추가하지 않으므로).
  // 그래서 이 페이지는 Supabase를 거치지 않고, 원래대로 정적 텍스트를
  // data-i18n으로 렌더링한다 — 이 페이지 자체는 여전히 승인된 교육생만
  // 접근 가능하도록 checkEducationAccess()로 감싸져 있다(아래 return 참고).
  function renderSleepDetail(container, queryString) {
    container.innerHTML = `
      <main class="sd-page">
        <article class="sd-detail-card">
          <header class="sd-hero">
            <button class="sd-back-button" type="button" aria-label="이전 페이지로 이동" data-i18n-aria-label="sdBackAriaLabel">
              <span aria-hidden="true">‹</span>
            </button>

            <div class="sd-hero-content">
              <h1 data-i18n="sdHeroTitle">편안한 수면을 위한<br>이어포인트</h1>
              <p data-i18n="sdHeroDesc">
                잠들기 어렵거나 자주 깨는 날 활용할 수 있는<br>
                셀프케어 정보를 확인해 보세요
              </p>
            </div>
          </header>

          <div class="sd-content">
            <section aria-labelledby="sd-recommended-points-title">
              <h2 class="sd-section-title" id="sd-recommended-points-title" data-i18n="sdSectionTitle">추천 이어포인트</h2>

              <div class="sd-point-tabs" role="tablist" aria-label="추천 이어포인트" data-i18n-aria-label="sdSectionTitle">
                <button class="sd-point-tab sd-is-active" type="button" data-target="sd-point-shenmen" data-i18n="sdTabShenmen">신문</button>
                <button class="sd-point-tab" type="button" data-target="sd-point-sympathetic" data-i18n="sdTabSympathetic">교감</button>
                <button class="sd-point-tab" type="button" data-target="sd-point-endocrine" data-i18n="sdTabEndocrine">내분비</button>
                <button class="sd-point-tab" type="button" data-target="sd-point-brainstem" data-i18n="sdTabBrainstem">뇌간</button>
              </div>

              <div class="sd-map-section">
                <div class="sd-map-image-wrap">
                  <img
                    class="sd-map-image"
                    src="images/sleep-ear-map.png"
                    alt="신문 교감 내분비 뇌간 위치가 표시된 귀 혈자리 이미지"
                    data-i18n-alt="sdMapAlt">

                  <div class="sd-map-placeholder">
                    <div>
                      <strong data-i18n="sdMapPlaceholderStrong">귀 혈자리 이미지를 넣어 주세요</strong>
                      <span data-i18n="sdMapPlaceholderBody">이미지 파일명을<br>
                      images/sleep-ear-map.png<br>
                      로 맞추면 자동으로 표시돼요</span>
                    </div>
                  </div>
                </div>

                <div class="sd-point-list">
                  <article class="sd-point-item sd-is-active" id="sd-point-shenmen">
                    <div class="sd-point-heading">
                      <span class="sd-point-dot" aria-hidden="true"></span>
                      <h3 data-i18n="sdTabShenmen">신문</h3>
                    </div>
                    <p data-i18n="sdPointDescShenmen">긴장된 상태를 편안하게 가라앉히고 휴식을 준비하는 데 참고할 수 있는 이어포인트예요</p>
                  </article>

                  <article class="sd-point-item" id="sd-point-sympathetic">
                    <div class="sd-point-heading">
                      <span class="sd-point-dot" aria-hidden="true"></span>
                      <h3 data-i18n="sdTabSympathetic">교감</h3>
                    </div>
                    <p data-i18n="sdPointDescSympathetic">몸이 예민하고 긴장된 날 편안한 이완을 돕는 셀프케어 포인트로 활용할 수 있어요</p>
                  </article>

                  <article class="sd-point-item" id="sd-point-endocrine">
                    <div class="sd-point-heading">
                      <span class="sd-point-dot" aria-hidden="true"></span>
                      <h3 data-i18n="sdTabEndocrine">내분비</h3>
                    </div>
                    <p data-i18n="sdPointDescEndocrine">일상적인 신체 리듬과 균형을 관리하는 셀프케어 과정에서 함께 살펴볼 수 있어요</p>
                  </article>

                  <article class="sd-point-item" id="sd-point-brainstem">
                    <div class="sd-point-heading">
                      <span class="sd-point-dot" aria-hidden="true"></span>
                      <h3 data-i18n="sdTabBrainstem">뇌간</h3>
                    </div>
                    <p data-i18n="sdPointDescBrainstem">과도한 각성 상태를 낮추고 휴식 리듬을 준비하는 관리에 참고할 수 있는 포인트예요</p>
                  </article>
                </div>
              </div>
            </section>

            <section class="sd-reason-section">
              <div class="sd-reason-icon" aria-hidden="true">◌</div>
              <div>
                <h2 data-i18n="sdReasonTitle">왜 이 이어포인트를 추천하나요</h2>
                <p data-i18n="sdReasonDesc">신문, 교감, 내분비, 뇌간은 긴장과 각성 상태를 편안하게 조절하고 휴식을 준비하는 셀프케어 흐름으로 함께 구성하기 좋은 이어포인트예요</p>
              </div>
            </section>

            <aside class="sd-notice">
              <span class="sd-notice-symbol" aria-hidden="true">△</span>
              <span data-i18n="sdNotice">본 정보는 일상적인 셀프케어를 위한 참고 자료이며 질환의 진단이나 치료를 대신하지 않습니다</span>
            </aside>
          </div>
        </article>
      </main>
    `;

    var backBtn = container.querySelector('.sd-back-button');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        window.history.back();
      });
    }

    var mapImg = container.querySelector('.sd-map-image');
    var mapPlaceholder = container.querySelector('.sd-map-placeholder');
    if (mapImg && mapPlaceholder) {
      mapImg.addEventListener('error', function () {
        mapImg.style.display = 'none';
        mapPlaceholder.style.display = 'grid';
      });
    }

    var tabs = container.querySelectorAll('.sd-point-tab');
    var items = container.querySelectorAll('.sd-point-item');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = container.querySelector('#' + tab.dataset.target);

        tabs.forEach(function (button) { button.classList.remove('sd-is-active'); });
        items.forEach(function (item) { item.classList.remove('sd-is-active'); });

        tab.classList.add('sd-is-active');
        if (target) target.classList.add('sd-is-active');

        if (window.innerWidth <= 840 && target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    // 검색 결과에서 "point=shenmen" 같은 쿼리로 들어온 경우, 해당 탭을
    // 자동으로 선택한다(기존 탭 클릭 로직을 그대로 재사용).
    var sleepParams = new URLSearchParams(queryString || '');
    var sleepHighlightId = sleepParams.get('point');
    if (sleepHighlightId) {
      var matchingTab = container.querySelector('.sd-point-tab[data-target="sd-point-' + CSS.escape(sleepHighlightId) + '"]');
      if (matchingTab) matchingTab.click();
    }
  }

  // 메인 '오늘 어떤 관리가 필요하신가요' 버튼 6개(수면·마음·소화·피로·목어깨·여성건강)의 페이지.
  // 화면 구성·클래스(sd-*)는 예전 수면 페이지와 같다(renderSleepDetail은 더 이상 쓰지 않음).
  // - 문구(제목·소개·이런 날·이유): js/translations.js 의 cr{Care}*
  // - 혈자리·귀 그림: js/care-pages-data.js (비어 있으면 '준비 중' 문구만 나온다)
  var CARE_TEXT = {
    sleep: { title: 'sdHeroTitle', desc: 'sdHeroDesc', reason: 'crSleepReasonDesc', signs: 'crSleep' },
    calm: { title: 'crCalmHeroTitle', desc: 'crCalmHeroDesc', reason: 'crCalmReasonDesc' },
    digest: { title: 'crDigestHeroTitle', desc: 'crDigestHeroDesc', reason: 'crDigestReasonDesc' },
    fatigue: { title: 'crFatigueHeroTitle', desc: 'crFatigueHeroDesc', reason: 'crFatigueReasonDesc' },
    shoulder: { title: 'crShoulderHeroTitle', desc: 'crShoulderHeroDesc', reason: 'crShoulderReasonDesc' },
    women: { title: 'crWomenHeroTitle', desc: 'crWomenHeroDesc', reason: 'crWomenReasonDesc' }
  };

  function renderCareDetail(container, queryString, careKey) {
    var data = (window.CarePagesData || {})[careKey];
    var txt = CARE_TEXT[careKey];
    if (!data || !txt) { container.innerHTML = ''; return; }
    var t = window.t;
    var activeIndex = 0;

    function isEn() { return window.currentLanguage === 'en'; }
    function nameOf(p) { return isEn() && p.name_en ? p.name_en : p.name; }
    function descOf(p) { return isEn() && p.desc_en ? p.desc_en : p.desc; }

    // 검색 결과 등에서 "?point=신문"처럼 들어오면 그 혈자리를 먼저 보여준다.
    var wanted = new URLSearchParams(queryString || '').get('point');
    if (wanted) {
      data.points.forEach(function (p, i) { if (p.id === wanted || p.name === wanted) activeIndex = i; });
    }

    function isApproved() {
      return !!(window.AccessControl && window.AccessControl.getCurrentState() === 'approved');
    }

    function draw() {
      // 비회원에게는 첫 번째 혈자리만 맛보기로 보여 준다.
      var allPoints = data.points;
      var shown = isApproved() ? allPoints : allPoints.slice(0, 1);
      var hiddenCount = allPoints.length - shown.length;
      if (activeIndex >= shown.length) activeIndex = 0;
      var points = shown;
      var lockedHtml = hiddenCount > 0
        ? '<div class="cr-locked">' +
            '<p>' + escapeHtml(t('crLockedMore').replace('{n}', hiddenCount)) + '</p>' +
            '<button type="button" class="access-state-btn cr-locked-btn">' + escapeHtml(t('crLockedBtn')) + '</button>' +
          '</div>'
        : '';
      var tabsHtml = points.map(function (p, i) {
        return '<button class="sd-point-tab' + (i === activeIndex ? ' sd-is-active' : '') + '" type="button" data-index="' + i + '">' + escapeHtml(nameOf(p)) + '</button>';
      }).join('');

      var itemsHtml = points.map(function (p, i) {
        return '<article class="sd-point-item' + (i === activeIndex ? ' sd-is-active' : '') + '" data-index="' + i + '">' +
          '<div class="sd-point-heading"><span class="sd-point-dot" aria-hidden="true"></span>' +
          '<h3>' + escapeHtml(nameOf(p)) + '</h3></div>' +
          '<p>' + escapeHtml(descOf(p)) + '</p>' +
          '</article>';
      }).join('');

      var alt = (isEn() ? 'Ear point map: ' : '귀 혈자리 이미지: ') + points.map(nameOf).join(', ');
      var P = txt.signs || txt.title.replace('HeroTitle', '');
      var signsHtml =
        '<section class="cr-signs" aria-labelledby="cr-signs-title">' +
          '<h2 class="sd-section-title" id="cr-signs-title">' + t('crSignsTitle') + '</h2>' +
          '<ul class="cr-sign-list">' +
            [1, 2, 3].map(function (i) { return '<li><span class="sd-point-dot" aria-hidden="true"></span><span>' + t(P + 'Sign' + i) + '</span></li>'; }).join('') +
          '</ul>' +
        '</section>';

      container.innerHTML =
        '<main class="sd-page"><article class="sd-detail-card">' +
          '<header class="sd-hero">' +
            '<button class="sd-back-button" type="button" aria-label="' + escapeHtml(t('sdBackAriaLabel')) + '"><span aria-hidden="true">‹</span></button>' +
            '<div class="sd-hero-content">' +
              '<h1>' + t(txt.title) + '</h1>' +
              '<p>' + t(txt.desc) + '</p>' +
            '</div>' +
          '</header>' +
          '<div class="sd-content">' +
            signsHtml +
            (data.points.length ? (
            '<section aria-labelledby="sd-recommended-points-title">' +
              '<h2 class="sd-section-title" id="sd-recommended-points-title">' + t('sdSectionTitle') + '</h2>' +
              '<div class="sd-point-tabs sd-point-tabs--chips" role="tablist" aria-label="' + escapeHtml(t('sdSectionTitle')) + '">' + tabsHtml + '</div>' +
              '<div class="sd-map-section sd-map-section--care">' +
                (data.image ? '<div class="sd-map-image-wrap"><img class="sd-map-image" src="' + escapeHtml(data.image) + '" alt="' + escapeHtml(alt) + '"></div>' : '') +
                '<div class="sd-point-list">' + itemsHtml + lockedHtml + '</div>' +
              '</div>' +
            '</section>'
            ) : '<p class="cr-coming-soon">' + t('crComingSoon') + '</p>') +
            '<section class="sd-reason-section">' +
              '<div class="sd-reason-icon" aria-hidden="true">◌</div>' +
              '<div><h2>' + t('sdReasonTitle') + '</h2>' +
              '<p>' + t(txt.reason) + '</p></div>' +
            '</section>' +
            '<aside class="sd-notice"><span class="sd-notice-symbol" aria-hidden="true">△</span>' +
              '<span>' + t('sdNotice') + '</span></aside>' +
          '</div>' +
        '</article></main>';

      var backBtn = container.querySelector('.sd-back-button');
      if (backBtn) backBtn.addEventListener('click', function () { window.history.back(); });

      var lockedBtn = container.querySelector('.cr-locked-btn');
      if (lockedBtn) lockedBtn.addEventListener('click', function () {
        window.location.hash = '#/apply';
      });

      var tabs = container.querySelectorAll('.sd-point-tab');
      var items = container.querySelectorAll('.sd-point-item');
      function select(i, scroll) {
        activeIndex = i;
        tabs.forEach(function (b) { b.classList.toggle('sd-is-active', Number(b.dataset.index) === i); });
        items.forEach(function (it) { it.classList.toggle('sd-is-active', Number(it.dataset.index) === i); });
        var target = items[i];
        if (scroll && target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () { select(Number(tab.dataset.index), true); });
      });
      items.forEach(function (it) {
        it.addEventListener('click', function () { select(Number(it.dataset.index), false); });
      });
    }

    draw();

    // 언어를 바꾸면 혈자리 이름·설명도 다시 그린다(이전 방문의 훅은 지운다).
    if (window.__careLanguageHook && window.i18nOnLanguageChange) {
      var idx = window.i18nOnLanguageChange.indexOf(window.__careLanguageHook);
      if (idx !== -1) window.i18nOnLanguageChange.splice(idx, 1);
    }
    var myToken = window.__routeToken;
    window.__careLanguageHook = function () {
      if (myToken !== window.__routeToken) return;
      draw();
    };
    if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__careLanguageHook);

    // 로그인·승인 상태가 바뀌면(로그인 직후 등) 맛보기/전체 보기를 다시 그린다.
    if (!window.__careStateHookRegistered && window.AccessControl && window.AccessControl.onStateChange) {
      window.__careStateHookRegistered = true;
      window.AccessControl.onStateChange(function () {
        if (window.__careLanguageHook) window.__careLanguageHook();
      });
    }
  }

  // 개인정보 수집·이용 동의 버전. 동의 문구(seminarPrivacyConsentText 번역
  // 키)를 실제로 바꿀 때만 이 값도 함께 갱신한다 — DB의
  // seminar_applications.privacy_policy_version에 그대로 저장되어, 나중에
  // "어떤 버전의 문구에 동의했는지" 신청 시점 기준으로 추적할 수 있게 한다.
  var SEMINAR_PRIVACY_POLICY_VERSION = '2026-08-14-v1';

  function renderSeminarPage(container) {
    var myToken = window.__routeToken;
    function isStale() {
      return myToken !== window.__routeToken;
    }

    // 언어 훅은 라우트를 재방문할 때마다 새로 등록되므로, 이전 방문에서
    // 남은 훅이 계속 쌓이지 않도록 먼저 제거한다(이어포인트 상세페이지와
    // 동일한 패턴).
    if (window.__seminarLanguageHook && window.i18nOnLanguageChange) {
      var prevSeminarHookIdx = window.i18nOnLanguageChange.indexOf(window.__seminarLanguageHook);
      if (prevSeminarHookIdx !== -1) window.i18nOnLanguageChange.splice(prevSeminarHookIdx, 1);
    }
    window.__seminarLanguageHook = null;

    container.innerHTML =
      '<div class="seminar-page">' +
      '<p class="seminar-loading" data-i18n="seminarLoading">' + window.t('seminarLoading') + '</p>' +
      '</div>';

    function renderMessageState(modifier, textKey) {
      if (isStale()) return;
      container.innerHTML =
        '<div class="seminar-page">' +
        '<div class="seminar-state ' + modifier + '">' +
        '<p class="seminar-state-text" data-i18n="' + textKey + '">' + window.t(textKey) + '</p>' +
        '</div>' +
        '</div>';
    }

    window.SeminarRepo.loadPublishedSeminars().then(function (res) {
      if (isStale()) return;

      if (res.error) {
        // Supabase 오류 객체를 그대로 출력하지 않는다 — 고정 문구만 남긴다.
        console.error('[Seminar] 세미나 목록 조회에 실패했습니다.');
        renderMessageState('seminar-state--error', 'seminarLoadError');
        return;
      }

      var seminars = res.data || [];
      if (seminars.length === 0) {
        renderMessageState('seminar-state--empty', 'seminarEmpty');
        var st = container.querySelector('.seminar-state--empty');
        if (st) st.insertAdjacentHTML('beforeend',
          '<p class="seminar-state-more" data-i18n="seminarEmptyMore">' + window.t('seminarEmptyMore') + '</p>' +
          '<div class="seminar-state-actions">' +
          '<a class="seminar-state-btn is-primary" href="https://www.instagram.com/730_skin/" target="_blank" rel="noopener" data-i18n="seminarEmptyFollow">' + window.t('seminarEmptyFollow') + '</a>' +
          '<a class="seminar-state-btn" href="#/apply" data-i18n="seminarEmptyTeam">' + window.t('seminarEmptyTeam') + '</a>' +
          '</div>');
        return;
      }

      renderSeminarList(seminars);
    }).catch(function () {
      console.error('[Seminar] 세미나 목록 조회 중 예외가 발생했습니다.');
      renderMessageState('seminar-state--error', 'seminarLoadError');
    });

    // ── 언어별 표시값 선택 헬퍼 ──
    // 영문 컬럼이 null이거나 빈 문자열이면 한국어 값으로 대체한다. DB
    // 원본(starts_at/ends_at 등)은 이 함수들이 전혀 수정하지 않는다.
    function pickLang(koValue, enValue) {
      if (window.currentLanguage === 'en' && enValue && String(enValue).trim()) return enValue;
      return koValue || '';
    }

    function formatDateTime(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var locale = window.currentLanguage === 'en' ? 'en-US' : 'ko-KR';
      try {
        return d.toLocaleString(locale, {
          timeZone: 'Asia/Seoul',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'short',
          hour: 'numeric',
          minute: '2-digit'
        });
      } catch (e) {
        return d.toISOString();
      }
    }

    function scheduleText(seminar) {
      var start = formatDateTime(seminar.starts_at);
      if (!seminar.ends_at) return start;
      return start + ' ~ ' + formatDateTime(seminar.ends_at);
    }

    // price가 양수일 때만 언어별로 다시 포맷해야 하므로(문의/무료는 고정
    // 번역 키), 이 함수는 그 경우에만 호출한다.
    function positivePriceText(seminar) {
      var num = Number(seminar.price);
      return window.currentLanguage === 'en'
        ? num.toLocaleString('en-US') + ' KRW'
        : num.toLocaleString('ko-KR') + '원';
    }

    function statusLabelKey(status) {
      if (status === 'open') return 'seminarStatusOpen';
      if (status === 'closed') return 'seminarStatusClosed';
      if (status === 'cancelled') return 'seminarStatusCancelled';
      return 'seminarStatusUpcoming';
    }

    function applyButtonKey(status) {
      if (status === 'open') return 'seminarApplyBtn';
      if (status === 'closed') return 'seminarApplyClosedBtn';
      if (status === 'cancelled') return 'seminarApplyCancelledBtn';
      return 'seminarApplyUpcomingBtn';
    }

    function buildForm(seminar, idx) {
      return (
        '<form class="seminar-apply-form" data-seminar-form="' + idx + '" novalidate>' +
        '<h3 class="seminar-form-title" data-i18n="seminarFormTitle">' + window.t('seminarFormTitle') + '</h3>' +

        '<div class="seminar-field">' +
        '<label class="seminar-field-label" for="seminar-name-' + idx + '" data-i18n="seminarNameLabel">' + window.t('seminarNameLabel') + '</label>' +
        '<input type="text" class="seminar-input" id="seminar-name-' + idx + '" name="name" maxlength="50" autocomplete="name" required ' +
        'data-i18n-placeholder="seminarNamePlaceholder" placeholder="' + escapeHtml(window.t('seminarNamePlaceholder')) + '">' +
        '<p class="seminar-field-error" data-field-error="name"></p>' +
        '</div>' +

        '<div class="seminar-field">' +
        '<label class="seminar-field-label" for="seminar-phone-' + idx + '" data-i18n="seminarPhoneLabel">' + window.t('seminarPhoneLabel') + '</label>' +
        '<input type="tel" class="seminar-input" id="seminar-phone-' + idx + '" name="phone" maxlength="30" autocomplete="tel" required ' +
        'data-i18n-placeholder="seminarPhonePlaceholder" placeholder="' + escapeHtml(window.t('seminarPhonePlaceholder')) + '">' +
        '<p class="seminar-field-error" data-field-error="phone"></p>' +
        '</div>' +

        '<div class="seminar-field">' +
        '<span class="seminar-field-label" data-i18n="seminarApplicantTypeLabel">' + window.t('seminarApplicantTypeLabel') + '</span>' +
        '<div class="seminar-radio-group">' +
        '<label class="seminar-radio-option"><input type="radio" name="seminar-applicant-type-' + idx + '" value="business"> ' +
        '<span data-i18n="seminarApplicantTypeBusiness">' + window.t('seminarApplicantTypeBusiness') + '</span></label>' +
        '<label class="seminar-radio-option"><input type="radio" name="seminar-applicant-type-' + idx + '" value="general"> ' +
        '<span data-i18n="seminarApplicantTypeGeneral">' + window.t('seminarApplicantTypeGeneral') + '</span></label>' +
        '</div>' +
        '<p class="seminar-field-error" data-field-error="applicantType"></p>' +
        '</div>' +

        '<div class="seminar-field">' +
        '<span class="seminar-field-label" data-i18n="seminarPurposeLabel">' + window.t('seminarPurposeLabel') + '</span>' +
        '<div class="seminar-checkbox-group">' +
        '<label class="seminar-checkbox-option"><input type="checkbox" name="purpose" value="personal_learning"> ' +
        '<span data-i18n="seminarPurposePersonalLearning">' + window.t('seminarPurposePersonalLearning') + '</span></label>' +
        '<label class="seminar-checkbox-option"><input type="checkbox" name="purpose" value="clinic_review"> ' +
        '<span data-i18n="seminarPurposeClinicReview">' + window.t('seminarPurposeClinicReview') + '</span></label>' +
        '<label class="seminar-checkbox-option"><input type="checkbox" name="purpose" value="product_inquiry"> ' +
        '<span data-i18n="seminarPurposeProductInquiry">' + window.t('seminarPurposeProductInquiry') + '</span></label>' +
        '<label class="seminar-checkbox-option"><input type="checkbox" name="purpose" value="other"> ' +
        '<span data-i18n="seminarPurposeOther">' + window.t('seminarPurposeOther') + '</span></label>' +
        '</div>' +
        '<p class="seminar-field-error" data-field-error="purpose"></p>' +
        '</div>' +

        '<div class="seminar-field seminar-field--consent">' +
        '<label class="seminar-consent-option">' +
        '<input type="checkbox" name="consent">' +
        '<span data-i18n="seminarPrivacyConsentLabel">' + window.t('seminarPrivacyConsentLabel') + '</span>' +
        '</label>' +
        '<p class="seminar-consent-text" data-i18n="seminarPrivacyConsentText">' + window.t('seminarPrivacyConsentText') + '</p>' +
        '<p class="seminar-field-error" data-field-error="consent"></p>' +
        '</div>' +

        '<button type="submit" class="seminar-submit-btn" data-i18n="seminarSubmitBtn">' + window.t('seminarSubmitBtn') + '</button>' +
        '<p class="seminar-form-status" data-form-status="' + idx + '" aria-live="polite"></p>' +
        '</form>'
      );
    }

    function buildCard(seminar, idx) {
      var titleText = pickLang(seminar.title, seminar.title_en);
      var descText = pickLang(seminar.description, seminar.description_en);
      var locationText = pickLang(seminar.location, seminar.location_en);
      var notesText = pickLang(seminar.notes, seminar.notes_en);
      var safeStatus = escapeHtml(seminar.status || 'upcoming');
      var statusKey = statusLabelKey(seminar.status);

      var priceHtml;
      if (seminar.price === null || seminar.price === undefined) {
        priceHtml = '<span class="seminar-card-value" data-i18n="seminarPriceTBD">' + window.t('seminarPriceTBD') + '</span>';
      } else if (Number(seminar.price) === 0) {
        priceHtml = '<span class="seminar-card-value" data-i18n="seminarPriceFree">' + window.t('seminarPriceFree') + '</span>';
      } else {
        priceHtml = '<span class="seminar-card-value" data-seminar-price="' + idx + '">' + escapeHtml(positivePriceText(seminar)) + '</span>';
      }

      var capacityHtml = (seminar.capacity === null || seminar.capacity === undefined)
        ? '<span class="seminar-card-value" data-i18n="seminarCapacityUnlimited">' + window.t('seminarCapacityUnlimited') + '</span>'
        : '<span class="seminar-card-value">' + escapeHtml(String(seminar.capacity)) + '</span>';

      var descHtml = descText
        ? '<p class="seminar-card-desc" data-seminar-desc="' + idx + '">' + escapeHtml(descText) + '</p>'
        : '';

      var locationHtml = locationText
        ? '<div class="seminar-card-row"><span class="seminar-card-label" data-i18n="seminarLocationLabel">' + window.t('seminarLocationLabel') + '</span>' +
          '<span class="seminar-card-value" data-seminar-location="' + idx + '">' + escapeHtml(locationText) + '</span></div>'
        : '';

      var notesHtml = notesText
        ? '<div class="seminar-card-row"><span class="seminar-card-label" data-i18n="seminarNotesLabel">' + window.t('seminarNotesLabel') + '</span>' +
          '<p class="seminar-card-value" data-seminar-notes="' + idx + '">' + escapeHtml(notesText) + '</p></div>'
        : '';

      var safeKakao = safeUrl(seminar.kakao_url);
      var kakaoHtml = safeKakao
        ? '<a class="seminar-kakao-btn" href="' + escapeHtml(safeKakao) + '" target="_blank" rel="noopener noreferrer" data-i18n="seminarKakaoBtn">' + window.t('seminarKakaoBtn') + '</a>'
        : '';

      var actionHtml = seminar.status === 'open'
        ? buildForm(seminar, idx)
        : '<button type="button" class="seminar-apply-btn seminar-apply-btn--disabled" disabled data-i18n="' + applyButtonKey(seminar.status) + '">' + window.t(applyButtonKey(seminar.status)) + '</button>';

      return (
        '<section class="seminar-card" data-seminar-card="' + idx + '">' +
        '<span class="seminar-card-status seminar-card-status--' + safeStatus + '" data-i18n="' + statusKey + '">' + window.t(statusKey) + '</span>' +
        '<h2 class="seminar-card-title" data-seminar-title="' + idx + '">' + escapeHtml(titleText) + '</h2>' +
        descHtml +
        '<div class="seminar-card-row"><span class="seminar-card-label" data-i18n="seminarScheduleLabel">' + window.t('seminarScheduleLabel') + '</span>' +
        '<span class="seminar-card-value" data-seminar-schedule="' + idx + '">' + escapeHtml(scheduleText(seminar)) + '</span></div>' +
        locationHtml +
        '<div class="seminar-card-row"><span class="seminar-card-label" data-i18n="seminarPriceLabel">' + window.t('seminarPriceLabel') + '</span>' + priceHtml + '</div>' +
        '<div class="seminar-card-row"><span class="seminar-card-label" data-i18n="seminarCapacityLabel">' + window.t('seminarCapacityLabel') + '</span>' + capacityHtml + '</div>' +
        notesHtml +
        kakaoHtml +
        actionHtml +
        '</section>'
      );
    }

    function renderSeminarList(seminars) {
      container.innerHTML =
        '<div class="seminar-page">' +
        '<div class="section-title">' +
        '<h1 data-i18n="seminarPageTitle">' + window.t('seminarPageTitle') + '</h1>' +
        '<p class="seminar-page-desc" data-i18n="seminarPageDesc">' + window.t('seminarPageDesc') + '</p>' +
        '</div>' +
        '<div class="seminar-card-list">' +
        seminars.map(function (seminar, idx) { return buildCard(seminar, idx); }).join('') +
        '</div>' +
        '</div>';

      seminars.forEach(function (seminar, idx) {
        if (seminar.status !== 'open') return;
        var form = container.querySelector('[data-seminar-form="' + idx + '"]');
        if (form) initSeminarForm(form, seminar);
      });

      // 언어를 바꿔도 대부분의 문구는 data-i18n 덕분에 자동으로 갱신된다.
      // 다만 title/description/location/notes(한영 컬럼 중 선택)와
      // 일정·가격(로케일에 맞춰 새로 포맷한 문자열)은 렌더링 시점에 만든
      // 값이라 별도로 갱신해야 한다. innerHTML로 폼 전체를 다시 그리면
      // 입력 중이던 값이 사라지므로, textContent만 바꾸는 이 훅으로
      // 처리한다(이어포인트 상세페이지의 언어 훅과 동일한 접근).
      window.__seminarLanguageHook = function () {
        if (isStale()) return;
        seminars.forEach(function (seminar, idx) {
          var titleEl = container.querySelector('[data-seminar-title="' + idx + '"]');
          if (titleEl) titleEl.textContent = pickLang(seminar.title, seminar.title_en);

          var descEl = container.querySelector('[data-seminar-desc="' + idx + '"]');
          if (descEl) descEl.textContent = pickLang(seminar.description, seminar.description_en);

          var locationEl = container.querySelector('[data-seminar-location="' + idx + '"]');
          if (locationEl) locationEl.textContent = pickLang(seminar.location, seminar.location_en);

          var notesEl = container.querySelector('[data-seminar-notes="' + idx + '"]');
          if (notesEl) notesEl.textContent = pickLang(seminar.notes, seminar.notes_en);

          var scheduleEl = container.querySelector('[data-seminar-schedule="' + idx + '"]');
          if (scheduleEl) scheduleEl.textContent = scheduleText(seminar);

          var priceEl = container.querySelector('[data-seminar-price="' + idx + '"]');
          if (priceEl) priceEl.textContent = positivePriceText(seminar);
        });

        // 검증 오류/신청 상태 문구는 el.dataset.i18nKey에 저장해 둔 번역
        // 키로만 다시 그린다 — 키가 없는(=현재 아무 메시지도 없는) 요소는
        // 건드리지 않으므로, 숨겨져 있던 오류가 언어 전환만으로 새로
        // 나타나지는 않는다. 이름/연락처/선택값/동의 체크박스는 이 훅이
        // 전혀 건드리지 않는다.
        container.querySelectorAll('.seminar-field-error, .seminar-form-status').forEach(function (el) {
          var key = el.dataset.i18nKey;
          if (key) el.textContent = window.t(key);
        });
      };
      if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__seminarLanguageHook);
    }

    function initSeminarForm(form, seminar) {
      var nameInput = form.querySelector('input[name="name"]');
      var phoneInput = form.querySelector('input[name="phone"]');
      var typeInputs = form.querySelectorAll('input[type="radio"]');
      var purposeInputs = form.querySelectorAll('input[name="purpose"]');
      var consentInput = form.querySelector('input[name="consent"]');
      var submitBtn = form.querySelector('.seminar-submit-btn');
      var statusEl = form.querySelector('[data-form-status]');
      var PHONE_CHARSET = /^[0-9+\-() ]+$/;
      var ALLOWED_PURPOSES = ['personal_learning', 'clinic_review', 'product_inquiry', 'other'];

      function fieldError(field) {
        return form.querySelector('[data-field-error="' + field + '"]');
      }

      // 오류 문구는 번역된 텍스트가 아니라 번역 키를 el.dataset.i18nKey에
      // 저장해 두고, 그 키로 window.t()를 호출해 화면에 그린다. 언어 전환
      // 훅(__seminarLanguageHook)이 이 키를 읽어 다시 그릴 수 있게 하기
      // 위함이다. key가 없으면(빈 값) 문구와 키를 모두 지운다 — 언어
      // 전환 과정에서 숨겨진 오류가 새로 나타나지 않는 이유이기도 하다.
      function setFieldError(field, key) {
        var el = fieldError(field);
        if (!el) return;
        if (key) {
          el.dataset.i18nKey = key;
          el.textContent = window.t(key);
        } else {
          delete el.dataset.i18nKey;
          el.textContent = '';
        }
      }

      function clearErrors() {
        form.querySelectorAll('.seminar-field-error').forEach(function (el) {
          delete el.dataset.i18nKey;
          el.textContent = '';
        });
      }

      // 제출 상태 문구(제출 중/성공/실패)도 필드 오류와 동일하게 번역
      // 키를 저장해 두고 그 키로만 다시 그린다.
      function setStatus(key, isError) {
        if (key) {
          statusEl.dataset.i18nKey = key;
          statusEl.textContent = window.t(key);
        } else {
          delete statusEl.dataset.i18nKey;
          statusEl.textContent = '';
        }
        statusEl.className = 'seminar-form-status' + (isError ? ' seminar-form-status--error' : key ? ' seminar-form-status--success' : '');
      }

      // DB의 CHECK 제약과 동일한 조건으로 프론트에서 먼저 검증한다 —
      // 여기서 막지 못한 값도 최종적으로는 DB CHECK가 다시 막아준다.
      function validate() {
        clearErrors();
        var valid = true;

        var name = nameInput.value.trim();
        if (!name) {
          setFieldError('name', 'seminarValidationNameRequired');
          valid = false;
        } else if (name.length > 50) {
          setFieldError('name', 'seminarValidationNameLength');
          valid = false;
        }

        var phone = phoneInput.value.trim();
        var digitCount = phone.replace(/[^0-9]/g, '').length;
        if (!phone) {
          setFieldError('phone', 'seminarValidationPhoneRequired');
          valid = false;
        } else if (phone.length > 30 || !PHONE_CHARSET.test(phone)) {
          setFieldError('phone', 'seminarValidationPhoneCharset');
          valid = false;
        } else if (digitCount < 7 || digitCount > 15) {
          setFieldError('phone', 'seminarValidationPhoneDigitCount');
          valid = false;
        }

        var applicantType = null;
        typeInputs.forEach(function (el) { if (el.checked) applicantType = el.value; });
        if (!applicantType) {
          setFieldError('applicantType', 'seminarValidationApplicantTypeRequired');
          valid = false;
        }

        // 허용된 4개 코드만 통과시키고(화이트리스트), Set으로 중복을
        // 제거한 뒤 1~4개 범위인지 명시적으로 검사한다 — DB CHECK
        // (purposes <@ 허용 배열, cardinality 1~4)와 동일한 조건을 코드에도
        // 명시해 둔다. 현재 체크박스가 4개뿐이라 4개 초과는 실제로는
        // 발생하지 않지만, 방어 목적으로 명시적으로 막는다.
        var purposesSeen = new Set();
        var purposes = [];
        purposeInputs.forEach(function (el) {
          if (el.checked && ALLOWED_PURPOSES.indexOf(el.value) !== -1 && !purposesSeen.has(el.value)) {
            purposesSeen.add(el.value);
            purposes.push(el.value);
          }
        });
        if (purposes.length === 0 || purposes.length > 4) {
          setFieldError('purpose', 'seminarValidationPurposeRequired');
          valid = false;
        }

        if (!consentInput.checked) {
          setFieldError('consent', 'seminarValidationConsentRequired');
          valid = false;
        }

        if (!valid) return null;

        return {
          seminar_id: seminar.id,
          name: name,
          phone: phone,
          applicant_type: applicantType,
          purposes: purposes,
          privacy_agreed: true,
          privacy_policy_version: SEMINAR_PRIVACY_POLICY_VERSION
        };
      }

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (submitBtn.dataset.busy === 'true') return;

        var payload = validate();
        if (!payload) return;

        submitBtn.dataset.busy = 'true';
        submitBtn.disabled = true;
        setStatus('seminarSubmitting', false);

        try {
          var res = await window.SeminarRepo.submitApplication(payload);

          if (res.error) {
            // Supabase 오류 객체를 그대로 출력하지 않는다 — 고정 문구만 남긴다.
            console.error('[Seminar] 신청 저장에 실패했습니다.');
            setStatus('seminarSubmitError', true);
            return;
          }

          setStatus('seminarSubmitSuccess', false);
          // 신청 성공 후 개인정보가 담긴 입력값을 화면에서 지운다.
          form.reset();
          clearErrors();
        } catch (err) {
          console.error('[Seminar] 신청 저장 중 예외가 발생했습니다.');
          setStatus('seminarSubmitError', true);
        } finally {
          // 성공/실패/예외 여부와 관계없이 항상 이 폼의 잠금만 해제한다.
          submitBtn.dataset.busy = 'false';
          submitBtn.disabled = false;
        }
      });
    }
  }

  function renderProductsList(container) {
    container.innerHTML =
      '<section class="page-section products-page">' +
      '<div class="section-title"><h2 data-i18n="navProducts">' + window.t('navProducts') + '</h2></div>' +
      '<div class="products-state" id="products-state">' +
      '<p class="products-loading" data-i18n="productsLoading">' + window.t('productsLoading') + '</p>' +
      '</div>' +
      '</section>';

    var stateEl = container.querySelector('#products-state');
    var client = window.supabaseClient;
    var lastProducts = null;

    function formatPrice(price) {
      var num = Number(price);
      if (isNaN(num)) return price;
      return window.currentLanguage === 'en'
        ? '$' + num.toLocaleString('en-US')
        : num.toLocaleString('ko-KR') + '원';
    }

    function renderUnavailable() {
      stateEl.innerHTML = '<p class="products-empty" data-i18n="productsEmpty">' + window.t('productsEmpty') + '</p>';
    }

    function renderProducts(products) {
      lastProducts = products;

      if (!products || products.length === 0) {
        renderUnavailable();
        return;
      }

      var lang = window.currentLanguage;

      stateEl.innerHTML = '<div class="products-grid">' +
        products.map(function (p) {
          var thumb = p.thumbnail_url || p.image_url || '';
          var name = (lang === 'en' && p.name_en) ? p.name_en : (p.name || '');
          var summary = (lang === 'en' && p.summary_en) ? p.summary_en : p.summary;
          var detailHref = '#/product/' + encodeURIComponent(p.id);
          return '<div class="product-card">' +
            '<a class="product-thumb" href="' + detailHref + '">' +
            (p.is_featured ? '<span class="product-badge" data-i18n="productsFeaturedBadge">' + window.t('productsFeaturedBadge') + '</span>' : '') +
            (thumb ? '<img src="' + thumb + '" alt="' + name + '">' : '') +
            '</a>' +
            '<a class="product-name" href="' + detailHref + '">' + name + '</a>' +
            (summary ? '<p class="product-summary">' + summary + '</p>' : '') +
            (p.price != null ? '<p class="product-price">' + formatPrice(p.price) + '</p>' : '') +
            '<a class="product-buy-btn" href="' + detailHref + '">' + (window.currentLanguage === 'en' ? 'View details' : '자세히 보기') + '</a>' +
            '</div>';
        }).join('') +
        '</div>';
      stateEl.insertAdjacentHTML('beforeend', '<p class="products-more"><a href="https://smartstore.naver.com/730pelises" target="_blank" rel="noopener" data-i18n="productsMoreStore">' + window.t('productsMoreStore') + ' →</a></p>');
    }

    // 언어를 바꿨을 때, 이미 불러온 상품 목록을 새 요청 없이 다시 그려서
    // 이름/요약(및 통화 표기)이 즉시 바뀌도록 한다. 라우트를 재방문할 때마다
    // 이전 훅이 계속 쌓이지 않도록 매번 교체한다.
    if (window.__productsLanguageHook && window.i18nOnLanguageChange) {
      var idx = window.i18nOnLanguageChange.indexOf(window.__productsLanguageHook);
      if (idx !== -1) window.i18nOnLanguageChange.splice(idx, 1);
    }
    window.__productsLanguageHook = function () {
      if (!container.isConnected) return;
      if (lastProducts) renderProducts(lastProducts);
    };
    if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__productsLanguageHook);

    if (!client) {
      renderUnavailable();
      return;
    }

    client
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('sort_order', { ascending: true })
      .then(function (res) {
        if (res.error) {
          console.error('[Products] 상품을 불러오지 못했습니다:', res.error);
          renderUnavailable();
          return;
        }
        renderProducts(res.data);
      });
  }

  // 통합 검색 결과 페이지. 검색어는 js/search-engine.js가 관리하는 색인을
  // 그대로 쓰고, 여기서는 결과를 화면에 그리기만 한다. 검색어와 상품
  // 데이터는 사용자가 제어할 수 있는 값이라 innerHTML 문자열 조합이 아니라
  // DOM API(textContent)로만 채워서, 어떤 값이 와도 텍스트로만 표시되게 한다.
  function renderSearchResults(container, queryString) {
    var params = new URLSearchParams(queryString || '');
    var query = (params.get('q') || '').trim();

    container.innerHTML =
      '<section class="page-section search-results-page">' +
      '<div class="section-title"><h2 id="search-results-heading"></h2></div>' +
      '<div id="search-results-body"></div>' +
      '</section>';

    var headingEl = container.querySelector('#search-results-heading');
    var bodyEl = container.querySelector('#search-results-body');

    if (!query) {
      headingEl.textContent = window.t('searchNoResultsTitle');
      renderEmptyState(bodyEl, '');
      return;
    }

    var results = window.Search ? window.Search.search(query) : [];

    var headingTemplate = window.t('searchResultHeading');
    headingEl.textContent = headingTemplate
      .replace('{query}', query)
      .replace('{count}', String(results.length))
      .replace('{resultWord}', results.length === 1 ? 'result' : 'results');

    if (results.length === 0) {
      renderEmptyState(bodyEl, query);
      return;
    }

    renderResultList(bodyEl, results);

    function renderResultList(root, list) {
      root.innerHTML = '';
      var grid = document.createElement('div');
      grid.className = 'search-results-grid';

      list.forEach(function (item) {
        var card = document.createElement('article');
        card.className = 'search-result-card';

        var typeEl = document.createElement('p');
        typeEl.className = 'search-result-type';
        typeEl.textContent = item.typeLabel;
        card.appendChild(typeEl);

        var titleEl = document.createElement('h3');
        titleEl.className = 'search-result-title';
        titleEl.textContent = item.title;
        card.appendChild(titleEl);

        if (item.desc) {
          var descEl = document.createElement('p');
          descEl.className = 'search-result-desc';
          descEl.textContent = item.desc;
          card.appendChild(descEl);
        }

        if (item.keywords && item.keywords.length > 0) {
          var symptomEl = document.createElement('p');
          symptomEl.className = 'search-result-symptoms';
          symptomEl.textContent = item.keywords.slice(0, 4).join(', ');
          card.appendChild(symptomEl);
        }

        var btn = document.createElement('a');
        btn.className = 'search-result-btn';
        btn.href = item.route;
        btn.textContent = window.t('searchDetailBtn');
        card.appendChild(btn);

        grid.appendChild(card);
      });

      root.appendChild(grid);
    }

    function renderEmptyState(root, q) {
      root.innerHTML = '';
      var wrap = document.createElement('div');
      wrap.className = 'search-empty-state';

      if (q) {
        var title = document.createElement('p');
        title.className = 'search-empty-title';
        title.textContent = window.t('searchNoResultsTitle');
        wrap.appendChild(title);
      }

      var desc = document.createElement('p');
      desc.className = 'search-empty-desc';
      desc.textContent = window.t('searchNoResultsDesc');
      wrap.appendChild(desc);

      var popularHeading = document.createElement('p');
      popularHeading.className = 'search-panel-heading';
      popularHeading.textContent = window.t('searchPopularHeading');
      wrap.appendChild(popularHeading);

      var list = document.createElement('div');
      list.className = 'search-recent-list';
      ['수면', '스트레스', '두통', '소화', '면역', '무릎'].forEach(function (term) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'search-recent-chip-label search-popular-term';
        chip.textContent = term;
        chip.addEventListener('click', function () {
          window.Search.addRecent(term);
          window.location.hash = '#/search?q=' + encodeURIComponent(term);
        });
        list.appendChild(chip);
      });
      wrap.appendChild(list);

      root.appendChild(wrap);
    }
  }

  // 로그인 + 승인된 교육생만 볼 수 있는 관심 이어포인트 목록. 접근 판정은
  // checkEducationAccess()가 이미 끝낸 뒤 호출되므로, 여기서는 즐겨찾기
  // 데이터 로딩/표시만 담당한다.
  function renderFavoritesList(container, session) {
    var client = window.supabaseClient;
    var myToken = window.__routeToken;

    container.innerHTML =
      '<section class="page-section favorites-page">' +
      '<div class="section-title"><h2 data-i18n="navFavorites">' + window.t('navFavorites') + '</h2></div>' +
      '<div id="favorites-body"></div>' +
      '</section>';

    var bodyEl = container.querySelector('#favorites-body');

    function renderState(className, titleKey, descKey, action) {
      bodyEl.innerHTML = '';
      var wrap = document.createElement('div');
      wrap.className = 'favorites-state ' + className;

      if (titleKey) {
        var title = document.createElement('p');
        title.className = 'favorites-state-title';
        title.textContent = window.t(titleKey);
        wrap.appendChild(title);
      }

      var desc = document.createElement('p');
      desc.className = 'favorites-state-desc';
      desc.textContent = window.t(descKey);
      wrap.appendChild(desc);

      if (action) wrap.appendChild(action);
      bodyEl.appendChild(wrap);
    }

    function renderLoading() {
      bodyEl.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'favorites-loading';
      p.textContent = window.t('favoritesLoadingText');
      bodyEl.appendChild(p);
    }

    function renderError() {
      renderState('favorites-state--error', null, 'favoritesErrorText', null);
    }

    function renderEmpty() {
      var btn = document.createElement('a');
      btn.href = '#/ear-point';
      btn.className = 'favorites-state-btn';
      btn.textContent = window.t('favoritesBrowseBtn');
      renderState('favorites-state--empty', 'favoritesEmptyTitle', 'favoritesEmptyDesc', btn);
    }

    function renderList(items, userId) {
      bodyEl.innerHTML = '<div class="point-grid" id="favorites-grid"></div>';
      var grid = bodyEl.querySelector('#favorites-grid');

      items.forEach(function (p) {
        var name = p.name;
        var desc = p.desc;

        var card = document.createElement('div');
        card.className = 'point-card';
        card.dataset.pointId = p.id;

        var media = document.createElement('div');
        media.className = 'point-media';

        if (p.imageUrl) {
          var img = document.createElement('img');
          img.src = p.imageUrl;
          img.alt = name;
          media.appendChild(img);
        } else {
          var placeholder = document.createElement('div');
          placeholder.className = 'point-media-placeholder';
          placeholder.setAttribute('aria-hidden', 'true');
          media.appendChild(placeholder);
        }

        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'like-btn';
        removeBtn.setAttribute('aria-pressed', 'true');
        removeBtn.setAttribute('aria-label', name + ' ' + window.t('favoritesRemoveAriaLabel'));
        removeBtn.textContent = '♥';
        removeBtn.addEventListener('click', function () {
          if (removeBtn.dataset.busy === 'true') return;
          removeBtn.dataset.busy = 'true';
          removeBtn.disabled = true;

          client.from('user_favorites').delete().eq('user_id', userId).eq('ear_point_id', p.id).then(function (res) {
            if (res.error) {
              removeBtn.dataset.busy = 'false';
              removeBtn.disabled = false;
              return;
            }
            card.remove();
            if (grid.children.length === 0) renderEmpty();
          });
        });
        media.appendChild(removeBtn);

        var nameEl = document.createElement('p');
        nameEl.className = 'point-name';
        nameEl.textContent = name;

        var descEl = document.createElement('p');
        descEl.className = 'point-desc';
        descEl.textContent = desc;

        card.appendChild(media);
        card.appendChild(nameEl);
        card.appendChild(descEl);
        grid.appendChild(card);
      });
    }

    if (!client) {
      renderError();
      return;
    }

    renderLoading();

    Promise.all([
      client.from('user_favorites').select('ear_point_id').eq('user_id', session.user.id),
      window.EarPointsRepo.load()
    ]).then(function (results) {
      if (myToken !== window.__routeToken) return;
      var favRes = results[0];
      var allPoints = results[1];

      if (favRes.error) {
        renderError();
        return;
      }
      var ids = favRes.data.map(function (row) { return row.ear_point_id; });
      if (ids.length === 0) {
        renderEmpty();
        return;
      }
      var items = allPoints.filter(function (p) { return ids.indexOf(p.id) !== -1; });
      renderList(items, session.user.id);
    }).catch(function () {
      if (myToken === window.__routeToken) renderError();
    });
  }

  // 마이페이지: 승인된 교육생의 기본 정보 요약 + 관심 혈자리 바로가기.
  // 세미나 신청 내역 확인은 실제 연동된 데이터가 없어 준비 중 안내만 표시한다.

  // ===== 상품 상세페이지 (#/product/상품id) =====
  // 누구나 볼 수 있다. 승인된 회원이면 파트너 전용가와 '전용몰에서 주문하기'를,
  // 아니면 스마트스토어 구매 버튼을 보여준다.
  function renderProductDetail(container, queryString, productId) {
    var client = window.supabaseClient;
    container.innerHTML = '<section class="page-section pd-page"><div class="pd-wrap"><p class="shop-loading">불러오는 중…</p></div></section>';
    var wrap = container.querySelector('.pd-wrap');
    if (!client || !productId) { wrap.innerHTML = '<p class="shop-empty">상품을 찾을 수 없어요.</p>'; return; }
    var pid = decodeURIComponent(productId);

    Promise.all([
      client.from('products').select('*').eq('status', 'active'),
      client.rpc('list_partner_products')
    ]).then(function (res) {
      if (!container.isConnected) return;
      var p = ((res[0] && res[0].data) || []).filter(function (x) { return String(x.id) === pid; })[0];
      if (!p) { wrap.innerHTML = '<p class="shop-empty">상품을 찾을 수 없어요.</p><p class="pd-back"><a href="#/products">← 상품 목록</a></p>'; return; }
      var partner = (!res[1].error && res[1].data) ? res[1].data.filter(function (x) { return x.id === pid; })[0] : null;
      var isPartner = !res[1].error;
      var images = [p.thumbnail_url || p.image_url].concat(p.detail_images || []).filter(Boolean);
      var desc = (p.description || '').split(/\n{2,}/).map(function (para) {
        return '<p>' + shopEsc(para).replace(/\n/g, '<br>') + '</p>';
      }).join('');
      var qty = 1;

      var priceHtml = partner
        ? '<p class="pd-price">' + (p.price ? '<span class="shop-was">' + won(p.price) + '</span>' : '') +
          (p.price && p.price > partner.partner_price ? '<span class="shop-off">' + Math.round((1 - partner.partner_price / p.price) * 100) + '%</span>' : '') +
          '<b>' + won(partner.partner_price) + '</b><span class="pd-tag">파트너 전용가</span></p>'
        : (p.price != null ? '<p class="pd-price"><b>' + won(p.price) + '</b></p>' : '');

      var buyHtml = partner
        ? '<div class="pd-buy"><div class="shop-qty pd-qty"><button type="button" data-step="-1" aria-label="빼기">−</button><span id="pd-qty">1</span><button type="button" data-step="1" aria-label="더하기">+</button></div>' +
          '<button type="button" class="shop-submit pd-order" id="pd-order">전용몰에서 주문하기</button></div>'
        : (p.purchase_url ? '<a class="shop-submit pd-order pd-link" href="' + shopEsc(p.purchase_url) + '" target="_blank" rel="noopener">스마트스토어에서 구매하기</a>' : '') +
          (isPartner ? '' : '<p class="shop-muted">승인된 파트너 회원은 파트너 전용몰에서 더 저렴하게 구매할 수 있어요.</p>');

      wrap.innerHTML =
        '<p class="pd-back"><a href="' + (isPartner ? '#/shop' : '#/products') + '">← ' + (isPartner ? '파트너 전용몰' : '상품 목록') + '</a></p>' +
        '<div class="pd-top">' +
        '<div class="pd-gallery"><div class="pd-main">' + (images[0] ? '<img id="pd-main-img" src="' + shopEsc(images[0]) + '" alt="' + shopEsc(p.name) + '">' : '') + '</div>' +
        (images.length > 1 ? '<div class="pd-thumbs">' + images.map(function (u, i) {
          return '<button type="button" class="pd-thumb' + (i === 0 ? ' is-active' : '') + '" data-img="' + shopEsc(u) + '"><img src="' + shopEsc(u) + '" alt=""></button>';
        }).join('') + '</div>' : '') + '</div>' +
        '<div class="pd-info"><h2 class="pd-name">' + shopEsc(p.name) + '</h2>' +
        (p.summary ? '<p class="pd-summary">' + shopEsc(p.summary) + '</p>' : '') +
        priceHtml + buyHtml + '</div></div>' +
        (desc ? '<div class="pd-desc"><h3 class="shop-h">상품 설명</h3>' + desc + '</div>' : '') +
        ((p.detail_images || []).length ? '<div class="pd-detail-images">' + p.detail_images.map(function (u) {
          return '<img src="' + shopEsc(u) + '" alt="" loading="lazy">';
        }).join('') + '</div>' : '');

      wrap.addEventListener('click', function (e) {
        var t = e.target.closest('.pd-thumb');
        if (t) {
          wrap.querySelector('#pd-main-img').src = t.dataset.img;
          wrap.querySelectorAll('.pd-thumb').forEach(function (b) { b.classList.toggle('is-active', b === t); });
          return;
        }
        var st = e.target.closest('[data-step]');
        if (st) { qty = Math.min(99, Math.max(1, qty + Number(st.dataset.step))); wrap.querySelector('#pd-qty').textContent = qty; return; }
        if (e.target.id === 'pd-order') {
          try { sessionStorage.setItem('shopPreset', JSON.stringify({ id: pid, qty: qty })); } catch (err) {}
          window.location.hash = '#/shop';
        }
      });
    });
  }

  // ===== 파트너 전용몰 (승인된 회원 전용 · 계좌이체) =====
  // 가격·합계는 서버 함수(place_order)가 상품 표에서 다시 계산한다.
  // 화면의 금액은 미리보기일 뿐이라, 화면을 고쳐 보내도 실제 주문 금액은 바뀌지 않는다.
  var ORDER_STATUS_LABEL = { pending_payment: '입금 대기', paid: '입금 확인', shipped: '발송 완료', cancelled: '취소' };
  function won(n) { return (Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function shopEsc(v) { var d = document.createElement('div'); d.textContent = v == null ? '' : String(v); return d.innerHTML; }
  function shopDate(v) {
    var d = new Date(v);
    return isNaN(d.getTime()) ? '' : d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function bankLine(s) {
    if (!s || !s.account_number) return '<span class="shop-muted">입금 계좌를 준비 중이에요. 730스킨으로 문의해 주세요.</span>';
    return shopEsc((s.bank_name || '') + ' ' + s.account_number + (s.account_holder ? ' (예금주 ' + s.account_holder + ')' : ''));
  }
  function shippingFor(sum, s) {
    if (!s) return 0;
    if (s.free_shipping_over && sum >= s.free_shipping_over) return 0;
    return s.shipping_fee || 0;
  }

  function renderShop(container, session, profile) {
    var client = window.supabaseClient;
    var products = [], settings = null, orders = [], qty = {};

    container.innerHTML =
      '<section class="page-section shop-page">' +
      '<div class="section-title"><h2>파트너 전용몰</h2></div>' +
      '<div class="shop-body"><p class="shop-loading">불러오는 중…</p></div>' +
      '</section>';
    var body = container.querySelector('.shop-body');

    function loadOrders() {
      return client.from('orders').select('*').order('created_at', { ascending: false }).then(function (r) {
        orders = r.error ? [] : (r.data || []);
      });
    }

    function sumNow() {
      var sum = 0;
      products.forEach(function (p) { sum += (qty[p.id] || 0) * p.partner_price; });
      return sum;
    }

    function ordersHtml() {
      if (!orders.length) return '';
      return '<div class="shop-card"><h3 class="shop-h">내 주문 내역</h3><ul class="shop-orders">' + orders.map(function (o) {
        var items = (o.items || []).map(function (it) { return shopEsc(it.name) + ' × ' + it.qty; }).join(', ');
        return '<li class="shop-order">' +
          '<div class="shop-order-top"><b>' + shopEsc(o.order_no) + '</b>' +
          '<span class="shop-status shop-status--' + o.status + '">' + ORDER_STATUS_LABEL[o.status] + '</span></div>' +
          '<p class="shop-order-items">' + items + '</p>' +
          '<p class="shop-order-meta">' + shopDate(o.created_at) + ' · ' + won(o.total) +
          (o.tracking ? ' · 송장 ' + shopEsc(o.tracking) : '') + '</p>' +
          (o.status === 'pending_payment' ? '<p class="shop-order-bank">입금 계좌: ' + bankLine(settings) + '</p>' +
            '<button type="button" class="shop-link-btn" data-cancel="' + shopEsc(o.order_no) + '">주문 취소</button>' : '') +
          '</li>';
      }).join('') + '</ul></div>';
    }

    function draw() {
      if (!container.isConnected) return;
      if (!products.length) {
        body.innerHTML = '<div class="shop-card"><p class="shop-empty">지금 준비된 상품이 없어요. 곧 채워질 예정이에요.</p></div>' + ordersHtml();
        return;
      }
      var sum = sumNow(), ship = shippingFor(sum, settings);
      var grid = '<div class="shop-grid">' + products.map(function (p) {
        var q = qty[p.id] || 0;
        var off = p.price && p.price > p.partner_price ? Math.round((1 - p.partner_price / p.price) * 100) : 0;
        return '<div class="shop-item">' +
          '<a class="shop-thumb" href="#/product/' + encodeURIComponent(p.id) + '">' + (p.thumbnail_url ? '<img src="' + shopEsc(p.thumbnail_url) + '" alt="' + shopEsc(p.name) + '">' : '') + '</a>' +
          '<a class="shop-name" href="#/product/' + encodeURIComponent(p.id) + '">' + shopEsc(p.name) + '</a>' +
          (p.summary ? '<p class="shop-summary">' + shopEsc(p.summary) + '</p>' : '') +
          '<p class="shop-price">' +
          (off ? '<span class="shop-was">' + won(p.price) + '</span><span class="shop-off">' + off + '%</span>' : '') +
          '<b>' + won(p.partner_price) + '</b></p>' +
          '<div class="shop-qty" data-id="' + shopEsc(p.id) + '">' +
          '<button type="button" data-step="-1" aria-label="빼기">−</button><span>' + q + '</span><button type="button" data-step="1" aria-label="더하기">+</button>' +
          '</div></div>';
      }).join('') + '</div>';

      var lines = products.filter(function (p) { return qty[p.id]; }).map(function (p) {
        return '<div class="shop-line"><span>' + shopEsc(p.name) + ' × ' + qty[p.id] + '</span><span>' + won(qty[p.id] * p.partner_price) + '</span></div>';
      }).join('');

      var form =
        '<div class="shop-card shop-order-form">' +
        '<h3 class="shop-h">주문서</h3>' +
        (lines || '<p class="shop-muted">위에서 수량을 골라 주세요.</p>') +
        (sum ? '<div class="shop-line"><span>배송비</span><span>' + (ship ? won(ship) : '무료') + '</span></div>' +
          '<div class="shop-line shop-total"><span>입금하실 금액</span><span>' + won(sum + ship) + '</span></div>' : '') +
        (settings && settings.free_shipping_over && settings.shipping_fee ? '<p class="shop-muted">' + won(settings.free_shipping_over) + ' 이상 주문하면 배송비 무료</p>' : '') +
        '<div class="shop-fields">' +
        '<label>받는 분<input id="so-name" type="text" maxlength="30"></label>' +
        '<label>연락처<input id="so-phone" type="tel" maxlength="20" placeholder="010-0000-0000"></label>' +
        '<label class="shop-wide">주소<input id="so-addr" type="text" maxlength="200" placeholder="우편번호, 주소, 상세주소"></label>' +
        '<label>입금자명<input id="so-depositor" type="text" maxlength="30"></label>' +
        '<label>요청사항 (선택)<input id="so-memo" type="text" maxlength="200"></label>' +
        '</div>' +
        '<p class="shop-bank">입금 계좌 · ' + bankLine(settings) + '</p>' +
        (settings && settings.notice ? '<p class="shop-muted">' + shopEsc(settings.notice) + '</p>' : '') +
        '<p class="shop-error" id="so-error" hidden></p>' +
        '<button type="button" class="shop-submit" id="so-submit"' + (sum ? '' : ' disabled') + '>계좌이체로 주문하기</button>' +
        '<p class="shop-muted">주문 후 ' + ((settings && settings.deposit_days) || 3) + '일 안에 입금해 주세요. 입금이 확인되면 발송해 드려요.</p>' +
        '</div>';

      var keep = {};
      ['so-name', 'so-phone', 'so-addr', 'so-depositor', 'so-memo'].forEach(function (id) {
        var el = body.querySelector('#' + id); if (el) keep[id] = el.value;
      });
      body.innerHTML = grid + form + ordersHtml();
      var defaults = { 'so-name': profile && profile.name, 'so-phone': profile && profile.phone, 'so-depositor': profile && profile.name };
      ['so-name', 'so-phone', 'so-addr', 'so-depositor', 'so-memo'].forEach(function (id) {
        var el = body.querySelector('#' + id);
        if (el) el.value = keep[id] != null ? keep[id] : (defaults[id] || '');
      });
    }

    function showDone(no, total) {
      var days = (settings && settings.deposit_days) || 3;
      body.innerHTML =
        '<div class="shop-card shop-done">' +
        '<h3 class="shop-h">주문이 접수됐어요</h3>' +
        '<p>주문번호 <b>' + shopEsc(no) + '</b></p>' +
        '<p class="shop-done-amount">입금하실 금액 <b>' + won(total) + '</b></p>' +
        '<p class="shop-bank">' + bankLine(settings) + '</p>' +
        '<p class="shop-muted">' + days + '일 안에 입금해 주세요. 입금자명이 주문서와 같아야 빠르게 확인돼요.</p>' +
        '<button type="button" class="shop-submit" id="so-back">주문 내역 보기</button>' +
        '</div>';
    }

    function notifyWebhook(payload) {
      if (!settings || !settings.order_webhook_url) return;
      try {
        fetch(settings.order_webhook_url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(payload) });
      } catch (e) {}
    }

    body.addEventListener('click', function (e) {
      var step = e.target.closest('[data-step]');
      if (step) {
        var id = step.parentNode.dataset.id;
        qty[id] = Math.min(99, Math.max(0, (qty[id] || 0) + Number(step.dataset.step)));
        draw();
        return;
      }
      if (e.target.id === 'so-back') { loadOrders().then(draw); return; }
      var cancel = e.target.closest('[data-cancel]');
      if (cancel) {
        if (!window.confirm('이 주문을 취소할까요?')) return;
        client.rpc('cancel_my_order', { p_order_no: cancel.dataset.cancel }).then(function (r) {
          if (r.error) { window.alert(r.error.message); return; }
          loadOrders().then(draw);
        });
        return;
      }
      if (e.target.id === 'so-submit') {
        var v = function (id) { var el = body.querySelector('#' + id); return el ? el.value.trim() : ''; };
        var err = body.querySelector('#so-error');
        if (!v('so-name') || !v('so-phone') || !v('so-addr') || !v('so-depositor')) {
          err.textContent = '받는 분, 연락처, 주소, 입금자명을 모두 적어 주세요.'; err.hidden = false; return;
        }
        var items = products.filter(function (p) { return qty[p.id]; }).map(function (p) { return { id: p.id, qty: qty[p.id] }; });
        e.target.disabled = true; e.target.textContent = '주문 넣는 중…';
        client.rpc('place_order', {
          order_items: items, p_recipient_name: v('so-name'), p_recipient_phone: v('so-phone'),
          p_address: v('so-addr'), p_depositor_name: v('so-depositor'), p_memo: v('so-memo')
        }).then(function (r) {
          if (r.error || !r.data || !r.data.length) {
            e.target.disabled = false; e.target.textContent = '계좌이체로 주문하기';
            err.textContent = '주문을 넣지 못했어요: ' + (r.error ? r.error.message : '다시 시도해 주세요'); err.hidden = false;
            return;
          }
          var res = r.data[0];
          notifyWebhook({
            type: 'order', order_no: res.order_no, total: res.total,
            items: products.filter(function (p) { return qty[p.id]; }).map(function (p) { return p.name + ' x ' + qty[p.id]; }).join(', '),
            member_email: session.user.email, recipient: v('so-name'), phone: v('so-phone'),
            address: v('so-addr'), depositor: v('so-depositor'), memo: v('so-memo')
          });
          qty = {};
          showDone(res.order_no, res.total);
        });
      }
    });

    Promise.all([
      client.rpc('list_partner_products'),
      client.rpc('get_shop_settings'),
      loadOrders()
    ]).then(function (res) {
      if (!container.isConnected) return;
      if (res[0].error) {
        body.innerHTML = '<div class="shop-card"><p class="shop-empty">상품을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>';
        return;
      }
      products = res[0].data || [];
      settings = res[1].data && res[1].data[0] ? res[1].data[0] : null;
      // 상세페이지에서 '전용몰에서 주문하기'로 넘어온 경우 그 수량을 미리 담아 둔다.
      try {
        var preset = JSON.parse(sessionStorage.getItem('shopPreset') || 'null');
        sessionStorage.removeItem('shopPreset');
        if (preset && products.some(function (p) { return p.id === preset.id; })) qty[preset.id] = preset.qty || 1;
      } catch (err) {}
      draw();
      if (Object.keys(qty).length) {
        var formEl = body.querySelector('.shop-order-form');
        if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // ===== 주문 관리 (관리자 전용) =====
  function renderAdminOrders(container) {
    var client = window.supabaseClient;
    var tab = 'orders', filter = 'pending_payment', orders = [], mallProducts = [], settings = null;

    container.innerHTML =
      '<section class="page-section admin-page">' +
      '<div class="section-title"><h2>파트너 전용몰 관리</h2></div>' +
      '<div class="admin-card"><p class="admin-loading">불러오는 중…</p></div>' +
      '</section>';
    var card = container.querySelector('.admin-card');

    function topTabs() {
      return '<div class="admin-tabs admin-tabs--main">' + [['orders', '주문'], ['prices', '상품·가격'], ['settings', '입금 계좌·배송비']].map(function (t) {
        return '<button type="button" class="admin-tab' + (tab === t[0] ? ' is-active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '<a class="admin-tab admin-tab--link" href="#/admin">회원 승인 관리 →</a></div>';
    }

    function drawOrders() {
      var c = { pending_payment: 0, paid: 0, shipped: 0, cancelled: 0, all: orders.length };
      orders.forEach(function (o) { c[o.status]++; });
      var list = orders.filter(function (o) { return filter === 'all' || o.status === filter; });
      var html = '<div class="admin-tabs">' + [['pending_payment', '입금 대기'], ['paid', '입금 확인'], ['shipped', '발송 완료'], ['cancelled', '취소'], ['all', '전체']].map(function (t) {
        return '<button type="button" class="admin-tab' + (filter === t[0] ? ' is-active' : '') + '" data-filter="' + t[0] + '">' + t[1] + ' <span class="admin-count">' + c[t[0]] + '</span></button>';
      }).join('') + '</div>';
      if (!list.length) return html + '<p class="admin-empty">해당하는 주문이 없어요.</p>';
      return html + '<ul class="admin-list">' + list.map(function (o) {
        var items = (o.items || []).map(function (it) { return shopEsc(it.name) + ' × ' + it.qty + ' (' + won(it.unit_price * it.qty) + ')'; }).join('<br>');
        return '<li class="admin-order" data-id="' + o.id + '">' +
          '<div class="admin-order-head"><b>' + shopEsc(o.order_no) + '</b> <span class="admin-status admin-status--o-' + o.status + '">' + ORDER_STATUS_LABEL[o.status] + '</span>' +
          '<span class="admin-order-date">' + shopDate(o.created_at) + '</span></div>' +
          '<p class="admin-order-who">' + shopEsc(o.member_name || '이름 미입력') + (o.shop_name ? ' · ' + shopEsc(o.shop_name) : '') + ' · ' + shopEsc(o.email) + '</p>' +
          '<p class="admin-order-items">' + items + '</p>' +
          '<p class="admin-order-total">상품 ' + won(o.items_total) + ' + 배송비 ' + won(o.shipping_fee) + ' = <b>' + won(o.total) + '</b> · 입금자명 <b>' + shopEsc(o.depositor_name) + '</b></p>' +
          '<p class="admin-order-ship">' + shopEsc(o.recipient_name) + ' · ' + shopEsc(o.recipient_phone) + '<br>' + shopEsc(o.address) + (o.memo ? '<br>요청: ' + shopEsc(o.memo) : '') + '</p>' +
          '<div class="admin-order-edit">' +
          '<select class="ao-status">' + Object.keys(ORDER_STATUS_LABEL).map(function (k) { return '<option value="' + k + '"' + (k === o.status ? ' selected' : '') + '>' + ORDER_STATUS_LABEL[k] + '</option>'; }).join('') + '</select>' +
          '<input class="ao-tracking" type="text" placeholder="송장번호" value="' + shopEsc(o.tracking || '') + '">' +
          '<input class="ao-memo" type="text" placeholder="메모 (나만 보임)" value="' + shopEsc(o.admin_memo || '') + '">' +
          '<button type="button" class="admin-btn admin-btn--approve ao-save">저장</button>' +
          '</div></li>';
      }).join('') + '</ul>';
    }

    var editing = null; // null | 'new' | 상품 id
    var editImage = '';
    var editDetails = [];
    function detailListHtml() {
      if (!editDetails.length) return '<span class="admin-note">아직 없어요.</span>';
      return editDetails.map(function (u, i) {
        return '<div class="admin-detail-item"><img src="' + shopEsc(u) + '" alt="">' +
          '<button type="button" class="admin-detail-del" data-del="' + i + '" aria-label="빼기">×</button></div>';
      }).join('');
    }
    function uploadImage(file) {
      return shrinkImage(file).then(function (blob) {
        var path = 'products/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
        return client.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return client.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        });
      });
    }

    function productForm(p) {
      p = p || { name: '', summary: '', price: '', partner_price: '', purchase_url: '', status: 'active', sort_order: (mallProducts.length + 1) * 10 };
      editImage = p.thumbnail_url || '';
      editDetails = (p.detail_images || []).slice();
      var f = function (id, label, val, type, ph, wide) {
        return '<label' + (wide ? ' class="shop-wide"' : '') + '>' + label + '<input id="' + id + '" type="' + (type || 'text') + '" value="' + shopEsc(val == null ? '' : val) + '" placeholder="' + (ph || '') + '"></label>';
      };
      return '<div class="admin-product-form">' +
        '<h3 class="shop-h">' + (editing === 'new' ? '새 상품 추가' : '상품 수정') + '</h3>' +
        '<div class="admin-settings">' +
        '<div class="shop-wide admin-photo"><div class="admin-photo-preview" id="pf-preview">' + (editImage ? '<img src="' + shopEsc(editImage) + '" alt="">' : '<span>사진 없음</span>') + '</div>' +
        '<label class="admin-btn admin-photo-btn">사진 고르기<input id="pf-file" type="file" accept="image/*" hidden></label>' +
        '<span class="admin-note" id="pf-photo-note">스마트스토어 상품 사진을 저장해서 올리면 돼요.</span></div>' +
        f('pf-name', '상품 이름', p.name, 'text', '예: 한방허브볼 [페이스&바디]', true) +
        f('pf-summary', '한 줄 설명 (선택)', p.summary, 'text', '', true) +
        f('pf-price', '일반 가격 (스마트스토어 판매가, 원)', p.price, 'number') +
        f('pf-partner', '파트너 전용몰 가격 (원, 비우면 전용몰에 안 나옴)', p.partner_price, 'number') +
        f('pf-url', '스마트스토어 상품 링크 (선택)', p.purchase_url, 'url', 'https://smartstore.naver.com/730pelises/products/…', true) +
        '<label class="shop-wide">상세 설명 (선택 · 빈 줄로 문단을 나눠요)<textarea id="pf-desc" rows="6">' + shopEsc(p.description || '') + '</textarea></label>' +
        '<div class="shop-wide admin-detail-images"><span class="admin-label">상세 사진 (선택 · 상세페이지 아래에 순서대로 보여요)</span>' +
        '<div class="admin-detail-list" id="pf-details">' + detailListHtml() + '</div>' +
        '<label class="admin-btn admin-photo-btn">상세 사진 추가<input id="pf-detail-file" type="file" accept="image/*" multiple hidden></label>' +
        '<span class="admin-note" id="pf-detail-note"></span></div>' +
        f('pf-order', '보이는 순서 (작을수록 앞)', p.sort_order, 'number') +
        '<label class="admin-check"><input id="pf-active" type="checkbox"' + (p.status === 'active' ? ' checked' : '') + '> 사이트에 공개</label>' +
        '<div class="shop-wide admin-form-btns"><button type="button" class="admin-btn admin-btn--approve" id="pf-save">저장</button>' +
        '<button type="button" class="admin-btn" id="pf-cancel">취소</button></div>' +
        '</div></div>';
    }

    function drawPrices() {
      var html = '<div class="admin-products-head"><p class="admin-note">전용몰 가격을 넣은 상품만 파트너 전용몰에 보여요. 일반 가격과 스마트스토어 링크는 비회원이 보는 상품 페이지에 쓰여요.</p>' +
        (editing ? '' : '<button type="button" class="admin-btn admin-btn--approve" id="pf-new">+ 새 상품 추가</button>') + '</div>';
      if (editing === 'new') html += productForm(null);
      if (!mallProducts.length && editing !== 'new') return html + '<p class="admin-empty">등록된 상품이 없어요.</p>';
      return html + '<ul class="admin-list">' + mallProducts.map(function (p) {
        if (editing === p.id) return '<li class="admin-item admin-item--form">' + productForm(p) + '</li>';
        return '<li class="admin-item" data-pid="' + shopEsc(p.id) + '">' +
          '<div class="admin-product-row">' +
          '<div class="admin-product-thumb">' + (p.thumbnail_url ? '<img src="' + shopEsc(p.thumbnail_url) + '" alt="">' : '') + '</div>' +
          '<div class="admin-info"><p class="admin-name">' + shopEsc(p.name) + (p.status !== 'active' ? ' <span class="admin-warn">(비공개)</span>' : '') + '</p>' +
          '<p class="admin-meta">일반 ' + (p.price != null ? won(p.price) : '-') + ' · 전용몰 ' + (p.partner_price ? won(p.partner_price) : '<span class="admin-warn">미판매</span>') + '</p></div></div>' +
          '<div class="admin-actions"><input class="ap-price" type="number" min="0" step="1000" placeholder="전용몰 가격" value="' + (p.partner_price || '') + '">' +
          '<button type="button" class="admin-btn admin-btn--approve ap-save">가격 저장</button>' +
          '<button type="button" class="admin-btn ap-edit">수정</button></div></li>';
      }).join('') + '</ul>';
    }

    // 사진을 1200px 이하 JPEG로 줄여서 올린다 (휴대폰 사진도 가볍게).
    function shrinkImage(file) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var max = 1200, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
          var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) { resolve(b || file); }, 'image/jpeg', 0.88);
        };
        img.onerror = function () { resolve(file); };
        img.src = URL.createObjectURL(file);
      });
    }

    card.addEventListener('change', function (e) {
      if (e.target.id === 'pf-detail-file' && e.target.files.length) {
        var dn = card.querySelector('#pf-detail-note'); var files = Array.prototype.slice.call(e.target.files);
        dn.textContent = '사진 ' + files.length + '장 올리는 중…';
        files.reduce(function (pr, f) { return pr.then(function () { return uploadImage(f).then(function (u) { editDetails.push(u); }); }); }, Promise.resolve())
          .then(function () { dn.textContent = '올렸어요. 저장을 눌러야 반영돼요.'; card.querySelector('#pf-details').innerHTML = detailListHtml(); })
          .catch(function (err) { dn.textContent = '올리지 못했어요: ' + (err && err.message ? err.message : '다시 시도해 주세요'); card.querySelector('#pf-details').innerHTML = detailListHtml(); });
        return;
      }
      if (e.target.id !== 'pf-file' || !e.target.files[0]) return;
      var note = card.querySelector('#pf-photo-note');
      note.textContent = '사진 올리는 중…';
      shrinkImage(e.target.files[0]).then(function (blob) {
        var path = 'products/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
        return client.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return client.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        });
      }).then(function (url) {
        editImage = url;
        card.querySelector('#pf-preview').innerHTML = '<img src="' + shopEsc(url) + '" alt="">';
        note.textContent = '사진을 올렸어요. 저장을 눌러야 상품에 반영돼요.';
      }).catch(function (err) {
        note.textContent = '사진을 올리지 못했어요: ' + (err && err.message ? err.message : '다시 시도해 주세요');
      });
    });

    function drawSettings() {
      var s = settings || {};
      var f = function (id, label, val, type, ph) {
        return '<label>' + label + '<input id="' + id + '" type="' + (type || 'text') + '" value="' + shopEsc(val == null ? '' : val) + '" placeholder="' + (ph || '') + '"></label>';
      };
      return '<div class="admin-settings">' +
        f('st-bank', '은행', s.bank_name, 'text', '예: 국민은행') +
        f('st-account', '계좌번호', s.account_number, 'text', '000000-00-000000') +
        f('st-holder', '예금주', s.account_holder) +
        f('st-ship', '배송비 (원)', s.shipping_fee, 'number', '0이면 무료') +
        f('st-free', '이 금액 이상이면 배송비 무료 (원, 선택)', s.free_shipping_over, 'number') +
        f('st-days', '입금 기한 (일)', s.deposit_days || 3, 'number') +
        '<label class="shop-wide">주문서 안내 문구 (선택)<input id="st-notice" type="text" value="' + shopEsc(s.notice || '') + '" placeholder="예: 평일 오후 2시 전 입금 확인 시 당일 발송"></label>' +
        '<label class="shop-wide">주문 알림 주소 (구글 Apps Script 웹앱 URL, 선택)<input id="st-webhook" type="url" value="' + shopEsc(s.order_webhook_url || '') + '"></label>' +
        '<button type="button" class="admin-btn admin-btn--approve" id="st-save">저장</button>' +
        '</div>';
    }

    function draw() {
      if (!container.isConnected) return;
      card.innerHTML = topTabs() + (tab === 'orders' ? drawOrders() : tab === 'prices' ? drawPrices() : drawSettings());
    }

    function load() {
      return Promise.all([client.rpc('admin_list_orders'), client.rpc('admin_list_products_for_mall'), client.rpc('get_shop_settings')]).then(function (r) {
        if (!container.isConnected) return;
        if (r[0].error) { card.innerHTML = '<p class="admin-empty">불러오지 못했어요. 관리자 계정으로 로그인했는지, 전용몰 SQL을 실행했는지 확인해 주세요.</p>'; return; }
        orders = r[0].data || []; mallProducts = r[1].data || []; settings = r[2].data && r[2].data[0] ? r[2].data[0] : null;
        draw();
      });
    }

    function done(btn, res, okText) {
      if (res.error) { btn.disabled = false; btn.textContent = '다시 시도'; window.alert('저장하지 못했어요: ' + res.error.message); return; }
      btn.textContent = okText || '저장됨'; load();
    }

    card.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); return; }
      var f = e.target.closest('[data-filter]'); if (f) { filter = f.dataset.filter; draw(); return; }
      var btn = e.target.closest('button'); if (!btn) return;
      if (btn.id === 'pf-new') { editing = 'new'; draw(); return; }
      if (btn.dataset.del != null) { editDetails.splice(Number(btn.dataset.del), 1); card.querySelector('#pf-details').innerHTML = detailListHtml(); return; }
      if (btn.id === 'pf-cancel') { editing = null; draw(); return; }
      if (btn.classList.contains('ap-edit')) { editing = btn.closest('[data-pid]').dataset.pid; draw(); return; }
      if (btn.id === 'pf-save') {
        var gv = function (id) { return card.querySelector('#' + id).value.trim(); };
        var nv = function (id) { var x = gv(id); return x === '' ? null : parseInt(x, 10); };
        if (!gv('pf-name')) { window.alert('상품 이름을 적어 주세요.'); return; }
        btn.disabled = true; btn.textContent = '저장 중…';
        client.rpc('admin_save_product', {
          p_id: editing === 'new' ? null : editing, p_name: gv('pf-name'), p_summary: gv('pf-summary'),
          p_price: nv('pf-price'), p_partner_price: nv('pf-partner'), p_thumbnail_url: editImage,
          p_purchase_url: gv('pf-url'), p_status: card.querySelector('#pf-active').checked ? 'active' : 'draft',
          p_sort_order: nv('pf-order') || 0,
          p_description: card.querySelector('#pf-desc').value, p_detail_images: editDetails
        }).then(function (r) {
          if (r.error) { btn.disabled = false; btn.textContent = '저장'; window.alert('저장하지 못했어요: ' + r.error.message); return; }
          editing = null; load();
        });
        return;
      }
      if (btn.classList.contains('ao-save')) {
        var li = btn.closest('.admin-order'); btn.disabled = true; btn.textContent = '저장 중…';
        client.rpc('admin_update_order', { p_id: li.dataset.id, p_status: li.querySelector('.ao-status').value,
          p_tracking: li.querySelector('.ao-tracking').value, p_admin_memo: li.querySelector('.ao-memo').value })
          .then(function (r) { done(btn, r); });
      } else if (btn.classList.contains('ap-save')) {
        var row = btn.closest('[data-pid]'); var val = row.querySelector('.ap-price').value;
        btn.disabled = true; btn.textContent = '저장 중…';
        client.rpc('admin_set_partner_price', { p_id: row.dataset.pid, p_partner_price: val ? parseInt(val, 10) : null }).then(function (r) { done(btn, r); });
      } else if (btn.id === 'st-save') {
        var g = function (id) { return card.querySelector('#' + id).value.trim(); };
        var num = function (id) { var x = g(id); return x === '' ? null : parseInt(x, 10); };
        btn.disabled = true; btn.textContent = '저장 중…';
        client.rpc('admin_save_shop_settings', { p_bank_name: g('st-bank'), p_account_number: g('st-account'), p_account_holder: g('st-holder'),
          p_shipping_fee: num('st-ship') || 0, p_free_shipping_over: num('st-free'), p_deposit_days: num('st-days') || 3,
          p_notice: g('st-notice'), p_order_webhook_url: g('st-webhook') }).then(function (r) { done(btn, r); });
      }
    });

    load();
  }

  // ===== 회원 승인 관리 (관리자 전용) =====
  // 실제 권한 확인은 Supabase 함수(is_site_admin / admin_list_members /
  // admin_set_member_status)가 서버에서 한다. 관리자가 아니면 목록이 비어
  // 오는 게 아니라 오류가 나므로, 화면에는 "권한 없음"만 보여준다.
  var ADMIN_STATUS_LABEL = { pending: '승인 대기', approved: '승인됨', suspended: '정지' };

  function adminEsc(v) {
    var d = document.createElement('div');
    d.textContent = v == null ? '' : String(v);
    return d.innerHTML;
  }
  function adminDate(v) {
    if (!v) return '-';
    var d = new Date(v);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString('ko-KR', { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function renderAdmin(container, session) {
    var client = window.supabaseClient;
    var filter = 'pending';
    var members = [];
    var adminIds = {};
    var editingName = null;

    container.innerHTML =
      '<section class="page-section admin-page">' +
      '<div class="section-title"><h2>회원 승인 관리</h2></div>' +
      '<div class="admin-card"><p class="admin-loading">불러오는 중…</p></div>' +
      '</section>';
    var card = container.querySelector('.admin-card');

    function counts() {
      var c = { pending: 0, approved: 0, suspended: 0, all: members.length };
      members.forEach(function (m) { c[m.education_status] = (c[m.education_status] || 0) + 1; });
      return c;
    }

    function draw() {
      if (!container.isConnected) return;
      var c = counts();
      var tabs = [['pending', '승인 대기'], ['approved', '승인됨'], ['suspended', '정지'], ['all', '전체']];
      var list = members.filter(function (m) { return filter === 'all' || m.education_status === filter; });
      var html = '<div class="admin-tabs" role="tablist">' + tabs.map(function (t) {
        return '<button type="button" class="admin-tab' + (filter === t[0] ? ' is-active' : '') + '" data-filter="' + t[0] + '">' +
          t[1] + ' <span class="admin-count">' + (c[t[0]] || 0) + '</span></button>';
      }).join('') + '</div>';

      if (!list.length) {
        html += '<p class="admin-empty">' + (filter === 'pending' ? '승인을 기다리는 회원이 없어요.' : '해당하는 회원이 없어요.') + '</p>';
      } else {
        html += '<ul class="admin-list">' + list.map(function (m) {
          var me = m.id === session.user.id;
          var isAdmin = !!adminIds[m.id];
          var btns = '';
          if (me) {
            btns = '<span class="admin-me">내 계정</span>';
          } else {
            if (m.education_status !== 'approved') btns += '<button type="button" class="admin-btn admin-btn--approve" data-id="' + m.id + '" data-status="approved">승인</button>';
            if (m.education_status !== 'suspended') btns += '<button type="button" class="admin-btn" data-id="' + m.id + '" data-status="suspended">정지</button>';
            if (m.education_status !== 'pending') btns += '<button type="button" class="admin-btn" data-id="' + m.id + '" data-status="pending">대기로</button>';
          }
          // 이름 고치기 · 관리자 지정 (SQL 없이)
          var tools = '<button type="button" class="admin-btn admin-btn--sub" data-name-edit="' + m.id + '">' + (m.name ? '이름 수정' : '이름 넣기') + '</button>';
          if (!me) tools += '<button type="button" class="admin-btn admin-btn--sub" data-admin-toggle="' + m.id + '">' + (isAdmin ? '관리자 해제' : '관리자로 지정') + '</button>';
          btns += '<div class="admin-tools">' + tools + '</div>';
          var nameForm = editingName === m.id ?
            '<form class="admin-name-form" data-name-form="' + m.id + '"><input name="name" maxlength="40" value="' + adminEsc(m.name || '') + '" placeholder="이름"> ' +
            '<button type="submit" class="admin-btn admin-btn--approve">저장</button> <button type="button" class="admin-btn" data-name-cancel>취소</button></form>' : '';
          return '<li class="admin-item">' +
            '<div class="admin-info">' +
            '<p class="admin-name">' + (m.name ? adminEsc(m.name) + (m.nickname ? ' <span class="admin-who">(' + adminEsc(m.nickname) + ')</span>' : '') : '<span class="admin-noname">이름 미입력</span>') +
            (m.phone ? ' <span class="admin-phone">' + adminEsc(m.phone) + '</span>' : '') + '</p>' +
            (m.shop_name ? '<p class="admin-shop">' + adminEsc(m.shop_name) + '</p>' : '') +
            '<p class="admin-email">' + adminEsc(m.email) + '</p>' +
            '<p class="admin-meta">' +
            '<span class="admin-status admin-status--' + m.education_status + '">' + ADMIN_STATUS_LABEL[m.education_status] + '</span>' +
            (isAdmin ? '<span class="admin-status admin-status--admin">관리자</span>' : '') +
            '가입 ' + adminDate(m.created_at) +
            (m.email_confirmed_at === null ? ' · <span class="admin-warn">이메일 인증 안 함</span>' : '') +
            (m.last_sign_in_at ? '' : ' · <span class="admin-warn">로그인 기록 없음</span>') +
            (m.approved_at ? ' · 승인 ' + adminDate(m.approved_at) : '') +
            '</p>' + nameForm +
            '</div>' +
            '<div class="admin-actions">' + btns + '</div>' +
            '</li>';
        }).join('') + '</ul>';
      }
      html += '<p class="admin-note">이름이 비어 있는 회원은 예전 방식으로 가입해 이름이 저장되지 않은 경우예요. 누구인지 알면 "이름 넣기"로 바로 적을 수 있어요. 관리자로 지정한 회원은 이 화면을 포함한 모든 관리자 메뉴를 쓸 수 있어요.</p>';
      card.innerHTML = html;
    }

    function load() {
      return Promise.all([client.rpc('admin_list_members'), client.rpc('admin_list_site_admin_ids')]).then(function (rs) {
        var res = rs[0];
        adminIds = {};
        ((rs[1] && rs[1].data) || []).forEach(function (row) { adminIds[typeof row === 'string' ? row : (row.admin_list_site_admin_ids || row)] = true; });
        if (!container.isConnected) return;
        if (res.error) {
          card.innerHTML = '<p class="admin-empty">회원 목록을 불러오지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.</p>';
          return;
        }
        members = (res.data || []).map(function (m) {
          if (['pending', 'approved', 'suspended'].indexOf(m.education_status) === -1) m.education_status = 'pending';
          return m;
        });
        draw();
      });
    }

    card.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-name-form]');
      if (!f) return;
      e.preventDefault();
      var name = f.elements.name.value.trim();
      if (!name) { f.elements.name.focus(); return; }
      var sb = f.querySelector('button[type="submit"]');
      sb.disabled = true;
      client.rpc('admin_set_member_name', { p_user_id: f.getAttribute('data-name-form'), p_name: name }).then(function (res) {
        sb.disabled = false;
        if (res.error) { window.alert('이름을 바꾸지 못했어요: ' + res.error.message); return; }
        editingName = null;
        load();
      });
    });

    card.addEventListener('click', function (e) {
      var tab = e.target.closest('.admin-tab');
      if (tab) { filter = tab.dataset.filter; draw(); return; }
      var t;
      if ((t = e.target.closest('[data-name-edit]'))) {
        editingName = editingName === t.getAttribute('data-name-edit') ? null : t.getAttribute('data-name-edit');
        draw();
        var inp = card.querySelector('[data-name-form] input');
        if (inp) inp.focus();
        return;
      }
      if (e.target.closest('[data-name-cancel]')) { editingName = null; draw(); return; }
      if ((t = e.target.closest('[data-admin-toggle]'))) {
        var who = members.filter(function (x) { return x.id === t.getAttribute('data-admin-toggle'); })[0];
        if (!who) return;
        var on = !adminIds[who.id];
        var label = who.name || who.email;
        if (!window.confirm(on ? label + ' 님을 관리자로 지정할까요? 회원 승인, 주문, 교육 영상, 자료실 등 모든 관리자 메뉴를 쓸 수 있게 돼요.' : label + ' 님을 관리자에서 뺄까요?')) return;
        t.disabled = true;
        client.rpc('admin_set_site_admin', { p_user_id: who.id, p_on: on }).then(function (res) {
          if (res.error) { t.disabled = false; window.alert('바꾸지 못했어요: ' + res.error.message); return; }
          load();
        });
        return;
      }
      var btn = e.target.closest('.admin-btn');
      if (!btn || !btn.dataset.status) return;
      var status = btn.dataset.status;
      var m = members.filter(function (x) { return x.id === btn.dataset.id; })[0];
      if (!m) return;
      if (status === 'suspended' && !window.confirm(m.email + ' 회원을 정지할까요? 정지하면 교육생 메뉴를 볼 수 없어요.')) return;
      btn.disabled = true;
      btn.textContent = '처리 중…';
      client.rpc('admin_set_member_status', { target_user: m.id, new_status: status }).then(function (res) {
        if (res.error) {
          btn.disabled = false;
          btn.textContent = '다시 시도';
          window.alert('바꾸지 못했어요: ' + res.error.message);
          return;
        }
        load();
      });
    });

    load();
  }

  // 마이페이지에 관리자에게만 '회원 승인 관리' 바로가기를 붙인다.
  function attachAdminShortcut(container) {
    var client = window.supabaseClient;
    if (!client) return;
    client.rpc('is_site_admin').then(function (res) {
      if (!container.isConnected || res.error || res.data !== true) return;
      var cardEl = container.querySelector('.mypage-card');
      if (!cardEl || container.querySelector('.admin-shortcut')) return;
      var box = document.createElement('a');
      box.className = 'admin-shortcut';
      box.href = '#/admin';
      box.innerHTML = '<span>회원 승인 관리</span><span class="admin-shortcut-count"></span>';
      cardEl.parentNode.insertBefore(box, cardEl.nextSibling);
      var ob = document.createElement('a');
      ob.className = 'admin-shortcut';
      ob.href = '#/admin-orders';
      ob.innerHTML = '<span>파트너 전용몰 주문 관리</span><span class="admin-shortcut-count"></span>';
      box.parentNode.insertBefore(ob, box.nextSibling);
      client.rpc('admin_list_orders').then(function (r) {
        if (r.error || !ob.isConnected) { if (r.error) ob.querySelector('.admin-shortcut-count').textContent = '설정 필요'; return; }
        var n = (r.data || []).filter(function (o) { return o.status === 'pending_payment'; }).length;
        ob.querySelector('.admin-shortcut-count').textContent = n ? '입금 대기 ' + n + '건' : '새 주문 없음';
        if (n) ob.classList.add('has-pending');
      });
      client.rpc('admin_list_members').then(function (r) {
        if (r.error || !box.isConnected) return;
        var n = (r.data || []).filter(function (m) { return (m.education_status || 'pending') === 'pending'; }).length;
        box.querySelector('.admin-shortcut-count').textContent = n ? '승인 대기 ' + n + '명' : '대기 없음';
        if (n) box.classList.add('has-pending');
      });
    });
  }

  // ===== 마이페이지 영역: 왼쪽 세로 메뉴 + 오른쪽 내용 =====
  // 내 정보 / 관심 혈자리 (+ 관리자: 회원 승인 관리, 파트너 전용몰 관리) / 로그아웃
  var myAreaAdminCheck = null;
  function isSiteAdminCached() {
    var client = window.supabaseClient;
    if (!client) return Promise.resolve(false);
    if (!myAreaAdminCheck) {
      myAreaAdminCheck = client.rpc('is_site_admin').then(function (res) {
        return !res.error && res.data === true;
      }, function () { return false; });
      // 로그인 계정이 바뀌면 다시 확인한다
      try {
        client.auth.onAuthStateChange(function () { myAreaAdminCheck = null; });
      } catch (e) {}
    }
    return myAreaAdminCheck;
  }

  function renderMyAreaNav(nav, active) {
    var items = [
      ['mypage', window.t('myNavInfo')],
      ['favorites', window.t('myNavFavorites')],
      ['videos', '교육 영상'],
      ['files', '자료실'],
      ['records', '고객 체크 기록']
    ];
    function itemHtml(route, label, extra) {
      return '<a class="my-area-link' + (route === active ? ' is-active' : '') + '" href="#/' + route + '"' +
        (route === active ? ' aria-current="page"' : '') + '><span>' + label + '</span>' + (extra || '') + '</a>';
    }
    nav.innerHTML =
      '<p class="my-area-nav-title">' + window.t('mypageTitle') + '</p>' +
      items.map(function (it) { return itemHtml(it[0], it[1]); }).join('') +
      '<div class="my-area-admin" hidden></div>' +
      '<button type="button" class="my-area-link my-area-logout">' + window.t('logout') + '</button>';
    nav.querySelector('.my-area-logout').addEventListener('click', function () {
      var btn = document.getElementById('auth-logout-btn');
      if (btn) btn.click();
    });
    isSiteAdminCached().then(function (isAdmin) {
      if (!isAdmin || !nav.isConnected) return;
      var box = nav.querySelector('.my-area-admin');
      box.hidden = false;
      box.innerHTML =
        '<p class="my-area-nav-sub">관리자</p>' +
        itemHtml('admin', '회원 승인 관리', '<em class="my-area-count" data-count="members"></em>') +
        itemHtml('admin-orders', '파트너 전용몰 관리', '<em class="my-area-count" data-count="orders"></em>') +
        itemHtml('admin-apply', '팀 신청 관리', '<em class="my-area-count" data-count="apply"></em>') +
        itemHtml('admin-certified', '인증점 관리') +
        itemHtml('admin-videos', '교육 영상 관리') +
        itemHtml('admin-files', '자료실 관리') +
        itemHtml('admin-notices', '공지 팝업') +
        itemHtml('admin-activity', '방문 기록');
      var client = window.supabaseClient;
      client.rpc('admin_list_members').then(function (r) {
        if (r.error || !nav.isConnected) return;
        var n = (r.data || []).filter(function (m) { return (m.education_status || 'pending') === 'pending'; }).length;
        var el = box.querySelector('[data-count="members"]');
        if (n) { el.textContent = n; el.classList.add('has-pending'); el.title = '승인 대기 ' + n + '명'; }
      });
      client.rpc('admin_list_team_applications').then(function (r) {
        if (r.error || !nav.isConnected) return;
        var n = (r.data || []).filter(function (a) { return a.status === 'new'; }).length;
        var el = box.querySelector('[data-count="apply"]');
        if (n) { el.textContent = n; el.classList.add('has-pending'); el.title = '새 신청 ' + n + '건'; }
      });
      client.rpc('admin_list_orders').then(function (r) {
        if (r.error || !nav.isConnected) return;
        var n = (r.data || []).filter(function (o) { return o.status === 'pending_payment'; }).length;
        var el = box.querySelector('[data-count="orders"]');
        if (n) { el.textContent = n; el.classList.add('has-pending'); el.title = '입금 대기 ' + n + '건'; }
      });
    });
  }

  function withMyArea(active, render) {
    return function (c, session, profile) {
      c.innerHTML =
        '<section class="page-section my-area">' +
        '<div class="my-area-layout">' +
        '<nav class="my-area-nav" aria-label="' + window.t('mypageTitle') + '"></nav>' +
        '<div class="my-area-main"></div>' +
        '</div></section>';
      renderMyAreaNav(c.querySelector('.my-area-nav'), active);
      render(c.querySelector('.my-area-main'), session, profile);
    };
  }

  function renderMyPage(container, session, profile) {
    var lang = window.currentLanguage;
    // 프로필 칸이 비어 있으면 가입할 때 적은 정보(가입 정보)로 대신 보여준다.
    profile = Object.assign({}, profile || {});
    var signupMeta = (session && session.user && session.user.user_metadata) || {};
    ['name', 'phone', 'shop_name'].forEach(function (k) {
      var v = profile[k] == null ? '' : String(profile[k]).trim();
      if (!v && signupMeta[k]) profile[k] = signupMeta[k];
    });
    var missingInfo = ['name', 'phone', 'shop_name'].some(function (k) {
      return !(profile[k] && String(profile[k]).trim());
    });

    function escapeText(str) {
      var div = document.createElement('div');
      div.textContent = str == null || str === '' ? '-' : String(str);
      return div.innerHTML;
    }

    var genderLabelKey = profile.gender === 'female' ? 'profileGenderFemale'
      : profile.gender === 'male' ? 'profileGenderMale'
      : 'profileGenderNone';

    var approvedSinceHtml = '';
    if (profile.approved_at) {
      var approvedDate = new Date(profile.approved_at);
      var formatted = isNaN(approvedDate.getTime())
        ? ''
        : approvedDate.toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR');
      if (formatted) {
        approvedSinceHtml = '<p class="mypage-approved-since">' + window.t('mypageApprovedSince').replace('{date}', formatted) + '</p>';
      }
    }

    container.innerHTML =
      '<section class="page-section mypage-page">' +
      '<div class="section-title"><h2 data-i18n="mypageTitle">' + window.t('mypageTitle') + '</h2></div>' +
      '<div class="mypage-card">' +
      '<dl class="mypage-info-list">' +
      '<div><dt data-i18n="profileNameLabel">' + window.t('profileNameLabel') + '</dt><dd>' + escapeText(profile.name) + '</dd></div>' +
      '<div><dt data-i18n="profilePhoneLabel">' + window.t('profilePhoneLabel') + '</dt><dd>' + escapeText(profile.phone) + '</dd></div>' +
      '<div><dt data-i18n="profileShopLabel">' + window.t('profileShopLabel') + '</dt><dd>' + escapeText(profile.shop_name) + '</dd></div>' +
      '<div><dt data-i18n="profileGenderLabel">' + window.t('profileGenderLabel') + '</dt><dd data-i18n="' + genderLabelKey + '">' + window.t(genderLabelKey) + '</dd></div>' +
      '<div><dt data-i18n="profileAgeLabel">' + window.t('profileAgeLabel') + '</dt><dd>' + escapeText(profile.age) + '</dd></div>' +
      '</dl>' +
      approvedSinceHtml +
      '<div class="mypage-actions">' +
      '<button type="button" class="mypage-edit-btn" id="mypage-edit-btn" data-i18n="mypageEditProfileBtn">' + window.t('mypageEditProfileBtn') + '</button>' +
      '<button type="button" class="mypage-password-btn" id="mypage-password-btn" data-i18n="pwChangeBtn">' + window.t('pwChangeBtn') + '</button>' +
      '</div>' +
      (missingInfo ? '<p class="mypage-missing-note">' + window.t('mypageMissingNote') + '</p>' : '') +
      '<p class="mypage-seminar-note" data-i18n="mypageSeminarNote">' + window.t('mypageSeminarNote') + '</p>' +
      '</div>' +
      '</section>';

    var pwBtn = container.querySelector('#mypage-password-btn');
    if (pwBtn) pwBtn.addEventListener('click', function () { if (window.PasswordUI) window.PasswordUI.open('change'); });
    var editBtn = container.querySelector('#mypage-edit-btn');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        // 기존 헤더의 "내 프로필" 버튼과 완전히 같은 흐름(모달 열기)을
        // 그대로 재사용해서, 프로필 수정 로직을 두 곳에 따로 두지 않는다.
        var headerProfileBtn = document.getElementById('auth-profile-btn');
        if (headerProfileBtn) headerProfileBtn.click();
      });
    }
  }

  return {
    home: renderHome,

    // 이어밸런스 체크의 질문 응답과 일반적인 결과 안내는 비로그인 사용자도
    // 이용할 수 있어야 하므로 checkEducationAccess()로 감싸지 않는다.
    // (구체적인 이어포인트 이름/혈자리 위치 등 교육생 전용 상세 정보는
    // 이 페이지가 불러오는 외부 사이트 자체의 콘텐츠라, 그 부분의 공개
    // 범위 조정은 이 저장소 밖의 별도 작업이 필요하다 — 아래 보고 참고.)
    earCheck: renderEarCheckEmbed,

    diary: renderDiaryEmbed,

    trouble: renderTroubleEmbed,

    bodyCheck: renderBodyCheckEmbed,

    consent: function (container) {
      window.AccessControl.checkEducationAccess(container, function (c) {
        renderConsentEmbed(c);
      });
    },

    earReading: function (container) {
      window.AccessControl.checkEducationAccess(container, function (c) {
        renderEarReadingEmbed(c);
      });
    },

    // 비회원·승인 대기 회원에게는 맛보기(카드 2개 공개 + 나머지 모자이크)를 보여준다.
    earPoint: function (container, queryString) {
      window.AccessControl.checkEducationAccess(container, function (c) {
        renderEarPointList(c, queryString);
      }, { renderPreview: renderEarPointPreview });
    },

    // "#/ear-point/sleep" 같은 상세페이지. checkEducationAccess()가 로그인
    // 세션 + profiles.education_status === 'approved'를 모두 확인한 뒤에만
    // renderEarPointDetail을 호출하므로, 메뉴를 숨기는 것과 무관하게 주소를
    // 직접 입력해 들어와도 비로그인/pending/suspended는 각각 안내 화면만
    // 보게 된다.
    earPointDetail: function (container, queryString, pointId) {
      window.AccessControl.checkEducationAccess(container, function (c, session) {
        renderEarPointDetail(c, session, pointId);
      });
    },

    // 비로그인 사용자도 조회·신청이 가능해야 하므로 checkEducationAccess로
    // 감싸지 않는다(요구사항 4).
    seminar: renderSeminarPage,

    products: renderProductsList,

    // 버튼 페이지(#/recommend/...)는 비회원도 맛보기로 볼 수 있게 열어 두었다(2026-12-01).
    // 혈자리를 넣으면 비회원에게는 첫 번째 혈자리만 보이고 나머지는 회원가입 안내로 가린다
    // (renderCareDetail 안의 isApproved 참고).
    recommendSleep: function (container, queryString) { renderCareDetail(container, queryString, 'sleep'); },

    recommendCalm: function (c, q) { renderCareDetail(c, q, 'calm'); },
    recommendDigest: function (c, q) { renderCareDetail(c, q, 'digest'); },
    recommendFatigue: function (c, q) { renderCareDetail(c, q, 'fatigue'); },
    recommendShoulder: function (c, q) { renderCareDetail(c, q, 'shoulder'); },
    recommendWomen: function (c, q) { renderCareDetail(c, q, 'women'); },

    search: renderSearchResults,

    favorites: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('favorites', function (c, session) {
        renderFavoritesList(c, session);
      }));
    },

    mypage: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('mypage', function (c, session, profile) {
        renderMyPage(c, session, profile);
      }));
    },

    productDetail: renderProductDetail,

    shop: function (container) {
      window.AccessControl.checkEducationAccess(container, function (c, session, profile) {
        renderShop(c, session, profile);
      });
    },

    adminOrders: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-orders', function (c) {
        renderAdminOrders(c);
      }));
    },

    // 팀(가맹) 신청서: 로그인 없이 누구나 신청할 수 있어야 해서 접근 확인으로 감싸지 않는다.
    apply: function (container) {
      window.TeamApply.renderApply(container);
    },

    // 공식 인증점: 손님도 보고 인증번호를 조회해야 해서 로그인 없이 연다.
    certified: function (container) {
      window.Certified.renderPublic(container);
    },

    videos: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('videos', function (c, session, profile) {
        window.EduVideos.renderMember(c, session, profile);
      }));
    },

    adminVideos: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-videos', function (c) {
        window.EduVideos.renderAdmin(c);
      }));
    },

    files: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('files', function (c, session, profile) {
        window.EduFiles.renderMember(c, session, profile);
      }));
    },

    adminFiles: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-files', function (c) {
        window.EduFiles.renderAdmin(c);
      }));
    },

    privacy: function (container) {
      window.PrivacyPolicy.render(container);
      // 언어 버튼을 누르면 이 페이지에 있을 때만 다시 그린다
      if (window.__privacyLangHook && window.i18nOnLanguageChange) {
        var i = window.i18nOnLanguageChange.indexOf(window.__privacyLangHook);
        if (i !== -1) window.i18nOnLanguageChange.splice(i, 1);
      }
      window.__privacyLangHook = function () {
        if ((window.location.hash || '').indexOf('#/privacy') === 0 && container.isConnected) window.PrivacyPolicy.render(container);
      };
      if (window.i18nOnLanguageChange) window.i18nOnLanguageChange.push(window.__privacyLangHook);
    },

    records: function (container, queryString) {
      window.AccessControl.checkEducationAccess(container, withMyArea('records', function (c) {
        window.ToolResults.renderPage(c, queryString || '');
      }));
    },

    adminNotices: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-notices', function (c) {
        window.AdminNotices.render(c);
      }));
    },

    adminActivity: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-activity', function (c) {
        window.AdminActivity.render(c);
      }));
    },

    adminCertified: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-certified', function (c) {
        window.Certified.renderAdmin(c);
      }));
    },

    adminApply: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin-apply', function (c) {
        window.TeamApply.renderAdmin(c);
      }));
    },

    admin: function (container) {
      window.AccessControl.checkEducationAccess(container, withMyArea('admin', function (c, session) {
        renderAdmin(c, session);
      }));
    }
  };
})();
