/* 하늘창 — 날씨 정보 뷰어
 * 이 파일에는 인증키가 없습니다. 깃허브 Actions 가 비밀값(Secret)으로 받아 온
 * data/weather.json 만 읽어서 화면을 그립니다.
 */
'use strict';

// ── 상태 & 저장 ───────────────────────────────────────────
const store = {
  get(k, d) { try { const v = localStorage.getItem('hc.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hc.' + k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
};
const state = {
  data: null,
  unit: store.get('unit', 'C'),
  home: store.get('home', 'seoul'),
  region: store.get('region', null),
  notify: store.get('notify', false),
  recent: store.get('recent', []),
  favs: store.get('favs', []),
  tab: 0,
  mapLayer: 'temp',
  radar: false,
};
const $app = document.getElementById('app');

// ── 도우미 ───────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const kst = () => new Date(Date.now() + 9 * 3600e3);
const nowKey = () => { const d = kst(); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}00`; };
const todayKey = () => nowKey().slice(0, 8);
const toDate = (k) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)));
const WD = ['일', '월', '화', '수', '목', '금', '토'];
function dayName(k) {
  const diff = Math.round((toDate(k) - toDate(todayKey())) / 864e5);
  if (diff === 0) return '오늘';
  if (diff === 1) return '내일';
  if (diff === 2) return '모레';
  return WD[toDate(k).getUTCDay()] + '요일';
}
const md = (k) => `${+k.slice(4, 6)}/${+k.slice(6, 8)}`;
const T = (c, withUnit = true) => {
  if (c == null || Number.isNaN(c)) return '–';
  const v = state.unit === 'F' ? Math.round(c * 9 / 5 + 32) : Math.round(c);
  return withUnit ? `${v}°${state.unit === 'F' ? 'F' : ''}` : `${v}°`;
};
const DIRS = ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'];
const windDir = (deg) => (deg == null ? '' : DIRS[Math.round(deg / 22.5) % 16] + '풍');
const ARROW = (deg) => `<span style="display:inline-block;transform:rotate(${(deg ?? 0) + 180}deg)">↑</span>`;

function isNightHour(h) { return h < 6 || h >= 19; }
function skyInfo(sky, pty, hour = 12) {
  const night = isNightHour(hour);
  if (pty === 1 || pty === 5) return { e: '🌧️', t: pty === 5 ? '빗방울' : '비', rain: true };
  if (pty === 2 || pty === 6) return { e: '🌨️', t: '비/눈', rain: true };
  if (pty === 3 || pty === 7) return { e: '❄️', t: pty === 7 ? '눈날림' : '눈', rain: true };
  if (pty === 4) return { e: '🌦️', t: '소나기', rain: true };
  if (sky === 1) return { e: night ? '🌙' : '☀️', t: '맑음' };
  if (sky === 3) return { e: night ? '☁️' : '⛅', t: '구름많음' };
  if (sky === 4) return { e: '☁️', t: '흐림' };
  return { e: '🌤️', t: '–' };
}
function wfEmoji(wf) {
  if (!wf) return '❔';
  if (/소나기/.test(wf)) return '🌦️';
  if (/비\/눈|비 또는 눈|눈\/비/.test(wf)) return '🌨️';
  if (/눈/.test(wf)) return '❄️';
  if (/비/.test(wf)) return '🌧️';
  if (/흐림/.test(wf)) return '☁️';
  if (/구름많음/.test(wf)) return '⛅';
  if (/맑음/.test(wf)) return '☀️';
  return '🌤️';
}
function dailyEmoji(d, half) {
  if (d.source === 'mid') return wfEmoji(half === 'am' ? d.amWf : d.pmWf);
  const s = d[half] || d.pm || d.am;
  return s ? skyInfo(s.sky, s.pty, 12).e : '–';
}

// 일출·일몰 (NOAA 간이식, 한국 시간)
function sunTimes(lat, lon, dateKey) {
  const d = toDate(dateKey);
  const N = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const rad = Math.PI / 180;
  const g = (2 * Math.PI / 365) * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const toHM = (min) => { min = (min + 1440) % 1440; return `${pad(Math.floor(min / 60))}:${pad(Math.round(min % 60) % 60)}`; };
  const noon = 720 - 4 * lon - eq + 540;
  return { rise: toHM(noon - 4 * ha), set: toHM(noon + 4 * ha), dayLen: Math.round(8 * ha) };
}

// 등급
const PM10 = [[30, '좋음', 'g1'], [80, '보통', 'g2'], [150, '나쁨', 'g3'], [Infinity, '매우나쁨', 'g4']];
const PM25 = [[15, '좋음', 'g1'], [35, '보통', 'g2'], [75, '나쁨', 'g3'], [Infinity, '매우나쁨', 'g4']];
const grade = (v, table) => (v == null ? null : table.find(([max]) => v <= max));
const UVG = [[2, '낮음', 'g1'], [5, '보통', 'g2'], [7, '높음', 'g3'], [10, '매우높음', 'g4'], [Infinity, '위험', 'g5']];
const ADG = [[25, '낮음', 'g1'], [50, '보통', 'g2'], [75, '높음', 'g3'], [Infinity, '매우높음', 'g4']];

// ── 데이터 ───────────────────────────────────────────────
const cities = () => state.data?.cities ?? [];
const city = (id) => cities().find((c) => c.id === id) || cities()[0];
const current = () => city(state.region || state.home);

function setRegion(id, { remember = true } = {}) {
  const c = city(id);
  if (!c) return;
  state.region = c.id;
  store.set('region', c.id);
  if (remember) {
    state.recent = [c.id, ...state.recent.filter((x) => x !== c.id)].slice(0, 8);
    store.set('recent', state.recent);
  }
  state.tab = 0;
}

function upcoming(c, hours = 24) {
  const k = nowKey();
  return c.hourly.filter((h) => h.dt >= k).slice(0, hours);
}
function nowCondition(c) {
  const h = upcoming(c, 1)[0] || c.hourly[0] || {};
  const hour = +nowKey().slice(8, 10);
  const pty = c.now?.pty ?? h.pty ?? 0;
  return { ...skyInfo(h.sky, pty, hour), temp: c.now?.t ?? h.tmp, reh: c.now?.reh ?? h.reh, wsd: c.now?.wsd ?? h.wsd, vec: c.now?.vec ?? h.vec, rn1: c.now?.rn1, pop: h.pop, night: isNightHour(hour) };
}
function todayMinMax(c) {
  const d = c.daily.find((x) => x.date === todayKey());
  if (!d) return {};
  const t = c.now?.t;
  return { min: t != null && d.min != null ? Math.min(d.min, t) : d.min, max: t != null && d.max != null ? Math.max(d.max, t) : d.max };
}
function hasWarning() {
  const a = state.data?.warnings?.active;
  return a && !/^\s*o?\s*없음\s*$/.test(a);
}

async function load() {
  try {
    const res = await fetch(`data/weather.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const next = await res.json();
    if (state.data && state.data.updatedAt === next.updatedAt) return; // 바뀐 게 없으면 그대로
    state.data = next;
    const up = new Date(state.data.updatedAt);
    document.getElementById('updated').textContent = `마지막 갱신 ${up.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    renderWarnBar();
    maybeNotify();
    render();
  } catch (e) {
    $app.innerHTML = `<div class="card empty"><p><b>날씨 자료를 불러오지 못했습니다.</b></p><p class="muted">data/weather.json 이 아직 만들어지지 않았을 수 있습니다. 내 컴퓨터에서는 <code>npm run fetch</code>, 깃허브에서는 Actions 실행 후 다시 열어 주세요.</p></div>`;
    console.error(e);
  }
}

function renderWarnBar() {
  const bar = document.getElementById('warnBar');
  if (hasWarning()) {
    const first = state.data.warnings.active.split(/\r?\n/).find((l) => l.trim()).replace(/^o\s*/, '');
    bar.innerHTML = `⚠️ 기상특보 발효 중 — ${esc(first.length > 70 ? first.slice(0, 70) + '…' : first)} <a href="#/life">자세히</a>`;
    bar.hidden = false;
  } else bar.hidden = true;
}

// ── 화면 공통 조각 ─────────────────────────────────────────
function regionSwitch() {
  const c = current();
  return `<div class="region-switch">
    <label class="muted" for="regionSel">지역</label>
    <select id="regionSel">${cities().map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    <button class="btn" id="geoBtn" title="현재 위치와 가장 가까운 지역">📍 현재 위치</button>
  </div>`;
}
function bindRegionSwitch() {
  document.getElementById('regionSel')?.addEventListener('change', (e) => { setRegion(e.target.value); render(); });
  document.getElementById('geoBtn')?.addEventListener('click', useGeo);
}
function useGeo() {
  if (!navigator.geolocation) return toast('이 브라우저는 위치 기능을 지원하지 않아요');
  toast('현재 위치를 찾는 중…');
  navigator.geolocation.getCurrentPosition((p) => {
    const { latitude: la, longitude: lo } = p.coords;
    const near = [...cities()].sort((a, b) => Math.hypot(a.lat - la, a.lon - lo) - Math.hypot(b.lat - la, b.lon - lo))[0];
    setRegion(near.id);
    toast(`가장 가까운 지역: ${near.name}`);
    render();
  }, () => toast('위치 권한이 없어 현재 위치를 찾지 못했어요'), { timeout: 10000 });
}
let toastTimer;
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  el.setAttribute('role', 'status');
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2400);
}

function hourlyStrip(c, n = 24) {
  let prevDay = null;
  return `<div class="hourly">${upcoming(c, n).map((h, i) => {
    const day = h.dt.slice(0, 8), hh = +h.dt.slice(8, 10);
    const s = skyInfo(h.sky, h.pty, hh);
    const sep = prevDay && day !== prevDay ? `<div class="sep">${dayName(day)}</div>` : '';
    prevDay = day;
    return `${sep}<div class="h ${day === todayKey() ? 'day0' : ''}">
      <div class="hh">${i === 0 ? '지금' : hh + '시'}</div>
      <div class="e" title="${s.t}">${s.e}</div>
      <div class="t">${T(h.tmp, false)}</div>
      <div class="p">${h.pop >= 20 ? '💧' + h.pop + '%' : ''}</div></div>`;
  }).join('')}</div>`;
}

function weeklyList(c) {
  const all = c.daily.filter((d) => d.min != null || d.max != null);
  const lo = Math.min(...all.map((d) => d.min ?? d.max)), hi = Math.max(...all.map((d) => d.max ?? d.min));
  const span = Math.max(1, hi - lo);
  return `<div class="weekly">${c.daily.map((d, i) => {
    const pop = Math.max(d.amPop ?? 0, d.pmPop ?? 0);
    const l = ((d.min ?? lo) - lo) / span * 100, r = ((d.max ?? hi) - lo) / span * 100;
    return `<a class="d" href="#/forecast" data-tab="${i}" style="text-decoration:none">
      <div class="dn">${dayName(d.date)}<small>${md(d.date)}</small></div>
      <div class="ee">${dailyEmoji(d, 'am')}${dailyEmoji(d, 'pm')}${pop >= 30 ? `<span class="pp">💧${pop}%</span>` : ''}</div>
      <div class="mn">${T(d.min, false)}</div><div class="mx">${T(d.max, false)}</div>
      <div class="bar"><i style="left:${l}%;right:${100 - r}%"></i></div></a>`;
  }).join('')}</div>`;
}
function bindWeekly() {
  document.querySelectorAll('.weekly .d').forEach((a) => a.addEventListener('click', () => { state.tab = +a.dataset.tab; }));
}


// ── 1. 메인 화면 ─────────────────────────────────────────
function viewHome() {
  const c = current();
  const n = nowCondition(c);
  const mm = todayMinMax(c);
  const sun = sunTimes(c.lat, c.lon, todayKey());
  const feel = n.temp != null && n.wsd != null && n.temp <= 10 && n.wsd > 1.3
    ? 13.12 + 0.6215 * n.temp - 11.37 * Math.pow(n.wsd * 3.6, 0.16) + 0.3965 * n.temp * Math.pow(n.wsd * 3.6, 0.16)
    : n.temp;
  return `<div class="view">
  <div class="page-head"><h1>지금 날씨</h1>${regionSwitch()}</div>
  <div class="grid home">
    <div class="grid">
      <section class="card hero ${n.rain ? 'rain' : n.night ? 'night' : ''}">
        <div class="place">📍 ${esc(c.name)} <small>${esc(c.full)}</small></div>
        <div class="now"><div class="ico">${n.e}</div><div>
          <div class="temp">${T(n.temp)}</div>
          <div class="cond">${n.t}</div>
          <div class="hl">최저 ${T(mm.min)} · 최고 ${T(mm.max)} · 체감 ${T(feel)}</div>
        </div></div>
        <div class="facts">
          <span>💧 습도 ${n.reh ?? '–'}%</span>
          <span>🌬️ ${windDir(n.vec)} ${n.wsd ?? '–'}m/s</span>
          <span>☔ 강수확률 ${n.pop ?? '–'}%</span>
          ${n.rn1 ? `<span>🌧️ 1시간 강수 ${n.rn1}mm</span>` : ''}
          <span>🌅 ${sun.rise} · 🌇 ${sun.set}</span>
        </div>
      </section>
      ${fashionCard(c)}
      <section class="card"><h2>시간별 예보 <small>${c.hourlyBase ? `기상청 ${+c.hourlyBase.slice(8, 10)}시 발표` : ''}</small></h2>${hourlyStrip(c)}</section>
      <section class="card"><h2>주간 예보 <small>최대 10일 · 누르면 상세 예보</small></h2>${weeklyList(c)}</section>
    </div>
    <div class="side-stack">
      ${lifeMini(c)}
      <div class="card"><h2>즐겨찾는 지역</h2>${favMini()}</div>
    </div>
  </div></div>`;
}
// ── 오늘의 패션 ─────────────────────────────────────────
function fashionWeather(c) {
  // 지금부터 12시간 동안의 날씨로 코디를 고릅니다
  const hs = upcoming(c, 12);
  const n = nowCondition(c);
  const avg = (k) => { const a = hs.map((h) => h[k]).filter((v) => v != null); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; };
  const temp = avg('tmp') ?? n.temp;
  const wind = Math.max(n.wsd ?? 0, ...hs.map((h) => h.wsd ?? 0));
  const reh = Math.round(avg('reh') ?? n.reh ?? 50);
  const pop = Math.max(0, ...hs.map((h) => h.pop ?? 0));
  const rain = (n.rain ?? false) || hs.some((h) => h.pty > 0);
  const feel = temp != null && temp <= 10 && wind > 1.3
    ? 13.12 + 0.6215 * temp - 11.37 * Math.pow(wind * 3.6, 0.16) + 0.3965 * temp * Math.pow(wind * 3.6, 0.16)
    : temp;
  return { temp: temp != null ? Math.round(temp * 10) / 10 : null, feel: feel != null ? Math.round(feel) : null, wind: Math.round(wind * 10) / 10, reh, pop, rain };
}
function fashionCard(c) {
  if (!window.HanulFashion) return '';
  const w = fashionWeather(c);
  const lm = HanulFashion.pickLook(w, 'm'), lw = HanulFashion.pickLook(w, 'w');
  const tips = [...new Set([...lm.tips, ...lw.tips])];
  const person = (g, L, title) => `<figure class="fx-person">
      <div class="fx-stage">${HanulFashion.fashionSVG(g, L, `${title} 코디: ${L.items.join(', ')}`)}</div>
      <figcaption><b>${title}</b><ul>${L.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></figcaption></figure>`;
  return `<section class="card fashion">
    <div class="fx-head">
      <div><h2>오늘의 패션 <span class="pill fx-band">${lm.band}</span></h2><p class="muted">${esc(c.name)} · 앞으로 12시간 날씨에 맞춘 코디</p></div>
      <div class="fx-chips"><span>🌡️ 체감 ${T(w.feel)}</span><span>🌬️ ${w.wind}m/s</span><span>💧 ${w.reh}%</span><span>☔ ${w.pop}%</span></div>
    </div>
    <div class="fx-people">${person('m', lm, '남성')}${person('w', lw, '여성')}</div>
    ${tips.length ? `<ul class="fx-tips">${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
  </section>`;
}
function lifeMini(c) {
  const uv = c.uv?.series?.[0];
  const ug = uv ? grade(uv.v, UVG) : null;
  return `<div class="card"><h2>오늘의 생활 <a href="#/life" class="muted" style="font-size:13px">더보기</a></h2>
    <div class="dust">
      <div class="row"><span>자외선</span>${ug ? `<span class="pill ${ug[2]}">${uv.v} ${ug[1]}</span>` : '<span class="muted">–</span>'}</div>
    </div></div>`;
}
function favMini() {
  if (!state.favs.length) return `<p class="muted">지역 검색 화면에서 ☆ 를 눌러 추가하세요.</p>`;
  return `<div class="dust">${state.favs.map((id) => {
    const c = city(id); if (!c) return '';
    const n = nowCondition(c);
    return `<a class="row" href="#/" data-go="${c.id}" style="text-decoration:none"><span><b>${esc(c.name)}</b></span><span>${n.e} <b>${T(n.temp)}</b></span></a>`;
  }).join('')}</div>`;
}
function bindGo() {
  document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', () => { setRegion(a.dataset.go); setTimeout(render); }));
}

// ── 2. 상세 예보 화면 ─────────────────────────────────────
function viewForecast() {
  const c = current();
  const days = c.daily;
  state.tab = Math.min(state.tab, days.length - 1);
  const d = days[state.tab];
  const tabs = `<div class="tabs" role="tablist">${days.map((x, i) => `<button role="tab" aria-selected="${i === state.tab}" class="${i === state.tab ? 'on' : ''}" data-i="${i}"><b>${dayName(x.date)}</b><small>${md(x.date)} · ${T(x.min, false)}/${T(x.max, false)}</small></button>`).join('')}</div>`;
  const sun = sunTimes(c.lat, c.lon, d.date);
  let body;
  const hours = c.hourly.filter((h) => h.dt.startsWith(d.date) && (d.date !== todayKey() || h.dt >= nowKey()));
  if (d.source === 'short' && hours.length) {
    const avg = (k) => { const a = hours.map((h) => h[k]).filter((v) => v != null); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; };
    const maxW = hours.reduce((m, h) => (h.wsd > (m?.wsd ?? -1) ? h : m), null);
    body = `
      <section class="card"><h2>시간대별 기온 · 강수 <small>${esc(c.name)} · ${md(d.date)} ${dayName(d.date)}</small></h2>
        <div class="chart-wrap">${chartSVG(hours)}</div>
        <div class="legend"><span><i style="background:#F59E0B"></i>기온</span><span><i style="background:#1D6AC9;height:10px"></i>강수확률</span></div>
      </section>
      <div class="grid metrics">
        <div class="card metric"><h2>바람</h2><div class="v">${maxW?.wsd ?? '–'}<small> m/s</small></div><p class="muted">최대 · ${windDir(maxW?.vec)} ${ARROW(maxW?.vec)}</p></div>
        <div class="card metric"><h2>습도</h2><div class="v">${avg('reh') != null ? Math.round(avg('reh')) : '–'}<small> %</small></div><p class="muted">평균</p></div>
        <div class="card metric"><h2>일출</h2><div class="v">${sun.rise}</div><p class="muted">낮 길이 ${Math.floor(sun.dayLen / 60)}시간 ${sun.dayLen % 60}분</p></div>
        <div class="card metric"><h2>일몰</h2><div class="v">${sun.set}</div><p class="muted">한국 표준시</p></div>
      </div>
      <section class="card"><h2>시간별 상세</h2><div class="table-wrap"><table class="table">
        <tr><th>시각</th>${hours.map((h) => `<th>${+h.dt.slice(8, 10)}시</th>`).join('')}</tr>
        <tr><th>날씨</th>${hours.map((h) => `<td title="${skyInfo(h.sky, h.pty, +h.dt.slice(8, 10)).t}">${skyInfo(h.sky, h.pty, +h.dt.slice(8, 10)).e}</td>`).join('')}</tr>
        <tr><th>기온</th>${hours.map((h) => `<td><b>${T(h.tmp, false)}</b></td>`).join('')}</tr>
        <tr><th>강수확률</th>${hours.map((h) => `<td>${h.pop}%</td>`).join('')}</tr>
        <tr><th>강수량</th>${hours.map((h) => `<td>${h.pcp === '강수없음' ? '–' : esc(h.pcp)}</td>`).join('')}</tr>
        <tr><th>습도</th>${hours.map((h) => `<td>${h.reh}%</td>`).join('')}</tr>
        <tr><th>바람</th>${hours.map((h) => `<td>${ARROW(h.vec)} ${h.wsd}</td>`).join('')}</tr>
      </table></div></section>`;
  } else {
    body = `<section class="card"><h2>${md(d.date)} ${dayName(d.date)} 중기예보 <small>${c.midTmFc ? `기상청 ${md(c.midTmFc)} ${+c.midTmFc.slice(8, 10)}시 발표` : ''}</small></h2>
      <div class="grid metrics">
        <div class="mid-note"><p class="muted">오전</p><div style="font-size:44px">${dailyEmoji(d, 'am')}</div><b>${esc(d.amWf ?? '–')}</b><p class="muted">강수확률 ${d.amPop ?? '–'}%</p></div>
        <div class="mid-note"><p class="muted">오후</p><div style="font-size:44px">${dailyEmoji(d, 'pm')}</div><b>${esc(d.pmWf ?? '–')}</b><p class="muted">강수확률 ${d.pmPop ?? '–'}%</p></div>
        <div class="mid-note"><p class="muted">기온</p><div class="v" style="font-size:30px;font-weight:900"><span style="color:var(--blue)">${T(d.min, false)}</span> / <span style="color:var(--warn)">${T(d.max, false)}</span></div><p class="muted">최저 / 최고</p></div>
        <div class="mid-note"><p class="muted">일출 · 일몰</p><div style="font-size:24px;font-weight:900">${sun.rise}<br>${sun.set}</div></div>
      </div>
      <p class="muted" style="margin-top:12px">사흘 뒤부터는 시간별 예보 없이 오전·오후 예보만 제공됩니다.</p></section>`;
  }
  return `<div class="view"><div class="page-head"><h1>상세 예보</h1>${regionSwitch()}</div>${tabs}<div class="grid">${body}</div></div>`;
}
function chartSVG(hours) {
  const W = Math.max(640, hours.length * 44), H = 280, L = 24, R = 24, TOP = 30, B = 44;
  const plot = H - TOP - B, tempBottom = TOP + plot * 0.55; // 위쪽 55%: 기온선, 아래쪽 40%: 강수막대
  const temps = hours.map((h) => h.tmp);
  const lo = Math.floor(Math.min(...temps) - 1), hi = Math.ceil(Math.max(...temps) + 1);
  const x = (i) => L + (hours.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (hours.length - 1));
  const y = (t) => TOP + ((hi - t) / (hi - lo || 1)) * (tempBottom - TOP);
  const bw = Math.min(26, (W - L - R) / hours.length * 0.6);
  const bars = hours.map((h, i) => { const bh = (h.pop / 100) * plot * 0.4; return `<rect x="${x(i) - bw / 2}" y="${H - B - bh}" width="${bw}" height="${bh}" rx="3" fill="#1D6AC9" opacity=".22"/>${h.pop >= 30 ? `<text x="${x(i)}" y="${H - B - bh - 4}" font-size="10" text-anchor="middle" fill="#1D6AC9">${h.pop}%</text>` : ''}`; }).join('');
  const pts = hours.map((h, i) => `${x(i)},${y(h.tmp)}`).join(' ');
  const area = `${x(0)},${tempBottom + 10} ${pts} ${x(hours.length - 1)},${tempBottom + 10}`;
  const dots = hours.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.tmp)}" r="3.5" fill="#F59E0B"/><text x="${x(i)}" y="${y(h.tmp) - 9}" font-size="12" font-weight="700" text-anchor="middle" fill="#14213D">${T(h.tmp, false)}</text>`).join('');
  const labels = hours.map((h, i) => `<text x="${x(i)}" y="${H - B + 18}" font-size="12" text-anchor="middle" fill="#526070">${+h.dt.slice(8, 10)}시</text><text x="${x(i)}" y="${H - B + 34}" font-size="14" text-anchor="middle">${skyInfo(h.sky, h.pty, +h.dt.slice(8, 10)).e}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H + 6}" role="img" aria-label="시간대별 기온과 강수확률 그래프">
    <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59E0B" stop-opacity=".28"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></linearGradient></defs>
    <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#C5CFDC"/>
    ${bars}<polygon points="${area}" fill="url(#ga)"/><polyline points="${pts}" fill="none" stroke="#F59E0B" stroke-width="3" stroke-linejoin="round"/>${dots}${labels}</svg>`;
}
function bindForecast() {
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { state.tab = +b.dataset.i; render(); }));
}

// ── 3. 지역 검색 화면 ─────────────────────────────────────
function viewSearch() {
  const chip = (id, kind) => { const c = city(id); return c ? `<span class="chip"><a href="#/" data-go="${c.id}">${esc(c.name)}</a><button data-del-${kind}="${c.id}" aria-label="${esc(c.name)} 삭제">✕</button></span>` : ''; };
  return `<div class="view">
    <div class="page-head"><h1>지역 검색</h1><button class="btn" id="geoBtn">📍 현재 위치로 찾기</button></div>
    <div class="search-box"><span class="mag">🔍</span>
      <input id="q" type="search" placeholder="지역명을 입력하세요 (예: 부산, 제주, ㅈㅈ)" autocomplete="off" aria-autocomplete="list" aria-controls="sg" />
      <div class="suggest" id="sg" role="listbox" hidden></div></div>
    <div class="grid search-cols">
      <section class="card"><h2>최근 검색 기록 ${state.recent.length ? '<button class="btn" id="clrRecent" style="font-size:13px;padding:4px 10px">모두 지우기</button>' : ''}</h2>
        <div class="chips">${state.recent.map((id) => chip(id, 'recent')).join('') || '<p class="muted">아직 검색한 지역이 없어요.</p>'}</div></section>
      <section class="card"><h2>즐겨찾는 지역</h2>
        <div class="chips">${state.favs.map((id) => chip(id, 'fav')).join('') || '<p class="muted">아래 목록에서 ☆ 를 눌러 추가하세요.</p>'}</div></section>
    </div>
    <section class="card" style="margin-top:16px"><h2>전체 지역 <small>${cities().length}곳</small></h2>
      <div class="grid region-list">${cities().map((c) => {
        const n = nowCondition(c);
        const on = state.favs.includes(c.id);
        return `<div class="region-item"><a href="#/" data-go="${c.id}"><b>${n.e} ${esc(c.name)} ${T(n.temp)}</b><span>${esc(c.full)}</span></a>
          <button class="star ${on ? 'on' : ''}" data-fav="${c.id}" aria-pressed="${on}" aria-label="${esc(c.name)} 즐겨찾기">${on ? '★' : '☆'}</button></div>`;
      }).join('')}</div></section></div>`;
}
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const chosung = (s) => [...s].map((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
function bindSearch() {
  const q = document.getElementById('q'), sg = document.getElementById('sg');
  let act = -1, list = [];
  const draw = () => {
    const v = q.value.trim();
    if (!v) { sg.hidden = true; return; }
    const isCho = /^[ㄱ-ㅎ]+$/.test(v);
    list = cities().filter((c) => isCho ? chosung(c.name).includes(v) || chosung(c.full).includes(v) : c.name.includes(v) || c.full.includes(v) || c.id.includes(v.toLowerCase()));
    sg.innerHTML = list.length ? list.map((c, i) => {
      const n = nowCondition(c);
      const nm = isCho ? esc(c.full) : esc(c.full).replace(esc(v), `<mark>${esc(v)}</mark>`);
      return `<button role="option" class="${i === act ? 'act' : ''}" data-go="${c.id}"><span>${nm}</span><span>${n.e} ${T(n.temp)}</span></button>`;
    }).join('') : `<p class="muted" style="padding:12px 18px">‘${esc(v)}’ 지역을 찾지 못했어요. 시·도 대표 도시 이름으로 검색해 보세요.</p>`;
    sg.hidden = false;
    sg.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { setRegion(b.dataset.go); location.hash = '#/'; }));
  };
  q.addEventListener('input', () => { act = -1; draw(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, list.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && list.length) { setRegion(list[Math.max(act, 0)].id); location.hash = '#/'; }
    else if (e.key === 'Escape') sg.hidden = true;
  });
  q.focus();
  document.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.fav;
    state.favs = state.favs.includes(id) ? state.favs.filter((x) => x !== id) : [...state.favs, id];
    store.set('favs', state.favs); render();
  }));
  document.querySelectorAll('[data-del-recent]').forEach((b) => b.addEventListener('click', () => { state.recent = state.recent.filter((x) => x !== b.dataset.delRecent); store.set('recent', state.recent); render(); }));
  document.querySelectorAll('[data-del-fav]').forEach((b) => b.addEventListener('click', () => { state.favs = state.favs.filter((x) => x !== b.dataset.delFav); store.set('favs', state.favs); render(); }));
  document.getElementById('clrRecent')?.addEventListener('click', () => { state.recent = []; store.set('recent', []); render(); });
}

