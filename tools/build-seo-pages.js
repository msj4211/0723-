#!/usr/bin/env node
// 검색용 페이지 만들기 (2026-12-01)
//
// 사이트는 730skineartherapy.com/#/certified 처럼 # 뒤에 페이지 이름이 붙는다.
// 구글은 보통 # 뒤를 무시해서 이 페이지들이 따로 검색되지 않는다.
// 그래서 검색에 나와야 하는 공개 페이지만 # 없는 주소(예: /certified/)로 한 장씩 만든다.
// - 내용은 index.html을 그대로 복사하고, 제목·설명·대표 주소만 그 페이지에 맞게 바꾼다
// - 화면은 같은 사이트가 그대로 뜬다 (window.SEO_ROUTE로 시작 페이지를 정한다)
// - 자바스크립트를 못 읽는 검색 로봇을 위해 제목과 소개 글을 미리 넣어 둔다
// - sitemap.xml도 함께 새로 만든다
//
// index.html이 바뀔 때마다 GitHub Actions(.github/workflows/seo-pages.yml)가 다시 만든다.
// 손으로 돌릴 때: node tools/build-seo-pages.js

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://730skineartherapy.com';

const PAGES = [
  {
    dir: 'certified', route: 'certified',
    title: '공식 인증점 | 730스킨이어테라피',
    desc: '730스킨이어테라피 공식 인증을 받은 샵 목록과 인증번호 조회, 가까운 공식 인증점의 주소·지도·인스타그램을 확인할 수 있어요',
    h1: '730스킨이어테라피 공식 인증점',
    body: '730 이어리더 과정을 마치고 공식 인증을 받은 샵을 지역별로 소개합니다. 인증번호로 정식 인증점인지 확인할 수 있어요'
  },
  {
    dir: 'seminar', route: 'seminar',
    title: '이어테라피 세미나 신청 | 730스킨이어테라피',
    desc: '원장님과 관리사를 위한 730스킨이어테라피 이어테라피 세미나 일정과 신청 안내',
    h1: '730스킨이어테라피 이어테라피 세미나',
    body: '원장님과 관리사를 위한 이어테라피 세미나 일정과 내용, 신청 방법을 안내합니다'
  },
  {
    dir: 'apply', route: 'apply',
    title: '730스킨이어테라피 팀 모집 | 730스킨이어테라피',
    desc: '같은 제품, 같은 프로토콜, 같은 리딩으로 함께 성장할 730스킨이어테라피 팀을 모집합니다',
    h1: '730스킨이어테라피 팀 모집',
    body: '귀를 읽고 마음을 듣는 사람들, 730스킨이어테라피 팀의 교육·혜택·비용과 신청 방법을 안내합니다'
  },
  {
    dir: 'products', route: 'products',
    title: '이어테라피 제품 | 730스킨이어테라피',
    desc: '730스킨이어테라피가 쓰는 이어테라피볼, 허브볼, 이어리플렉서 등 이어테라피 제품 소개',
    h1: '730스킨이어테라피 이어테라피 제품',
    body: '관리실과 집에서 쓰는 이어테라피 제품을 소개합니다'
  },
  { dir: 'recommend/sleep', route: 'recommend/sleep', title: '편안한 수면을 위한 이어포인트 | 730스킨이어테라피',
    desc: '잠들기 어렵거나 자주 깨는 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '편안한 수면을 위한 이어포인트',
    body: '잠들기 어렵거나 자주 깨는 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'recommend/calm', route: 'recommend/calm', title: '마음이 편안해지는 이어포인트 | 730스킨이어테라피',
    desc: '긴장되고 마음이 불안한 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '마음이 편안해지는 이어포인트',
    body: '긴장되고 마음이 불안한 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'recommend/digest', route: 'recommend/digest', title: '편안한 소화를 위한 이어포인트 | 730스킨이어테라피',
    desc: '속이 더부룩하거나 소화가 더딘 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '편안한 소화를 위한 이어포인트',
    body: '속이 더부룩하거나 소화가 더딘 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'recommend/fatigue', route: 'recommend/fatigue', title: '피로를 덜어주는 이어포인트 | 730스킨이어테라피',
    desc: '몸이 무겁고 기운이 없는 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '피로를 덜어주는 이어포인트',
    body: '몸이 무겁고 기운이 없는 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'recommend/shoulder', route: 'recommend/shoulder', title: '목과 어깨를 위한 이어포인트 | 730스킨이어테라피',
    desc: '목과 어깨가 뻐근하고 결리는 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '목과 어깨를 위한 이어포인트',
    body: '목과 어깨가 뻐근하고 결리는 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'recommend/women', route: 'recommend/women', title: '여성 건강을 위한 이어포인트 | 730스킨이어테라피',
    desc: '생리 전후로 몸과 마음이 흔들리는 날 활용할 수 있는 이어테라피 셀프케어 정보', h1: '여성 건강을 위한 이어포인트',
    body: '생리 전후로 몸과 마음이 흔들리는 날 활용할 수 있는 셀프케어 정보를 확인해 보세요' },
  { dir: 'privacy', route: 'privacy', title: '개인정보 처리방침 | 730스킨이어테라피',
    desc: '730스킨이어테라피 웹사이트 개인정보 처리방침', h1: '개인정보 처리방침',
    body: '730스킨이어테라피 웹사이트의 개인정보 처리방침입니다' }
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function setMeta(html, re, replacement, label) {
  if (!re.test(html)) throw new Error('index.html에서 ' + label + '을(를) 찾지 못했습니다');
  return html.replace(re, replacement);
}

function build(src, p) {
  const url = SITE + '/' + p.dir + '/';
  let h = src;
  h = setMeta(h, /<title>[^<]*<\/title>/, '<title>' + esc(p.title) + '</title>', 'title');
  h = setMeta(h, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(p.desc) + '">', 'description');
  h = setMeta(h, /<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + url + '">', 'canonical');
  h = setMeta(h, /<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(p.title) + '">', 'og:title');
  h = setMeta(h, /<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(p.desc) + '">', 'og:description');
  h = setMeta(h, /<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + url + '">', 'og:url');
  h = h.replace(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="' + esc(p.title) + '">');
  h = h.replace(/<meta name="twitter:description" content="[^"]*">/, '<meta name="twitter:description" content="' + esc(p.desc) + '">');
  // 하위 폴더에서도 js/·images/ 같은 상대 주소가 사이트 맨 위를 기준으로 열리게 한다
  h = setMeta(h, /<meta charset="UTF-8">/,
    '<meta charset="UTF-8">\n<base href="/">\n<!-- tools/build-seo-pages.js가 만든 검색용 페이지 (손으로 고치지 말 것) -->\n<script>window.SEO_ROUTE = ' + JSON.stringify(p.route) + ';</script>',
    'meta charset');
  // 자바스크립트를 못 읽는 검색 로봇용 미리 보기 글 (사이트가 뜨면 바로 바뀐다)
  h = setMeta(h, /<main id="app"><\/main>/,
    '<main id="app"><section class="seo-fallback"><h1>' + esc(p.h1) + '</h1><p>' + esc(p.body) + '</p>' +
    '<p><a href="/#/' + p.route + '">' + esc(p.h1) + ' 보기</a></p></section></main>',
    'main#app');
  return h;
}

function main() {
  const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (/window\.SEO_ROUTE/.test(src)) throw new Error('index.html에 SEO_ROUTE가 들어 있으면 안 됩니다');
  let changed = 0;
  for (const p of PAGES) {
    const out = path.join(ROOT, p.dir, 'index.html');
    const html = build(src, p);
    const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (old !== html) {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html);
      changed++;
    }
  }
  // sitemap: 홈 + 검색용 페이지 (날짜는 내용이 바뀐 날을 따로 계산하지 않고 생략)
  const urls = [SITE + '/'].concat(PAGES.map(p => SITE + '/' + p.dir + '/'));
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url>\n    <loc>' + u + '</loc>\n  </url>').join('\n') + '\n</urlset>\n';
  const smPath = path.join(ROOT, 'sitemap.xml');
  if (!fs.existsSync(smPath) || fs.readFileSync(smPath, 'utf8') !== sitemap) { fs.writeFileSync(smPath, sitemap); changed++; }
  console.log('검색용 페이지 ' + PAGES.length + '장 확인, 바뀐 파일 ' + changed + '개');
}

main();
