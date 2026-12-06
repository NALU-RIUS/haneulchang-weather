/* 하늘창 — 오늘의 패션
 * 날씨(체감온도·바람·습도·비)로 남성/여성 코디를 고르고, SVG 일러스트로 그립니다.
 * 기본 모델: 흰 반팔 티 + 청바지 + 흰 스니커즈 (첨부 모델 사진 참고)
 */
'use strict';

const SKIN = '#F1C7A5';
const SKIN_SH = '#E2AE8A';

// ── 날씨 → 코디 고르기 ─────────────────────────────────────
// w: { feel, temp, wind, reh, pop, rain }
function pickLook(w, gender) {
  const t = w.feel ?? w.temp ?? 15;
  const windy = w.wind >= 5;
  const wet = w.rain || w.pop >= 60;
  const m = gender === 'm';
  let L;
  if (t >= 28) {
    L = m
      ? { band: '무더위', top: { k: 'tee', c: '#F4F1EA', name: '린넨 반팔 셔츠' }, bottom: { k: 'shorts', c: '#C9B48F', name: '면 반바지' }, shoes: { k: 'sandal', c: '#6B4A33', name: '샌들' }, hat: { k: 'cap', c: '#1D6AC9' }, glasses: true }
      : { band: '무더위', top: { k: 'sleeveless', c: '#FAFBFD', name: '민소매 블라우스' }, bottom: { k: 'skirt', c: '#9CC3E6', name: '린넨 스커트' }, shoes: { k: 'sandal', c: '#C08A5B', name: '샌들' }, hat: { k: 'bucket', c: '#EDE3CF' }, glasses: true };
  } else if (t >= 23) {
    L = m
      ? { band: '더움', top: { k: 'tee', c: '#FAFBFD', name: '흰 반팔 티' }, bottom: { k: 'pants', c: '#D8C7A6', name: '베이지 면바지' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } }
      : { band: '더움', top: { k: 'tee', c: '#FAFBFD', name: '흰 반팔 티' }, bottom: { k: 'pants', c: '#A9C8E8', name: '연청 와이드 팬츠' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } };
  } else if (t >= 17) {
    L = m
      ? { band: '선선', top: { k: 'long', c: '#8FB3D9', name: '옥스포드 긴팔 셔츠' }, bottom: { k: 'pants', c: '#2F4F7F', name: '청바지' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } }
      : { band: '선선', top: { k: 'long', c: '#F3E6D3', name: '얇은 니트' }, bottom: { k: 'pants', c: '#8DB4DA', name: '연청 청바지' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } };
  } else if (t >= 12) {
    L = m
      ? { band: '쌀쌀', top: { k: 'tee', c: '#FAFBFD', name: '흰 티' }, outer: { k: 'jacket', c: '#4F6D3A', name: '야상 자켓' }, bottom: { k: 'pants', c: '#2F4F7F', name: '청바지' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } }
      : { band: '쌀쌀', top: { k: 'tee', c: '#FAFBFD', name: '흰 티' }, outer: { k: 'cardigan', c: '#C99A6B', name: '카멜 가디건' }, bottom: { k: 'pants', c: '#8DB4DA', name: '연청 청바지' }, shoes: { k: 'sneaker', c: '#FAFBFD', name: '흰 스니커즈' } };
  } else if (t >= 5) {
    L = m
      ? { band: '추움', top: { k: 'knit', c: '#D9CFC1', name: '울 니트' }, outer: { k: 'coat', c: '#3B3F4A', name: '차콜 울 코트' }, bottom: { k: 'pants', c: '#2B2F38', name: '울 슬랙스' }, shoes: { k: 'boot', c: '#4A3426', name: '첼시 부츠' } }
      : { band: '추움', top: { k: 'knit', c: '#F1E7DA', name: '크림 니트' }, outer: { k: 'coat', c: '#B88B5E', name: '카멜 롱코트' }, bottom: { k: 'pants', c: '#4B6C93', name: '청바지' }, shoes: { k: 'boot', c: '#3A2A20', name: '앵클 부츠' } };
  } else {
    L = m
      ? { band: '한파', top: { k: 'knit', c: '#8A2E3B', name: '터틀넥 니트' }, outer: { k: 'padding', c: '#1F2937', name: '롱패딩' }, bottom: { k: 'pants', c: '#2B2F38', name: '기모 슬랙스' }, shoes: { k: 'boot', c: '#2A211B', name: '방한 부츠' }, hat: { k: 'beanie', c: '#9CA3AF' }, scarf: '#B91C1C', gloves: true }
      : { band: '한파', top: { k: 'knit', c: '#F1E7DA', name: '터틀넥 니트' }, outer: { k: 'padding', c: '#F4F1EA', name: '화이트 롱패딩' }, bottom: { k: 'pants', c: '#3B4A63', name: '기모 청바지' }, shoes: { k: 'boot', c: '#6B4A33', name: '양털 부츠' }, hat: { k: 'beanie', c: '#E8D9C4' }, scarf: '#8A5A44', gloves: true };
  }
  const tips = [];
  // 비: 쌀쌀·선선한 날은 트렌치코트로 바꾸고 우산, 추운 날은 방수 부츠
  if (wet) {
    L.umbrella = m ? '#14213D' : '#E25D6A';
    if (t >= 12 && t < 23) L.outer = { k: 'trench', c: '#C7A97A', name: '트렌치코트 (생활방수)' };
    if (L.shoes.k === 'sneaker') L.shoes = { k: 'boot', c: m ? '#3A2A20' : '#6B4A33', name: '방수 부츠' };
    tips.push('☔ 비 소식 — 우산과 물이 덜 스미는 신발을 챙기세요');
  }
  // 바람: 쌀쌀한 날 이하엔 머플러
  if (windy && t < 17) {
    L.scarf = L.scarf || (m ? '#9A3B2E' : '#D9A441');
    tips.push(`🌬️ 바람 ${w.wind}m/s — 목을 감싸는 머플러로 체감온도를 지키세요`);
  } else if (windy) tips.push(`🌬️ 바람 ${w.wind}m/s — 가벼운 바람막이가 있으면 좋아요`);
  // 습도
  if (w.reh >= 80 && t >= 23) tips.push('💧 습도가 높아요 — 린넨·면처럼 통기성 좋은 소재를 고르세요');
  else if (w.reh >= 80) tips.push('💧 습해요 — 물 빠짐이 빠른 겉옷이 좋아요');
  else if (w.reh != null && w.reh <= 35) tips.push('🔥 건조해요 — 정전기 적은 면 소재와 보습제를 챙기세요');
  if (t >= 28) tips.push('😎 햇볕이 강해요 — 모자와 선글라스로 열기를 피하세요');
  if (t < 5) tips.push('🧤 장갑과 비니로 손끝·귀까지 따뜻하게');

  const items = [L.outer?.name, L.top.name, L.bottom.name, L.shoes.name,
    L.scarf ? '머플러' : null, L.hat ? { cap: '볼캡', bucket: '버킷햇', beanie: '비니' }[L.hat.k] : null,
    L.glasses ? '선글라스' : null, L.gloves ? '장갑' : null, L.umbrella ? '우산' : null].filter(Boolean);
  return { ...L, items, tips };
}

