window.Landing = (function () {
  var observer = null;

  // 홈에 보여 줄 사람·후기·매장 정보. 비어 있으면 그 칸은 화면에 나오지 않는다.
  // 자료를 받으면 여기만 채우면 된다.
  var PEOPLE = {
    photo: './images/about/moon.jpg',   // 문원장 실제 사진
    shopPhotos: ['./images/about/shop-desk.jpg', './images/about/shop-sink.jpg', './images/about/shop-hall.jpg'],
    eduPhotos: ['./images/about/edu-class.jpg', './images/about/edu-tools.jpg', './images/about/edu-poster.jpg', './images/about/edu-ball.jpg'],
    video: '',          // 샵 내부 영상 (쓰지 않음)
    videoPoster: '',
  };
  var REVIEWS = [
    // { text: '이렇게 푹 잘 줄 몰랐어요', who: '30대 직장인 김○○님', kind: 'customer' },
    // { text: '…', who: '1기 이어리더 ○○ 원장님', kind: 'teacher' }
  ];

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function peopleHtml() {
    if (!PEOPLE.photo && !PEOPLE.shopPhotos.length && !(PEOPLE.eduPhotos || []).length && !PEOPLE.video) return '';
    return '<section class="maker-section reveal">' +
      '<div class="maker-head">' +
      '<p class="maker-head-eyebrow">ABOUT 730</p>' +
      '<h2 class="maker-head-title" data-i18n="makerEyebrow">' + window.t('makerEyebrow') + '</h2>' +
      '<p class="maker-head-sub" data-i18n="makerHeadSub">' + window.t('makerHeadSub') + '</p>' +
      '</div>' +
      '<div class="maker-inner">' +
      (PEOPLE.photo ? '<img class="maker-photo" src="' + esc(PEOPLE.photo) + '" alt="730스킨 문원장">' : '') +
      '<div class="maker-text">' +
      '<h2 class="maker-title" data-i18n="makerTitle">' + window.t('makerTitle') + '</h2>' +
      '<p class="maker-body" data-i18n="makerBody">' + window.t('makerBody') + '</p>' +
      '</div></div>' +
      (PEOPLE.video ? '<div class="maker-video"><video src="' + esc(PEOPLE.video) + '" poster="' + esc(PEOPLE.videoPoster || '') + '" autoplay muted loop playsinline preload="metadata" aria-label="730스킨 샵 내부"></video></div>' : '') +
      (PEOPLE.shopPhotos.length ? '<p class="maker-gallery-label" data-i18n="makerShopLabel">' + window.t('makerShopLabel') + '</p><div class="maker-gallery">' + PEOPLE.shopPhotos.map(function (src) {
        return '<img src="' + esc(src) + '" alt="730스킨 샵" loading="lazy">'; }).join('') + '</div>' : '') +
      (PEOPLE.eduPhotos && PEOPLE.eduPhotos.length ? '<p class="maker-gallery-label" data-i18n="makerEduLabel">' + window.t('makerEduLabel') + '</p><div class="maker-gallery maker-gallery--4">' + PEOPLE.eduPhotos.map(function (src) {
        return '<img src="' + esc(src) + '" alt="730스킨이어테라피 교육" loading="lazy"' + (/edu-class/.test(src) ? ' style="object-position: 72% 50%"' : '') + '>'; }).join('') + '</div>' : '') +
      '</section>';
  }

  function reviewsHtml() {
    if (!REVIEWS.length) return '';
    return '<section class="review-section">' +
      '<h2 class="review-heading reveal" data-i18n="reviewHeading">' + window.t('reviewHeading') + '</h2>' +
      '<div class="review-grid">' + REVIEWS.map(function (r) {
        return '<figure class="review-card reveal' + (r.kind === 'teacher' ? ' is-teacher' : '') + '">' +
          '<blockquote>' + esc(r.text) + '</blockquote><figcaption>' + esc(r.who) + '</figcaption></figure>';
      }).join('') + '</div></section>';
  }

  // 사진을 누르면 원래 비율 그대로 크게 본다 (좌우 넘기기, 바깥·✕·Esc로 닫기)
  function initLightbox(container) {
    var imgs = [].slice.call(container.querySelectorAll('.maker-gallery img, .maker-photo'));
    if (!imgs.length) return;
    var box = document.createElement('div');
    box.className = 'lb';
    box.innerHTML = '<button class="lb-close" aria-label="닫기">✕</button><button class="lb-prev" aria-label="이전">‹</button>' +
      '<img class="lb-img" alt=""><button class="lb-next" aria-label="다음">›</button><p class="lb-count"></p>';
    document.body.appendChild(box);
    var big = box.querySelector('.lb-img'), cnt = box.querySelector('.lb-count'), cur = 0;
    function show(i) { cur = (i + imgs.length) % imgs.length; big.src = imgs[cur].currentSrc || imgs[cur].src; big.alt = imgs[cur].alt || ''; cnt.textContent = (cur + 1) + ' / ' + imgs.length; }
    function open(i) { show(i); box.classList.add('is-open'); document.documentElement.style.overflow = 'hidden'; }
    function close() { box.classList.remove('is-open'); document.documentElement.style.overflow = ''; }
    imgs.forEach(function (im, i) { im.classList.add('lb-able'); im.addEventListener('click', function () { open(i); }); });
    box.addEventListener('click', function (e) {
      if (e.target.classList.contains('lb-prev')) { show(cur - 1); return; }
      if (e.target.classList.contains('lb-next')) { show(cur + 1); return; }
      if (e.target !== big) close();
    });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
    });
    var sx = null;
    box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
    window.addEventListener('hashchange', close);
  }

  function template() {
    return `
      <section class="path-section">
        <div class="section-heading reveal">
          <h2 data-i18n="pathHeading">${window.t('pathHeading')}</h2>
        </div>
        <div class="path-grid">
          <a href="#/apply" class="path-card path-card--learn reveal">
            <span class="path-tag" data-i18n="pathLearnTag">${window.t('pathLearnTag')}</span>
            <h3 data-i18n="pathLearnTitle">${window.t('pathLearnTitle')}</h3>
            <p data-i18n="pathLearnDesc">${window.t('pathLearnDesc')}</p>
            <span class="path-go" data-i18n="pathLearnGo">${window.t('pathLearnGo')}</span>
          </a>
          <a href="#/certified" class="path-card path-card--care reveal">
            <span class="path-tag" data-i18n="pathCareTag">${window.t('pathCareTag')}</span>
            <h3 data-i18n="pathCareTitle">${window.t('pathCareTitle')}</h3>
            <p data-i18n="pathCareDesc">${window.t('pathCareDesc')}</p>
            <span class="path-go" data-i18n="pathCareGo">${window.t('pathCareGo')}</span>
          </a>
        </div>
      </section>

      <section class="landing" aria-label="730 스킨이어테라피 소개" data-i18n-aria-label="landingAriaLabel">
        <div class="landing-block reveal">
          <h2 class="landing-title" data-i18n="landingIntroTitle">${window.t('landingIntroTitle')}</h2>
          <p class="landing-body" data-i18n="landingIntroBody">${window.t('landingIntroBody')}</p>
        </div>
      </section>

      ${peopleHtml()}
      ${reviewsHtml()}

      <section class="offer-section">
        <div class="offer-card offer-card--product reveal">
          <h3 data-i18n="offerProductTitle">${window.t('offerProductTitle')}</h3>
          <p data-i18n="offerProductDesc">${window.t('offerProductDesc')}</p>
          <a href="#/products" class="offer-card-btn" data-i18n="offerProductBtn">${window.t('offerProductBtn')}</a>
        </div>
        <div class="offer-card offer-card--seminar reveal">
          <h3 data-i18n="offerSeminarTitle">${window.t('offerSeminarTitle')}</h3>
          <p data-i18n="offerSeminarDesc">${window.t('offerSeminarDesc')}</p>
          <a href="#/seminar" class="offer-card-btn" data-i18n="offerSeminarBtn">${window.t('offerSeminarBtn')}</a>
        </div>
      </section>
    `;
  }

  function initReveal(container) {
    if (observer) observer.disconnect();

    var revealEls = container.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });

    revealEls.forEach(function (el) { observer.observe(el); });
  }

  function init(container) {
    container.insertAdjacentHTML('beforeend', template());
    // 730 이야기는 눈에 잘 띄게 '이런 고객, 자주 만나시죠' 위로 올린다
    var story = container.querySelector('.landing');
    var purpose = container.querySelector('.purpose-section');
    if (story && purpose) purpose.parentNode.insertBefore(story, purpose);
    initLightbox(container);
    // 만든 사람 칸은 730 이야기 바로 아래에
    var maker = container.querySelector('.maker-section');
    if (story && maker) story.parentNode.insertBefore(maker, story.nextSibling);
    initReveal(container);
  }

  return { init: init };
})();
