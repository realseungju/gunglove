import type { AbyssSpecialistId, AbyssSpecialistMoveId, EnemyArchetype, FighterSpriteId, MoveDef, MoveId, RealmId } from './types';

type SpecialistRole = 'vanguard' | 'artillery';
type PatternMove = MoveId | 'signature';
type Attack = Pick<MoveDef, 'name' | 'speed' | 'minRange' | 'maxRange' | 'damage' | 'desc'> &
  Partial<Pick<MoveDef, 'ammoCost' | 'advanceBefore' | 'recoilAfter' | 'knockback' | 'guardBreak' | 'guardPierce' | 'interruptible'>>;

interface SpecialistKit {
  name: string;
  styleTip: string;
  accent: string;
  attack: Attack;
  patterns: [PatternMove, PatternMove, PatternMove][];
}

const KITS: Record<RealmId, Record<SpecialistRole, SpecialistKit>> = {
  corsair: {
    vanguard: {
      name: '갈고리 선상 돌격수', accent: '#34d399',
      styleTip: '갈고리는 먼저 1칸 파고듭니다. 4칸 이상으로 벌리거나 돌진 박자에 위빙하세요.',
      attack: { name: '돛줄 갈고리', speed: 3, minRange: 1, maxRange: 2, damage: 4, advanceBefore: 1, desc: '빠름 · 1칸 접근 후 1~2칸 타격' },
      patterns: [['signature', 'hook', 'guard'], ['step_in', 'signature', 'slip'], ['slip', 'signature', 'hook']],
    },
    artillery: {
      name: '안개 갑판 저격수', accent: '#38bdf8',
      styleTip: '안개 조총은 3칸부터 맞습니다. 파도 이동 뒤 스텝인으로 2칸 안을 잡으세요.',
      attack: { name: '안개 조총', speed: 2, minRange: 3, maxRange: 6, damage: 5, recoilAfter: 1, desc: '3~6칸 사격 후 1칸 후퇴 · 1~2칸 사각' },
      patterns: [['backstep', 'signature', 'musket_volley'], ['musket_volley', 'signature', 'backstep'], ['guard', 'backstep', 'signature']],
    },
  },
  steampunk: {
    vanguard: {
      name: '리벳 해체기', accent: '#fb923c',
      styleTip: '리벳 프레스에 가드를 올리면 깨집니다. 한 박자는 위빙이나 백스텝에 쓰세요.',
      attack: { name: '리벳 프레스', speed: 2, minRange: 1, maxRange: 2, damage: 4, advanceBefore: 1, guardBreak: true, desc: '1칸 접근 후 1~2칸 타격 · 가드·실드 파쇄' },
      patterns: [['signature', 'piston_smash', 'guard'], ['guard', 'signature', 'piston_smash'], ['step_in', 'signature', 'slip']],
    },
    artillery: {
      name: '압력포 자동인형', accent: '#38bdf8',
      styleTip: '압력포는 2~5칸을 노립니다. 한 박자 빠르게 맞혀 포격을 끊거나 1칸 사각을 잡으세요.',
      attack: { name: '압력포 개방', speed: 1, minRange: 2, maxRange: 5, damage: 5, ammoCost: 2, knockback: 1, interruptible: true, desc: '느림 · 2~5칸 포격 · 넉백 1칸 · 선공 피격 시 중단' },
      patterns: [['backstep', 'signature', 'guard'], ['guard', 'signature', 'backstep'], ['piston_smash', 'backstep', 'signature']],
    },
  },
  gothic: {
    vanguard: {
      name: '핏안개 추격자', accent: '#fb7185',
      styleTip: '송곳니와 추격 베기를 정면으로 교환하면 흡혈당합니다. 빠른 돌진을 위빙해 은탄 반격을 여세요.',
      attack: { name: '핏안개 추격 베기', speed: 3, minRange: 1, maxRange: 1, damage: 5, advanceBefore: 1, desc: '빠름 · 1칸 접근 후 밀착 타격' },
      patterns: [['signature', 'blood_fang', 'slip'], ['step_in', 'signature', 'blood_fang'], ['slip', 'signature', 'guard']],
    },
    artillery: {
      name: '은관 박쥐술사', accent: '#c084fc',
      styleTip: '박쥐 침은 가드를 관통합니다. 위빙으로 피하거나 2칸 안으로 붙고 안개 방벽은 훅으로 깨세요.',
      attack: { name: '은관 박쥐 침', speed: 2, minRange: 3, maxRange: 5, damage: 4, guardPierce: true, desc: '3~5칸 투사체 · 가드 관통' },
      patterns: [['crimson_mist', 'signature', 'bat_swarm'], ['signature', 'bat_swarm', 'backstep'], ['guard', 'backstep', 'signature']],
    },
  },
  pharaoh: {
    vanguard: {
      name: '사구 쇠갈고리병', accent: '#fb923c',
      styleTip: '붕대 견인에 끌려오면 철갈고리 사거리입니다. 위빙으로 견인을 피하고 1칸에서 턴을 끝내지 마세요.',
      attack: { name: '사구 철갈고리', speed: 2, minRange: 1, maxRange: 2, damage: 4, guardBreak: true, desc: '1~2칸 근접 공격 · 가드·실드 파쇄' },
      patterns: [['mummy_bind', 'signature', 'guard'], ['signature', 'mummy_bind', 'slip'], ['step_in', 'mummy_bind', 'signature']],
    },
    artillery: {
      name: '석관 태양포병', accent: '#fde047',
      styleTip: '집광탄은 가드를 관통하지만 느립니다. 3~4칸에서 사막 조준 라이트로 먼저 때리세요.',
      attack: { name: '석관 집광탄', speed: 1, minRange: 3, maxRange: 6, damage: 5, ammoCost: 2, guardPierce: true, interruptible: true, desc: '느림 · 3~6칸 · 가드 관통 · 선공 피격 시 중단' },
      patterns: [['sarcophagus_guard', 'signature', 'backstep'], ['backstep', 'signature', 'guard'], ['solar_obelisk', 'sarcophagus_guard', 'signature']],
    },
  },
  dragon: {
    vanguard: {
      name: '흑요석 발톱병', accent: '#fb7185',
      styleTip: '발톱에 넉백되면 다음 용미에 벽꿍당하기 쉽습니다. 링 가운데에서 위빙 후 훅으로 용린을 깨세요.',
      attack: { name: '흑요석 발톱', speed: 3, minRange: 1, maxRange: 1, damage: 5, advanceBefore: 1, knockback: 1, desc: '빠름 · 1칸 접근 후 밀착 타격 · 넉백 1칸' },
      patterns: [['signature', 'tail_whip', 'guard'], ['step_in', 'signature', 'tail_whip'], ['tail_whip', 'slip', 'signature']],
    },
    artillery: {
      name: '화구 분사룡', accent: '#fbbf24',
      styleTip: '불씨 탄막과 용염 브레스 모두 1칸이 사각입니다. 밀착한 다음 훅으로 용린을 깨세요.',
      attack: { name: '화구 불씨 탄막', speed: 2, minRange: 2, maxRange: 4, damage: 4, recoilAfter: 1, desc: '2~4칸 사격 후 1칸 후퇴 · 밀착 사각' },
      patterns: [['signature', 'dragon_breath', 'guard'], ['backstep', 'signature', 'dragon_breath'], ['guard', 'signature', 'backstep']],
    },
  },
  frost: {
    vanguard: {
      name: '서리 엄니 사냥꾼', accent: '#a5f3fc',
      styleTip: '서리 엄니가 붙기 전에 빠른 잽부터 쓰고, 쌓인 서리는 전진 공격이나 어퍼컷으로 녹이세요.',
      attack: { name: '서리 엄니 돌진', speed: 2, minRange: 1, maxRange: 1, damage: 5, advanceBefore: 2, desc: '2칸 돌진 후 밀착 타격' },
      patterns: [['signature', 'hook', 'guard'], ['step_in', 'signature', 'ice_lance'], ['slip', 'signature', 'hook']],
    },
    artillery: {
      name: '빙판 파편술사', accent: '#93c5fd',
      styleTip: '백스텝으로 파편을 피하다 보면 동결됩니다. 앞쪽으로 파고들어 2칸 안에서 얼음막을 피하세요.',
      attack: { name: '빙판 파편막', speed: 2, minRange: 3, maxRange: 5, damage: 5, knockback: 1, desc: '3~5칸 파편 · 넉백 1칸' },
      patterns: [['backstep', 'signature', 'ice_lance'], ['signature', 'guard', 'ice_lance'], ['guard', 'backstep', 'signature']],
    },
  },
  casino: {
    vanguard: {
      name: '잭팟 경호원', accent: '#fbbf24',
      styleTip: '칩 압쇄가 가드를 깨므로 위빙 카운터를 쓰세요. 치명타로 생긴 실드는 훅으로 걷어내세요.',
      attack: { name: '잭팟 칩 압쇄', speed: 2, minRange: 1, maxRange: 2, damage: 4, advanceBefore: 1, guardBreak: true, desc: '1칸 접근 후 1~2칸 · 가드·실드 파쇄' },
      patterns: [['signature', 'hook', 'guard'], ['step_in', 'signature', 'loaded_chip'], ['signature', 'slip', 'hook']],
    },
    artillery: {
      name: '네온 카드 사수', accent: '#e879f9',
      styleTip: '카드 사격의 후퇴를 따라가세요. 2칸 안에서 훅과 다른 기술을 섞으면 하우스 룰 보너스를 받습니다.',
      attack: { name: '네온 카드 사격', speed: 3, minRange: 3, maxRange: 5, damage: 4, recoilAfter: 1, desc: '빠름 · 3~5칸 사격 후 1칸 후퇴' },
      patterns: [['backstep', 'signature', 'loaded_chip'], ['loaded_chip', 'signature', 'guard'], ['guard', 'backstep', 'signature']],
    },
  },
  abyss: {
    vanguard: {
      name: '산호 갑주 집행관', accent: '#2dd4bf',
      styleTip: '보이는 돌진을 위빙해 나머지 행동을 간파하세요. 같은 기술로 매 턴 시작하면 봉인됩니다.',
      attack: { name: '산호 갑주 박치기', speed: 2, minRange: 1, maxRange: 1, damage: 5, advanceBefore: 2, knockback: 1, desc: '2칸 돌진 후 밀착 타격 · 넉백 1칸' },
      patterns: [['signature', 'tentacle_lash', 'guard'], ['step_in', 'tentacle_lash', 'signature'], ['guard', 'signature', 'hook']],
    },
    artillery: {
      name: '심해 종지기', accent: '#a78bfa',
      styleTip: '공명은 느리고 1칸이 사각입니다. 빠른 타격으로 끊고, 턴마다 시동기를 바꾸세요.',
      attack: { name: '가라앉은 종의 공명', speed: 1, minRange: 2, maxRange: 6, damage: 5, ammoCost: 2, interruptible: true, desc: '느림 · 2~6칸 공명 · 선공 피격 시 중단' },
      patterns: [['guard', 'signature', 'tentacle_lash'], ['tentacle_lash', 'backstep', 'signature'], ['backstep', 'signature', 'guard']],
    },
  },
  ark: {
    vanguard: {
      name: '성역 창기병', accent: '#fbbf24',
      styleTip: '돌격창은 안으로 파고들어 가드를 관통합니다. 위빙·잽·훅처럼 서로 다른 세 기술을 배치하세요.',
      attack: { name: '성역 돌격창', speed: 3, minRange: 1, maxRange: 2, damage: 4, advanceBefore: 1, guardPierce: true, desc: '빠름 · 1칸 접근 후 1~2칸 · 가드 관통' },
      patterns: [['signature', 'hook', 'guard'], ['step_in', 'signature', 'arc_blade'], ['guard', 'arc_blade', 'signature']],
    },
    artillery: {
      name: '천공 광륜포수', accent: '#fef3c7',
      styleTip: '광륜포는 3칸부터 맞습니다. 세 기술을 섞어 접근하고, 느린 사격을 선공으로 끊으세요.',
      attack: { name: '천공 광륜포', speed: 1, minRange: 3, maxRange: 6, damage: 6, ammoCost: 2, knockback: 1, interruptible: true, desc: '느림 · 3~6칸 · 넉백 1칸 · 선공 피격 시 중단' },
      patterns: [['backstep', 'signature', 'arc_blade'], ['arc_blade', 'guard', 'signature'], ['guard', 'backstep', 'signature']],
    },
  },
  void: {
    vanguard: {
      name: '사건지평선 포식자', accent: '#a78bfa',
      styleTip: '중력으로 붙은 다음 가드에 기대면 균열에 맞습니다. 위빙 후 빠른 타격을 이어가세요.',
      attack: { name: '사건지평선 균열', speed: 2, minRange: 1, maxRange: 2, damage: 5, guardBreak: true, desc: '1~2칸 · 가드·실드 파쇄' },
      patterns: [['signature', 'star_shard', 'guard'], ['step_in', 'signature', 'hook'], ['slip', 'star_shard', 'signature']],
    },
    artillery: {
      name: '망각 유성포수', accent: '#e879f9',
      styleTip: '유성이 지나가는 3~5칸을 피하세요. 턴 종료 중력으로 거리가 좁혀지면 1~2칸에서 이어서 치세요.',
      attack: { name: '망각 유성탄', speed: 2, minRange: 3, maxRange: 5, damage: 5, recoilAfter: 1, knockback: 1, desc: '3~5칸 · 사격 후 1칸 후퇴 · 넉백 1칸' },
      patterns: [['signature', 'star_shard', 'backstep'], ['backstep', 'signature', 'star_shard'], ['guard', 'star_shard', 'signature']],
    },
  },
};

