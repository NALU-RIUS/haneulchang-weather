// 하늘창 날씨 데이터 수집 스크립트
// 공공데이터포털 인증키(SERVICE_KEY)는 환경변수로만 받습니다.
//  - 내 컴퓨터: .env 파일 (깃허브에 올라가지 않음)
//  - 깃허브: Settings > Secrets 의 SERVICE_KEY
// 결과는 site/data/weather.json 으로 저장되며, 이 파일에는 인증키가 들어가지 않습니다.

import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { REGIONS, toGrid } from './regions.mjs';

if (existsSync('.env') && typeof process.loadEnvFile === 'function') process.loadEnvFile('.env');
const KEY = (process.env.SERVICE_KEY || '').trim();
// 에어코리아(미세먼지)용 키 — 따로 받은 키가 있으면 AIR_SERVICE_KEY 에, 없으면 SERVICE_KEY 를 그대로 사용
const AIR_KEY = (process.env.AIR_SERVICE_KEY || '').trim() || KEY;
if (!KEY) {
  console.error('❌ SERVICE_KEY 환경변수가 없습니다. .env 파일 또는 깃허브 Secret 을 확인하세요.');
  process.exit(1);
}

const BASE = 'https://apis.data.go.kr';
const OUT = 'site/data/weather.json';

// ── 시간 도우미 (한국 시간 기준) ─────────────────────────────
const pad = (n) => String(n).padStart(2, '0');
const kstNow = () => new Date(Date.now() + 9 * 3600e3); // getUTC* 로 읽으면 한국 시간
const ymd = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
const addH = (d, h) => new Date(d.getTime() + h * 3600e3);

function vilageBase(now) {
  // 단기예보: 02,05,08,11,14,17,20,23시 발표, 10분 후부터 제공
  const t = addH(now, -10 / 60);
  const hours = [23, 20, 17, 14, 11, 8, 5, 2];
  const h = hours.find((x) => x <= t.getUTCHours());
  if (h === undefined) return { date: ymd(addH(t, -24)), time: '2300' };
  return { date: ymd(t), time: pad(h) + '00' };
}
function ncstBase(now) {
  // 초단기실황: 매시 정각 자료, 40분 이후 제공
  const t = now.getUTCMinutes() < 41 ? addH(now, -1) : now;
  return { date: ymd(t), time: pad(t.getUTCHours()) + '00' };
}
function midCandidates(now) {
  // 중기예보: 06시, 18시 발표 — 최신 것부터 차례로 시도
  const list = [];
  for (let back = 0; back < 3; back++) {
    const d = addH(now, -24 * back);
    for (const h of [18, 6]) {
      if (back === 0 && now.getUTCHours() < h) continue;
      list.push(`${ymd(d)}${pad(h)}00`);
    }
  }
  return list;
}

// ── API 호출 ────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function api(path, params, { tries = 3, key = KEY } = {}) {
  const qs = new URLSearchParams({ ...params });
  const url = `${BASE}${path}?serviceKey=${encodeURIComponent(key)}&${qs}`;
  for (let i = 0; i < tries; i++) {
    calls++;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch { throw new Error(`JSON 아님 (HTTP ${res.status}) ${text.slice(0, 80)}`); }
      const err = json?.OpenAPI_ServiceResponse?.cmmMsgHeader;
      if (err) throw Object.assign(new Error(err.returnAuthMsg || err.errMsg), { fatal: true });
      const head = json?.response?.header;
      if (head && head.resultCode !== '00') throw Object.assign(new Error(head.resultMsg), { fatal: head.resultCode === '03' });
      const items = json?.response?.body?.items;
      return Array.isArray(items) ? items : items?.item ?? [];
    } catch (e) {
      if (e.fatal || i === tries - 1) throw e;
      await sleep(800 * (i + 1));
    }
  }
}
async function pool(list, n, fn) {
  const out = new Array(list.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); }
  }));
  return out;
}
const safe = async (label, fn) => {
  try { return await fn(); } catch (e) { console.warn(`  ⚠ ${label}: ${e.message}`); return null; }
};

// ── 지역별 수집 ─────────────────────────────────────────────
const now = kstNow();
const vb = vilageBase(now);
const nb = ncstBase(now);

async function getNow(g) {
  const items = await api('/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst', {
    dataType: 'JSON', numOfRows: 20, pageNo: 1, base_date: nb.date, base_time: nb.time, nx: g.nx, ny: g.ny,
  });
  const v = Object.fromEntries(items.map((x) => [x.category, Number(x.obsrValue)]));
  return { time: `${nb.date}${nb.time}`, t: v.T1H, reh: v.REH, rn1: v.RN1, pty: v.PTY, wsd: v.WSD, vec: v.VEC };
}

