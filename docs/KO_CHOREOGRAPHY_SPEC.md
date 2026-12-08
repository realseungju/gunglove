# GUNGLOVE — 고유 K.O. 액션 연출 & 도트 스프라이트 파이프라인 기획서

> **목표**: 정지 포즈 회전("종이조각 날림")을 폐기하고, **무기별 4막 2인 안무(공격자 + 피격자)**와 **64×64 도트 스프라이트 시트 규격**을 확립한다.
> - **Phase 1 (즉시 반영)**: 타임라인 기반 KO 안무 엔진 + 전용 다관절 픽셀 포즈 + `SpriteSheet` 자동 로더 구현
> - **Phase 2 (로컬 오픈소스 에셋 교체)**: RTX 5060 Ti 16GB ComfyUI + 공통 OpenPose 뼈대 + 상업 OK 모델/Pixel Art LoRA + `tools/pixelize_sheet.py` 자동 변환으로 6캐릭터 실제 도트 시트 교체

---

## 1. 4막 공통 K.O. 구조

| 막 | 시간 | 배속 | 카메라 & 연출 |
|---|---|---|---|
| **1막: 예비·접근** | `0.00~0.20s` | `1.0x` | 1.12x 줌인, 배경 디밍, 공격자 전용 자세(`upper_crouch` / `sniper_kneel` 등) |
| **2막: 결정타 임팩트** | `0.20~0.42s` | **히트스톱 0.22s** | 흑백 반전 임팩트 프레임 + 1.28x 줌 + 전용 피격 포즈(`ko_chin_snap` / `ko_crumple`) + 보스 소품 이탈 |
| **3막: 초슬로모션 피격·비행** | `0.42~1.85s` | **`0.14x~0.18x`** | 피격자 중심 카메라 추적, 회전 없이 전용 체공/휘청임 프레임(`ko_air_up` → `ko_air_apex` / `ko_kneel`) |
| **4막: 털썩 착지 & 기절** | `1.85~2.65s` | `0.55x → 1.0x` | 매트 슬램(`ko_down`) + 바운스 1회 + 먼지·로프 진동 + 공격자 피니시 포즈 + 기절 별 루프 |

## 2. 4대 무기 고유 K.O. 안무표

1. **어퍼컷 — 샷건 (`SKY UPPERCUT K.O.`)**
   - 공격자: 낮게 파고듦(`upper_crouch`) → **점프하며 턱 올려치기(`upper_jump`)** → 공중 체공 후 착지·총구 연기(`upper_land`)
   - 피격자: 턱 들리며 뒤로 꺾임(`ko_chin_snap`, 치아/땀 스파크) → **수직 상승(`ko_air_up`)** → 정점 무중력(`ko_air_apex`) → **등으로 털썩 추락(`ko_down`)** → 바운스 1회 + 기절 별
2. **라이트 — 저격총 (`DEADEYE ROPE K.O.`)**
   - 공격자: 무릎 굽혀 레이저 락온(`sniper_kneel`) → 관통 사격(`cross`) + 슬로모션 황금 탄피 회전
   - 피격자: 복부 ㄷ자 접힘(`ko_crumple`) → 수평으로 밀려 **코너 로프에 처박힘**(로프 크게 휨) → 앞으로 고꾸라져 `ko_kneel` → `ko_down` 기절
3. **훅 — 기관단총 (`RAPID BARRAGE K.O.`)**
   - 공격자: 좌(`hook_left`) → 우(`hook_right`) → 결정타 훅 **3연타 난사**, 타격마다 3단계 줌인 (`1.10 → 1.18 → 1.28x`)
   - 피격자: `ko_stagger_l` → `ko_stagger_r` → 반 바퀴 휘청이며 `ko_kneel`(무릎 꺾임) → 앞으로 푹 쓰러짐(`ko_down`)
4. **잽 — 권총 (`COUNTER SNAP K.O.`)**
   - 공격자: 번개 잽(`jab`) 직후 **등 돌리며 쿨하게 가드 내림(`cool_turn`)**, 황금 탄피 1개 포물선 낙하
   - 피격자: **0.35초 서서 굳음(`ko_frozen`, 땀방울·눈 풀림)** → 탄피 바닥 착지 타이밍에 `ko_kneel` → 뒤로 통나무처럼 `ko_down` 쿵!

