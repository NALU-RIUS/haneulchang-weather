// 하늘창에서 제공하는 지역 목록
// lat/lon: 위경도, midLand: 중기 육상예보 구역, midTa: 중기 기온예보 지점,
// sido: 에어코리아 시도명, areaNo: 생활기상지수 행정구역코드
export const REGIONS = [
  { id: 'seoul',     name: '서울',   full: '서울특별시',        lat: 37.5665, lon: 126.9780, midLand: '11B00000', midTa: '11B10101', sido: '서울', areaNo: '1100000000' },
  { id: 'incheon',   name: '인천',   full: '인천광역시',        lat: 37.4563, lon: 126.7052, midLand: '11B00000', midTa: '11B20201', sido: '인천', areaNo: '2800000000' },
  { id: 'suwon',     name: '수원',   full: '경기도 수원시',      lat: 37.2636, lon: 127.0286, midLand: '11B00000', midTa: '11B20601', sido: '경기', areaNo: '4111000000' },
  { id: 'chuncheon', name: '춘천',   full: '강원특별자치도 춘천시', lat: 37.8813, lon: 127.7298, midLand: '11D10000', midTa: '11D10301', sido: '강원', areaNo: '5111000000' },
  { id: 'gangneung', name: '강릉',   full: '강원특별자치도 강릉시', lat: 37.7519, lon: 128.8761, midLand: '11D20000', midTa: '11D20501', sido: '강원', areaNo: '5115000000' },
  { id: 'cheongju',  name: '청주',   full: '충청북도 청주시',    lat: 36.6424, lon: 127.4890, midLand: '11C10000', midTa: '11C10301', sido: '충북', areaNo: '4311000000' },
  { id: 'daejeon',   name: '대전',   full: '대전광역시',        lat: 36.3504, lon: 127.3845, midLand: '11C20000', midTa: '11C20401', sido: '대전', areaNo: '3000000000' },
  { id: 'sejong',    name: '세종',   full: '세종특별자치시',     lat: 36.4800, lon: 127.2890, midLand: '11C20000', midTa: '11C20404', sido: '세종', areaNo: '3611000000' },
  { id: 'jeonju',    name: '전주',   full: '전북특별자치도 전주시', lat: 35.8242, lon: 127.1480, midLand: '11F10000', midTa: '11F10201', sido: '전북', areaNo: '5211000000' },
  { id: 'gwangju',   name: '광주',   full: '광주광역시',        lat: 35.1595, lon: 126.8526, midLand: '11F20000', midTa: '11F20501', sido: '광주', areaNo: '2900000000' },
  { id: 'mokpo',     name: '목포',   full: '전라남도 목포시',    lat: 34.8118, lon: 126.3922, midLand: '11F20000', midTa: '21F20801', sido: '전남', areaNo: '4611000000' },
  { id: 'daegu',     name: '대구',   full: '대구광역시',        lat: 35.8714, lon: 128.6014, midLand: '11H10000', midTa: '11H10701', sido: '대구', areaNo: '2700000000' },
  { id: 'andong',    name: '안동',   full: '경상북도 안동시',    lat: 36.5684, lon: 128.7294, midLand: '11H10000', midTa: '11H10501', sido: '경북', areaNo: '4717000000' },
  { id: 'pohang',    name: '포항',   full: '경상북도 포항시',    lat: 36.0190, lon: 129.3435, midLand: '11H10000', midTa: '11H10201', sido: '경북', areaNo: '4711000000' },
  { id: 'busan',     name: '부산',   full: '부산광역시',        lat: 35.1796, lon: 129.0756, midLand: '11H20000', midTa: '11H20201', sido: '부산', areaNo: '2600000000' },
  { id: 'ulsan',     name: '울산',   full: '울산광역시',        lat: 35.5384, lon: 129.3114, midLand: '11H20000', midTa: '11H20101', sido: '울산', areaNo: '3100000000' },
  { id: 'changwon',  name: '창원',   full: '경상남도 창원시',    lat: 35.2280, lon: 128.6811, midLand: '11H20000', midTa: '11H20301', sido: '경남', areaNo: '4812000000' },
  { id: 'jeju',      name: '제주',   full: '제주특별자치도 제주시', lat: 33.4996, lon: 126.5312, midLand: '11G00000', midTa: '11G00201', sido: '제주', areaNo: '5011000000' },
];

// 위경도 → 기상청 격자(nx, ny) 변환 (기상청 제공 LCC 공식)
export function toGrid(lat, lon) {
  const RE = 6371.00877, GRID = 5.0, SLAT1 = 30.0, SLAT2 = 60.0, OLON = 126.0, OLAT = 38.0, XO = 43, YO = 136;
  const D = Math.PI / 180;
  const re = RE / GRID, slat1 = SLAT1 * D, slat2 = SLAT2 * D, olon = OLON * D, olat = OLAT * D;
  let sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);
  let ra = Math.tan(Math.PI * 0.25 + lat * D * 0.5);
  ra = (re * sf) / Math.pow(ra, sn);
  let theta = lon * D - olon;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  theta *= sn;
  return {
    nx: Math.floor(ra * Math.sin(theta) + XO + 0.5),
    ny: Math.floor(ro - ra * Math.cos(theta) + YO + 0.5),
  };
}