async function getHourly(g) {
  const items = await api('/1360000/VilageFcstInfoService_2.0/getVilageFcst', {
    dataType: 'JSON', numOfRows: 1200, pageNo: 1, base_date: vb.date, base_time: vb.time, nx: g.nx, ny: g.ny,
  });
  const byTime = new Map();
  const tmn = {}, tmx = {};
  for (const x of items) {
    const k = `${x.fcstDate}${x.fcstTime}`;
    if (!byTime.has(k)) byTime.set(k, { dt: k });
    const o = byTime.get(k);
    const v = x.fcstValue;
    switch (x.category) {
      case 'TMP': o.tmp = Number(v); break;
      case 'SKY': o.sky = Number(v); break;
      case 'PTY': o.pty = Number(v); break;
      case 'POP': o.pop = Number(v); break;
      case 'PCP': o.pcp = v; break;
      case 'SNO': o.sno = v; break;
      case 'REH': o.reh = Number(v); break;
      case 'WSD': o.wsd = Number(v); break;
      case 'VEC': o.vec = Number(v); break;
      case 'TMN': tmn[x.fcstDate] = Number(v); break;
      case 'TMX': tmx[x.fcstDate] = Number(v); break;
    }
  }
  const hourly = [...byTime.values()].sort((a, b) => a.dt.localeCompare(b.dt));
  return { base: `${vb.date}${vb.time}`, hourly, tmn, tmx };
}

function shortDaily(h) {
  const days = {};
  for (const o of h.hourly) {
    const d = o.dt.slice(0, 8);
    const hh = Number(o.dt.slice(8, 10));
    const day = (days[d] ??= { date: d, temps: [], pops: { am: 0, pm: 0 }, am: null, pm: null });
    if (o.tmp != null) day.temps.push(o.tmp);
    const half = hh < 12 ? 'am' : 'pm';
    day.pops[half] = Math.max(day.pops[half], o.pop ?? 0);
    if (hh === 9) day.am = { sky: o.sky, pty: o.pty };
    if (hh === 15) day.pm = { sky: o.sky, pty: o.pty };
  }
  return Object.values(days).map((d) => ({
    date: d.date,
    min: h.tmn[d.date] ?? (d.temps.length ? Math.min(...d.temps) : null),
    max: h.tmx[d.date] ?? (d.temps.length ? Math.max(...d.temps) : null),
    amPop: d.pops.am, pmPop: d.pops.pm,
    am: d.am, pm: d.pm, source: 'short', hours: d.temps.length,
  }));
}

const midCache = new Map();
async function getMid(path, regId) {
  const key = path + regId;
  if (midCache.has(key)) return midCache.get(key);
  const p = (async () => {
    for (const tmFc of midCandidates(now)) {
      try {
        const items = await api(path, { dataType: 'JSON', numOfRows: 10, pageNo: 1, regId, tmFc });
        if (items.length) return { tmFc, item: items[0] };
      } catch (e) { if (!/NO_DATA/.test(e.message)) throw e; }
    }
    throw new Error('중기예보 자료 없음');
  })();
  midCache.set(key, p);
  return p;
}

function midDaily(land, ta) {
  if (!land || !ta) return [];
  const base = land.tmFc.slice(0, 8);
  const baseDate = new Date(Date.UTC(+base.slice(0, 4), +base.slice(4, 6) - 1, +base.slice(6, 8)));
  const L = land.item, T = ta.item, out = [];
  for (let n = 3; n <= 10; n++) {
    if (T[`taMin${n}`] == null && L[`wf${n}Am`] == null && L[`wf${n}`] == null) continue;
    const d = new Date(baseDate.getTime() + n * 864e5);
    out.push({
      date: ymd(d),
      min: T[`taMin${n}`] ?? null, max: T[`taMax${n}`] ?? null,
      amWf: L[`wf${n}Am`] ?? L[`wf${n}`] ?? null, pmWf: L[`wf${n}Pm`] ?? L[`wf${n}`] ?? null,
      amPop: L[`rnSt${n}Am`] ?? L[`rnSt${n}`] ?? null, pmPop: L[`rnSt${n}Pm`] ?? L[`rnSt${n}`] ?? null,
      source: 'mid',
    });
  }
  return out;
}

async function getLiving(op, areaNo) {
  // 생활기상지수 V5: 가장 최근 발표 시각부터 거꾸로 시도
  for (let back = 0; back <= 12; back += 3) {
    const t = addH(now, -back);
    const time = `${ymd(t)}${pad(t.getUTCHours())}`;
    try {
      const items = await api(`/1360000/LivingWthrIdxServiceV5/${op}`, { dataType: 'JSON', numOfRows: 10, pageNo: 1, areaNo, time }, { tries: 2 });
      if (items.length) {
        const it = items[0];
        const series = [];
        for (let h = 0; h <= 75; h += 3) if (it[`h${h}`] !== undefined && it[`h${h}`] !== '') series.push({ h, v: Number(it[`h${h}`]) });
        return { date: it.date, series };
      }
    } catch (e) { if (!/NO_DATA/.test(e.message)) throw e; }
  }
  return null;
}