### 보스별 K.O. 이탈 소품 (`KoProp`)
- **레오니다스 (스파르타)**: 청동 투구(붉은 깃털)가 포물선으로 튕겨 날아가 바닥에 구름
- **쿠로가네 (사무라이)**: 삿갓(kasa)이 공중으로 붕 떴다가 팔랑팔랑 내려와 얼굴 옆에 안착
- **매그넘 킹 (챔피언)**: 황금 왕관이 공중 회전 후 매트 위를 데굴데굴 구름
- **디오게네스 (철학자)**: 청록 기(氣) 구슬 파편이 사방으로 흩어짐

---

## 3. 64×64 스프라이트 시트 표준 규격 (`public/sprites/`)

파일 위치: `public/sprites/{spriteId}.png` + `public/sprites/{spriteId}.json`
(`spriteId` ∈ `player`, `rookie`, `spartan`, `samurai`, `philosopher`, `king`)

```json
{
  "frameWidth": 64,
  "frameHeight": 64,
  "anchorX": 32,
  "anchorY": 58,
  "frames": {
    "idle_a": 0, "idle_b": 1, "windup": 2,
    "jab": 3, "cross": 4, "upper": 5, "hook": 6,
    "slip": 7, "guard": 8, "hit": 9,
    "upper_crouch": 10, "upper_jump": 11, "upper_land": 12,
    "sniper_kneel": 13, "hook_left": 14, "hook_right": 15, "cool_turn": 16,
    "ko_chin_snap": 17, "ko_air_up": 18, "ko_air_apex": 19,
    "ko_crumple": 20, "ko_stagger_l": 21, "ko_stagger_r": 22,
    "ko_kneel": 23, "ko_frozen": 24, "ko_down": 25
  }
}
```
- **로더 동작 (`src/render/spriteSheet.ts`)**: 런타임 시작 시 비동기로 `{spriteId}.json` + `.png` 존재 여부를 확인한다. 파일이 준비된 캐릭터는 즉시 PNG 프레임으로 그려지고, 없는 프레임/캐릭터는 프로시저럴 다관절 도트로 자동 폴백한다.

---

## 4. Phase 2 로컬 오픈소스 제작 파이프라인 (RTX 5060 Ti 16GB)

> ⚠️ **라이선스 규칙**: 모바일 수익화(AdMob) 예정이므로 **상업 이용 가능 모델만** 사용 (예: Illustrious-XL v1.1 CreativeML Open RAIL++-M, SDXL Base 1.0, FLUX.1 Schnell Apache-2.0). NoobAI-XL 등 비상업 모델 사용 금지.

1. **공통 OpenPose 마스터 뼈대 1벌 작성** (26프레임 중 보스 공용 18프레임 + 플레이어 피니시 7프레임)
   - 모든 캐릭터가 동일한 `anchorY = 58`, 동일한 턱/무릎/매트 좌표를 공유하도록 OpenPose 스켈레톤 1벌 재사용.
2. **ComfyUI 배치 생성**:
   - Checkpoint (상업 OK) + Pixel Art LoRA + OpenPose ControlNet + 고정 시드 + 캐릭터별 스타일 프롬프트 블록
   - 배경 제거: `BiRefNet` / `rembg` 노드로 투명 PNG 추출
3. **픽셀 그리드 스냅 & 팔레트 양자화 (`tools/pixelize_sheet.py`)**:
   - 생성된 고해상도 프레임 폴더(`raw/{spriteId}/*.png`)를 읽어:
     - 바운딩 박스 기준 발바닥(`anchorY=58`) 정렬
     - Nearest/Mode 다운샘플로 `64×64` 진성 도트 격자화
     - 캐릭터당 20~24색 팔레트 양자화 + 1px 다크 아웃라인 정리
     - 가로 스트립 `public/sprites/{spriteId}.png` + `{spriteId}.json` 자동 출력
4. **마무리 검수 (선택)**: 오픈소스 **LibreSprite** 또는 **Pixelorama**로 눈/무기/기절 표정 1~2px만 손보정.