const ROLES: SpecialistRole[] = ['vanguard', 'artillery'];
const STAMINA: Record<SpecialistRole, number> = { vanguard: 0.90, artillery: 0.82 };
const ARK_STAMINA: Record<SpecialistRole, number> = { vanguard: 0.98, artillery: 0.92 };
const specialists = new Map<FighterSpriteId, { id: AbyssSpecialistId; realm: RealmId; role: SpecialistRole; kit: SpecialistKit; strike: AbyssSpecialistMoveId }>();
export const ABYSS_SPECIALIST_MOVES = {} as Record<AbyssSpecialistMoveId, MoveDef>;

for (const realm of Object.keys(KITS) as RealmId[]) {
  for (const role of ROLES) {
    const id: AbyssSpecialistId = `${realm}_${role}`;
    const strike: AbyssSpecialistMoveId = `${id}_strike`;
    const kit = KITS[realm][role];
    specialists.set(id, { id, realm, role, kit, strike });
    ABYSS_SPECIALIST_MOVES[strike] = {
      id: strike, kind: 'attack', gunLabel: kit.attack.name, shortLabel: kit.attack.name,
      ammoCost: 1, ammoGain: 0, advanceBefore: 0, recoilAfter: 0, knockback: 0,
      playerSelectable: false, accent: kit.accent, ...kit.attack,
    };
  }
}

export function getAbyssSpecialist(id: FighterSpriteId) {
  return specialists.get(id);
}

export function isAbyssSpecialistMove(move: MoveId): move is AbyssSpecialistMoveId {
  return Object.hasOwn(ABYSS_SPECIALIST_MOVES, move);
}

export function getAbyssSpecialistHp(baseHp: number, id: FighterSpriteId): number {
  const specialist = getAbyssSpecialist(id);
  if (!specialist) return baseHp;
  const stamina = specialist.realm === 'ark' ? ARK_STAMINA : STAMINA;
  return Math.round(baseHp * stamina[specialist.role]);
}

export function createAbyssSpecialists(realm: RealmId, base: EnemyArchetype): EnemyArchetype[] {
  return ROLES.map((role) => {
    const kit = KITS[realm][role];
    const id: AbyssSpecialistId = `${realm}_${role}`;
    const strike: AbyssSpecialistMoveId = `${id}_strike`;
    return {
      ...base, id, name: kit.name, styleTip: kit.styleTip,
      passiveDesc: `${kit.attack.name} · ${kit.attack.desc}`,
      patterns: kit.patterns.map((pattern) => pattern.map((move) => move === 'signature' ? strike : move)),
    };
  });
}
