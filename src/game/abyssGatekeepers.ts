import type { FighterSpriteId, MoveId } from './types';
import { ORIGIN_PLAYER_COUNTER_BONUS, ORIGIN_REPEAT_COUNTER_BONUS, ORIGIN_REPEAT_COUNTER_MIN_POWER } from './originDuel';

export const METATRON_OVERLOAD_HOOK_REACH = 1;

interface GatekeeperGimmick {
  name: string;
  rule: string;
  counter: string;
  revealedMove?: MoveId;
}

const GIMMICKS: Partial<Record<FighterSpriteId, GatekeeperGimmick>> = {
  blackbeard: {
    name: '갑판 대포의 심지',
    rule: '대포를 쏘기 전에 심지가 공개됩니다. 같은 박자에 먼저 맞으면 대포가 불발되고 빈틈이 생깁니다.',
    counter: '공개된 대포 박자에 잽으로 불을 끄세요. 럼주로 생긴 실드는 훅으로 깹니다.',
    revealedMove: 'cannon_blast',
  },
  count_volt: {
    name: '보일러 압력 밸브',
    rule: '보일러의 반사방벽이 파쇄되면 증기가 빠져 다음 증기 캐논이 불발됩니다.',
    counter: '훅으로 반사방벽을 깨고 추격하세요. 아직 압력이 남은 캐논은 1칸 밀착으로 피합니다.',
    revealedMove: 'boiler_guard',
  },
  dracula: {
    name: '은탄 낙인',
    rule: '드라큘라의 타격을 위빙으로 피하면 은탄 낙인이 새겨져, 드라큘라가 다음에 맞힌 한 타의 흡혈이 차단됩니다.',
    counter: '위빙으로 흡혈을 끊고 노출된 박자에 카운터를 넣으세요.',
  },
  ramses: {
    name: '견인 줄 절단',
    rule: '붕대 견인 박자가 공개됩니다. 3칸 이상에서 먼저 타격하면 붕대 견인이 끊깁니다.',
    counter: '4칸에서 잽으로 전진해 3칸에 맞히면 견인을 끊습니다. 1칸에서 턴을 끝내면 모래 침식이 걸립니다.',
    revealedMove: 'mummy_bind',
  },
  bahamut: {
    name: '용린 아래 심장',
    rule: '훅으로 용린을 파쇄하면 핵이 드러납니다. 다음 어퍼컷 적중은 핵을 쳐 피해 +4를 얻습니다.',
    counter: '1칸에서 브레스를 피하고 훅 → 어퍼컷을 연결하세요.',
  },
  freyja: {
    name: '얼음 왕관',
    rule: '서리가 남아 있을 때 어퍼컷을 적중시켜 해동하면 왕관이 깨져 추가 피해 +3과 프레이야 탄창 −1이 발생합니다.',
    counter: '서리가 쌓였으면 먼저 어퍼컷을 맞히세요. 백색 폭풍은 선공 타격으로 끊을 수 있습니다.',
  },
  royal_flush: {
    name: '판돈 회수',
    rule: '치명타 세금이 대기 중일 때 비치명타 훅으로 방패를 깨면 세금이 사라지고 탄창 1발을 돌려받습니다.',
    counter: '세금 표시가 떠 있으면 적이 때리기 전에 훅으로 칩 실드를 깨세요.',
  },
  dagon: {
    name: '세 박자의 침묵',
    rule: '심연 간파로 적 행동을 모두 읽은 턴에 서로 다른 기술 세 개를 배치하면 다음 턴 첫 기술 봉인이 사라집니다.',
    counter: '위빙·훅 파쇄·카운터 잽으로 간파한 다음, 세 종류의 기술을 섞어 봉인을 푸세요.',
  },
  metatron: {
    name: '광륜 과부하 · 치명타 봉인',
    revealedMove: 'judgment_ray',
    rule: '비치명타 마무리는 HP 1에서 두 번 막힙니다. 두 번 막히면 다음 적중은 확정 치명타입니다.',
    counter: '2칸 안에서 선공으로 최후 심판을 끊으세요. 다음 두 박자의 첫 후속타는 확정 명중하고 훅은 3칸까지 닿습니다. 봉인 중에는 확정 치명타입니다.',
  },
  origin: {
    name: '무한 탄창 · 전진 잽',
    rule: '전진 잽과 관통 카운터를 쓰며, 플레이어가 위빙을 반복하면 박자를 바꿉니다. 제자리 카운터 잽은 3칸 이상에서 빗나가며 공격 기회를 엽니다. 공격을 헛치면 초대의 반격이 장전됩니다.',
    counter: `위빙 뒤 반격으로 압박 돌파 피해 +${ORIGIN_PLAYER_COUNTER_BONUS}. 화력 돌파 Lv${ORIGIN_REPEAT_COUNTER_MIN_POWER} 이상은 같은 턴이나 바로 다음 턴에 위빙 반격을 이어가면 보너스 +${ORIGIN_REPEAT_COUNTER_BONUS}.`,
  },
};

export function getAbyssGatekeeper(id: FighterSpriteId): GatekeeperGimmick | undefined {
  return GIMMICKS[id];
}