// 미세먼지 (에어코리아 대기오염정보) — 활용신청이 되어 있을 때만 동작
const airBySido = new Map();
let airWarned = 0;
async function getAirSido(sido) {
  if (airBySido.has(sido)) return airBySido.get(sido);
  const p = api('/B552584/ArpltnInforInqireSvc/getCtprvnRltmMesureDnsty', {
    returnType: 'json', numOfRows: 200, pageNo: 1, sidoName: sido, ver: '1.0',
  }, { tries: 2, key: AIR_KEY });
  airBySido.set(sido, p);
  return p;
}
function pickAir(items, region) {
  const ok = items.filter((x) => Number.isFinite(Number(x.pm10Value)) || Number.isFinite(Number(x.pm25Value)));
  if (!ok.length) return null;
  const nums = (k) => ok.map((x) => Number(x[k])).filter(Number.isFinite);
  const avg = (a) => (a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null);
  return { pm10: avg(nums('pm10Value')), pm25: avg(nums('pm25Value')), o3: nums('o3Value').length ? +(nums('o3Value').reduce((s, v) => s + v, 0) / nums('o3Value').length).toFixed(3) : null, stations: ok.length, time: ok[0].dataTime, sido: region.sido };
}

async function collect(region) {
  const g = toGrid(region.lat, region.lon);
  console.log(`· ${region.name} (nx ${g.nx}, ny ${g.ny})`);
  const [nowObs, hourly, land, ta, uv, diff, airItems] = await Promise.all([
    safe(`${region.name} 실황`, () => getNow(g)),
    safe(`${region.name} 단기예보`, () => getHourly(g)),
    safe(`${region.name} 중기육상`, () => getMid('/1360000/MidFcstInfoService/getMidLandFcst', region.midLand)),
    safe(`${region.name} 중기기온`, () => getMid('/1360000/MidFcstInfoService/getMidTa', region.midTa)),
    safe(`${region.name} 자외선`, () => getLiving('getUVIdxV5', region.areaNo)),
    safe(`${region.name} 대기정체`, () => getLiving('getAirDiffusionIdxV5', region.areaNo)),
    getAirSido(region.sido).catch((e) => { if (!airWarned++) console.warn(`  ⚠ 미세먼지(에어코리아): ${e.message} — 활용신청·승인 상태를 확인하세요`); return null; }),
  ]);
  const today = ymd(now);
  // 자료가 6시간 미만인 마지막 날은 빼고 중기예보로 채웁니다
  const sd = (hourly ? shortDaily(hourly) : []).filter((d) => d.date === today || d.hours >= 6);
  const md = midDaily(land, ta).filter((d) => !sd.some((s) => s.date === d.date));
  return {
    id: region.id, name: region.name, full: region.full, lat: region.lat, lon: region.lon, grid: g,
    now: nowObs,
    hourlyBase: hourly?.base ?? null,
    hourly: hourly?.hourly ?? [],
    daily: [...sd, ...md],
    midTmFc: land?.tmFc ?? null,
    uv, airDiffusion: diff,
    air: airItems ? pickAir(airItems, region) : null,
  };
}

async function getWarnings() {
  const [status, list] = await Promise.all([
    safe('특보 현황', () => api('/1360000/WthrWrnInfoService/getPwnStatus', { dataType: 'JSON', numOfRows: 10, pageNo: 1 })),
    safe('특보 목록', () => {
      const from = ymd(addH(now, -24 * 3));
      return api('/1360000/WthrWrnInfoService/getWthrWrnList', { dataType: 'JSON', numOfRows: 20, pageNo: 1, stnId: 108, fromTmFc: from, toTmFc: ymd(now) });
    }),
  ]);
  const s = status?.[0];
  return {
    tmFc: s?.tmFc ? String(s.tmFc) : null,
    tmEf: s?.tmEf ? String(s.tmEf) : null,
    active: s?.t6 ?? null,
    preliminary: s?.t7 ?? null,
    other: s?.other ?? null,
    recent: (list ?? []).map((x) => ({ tmFc: String(x.tmFc), title: x.title })),
  };
}

// ── 실행 ────────────────────────────────────────────────────
console.log(`하늘창 데이터 수집 시작 — 단기예보 ${vb.date} ${vb.time}, 실황 ${nb.date} ${nb.time}`);
const cities = await pool(REGIONS, 4, collect);

// 생활지수가 없는 지역은 가장 가까운 지역 값을 빌려 쓰고 출처를 남깁니다
const dist = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180));
for (const field of ['uv', 'airDiffusion']) {
  for (const c of cities) {
    if (c[field]) continue;
    const near = cities.filter((o) => o[field] && !o[field].from).sort((a, b) => dist(a, c) - dist(b, c))[0];
    if (near) c[field] = { ...near[field], from: near.name };
  }
}
const warnings = await getWarnings();

const okCount = cities.filter((c) => c.now || c.hourly.length).length;
if (okCount === 0) {
  console.error('❌ 모든 지역에서 날씨 자료를 받지 못했습니다. 인증키나 API 상태를 확인하세요.');
  process.exit(1);
}

const data = {
  updatedAt: new Date().toISOString(),
  source: '기상청 · 한국환경공단(에어코리아) / 공공데이터포털',
  airAvailable: cities.some((c) => c.air),
  warnings,
  cities,
};
await mkdir('site/data', { recursive: true });
await writeFile(OUT, JSON.stringify(data));
console.log(`✅ 완료: ${okCount}/${cities.length}개 지역, API 호출 ${calls}회 → ${OUT}`);