// ── SVG 그리기 ────────────────────────────────────────────
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function fashionSVG(gender, L, label) {
  const m = gender === 'm';
  const sh = m ? 34 : 30, wa = m ? 26 : 22, hip = m ? 28 : 27;
  const cx = 100;
  const shoulderY = 98;
  const sL = [cx - sh, shoulderY], sR = [cx + sh, shoulderY];
  const eL = [cx - sh - 6, 152], eR = [cx + sh + 6, 152];
  const hL = [cx - sh - 10, 206], hR = [cx + sh + 10, 206];
  const arm = (s, e, h, color, w, cut) => {
    // cut: 0~1 팔 길이 비율 (소매 길이)
    if (cut <= 0) return '';
    let pts;
    if (cut <= 0.5) { const k = cut / 0.5; pts = [s, [s[0] + (e[0] - s[0]) * k, s[1] + (e[1] - s[1]) * k]]; }
    else { const k = (cut - 0.5) / 0.5; pts = [s, e, [e[0] + (h[0] - e[0]) * k, e[1] + (h[1] - e[1]) * k]]; }
    return `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const top = L.top, out = L.outer, bot = L.bottom, sho = L.shoes;
  const parts = [];

  // 바닥 그림자
  parts.push(`<ellipse cx="100" cy="404" rx="52" ry="7" fill="#14213D" opacity=".08"/>`);

  // 우산 (뒤쪽)
  if (L.umbrella) {
    parts.push(`<line x1="${hR[0]}" y1="${hR[1] + 4}" x2="${hR[0] + 6}" y2="10" stroke="#3A3A3A" stroke-width="3"/>
      <path d="M${hR[0] + 6 - 48},14 Q${hR[0] + 6},-38 ${hR[0] + 6 + 48},14 Q${hR[0] + 6 + 36},6 ${hR[0] + 6 + 24},14 Q${hR[0] + 6 + 12},6 ${hR[0] + 6},14 Q${hR[0] + 6 - 12},6 ${hR[0] + 6 - 24},14 Q${hR[0] + 6 - 36},6 ${hR[0] + 6 - 48},14 Z" fill="${L.umbrella}"/>
      <path d="M${hR[0] + 6},-12 Q${hR[0] - 10},0 ${hR[0] - 18},12 M${hR[0] + 6},-12 Q${hR[0] + 22},0 ${hR[0] + 30},12" stroke="${shade(L.umbrella, 40)}" stroke-width="1.5" fill="none" opacity=".6"/>`);
  }

  // 뒷머리 (여성)
  if (!m) parts.push(`<path d="M76,50 Q70,18 100,16 Q130,18 124,50 Q134,82 128,116 Q118,124 110,106 L90,106 Q82,124 72,116 Q66,82 76,50 Z" fill="#6B4430"/>`);

  // 다리
  const legTop = 196;
  const showSkinLegs = bot.k === 'shorts' || bot.k === 'skirt';
  if (showSkinLegs) {
    parts.push(`<path d="M${cx - 22},250 L${cx - 4},250 L${cx - 6},390 L${cx - 20},390 Z" fill="${SKIN}"/><path d="M${cx + 4},250 L${cx + 22},250 L${cx + 20},390 L${cx + 6},390 Z" fill="${SKIN}"/>`);
  }
  if (bot.k === 'pants') {
    parts.push(`<path d="M${cx - hip},${legTop} L${cx + hip},${legTop} L${cx + hip - 1},392 L${cx + 4},392 L${cx},244 L${cx - 4},392 L${cx - hip + 1},392 Z" fill="${bot.c}"/>
      <path d="M${cx},${legTop + 8} L${cx},244" stroke="${shade(bot.c, -30)}" stroke-width="1.5"/>
      <path d="M${cx - hip + 6},${legTop + 10} Q${cx - hip + 14},${legTop + 22} ${cx - 8},${legTop + 12} M${cx + hip - 6},${legTop + 10} Q${cx + hip - 14},${legTop + 22} ${cx + 8},${legTop + 12}" stroke="${shade(bot.c, -30)}" stroke-width="1.2" fill="none"/>`);
  } else if (bot.k === 'shorts') {
    parts.push(`<path d="M${cx - hip},${legTop} L${cx + hip},${legTop} L${cx + hip + 1},270 L${cx + 3},270 L${cx},238 L${cx - 3},270 L${cx - hip - 1},270 Z" fill="${bot.c}"/>`);
  } else if (bot.k === 'skirt') {
    parts.push(`<path d="M${cx - hip + 2},${legTop} L${cx + hip - 2},${legTop} L${cx + hip + 14},292 Q${cx},298 ${cx - hip - 14},292 Z" fill="${bot.c}"/>
      <path d="M${cx - 10},${legTop + 6} L${cx - 16},290 M${cx + 10},${legTop + 6} L${cx + 16},290" stroke="${shade(bot.c, -25)}" stroke-width="1.2"/>`);
  }

  // 신발
  const shoe = (x) => {
    if (sho.k === 'boot') return `<path d="M${x - 11},370 L${x + 9},370 L${x + 9},392 Q${x + 18},394 ${x + 18},402 L${x - 12},402 Z" fill="${sho.c}"/><rect x="${x - 12}" y="400" width="30" height="3" rx="1.5" fill="${shade(sho.c, -25)}"/>`;
    if (sho.k === 'sandal') return `<path d="M${x - 10},398 Q${x + 4},394 ${x + 16},398 L${x + 16},402 L${x - 10},402 Z" fill="${sho.c}"/><path d="M${x - 6},396 L${x + 10},388 M${x + 4},396 L${x - 2},388" stroke="${sho.c}" stroke-width="3"/>`;
    return `<path d="M${x - 11},388 L${x + 6},388 Q${x + 18},392 ${x + 18},400 L${x - 12},400 Z" fill="${sho.c}" stroke="#CBD5E1" stroke-width="1"/><rect x="${x - 12}" y="398" width="30" height="4" rx="2" fill="#E2E8F0"/><path d="M${x - 4},391 L${x + 6},391 M${x - 4},394 L${x + 8},394" stroke="#94A3B8" stroke-width="1"/>`;
  };
  parts.push(shoe(cx - 14) + shoe(cx + 14));

  // 몸통(상의)
  const torso = `M${cx - sh},${shoulderY} Q${cx - sh + 4},${shoulderY - 10} ${cx - 16},${shoulderY - 12} L${cx + 16},${shoulderY - 12} Q${cx + sh - 4},${shoulderY - 10} ${cx + sh},${shoulderY} L${cx + wa + 2},${legTop + 4} L${cx - wa - 2},${legTop + 4} Z`;
  // 팔 (피부 → 소매)
  parts.push(arm(sL, eL, hL, SKIN, 13, 1) + arm(sR, eR, hR, SKIN, 13, 1));
  const sleeve = { tee: 0.32, sleeveless: 0, long: 0.97, knit: 0.97 }[top.k] ?? 0.32;
  if (top.k === 'sleeveless') {
    parts.push(`<path d="M${cx - sh + 8},${shoulderY - 6} L${cx - 12},${shoulderY - 12} L${cx + 12},${shoulderY - 12} L${cx + sh - 8},${shoulderY - 6} L${cx + wa + 2},${legTop + 4} L${cx - wa - 2},${legTop + 4} Z" fill="${top.c}" stroke="#E2E8F0"/>`);
  } else {
    parts.push(`<path d="${torso}" fill="${top.c}" stroke="${shade(top.c, -18)}" stroke-width="1"/>`);
    parts.push(arm(sL, eL, hL, top.c, 18, sleeve) + arm(sR, eR, hR, top.c, 18, sleeve));
    if (top.k === 'knit') parts.push(`<path d="M${cx - wa},${legTop - 4} L${cx + wa},${legTop - 4}" stroke="${shade(top.c, -20)}" stroke-width="5"/>`);
    if (top.k === 'long' && m) parts.push(`<path d="M${cx},${shoulderY - 8} L${cx},${legTop}" stroke="${shade(top.c, -25)}" stroke-width="1"/>${[120, 145, 170].map((y) => `<circle cx="${cx + 3}" cy="${y}" r="1.6" fill="${shade(top.c, -40)}"/>`).join('')}`);
  }
  // 벨트 (바지일 때)
  if (bot.k === 'pants' || bot.k === 'shorts') parts.push(`<rect x="${cx - wa - 2}" y="${legTop - 2}" width="${(wa + 2) * 2}" height="6" fill="${m ? '#3E2A20' : '#8B5A2B'}"/><rect x="${cx - 4}" y="${legTop - 3}" width="8" height="8" rx="1" fill="none" stroke="#C9A227" stroke-width="1.5"/>`);
  // 손 + 장갑
  const hand = (h) => `<circle cx="${h[0]}" cy="${h[1] + 4}" r="6.5" fill="${L.gloves ? '#4B5563' : SKIN}"/>`;
  parts.push(hand(hL) + hand(hR));
  if (!L.gloves && !m) parts.push(`<rect x="${hR[0] - 6}" y="${hR[1] - 8}" width="10" height="5" rx="1" fill="#8B5A2B"/>`); // 시계
  if (!L.gloves && m) parts.push(`<rect x="${hR[0] - 6}" y="${hR[1] - 8}" width="10" height="5" rx="1" fill="#C0C4CC"/>`);

  // 겉옷
  if (out) {
    const len = { jacket: legTop + 10, cardigan: legTop + 8, trench: 300, coat: 304, padding: 336 }[out.k];
    const flare = out.k === 'trench' || out.k === 'coat' || out.k === 'padding' ? 8 : 0;
    const dark = shade(out.c, -22);
    const panel = (dir) => {
      const s = dir < 0 ? -1 : 1;
      const xo = cx + s * (sh + 2);
      return `<path d="M${xo},${shoulderY} Q${cx + s * (sh - 2)},${shoulderY - 12} ${cx + s * 14},${shoulderY - 13} L${cx + s * 7},${shoulderY + 30} L${cx + s * 7},${len} L${cx + s * (wa + 6 + flare)},${len} Z" fill="${out.c}" stroke="${dark}" stroke-width="1"/>`;
    };
    parts.push(arm(sL, eL, hL, out.c, 21, 0.93) + arm(sR, eR, hR, out.c, 21, 0.93));
    parts.push(panel(-1) + panel(1));
    if (out.k === 'padding') {
      for (let y = shoulderY + 22; y < len; y += 26) parts.push(`<path d="M${cx - wa - 10},${y} L${cx - 7},${y} M${cx + 7},${y} L${cx + wa + 10},${y}" stroke="${dark}" stroke-width="1.4"/>`);
      parts.push(`<path d="M${cx - 18},${shoulderY - 14} Q${cx},${shoulderY - 2} ${cx + 18},${shoulderY - 14} L${cx + 16},${shoulderY - 24} Q${cx},${shoulderY - 14} ${cx - 16},${shoulderY - 24} Z" fill="${out.c}" stroke="${dark}"/>`);
    }
    if (out.k === 'trench' || out.k === 'coat') {
      parts.push(`<path d="M${cx - 14},${shoulderY - 13} L${cx - 22},${shoulderY + 6} L${cx - 7},${shoulderY + 30} Z M${cx + 14},${shoulderY - 13} L${cx + 22},${shoulderY + 6} L${cx + 7},${shoulderY + 30} Z" fill="${dark}" opacity=".55"/>`);
      [140, 170].forEach((y) => { parts.push(`<circle cx="${cx - 13}" cy="${y}" r="2" fill="${shade(out.c, -45)}"/><circle cx="${cx + 13}" cy="${y}" r="2" fill="${shade(out.c, -45)}"/>`); });
    }
    if (out.k === 'trench') parts.push(`<rect x="${cx - wa - 8}" y="${legTop - 6}" width="${(wa + 8) * 2}" height="7" fill="${dark}"/><rect x="${cx - 5}" y="${legTop - 7}" width="10" height="9" fill="none" stroke="${shade(out.c, -50)}" stroke-width="1.5"/>`);
    if (out.k === 'jacket') {
      parts.push(`<rect x="${cx - wa - 4}" y="${shoulderY + 50}" width="14" height="12" fill="${dark}" opacity=".6"/><rect x="${cx + wa - 10}" y="${shoulderY + 50}" width="14" height="12" fill="${dark}" opacity=".6"/>`);
      parts.push(`<path d="M${cx - 16},${shoulderY - 13} L${cx - 22},${shoulderY + 2} L${cx - 9},${shoulderY + 8} Z M${cx + 16},${shoulderY - 13} L${cx + 22},${shoulderY + 2} L${cx + 9},${shoulderY + 8} Z" fill="${dark}"/>`);
    }
    if (out.k === 'cardigan') [128, 152, 176].forEach((y) => parts.push(`<circle cx="${cx - 9}" cy="${y}" r="1.8" fill="${shade(out.c, -45)}"/>`));
  }

  // 목 + 목걸이
  parts.push(`<rect x="${cx - 7}" y="70" width="14" height="${top.k === 'knit' && L.band === '한파' ? 10 : 18}" fill="${SKIN_SH}"/>`);
  if (top.k === 'knit' && L.band === '한파') parts.push(`<rect x="${cx - 11}" y="78" width="22" height="12" rx="4" fill="${top.c}" stroke="${shade(top.c, -20)}"/>`);
  else if (top.k !== 'long' || !m) parts.push(`<path d="M${cx - 12},${shoulderY - 12} Q${cx},${shoulderY - 2} ${cx + 12},${shoulderY - 12}" fill="${SKIN_SH}"/>`);
  if (!m && !L.scarf && top.k !== 'knit') parts.push(`<path d="M${cx - 8},88 Q${cx},97 ${cx + 8},88" stroke="#D4A017" stroke-width="1.2" fill="none"/><circle cx="${cx}" cy="96" r="1.8" fill="#D4A017"/>`);
  if (top.k === 'long' && m) parts.push(`<path d="M${cx - 12},${shoulderY - 13} L${cx},${shoulderY - 2} L${cx + 12},${shoulderY - 13} L${cx + 6},${shoulderY - 16} L${cx},${shoulderY - 8} L${cx - 6},${shoulderY - 16} Z" fill="${shade(top.c, 15)}"/>`);

  // 머플러
  if (L.scarf) parts.push(`<path d="M${cx - 18},78 Q${cx},92 ${cx + 18},78 L${cx + 18},90 Q${cx},104 ${cx - 18},90 Z" fill="${L.scarf}"/><path d="M${cx + 4},92 L${cx + 16},92 L${cx + 18},150 L${cx + 6},150 Z" fill="${shade(L.scarf, -15)}"/><path d="M${cx + 6},150 L${cx + 6},156 M${cx + 10},150 L${cx + 10},156 M${cx + 14},150 L${cx + 14},156 M${cx + 18},150 L${cx + 18},156" stroke="${shade(L.scarf, -15)}" stroke-width="1.4"/>`);

  // 머리
  parts.push(`<ellipse cx="${cx}" cy="50" rx="21" ry="25" fill="${SKIN}"/>`);
  parts.push(`<circle cx="${cx - 21}" cy="52" r="4" fill="${SKIN_SH}"/><circle cx="${cx + 21}" cy="52" r="4" fill="${SKIN_SH}"/>`);
  // 얼굴
  parts.push(`<path d="M${cx - 12},42 Q${cx - 8},39 ${cx - 4},41 M${cx + 4},41 Q${cx + 8},39 ${cx + 12},42" stroke="#4A3426" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="${cx - 8}" cy="49" r="2" fill="#2B2118"/><circle cx="${cx + 8}" cy="49" r="2" fill="#2B2118"/>
    <path d="M${cx - 7},60 Q${cx},66 ${cx + 7},60" stroke="#A0524A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <ellipse cx="${cx - 13}" cy="57" rx="4" ry="2.2" fill="#E89B8B" opacity=".35"/><ellipse cx="${cx + 13}" cy="57" rx="4" ry="2.2" fill="#E89B8B" opacity=".35"/>`);
  if (m) parts.push(`<path d="M${cx - 10},64 Q${cx},72 ${cx + 10},64" stroke="#8A6A55" stroke-width="2" fill="none" opacity=".25"/>`);
  // 앞머리
  if (m) parts.push(`<path d="M${cx - 22},46 Q${cx - 24},20 ${cx - 2},18 Q${cx + 12},12 ${cx + 20},22 Q${cx + 26},30 ${cx + 22},46 Q${cx + 18},32 ${cx + 6},30 Q${cx - 4},34 ${cx - 14},30 Q${cx - 20},34 ${cx - 22},46 Z" fill="#4A3426"/>`);
  else parts.push(`<path d="M${cx - 23},52 Q${cx - 22},22 ${cx},22 Q${cx + 22},22 ${cx + 23},52 Q${cx + 16},34 ${cx + 4},30 Q${cx - 10},36 ${cx - 23},52 Z" fill="#6B4430"/>
    <circle cx="${cx - 22}" cy="62" r="2.2" fill="#D4A017"/><circle cx="${cx + 22}" cy="62" r="2.2" fill="#D4A017"/>`);

  // 모자 · 선글라스
  if (L.hat?.k === 'beanie') parts.push(`<path d="M${cx - 23},38 Q${cx - 22},6 ${cx},6 Q${cx + 22},6 ${cx + 23},38 Z" fill="${L.hat.c}"/><rect x="${cx - 24}" y="32" width="48" height="10" rx="4" fill="${shade(L.hat.c, -18)}"/><circle cx="${cx}" cy="4" r="6" fill="${shade(L.hat.c, 10)}"/>`);
  if (L.hat?.k === 'cap') parts.push(`<path d="M${cx - 22},36 Q${cx - 20},10 ${cx},10 Q${cx + 20},10 ${cx + 22},36 Z" fill="${L.hat.c}"/><path d="M${cx - 6},34 L${cx + 36},34 Q${cx + 36},40 ${cx + 24},40 L${cx - 6},38 Z" fill="${shade(L.hat.c, -20)}"/>`);
  if (L.hat?.k === 'bucket') parts.push(`<path d="M${cx - 18},34 Q${cx - 16},10 ${cx},10 Q${cx + 16},10 ${cx + 18},34 Z" fill="${L.hat.c}"/><path d="M${cx - 30},38 L${cx - 18},30 L${cx + 18},30 L${cx + 30},38 Z" fill="${shade(L.hat.c, -12)}"/>`);
  if (L.glasses) parts.push(`<rect x="${cx - 16}" y="44" width="13" height="9" rx="3" fill="#1F2937"/><rect x="${cx + 3}" y="44" width="13" height="9" rx="3" fill="#1F2937"/><path d="M${cx - 3},47 L${cx + 3},47" stroke="#1F2937" stroke-width="1.5"/>`);

  return `<svg viewBox="-10 -44 220 456" role="img" aria-label="${label}">${parts.join('')}</svg>`;
}

window.HanulFashion = { pickLook, fashionSVG };
