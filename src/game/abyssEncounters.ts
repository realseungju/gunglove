import type { RealmId } from './types';
import { ORIGIN_DUEL_ACCENT, ORIGIN_DUEL_NAME } from './originDuel';

export type AbyssBody = 'captain' | 'knight' | 'walker' | 'turret' | 'roller' | 'hound' | 'wraith' |
  'crab' | 'golem' | 'obelisk' | 'winged' | 'serpent' | 'orb' | 'drone' | 'octopus' |
  'dreadnought' | 'steamLord' | 'vampire' | 'sphinx' | 'leviathan' | 'iceQueen' | 'roulette' |
  'deepGod' | 'archangel' | 'mirror';
export type AbyssGear = 'cannon' | 'blade' | 'hook' | 'rifle' | 'shield' | 'drill' | 'chains' |
  'spear' | 'prism' | 'claws' | 'hammer' | 'saw' | 'crossbow' | 'cards' | 'lantern' | 'fan' | 'staff' | 'bell';

type Encounter = readonly [name: string, body: AbyssBody, gear: AbyssGear, accent?: string];
type RealmEncounters = readonly [Encounter, Encounter, Encounter, Encounter, Encounter, Encounter, Encounter, Encounter, Encounter, Encounter];
const ENCOUNTERS: Record<RealmId, RealmEncounters> = {
  corsair: [
    ['유령선 포수', 'captain', 'cannon'], ['갈고리 선상 돌격수', 'crab', 'hook', '#a7f3d0'],
    ['안개 갑판 저격수', 'wraith', 'rifle', '#a5f3fc'], ['닻사슬 갑판수', 'golem', 'chains'],
    ['돛대 쇠뇌수', 'winged', 'crossbow', '#dcfce7'], ['썩은 돛 순찰꾼', 'walker', 'blade'],
    ['조난등 포격수', 'turret', 'lantern', '#fbbf24'], ['흑조 해상기병', 'drone', 'spear'],
    ['침몰닻 포식자', 'hound', 'claws', '#86efac'], ['해적왕 블랙비어드', 'dreadnought', 'cannon', '#fb923c'],
  ],
  steampunk: [
    ['황동 증기 골렘', 'golem', 'hammer'], ['리벳 해체기', 'walker', 'saw', '#fdba74'],
    ['압력포 자동인형', 'turret', 'cannon', '#67e8f9'], ['철판 압착기', 'roller', 'drill', '#f97316'],
    ['굴뚝 감시기', 'drone', 'rifle', '#a5f3fc'], ['안전밸브 집행관', 'knight', 'shield'],
    ['압력계 구체', 'orb', 'prism', '#facc15'], ['연소실 파수탑', 'obelisk', 'lantern', '#fb7185'],
    ['배관 절단자', 'crab', 'claws', '#fcd34d'], ['볼트 백작', 'steamLord', 'cannon', '#fef08a'],
  ],
  gothic: [
    ['진홍의 흡혈귀', 'captain', 'blade'], ['핏안개 추격자', 'hound', 'claws'],
    ['은관 박쥐술사', 'winged', 'staff', '#d8b4fe'], ['납골당 철갑기사', 'knight', 'chains', '#fda4af'],
    ['장송 등불령', 'wraith', 'lantern', '#fde68a'], ['월광 석상', 'golem', 'hammer'],
    ['검은 관의 사수', 'obelisk', 'rifle', '#c4b5fd'], ['피의 성배 감시안', 'orb', 'prism'],
    ['송곳니 벽기어', 'crab', 'claws', '#f0abfc'], ['진조 드라큘라', 'vampire', 'fan', '#ff476f'],
  ],
  pharaoh: [
    ['아누비스 수호자', 'knight', 'spear'], ['사구 쇠갈고리병', 'serpent', 'hook', '#fb923c'],
    ['석관 태양포병', 'turret', 'cannon', '#fef08a'], ['붕대 투견', 'hound', 'chains'],
    ['사막 매 정찰기', 'winged', 'crossbow', '#67e8f9'], ['모래 늪 보행상', 'walker', 'shield'],
    ['공중 태양석', 'orb', 'prism', '#facc15'], ['흐르는 석관', 'wraith', 'staff', '#fde68a'],
    ['황금 전갈', 'crab', 'claws', '#fb923c'], ['불멸의 파라오 람세스', 'sphinx', 'staff', '#fef08a'],
  ],
  dragon: [
    ['용혈 기사', 'knight', 'shield'], ['흑요석 발톱병', 'hound', 'claws'],
    ['화구 분사룡', 'winged', 'cannon', '#fde047'], ['단층 용암벌레', 'serpent', 'saw', '#fb7185'],
    ['용암 분화 포대', 'turret', 'cannon', '#fb923c'], ['재의 대검 거인', 'golem', 'blade'],
    ['화산탄 부유핵', 'orb', 'prism', '#fda4af'], ['불씨 석릉', 'obelisk', 'staff'],
    ['검댕 집게룡', 'crab', 'claws', '#fcd34d'], ['화염 고룡 바하무트', 'leviathan', 'claws', '#fff184'],
  ],
  frost: [
    ['빙하 파수꾼', 'knight', 'spear'], ['서리 엄니 사냥꾼', 'hound', 'claws'],
    ['빙판 파편술사', 'wraith', 'prism', '#93c5fd'], ['얼음 송곳니 게', 'crab', 'claws'],
    ['눈사태 포대', 'turret', 'cannon', '#f0f9ff'], ['빙산 방패 거인', 'golem', 'shield'],
    ['눈보라 매', 'winged', 'crossbow', '#bfdbfe'], ['동결 지층 기둥', 'obelisk', 'bell'],
    ['빙굴 지네', 'serpent', 'drill', '#a5f3fc'], ['빙결 여왕 프레이야', 'iceQueen', 'prism', '#f0fbff'],
  ],
  casino: [
    ['네온 테이블 딜러', 'captain', 'cards'], ['잭팟 경호원', 'golem', 'hammer', '#facc15'],
    ['네온 카드 사수', 'drone', 'cards', '#f0abfc'], ['룰렛 스피너', 'roller', 'saw', '#2dd4bf'],
    ['칩 환전 포대', 'turret', 'cannon'], ['트럼프 방패 기사', 'knight', 'shield', '#fda4af'],
    ['하우스 미러볼', 'orb', 'prism', '#a5f3fc'], ['슬롯머신 거미', 'walker', 'rifle'],
    ['스페이드 집행자', 'crab', 'blade', '#e879f9'], ['딜러 로얄 플러시', 'roulette', 'fan', '#fef08a'],
  ],
  abyss: [
    ['심해의 사도', 'wraith', 'staff'], ['산호 갑주 집행관', 'golem', 'shield'],
    ['심해 종지기', 'obelisk', 'bell', '#c4b5fd'], ['협곡의 쇠집게', 'crab', 'claws'],
    ['아귀 등불 유생', 'hound', 'lantern', '#fcd34d'], ['밀물의 촉수 떼', 'octopus', 'hook'],
    ['심해 사슬뱀', 'serpent', 'chains', '#67e8f9'], ['잔향 부표', 'orb', 'bell', '#c4b5fd'],
    ['갑판을 문 잠수기', 'walker', 'drill'], ['심연의 군주 다곤', 'deepGod', 'bell', '#d8b4fe'],
  ],
  ark: [
    ['성역의 집행기', 'knight', 'blade'], ['성역 창기병', 'walker', 'spear'],
    ['천공 광륜포수', 'turret', 'prism', '#fef3c7'], ['황금 톱니 주행기', 'roller', 'saw'],
    ['고리 전령기', 'drone', 'fan', '#bae6fd'], ['쌍날개 감찰기', 'winged', 'crossbow'],
    ['천공 회전석', 'orb', 'staff', '#e0f2fe'], ['서약의 경비탑', 'obelisk', 'shield'],
    ['성역 발굽 파수꾼', 'hound', 'hammer', '#fde68a'], ['대천사 메타트론', 'archangel', 'blade', '#fef9c3'],
  ],
  void: [
    ['성좌의 직조자', 'wraith', 'staff'], ['사건지평선 포식자', 'hound', 'blade'],
    ['망각 유성포수', 'turret', 'cannon', '#f0abfc'], ['황도 왜곡수', 'serpent', 'claws'],
    ['흩어진 별의 눈', 'orb', 'prism', '#ddd6fe'], ['검은 위성 기사', 'knight', 'shield'],
    ['끝없는 밤의 부유체', 'octopus', 'chains', '#67e8f9'], ['잔광 탐사체', 'drone', 'rifle'],
    ['붕괴 전령', 'winged', 'spear', '#c4b5fd'], [ORIGIN_DUEL_NAME, 'mirror', 'claws', ORIGIN_DUEL_ACCENT],
  ],
};

const ORDER: RealmId[] = ['corsair', 'steampunk', 'gothic', 'pharaoh', 'dragon', 'frost', 'casino', 'abyss', 'ark', 'void'];

export function getAbyssEncounter(floor: number | undefined) {
  if (floor === undefined || !Number.isInteger(floor) || floor < 101 || floor > 200) return null;
  const offset = floor - 101;
  const realm = ORDER[Math.floor(offset / 10)];
  const [name, body, gear, accent] = ENCOUNTERS[realm][offset % 10];
  return { name, body, gear, accent, realm, boss: offset % 10 === 9 };
}
