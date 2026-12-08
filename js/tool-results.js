// 셀프 컨디션 체크 · 이어 리딩 가이드 결과 저장 (2026-12-02)
// - 도구 화면(iframe, 같은 주소)이 window.parent.ToolResults.save(...)로 결과를 저장한다
// - '저장한 결과'(#/records) 페이지에서 저장한 사람 본인 기록만 보고, 다시 열고, 지운다
// - 다시 열 때는 sessionStorage에 결과를 넣어 두고 도구 페이지로 이동한다
//   ear-check  → earCheckResult + earCheckOpenSaved (result.html을 바로 띄움)
//   ear-reading → earReadingRestore (체크 상태를 그대로 되살림)
window.ToolResults = (function () {
  var TOOLS = {
    'ear-check': { ko: '셀프 컨디션 체크', en: 'Self Condition Check' },
    'ear-reading': { ko: '이어 리딩 가이드', en: 'Ear Reading Guide' },
    'body-check': { ko: '속편한 체크', en: 'Inner Comfort Check' }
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
      } else if (row.tool === 'body-check') {
        sessionStorage.setItem('bodyCheckOpenSaved', JSON.stringify(row.data || {}));
        window.location.hash = '#/body-check';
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
    if (row.tool === 'body-check' && d.mode === 'all') {
      var top = (d.types || []).join(', ');
      var br = bcRec(d);
      return L('속편한 전체 체크 · ' + (top ? '살펴볼 쪽: ' + top : '전체적으로 편안'), 'Full check · ' + (top ? 'Focus: ' + top : 'All calm')) +
        L(' · 추천 혈자리 ', ' · Points ') + [br.base].concat(br.pts).join(', ');
    }
    if (row.tool === 'body-check') {
      var br1 = bcRec(d);
      return L((d.organName || '') + ' 체크리스트 · 체크 ' + (d.count || 0) + '/' + (d.total || 0), (d.organName || '') + ' · ' + (d.count || 0) + '/' + (d.total || 0) + ' checked') +
        L(' · 추천 혈자리 ', ' · Points ') + [br1.base].concat(br1.pts).join(', ');
    }
    if (row.tool === 'ear-reading') {
      var n = (d.sym || []).length, m = Object.keys(d.pts || {}).length;
      return L('증상 ' + n + '개 · 반응 혈자리 ' + m + '개', n + ' symptoms · ' + m + ' reacting points');
    }
    var rr = ecRec(d);
    return (d.age ? L('나이 ' + d.age + ' · ', 'Age ' + d.age + ' · ') : '') + L('추천 혈자리 ', 'Points ') + [rr.base].concat(rr.pts).join(', ');
  }

  // ---------- 고객 묶기 ----------
  function clientKey(name) { return String(name || '').replace(/\s+/g, '').toLowerCase() || '_'; }
  function clientNames() {
    if (canSave() !== 'ok') return Promise.resolve([]);
    return client().from('tool_results').select('client_name').order('created_at', { ascending: false }).then(function (r) {
      if (r.error) return [];
      var seen = {}, out = [];
      (r.data || []).forEach(function (x) {
        var k = clientKey(x.client_name);
        if (k !== '_' && !seen[k]) { seen[k] = 1; out.push(String(x.client_name).trim()); }
      });
      return out;
    });
  }
  // 날짜 정렬용: 관리일(care_date)이 있으면 그 날짜, 없으면 저장 시각
  function when(r) { return r.care_date || String(r.created_at || '').slice(0, 10); }
  function sortKey(r) { return when(r) + '|' + (r.created_at || ''); }

  function parseQuery(qs) {
    var o = {};
    String(qs || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = decodeURIComponent(i === -1 ? kv : kv.slice(0, i));
      o[k] = i === -1 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
    });
    return o;
  }
  function href(o) {
    var parts = [];
    Object.keys(o).forEach(function (k) { if (o[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k])); });
    return '#/records' + (parts.length ? '?' + parts.join('&') : '');
  }

  // ---------- 비교 문구 (셀프 컨디션 체크) ----------
  var EC = {
    domains: ['sleep', 'burden', 'recovery', 'tension', 'breathing', 'digestion', 'mind'],
    ko: { sleep: '수면과 아침 컨디션', burden: '일상 스트레스 부담', recovery: '회복 리듬', tension: '몸의 긴장과 이완',
      breathing: '호흡과 신체 반응', digestion: '식사와 속의 편안함', mind: '마음의 여유' },
    en: { sleep: 'Sleep & Morning Condition', burden: 'Daily Stress Load', recovery: 'Recovery Rhythm', tension: 'Body Tension & Release',
      breathing: 'Breathing & Physical Response', digestion: 'Digestion & Gut Comfort', mind: 'Peace of Mind' },
    tiersKo: ['전반적으로 편안한 흐름', '가벼운 컨디션 점검', '회복 리듬을 살펴볼 시기', '휴식과 회복을 우선할 시기'],
    tiersEn: ['Overall, Your Rhythm Feels Steady', 'A Light Check-in on Your Condition', 'Time to Look at Your Recovery Rhythm', 'Time to Prioritize Rest & Recovery'],
    lifeKo: { rest: '충분히 자거나 쉬기', walk: '산책이나 가벼운 움직임', meals: '규칙적인 식사와 수분 섭취', hobby: '음악·독서·취미 활동',
      talk: '가족이나 지인과 대화', alone: '혼자 조용히 쉬는 시간', stretch: '스트레칭·호흡·명상', none: '아직 나에게 맞는 방법을 찾지 못함', other: '기타' },
    lifeEn: { rest: 'Getting enough sleep or rest', walk: 'Taking a walk or light movement', meals: 'Eating regularly and staying hydrated',
      hobby: 'Music, reading, or a hobby', talk: 'Talking with family or friends', alone: 'Quiet time alone',
      stretch: 'Stretching, breathing or meditation', none: "Haven't found what works yet", other: 'Other' },
    cycleKo: { body: '몸의 무거움과 붓기', emotion: '감정과 마음의 변화', discomfort: '머리·아랫배·허리 주변의 불편감',
      appetiteSkin: '식욕과 피부의 변화', fatigue: '피로와 회복', timing: '생리 주기의 변화' },
    cycleEn: { body: 'Heaviness & Swelling', emotion: 'Emotional Changes', discomfort: 'Head, Lower Abdomen & Back Discomfort',
      appetiteSkin: 'Appetite & Skin Changes', fatigue: 'Fatigue & Recovery', timing: 'Changes in Period Timing' }
  };
  function dName(k) { return en() ? EC.en[k] : EC.ko[k]; }
  function pctOf(d, k) {
    var r = (d.results || []).filter(function (x) { return x.domainKey === k; })[0];
    return r ? Number(r.pct) || 0 : null;
  }
  function joinNames(list) { return list.join(en() ? ', ' : ', '); }

  // 점수는 높을수록 휴식·회복이 더 필요한 쪽이다 (ear-check/index.html calculate 참고)
  function compareEarCheck(a, b) {
    var A = a.data || {}, B = b.data || {}, out = [];
    var ta = Number(A.totalScore) || 0, tb = Number(B.totalScore) || 0, dt = tb - ta;
    if (dt <= -3) out.push({ k: 'good', t: L('전체 점수가 ' + ta + '점에서 ' + tb + '점으로 ' + (-dt) + '점 낮아졌어요. 지난번보다 몸과 마음이 한결 가벼워진 흐름이에요',
      'Total score went from ' + ta + ' to ' + tb + ' (' + dt + '). Things feel lighter than last time.') });
    else if (dt >= 3) out.push({ k: 'bad', t: L('전체 점수가 ' + ta + '점에서 ' + tb + '점으로 ' + dt + '점 올랐어요. 지난번보다 휴식과 회복이 더 필요한 흐름이에요',
      'Total score went from ' + ta + ' to ' + tb + ' (+' + dt + '). More rest and recovery may be needed than last time.') });
    else out.push({ k: 'same', t: L('전체 점수는 ' + ta + '점에서 ' + tb + '점으로 비슷하게 유지되고 있어요',
      'Total score stayed about the same (' + ta + ' → ' + tb + ').') });

    var ia = A.overallTierIdx, ib = B.overallTierIdx, tiers = en() ? EC.tiersEn : EC.tiersKo;
    if (ia != null && ib != null && ia !== ib) out.push({ k: ib < ia ? 'good' : 'bad',
      t: L('전체 흐름이 "' + tiers[ia] + '"에서 "' + tiers[ib] + '"(으)로 바뀌었어요', 'Overall level changed from "' + tiers[ia] + '" to "' + tiers[ib] + '".') });

    var better = [], worse = [];
    EC.domains.forEach(function (k) {
      var pa = pctOf(A, k), pb = pctOf(B, k);
      if (pa == null || pb == null) return;
      var d = Math.round(pb - pa);
      if (d <= -10) better.push({ k: k, d: d }); else if (d >= 10) worse.push({ k: k, d: d });
    });
    better.sort(function (x, y) { return x.d - y.d; }); worse.sort(function (x, y) { return y.d - x.d; });
    if (better.length) out.push({ k: 'good', t: L('좋아진 영역: ' + joinNames(better.map(function (x) { return dName(x.k) + ' (' + x.d + ')'; })),
      'Improved: ' + joinNames(better.map(function (x) { return dName(x.k) + ' (' + x.d + ')'; }))) });
    if (worse.length) out.push({ k: 'bad', t: L('더 살펴볼 영역: ' + joinNames(worse.map(function (x) { return dName(x.k) + ' (+' + x.d + ')'; })),
      'Needs more attention: ' + joinNames(worse.map(function (x) { return dName(x.k) + ' (+' + x.d + ')'; }))) });
    if (!better.length && !worse.length) out.push({ k: 'same', t: L('영역별로 10점 이상 크게 달라진 곳은 없어요', 'No area changed by 10 points or more.') });

    var ha = (A.highlightDomains || []).map(dName), hb = (B.highlightDomains || []).map(dName);
    if (hb.length && ha.join() !== hb.join()) out.push({ k: 'info', t: L('가장 먼저 살펴볼 영역이 ' + (ha.length ? joinNames(ha) : '없음') + ' → ' + joinNames(hb) + '(으)로 바뀌었어요',
      'Top focus area changed: ' + (ha.length ? joinNames(ha) : 'none') + ' → ' + joinNames(hb) + '.') });

    var la = A.lifestyleSelected || [], lb = B.lifestyleSelected || [], life = en() ? EC.lifeEn : EC.lifeKo;
    var started = lb.filter(function (x) { return la.indexOf(x) === -1 && x !== 'none' && x !== 'other'; }).map(function (x) { return life[x] || x; });
    var stopped = la.filter(function (x) { return lb.indexOf(x) === -1 && x !== 'none' && x !== 'other'; }).map(function (x) { return life[x] || x; });
    if (started.length) out.push({ k: 'good', t: L('새로 챙기기 시작한 생활 관리: ' + joinNames(started), 'Started taking care with: ' + joinNames(started)) });
    if (stopped.length) out.push({ k: 'info', t: L('이번에는 체크하지 않은 생활 관리: ' + joinNames(stopped), 'Not checked this time: ' + joinNames(stopped)) });

    var ca = A.cycleCheck || {}, cb = B.cycleCheck || {};
    if (ca.included && cb.included) {
      var cyc = en() ? EC.cycleEn : EC.cycleKo, up = [], down = [];
      Object.keys(cyc).forEach(function (k) {
        var x = (ca.themeScores || {})[k] || 0, y = (cb.themeScores || {})[k] || 0;
        if (y < x) down.push(cyc[k]); else if (y > x) up.push(cyc[k]);
      });
      if (down.length) out.push({ k: 'good', t: L('생리 전후 변화가 줄어든 부분: ' + joinNames(down), 'Period-related changes eased: ' + joinNames(down)) });
      if (up.length) out.push({ k: 'bad', t: L('생리 전후 변화가 커진 부분: ' + joinNames(up), 'Period-related changes increased: ' + joinNames(up)) });
    }

    var focus = worse.length ? dName(worse[0].k) : (hb.length ? hb[0] : null);
    if (focus) out.push({ k: 'next', t: L('다음 관리에서는 "' + focus + '" 영역을 먼저 이야기 나눠 보세요', 'Next session, start the conversation with "' + focus + '".') });
    return out;
  }

  // ---------- 비교 문구 (이어 리딩 가이드) ----------
  function compareEarReading(a, b) {
    var A = a.data || {}, B = b.data || {}, out = [];
    var sa = A.sym || [], sb = B.sym || [];
    var newS = sb.filter(function (x) { return sa.indexOf(x) === -1; }), goneS = sa.filter(function (x) { return sb.indexOf(x) === -1; });
    var keepS = sb.filter(function (x) { return sa.indexOf(x) !== -1; });
    if (goneS.length) out.push({ k: 'good', t: L('이번에는 말하지 않은 불편함: ' + joinNames(goneS), 'No longer mentioned: ' + joinNames(goneS)) });
    if (newS.length) out.push({ k: 'bad', t: L('새로 생긴 불편함: ' + joinNames(newS), 'New concerns: ' + joinNames(newS)) });
    if (keepS.length) out.push({ k: 'info', t: L('계속 이어지는 불편함: ' + joinNames(keepS), 'Still present: ' + joinNames(keepS)) });

    var pa = A.pts || {}, pb = B.pts || {}, all = {};
    Object.keys(pa).concat(Object.keys(pb)).forEach(function (k) { all[k] = 1; });
    var gone = [], neu = [], up = [], down = [];
    Object.keys(all).forEach(function (k) {
      var x = pa[k] || 0, y = pb[k] || 0;
      if (x && !y) gone.push(k); else if (!x && y) neu.push(k + (y === 2 ? ' ◎' : ' ○'));
      else if (y > x) up.push(k); else if (y < x) down.push(k);
    });
    if (gone.length) out.push({ k: 'good', t: L('반응이 사라진 혈자리: ' + joinNames(gone), 'Points that stopped reacting: ' + joinNames(gone)) });
    if (down.length) out.push({ k: 'good', t: L('반응이 약해진 혈자리: ' + joinNames(down), 'Points reacting less: ' + joinNames(down)) });
    if (up.length) out.push({ k: 'bad', t: L('반응이 강해진 혈자리: ' + joinNames(up), 'Points reacting more: ' + joinNames(up)) });
    if (neu.length) out.push({ k: 'bad', t: L('새로 반응한 혈자리: ' + joinNames(neu), 'Newly reacting points: ' + joinNames(neu)) });

    var ta = Object.keys(pa).reduce(function (s, k) { return s + pa[k]; }, 0), tb = Object.keys(pb).reduce(function (s, k) { return s + pb[k]; }, 0);
    if (ta || tb) {
      if (tb < ta) out.unshift({ k: 'good', t: L('반응 강도 합계가 ' + ta + '에서 ' + tb + '(으)로 줄었어요. 지난번보다 귀가 한결 편안해진 흐름이에요', 'Total reaction strength went down (' + ta + ' → ' + tb + ').') });
      else if (tb > ta) out.unshift({ k: 'bad', t: L('반응 강도 합계가 ' + ta + '에서 ' + tb + '(으)로 늘었어요. 지난번보다 몸이 보내는 신호가 많아진 흐름이에요', 'Total reaction strength went up (' + ta + ' → ' + tb + ').') });
      else out.unshift({ k: 'same', t: L('반응 강도 합계는 ' + ta + '(으)로 같아요', 'Total reaction strength is the same (' + ta + ').') });
    }

    var pna = (A.pat || []).map(function (x) { return x.name; }), pnb = (B.pat || []).map(function (x) { return x.name; });
    if (pna[0] && pnb[0] && pna[0] !== pnb[0]) out.push({ k: 'info', t: L('가장 두드러진 흐름이 "' + pna[0] + '"에서 "' + pnb[0] + '"(으)로 바뀌었어요', 'Main pattern changed: "' + pna[0] + '" → "' + pnb[0] + '".') });
    else if (pnb[0] && pna[0] === pnb[0]) out.push({ k: 'info', t: L('가장 두드러진 흐름은 지난번과 같은 "' + pnb[0] + '"이에요', 'Main pattern is still "' + pnb[0] + '".') });

    var ra = A.rec || [], rb = B.rec || [];
    var addR = rb.filter(function (x) { return ra.indexOf(x) === -1; }), dropR = ra.filter(function (x) { return rb.indexOf(x) === -1; });
    if (addR.length) out.push({ k: 'next', t: L('이번에 새로 추천된 혈자리: ' + joinNames(addR), 'Newly recommended: ' + joinNames(addR)) });
    if (dropR.length) out.push({ k: 'next', t: L('이번에는 빠진 추천 혈자리: ' + joinNames(dropR), 'No longer recommended: ' + joinNames(dropR)) });
    if (!out.length) out.push({ k: 'same', t: L('두 기록 사이에 달라진 점이 없어요', 'No differences between the two records.') });
    return out;
  }

  function changeHtml(items) {
    var icon = { good: '▼', bad: '▲', same: '＝', info: '•', next: '→' };
    return '<ul class="cmp-changes">' + items.map(function (x) {
      return '<li class="is-' + x.k + '"><span class="cmp-ic" aria-hidden="true">' + icon[x.k] + '</span><span>' + esc(x.t) + '</span></li>';
    }).join('') + '</ul>';
  }

  // 이어 리딩 결과 카드 (비교 화면 좌우)
  function readingCard(r, label) {
    var d = r.data || {}, pts = d.pts || {};
    var ptList = Object.keys(pts).sort(function (x, y) { return pts[y] - pts[x]; });
    function chips(list, cls) {
      return list.length ? '<div class="cmp-chips">' + list.map(function (t) { return '<span class="cmp-chip ' + (cls ? cls(t) : '') + '">' + esc(t) + '</span>'; }).join('') + '</div>'
        : '<p class="cmp-none">' + L('없음', 'None') + '</p>';
    }
    return '<div class="cmp-card">' +
      '<p class="cmp-card-label">' + esc(label) + '</p>' +
      '<h4>' + esc(r.client_name || L('이름 없음', 'No name')) + ' <span>' + esc(when(r)) + '</span></h4>' +
      '<h5>' + L('고객 이야기', 'Client concerns') + '</h5>' + chips(d.sym || []) +
      (d.memo ? '<p class="cmp-memo">“' + esc(d.memo) + '”</p>' : '') +
      '<h5>' + L('반응 혈자리', 'Reacting points') + ' <small>◎ ' + L('강한 반응', 'strong') + ' ○ ' + L('반응', 'reacted') + '</small></h5>' +
      chips(ptList.map(function (k) { return (pts[k] === 2 ? '◎ ' : '○ ') + k; }), function (t) { return t.charAt(0) === '◎' ? 'is-strong' : ''; }) +
      '<h5>' + L('조합 리딩', 'Patterns') + '</h5>' + chips((d.pat || []).map(function (x) { return x.name + ' ' + x.pct + '%'; })) +
      '<h5>' + L('추천 혈자리', 'Recommended points') + '</h5>' + chips(d.rec || []) +
      '</div>';
  }

  // 셀프 컨디션 체크 영역별 비교표
  // ---------- 셀프 컨디션 체크 추천 혈자리 ----------
  // 이어 리딩 가이드(ear-reading)의 730 상태 패턴 추천(rec)을 그대로 가져와 영역에 짝지었다.
  // 기본 자리는 슈지 기준: 심하면 포인트0, 늘 있던 흔한 정도면 신문 (둘을 같이 넣지 않는다)
  var EC_REC = {
    sleep:     { p: '수면 · 마음 불안정', pe: 'Sleep & restless mind', pts: ['마스터대뇌', '불면증', '송과체', '심장F', '후두골'] },
    mind:      { p: '수면 · 마음 불안정', pe: 'Sleep & restless mind', pts: ['마스터대뇌', '불면증', '송과체', '심장F', '후두골'] },
    burden:    { p: '스트레스 · 긴장 과부하', pe: 'Stress & tension overload', pts: ['근육이완', '진정', '경추', '후두골', '간'] },
    tension:   { p: '통증 · 근골격 뭉침', pe: 'Pain & muscle knots', pts: ['근육이완', '오메가2', '요추', '경추', '어깨(곰)'] },
    breathing: { p: '자율신경 불균형', pe: 'Autonomic imbalance', pts: ['교감신경', '시상', '부신F', '신장F', '위'] },
    recovery:  { p: '기력 저하 · 면역 약화', pe: 'Low energy & immunity', pts: ['활력', '흉선', '부신F', '비장C', '신장F'] },
    digestion: { p: '소화 · 순환 정체', pe: 'Digestion & circulation', pts: ['오메가1', '위', '비장C', '대장', '삼초'] },
    cycle:     { p: '호르몬 밸런스 흔들림', pe: 'Hormone balance', pts: ['내분비', '난소&고환', '자궁F', '간', '신장F'] }
  };
  // 이혈도에서 C와 F로 나뉜 자리는 둘 다 함께 넣는다 (슈지 기준)
  var CF = { '부신': 1, '비장': 1, '신장': 1, '심장': 1, '자궁': 1, '직장': 1 };
  function cfExpand(list) {
    var out = [];
    list.forEach(function (pt) {
      var m = /^(.+)([CF])$/.exec(pt);
      if (m && CF[m[1]]) { [m[1] + 'C', m[1] + 'F'].forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); }); }
      else if (out.indexOf(pt) === -1) out.push(pt);
    });
    return out;
  }
  function cfKey(pt) { var m = /^(.+)([CF])$/.exec(pt); return m && CF[m[1]] ? m[1] + 'CF' : pt; }
  function pickRound(groups, max) {
    var pts = [], seen = {};
    for (var i = 0; i < 8 && pts.length < max; i++) {
      groups.forEach(function (g) {
        if (pts.length >= max) return;
        var pt = g[i]; if (pt && !seen[cfKey(pt)]) { seen[cfKey(pt)] = 1; pts.push(pt); }
      });
    }
    return cfExpand(pts);
  }
  function ecRec(d) {
    d = d || {};
    var res = (d.results || []).filter(function (x) { return x.pct > 0; }).slice().sort(function (x, y) { return y.pct - x.pct; });
    var picked = res.filter(function (x, i) { return i < 2 || x.pct >= 60; }).map(function (x) { return { k: x.domainKey, pct: x.pct }; });
    var cy = d.cycleCheck || {};
    if (cy.included && cy.sum > 0 && cy.overallMaxScore) picked.push({ k: 'cycle', pct: Math.round(cy.sum / cy.overallMaxScore * 100) });
    picked.sort(function (x, y) { return y.pct - x.pct; });
    picked = picked.slice(0, 3);
    // 영역마다 고르게: 1순위 자리를 영역별로 하나씩, 그다음 2순위… 6곳까지 (C·F는 한 곳으로 세고 둘 다 넣는다)
    var pts = pickRound(picked.map(function (x) { return (EC_REC[x.k] || {}).pts || []; }), 6);
    var why = {};
    var base = (d.overallTierIdx || 0) >= 2 ? '포인트0' : '신문';
    return { base: base, pts: pts, why: why, areas: picked.map(function (x) { return x.k === 'cycle' ? L('생리 주기', 'Cycle') : dName(x.k); }) };
  }
  // ---------- 속편한 체크 추천 혈자리 ----------
  // 부서마다 그 장부의 반사점 + 이어 리딩 가이드 730 상태 패턴 추천(rec)
  var BC_REC = {
    liver:  ['간', '담낭', '근육이완', '진정', '경추', '후두골'],
    heart:  ['심장C', '소장', '마스터대뇌', '불면증', '송과체'],
    spleen: ['비장C', '위', '오메가1', '대장', '삼초'],
    lung:   ['폐', '대장', '풍류', '히스타민', '흉선'],
    kidney: ['신장C', '방광', '삼초', '하체자율신경', '부신C'],
    // 장부 하나만 체크했을 때 (위의 다섯 키는 그대로 함께 쓴다)
    stomach:     ['위', '비장C', '오메가1', '피질하(소화)', '복부'],
    intestine:   ['대장', '소장', '오메가1', '복부', '삼초'],
    gallbladder: ['담낭', '간', '근육이완', '진정'],
    bladder:     ['방광', '신장C', '요관', '하체자율신경', '삼초'],
    esophagus:   ['식도', '분문', '위', '진정'],
    cardia:      ['분문', '식도', '위', '오메가1'],
    duodenum:    ['십이지장', '위', '비장C', '오메가1'],
    rectum:      ['직장C', '대장', '항문', '변비C', '오메가1'],
    pancreas:    ['췌장', '비장C', '위', '내분비', '오메가1'],
    thyroid:     ['갑상선', '갑상선자극', '내분비', '뇌하수체'],
    uterus:      ['자궁C', '자궁F', '내분비', '골반', '간'],
    ovary:       ['난소&고환', '내분비', '에스트로겐', '뇌하수체'],
    breast:      ['유방', '유선', '내분비', '가슴', '간'],
    // 한 번에 체크의 새 묶음 (2026-12-08)
    gi:          ['식도', '분문', '십이지장', '직장F', '췌장'],
    hw:          ['갑상선', '내분비', '난소&고환', '자궁C', '자궁F', '유방']
  };
  var BC_NAME = { liver: ['흐름과 감정', 'Flow & Emotions'], heart: ['마음과 잠', 'Mind & Sleep'], spleen: ['소화와 기운', 'Digestion & Energy'],
    lung: ['호흡과 피부', 'Breath & Skin'], kidney: ['물과 온기', 'Water & Warmth'],
    gi: ['소화의 길', 'The Digestive Road'], hw: ['몸의 속도와 리듬', 'Body Speed & Rhythm'] };
  function bcRec(d) {
    d = d || {};
    var keys = [], strong = false;
    if (d.mode === 'all') {
      var sc = (d.scores || []).filter(function (x) { return x.score > 0; }).sort(function (x, y) { return y.score - x.score; });
      keys = (d.focus && d.focus.length ? d.focus : sc.map(function (x) { return x.key; })).slice(0, 3);
      strong = sc.length && sc[0].score >= 6;
    } else if (d.organ && BC_REC[d.organ] && d.count > 0) {
      keys = [d.organ];
      strong = d.total && d.count / d.total >= 0.5;
    }
    var pts = pickRound(keys.map(function (k) { return BC_REC[k] || []; }), keys.length > 1 ? 6 : 5);
    return { base: strong ? '포인트0' : '신문', pts: pts,
      areas: d.mode === 'all' ? keys.map(function (k) { return BC_NAME[k] ? L(BC_NAME[k][0], BC_NAME[k][1]) : k; }) : (keys.length ? [d.organName || keys[0]] : []) };
  }
  function recChips(list, strong) {
    return list.length ? '<div class="cmp-chips">' + list.map(function (t) {
      return '<span class="cmp-chip' + (strong && strong.indexOf(t) !== -1 ? ' is-strong' : '') + '">' + esc(t) + '</span>';
    }).join('') + '</div>' : '<p class="rec-pt-none">' + L('특별히 더할 자리 없이 기본 자리로 충분해요', 'The base point is enough this time') + '</p>';
  }
  function recCard(r, label, when2, cls, both) {
    return '<div class="admin-card rec-pt-card ' + cls + '"><p class="cmp-side-label' + (cls === 'is-b' ? ' is-b' : '') + '">' + label + ' · ' + esc(when2) + '</p>' +
      '<p class="rec-pt-base">' + L('기본 자리', 'Base point') + ' <b>' + esc(r.base) + '</b></p>' +
      recChips(r.pts, both) +
      (r.areas.length ? '<p class="rec-pt-why">' + L('근거 영역: ', 'Based on: ') + esc(r.areas.join(', ')) + '</p>' : '') + '</div>';
  }
  function ecRecCompare(a, b, fn) {
    fn = fn || ecRec;
    var ra = fn(a.data), rb = fn(b.data);
    var both = rb.pts.filter(function (x) { return ra.pts.indexOf(x) !== -1; });
    var newer = rb.pts.filter(function (x) { return ra.pts.indexOf(x) === -1; });
    var gone = ra.pts.filter(function (x) { return rb.pts.indexOf(x) === -1; });
    // 최대 6곳 (C·F 짝은 한 곳으로 세서 둘 다 넣는다)
    var final = [], units = {};
    both.concat(newer).forEach(function (t) {
      var k = cfKey(t);
      if (units[k] || Object.keys(units).length < 6) { units[k] = 1; final.push(t); }
    });
    var sides = '<div class="rec-pt-sides">' + recCard(ra, L('과거', 'Earlier'), when(a), 'is-a', both) + recCard(rb, L('최근', 'Latest'), when(b), 'is-b', both) + '</div>' +
      '<p class="rec-pt-legend">' + L('검은 칩은 두 번 모두 나온 자리예요', 'Dark chips appear in both results') + '</p>';
    var fin = '<div class="rec-pt-final">' +
      '<h4>' + L('최종 추천 혈자리', 'Final recommended points') + '</h4>' +
      '<p class="rec-pt-line"><span>' + L('겹치는 자리', 'In both') + '</span>' + (both.length ? esc(both.join(', ')) : L('없어요', 'None')) + '</p>' +
      (newer.length ? '<p class="rec-pt-line"><span>' + L('새로 생긴 자리', 'New this time') + '</span>' + esc(newer.join(', ')) + '</p>' : '') +
      (gone.length ? '<p class="rec-pt-line"><span>' + L('이번엔 안 나온 자리', 'Not in latest') + '</span>' + esc(gone.join(', ')) + '</p>' : '') +
      '<div class="rec-pt-final-chips"><span class="cmp-chip is-base">' + esc(rb.base) + '</span>' + final.map(function (t) {
        return '<span class="cmp-chip' + (both.indexOf(t) !== -1 ? ' is-strong' : '') + '">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p class="rec-pt-tip">' + L(
        (both.length ? '겹치는 자리(' + both.join(', ') + ')는 두 번 모두 반응이 이어진 쪽이라 이번에도 꼭 넣고, ' : '') +
        (newer.length ? '새로 생긴 자리(' + newer.join(', ') + ')를 더해 보면 좋겠어요. ' : '최근 결과의 자리를 그대로 이어 가면 좋겠어요. ') +
        '기본 자리는 지금 상태 기준으로 ' + rb.base + '를 써요. 리플렉서로 반응을 한 번 더 확인하고 넣어 주세요',
        (both.length ? 'Keep the points found both times (' + both.join(', ') + '), ' : '') +
        (newer.length ? 'and add the new ones (' + newer.join(', ') + '). ' : 'and continue with the latest points. ') +
        'Use ' + rb.base + ' as the base point. Confirm with the reflexer before taping') + '</p></div>';
    return { sides: sides, fin: fin };
  }

  function ecTable(a, b) {
    var A = a.data || {}, B = b.data || {};
    var rows = EC.domains.map(function (k) {
      var pa = pctOf(A, k), pb = pctOf(B, k);
      if (pa == null && pb == null) return '';
      var d = Math.round((pb || 0) - (pa || 0)), cls = d <= -10 ? 'is-good' : d >= 10 ? 'is-bad' : '';
      return '<tr class="' + cls + '"><th>' + esc(dName(k)) + '</th>' +
        '<td><div class="cmp-bar"><i style="width:' + (pa || 0) + '%"></i></div><b>' + Math.round(pa || 0) + '</b></td>' +
        '<td><div class="cmp-bar is-b"><i style="width:' + (pb || 0) + '%"></i></div><b>' + Math.round(pb || 0) + '</b></td>' +
        '<td class="cmp-d">' + (d > 0 ? '+' + d : d) + '</td></tr>';
    }).join('');
    return '<table class="cmp-table"><thead><tr><th>' + L('영역 (100점 환산)', 'Area (out of 100)') + '</th><th>' + esc(when(a)) + '</th><th>' + esc(when(b)) + '</th><th>' + L('변화', 'Change') + '</th></tr></thead>' +
      '<tbody>' + rows + '<tr class="cmp-total"><th>' + L('전체 점수 (70점)', 'Total (out of 70)') + '</th><td><b>' + (A.totalScore || 0) + '</b></td><td><b>' + (B.totalScore || 0) + '</b></td><td class="cmp-d">' +
      ((B.totalScore || 0) - (A.totalScore || 0) > 0 ? '+' : '') + ((B.totalScore || 0) - (A.totalScore || 0)) + '</td></tr></tbody></table>' +
      '<p class="cmp-note">' + L('점수가 낮을수록 편안한 쪽이에요. 의학적 진단이 아니라 관리 방향을 잡기 위한 참고예요', 'Lower scores mean more comfort. This is a care reference, not a medical diagnosis.') + '</p>';
  }

  // ---------- 속편한 체크 비교 ----------
  function bodyCard(row) {
    var d = row.data || {};
    if (d.mode === 'all') {
      return '<div class="admin-card"><p><strong>' + L('속편한 전체 체크', 'Full Inner Comfort Check') + '</strong></p><ul>' +
        (d.scores || []).map(function (x) { return '<li>' + esc(x.organ) + ' · ' + x.score + ' / 10</li>'; }).join('') + '</ul>' +
        ((d.types || []).length ? '<p>' + L('살펴볼 쪽: ', 'Focus: ') + esc(d.types.join(', ')) + '</p>' : '') + '</div>';
    }
    return '<div class="admin-card"><p><strong>' + esc((d.organName || '') + L(' 체크리스트', ' checklist')) + '</strong> · ' +
      L('체크 ', '') + (d.count || 0) + ' / ' + (d.total || 0) + '</p>' +
      ((d.checkedText || []).length ? '<ul>' + d.checkedText.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p>' + L('체크한 항목이 없어요', 'Nothing checked') + '</p>') +
      (d.kidneyType ? '<p>' + L('2단계: ', 'Step 2: ') + esc(d.kidneyType) + '</p>' : '') + '</div>';
  }
  function compareBodyCheck(a, b) {
    var da = a.data || {}, db = b.data || {};
    if (da.mode === 'all' && db.mode === 'all') {
      var sa = {}; (da.scores || []).forEach(function (x) { sa[x.key] = x.score; });
      return (db.scores || []).map(function (x) {
        if (!(x.key in sa)) return { k: 'info', t: x.organ + ' ' + x.score + L(' (이전 체크에는 없던 묶음)', ' (not in the earlier check)') };
        var before = sa[x.key] || 0;
        return { k: x.score < before ? 'good' : (x.score > before ? 'bad' : 'same'), t: x.organ + ' ' + before + ' → ' + x.score };
      });
    }
    if (da.organ !== db.organ) {
      return [{ k: 'info', t: L('서로 다른 장부의 체크리스트예요 (' + (da.organName || '') + ' → ' + (db.organName || '') + '). 같은 장부끼리 골라 비교해 주세요',
        'These are different organ checklists. Pick two of the same organ to compare.') }];
    }
    var ca = da.count || 0, cb = db.count || 0;
    var ta = da.types || [], tb = db.types || [];
    var gone = ta.filter(function (t) { return tb.indexOf(t) === -1; });
    var added = tb.filter(function (t) { return ta.indexOf(t) === -1; });
    var out = [{ k: cb < ca ? 'good' : (cb > ca ? 'bad' : 'same'), t: L('체크 수 ' + ca + '개 → ' + cb + '개', 'Checked ' + ca + ' → ' + cb) }];
    if (gone.length) out.push({ k: 'good', t: L('줄어든 모습: ', 'Eased: ') + gone.join(', ') });
    if (added.length) out.push({ k: 'bad', t: L('새로 보인 모습: ', 'New: ') + added.join(', ') });
    if (da.kidneyType || db.kidneyType) out.push({ k: 'info', t: L('2단계: ', 'Step 2: ') + (da.kidneyType || '-') + ' → ' + (db.kidneyType || '-') });
    return out;
  }

  // ---------- 고객 체크 받기 설정 ----------
  // 켜 두면 고객이 셀프 컨디션 체크에서 '담당 원장님'으로 나를 고를 수 있고,
  // 결과가 내 '저장한 결과'로 바로 들어온다
  function renderReceiverCard(box) {
    var me = null, editing = false;
    var shops = [], claimable = [];
    function claimHtml() {
      if (!claimable.length) {
        return shops.length ? '' : '<p class="rcv-hint">' + L('인증점 원장님인데 내 인증점이 안 보이면, 내 정보의 이름이 인증서의 이어리더 이름과 같은지 확인해 주세요. 그래도 안 되면 관리자에게 말씀해 주세요.',
          'If you run a certified shop and it isn’t shown, make sure your profile name matches the name on your certificate, or contact the admin.') + '</p>';
      }
      return '<div class="rcv-claim"><p class="rcv-link-label">' + L('내 이름으로 등록된 인증점이 있어요. 연결하면 고객이 나를 담당자로 고른 결과가 여기로 들어와요.', 'A certified shop is registered under your name. Connect it to receive your clients’ results here.') + '</p>' +
        claimable.map(function (x) {
          return '<div class="rcv-claim-row"><span><strong>' + esc(x.reader_name) + L(' 원장', '') + '</strong> · ' + esc(x.shop_name + ' ' + (x.branch || '')) + ' <small>' + esc(x.cert_no) + '</small></span>' +
            '<button type="button" class="admin-btn rcv-on" data-claim="' + esc(x.cert_no) + '">' + L('내 인증점으로 연결', 'Connect') + '</button></div>';
        }).join('') + '</div>';
    }
    function linkFor(code) { return window.location.origin + window.location.pathname + '#/ear-check?to=' + encodeURIComponent(code); }
    function bodyLinkFor(code) { return window.location.origin + window.location.pathname + '#/body-check?to=' + encodeURIComponent(code); }
    function linkRow(label, url) {
      return '<p class="rcv-link-label">' + label + '</p><div class="rcv-link"><code>' + esc(url) + '</code><button type="button" class="admin-btn" data-copy="' + esc(url) + '">' + L('복사', 'Copy') + '</button></div>';
    }
    function link() { return linkFor(me.code); }
    function shopsHtml() {
      if (!shops.length) return '';
      return '<div class="rcv-shops"><p class="rcv-link-label">' + L('내 인증점 (고객 화면 담당자 목록에 자동으로 나와요)', 'Your certified shop (listed automatically)') + '</p>' +
        shops.map(function (x) {
          return '<p class="rcv-shop"><strong>' + esc(x.reader_name) + L(' 원장', '') + '</strong> · ' + esc(x.shop_name + ' ' + (x.branch || '')) +
            (x.is_listed ? '' : ' <span class="notice-badge off">' + L('비공개라 목록에 안 나와요', 'Hidden') + '</span>') + '</p>' +
            (x.is_listed ? linkRow(L('셀프 컨디션 체크', 'Self Condition Check'), linkFor(x.cert_no)) + linkRow(L('속편한 체크', 'Inner Comfort Check'), bodyLinkFor(x.cert_no)) : '');
        }).join('') + '</div>';
    }
    function draw() {
      var head = '<h3 class="rcv-title">' + L('고객이 직접 한 체크 받기', 'Receive checks from clients') + '</h3>' +
        '<p class="rec-help">' + L('켜 두면 고객이 셀프 컨디션 체크나 속편한 체크를 할 때 담당 원장님으로 나를 고를 수 있어요. 결과는 여기 고객 체크 기록으로 바로 들어오고, 나만 볼 수 있어요.',
          'When on, clients can pick you as their therapist in the Self Condition Check. Results arrive here and only you can see them.') + '</p>';
      if (shops.length && !me && !editing) {
        box.innerHTML = head + claimHtml() + shopsHtml();
        return;
      }
      if (claimable.length && !me && !editing) {
        box.innerHTML = head + claimHtml();
        return;
      }
      if (!me || editing) {
        box.innerHTML = head + claimHtml() +
          '<form class="rcv-form">' +
            '<label>' + L('담당자 목록에 보일 이름', 'Name shown to clients') + '<input name="dn" maxlength="30" required placeholder="' + esc(L('예: 문수지 원장', 'e.g. Director Moon')) + '" value="' + esc(me ? me.display_name : '') + '"></label>' +
            '<label>' + L('샵 이름 (선택)', 'Shop name (optional)') + '<input name="sn" maxlength="40" placeholder="' + esc(L('예: 730스킨 대구', 'e.g. 730 Skin Daegu')) + '" value="' + esc(me ? me.shop_name : '') + '"></label>' +
            '<div class="rcv-actions">' + (me ? '<button type="button" class="admin-btn" data-act="cancel">' + L('취소', 'Cancel') + '</button>' : '') +
            '<button type="submit" class="admin-btn rcv-on">' + (me ? L('저장', 'Save') : L('켜기', 'Turn on')) + '</button></div>' +
          '</form>';
        return;
      }
      box.innerHTML = head + claimHtml() + shopsHtml() +
        '<div class="rcv-status"><span class="notice-badge ' + (me.is_active ? 'on' : 'off') + '">' + (me.is_active ? L('켜짐', 'On') : L('꺼짐', 'Off')) + '</span>' +
          '<strong>' + esc(me.display_name) + '</strong>' + (me.shop_name ? '<span class="rec-saved">' + esc(me.shop_name) + '</span>' : '') + '</div>' +
        (me.is_active ? '<p class="rcv-link-label">' + L('내 전용 링크 (보내면 담당자가 나로 미리 골라져 있어요)', 'Your link (you are preselected)') + '</p>' +
          '<div class="rcv-link"><code>' + esc(link()) + '</code><button type="button" class="admin-btn" data-act="copy">' + L('복사', 'Copy') + '</button></div>' +
          linkRow(L('속편한 체크 링크', 'Inner Comfort Check link'), bodyLinkFor(me.code)) : '') +
        '<div class="rcv-actions"><button type="button" class="admin-btn" data-act="edit">' + L('이름 수정', 'Edit') + '</button>' +
          '<button type="button" class="admin-btn" data-act="toggle">' + (me.is_active ? L('끄기', 'Turn off') : L('다시 켜기', 'Turn on')) + '</button></div>';
    }
    function save(dn, sn, active) {
      return client().rpc('save_my_check_receiver', { p_display_name: dn, p_shop_name: sn, p_is_active: active }).then(function (r) {
        if (r.error) { window.alert(L('저장하지 못했어요. 다시 시도해 주세요.', 'Couldn’t save. Please try again.')); return; }
        return load();
      });
    }
    function load() {
      return Promise.all([client().rpc('my_check_receiver'), client().rpc('my_certified_shops'), client().rpc('my_claimable_certified_shops')]).then(function (rs) {
        var r = rs[0];
        shops = (rs[1] && rs[1].data) || [];
        claimable = (rs[2] && rs[2].data) || [];
        me = (r.data && r.data[0]) || null;
        editing = false;
        draw();
      });
    }
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, dn = f.dn.value.trim();
      if (!dn) { f.dn.focus(); return; }
      save(dn, f.sn.value.trim(), me ? me.is_active : true);
    });
    box.addEventListener('click', function (e) {
      var cl = e.target.closest('[data-claim]');
      if (cl) {
        cl.disabled = true;
        client().rpc('claim_my_certified_shop', { p_cert_no: cl.getAttribute('data-claim') }).then(function (r) {
          if (r.error) { cl.disabled = false; window.alert(r.error.message || L('연결하지 못했어요.', 'Couldn’t connect.')); return; }
          if (r.data > 0) window.alert(L('연결했어요. 받아 둔 고객 결과 ' + r.data + '건을 고객 체크 기록으로 옮겼어요.', 'Connected. Moved ' + r.data + ' saved client results.'));
          if (r.data > 0) window.location.reload(); else load();
        });
        return;
      }
      var cp = e.target.closest('[data-copy]');
      if (cp) {
        var url = cp.getAttribute('data-copy');
        var ok = function () { cp.textContent = L('복사됨', 'Copied'); setTimeout(function () { cp.textContent = L('복사', 'Copy'); }, 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { window.prompt(L('복사해 주세요', 'Copy this'), url); });
        else window.prompt(L('복사해 주세요', 'Copy this'), url);
        return;
      }
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'cancel') { editing = false; draw(); }
      else if (act === 'edit') { editing = true; draw(); }
      else if (act === 'toggle') save(me.display_name, me.shop_name, !me.is_active);
      else if (act === 'copy') {
        var done = function () { b.textContent = L('복사됨', 'Copied'); setTimeout(function () { b.textContent = L('복사', 'Copy'); }, 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(link()).then(done, function () { window.prompt(L('복사해 주세요', 'Copy this'), link()); });
        else window.prompt(L('복사해 주세요', 'Copy this'), link());
      }
    });
    box.innerHTML = '<p class="admin-loading">' + L('불러오는 중…', 'Loading…') + '</p>';
    load();
  }

  // ---------- 페이지 ----------
  function renderPage(container, queryString) {
    var qp = parseQuery(queryString);
    var tab = TOOLS[qp.tool] ? qp.tool : 'ear-check';
    container.innerHTML = '<p class="admin-loading">' + L('불러오는 중…', 'Loading…') + '</p>';
    client().from('tool_results').select('id, tool, client_name, care_date, data, source, created_at, updated_at')
      .order('created_at', { ascending: false }).then(function (r) {
        if (r.error) { container.innerHTML = '<p class="admin-empty">' + L('불러오지 못했어요. 새로고침해 주세요.', 'Couldn’t load. Please refresh.') + '</p>'; return; }
        var rows = r.data || [];
        if (qp.cmp) renderCompare(container, rows, tab, qp);
        else if (qp.client) renderClient(container, rows, tab, qp.client);
        else renderClients(container, rows, tab);
      });
  }

  function deleteRow(id, done) {
    if (!window.confirm(L('이 결과를 삭제할까요? 되돌릴 수 없어요.', 'Delete this result? This can’t be undone.'))) return;
    client().from('tool_results').delete().eq('id', id).then(function (r) {
      if (r.error) { window.alert(L('삭제하지 못했어요.', 'Couldn’t delete.')); return; }
      done();
    });
  }

  // 1) 고객 목록
  function renderClients(container, rows, tab) {
    var q = '';
    container.innerHTML =
      '<div class="section-title"><h2>' + L('고객 체크 기록', 'Client check records') + '</h2></div>' +
      '<p class="rec-help">' + L('내가 저장한 결과와 고객님이 보낸 결과가 고객별로 모여요. 두 번의 결과를 나란히 놓고 비교할 수 있고, 나만 볼 수 있어요.',
        'Results you saved and results clients sent you are grouped by client, so you can compare two visits side by side. Only you can see them.') + '</p>' +
      '<div class="admin-card rcv-card"></div>' +
      '<div class="rec-tabs" role="tablist">' + Object.keys(TOOLS).map(function (k) {
        var c = rows.filter(function (r) { return r.tool === k; }).length;
        return '<a role="tab" class="rec-tab' + (k === tab ? ' is-active' : '') + '" href="' + href({ tool: k }) + '" aria-selected="' + (k === tab) + '">' +
          esc(L(TOOLS[k].ko, TOOLS[k].en)) + ' <em>' + c + '</em></a>';
      }).join('') + '</div>' +
      '<input class="rec-search" type="search" placeholder="' + esc(L('고객 이름으로 찾기', 'Search by client name')) + '">' +
      '<div class="admin-card rec-list"></div>';
    var list = container.querySelector('.rec-list');
    renderReceiverCard(container.querySelector('.rcv-card'));
    function draw() {
      var groups = {}, order = [];
      rows.filter(function (r) { return r.tool === tab; }).forEach(function (r) {
        var k = clientKey(r.client_name);
        if (!groups[k]) { groups[k] = []; order.push(k); }
        groups[k].push(r);
      });
      var keys = order.filter(function (k) { return !q || (k !== '_' && k.indexOf(clientKey(q)) !== -1); });
      if (!keys.length) {
        list.innerHTML = '<p class="admin-empty">' + (q ? L('찾는 고객이 없어요.', 'No matching client.') :
          L('아직 고객 체크 기록이 없어요.', 'No client check records yet.') + '<br><a href="#/' + tab + '">' + esc(L(TOOLS[tab].ko, TOOLS[tab].en)) + L(' 하러 가기', ' — start now') + '</a>') + '</p>';
        return;
      }
      list.innerHTML = keys.map(function (k) {
        var g = groups[k].slice().sort(function (a, b) { return sortKey(b) < sortKey(a) ? -1 : 1; });
        var name = g[0].client_name || L('이름 없음', 'No name');
        return '<a class="rec-client" href="' + href({ tool: tab, client: k }) + '">' +
          '<span class="rec-client-main"><strong>' + esc(name) + (g[0].source === 'customer' ? ' <span class="rec-badge is-cust">' + L('고객이 보냄', 'From client') + '</span>' : '') + '</strong>' +
          '<span class="rec-saved">' + L('최근 ', 'Latest ') + esc(when(g[0])) + (g.length > 1 ? L(' · 처음 ', ' · First ') + esc(when(g[g.length - 1])) : '') + '</span></span>' +
          '<span class="rec-count">' + g.length + L('회', '×') + ' ›</span></a>';
      }).join('');
    }
    container.querySelector('.rec-search').addEventListener('input', function (e) { q = e.target.value.trim(); draw(); });
    draw();
  }

  // 2) 고객 한 명의 기록 (시간 순) — 두 개를 골라 비교
  function renderClient(container, rows, tab, key) {
    var list = rows.filter(function (r) { return r.tool === tab && clientKey(r.client_name) === key; })
      .sort(function (a, b) { return sortKey(b) < sortKey(a) ? -1 : 1; });
    if (!list.length) { window.location.hash = href({ tool: tab }); return; }
    var name = list[0].client_name || L('이름 없음', 'No name');
    var picked = list.length >= 2 ? [list[1].id, list[0].id] : [];
    container.innerHTML =
      '<a class="rec-back" href="' + href({ tool: tab }) + '">‹ ' + L('고객 목록', 'All clients') + '</a>' +
      '<div class="section-title"><h2>' + esc(name) + ' <small>' + esc(L(TOOLS[tab].ko, TOOLS[tab].en)) + '</small></h2></div>' +
      (list.length >= 2 ? '<p class="rec-help">' + L('비교할 결과 두 개를 고르세요. 처음에는 가장 최근 두 번이 골라져 있어요.', 'Pick two results to compare. The latest two are selected first.') + '</p>' +
        '<button type="button" class="rec-cmp-btn"><span class="rec-cmp-ic" aria-hidden="true">⇄</span>' + L('과거 vs 최근 비교하기', 'Compare earlier vs latest') + '</button>'
        : '<p class="rec-help">' + L('결과가 두 번 이상 쌓이면 비교할 수 있어요. 다음 관리 때 같은 이름으로 저장해 주세요.', 'Save this client again next visit (same name) to compare.') + '</p>') +
      '<div class="admin-card rec-list rec-timeline"></div>';
    var box = container.querySelector('.rec-timeline');
    function draw() {
      box.innerHTML = list.map(function (r, i) {
        var on = picked.indexOf(r.id) !== -1, s = summary(r);
        return '<div class="rec-row' + (on ? ' is-picked' : '') + '" data-id="' + esc(r.id) + '">' +
          (list.length >= 2 ? '<label class="rec-pick"><input type="checkbox"' + (on ? ' checked' : '') + ' aria-label="' + esc(L('비교에 넣기', 'Select to compare')) + '"></label>' : '') +
          '<div class="rec-main"><strong>' + esc(when(r)) + '</strong>' + (i === 0 ? '<span class="rec-badge">' + L('최근', 'Latest') + '</span>' : '') +
            (r.source === 'customer' ? '<span class="rec-badge is-cust">' + L('고객이 보냄', 'From client') + '</span>' : '') +
            (s ? '<span class="rec-sum">' + esc(s) + '</span>' : '') +
            '<span class="rec-saved">' + L('저장 ', 'Saved ') + fmtSaved(r.updated_at || r.created_at) + '</span></div>' +
          '<div class="rec-actions">' +
            '<button type="button" class="admin-btn" data-act="open">' + L('열기', 'Open') + '</button>' +
            '<button type="button" class="admin-btn admin-btn--reject" data-act="delete">' + L('삭제', 'Delete') + '</button>' +
          '</div></div>';
      }).join('');
      var b = container.querySelector('.rec-cmp-btn');
      if (b) b.disabled = picked.length !== 2;
    }
    box.addEventListener('change', function (e) {
      if (!e.target.matches('input[type=checkbox]')) return;
      var id = e.target.closest('.rec-row').getAttribute('data-id');
      if (e.target.checked) { picked.push(id); if (picked.length > 2) picked.shift(); }
      else picked = picked.filter(function (x) { return x !== id; });
      draw();
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var id = b.closest('.rec-row').getAttribute('data-id');
      var row = list.filter(function (r) { return r.id === id; })[0];
      if (b.getAttribute('data-act') === 'open') openSaved(row);
      else deleteRow(id, function () {
        list = list.filter(function (r) { return r.id !== id; });
        picked = picked.filter(function (x) { return x !== id; });
        if (!list.length) { window.location.hash = href({ tool: tab }); return; }
        draw();
      });
    });
    var cb = container.querySelector('.rec-cmp-btn');
    if (cb) cb.addEventListener('click', function () {
      if (picked.length !== 2) return;
      window.location.hash = href({ tool: tab, client: key, cmp: picked.join(',') });
    });
    draw();
  }

  // 3) 비교 화면 — 왼쪽 과거, 오른쪽 최근
  function renderCompare(container, rows, tab, qp) {
    var ids = String(qp.cmp).split(',');
    var two = rows.filter(function (r) { return ids.indexOf(r.id) !== -1 && r.tool === tab; })
      .sort(function (a, b) { return sortKey(a) < sortKey(b) ? -1 : 1; });
    if (two.length !== 2) { window.location.hash = href({ tool: tab, client: qp.client || '' }); return; }
    var a = two[0], b = two[1];
    var name = b.client_name || a.client_name || L('이름 없음', 'No name');
    var recCmp = tab === 'ear-check' ? ecRecCompare(a, b) : (tab === 'body-check' ? ecRecCompare(a, b, bcRec) : null);
    var changes = tab === 'ear-check' ? compareEarCheck(a, b) : (tab === 'body-check' ? compareBodyCheck(a, b) : compareEarReading(a, b));
    container.innerHTML =
      '<a class="rec-back" href="' + href({ tool: tab, client: qp.client || clientKey(name) }) + '">‹ ' + esc(name) + L(' 기록', ' records') + '</a>' +
      '<div class="section-title"><h2>' + esc(name) + ' ' + L('비교', 'comparison') + ' <small>' + esc(when(a)) + ' → ' + esc(when(b)) + '</small></h2></div>' +
      '<a class="cmp-jump" href="#cmp-result">' + L('결론 바로 보기 ↓', 'Jump to conclusion ↓') + '</a>' +
      '<div class="cmp-wrap">' +
        '<section class="cmp-block">' +
          '<h3 class="cmp-h"><span class="cmp-num">1</span>' + L('두 결과 나란히 보기', 'Side by side') + '</h3>' +
          '<div class="cmp-switch" role="tablist">' +
            '<button type="button" class="rec-tab is-active" data-side="a">' + L('과거 ', 'Earlier ') + esc(when(a)) + '</button>' +
            '<button type="button" class="rec-tab" data-side="b">' + L('최근 ', 'Latest ') + esc(when(b)) + '</button></div>' +
          '<div class="cmp-sides show-a">' +
            '<section class="cmp-side cmp-side-a"><p class="cmp-side-label">' + L('과거', 'Earlier') + ' · ' + esc(when(a)) + '</p><div class="cmp-slot"></div></section>' +
            '<section class="cmp-side cmp-side-b"><p class="cmp-side-label is-b">' + L('최근', 'Latest') + ' · ' + esc(when(b)) + '</p><div class="cmp-slot"></div></section>' +
          '</div>' +
        '</section>' +
        (tab === 'ear-check' ? '<section class="cmp-block"><h3 class="cmp-h"><span class="cmp-num">2</span>' + L('영역별로 이렇게 달라졌어요', 'How each area changed') + '</h3>' +
          '<div class="admin-card cmp-table-box">' + ecTable(a, b) + '</div></section>' +
          '<section class="cmp-block"><h3 class="cmp-h"><span class="cmp-num">3</span>' + L('추천 혈자리', 'Recommended points') + '</h3>' + recCmp.sides + '</section>' : '') +
        (tab === 'body-check' ? '<section class="cmp-block"><h3 class="cmp-h"><span class="cmp-num">2</span>' + L('추천 혈자리', 'Recommended points') + '</h3>' + recCmp.sides + '</section>' : '') +
        '<section class="cmp-block" id="cmp-result"><h3 class="cmp-h"><span class="cmp-num">' + (tab === 'ear-check' ? 4 : (tab === 'body-check' ? 3 : 2)) + '</span>' + L('그래서 결론은', 'So, in conclusion') + '</h3>' +
          '<div class="admin-card cmp-summary">' + changeHtml(changes) + (recCmp ? recCmp.fin : '') + '</div></section>' +
      '</div>';
    var jump = container.querySelector('.cmp-jump');
    jump.addEventListener('click', function (e) {
      e.preventDefault();
      var t = container.querySelector('#cmp-result');
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var sides = container.querySelector('.cmp-sides');
    container.querySelector('.cmp-switch').addEventListener('click', function (e) {
      var t = e.target.closest('[data-side]');
      if (!t) return;
      sides.className = 'cmp-sides show-' + t.getAttribute('data-side');
      container.querySelectorAll('.cmp-switch .rec-tab').forEach(function (x) { x.classList.toggle('is-active', x === t); });
    });
    var slots = container.querySelectorAll('.cmp-slot');
    if (tab === 'body-check') {
      slots[0].innerHTML = bodyCard(a);
      slots[1].innerHTML = bodyCard(b);
      return;
    }
    if (tab === 'ear-reading') {
      slots[0].innerHTML = readingCard(a, L('과거', 'Earlier'));
      slots[1].innerHTML = readingCard(b, L('최근', 'Latest'));
      return;
    }
    // 셀프 컨디션 체크: 결과지 두 장을 그대로 띄운다 (result.html?slot=a|b)
    try {
      sessionStorage.setItem('earCheckResult_a', JSON.stringify(a.data || {}));
      sessionStorage.setItem('earCheckResult_b', JSON.stringify(b.data || {}));
    } catch (e) {}
    var frames = [];
    ['a', 'b'].forEach(function (s, i) {
      var f = document.createElement('iframe');
      f.className = 'cmp-frame';
      f.title = L('결과지 ', 'Result ') + (i ? when(b) : when(a));
      f.src = '/ear-check/result.html?slot=' + s;
      slots[i].appendChild(f);
      frames.push(f);
    });
    var onMsg = function (e) {
      if (!container.isConnected) { window.removeEventListener('message', onMsg); return; }
      if (e.origin !== window.location.origin || !e.data || e.data.source !== '730skin-check-embed') return;
      frames.forEach(function (f) { if (f.contentWindow === e.source && e.data.height > 0) f.style.height = e.data.height + 'px'; });
    };
    window.addEventListener('message', onMsg);
  }

  return { save: save, canSave: canSave, openLogin: openLogin, renderPage: renderPage, clientNames: clientNames,
    // 결과지의 추천 혈자리는 승인된 원장님(로그인)에게만 보여 준다. 고객 화면에는 나오지 않는다
    recFor: function (tool, data) { if (canSave() !== 'ok') return null; return tool === 'body-check' ? bcRec(data) : ecRec(data); },
    _compareEarCheck: compareEarCheck, _compareEarReading: compareEarReading };
})();
