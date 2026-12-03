// 개인정보 처리방침 (2026-11-30 초안)
// 아래 INFO 값만 바꾸면 본문 곳곳에 들어간다.
// 법적 문서라 공개 전에 전문가에게 한 번 확인받는 것을 권한다.
window.PrivacyPolicy = (function () {
  var INFO = {
    operator: '730스킨',
    ceo: '문수지',
    address: '대구광역시 북구 중앙대로 513, 오페라클래시아 3차 205호',
    officer: '문수지',
    contact: 'msj4211@naver.com',
    supabaseRegion: '대한민국 (서울)',
    supabaseRegionEn: 'Korea (Seoul)',
    effective: '2026년 12월 1일',
    effectiveEn: 'December 1, 2026'
  };

  function fill(html) {
    return html.replace(/\{(\w+)\}/g, function (m, k) { return INFO[k] !== undefined ? INFO[k] : m; });
  }

  var KO = '' +
    '<p class="pp-lead">{operator}(이하 "운영자")는 730스킨이어테라피 웹사이트(730skineartherapy.com)를 이용하는 분의 개인정보를 소중히 다루며, 「개인정보 보호법」 제30조에 따라 다음과 같이 개인정보 처리방침을 정해 공개합니다.</p>' +

    '<h3>1. 개인정보를 처리하는 목적</h3>' +
    '<ul>' +
    '<li>회원 가입과 관리: 본인 확인, 교육생 승인, 회원 전용 메뉴(이어포인트, 이어 리딩 가이드, 교육 영상, 자료실 등) 제공</li>' +
    '<li>세미나·팀 신청 처리: 신청 확인, 일정 안내, 연락</li>' +
    '<li>파트너 전용몰 주문 처리: 주문 확인, 입금 확인, 배송</li>' +
    '<li>교육 운영: 교육 영상·자료를 볼 수 있는 회원 지정, 시청·열람 확인</li>' +
    '<li>서비스 개선: 방문 통계 확인, 오류 확인</li>' +
    '<li>마케팅 정보 안내: 동의한 분에게만 새 교육·행사 소식 안내</li>' +
    '</ul>' +

    '<h3>2. 처리하는 개인정보 항목과 보유 기간</h3>' +
    '<table class="pp-table"><thead><tr><th>구분</th><th>항목</th><th>보유 기간</th></tr></thead><tbody>' +
    '<tr><td>회원 가입 (필수)</td><td>이메일, 비밀번호(암호화 저장), 이름, 연락처</td><td rowspan="2">회원 탈퇴 시까지</td></tr>' +
    '<tr><td>회원 가입 (선택)</td><td>샵 상호명, 별명, 마케팅 정보 수신 동의 여부</td></tr>' +
    '<tr><td>세미나 신청</td><td>이름, 연락처, 신청 구분, 신청 목적</td><td>세미나 종료 후 3개월</td></tr>' +
    '<tr><td>팀 신청</td><td>이름, 연락처, 구분, 샵 상호명, 활동 지역, 인스타그램, 경험, 작성 내용</td><td>신청일로부터 1년 (요청하면 바로 삭제)</td></tr>' +
    '<tr><td>파트너 전용몰 주문</td><td>받는 분 이름, 연락처, 주소, 입금자명, 요청 사항, 주문 내역</td><td>5년 (전자상거래 관련 법령에 따른 계약·결제·공급 기록)</td></tr>' +
    '<tr><td>고객 다이어리 (원장님 계정)</td><td>원장님이 입력한 고객 이름(또는 별칭), 메모, 다이어리 기록</td><td>원장님이 지우거나 탈퇴할 때까지</td></tr>' +
    '<tr><td>도구 결과 저장 (원장님 계정)</td><td>원장님이 셀프 컨디션 체크·이어 리딩 가이드에서 저장한 고객 이름, 날짜, 체크 내용과 결과, 메모. 고객이 셀프 컨디션 체크에서 담당 원장님을 고르고 동의한 경우 그 고객의 이름·나이·상담 날짜·체크 결과가 해당 원장님에게만 전달·저장됩니다</td><td>원장님이 지우거나 탈퇴할 때까지</td></tr>' +
    '<tr><td>교육 이용 기록</td><td>교육 영상 시청 위치, 자료 열람·내려받기 일시</td><td>해당 영상·자료를 지우거나 회원 탈퇴 시까지</td></tr>' +
    '<tr><td>회원 방문 기록</td><td>로그인한 회원이 본 페이지와 일시</td><td>1년</td></tr>' +
    '<tr><td>사이트 방문 통계</td><td>브라우저마다 만드는 무작위 번호, 본 페이지와 일시 (이름·이메일 없음)</td><td>400일</td></tr>' +
    '<tr><td>자동 수집</td><td>접속 기기·브라우저 정보, 접속 기록, 쿠키 (구글 애널리틱스)</td><td>구글 애널리틱스 보관 설정 기간</td></tr>' +
    '</tbody></table>' +
    '<p class="pp-note">PMS 다이어리, 트러블 다이어리, 셀프 컨디션 체크, 관리 동의서에 적은 내용은 이용자의 기기(브라우저)에만 저장되고 운영자 서버로 보내지 않습니다. 단, 원장님이 로그인해 고객 기록으로 저장한 다이어리는 위 "고객 다이어리" 항목에, 저장한 셀프 컨디션 체크 결과는 위 "도구 결과 저장" 항목에 따릅니다.</p>' +

    '<h3>3. 개인정보의 파기</h3>' +
    '<p>보유 기간이 지나거나 처리 목적을 이루면 지체 없이 파기합니다. 전자 파일은 다시 살릴 수 없는 방법으로 지우고, 종이 문서는 분쇄하거나 태웁니다. 법령에 따라 보관해야 하는 정보는 다른 정보와 분리해 그 기간 동안만 보관합니다.</p>' +

    '<h3>4. 개인정보의 제3자 제공</h3>' +
    '<p>운영자는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 이용자가 따로 동의했거나 법률에 특별한 규정이 있는 경우에는 예외로 합니다.</p>' +

    '<h3>5. 개인정보 처리 위탁과 국외 이전</h3>' +
    '<p>원활한 서비스를 위해 아래 업체에 개인정보 처리 업무를 맡기고 있습니다. 회원 정보와 신청·주문 정보는 서울에 있는 서버에 저장되고, 메일 발송·방문 통계·사이트 호스팅을 맡은 업체는 서버가 국외(미국)에 있어 해당 항목이 국외로 이전됩니다. 이전은 서비스 이용 시 인터넷망을 통해 이루어지며, 보유 기간은 위 2번과 같거나 위탁 계약이 끝날 때까지입니다.</p>' +
    '<table class="pp-table"><thead><tr><th>맡긴 곳</th><th>맡긴 업무</th><th>이전되는 항목</th><th>서버 국가</th></tr></thead><tbody>' +
    '<tr><td>Supabase Inc.</td><td>회원 로그인, 데이터·파일 보관</td><td>위 2번의 서버 저장 항목</td><td>{supabaseRegion}</td></tr>' +
    '<tr><td>Resend, Inc.</td><td>회원 가입·비밀번호 재설정 메일 발송</td><td>이메일 주소</td><td>미국</td></tr>' +
    '<tr><td>Google LLC</td><td>방문 통계 (구글 애널리틱스)</td><td>접속 기기·브라우저 정보, 접속 기록, 쿠키</td><td>미국</td></tr>' +
    '<tr><td>GitHub, Inc.</td><td>웹사이트 호스팅</td><td>접속 기록(IP 주소 등)</td><td>미국</td></tr>' +
    '</tbody></table>' +
    '<p class="pp-note">국외 이전을 원하지 않으면 회원 가입을 하지 않거나 탈퇴할 수 있고, 방문 통계는 아래 7번 방법으로 거부할 수 있습니다. 다만 이 경우 회원 전용 서비스를 이용하기 어렵습니다.</p>' +

    '<h3>6. 이용자의 권리와 행사 방법</h3>' +
    '<p>이용자는 언제든지 자신의 개인정보를 열람·정정·삭제하거나 처리 정지를 요구할 수 있고, 동의를 철회할 수 있습니다. 마이페이지에서 직접 고치거나, 아래 10번 연락처로 요청하면 지체 없이 처리합니다. 법정대리인이나 위임받은 분을 통해서도 요청할 수 있습니다.</p>' +

    '<h3>7. 자동으로 수집하는 장치와 거부 방법</h3>' +
    '<p>방문 통계를 위해 쿠키(구글 애널리틱스)와 브라우저 저장소(무작위 방문자 번호)를 씁니다. 브라우저 설정에서 쿠키와 사이트 데이터를 막거나 지울 수 있습니다. 막아도 사이트는 이용할 수 있지만 로그인 유지 등 일부 기능이 제대로 되지 않을 수 있습니다.</p>' +

    '<h3>8. 안전성 확보 조치</h3>' +
    '<ul>' +
    '<li>모든 접속은 암호화(HTTPS)해 주고받습니다</li>' +
    '<li>비밀번호는 복원할 수 없게 암호화해 저장합니다</li>' +
    '<li>개인정보는 관리자로 지정된 사람만 볼 수 있게 접근 권한을 나누어 관리합니다</li>' +
    '<li>교육 영상·자료는 지정된 회원만 짧은 시간 동안 쓸 수 있는 주소로만 열립니다</li>' +
    '</ul>' +

    '<h3>9. 만 14세 미만 아동</h3>' +
    '<p>이 사이트는 피부·이어테라피 전문가와 성인 고객을 위한 서비스로, 만 14세 미만 아동의 회원 가입을 받지 않습니다.</p>' +

    '<h3>10. 개인정보 보호책임자</h3>' +
    '<table class="pp-table pp-table--kv"><tbody>' +
    '<tr><th>운영자</th><td>{operator} (대표 {ceo})</td></tr>' +
    '<tr><th>주소</th><td>{address}</td></tr>' +
    '<tr><th>개인정보 보호책임자</th><td>{officer}</td></tr>' +
    '<tr><th>연락처</th><td>{contact}</td></tr>' +
    '</tbody></table>' +

    '<h3>11. 권익 침해 구제 방법</h3>' +
    '<p>개인정보 침해에 대한 상담이나 신고는 아래 기관에도 할 수 있습니다.</p>' +
    '<ul>' +
    '<li>개인정보침해신고센터: privacy.kisa.or.kr · 국번 없이 118</li>' +
    '<li>개인정보분쟁조정위원회: www.kopico.go.kr · 1833-6972</li>' +
    '<li>대검찰청: www.spo.go.kr · 국번 없이 1301</li>' +
    '<li>경찰청: ecrm.police.go.kr · 국번 없이 182</li>' +
    '</ul>' +

    '<h3>12. 처리방침의 변경</h3>' +
    '<p>이 처리방침은 {effective}부터 적용됩니다. 내용이 바뀌면 시행 7일 전에 이 페이지로 알립니다.</p>';

  var EN = '' +
    '<p class="pp-lead">730 Skin (the "Operator") values the personal information of everyone who uses the 730 Skin Ear Therapy website (730skineartherapy.com) and publishes this Privacy Policy under Article 30 of the Korean Personal Information Protection Act.</p>' +

    '<h3>1. Why we process personal information</h3>' +
    '<ul>' +
    '<li>Membership: identity check, member approval, and member-only menus (ear points, Ear Reading Guide, training videos, resources and more)</li>' +
    '<li>Seminar and team applications: confirming applications, schedules and contacting you</li>' +
    '<li>Partner shop orders: order and payment confirmation and delivery</li>' +
    '<li>Training: choosing which members can view each video or file, and checking views</li>' +
    '<li>Improving the service: visit statistics and error checks</li>' +
    '<li>Marketing: news about new trainings and events, only for those who agreed</li>' +
    '</ul>' +

    '<h3>2. What we collect and how long we keep it</h3>' +
    '<table class="pp-table"><thead><tr><th>Purpose</th><th>Items</th><th>Kept for</th></tr></thead><tbody>' +
    '<tr><td>Sign-up (required)</td><td>Email, password (stored encrypted), name, phone</td><td rowspan="2">Until you close your account</td></tr>' +
    '<tr><td>Sign-up (optional)</td><td>Shop name, nickname, marketing consent</td></tr>' +
    '<tr><td>Seminar application</td><td>Name, phone, applicant type, purpose</td><td>3 months after the seminar</td></tr>' +
    '<tr><td>Team application</td><td>Name, phone, type, shop name, area, Instagram, experience, your answers</td><td>1 year from application (deleted right away on request)</td></tr>' +
    '<tr><td>Partner shop order</td><td>Recipient name, phone, address, depositor name, requests, order details</td><td>5 years (contract, payment and delivery records under e-commerce law)</td></tr>' +
    '<tr><td>Client diary (shop owner account)</td><td>Client names (or nicknames), notes and diary entries entered by the shop owner</td><td>Until the shop owner deletes them or closes the account</td></tr>' +
    '<tr><td>Saved tool results (shop owner account)</td><td>Client name, date, answers, results and notes that a shop owner saves from the Self Condition Check or Ear Reading Guide. When a client picks their therapist in the Self Condition Check and agrees, the client’s name, age, consultation date and results are sent to and stored for that therapist only</td><td>Until the shop owner deletes them or closes the account</td></tr>' +
    '<tr><td>Training activity</td><td>Video watch position, file open and download times</td><td>Until the video or file is deleted or you close your account</td></tr>' +
    '<tr><td>Member visit log</td><td>Pages viewed by logged-in members and when</td><td>1 year</td></tr>' +
    '<tr><td>Site visit statistics</td><td>A random number per browser, pages viewed and when (no name or email)</td><td>400 days</td></tr>' +
    '<tr><td>Collected automatically</td><td>Device and browser information, access logs, cookies (Google Analytics)</td><td>Per the Google Analytics retention setting</td></tr>' +
    '</tbody></table>' +
    '<p class="pp-note">What you enter in the PMS Diary, Trouble Diary, Self Condition Check and Care Consent Form is stored only on your device (browser) and is not sent to our servers. Diaries that a shop owner saves to their account as client records follow the "Client diary" row above, and saved Self Condition Check results follow the "Saved tool results" row.</p>' +

    '<h3>3. Deletion</h3>' +
    '<p>When the retention period ends or the purpose is fulfilled, we delete the information without delay. Electronic files are deleted so they cannot be recovered, and paper documents are shredded or burned. Information we must keep by law is stored separately and only for the required period.</p>' +

    '<h3>4. Sharing with third parties</h3>' +
    '<p>We do not share your personal information with third parties, unless you separately agree or the law specifically requires it.</p>' +

    '<h3>5. Outsourcing and transfers abroad</h3>' +
    '<p>We use the companies below to run the service. Member, application and order data are stored on servers in Seoul. The companies handling email, visit statistics and website hosting have servers in the USA, so those items are transferred abroad over the internet when you use the service, and kept for the periods in section 2 or until the contract ends.</p>' +
    '<table class="pp-table"><thead><tr><th>Company</th><th>Task</th><th>Items transferred</th><th>Server country</th></tr></thead><tbody>' +
    '<tr><td>Supabase Inc.</td><td>Login, data and file storage</td><td>Server-stored items in section 2</td><td>{supabaseRegionEn}</td></tr>' +
    '<tr><td>Resend, Inc.</td><td>Sign-up and password reset emails</td><td>Email address</td><td>USA</td></tr>' +
    '<tr><td>Google LLC</td><td>Visit statistics (Google Analytics)</td><td>Device and browser information, access logs, cookies</td><td>USA</td></tr>' +
    '<tr><td>GitHub, Inc.</td><td>Website hosting</td><td>Access logs (such as IP address)</td><td>USA</td></tr>' +
    '</tbody></table>' +
    '<p class="pp-note">If you do not want your information transferred abroad, you can choose not to sign up or close your account, and you can refuse visit statistics as described in section 7. Member-only services may then be unavailable.</p>' +

    '<h3>6. Your rights</h3>' +
    '<p>You may ask at any time to view, correct or delete your personal information, to stop processing, or to withdraw consent. You can edit it on My page or contact us (section 10), and we will act without delay. A legal representative or someone you authorize may also make the request.</p>' +

    '<h3>7. Cookies and how to refuse them</h3>' +
    '<p>We use cookies (Google Analytics) and browser storage (a random visitor number) for visit statistics. You can block or delete cookies and site data in your browser settings. The site still works, but some features such as staying logged in may not.</p>' +

    '<h3>8. Security measures</h3>' +
    '<ul>' +
    '<li>All connections are encrypted (HTTPS)</li>' +
    '<li>Passwords are stored with one-way encryption</li>' +
    '<li>Only designated admins can access personal information</li>' +
    '<li>Training videos and files open only for chosen members through short-lived links</li>' +
    '</ul>' +

    '<h3>9. Children under 14</h3>' +
    '<p>This site is for skin care and ear therapy professionals and adult clients. We do not accept sign-ups from children under 14.</p>' +

    '<h3>10. Privacy officer</h3>' +
    '<table class="pp-table pp-table--kv"><tbody>' +
    '<tr><th>Operator</th><td>730 Skin (CEO Moon Suji)</td></tr>' +
    '<tr><th>Address</th><td>Room 205, Opera Classia 3rd, 513 Jungang-daero, Buk-gu, Daegu, Korea</td></tr>' +
    '<tr><th>Privacy officer</th><td>Moon Suji</td></tr>' +
    '<tr><th>Contact</th><td>{contact}</td></tr>' +
    '</tbody></table>' +

    '<h3>11. Getting help</h3>' +
    '<p>You can also contact these Korean agencies about privacy concerns.</p>' +
    '<ul>' +
    '<li>Personal Information Infringement Report Center: privacy.kisa.or.kr · 118</li>' +
    '<li>Personal Information Dispute Mediation Committee: www.kopico.go.kr · 1833-6972</li>' +
    '<li>Supreme Prosecutors\' Office: www.spo.go.kr · 1301</li>' +
    '<li>Korean National Police Agency: ecrm.police.go.kr · 182</li>' +
    '</ul>' +

    '<h3>12. Changes</h3>' +
    '<p>This policy takes effect on {effectiveEn}. We will post any changes on this page 7 days before they take effect.</p>';

  function render(container) {
    var en = window.currentLanguage === 'en';
    container.innerHTML =
      '<section class="page-section pp-page" data-no-auto-translate>' +
      '<p class="cert-kicker">730 SKIN EAR THERAPY</p>' +
      '<h2 class="pp-title">' + (en ? 'Privacy Policy' : '개인정보 처리방침') + '</h2>' +
      '<div class="pp-body">' + fill(en ? EN : KO) + '</div>' +
      '</section>';
  }

  return { render: render, info: INFO };
})();