// ── 4. 날씨 지도 화면 ─────────────────────────────────────
let map, markerLayer, radarLayer;
function viewMap() {
  const seg = (k, t) => `<button data-layer="${k}" class="${state.mapLayer === k ? 'on' : ''}">${t}</button>`;
  return `<div class="view">
    <div class="page-head"><h1>날씨 지도</h1><p>지역을 누르면 그 지역 날씨를 볼 수 있어요</p></div>
    <div class="map-tools">
      <div class="seg" role="group" aria-label="표시 정보">${seg('temp', '🌡️ 기온')}${seg('wind', '🌬️ 바람')}${seg('pop', '☔ 강수확률')}</div>
      <label class="btn" style="display:inline-flex;gap:8px;align-items:center"><input type="checkbox" id="radar" ${state.radar ? 'checked' : ''}/> 강수 레이더</label>
      <span class="muted" id="radarTime"></span>
    </div>
    <div id="map" role="application" aria-label="전국 날씨 지도"></div>
    <p class="muted" style="margin-top:8px">지도 © OpenStreetMap 기여자 · 레이더 © RainViewer</p></div>`;
}
function markerHtml(c) {
  const n = nowCondition(c);
  if (state.mapLayer === 'wind') return `<div class="mk">${ARROW(n.vec)} ${esc(c.name)} ${n.wsd ?? '–'}m/s</div>`;
  if (state.mapLayer === 'pop') return `<div class="mk" style="background:rgba(29,106,201,${0.1 + (n.pop ?? 0) / 130});${(n.pop ?? 0) >= 60 ? 'color:#fff' : ''}">☔ ${esc(c.name)} ${n.pop ?? '–'}%</div>`;
  const cls = n.temp >= 25 ? 'hot' : n.temp <= 0 ? 'cold' : '';
  return `<div class="mk ${cls}">${n.e} ${esc(c.name)} ${T(n.temp)}</div>`;
}
function bindMap() {
  if (!window.L) { document.getElementById('map').innerHTML = '<p class="empty">지도를 불러오지 못했어요. 인터넷 연결을 확인하세요.</p>'; return; }
  map = L.map('map', { zoomControl: true, minZoom: 6, maxZoom: 12 }).setView([36.1, 127.8], 7);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
  drawMarkers();
  document.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => {
    state.mapLayer = b.dataset.layer;
    document.querySelectorAll('[data-layer]').forEach((x) => x.classList.toggle('on', x === b));
    drawMarkers();
  }));
  document.getElementById('radar').addEventListener('change', (e) => { state.radar = e.target.checked; toggleRadar(); });
  if (state.radar) toggleRadar();
}
function drawMarkers() {
  markerLayer.clearLayers();
  for (const c of cities()) {
    const n = nowCondition(c);
    const m = L.marker([c.lat, c.lon], { icon: L.divIcon({ className: '', html: markerHtml(c), iconSize: null }) });
    m.bindPopup(`<b>${esc(c.full)}</b><br>${n.e} ${n.t} ${T(n.temp)}<br>습도 ${n.reh ?? '–'}% · ${windDir(n.vec)} ${n.wsd ?? '–'}m/s · 강수확률 ${n.pop ?? '–'}%<br><button class="btn primary pop-btn" data-go="${c.id}">이 지역 날씨 보기</button>`);
    m.on('popupopen', (e) => e.popup.getElement().querySelector('[data-go]').addEventListener('click', () => { setRegion(c.id); location.hash = '#/'; }));
    markerLayer.addLayer(m);
  }
}
async function toggleRadar() {
  const label = document.getElementById('radarTime');
  if (radarLayer) { map.removeLayer(radarLayer); radarLayer = null; }
  if (!state.radar) { label.textContent = ''; return; }
  try {
    const r = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json();
    const f = r.radar.past.at(-1);
    radarLayer = L.tileLayer(`${r.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0.7, maxNativeZoom: 7, maxZoom: 12 }).addTo(map);
    label.textContent = `레이더 ${new Date(f.time * 1000).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' })} 기준`;
  } catch { label.textContent = '레이더 자료를 불러오지 못했어요'; }
}

// ── 5. 생활 정보 화면 ─────────────────────────────────────
function scaleBar(table, cur) {
  const colors = { g1: '#3B82F6', g2: '#22C55E', g3: '#F59E0B', g4: '#EF4444', g5: '#8B5CF6' };
  return `<div class="scale">${table.map(([, n, g]) => `<span title="${n}" class="${cur && cur[1] === n ? 'cur' : ''}" style="background:${colors[g]}"></span>`).join('')}</div>`;
}
function viewLife() {
  const c = current();
  const w = state.data.warnings || {};
  const uv = c.uv?.series?.[0], ug = uv ? grade(uv.v, UVG) : null;
  const uvMax = c.uv?.series?.slice(0, 8).reduce((m, s) => Math.max(m, s.v), 0);
  const ad = c.airDiffusion?.series?.[0], ag = ad ? grade(ad.v, ADG) : null;
  const mm = todayMinMax(c);
  const fmtTm = (k) => (k ? `${+k.slice(4, 6)}월 ${+k.slice(6, 8)}일 ${k.slice(8, 10)}:${k.slice(10, 12)}` : '');
  const g10 = c.air ? grade(c.air.pm10, PM10) : null, g25 = c.air ? grade(c.air.pm25, PM25) : null;
  return `<div class="view"><div class="page-head"><h1>생활 정보</h1>${regionSwitch()}</div>
  <div class="grid life">
    <section class="card"><h2>미세먼지 등급 <small>${c.air ? esc(c.air.sido) + ' 평균' : ''}</small></h2>
      ${c.air ? `<div class="gauge"><div class="num">${c.air.pm10 ?? '–'}</div><div>PM10 ㎍/㎥<br>${g10 ? `<span class="pill ${g10[2]}">${g10[1]}</span>` : ''}</div></div>${scaleBar(PM10, g10)}
        <div class="gauge" style="margin-top:14px"><div class="num">${c.air.pm25 ?? '–'}</div><div>PM2.5 ㎍/㎥<br>${g25 ? `<span class="pill ${g25[2]}">${g25[1]}</span>` : ''}</div></div>${scaleBar(PM25, g25)}`
        : `<p class="muted">에어코리아 대기오염정보 서비스가 승인되면 자동으로 표시됩니다.</p>
           ${ag ? `<div class="gauge" style="margin-top:12px"><div class="num">${ad.v}</div><div>대기정체지수<br><span class="pill ${ag[2]}">${ag[1]}</span></div></div>${scaleBar(ADG, ag)}<p class="muted" style="margin-top:8px">지수가 높을수록 공기가 정체되어 오염물질이 쌓이기 쉬워요.${c.airDiffusion.from ? ` (${esc(c.airDiffusion.from)} 기준)` : ''}</p>` : ''}`}
    </section>
    <section class="card"><h2>자외선 지수 ${c.uv?.from ? `<small>${esc(c.uv.from)} 기준</small>` : ''}</h2>
      ${ug ? `<div class="gauge"><div class="num">${uv.v}</div><div><span class="pill ${ug[2]}">${ug[1]}</span><br><span class="muted">오늘 최고 ${uvMax}</span></div></div>${scaleBar(UVG, ug)}
        <p class="muted" style="margin-top:10px">${uv.v >= 6 ? '한낮 외출 시 모자·선글라스·자외선 차단제를 꼭 챙기세요.' : uv.v >= 3 ? '외출 시 자외선 차단제를 바르세요.' : '자외선 걱정은 크지 않아요.'}</p>` : '<p class="muted">자료 없음</p>'}
    </section>
    <section class="card"><h2>오늘의 패션 <a href="#/" class="muted" style="font-size:13px">코디 보기</a></h2>
      ${(() => { const fw = fashionWeather(c); const lm = HanulFashion.pickLook(fw, 'm'), lw = HanulFashion.pickLook(fw, 'w'); return `<p class="outfit">👔 ${esc(lm.items.slice(0, 3).join(' · '))}</p><p class="outfit" style="margin-top:6px">👗 ${esc(lw.items.slice(0, 3).join(' · '))}</p>`; })()}
      <p class="muted" style="margin-top:10px">일교차 ${mm.max != null && mm.min != null ? Math.round(mm.max - mm.min) : '–'}°${mm.max - mm.min >= 10 ? ' — 일교차가 커요. 겉옷을 챙기세요.' : ''}</p>
    </section>
    <section class="card wide"><h2>기상 특보 <small>${w.tmFc ? `기상청 ${fmtTm(w.tmFc)} 발표` : ''}</small></h2>
      ${hasWarning() ? `<div class="warn-text">${esc(w.active)}</div>` : '<p>✅ 현재 발효 중인 기상특보가 없습니다.</p>'}
      ${w.preliminary && !/없음/.test(w.preliminary) ? `<h2 style="margin-top:16px">예비 특보</h2><div class="warn-text">${esc(w.preliminary)}</div>` : ''}
      ${w.recent?.length ? `<h2 style="margin-top:16px">최근 특보 발표</h2><ul class="warn-list">${w.recent.slice(0, 8).map((r) => `<li><span class="muted">${fmtTm(r.tmFc)}</span> ${esc(r.title.replace(/^\[특보\]\s*/, ''))}</li>`).join('')}</ul>` : ''}
    </section>
  </div></div>`;
}

// ── 6. 설정 화면 ─────────────────────────────────────────
function viewSettings() {
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `<div class="view"><div class="page-head"><h1>설정</h1></div>
  <section class="card settings">
    <div class="set-row"><div><b>온도 단위</b><span class="muted">섭씨(°C) 또는 화씨(°F)</span></div>
      <div class="seg" role="group" aria-label="온도 단위"><button data-unit="C" class="${state.unit === 'C' ? 'on' : ''}">°C</button><button data-unit="F" class="${state.unit === 'F' ? 'on' : ''}">°F</button></div></div>
    <div class="set-row"><div><b>기본 지역</b><span class="muted">처음 열었을 때 보여 줄 지역</span></div>
      <select id="homeSel" class="btn">${cities().map((c) => `<option value="${c.id}" ${c.id === state.home ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    <div class="set-row"><div><b>알림</b><span class="muted">기상특보가 있거나 6시간 안에 비·눈 소식이 있으면 브라우저 알림을 보내요${perm === 'denied' ? ' (브라우저에서 알림이 차단되어 있어요)' : perm === 'unsupported' ? ' (이 브라우저는 알림을 지원하지 않아요)' : ''}</span></div>
      <label class="switch"><input type="checkbox" id="notify" ${state.notify ? 'checked' : ''} ${perm === 'unsupported' ? 'disabled' : ''} aria-label="알림 켜기"/><span></span></label></div>
    <div class="set-row"><div><b>저장된 기록 지우기</b><span class="muted">최근 검색, 즐겨찾기, 설정을 처음 상태로</span></div><button class="btn" id="reset">초기화</button></div>
  </section>
  <p class="muted" style="margin-top:12px">자료는 1시간마다 기상청에서 자동으로 새로 받아 옵니다. 설정은 이 브라우저에만 저장됩니다.</p></div>`;
}
function bindSettings() {
  document.querySelectorAll('[data-unit]').forEach((b) => b.addEventListener('click', () => { state.unit = b.dataset.unit; store.set('unit', state.unit); render(); toast(`온도 단위: °${state.unit}`); }));
  document.getElementById('homeSel').addEventListener('change', (e) => { state.home = e.target.value; store.set('home', state.home); setRegion(state.home, { remember: false }); toast(`기본 지역: ${city(state.home).name}`); });
  document.getElementById('notify').addEventListener('change', async (e) => {
    if (e.target.checked) {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { e.target.checked = false; toast('알림 권한이 허용되지 않았어요'); return; }
      state.notify = true; store.set('notify', true); store.set('lastNotify', null); toast('알림을 켰어요'); maybeNotify();
    } else { state.notify = false; store.set('notify', false); toast('알림을 껐어요'); }
  });
  document.getElementById('reset').addEventListener('click', () => {
    ['unit', 'home', 'region', 'notify', 'recent', 'favs', 'lastNotify'].forEach((k) => { try { localStorage.removeItem('hc.' + k); } catch { /* 무시 */ } });
    Object.assign(state, { unit: 'C', home: 'seoul', region: null, notify: false, recent: [], favs: [] });
    toast('초기화했어요'); render();
  });
}
function maybeNotify() {
  if (!state.notify || !('Notification' in window) || Notification.permission !== 'granted' || !state.data) return;
  const c = current();
  const msgs = [];
  if (hasWarning()) msgs.push('기상특보가 발효 중이에요.');
  const rain = upcoming(c, 6).find((h) => h.pty > 0 || h.pop >= 60);
  if (rain) msgs.push(`${+rain.dt.slice(8, 10)}시쯤 ${skyInfo(rain.sky, rain.pty || 1).t} 소식 (강수확률 ${rain.pop}%) — 우산 챙기세요.`);
  if (!msgs.length) return;
  const key = state.data.updatedAt + c.id;
  if (store.get('lastNotify') === key) return;
  store.set('lastNotify', key);
  new Notification(`하늘창 · ${c.name}`, { body: msgs.join('\n') });
}

// ── 라우터 ───────────────────────────────────────────────
const ROUTES = {
  home: [viewHome, () => { bindRegionSwitch(); bindWeekly(); bindGo(); }],
  forecast: [viewForecast, () => { bindRegionSwitch(); bindForecast(); }],
  search: [viewSearch, () => { bindSearch(); bindGo(); document.getElementById('geoBtn').addEventListener('click', useGeo); }],
  map: [viewMap, bindMap],
  life: [viewLife, bindRegionSwitch],
  settings: [viewSettings, bindSettings],
};
function route() { const r = location.hash.replace(/^#\/?/, '') || 'home'; return ROUTES[r] ? r : 'home'; }
function render() {
  const r = route();
  document.querySelectorAll('.gnb [data-route]').forEach((a) => a.classList.toggle('on', a.dataset.route === r && r !== 'home'));
  if (!state.data) return;
  if (map) { map.remove(); map = null; radarLayer = null; }
  const [view, bind] = ROUTES[r];
  $app.innerHTML = view();
  bind();
  document.title = `하늘창 · ${{ home: '지금 날씨', forecast: '상세 예보', search: '지역 검색', map: '날씨 지도', life: '생활 정보', settings: '설정' }[r]}`;
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); $app.focus({ preventScroll: true }); });
render();
load();
setInterval(load, 10 * 60 * 1000); // 10분마다 새 자료 확인
