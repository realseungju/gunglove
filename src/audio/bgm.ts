import type { LeagueId } from '../game/types';
import { sfx } from './sfx';

/**
 * GUNGLOVE Original Multi-Channel Retro-Arcade Web Audio BGM Synthesizer & Sequencer.
 *
 * - 7 Theme-Based Stage Tracks (6 campaign leagues + Ascension Tower regular floors)
 * - 13 Unique Boss Themes (all 6 league final bosses + all 7 Ascension Tower super-bosses)
 * - Warm filtered synthesis (square, brass, pluck/shamisen, whistle, organ, bell, saw, punchy bass, multi-kit drums)
 * - Dynamic intensity layer (Phase 2 / low HP / Overdrive boosts BPM + unlocks harmony sparkle & denser drums)
 * - Smooth KO slow-mo / victory ducking and mobile background auto-pause
 * - Zero external audio assets (instant offline playback, tiny APK footprint)
 */

export type BgmTrackId =
  | 'stage_arena'
  | 'stage_western'
  | 'stage_legends'
  | 'stage_martial'
  | 'stage_cyber'
  | 'stage_mythic'
  | 'stage_tower'
  | 'boss_king'
  | 'boss_ricochet'
  | 'boss_ali'
  | 'boss_lubu'
  | 'boss_omega_mkx'
  | 'boss_chronos'
  | 'boss_phantom_joker'
  | 'boss_magnum_emperor'
  | 'boss_leviathan'
  | 'boss_asura'
  | 'boss_zero_day'
  | 'boss_prometheus'
  | 'boss_alpha_omega'
  // 101F~200F Abyss Staircase Realms
  | 'realm_corsair'
  | 'boss_blackbeard'
  | 'realm_steampunk'
  | 'boss_count_volt'
  | 'realm_gothic'
  | 'boss_dracula'
  | 'realm_pharaoh'
  | 'boss_ramses'
  | 'realm_dragon'
  | 'boss_bahamut'
  | 'realm_frost'
  | 'boss_freyja'
  | 'realm_casino'
  | 'boss_royal_flush'
  | 'realm_abyss'
  | 'boss_dagon'
  | 'realm_ark'
  | 'boss_metatron'
  | 'realm_void'
  | 'boss_origin';

export type LeadVoice =
  | 'square'
  | 'brass'
  | 'pluck'
  | 'whistle'
  | 'organ'
  | 'bell'
  | 'saw';

export type BassVoice = 'rock' | 'gallop' | 'funk' | 'taiko' | 'synth' | 'sub';
export type ArpVoice = 'chip' | 'pluck' | 'bell' | 'organ' | 'none';

export interface ParsedStep {
  midi: number | null; // null = rest or continuation
  isHold: boolean; // true if '-'
  lengthSteps: number; // total steps held (for note-on steps)
}

export interface BgmTrackSpec {
  id: BgmTrackId;
  title: string;
  subtitle: string;
  isBoss: boolean;
  bpm: number;
  swing?: number; // 0..0.18 sixteenth-note swing feel
  leadVoice: LeadVoice;
  bassVoice: BassVoice;
  arpVoice: ArpVoice;
  leadGain?: number;
  bassGain?: number;
  arpGain?: number;
  drumGain?: number;
  /** 64 steps (4 bars of 16th notes). '|' ignored, '.' rest, '-' sustain previous note. */
  lead: string;
  bass: string;
  arp: string;
  /** Harmony / Phase-2 extra layer (64 steps) activated when intensity >= 2 */
  harmony: string;
  /**
   * 64-step drum pattern:
   * '.' rest, 'K' kick, 'S' snare, 'H' closed hat, 'O' open hat,
   * 'X' kick+hat, 'B' snare+hat, 'T' low taiko, 'M' high taiko,
   * 'D' taiko+snare, 'C' clock tick, 'W' whip/rimshot
   */
  drums: string;
}

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function noteToMidi(token: string): number | null {
  if (!token || token === '.' || token === '-') return null;
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(token.trim());
  if (!m) {
    throw new Error(`Invalid BGM note token: "${token}"`);
  }
  const base = NOTE_OFFSETS[m[1].toUpperCase()];
  const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const octave = parseInt(m[3], 10);
  return (octave + 1) * 12 + base + accidental;
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function parsePattern(pattern: string): ParsedStep[] {
  const tokens = pattern
    .replace(/\|/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const steps: ParsedStep[] = tokens.map((tok) => {
    if (tok === '.') return { midi: null, isHold: false, lengthSteps: 0 };
    if (tok === '-') return { midi: null, isHold: true, lengthSteps: 0 };
    return { midi: noteToMidi(tok), isHold: false, lengthSteps: 1 };
  });

  for (let i = 0; i < steps.length; i++) {
    if (steps[i].midi !== null) {
      let len = 1;
      while (i + len < steps.length && steps[i + len].isHold) {
        len++;
      }
      steps[i].lengthSteps = len;
    }
  }
  return steps;
}

export function parseDrums(pattern: string): string[] {
  return pattern.replace(/[\s|]/g, '').split('');
}

/**
 * 20 Original Tracks (7 Stage Theme Tracks + 13 Unique Boss Tracks)
 * Every track is strictly 64 steps (4 bars × 16th notes) with A -> A' -> B -> Turnaround phrasing.
 */
export const BGM_TRACKS: Record<BgmTrackId, BgmTrackSpec> = {
  // =========================================================================
  // 7 THEME STAGE TRACKS (Regular League Rounds + Ascension Tower Regular Floors)
  // =========================================================================
  stage_arena: {
    id: 'stage_arena',
    title: '네오 아레나 링',
    subtitle: 'Arena Boxing Rock',
    isBoss: false,
    bpm: 134,
    leadVoice: 'square',
    bassVoice: 'rock',
    arpVoice: 'chip',
    lead:
      'E4 . G4 . A4 . B4 - | . A4 G4 E4 G4 - . . | ' +
      'E4 . G4 . B4 . D5 - | . C5 B4 A4 B4 - . . | ' +
      'C5 . B4 . A4 . G4 - | A4 . G4 . F#4 - E4 . | ' +
      'G4 . A4 . B4 . D5 . | E5 - D5 B4 E4 - . .',
    bass:
      'E2 . E2 . E2 . G2 . | E2 . E2 . B2 . G2 . | ' +
      'E2 . E2 . E2 . G2 . | A2 . G2 . B2 . A2 . | ' +
      'C3 . C3 . C3 . G2 . | D3 . D3 . D3 . A2 . | ' +
      'C3 . C3 . D3 . D3 . | E2 . G2 . B2 . E2 .',
    arp:
      'E3 B3 E4 B3 E3 B3 E4 B3 | E3 B3 G4 B3 E3 B3 E4 B3 | ' +
      'E3 B3 E4 B3 G3 D4 G4 D4 | A3 E4 A4 E4 B3 F#4 B4 F#4 | ' +
      'C3 G3 C4 G3 C3 G3 E4 G3 | D3 A3 D4 A3 D3 A3 F#4 A3 | ' +
      'C3 G3 E4 G3 D3 A3 F#4 A3 | E3 B3 E4 G4 B4 G4 E4 B3',
    harmony:
      'G3 . B3 . C4 . E4 - | . . . . B3 - . . | ' +
      'G3 . B3 . D4 . F#4 - | . E4 D4 C4 D4 - . . | ' +
      'E4 . D4 . C4 . B3 - | C4 . B3 . A3 - G3 . | ' +
      'B3 . C4 . D4 . F#4 . | G4 - F#4 D4 B3 - . .',
    drums:
      'K.H.S.H.K.K.S.H.|K.H.S.H.K.H.S.O.|' +
      'K.H.S.H.K.K.S.H.|K.H.S.H.K.S.K.O.|' +
      'X.H.B.H.K.K.B.H.|X.H.B.H.K.H.B.O.|' +
      'X.H.B.H.K.K.B.K.|X.K.S.S.K.H.S.O.',
  },

  stage_western: {
    id: 'stage_western',
    title: '석양의 총격전',
    subtitle: 'Upbeat Outlaw Gunfight',
    isBoss: false,
    bpm: 136,
    swing: 0.05,
    leadVoice: 'pluck',
    bassVoice: 'gallop',
    arpVoice: 'chip',
    leadGain: 0.25,
    lead:
      'D4 . A3 . F3 . A3 . | D4 . E4 . F4 . E4 D4 | ' +
      'C4 . G3 . E3 . G3 . | C4 . D4 . E4 - D4 C4 | ' +
      'Bb3 . D4 . F4 . D4 . | A3 . C#4 . E4 . G4 F4 | ' +
      'E4 . D4 . C#4 . A3 . | D4 . A3 . D4 - . .',
    bass:
      'D2 D2 A2 D2 F2 D2 A2 D2 | D2 D2 A2 D2 F2 G2 A2 D2 | ' +
      'C2 C2 G2 C2 E2 C2 G2 C2 | C2 C2 G2 C2 E2 G2 A2 G2 | ' +
      'Bb1 Bb1 F2 Bb1 D2 Bb1 F2 Bb1 | A1 A1 E2 A1 C#2 A1 E2 A1 | ' +
      'G2 G2 D3 G2 A2 A2 E3 A2 | D2 D2 A2 D2 D2 . A1 .',
    arp:
      'D3 F3 A3 D4 A3 F3 D3 A2 | D3 F3 A3 D4 F4 D4 A3 F3 | ' +
      'C3 E3 G3 C4 G3 E3 C3 G2 | C3 E3 G3 C4 E4 C4 G3 E3 | ' +
      'Bb2 D3 F3 Bb3 F3 D3 Bb2 F2 | A2 C#3 E3 A3 E3 C#3 A2 E2 | ' +
      'G2 Bb2 D3 G3 A2 C#3 E3 A3 | D3 F3 A3 D4 F4 D4 A3 F3',
    harmony:
      'F4 . D4 . A3 . D4 . | F4 . G4 . A4 . G4 F4 | ' +
      'E4 . C4 . G3 . C4 . | E4 . F4 . G4 - F4 E4 | ' +
      'D4 . F4 . Bb4 . F4 . | C#4 . E4 . A4 . Bb4 A4 | ' +
      'G4 . F4 . E4 . C#4 . | F4 . D4 . F4 - . .',
    drums:
      'K.H.S.H.K.K.S.W.|K.H.S.H.K.K.S.O.|' +
      'K.H.S.H.K.K.S.W.|K.H.S.K.K.S.W.O.|' +
      'X.H.B.W.K.K.B.H.|X.H.B.W.K.K.B.O.|' +
      'X.H.B.H.K.K.B.W.|X.K.S.S.K.W.S.O.',
  },

  stage_legends: {
    id: 'stage_legends',
    title: '골든 챔피언십',
    subtitle: 'Golden Era Boxing Brass',
    isBoss: false,
    bpm: 124,
    swing: 0.06,
    leadVoice: 'brass',
    bassVoice: 'funk',
    arpVoice: 'chip',
    lead:
      'G3 - . G3 Bb3 . C4 . | D4 - . C4 Bb3 . G3 . | ' +
      'F3 - . G3 Bb3 . G3 . | F3 - . . D3 - . . | ' +
      'G3 - . Bb3 C4 . D4 . | F4 - . D4 C4 . Bb3 . | ' +
      'C4 . Bb3 . G3 . F3 . | G3 - - . . . . .',
    bass:
      'G2 . . G2 . G2 Bb2 . | G2 . D2 . F2 . G2 . | ' +
      'F2 . . F2 . F2 G2 . | D2 . . D2 F2 . D2 . | ' +
      'Eb2 . . Eb2 . Eb2 G2 . | F2 . . F2 . F2 A2 . | ' +
      'C3 . Bb2 . G2 . F2 . | G2 . . G2 D2 . G2 .',
    arp:
      '. G3 Bb3 D4 . G3 Bb3 D4 | . G3 Bb3 D4 . F3 A3 C4 | ' +
      '. F3 A3 C4 . F3 A3 C4 | . D3 F3 A3 . D3 F3 A3 | ' +
      '. Eb3 G3 Bb3 . Eb3 G3 Bb3 | . F3 A3 C4 . F3 A3 C4 | ' +
      '. C3 Eb3 G3 . D3 F3 A3 | . G3 Bb3 D4 . G3 Bb3 .',
    harmony:
      'Bb3 - . Bb3 D4 . Eb4 . | F4 - . Eb4 D4 . Bb3 . | ' +
      'A3 - . Bb3 D4 . Bb3 . | A3 - . . F3 - . . | ' +
      'Bb3 - . D4 Eb4 . F4 . | G4 - . F4 Eb4 . D4 . | ' +
      'Eb4 . D4 . Bb3 . A3 . | Bb3 - - . . . . .',
    drums:
      'K.H.S.H.H.K.S.H.|K.K.S.H.H.K.S.O.|' +
      'K.H.S.H.H.K.S.H.|K.H.S.K.K.S.H.O.|' +
      'X.H.B.H.H.K.B.H.|X.K.B.H.H.K.B.O.|' +
      'X.H.B.H.K.K.B.K.|X.K.S.S.K.H.S.O.',
  },

  stage_martial: {
    id: 'stage_martial',
    title: '무림 비무장',
    subtitle: 'Ancient Martial Pentatonic',
    isBoss: false,
    bpm: 132,
    leadVoice: 'pluck',
    bassVoice: 'taiko',
    arpVoice: 'pluck',
    lead:
      'A3 . B3 . C4 - E4 . | F4 . E4 . C4 - B3 . | ' +
      'A3 . C4 . E4 - F4 . | E4 - . . C4 . B3 . | ' +
      'E4 . F4 . A4 - F4 . | E4 . C4 . B3 - A3 . | ' +
      'C4 . B3 . A3 . E3 . | A3 - - . . . . .',
    bass:
      'A2 - . A2 E2 . A2 . | A2 - . E2 A2 . E2 . | ' +
      'F2 - . F2 C2 . F2 . | E2 - . E2 B2 . E2 . | ' +
      'D2 - . D2 A2 . D2 . | C2 - . C2 G2 . C2 . | ' +
      'E2 - . E2 B2 . E2 . | A2 . E2 . A2 - . .',
    arp:
      'A2 E3 A3 E3 C3 E3 A3 E3 | A2 E3 C4 E3 A2 E3 B3 E3 | ' +
      'F2 C3 F3 C3 A2 C3 F3 C3 | E2 B2 E3 B2 E2 B2 G#3 B2 | ' +
      'D2 A2 D3 A2 F2 A2 D3 A2 | C2 G2 C3 G2 E2 G2 C3 G2 | ' +
      'E2 B2 E3 B2 E2 B2 G#3 B2 | A2 E3 A3 C4 E4 C4 A3 E3',
    harmony:
      'E4 . F4 . A4 - C5 . | B4 . A4 . E4 - C4 . | ' +
      'C4 . E4 . A4 - B4 . | A4 - . . E4 . C4 . | ' +
      'A4 . B4 . C5 - B4 . | A4 . E4 . F4 - E4 . | ' +
      'E4 . F4 . E4 . B3 . | C4 - - . . . . .',
    drums:
      'T.M.T.M.T.T.D.M.|T.M.T.M.M.T.D.M.|' +
      'T.M.T.M.T.T.D.M.|T.M.D.M.T.M.D.T.|' +
      'T.M.D.M.T.T.D.M.|T.T.D.M.M.T.D.M.|' +
      'T.M.T.M.T.T.D.D.|T.T.M.M.T.D.T...',
  },

  stage_cyber: {
    id: 'stage_cyber',
    title: '네온 메카 팩토리',
    subtitle: 'Cyberpunk Darksynth',
    isBoss: false,
    bpm: 138,
    leadVoice: 'saw',
    bassVoice: 'synth',
    arpVoice: 'chip',
    lead:
      'F#3 - . A3 B3 . C#4 . | E4 - . C#4 B3 - A3 . | ' +
      'F#3 - . A3 C#4 . B3 . | A3 - . G#3 F#3 - . . | ' +
      'D4 - . C#4 B3 . A3 . | C#4 - . B3 A3 . G#3 . | ' +
      'A3 . B3 . C#4 . E4 . | F#4 - . E4 C#4 - . .',
    bass:
      'F#2 F#2 F#3 F#2 F#2 F#2 F#3 F#2 | F#2 F#2 F#3 F#2 E2 E2 E3 E2 | ' +
      'D2 D2 D3 D2 D2 D2 D3 D2 | C#2 C#2 C#3 C#2 C#2 C#2 C#3 C#2 | ' +
      'D2 D2 D3 D2 D2 D2 D3 D2 | E2 E2 E3 E2 E2 E2 E3 E2 | ' +
      'B1 B1 B2 B1 C#2 C#2 C#3 C#2 | F#2 F#2 F#3 F#2 F#2 . C#2 .',
    arp:
      'F#2 C#3 F#3 A3 F#2 C#3 F#3 A3 | F#2 C#3 F#3 A3 E2 B2 E3 G#3 | ' +
      'D2 A2 D3 F#3 D2 A2 D3 F#3 | C#2 G#2 C#3 F3 C#2 G#2 C#3 F3 | ' +
      'D2 A2 D3 F#3 D2 A2 D3 F#3 | E2 B2 E3 G#3 E2 B2 E3 G#3 | ' +
      'B1 F#2 B2 D3 C#2 G#2 C#3 F3 | F#2 C#3 F#3 A3 C#4 A3 F#3 C#3',
    harmony:
      'A3 - . C#4 D4 . E4 . | F#4 - . E4 D4 - C#4 . | ' +
      'A3 - . C#4 E4 . D4 . | C#4 - . B3 A3 - . . | ' +
      'F#4 - . E4 D4 . C#4 . | E4 - . D4 C#4 . B3 . | ' +
      'C#4 . D4 . E4 . G#4 . | A4 - . G#4 F#4 - . .',
    drums:
      'K.H.S.H.K.H.S.H.|K.H.S.H.K.K.S.O.|' +
      'K.H.S.H.K.H.S.H.|K.H.S.K.K.S.S.O.|' +
      'X.H.B.H.X.H.B.H.|X.H.B.H.X.K.B.O.|' +
      'X.H.B.H.X.K.B.H.|X.K.S.S.K.K.S.O.',
  },

  stage_mythic: {
    id: 'stage_mythic',
    title: '신화의 전당',
    subtitle: 'Mythic Symphonic Metal',
    isBoss: false,
    bpm: 144,
    leadVoice: 'organ',
    bassVoice: 'rock',
    arpVoice: 'pluck',
    lead:
      'C4 - . B3 C4 . D4 . | Eb4 - . D4 C4 - G3 . | ' +
      'Ab3 - . G3 F3 . G3 . | B3 - - . G3 - . . | ' +
      'C4 - . D4 Eb4 . F4 . | G4 - . F4 Eb4 . D4 . | ' +
      'Eb4 . D4 . C4 . B3 . | C4 - - . . . . .',
    bass:
      'C2 C2 C3 C2 C2 C2 G2 C2 | C2 C2 C3 C2 Eb2 Eb2 G2 Eb2 | ' +
      'Ab1 Ab1 Ab2 Ab1 F2 F2 C3 F2 | G1 G1 G2 G1 G1 G1 B1 D2 | ' +
      'C2 C2 C3 C2 Eb2 Eb2 Bb2 Eb2 | F2 F2 C3 F2 G2 G2 D3 G2 | ' +
      'Ab1 Ab1 Eb2 Ab1 G1 G1 D2 G1 | C2 C2 G2 C2 C2 - . .',
    arp:
      'C3 Eb3 G3 C4 G3 Eb3 C3 G2 | C3 Eb3 G3 C4 G3 Eb3 C3 G2 | ' +
      'Ab2 C3 Eb3 Ab3 F2 Ab2 C3 F3 | G2 B2 D3 G3 F3 D3 B2 G2 | ' +
      'C3 Eb3 G3 C4 Eb3 G3 Bb3 Eb4 | F3 Ab3 C4 F4 G3 B3 D4 G4 | ' +
      'Ab3 Eb3 C3 Ab2 G3 D3 B2 G2 | C3 Eb3 G3 C4 Eb4 C4 G3 Eb3',
    harmony:
      'Eb4 - . D4 Eb4 . F4 . | G4 - . F4 Eb4 - C4 . | ' +
      'C4 - . Bb3 Ab3 . Bb3 . | D4 - - . B3 - . . | ' +
      'Eb4 - . F4 G4 . Ab4 . | B4 - . Ab4 G4 . F4 . | ' +
      'G4 . F4 . Eb4 . D4 . | Eb4 - - . . . . .',
    drums:
      'KKH.S.H.KKH.S.H.|KKH.S.H.KKK.S.O.|' +
      'KKH.S.H.KKH.S.H.|KKH.S.K.K.S.S.O.|' +
      'KKH.B.H.KKH.B.H.|KKH.B.H.KKK.B.O.|' +
      'KKH.B.H.KKH.B.K.|KKK.S.S.K.S.S.O.',
  },

  stage_tower: {
    id: 'stage_tower',
    title: '초월의 탑 계단',
    subtitle: 'Ascension Crystal Pulse',
    isBoss: false,
    bpm: 136,
    leadVoice: 'bell',
    bassVoice: 'synth',
    arpVoice: 'bell',
    lead:
      'B3 . D4 . F#4 - E4 . | D4 . B3 . A3 - F#3 . | ' +
      'G3 . B3 . D4 - C#4 . | B3 - . . F#3 - . . | ' +
      'B3 . C#4 . D4 . F#4 . | A4 - . G4 F#4 - D4 . | ' +
      'E4 . D4 . C#4 . A3 . | B3 - - . . . . .',
    bass:
      'B1 . B2 . B1 . F#2 . | B1 . B2 . A1 . A2 . | ' +
      'G1 . G2 . G1 . D2 . | F#1 . F#2 . F#1 . C#2 . | ' +
      'G1 . G2 . A1 . A2 . | B1 . B2 . D2 . D3 . | ' +
      'E2 . E3 . F#2 . F#3 . | B1 . F#2 . B1 - . .',
    arp:
      'B2 F#3 B3 D4 F#3 B3 D4 F#4 | B2 F#3 B3 D4 A2 E3 A3 C#4 | ' +
      'G2 D3 G3 B3 D3 G3 B3 D4 | F#2 C#3 F#3 A#3 C#3 F#3 A#3 C#4 | ' +
      'G2 D3 G3 B3 A2 E3 A3 C#4 | B2 F#3 B3 D4 F#3 B3 D4 F#4 | ' +
      'E2 B2 E3 G3 F#2 C#3 F#3 A#3 | B2 F#3 B3 D4 B3 F#3 D3 B2',
    harmony:
      'D4 . F#4 . B4 - A4 . | F#4 . D4 . C#4 - A3 . | ' +
      'B3 . D4 . G4 - F#4 . | D4 - . . A#3 - . . | ' +
      'D4 . E4 . F#4 . B4 . | C#5 - . B4 A4 - F#4 . | ' +
      'G4 . F#4 . E4 . C#4 . | D4 - - . . . . .',
    drums:
      'K.H.S.H.K.H.S.H.|K.H.S.H.K.K.S.O.|' +
      'K.H.S.H.K.H.S.H.|K.H.S.H.K.S.H.O.|' +
      'X.H.B.H.K.K.B.H.|X.H.B.H.K.H.B.O.|' +
      'X.H.B.H.K.K.B.K.|X.H.S.S.K.H.S.O.',
  },

  // =========================================================================
  // 6 LEAGUE FINAL BOSS TRACKS (Unique Theme for Every League Champion!)
  // =========================================================================
  boss_king: {
    id: 'boss_king',
    title: '매그넘 킹',
    subtitle: 'Heavy Revolver Anthem',
    isBoss: true,
    bpm: 146,
    leadVoice: 'brass',
    bassVoice: 'rock',
    arpVoice: 'chip',
    leadGain: 0.24,
    lead:
      'E3 - F3 . G#3 - B3 . | C4 - B3 G#3 B3 - . . | ' +
      'E4 - D4 . C4 - B3 . | G#3 - F3 E3 F3 - . . | ' +
      'E3 . G#3 . B3 . E4 - | F4 - E4 D4 C4 - B3 . | ' +
      'A3 - G#3 . F3 - G#3 . | E3 - - . B3 . E4 .',
    bass:
      'E2 E2 E2 G#2 E2 E2 B2 E2 | F2 F2 F2 C3 E2 E2 B2 E2 | ' +
      'A2 A2 A2 E3 G2 G2 D3 G2 | F2 F2 F2 C3 E2 E2 B2 E2 | ' +
      'E2 E2 G#2 B2 E2 E2 G#2 B2 | F2 F2 A2 C3 D2 D2 A2 D2 | ' +
      'C2 C2 G2 C2 B1 B1 F#2 B1 | E2 E2 E2 E2 B1 . E2 .',
    arp:
      'E2 G#2 B2 E3 E2 G#2 B2 E3 | F2 A2 C3 F3 E2 G#2 B2 E3 | ' +
      'A2 C3 E3 A3 G2 B2 D3 G3 | F2 A2 C3 F3 E2 G#2 B2 E3 | ' +
      'E2 B2 E3 G#3 E2 B2 E3 G#3 | F2 C3 F3 A3 D2 A2 D3 F3 | ' +
      'C2 G2 C3 E3 B1 F#2 B2 D#3 | E2 G#2 B2 E3 G#3 B3 E4 .',
    harmony:
      'G#3 - A3 . B3 - E4 . | F4 - E4 B3 E4 - . . | ' +
      'G#4 - F4 . E4 - D4 . | B3 - A3 G#3 A3 - . . | ' +
      'G#3 . B3 . E4 . G#4 - | A4 - G#4 F4 E4 - D4 . | ' +
      'C4 - B3 . A3 - B3 . | G#3 - - . E4 . G#4 .',
    drums:
      'K.H.S.H.K.K.S.H.|K.K.S.H.K.H.S.O.|' +
      'X.H.B.H.K.K.B.H.|X.K.B.H.K.S.S.O.|' +
      'KKH.B.H.KKH.B.H.|KKH.B.H.KKK.B.O.|' +
      'X.K.B.K.X.K.B.K.|K.K.S.S.K.S.S.O.',
  },

  boss_ricochet: {
    id: 'boss_ricochet',
    title: '리볼버 "리코셰"',
    subtitle: 'Wild West Bulletstorm',
    isBoss: true,
    bpm: 148,
    swing: 0.04,
    leadVoice: 'brass',
    bassVoice: 'gallop',
    arpVoice: 'pluck',
    leadGain: 0.25,
    lead:
      'A3 . C4 . E4 . A4 . | G#4 . E4 . C4 . B3 . | ' +
      'A3 . B3 . C4 . D4 . | E4 - . D4 C4 . B3 . | ' +
      'F4 . E4 . D4 . C4 . | E4 . D4 . C4 . B3 . | ' +
      'A3 . C4 . E4 . G#4 . | A4 - . E4 A4 - . .',
    bass:
      'A1 A1 E2 A1 C2 A1 E2 A1 | E1 E1 B1 E1 G#1 E1 B1 E1 | ' +
      'F1 F1 C2 F1 D2 D2 A2 D2 | E1 E1 B1 E1 G#1 B1 E2 B1 | ' +
      'F1 F1 C2 F1 F1 F1 C2 F1 | E1 E1 B1 E1 E1 E1 G#1 B1 | ' +
      'D2 D2 A2 D2 E2 E2 B2 E2 | A1 A1 E2 A1 A1 . E1 .',
    arp:
      'A3 C4 E4 A4 E4 C4 A3 E3 | E3 G#3 B3 E4 B3 G#3 E3 B2 | ' +
      'F3 A3 C4 F4 D3 F3 A3 D4 | E3 G#3 B3 E4 G#4 E4 B3 G#3 | ' +
      'F3 A3 C4 F4 A4 F4 C4 A3 | E3 G#3 B3 E4 G#4 E4 B3 G#3 | ' +
      'D3 F3 A3 D4 E3 G#3 B3 E4 | A3 C4 E4 A4 C5 A4 E4 C4',
    harmony:
      'C4 . E4 . A4 . C5 . | B4 . G#4 . E4 . D4 . | ' +
      'C4 . D4 . E4 . F4 . | G#4 - . F4 E4 . D4 . | ' +
      'A4 . G#4 . F4 . E4 . | G#4 . F4 . E4 . D4 . | ' +
      'C4 . E4 . A4 . B4 . | C5 - . A4 C5 - . .',
    drums:
      'K.H.S.W.K.K.S.H.|K.K.S.W.K.H.S.O.|' +
      'X.H.B.W.K.K.B.H.|X.K.B.W.K.S.S.O.|' +
      'KKH.B.W.KKH.B.H.|KKH.B.W.KKK.B.O.|' +
      'X.K.B.W.X.K.B.W.|KKK.S.S.K.W.S.O.',
  },

  boss_ali: {
    id: 'boss_ali',
    title: '무하마드 알리안',
    subtitle: '70s Butterfly Disco-Funk',
    isBoss: true,
    bpm: 118,
    swing: 0.18,
    leadVoice: 'brass',
    bassVoice: 'funk',
    arpVoice: 'chip',
    leadGain: 0.24,
    bassGain: 0.3,
    lead:
      'C4 . . Eb4 F4 . G4 . | . . G4 F4 Eb4 . C4 . | ' +
      'Bb3 . C4 . Eb4 . G4 - | . . F4 Eb4 C4 . . . | ' +
      'F4 . . Eb4 F4 . G4 . | . . Bb4 G4 F4 . Eb4 . | ' +
      'C4 . Eb4 . G4 . Bb4 . | . . G4 Bb4 C5 . . .',
    bass:
      'C2 . C3 . . Bb2 G2 . | C2 . G2 . Bb2 C3 G2 . | ' +
      'Bb1 . Bb2 . . G2 F2 . | C2 . G2 . C3 . Bb2 G2 | ' +
      'F2 . F3 . . Eb3 C3 . | Eb2 . Eb3 . . C3 Bb2 . | ' +
      'Ab1 . Ab2 . Bb1 . Bb2 . | C2 . G2 . C3 . G2 .',
    arp:
      '. C4 Eb4 G4 . . Bb3 D4 | . C4 Eb4 G4 . . G3 Bb3 | ' +
      '. Bb3 D4 F4 . . C4 Eb4 | . C4 Eb4 G4 . . G3 Bb3 | ' +
      '. F3 A3 C4 . . F3 A3 | . Eb3 G3 Bb3 . . G3 Bb3 | ' +
      '. Ab3 C4 Eb4 . . Bb3 D4 | . C4 Eb4 G4 . . C4 G4',
    harmony:
      'Eb4 . . G4 A4 . Bb4 . | . . Bb4 A4 G4 . Eb4 . | ' +
      'D4 . Eb4 . G4 . Bb4 - | . . A4 G4 Eb4 . . . | ' +
      'A4 . . G4 A4 . Bb4 . | . . D5 Bb4 A4 . G4 . | ' +
      'Eb4 . G4 . Bb4 . D5 . | . . Bb4 D5 Eb5 . . .',
    drums:
      'K.H.S.H.O.K.S.H.|K.K.S.O.K.H.S.H.|' +
      'X.H.B.O.H.K.B.H.|X.K.B.H.O.K.S.O.|' +
      'X.H.B.O.H.K.B.H.|X.K.B.O.K.H.B.H.|' +
      'X.H.B.K.O.K.B.H.|X.K.S.S.O.K.S.O.',
  },

  boss_lubu: {
    id: 'boss_lubu',
    title: '여포 "무쌍"',
    subtitle: 'Red Hare War-God Cavalry',
    isBoss: true,
    bpm: 158,
    leadVoice: 'saw',
    bassVoice: 'gallop',
    arpVoice: 'pluck',
    leadGain: 0.24,
    bassGain: 0.29,
    drumGain: 0.28,
    lead:
      'D4 - A4 . Bb4 - A4 . | G4 . F4 . E4 - D4 . | ' +
      'A3 . D4 . F4 . A4 - | G4 . F4 . E4 - . . | ' +
      'D4 . F4 . A4 . Bb4 - | C5 - Bb4 A4 G4 - F4 . | ' +
      'A4 - G4 . F4 . E4 . | D4 - - . A3 . D4 .',
    bass:
      'D2 . D2 D2 A2 . D2 D2 | Bb1 . Bb1 Bb1 F2 . Bb1 Bb1 | ' +
      'C2 . C2 C2 G2 . C2 C2 | A1 . A1 A1 E2 . A1 A1 | ' +
      'Bb1 . Bb1 Bb1 F2 . Bb1 Bb1 | C2 . C2 C2 G2 . C2 C2 | ' +
      'G1 . G1 G1 A1 . A1 A1 | D2 . D2 D2 A1 . D2 .',
    arp:
      'D3 A3 D4 F4 A4 F4 D4 A3 | Bb2 F3 Bb3 D4 F4 D4 Bb3 F3 | ' +
      'C3 G3 C4 E4 G4 E4 C4 G3 | A2 E3 A3 C#4 E4 C#4 A3 E3 | ' +
      'Bb2 F3 Bb3 D4 F4 D4 Bb3 F3 | C3 G3 C4 E4 G4 E4 C4 G3 | ' +
      'G2 D3 G3 Bb3 A2 E3 A3 C#4 | D3 A3 D4 F4 A4 F4 D4 A3',
    harmony:
      'F4 - D4 . G4 - F4 . | E4 . D4 . C#4 - A3 . | ' +
      'F3 . A3 . D4 . F4 - | E4 . D4 . C#4 - . . | ' +
      'F4 . A4 . D4 . G4 - | A4 - G4 F4 E4 - D4 . | ' +
      'F4 - E4 . D4 . C#4 . | F4 - - . D4 . F4 .',
    drums:
      'T.TTD.M.T.TTD.M.|K.KKD.M.T.TTD.O.|' +
      'T.TTD.M.T.TTD.M.|K.KKD.T.K.D.T.M.|' +
      'T.TTD.M.K.KKD.M.|T.TTD.M.K.KKD.O.|' +
      'T.TTD.K.T.TTD.K.|T.T.D.D.T.M.D.O.',
  },

  boss_omega_mkx: {
    id: 'boss_omega_mkx',
    title: '오메가 매그넘 MK-X',
    subtitle: 'Apex Mecha Overdrive',
    isBoss: true,
    bpm: 150,
    leadVoice: 'saw',
    bassVoice: 'synth',
    arpVoice: 'chip',
    lead:
      'G#3 . G#3 . B3 . C#4 - | D#4 . C#4 . B3 . G#3 . | ' +
      'E4 - . D#4 C#4 . B3 . | A#3 - . G#3 F#3 - . . | ' +
      'G#3 . B3 . D#4 . F#4 - | G#4 - . F#4 E4 . D#4 . | ' +
      'C#4 . D#4 . E4 . F#4 . | G#4 - - . D#4 . G#4 .',
    bass:
      'G#1 G#1 G#2 G#1 G#1 G#1 G#2 G#1 | G#1 G#1 G#2 G#1 F#1 F#1 F#2 F#1 | ' +
      'E1 E1 E2 E1 E1 E1 E2 E1 | D#1 D#1 D#2 D#1 D#1 D#1 A#1 D#1 | ' +
      'E1 E1 E2 E1 F#1 F#1 F#2 F#1 | G#1 G#1 G#2 G#1 B1 B1 B2 B1 | ' +
      'C#2 C#2 C#3 C#2 D#2 D#2 D#3 D#2 | G#1 G#1 G#2 G#1 G#1 . D#1 .',
    arp:
      'G#2 B2 D#3 G#3 D#3 B2 G#2 D#2 | G#2 B2 D#3 G#3 F#2 A#2 C#3 F#3 | ' +
      'E2 G#2 B2 E3 B2 G#2 E2 B1 | D#2 G2 A#2 D#3 A#2 G2 D#2 A#1 | ' +
      'E2 G#2 B2 E3 F#2 A#2 C#3 F#3 | G#2 B2 D#3 G#3 B2 D#3 F#3 B3 | ' +
      'C#3 E3 G#3 C#4 D#3 G3 A#3 D#4 | G#2 B2 D#3 G#3 B3 G#3 D#3 B2',
    harmony:
      'B3 . B3 . D#4 . E4 - | F#4 . E4 . D#4 . B3 . | ' +
      'G#4 - . F#4 E4 . D#4 . | C#4 - . B3 A#3 - . . | ' +
      'B3 . D#4 . F#4 . A#4 - | B4 - . A#4 G#4 . F#4 . | ' +
      'E4 . F#4 . G#4 . A#4 . | B4 - - . F#4 . B4 .',
    drums:
      'KKH.S.H.KKH.S.H.|KKH.S.H.KKK.S.O.|' +
      'X.H.B.H.X.K.B.H.|X.H.B.K.K.S.S.O.|' +
      'KKH.B.H.KKH.B.H.|KKH.B.H.KKK.B.O.|' +
      'X.K.B.K.X.K.B.K.|KKK.S.S.K.S.S.O.',
  },

  boss_chronos: {
    id: 'boss_chronos',
    title: '크로노스',
    subtitle: 'Cold Clockwork Baroque',
    isBoss: true,
    bpm: 118,
    leadVoice: 'pluck',
    bassVoice: 'sub',
    arpVoice: 'bell',
    leadGain: 0.24,
    arpGain: 0.11,
    drumGain: 0.23,
    lead:
      'A4 . G4 . A4 - . . | G4 . F4 . E4 - D4 . | ' +
      'C#4 . D4 . E4 - A3 . | D4 - - . . . F4 . | ' +
      'A4 . Bb4 . A4 . G4 . | F4 . E4 . D4 . C#4 . | ' +
      'D4 . F4 . E4 . C#4 . | D4 - - . . . . .',
    bass:
      'D2 - . . A1 - . . | Bb1 - . . F1 - . . | ' +
      'A1 - . . E2 - C#2 . | D2 - . . A1 - . . | ' +
      'Bb1 - . . G1 - . . | A1 - . . F1 - . . | ' +
      'G1 - . . A1 - E2 . | D2 - A1 . D2 - . .',
    arp:
      'D3 . A3 . F4 . A3 . | Bb2 . F3 . D4 . F3 . | ' +
      'A2 . E3 . C#4 . E3 . | D3 . A3 . F4 . D4 . | ' +
      'Bb2 . F3 . G3 . D4 . | A2 . E3 . F3 . C4 . | ' +
      'G2 . D3 . A2 . E3 . | D3 . A3 . D4 . . .',
    harmony:
      'F4 . E4 . F4 - . . | E4 . D4 . C#4 - A3 . | ' +
      'A3 . Bb3 . C#4 - E3 . | F3 - - . . . A3 . | ' +
      'F4 . G4 . F4 . E4 . | D4 . C#4 . Bb3 . A3 . | ' +
      'Bb3 . D4 . C#4 . A3 . | F3 - - . . . . .',
    drums:
      'C.C.C.C.K.C.C.C.|C.C.S.C.C.C.C.C.|' +
      'C.C.C.C.K.C.C.C.|C.C.S.C.K.C.C.C.|' +
      'K.C.C.C.S.C.C.C.|K.C.C.C.S.C.K.C.|' +
      'K.C.S.C.K.C.S.C.|K.C.C.C.S.C.C.C.',
  },

  // =========================================================================
  // 7 ASCENSION TOWER SUPER-BOSS TRACKS (40F ~ 100F)
  // =========================================================================
  boss_phantom_joker: {
    id: 'boss_phantom_joker',
    title: '팬텀 조커 (40F)',
    subtitle: '3/4 Twisted Circus Waltz',
    isBoss: true,
    bpm: 138,
    leadVoice: 'organ',
    bassVoice: 'funk',
    arpVoice: 'bell',
    leadGain: 0.23,
    arpGain: 0.11,
    // True 3/4 Waltz: 48 steps (4 bars × 12 steps: 1-2-3, 1-2-3!)
    lead:
      'G4 . . Bb4 . A4 G4 . F#4 G4 . . | ' +
      'Eb4 . . G4 . F#4 Eb4 . D4 C4 . . | ' +
      'D4 . . F#4 . A4 C5 . B4 A4 . G4 | ' +
      'F#4 . . A4 . D4 G4 - . . . .',
    bass:
      'G2 . . . D3 . . . D3 . . . | ' +
      'Eb2 . . . Bb2 . . . C2 . . . | ' +
      'D2 . . . A2 . . . D2 . . . | ' +
      'D2 . . . F#2 . . . G2 . . .',
    arp:
      '. . . G3 Bb3 D4 . . . G3 Bb3 D4 | ' +
      '. . . Eb3 G3 Bb3 . . . C3 Eb3 G3 | ' +
      '. . . D3 F#3 A3 . . . D3 F#3 A3 | ' +
      '. . . D3 F#3 A3 . . . G3 Bb3 D4',
    harmony:
      'Bb4 . . D5 . C5 Bb4 . A4 Bb4 . . | ' +
      'G4 . . Bb4 . A4 G4 . F#4 Eb4 . . | ' +
      'F#4 . . A4 . C5 Eb5 . D5 C5 . Bb4 | ' +
      'A4 . . C5 . F#4 Bb4 - . . . .',
    // True 3/4 Waltz Drums: 96 steps (8 bars × 12 steps: OOM-pah-pah!)
    drums:
      'K...W...H...|K...S...W...|' +
      'K...W...H...|K...S.H.W...|' +
      'X...B...W...|X...B...H.O.|' +
      'X...W...B...|K.K.S.W.K...',
  },

  boss_magnum_emperor: {
    id: 'boss_magnum_emperor',
    title: '진·매그넘 엠퍼러 (50F)',
    subtitle: 'Imperial Revolver Coronation',
    isBoss: true,
    bpm: 154,
    leadVoice: 'brass',
    bassVoice: 'rock',
    arpVoice: 'organ',
    leadGain: 0.25,
    lead:
      'F3 - F#3 . A3 - C4 . | C#4 - C4 A3 C4 - . . | ' +
      'F4 - Eb4 . C#4 - C4 . | A3 - F#3 F3 F#3 - . . | ' +
      'F3 . A3 . C4 . F4 - | F#4 - F4 Eb4 C#4 - C4 . | ' +
      'Bb3 - A3 . F#3 - A3 . | F4 - - . C4 . F4 .',
    bass:
      'F2 F2 F2 A2 F2 F2 C3 F2 | F#2 F#2 F#2 C#3 F2 F2 C3 F2 | ' +
      'Bb2 Bb2 Bb2 F3 Ab2 Ab2 Eb3 Ab2 | F#2 F#2 F#2 C#3 F2 F2 C3 F2 | ' +
      'F2 F2 A2 C3 F2 F2 A2 C3 | F#2 F#2 Bb2 C#3 Eb2 Eb2 Bb2 Eb2 | ' +
      'C#2 C#2 Ab2 C#2 C2 C2 G2 C2 | F2 F2 F2 F2 C2 . F2 .',
    arp:
      'F2 A2 C3 F3 F2 A2 C3 F3 | F#2 Bb2 C#3 F#3 F2 A2 C3 F3 | ' +
      'Bb2 C#3 F3 Bb3 Ab2 C3 Eb3 Ab3 | F#2 Bb2 C#3 F#3 F2 A2 C3 F3 | ' +
      'F2 C3 F3 A3 F2 C3 F3 A3 | F#2 C#3 F#3 Bb3 Eb2 Bb2 Eb3 F#3 | ' +
      'C#2 Ab2 C#3 F3 C2 G2 C3 E3 | F2 A2 C3 F3 A3 C4 F4 .',
    harmony:
      'A3 - Bb3 . C4 - F4 . | F#4 - F4 C4 F4 - . . | ' +
      'A4 - F#4 . F4 - Eb4 . | C4 - Bb3 A3 Bb3 - . . | ' +
      'A3 . C4 . F4 . A4 - | Bb4 - A4 F#4 F4 - Eb4 . | ' +
      'C#4 - C4 . Bb3 - C4 . | A4 - - . F4 . A4 .',
    drums:
      'KKH.S.H.KKH.S.H.|KKK.S.H.KKH.S.O.|' +
      'KKH.B.H.KKH.B.H.|KKK.B.H.K.S.S.O.|' +
      'KKH.B.H.KKH.B.H.|KKH.B.H.KKK.B.O.|' +
      'X.K.B.K.X.K.B.K.|KKK.S.S.K.S.S.O.',
  },

  boss_leviathan: {
    id: 'boss_leviathan',
    title: '레비아탄 MK-Z (60F)',
    subtitle: 'Abyssal Tidal Titan',
    isBoss: true,
    bpm: 122,
    leadVoice: 'bell',
    bassVoice: 'sub',
    arpVoice: 'chip',
    bassGain: 0.34,
    lead:
      'C#5 - - . . . G#4 . | D5 - - . C#5 - . . | ' +
      'G#4 - . A4 B4 - A4 . | G#4 - - . . . . . | ' +
      'C#5 - . D5 E5 - D5 . | C#5 - . B4 A4 - G#4 . | ' +
      'F#4 - . G#4 A4 - G#4 . | C#5 - - . . . . .',
    bass:
      'C#1 - - . C#2 . C#1 . | D1 - - . C#1 - G#1 . | ' +
      'C#1 - - . A1 . B1 . | G#1 - - . G#1 . C#1 . | ' +
      'A1 - - . A1 . B1 . | C#1 - - . E1 . G#1 . | ' +
      'F#1 - - . G#1 - - . | C#1 - - . G#1 . C#1 .',
    arp:
      'C#3 G#3 C#4 . C#3 G#3 C#4 . | D3 A3 D4 . C#3 G#3 C#4 . | ' +
      'G#2 D#3 G#3 . A2 E3 A3 . | G#2 D#3 G#3 C4 G#3 D#3 G#2 . | ' +
      'A2 E3 A3 . B2 F#3 B3 . | C#3 G#3 C#4 . E3 B3 E4 . | ' +
      'F#2 C#3 F#3 . G#2 D#3 G#3 . | C#3 G#3 C#4 E4 G#4 . . .',
    harmony:
      'G#4 - - . . . E4 . | A4 - - . G#4 - . . | ' +
      'E4 - . F#4 G#4 - F#4 . | E4 - - . . . . . | ' +
      'E4 - . F#4 G#4 - F#4 . | E4 - . D4 C#4 - B3 . | ' +
      'A3 - . B3 C#4 - B3 . | G#4 - - . . . . .',
    drums:
      'K...H...S...H...|K..KH...S...K.O.|' +
      'K...H...S...H...|K..KH...S.S.K...|' +
      'K.H.K.H.S...H.K.|K.H.K.H.S...K.O.|' +
      'K...T...S...T...|K.K.S.S.K...T...',
  },

  boss_asura: {
    id: 'boss_asura',
    title: '아수라 (70F)',
    subtitle: 'Wrath of the Six-Armed War God',
    isBoss: true,
    bpm: 148,
    leadVoice: 'brass',
    bassVoice: 'taiko',
    arpVoice: 'pluck',
    leadGain: 0.24,
    bassGain: 0.3,
    drumGain: 0.27,
    lead:
      'E4 - . F4 E4 . B3 . | D4 - . B3 A3 - . . | ' +
      'E4 . F4 . A4 - B4 . | A4 - . F4 E4 - . . | ' +
      'A4 - . B4 A4 . F4 . | E4 - . D4 B3 - A3 . | ' +
      'B3 . D4 . E4 . F4 . | E4 - - . B3 . E4 .',
    bass:
      'E2 . E2 . E2 . B1 . | F2 . F2 . E2 . B1 . | ' +
      'A1 . A1 . B1 . B1 . | E2 . B1 . E2 . F2 . | ' +
      'F2 . F2 . D2 . D2 . | A1 . A1 . B1 . B1 . | ' +
      'F2 . A2 . B2 . D2 . | E2 . B1 . E2 - . .',
    arp:
      'E3 F3 A3 B3 E4 B3 A3 F3 | E3 F3 A3 B3 D4 B3 A3 F3 | ' +
      'A2 B2 D3 E3 A3 E3 D3 B2 | E3 F3 A3 B3 E4 B3 A3 F3 | ' +
      'F3 A3 B3 D4 E4 D4 B3 A3 | A2 B2 D3 E3 B2 D3 E3 F3 | ' +
      'F3 A3 B3 D4 E4 D4 B3 A3 | E3 B3 E4 B3 A3 F3 E3 B2',
    harmony:
      'B3 - . D4 B3 . E3 . | A3 - . F3 E3 - . . | ' +
      'B3 . D4 . E4 - F4 . | E4 - . D4 B3 - . . | ' +
      'E4 - . F4 E4 . D4 . | B3 - . A3 F3 - E3 . | ' +
      'F3 . A3 . B3 . D4 . | B3 - - . F3 . B3 .',
    drums:
      'T.M.T.M.T.T.D.M.|T.M.T.T.M.T.D.M.|' +
      'T.T.D.M.T.T.D.M.|T.M.D.T.M.T.D.T.|' +
      'K.T.D.M.K.T.D.M.|T.M.D.M.K.T.D.M.|' +
      'T.T.D.T.K.T.D.T.|T.T.M.M.D.D.T.D.',
  },

  boss_zero_day: {
    id: 'boss_zero_day',
    title: '제로데이 (80F)',
    subtitle: 'Glitch Hack Breakcore',
    isBoss: true,
    bpm: 166,
    leadVoice: 'square',
    bassVoice: 'synth',
    arpVoice: 'bell',
    leadGain: 0.21,
    drumGain: 0.27,
    // Features abrupt glitch silence cuts + rapid scanner bleeps!
    lead:
      'A#3 . C#4 F4 . E4 . . | . . . . G#4 . F4 . | ' +
      'F#4 . F4 D#4 . . . . | C4 . A#3 . F3 - . . | ' +
      'A#4 . F4 . G#4 . D#4 . | . . C#4 . F4 . C4 . | ' +
      'C#4 . D#4 F4 . . G#4 . | A#4 . . . . . . .',
    bass:
      'A#1 A#1 . A#2 A#1 . F2 . | . . . . G#1 . G#2 . | ' +
      'F#1 F#1 . F#2 . . . . | F1 F1 . F2 F1 . C2 . | ' +
      'F#1 . F#2 . G#1 . G#2 . | . . A#1 . C#2 . C#3 . | ' +
      'D#2 . D#3 . F2 . F3 . | A#1 . A#2 . . . . .',
    arp:
      'A#3 F4 C#4 F4 . . . . | C#4 F4 A#4 F4 G#3 D#4 G#4 D#4 | ' +
      'F#3 C#4 F#4 C#4 . . . . | F3 C4 F4 C4 F3 A3 C4 F4 | ' +
      'F#3 C#4 F#4 C#4 G#3 D#4 G#4 D#4 | . . . . C#4 G#4 A#4 G#4 | ' +
      'D#4 A#4 F4 C5 F4 C5 G#4 C5 | A#3 . C#4 . F4 . . .',
    harmony:
      'C#4 . F4 A#4 . G#4 . . | . . . . C5 . A#4 . | ' +
      'A#4 . G#4 F#4 . . . . | D#4 . C#4 . A#3 - . . | ' +
      'C#5 . A#4 . C5 . G#4 . | . . F4 . G#4 . F4 . | ' +
      'F4 . F#4 G#4 . . C5 . | C#5 . . . . . . .',
    drums:
      'K.C.S.K.H.K.S...|....C.C.K.S.K.O.|' +
      'X.C.B.K.....C.C.|K.S.K.S.K.K.S.O.|' +
      'X.K.B.C.K.K.B...|....C.C.K.S.B.O.|' +
      'K.K.S.K.S.K.S.K.|K.S.C.C.K.......',
  },

  boss_prometheus: {
    id: 'boss_prometheus',
    title: '프로메테우스 (90F)',
    subtitle: 'Radiant Solar Lydian Hymn',
    isBoss: true,
    bpm: 126,
    leadVoice: 'brass',
    bassVoice: 'rock',
    arpVoice: 'bell',
    leadGain: 0.24,
    arpGain: 0.11,
    // Bright D Lydian heroic major (D-E-F#-G#-A-B-C#) — radiant sun god contrast!
    lead:
      'D4 - . E4 F#4 - A4 . | G#4 - . F#4 E4 - . . | ' +
      'F#4 - . G#4 A4 - B4 . | C#5 - . B4 A4 - . . | ' +
      'B4 - . A4 G#4 - F#4 . | A4 - . G#4 F#4 - E4 . | ' +
      'F#4 . G#4 . A4 . B4 . | D5 - - . A4 - . .',
    bass:
      'D2 . D2 . A2 . D2 . | E2 . E2 . B2 . E2 . | ' +
      'F#2 . F#2 . C#3 . F#2 . | A1 . A1 . E2 . A1 . | ' +
      'G#2 . G#2 . B2 . G#2 . | F#2 . F#2 . A2 . F#2 . | ' +
      'E2 . E2 . A2 . E2 . | D2 . A2 . D2 - . .',
    arp:
      'D3 F#3 A3 D4 A3 F#3 D3 A2 | E3 G#3 B3 E4 B3 G#3 E3 B2 | ' +
      'F#3 A3 C#4 F#4 C#4 A3 F#3 C#3 | A2 C#3 E3 A3 E3 C#3 A2 E2 | ' +
      'G#2 B2 D3 G#3 B3 G#3 D3 B2 | F#2 A2 C#3 F#3 A3 F#3 C#3 A2 | ' +
      'E3 G#3 B3 E4 A3 C#4 E4 A4 | D3 F#3 A3 D4 F#4 D4 A3 F#3',
    harmony:
      'F#3 - . G#3 A3 - D4 . | B3 - . A3 G#3 - . . | ' +
      'A3 - . B3 C#4 - D4 . | E4 - . D4 C#4 - . . | ' +
      'D4 - . C#4 B3 - A3 . | C#4 - . B3 A3 - G#3 . | ' +
      'A3 . B3 . C#4 . D4 . | F#3 - - . D4 - . .',
    drums:
      'K...H.H.S...H.H.|K..KH.H.S...K.O.|' +
      'K...H.H.S...H.H.|K.K.S.H.K.S.S.O.|' +
      'X.H.B.H.K.K.B.H.|X.H.B.H.K.K.B.O.|' +
      'X.H.B.H.X.K.B.H.|K.K.S.S.K.S.S.O.',
  },

  boss_alpha_omega: {
    id: 'boss_alpha_omega',
    title: '알파 & 오메가 (100F)',
    subtitle: 'Cathedral of Genesis & Finale',
    isBoss: true,
    bpm: 108,
    leadVoice: 'organ',
    bassVoice: 'sub',
    arpVoice: 'bell',
    leadGain: 0.25,
    bassGain: 0.34,
    arpGain: 0.1,
    drumGain: 0.26,
    lead:
      'E4 - - - F#4 - G4 - | B4 - - - A4 - G4 - | ' +
      'C5 - - - B4 - A4 - | B4 - - - D#4 - - . | ' +
      'E4 - - - G4 - B4 - | C5 - - - B4 - G4 - | ' +
      'A4 - - - F#4 - D#4 - | E4 - - - - - . .',
    bass:
      'E2 - - - E2 - B1 - | G2 - - - E2 - B1 - | ' +
      'C2 - - - A1 - E2 - | B1 - - - B1 - F#1 - | ' +
      'C2 - - - D2 - - - | E2 - - - G2 - D2 - | ' +
      'A1 - - - B1 - - - | E2 - - - B1 - E2 .',
    arp:
      'E3 . B3 . E4 . B3 . | G3 . B3 . E4 . B3 . | ' +
      'C3 . G3 . A3 . E4 . | B3 . F#4 . D#4 . B3 . | ' +
      'C3 . G3 . D3 . A3 . | E3 . B3 . G3 . D4 . | ' +
      'A3 . E4 . B3 . F#4 . | E3 . B3 . E4 - . .',
    harmony:
      'B3 - - - D#4 - E4 - | G4 - - - F#4 - E4 - | ' +
      'E4 - - - D4 - C4 - | F#4 - - - B3 - - . | ' +
      'G3 - - - B3 - D4 - | E4 - - - D4 - B3 - | ' +
      'C4 - - - B3 - A3 - | B3 - - - - - . .',
    drums:
      'T.......D.......|T...K...D...M...|' +
      'T.......D.......|T...K...D.M.T.M.|' +
      'T...H...D...H...|T..KH...D...M.O.|' +
      'T...K...D...K...|T.T.D.D.T...T...',
  },

  // 21. 101F~109F 심연의 해적선 — 6/8 Pirate Shanty Rock (48 steps)
  realm_corsair: {
    id: 'realm_corsair',
    title: 'Storm Deck Shanty',
    subtitle: '101~109F 심연의 해적선',
    bpm: 142,
    isBoss: false,
    leadVoice: 'whistle',
    bassVoice: 'gallop',
    arpVoice: 'pluck',
    lead:
      'D4 E4 F4 A4 G4 F4 | E4 C4 D4 - . A3 | ' +
      'D4 E4 F4 A4 C5 A4 | G4 F4 E4 - . . | ' +
      'A4 G4 F4 E4 F4 G4 | A4 - D5 C5 A4 G4 | ' +
      'F4 E4 D4 C4 D4 E4 | D4 - - - . .',
    bass:
      'D2 . A2 D2 . A2 | C2 . G2 D2 . A2 | ' +
      'D2 . A2 F2 . C3 | G2 . D2 A2 . E2 | ' +
      'F2 . C3 C2 . G2 | D2 . A2 Bb2 . F2 | ' +
      'G2 . D2 A2 . E2 | D2 . A2 D2 . .',
    arp:
      'D4 F4 A4 D4 F4 A4 | C4 E4 G4 D4 F4 A4 | ' +
      'D4 F4 A4 F4 A4 C5 | G4 B4 D4 A4 C4 E4 | ' +
      'F4 A4 C5 C4 E4 G4 | D4 F4 A4 Bb3 D4 F4 | ' +
      'G4 Bb4 D4 A4 C#4 E4 | D4 F4 A4 D4 . .',
    harmony:
      'F4 - - A4 - - | G4 - - F4 - - | ' +
      'A4 - - C5 - - | B4 - - A4 - - | ' +
      'C5 - - G4 - - | F4 - - D4 - - | ' +
      'Bb4 - - A4 - - | F4 - - - . .',
    drums:
      'K..H..S..H..|K..H..S.KH..|' +
      'K..H..S..H..|K.KH..S..M..|' +
      'K..H..S..H..|K..H..S.KH..|' +
      'K..H..S..H..|K.K.S.K..O..',
  },

  // 22. 110F 해적왕 블랙비어드 — Broadside Storm Cannon Metal (64 steps)
  boss_blackbeard: {
    id: 'boss_blackbeard',
    title: 'Blackbeard Broadside',
    subtitle: '110F 해적왕 블랙비어드',
    bpm: 152,
    isBoss: true,
    leadVoice: 'brass',
    bassVoice: 'gallop',
    arpVoice: 'organ',
    lead:
      'D4 - F4 G4 A4 - D5 - | C5 A4 G4 F4 E4 - A3 . | ' +
      'D4 - F4 A4 Bb4 - A4 G4 | A4 - - - . . . . | ' +
      'D5 - C5 Bb4 A4 - F4 G4 | A4 G4 F4 E4 D4 - C4 . | ' +
      'Bb3 D4 F4 A4 G4 F4 E4 C#4 | D4 - - - . . . .',
    bass:
      'D2 D2 A2 D2 D2 A2 D2 F2 | C2 C2 G2 C2 A2 A2 E2 A2 | ' +
      'D2 D2 A2 D2 Bb2 Bb2 F2 G2 | A2 A2 E2 A2 A2 G2 F2 E2 | ' +
      'D2 D2 A2 D2 F2 F2 C2 F2 | G2 G2 D2 G2 A2 A2 E2 A2 | ' +
      'Bb1 Bb1 F2 Bb1 A1 A1 E2 A1 | D2 D2 A2 D2 D2 . . .',
    arp:
      'D4 F4 A4 F4 D4 F4 A4 F4 | C4 E4 G4 E4 A3 C#4 E4 G4 | ' +
      'D4 F4 A4 F4 Bb3 D4 F4 D4 | A3 C#4 E4 A4 G4 E4 C#4 A3 | ' +
      'D4 F4 A4 F4 F4 A4 C5 A4 | G4 Bb4 D4 Bb4 A3 C#4 E4 G4 | ' +
      'Bb3 D4 F4 D4 A3 C#4 E4 G4 | D4 F4 A4 D4 . . . .',
    harmony:
      'F4 - - - A4 - - - | G4 - - - E4 - - - | ' +
      'F4 - - - D4 - - - | E4 - - - C#4 - - . | ' +
      'A4 - - - C5 - - - | Bb4 - - - A4 - - - | ' +
      'F4 - - - E4 - - - | F4 - - - . . . .',
    drums:
      'K.H.S.H.K.KHS.H.|K.H.S.H.K.HHS.O.|' +
      'K.H.S.H.K.KHS.H.|K.H.S.H.M.S.T.O.|' +
      'K.K.S.H.K.KHS.H.|K.H.S.H.K.KHS.O.|' +
      'K.K.S.K.K.K.S.H.|K.T.S.D.K.K.S.O.',
  },

  // 23. 111F~119F 황동 스팀펑크 — Clockwork Brass Foundry March (64 steps)
  realm_steampunk: {
    id: 'realm_steampunk',
    title: 'Clockwork Brass Foundry',
    subtitle: '111~119F 황동 스팀펑크',
    bpm: 128,
    isBoss: false,
    leadVoice: 'brass',
    bassVoice: 'rock',
    arpVoice: 'bell',
    lead:
      'C4 . Eb4 G4 F4 . Eb4 D4 | C4 - G3 - . . . . | ' +
      'Eb4 . G4 Bb4 Ab4 . G4 F4 | G4 - - - . . . . | ' +
      'C5 . Bb4 Ab4 G4 . F4 Eb4 | F4 . G4 Ab4 G4 - D4 . | ' +
      'Eb4 . D4 C4 B3 . D4 G4 | C4 - - - . . . .',
    bass:
      'C2 . C2 G2 F2 . Eb2 D2 | C2 . G2 C2 G2 . B1 G1 | ' +
      'Eb2 . Eb2 Bb2 Ab2 . G2 F2 | G2 . D2 G2 G2 . F2 D2 | ' +
      'C2 . C2 G2 Eb2 . Eb2 Bb2 | F2 . F2 C3 G2 . D2 G2 | ' +
      'Ab1 . Ab1 Eb2 G1 . G1 D2 | C2 . G2 C2 C2 . . .',
    arp:
      'C4 Eb4 G4 Eb4 F4 Ab4 C5 Ab4 | C4 Eb4 G4 C4 B3 D4 G4 D4 | ' +
      'Eb4 G4 Bb4 G4 Ab3 C4 Eb4 C4 | G3 B3 D4 G4 B3 D4 G4 D4 | ' +
      'C4 Eb4 G4 C5 Eb4 G4 Bb4 G4 | F4 Ab4 C5 Ab4 G4 B4 D4 G4 | ' +
      'Ab3 C4 Eb4 Ab4 G3 B3 D4 G4 | C4 Eb4 G4 C4 . . . .',
    harmony:
      'Eb4 - - - Ab4 - - - | G4 - - - D4 - - . | ' +
      'G4 - - - C5 - - - | B4 - - - G4 - - . | ' +
      'Eb4 - - - Bb4 - - - | Ab4 - - - B4 - - - | ' +
      'C5 - - - B4 - - - | Eb4 - - - . . . .',
    drums:
      'K..HS..HK..HS..H|K..HS..HM..HS.O.|' +
      'K..HS..HK.KHS..H|K..HS..HT.T.S.O.|' +
      'K..HS..HK..HS..H|K.KHS..HK..HS.O.|' +
      'K..HS..HM.M.S..H|K.K.S.K.T...S.O.',
  },

  // 24. 120F 증기 황제 볼트 백작 — Overpressure Steam Emperor (64 steps)
  boss_count_volt: {
    id: 'boss_count_volt',
    title: 'Overpressure Emperor Volt',
    subtitle: '120F 증기 황제 볼트 백작',
    bpm: 146,
    isBoss: true,
    leadVoice: 'organ',
    bassVoice: 'taiko',
    arpVoice: 'bell',
    lead:
      'C#4 - E4 F#4 G#4 - B4 - | A4 G#4 F#4 E4 D#4 - G#3 . | ' +
      'C#4 - E4 G#4 C#5 - B4 A4 | G#4 - - - . . . . | ' +
      'E5 - D#5 C#5 B4 - G#4 A4 | B4 A4 G#4 F#4 E4 - D#4 . | ' +
      'C#4 E4 G#4 C#5 B4 A4 G#4 F#4 | C#4 - - - . . . .',
    bass:
      'C#2 C#2 G#2 C#2 F#2 F#2 C#2 F#2 | A1 A1 E2 A1 G#1 G#1 D#2 G#1 | ' +
      'C#2 C#2 G#2 C#2 A1 A1 E2 A1 | G#1 G#1 D#2 G#1 G#1 F#1 E1 D#1 | ' +
      'E2 E2 B2 E2 G#1 G#1 D#2 G#1 | A1 A1 E2 A1 B1 B1 F#2 B1 | ' +
      'C#2 C#2 G#2 C#2 G#1 G#1 D#2 G#1 | C#2 C#2 G#2 C#2 C#2 . . .',
    arp:
      'C#4 E4 G#4 E4 F#4 A4 B4 A4 | A3 C#4 E4 A4 G#3 B3 D#4 G#4 | ' +
      'C#4 E4 G#4 E4 A3 C#4 E4 C#4 | G#3 C4 D#4 G#4 D#4 C4 G#3 D#4 | ' +
      'E4 G#4 B4 G#4 G#3 B3 D#4 B3 | A3 C#4 E4 A4 B3 D#4 F#4 B4 | ' +
      'C#4 E4 G#4 E4 G#3 C4 D#4 G#4 | C#4 E4 G#4 C#4 . . . .',
    harmony:
      'E4 - - - A4 - - - | C#5 - - - B4 - - - | ' +
      'G#4 - - - E4 - - - | D#4 - - - C4 - - . | ' +
      'G#4 - - - B4 - - - | C#5 - - - B4 - - - | ' +
      'G#4 - - - F#4 - - - | E4 - - - . . . .',
    drums:
      'T.H.S.H.K.KHS.H.|T.H.S.H.K.HHS.O.|' +
      'T.K.S.H.K.KHS.H.|T.H.S.D.M.S.T.O.|' +
      'T.K.S.H.K.KHS.H.|T.H.S.H.K.KHS.O.|' +
      'T.K.S.K.K.K.S.H.|T.T.D.D.K.K.S.O.',
  },

  // 25. 121F~129F 고딕 블러드 캐슬 — Baroque Vampire Organ (64 steps)
  realm_gothic: {
    id: 'realm_gothic',
    title: 'Crimson Moon Sonata',
    subtitle: '121~129F 고딕 블러드 캐슬',
    bpm: 134,
    isBoss: false,
    leadVoice: 'organ',
    bassVoice: 'rock',
    arpVoice: 'pluck',
    lead:
      'E4 G4 B4 E5 D#5 B4 A4 G4 | F#4 A4 B4 D#5 C5 B4 A4 F#4 | ' +
      'G4 B4 E5 D5 C5 B4 A4 G4 | F#4 - B3 - . . . . | ' +
      'E4 F#4 G4 A4 B4 C5 B4 A4 | G4 F#4 E4 D#4 E4 G4 B4 . | ' +
      'C5 B4 A4 G4 F#4 E4 D#4 F#4 | E4 - - - . . . .',
    bass:
      'E2 . B2 E2 D#2 . B2 D#2 | B1 . F#2 B1 B1 . F#2 B1 | ' +
      'C2 . G2 C2 A1 . E2 A1 | B1 . F#2 B1 B1 . A1 F#1 | ' +
      'E2 . B2 E2 G2 . D3 G2 | C2 . G2 C2 E2 . B2 E2 | ' +
      'A1 . E2 A1 B1 . F#2 B1 | E2 . B2 E2 E2 . . .',
    arp:
      'E4 G4 B4 G4 D#4 F#4 B4 F#4 | B3 D#4 F#4 B4 A3 C4 F#4 C4 | ' +
      'C4 E4 G4 C5 A3 C4 E4 A4 | B3 D#4 F#4 B4 A3 F#4 D#4 B3 | ' +
      'E4 G4 B4 G4 G4 B4 D4 B4 | C4 E4 G4 C5 E4 G4 B4 G4 | ' +
      'A3 C4 E4 A4 B3 D#4 F#4 B4 | E4 G4 B4 E4 . . . .',
    harmony:
      'G4 - - - F#4 - - - | A4 - - - F#4 - - - | ' +
      'B4 - - - C5 - - - | B4 - - - D#4 - - . | ' +
      'G4 - - - B4 - - - | C5 - - - B4 - - - | ' +
      'A4 - - - B4 - - - | G4 - - - . . . .',
    drums:
      'K.H.S.H.K.H.S.H.|K.H.S.H.K.HHS.O.|' +
      'K.H.S.H.K.KHS.H.|K.H.S.H.M.S.T.O.|' +
      'K.H.S.H.K.H.S.H.|K.KHS.H.K.H.S.O.|' +
      'K.H.S.H.K.K.S.H.|K.K.S.K.T...S.O.',
  },

  // 26. 130F 진조 드라큘라 — Castlevania Pipe Organ Metal (64 steps)
  boss_dracula: {
    id: 'boss_dracula',
    title: 'Bloodline Sovereign',
    subtitle: '130F 진조 드라큘라',
    bpm: 154,
    isBoss: true,
    leadVoice: 'organ',
    bassVoice: 'gallop',
    arpVoice: 'chip',
    lead:
      'F#4 A4 C#5 E5 D5 C#5 B4 A4 | G#4 B4 D5 C#5 B4 A4 G#4 F4 | ' +
      'F#4 A4 C#5 F#4 B4 D5 C#5 B4 | C#5 - - - . . . . | ' +
      'E5 D5 C#5 B4 A4 G#4 F#4 A4 | D5 C#5 B4 A4 G#4 F4 C#4 . | ' +
      'F#4 G#4 A4 B4 C#5 B4 A4 G#4 | F#4 - - - . . . .',
    bass:
      'F#2 F#2 C#3 F#2 D2 D2 A2 D2 | G#1 G#1 D#2 G#1 C#2 C#2 G#2 C#2 | ' +
      'F#2 F#2 C#3 F#2 B1 B1 F#2 B1 | C#2 C#2 G#2 C#2 C#2 B1 A1 G#1 | ' +
      'A1 A1 E2 A1 F#1 F#1 C#2 F#1 | B1 B1 F#2 B1 C#2 C#2 G#2 C#2 | ' +
      'D2 D2 A2 D2 C#2 C#2 G#2 C#2 | F#2 F#2 C#3 F#2 F#2 . . .',
    arp:
      'F#4 A4 C#4 A4 D4 F#4 A4 F#4 | G#3 B3 D4 B3 C#4 F4 G#4 F4 | ' +
      'F#4 A4 C#4 A4 B3 D4 F#4 D4 | C#4 F4 G#4 C#4 B3 G#3 F3 C#4 | ' +
      'A3 C#4 E4 C#4 F#3 A3 C#4 A3 | B3 D4 F#4 D4 C#4 F4 G#4 F4 | ' +
      'D4 F#4 A4 F#4 C#4 F4 G#4 F4 | F#4 A4 C#4 F#4 . . . .',
    harmony:
      'A4 - - - D5 - - - | B4 - - - G#4 - - - | ' +
      'C#5 - - - D5 - - - | G#4 - - - F4 - - . | ' +
      'C#5 - - - A4 - - - | B4 - - - G#4 - - - | ' +
      'A4 - - - G#4 - - - | A4 - - - . . . .',
    drums:
      'K.K.S.H.K.KHS.H.|K.K.S.H.K.HHS.O.|' +
      'K.K.S.H.K.KHS.H.|K.H.S.D.M.S.T.O.|' +
      'K.K.S.H.K.KHS.H.|K.K.S.H.K.KHS.O.|' +
      'K.K.S.K.K.K.S.H.|K.T.S.D.K.K.S.O.',
  },

  // 27. 131F~139F 침몰한 피라미드 — Arabian Phrygian Synth (64 steps)
  realm_pharaoh: {
    id: 'realm_pharaoh',
    title: 'Sands of Eternity',
    subtitle: '131~139F 침몰한 피라미드',
    bpm: 132,
    isBoss: false,
    leadVoice: 'pluck',
    bassVoice: 'taiko',
    arpVoice: 'bell',
    lead:
      'E4 F4 G#4 A4 B4 A4 G#4 F4 | E4 - B3 - . . . . | ' +
      'G#4 A4 B4 C5 D5 C5 B4 A4 | G#4 - - - . . . . | ' +
      'E5 D5 C5 B4 A4 G#4 F4 E4 | F4 G#4 A4 B4 A4 G#4 F4 . | ' +
      'E4 G#4 B4 A4 G#4 F4 E4 D4 | E4 - - - . . . .',
    bass:
      'E2 . B2 E2 F2 . C3 F2 | E2 . B2 E2 B1 . F#2 B1 | ' +
      'E2 . B2 E2 A1 . E2 A1 | E2 . B2 E2 F2 . E2 D2 | ' +
      'C2 . G2 C2 F2 . C3 F2 | D2 . A2 D2 E2 . B2 E2 | ' +
      'F2 . C3 F2 B1 . E2 B1 | E2 . B2 E2 E2 . . .',
    arp:
      'E4 G#4 B4 G#4 F4 A4 C5 A4 | E4 G#4 B4 E4 B3 D4 F4 D4 | ' +
      'E4 G#4 B4 G#4 A3 C4 E4 C4 | E4 G#4 B4 G#4 F4 A4 G#4 F4 | ' +
      'C4 E4 G4 C5 F4 A4 C5 A4 | D4 F4 A4 F4 E4 G#4 B4 G#4 | ' +
      'F4 A4 C5 A4 E4 G#4 B4 G#4 | E4 G#4 B4 E4 . . . .',
    harmony:
      'G#4 - - - A4 - - - | B4 - - - G#4 - - . | ' +
      'B4 - - - C5 - - - | B4 - - - G#4 - - . | ' +
      'C5 - - - A4 - - - | B4 - - - G#4 - - - | ' +
      'A4 - - - G#4 - - - | G#4 - - - . . . .',
    drums:
      'T..HS..HT..HS..H|T..HS..HM..HS.O.|' +
      'T..HS..HT.KHS..H|T..HS..HT.M.S.O.|' +
      'T..HS..HT..HS..H|T.KHS..HT..HS.O.|' +
      'T..HS..HM.M.S..H|T.T.S.T.M...S.O.',
  },

  // 28. 140F 불멸의 파라오 람세스 — Solar Obelisk Anthem (64 steps)
  boss_ramses: {
    id: 'boss_ramses',
    title: 'Immortal Sun Pharaoh',
    subtitle: '140F 불멸의 파라오 람세스',
    bpm: 148,
    isBoss: true,
    leadVoice: 'brass',
    bassVoice: 'taiko',
    arpVoice: 'pluck',
    lead:
      'D4 Eb4 F#4 G4 A4 - D5 - | C5 Bb4 A4 G4 F#4 - Eb4 . | ' +
      'D4 F#4 A4 Bb4 C5 - Bb4 A4 | A4 - - - . . . . | ' +
      'D5 C5 Bb4 A4 G4 F#4 Eb4 D4 | Eb4 F#4 G4 A4 Bb4 - A4 . | ' +
      'G4 F#4 Eb4 D4 C4 Eb4 F#4 A4 | D4 - - - . . . .',
    bass:
      'D2 D2 A2 D2 Eb2 Eb2 Bb2 Eb2 | C2 C2 G2 C2 D2 D2 A2 D2 | ' +
      'D2 D2 A2 D2 G2 G2 D2 G2 | A2 A2 E2 A2 A2 G2 F#2 Eb2 | ' +
      'D2 D2 A2 D2 Bb1 Bb1 F2 Bb1 | Eb2 Eb2 Bb2 Eb2 D2 D2 A2 D2 | ' +
      'G2 G2 D2 G2 A1 A1 E2 A1 | D2 D2 A2 D2 D2 . . .',
    arp:
      'D4 F#4 A4 F#4 Eb4 G4 Bb4 G4 | C4 Eb4 G4 Eb4 D4 F#4 A4 F#4 | ' +
      'D4 F#4 A4 F#4 G3 Bb3 D4 Bb3 | A3 C#4 E4 A4 G4 F#4 Eb4 C4 | ' +
      'D4 F#4 A4 F#4 Bb3 D4 F4 D4 | Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 | ' +
      'G4 Bb4 D4 Bb4 A3 C#4 E4 A4 | D4 F#4 A4 D4 . . . .',
    harmony:
      'F#4 - - - G4 - - - | Bb4 - - - A4 - - - | ' +
      'F#4 - - - Bb4 - - - | C#5 - - - A4 - - . | ' +
      'A4 - - - Bb4 - - - | G4 - - - F#4 - - - | ' +
      'Bb4 - - - A4 - - - | F#4 - - - . . . .',
    drums:
      'T.H.S.H.K.KHS.H.|T.H.S.H.K.HHS.O.|' +
      'T.K.S.H.K.KHS.H.|T.H.S.D.M.S.T.O.|' +
      'T.K.S.H.K.KHS.H.|T.H.S.H.K.KHS.O.|' +
      'T.K.S.K.K.K.S.H.|T.T.D.D.K.K.S.O.',
  },

  // 29. 141F~149F 용혈의 화산 성채 — Caldera Dragon Brass (64 steps)
  realm_dragon: {
    id: 'realm_dragon',
    title: 'Caldera of Wyrms',
    subtitle: '141~149F 용혈의 화산 성채',
    bpm: 138,
    isBoss: false,
    leadVoice: 'brass',
    bassVoice: 'rock',
    arpVoice: 'organ',
    lead:
      'G4 - Bb4 C5 D5 - C5 Bb4 | A4 - F4 - G4 - D4 . | ' +
      'G4 - Bb4 D5 Eb5 - D5 C5 | D5 - - - . . . . | ' +
      'D5 - C5 Bb4 A4 - G4 F4 | G4 - Bb4 C5 D5 - A4 . | ' +
      'Bb4 - A4 G4 F#4 - A4 D5 | G4 - - - . . . .',
    bass:
      'G2 . D3 G2 C2 . G2 C2 | F2 . C3 F2 G2 . D3 G2 | ' +
      'G2 . D3 G2 Eb2 . Bb2 Eb2 | D2 . A2 D2 D2 . C2 A1 | ' +
      'Bb1 . F2 Bb1 F2 . C3 F2 | G2 . D3 G2 D2 . A2 D2 | ' +
      'Eb2 . Bb2 Eb2 D2 . A2 D2 | G2 . D3 G2 G2 . . .',
    arp:
      'G4 Bb4 D4 Bb4 C4 Eb4 G4 Eb4 | F4 A4 C5 A4 G4 Bb4 D4 Bb4 | ' +
      'G4 Bb4 D4 Bb4 Eb4 G4 Bb4 G4 | D4 F#4 A4 D4 C4 A3 F#3 D4 | ' +
      'Bb3 D4 F4 D4 F4 A4 C5 A4 | G4 Bb4 D4 Bb4 D4 F#4 A4 F#4 | ' +
      'Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 | G4 Bb4 D4 G4 . . . .',
    harmony:
      'Bb4 - - - G4 - - - | C5 - - - Bb4 - - . | ' +
      'Bb4 - - - Bb4 - - - | A4 - - - F#4 - - . | ' +
      'Bb4 - - - C5 - - - | Bb4 - - - A4 - - - | ' +
      'G4 - - - F#4 - - - | Bb4 - - - . . . .',
    drums:
      'K..HS..HK.KHS..H|K..HS..HM..HS.O.|' +
      'K..HS..HK.KHS..H|K..HS..HT.T.S.O.|' +
      'K..HS..HK..HS..H|K.KHS..HK..HS.O.|' +
      'K..HS..HM.M.S..H|K.K.S.K.T...S.O.',
  },

  // 30. 150F 화염 고룡 바하무트 — Dragon Sovereign Mega Flare (64 steps)
  boss_bahamut: {
    id: 'boss_bahamut',
    title: 'Mega Flare Sovereign',
    subtitle: '150F 화염 고룡 바하무트',
    bpm: 156,
    isBoss: true,
    leadVoice: 'brass',
    bassVoice: 'gallop',
    arpVoice: 'organ',
    lead:
      'E4 - G4 A4 B4 - E5 - | D5 C5 B4 A4 B4 - E4 . | ' +
      'E4 - G4 B4 C5 - B4 A4 | B4 - - - . . . . | ' +
      'E5 - D5 C5 B4 - G4 A4 | B4 A4 G4 F#4 E4 - D#4 . | ' +
      'C4 E4 G4 B4 A4 G4 F#4 D#4 | E4 - - - . . . .',
    bass:
      'E2 E2 B2 E2 C2 C2 G2 C2 | D2 D2 A2 D2 E2 E2 B2 E2 | ' +
      'E2 E2 B2 E2 C2 C2 G2 C2 | B1 B1 F#2 B1 B1 A1 G1 F#1 | ' +
      'E2 E2 B2 E2 G2 G2 D3 G2 | A1 A1 E2 A1 B1 B1 F#2 B1 | ' +
      'C2 C2 G2 C2 B1 B1 F#2 B1 | E2 E2 B2 E2 E2 . . .',
    arp:
      'E4 G4 B4 G4 C4 E4 G4 E4 | D4 F#4 A4 F#4 E4 G4 B4 G4 | ' +
      'E4 G4 B4 G4 C4 E4 G4 C5 | B3 D#4 F#4 B4 A3 F#4 D#4 B3 | ' +
      'E4 G4 B4 G4 G4 B4 D4 B4 | A3 C4 E4 A4 B3 D#4 F#4 B4 | ' +
      'C4 E4 G4 C5 B3 D#4 F#4 B4 | E4 G4 B4 E4 . . . .',
    harmony:
      'G4 - - - C5 - - - | A4 - - - B4 - - - | ' +
      'G4 - - - C5 - - - | B4 - - - D#4 - - . | ' +
      'B4 - - - D5 - - - | C5 - - - B4 - - - | ' +
      'G4 - - - F#4 - - - | G4 - - - . . . .',
    drums:
      'T.K.S.H.K.KHS.H.|T.K.S.H.K.HHS.O.|' +
      'T.K.S.H.K.KHS.H.|T.H.S.D.M.S.T.O.|' +
      'T.K.S.H.K.KHS.H.|T.K.S.H.K.KHS.O.|' +
      'T.K.S.K.K.K.S.H.|T.T.D.D.K.K.S.O.',
  },
  realm_frost: {
    id: 'realm_frost', title: 'Aurora Ramparts', subtitle: '빙하 왕국', isBoss: false, bpm: 106,
    leadVoice: 'bell', bassVoice: 'sub', arpVoice: 'bell',
    lead: 'D4 - . F4 - . A4 . | C5 - A4 . G4 - F4 . | G4 - . D4 F4 . A4 . | E4 - D4 - . . . . | D4 - . F4 - . A4 . | G4 - . D4 F4 . A4 . | C5 - A4 . G4 - F4 . | E4 - D4 - . . . .',
    bass: 'D2 - - . D2 . Bb1 . | Bb1 - - . Bb1 . G2 . | G2 - - . G2 . A2 . | A2 - - . A2 . D2 . | D2 - - . D2 . Bb1 . | G2 - - . G2 . A2 . | Bb1 - - . Bb1 . G2 . | A2 - - . A2 . D2 .',
    arp: 'D4 . F4 . A4 . F4 . | F4 . A4 . C5 . A4 . | A4 . C5 . D4 . C5 . | C5 . D4 . F4 . D4 . | D4 . F4 . A4 . F4 . | A4 . C5 . D4 . C5 . | F4 . A4 . C5 . A4 . | C5 . D4 . F4 . D4 .',
    harmony: 'F4 - - . D4 - . . | A4 - - . F4 - . . | C5 - - . A4 - . . | D4 - - . C5 - . . | F4 - - . D4 - . . | C5 - - . A4 - . . | A4 - - . F4 - . . | D4 - - . C5 - . .',
    drums: 'K...H.S.H...K.H.|K...H.S.H...K.H.|K...H.S.H...K.H.|K.H...S.H.K...S.|K...H.S.H...K.H.|K...H.S.H...K.H.|K...H.S.H...K.H.|K.H...S.H.K...S.',
  },
  boss_freyja: {
    id: 'boss_freyja', title: 'Crown of Whiteout', subtitle: '160F 빙결 여왕 프레이야', isBoss: true, bpm: 136,
    leadVoice: 'brass', bassVoice: 'gallop', arpVoice: 'bell',
    lead: 'D4 F4 A4 - D5 - C5 A4 | Bb4 A4 G4 - F4 - D4 . | E4 G4 Bb4 - C#5 - A4 G4 | F4 E4 D4 - A4 - D5 - | D4 F4 A4 - D5 - C5 A4 | E4 G4 Bb4 - C#5 - A4 G4 | Bb4 A4 G4 - F4 - D4 . | F4 E4 D4 - A4 - D5 -',
    bass: 'D2 . D2 Bb1 D2 - D2 . | Bb1 . Bb1 A2 Bb1 - Bb1 . | A2 . A2 D2 A2 - A2 . | D2 . D2 D2 D2 - D2 . | D2 . D2 Bb1 D2 - D2 . | A2 . A2 D2 A2 - A2 . | Bb1 . Bb1 A2 Bb1 - Bb1 . | D2 . D2 D2 D2 - D2 .',
    arp: 'D4 . F4 . Bb4 . F4 . | F4 . Bb4 . A4 . Bb4 . | Bb4 . A4 . D4 . A4 . | A4 . D4 . F4 . D4 . | D4 . F4 . Bb4 . F4 . | Bb4 . A4 . D4 . A4 . | F4 . Bb4 . A4 . Bb4 . | A4 . D4 . F4 . D4 .',
    harmony: 'F4 - - . D4 - . . | Bb4 - - . F4 - . . | A4 - - . Bb4 - . . | D4 - - . A4 - . . | F4 - - . D4 - . . | A4 - - . Bb4 - . . | Bb4 - - . F4 - . . | D4 - - . A4 - . .',
    drums: 'T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.K.H.S.T.K.B.O.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.K.H.S.T.K.B.O.',
  },
  realm_casino: {
    id: 'realm_casino', title: 'House Lights', subtitle: '광기의 네온 카지노', isBoss: false, bpm: 126,
    leadVoice: 'pluck', bassVoice: 'funk', arpVoice: 'chip',
    lead: 'Gb4 . A4 Bb4 . Db5 . Bb4 | A4 . Eb4 Gb4 . A4 . . | Bb4 Db5 . C5 Bb4 . Gb4 . | Eb4 . A4 Gb4 . Eb4 - . | Gb4 . A4 Bb4 . Db5 . Bb4 | Bb4 Db5 . C5 Bb4 . Gb4 . | A4 . Eb4 Gb4 . A4 . . | Eb4 . A4 Gb4 . Eb4 - .',
    bass: 'Eb2 - - . Eb2 . Gb2 . | Gb2 - - . Gb2 . Bb1 . | Bb1 - - . Bb1 . Db2 . | Db2 - - . Db2 . Eb2 . | Eb2 - - . Eb2 . Gb2 . | Bb1 - - . Bb1 . Db2 . | Gb2 - - . Gb2 . Bb1 . | Db2 - - . Db2 . Eb2 .',
    arp: 'Eb4 . Gb4 . Bb4 . Gb4 . | Gb4 . Bb4 . C5 . Bb4 . | Bb4 . C5 . Eb4 . C5 . | C5 . Eb4 . Gb4 . Eb4 . | Eb4 . Gb4 . Bb4 . Gb4 . | Bb4 . C5 . Eb4 . C5 . | Gb4 . Bb4 . C5 . Bb4 . | C5 . Eb4 . Gb4 . Eb4 .',
    harmony: 'Gb4 - - . Eb4 - . . | Bb4 - - . Gb4 - . . | C5 - - . Bb4 - . . | Eb4 - - . C5 - . . | Gb4 - - . Eb4 - . . | C5 - - . Bb4 - . . | Bb4 - - . Gb4 - . . | Eb4 - - . C5 - . .',
    drums: 'X.H.S.H.K.X.S.O.|X.H.S.H.K.X.S.O.|X.H.S.H.K.X.S.O.|K.X.H.B.K.H.S.H.|X.H.S.H.K.X.S.O.|X.H.S.H.K.X.S.O.|X.H.S.H.K.X.S.O.|K.X.H.B.K.H.S.H.',
  },
  boss_royal_flush: {
    id: 'boss_royal_flush', title: 'Last Hand at Midnight', subtitle: '170F 딜러 로얄 플러시', isBoss: true, bpm: 148,
    leadVoice: 'square', bassVoice: 'funk', arpVoice: 'pluck',
    lead: 'A4 . C5 Db5 . E5 Db5 . | C5 B4 Bb4 . A4 . E4 G4 | A4 C5 . C#5 E5 . D5 C5 | B4 . G#4 . A4 - E4 . | A4 . C5 Db5 . E5 Db5 . | A4 C5 . C#5 E5 . D5 C5 | C5 B4 Bb4 . A4 . E4 G4 | B4 . G#4 . A4 - E4 .',
    bass: 'A2 . A2 F2 A2 - A2 . | F2 . F2 D2 F2 - F2 . | D2 . D2 E2 D2 - D2 . | E2 . E2 A2 E2 - E2 . | A2 . A2 F2 A2 - A2 . | D2 . D2 E2 D2 - D2 . | F2 . F2 D2 F2 - F2 . | E2 . E2 A2 E2 - E2 .',
    arp: 'A3 . C4 . E4 . C4 . | C4 . E4 . G#4 . E4 . | E4 . G#4 . A3 . G#4 . | G#4 . A3 . C4 . A3 . | A3 . C4 . E4 . C4 . | E4 . G#4 . A3 . G#4 . | C4 . E4 . G#4 . E4 . | G#4 . A3 . C4 . A3 .',
    harmony: 'C4 - - . A3 - . . | E4 - - . C4 - . . | G#4 - - . E4 - . . | A3 - - . G#4 - . . | C4 - - . A3 - . . | G#4 - - . E4 - . . | E4 - - . C4 - . . | A3 - - . G#4 - . .',
    drums: 'X.H.B.H.K.X.S.O.|X.H.B.H.K.X.S.O.|X.H.B.H.K.X.S.O.|X.K.H.B.X.H.S.O.|X.H.B.H.K.X.S.O.|X.H.B.H.K.X.S.O.|X.H.B.H.K.X.S.O.|X.K.H.B.X.H.S.O.',
  },
  realm_abyss: {
    id: 'realm_abyss', title: 'Beneath the Seventh Bell', subtitle: '심해 크툴루 신전', isBoss: false, bpm: 102,
    leadVoice: 'organ', bassVoice: 'sub', arpVoice: 'none',
    lead: 'F3 - - . Ab3 - C4 . | B3 - . Gb3 F3 - . . | Db4 - C4 . Ab3 - Gb3 . | F3 - - - . . . . | F3 - - . Ab3 - C4 . | Db4 - C4 . Ab3 - Gb3 . | B3 - . Gb3 F3 - . . | F3 - - - . . . .',
    bass: 'F1 - - . F1 . Db2 . | Db2 - - . Db2 . Gb1 . | Gb1 - - . Gb1 . C2 . | C2 - - . C2 . F1 . | F1 - - . F1 . Db2 . | Gb1 - - . Gb1 . C2 . | Db2 - - . Db2 . Gb1 . | C2 - - . C2 . F1 .',
    arp: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .',
    harmony: 'Ab3 - - . F3 - . . | Db4 - - . Ab3 - . . | C4 - - . Db4 - . . | F3 - - . C4 - . . | Ab3 - - . F3 - . . | C4 - - . Db4 - . . | Db4 - - . Ab3 - . . | F3 - - . C4 - . .',
    drums: 'T...C...M...C...|T...C...M...C...|T...C...M...C...|T.....C.T...M...|T...C...M...C...|T...C...M...C...|T...C...M...C...|T.....C.T...M...',
  },
  boss_dagon: {
    id: 'boss_dagon', title: 'The Deep Answers', subtitle: '180F 심연의 군주 다곤', isBoss: true, bpm: 120,
    leadVoice: 'organ', bassVoice: 'taiko', arpVoice: 'bell',
    lead: 'F4 - Ab4 . C5 - B4 . | Gb4 F4 . Eb4 . C4 - . | Ab4 . B4 C5 - Eb5 C5 Ab4 | Gb4 . E4 F4 - - . . | F4 - Ab4 . C5 - B4 . | Ab4 . B4 C5 - Eb5 C5 Ab4 | Gb4 F4 . Eb4 . C4 - . | Gb4 . E4 F4 - - . .',
    bass: 'F2 . F2 Gb1 F2 - F2 . | Gb1 . Gb1 Ab1 Gb1 - Gb1 . | Ab1 . Ab1 C2 Ab1 - Ab1 . | C2 . C2 F2 C2 - C2 . | F2 . F2 Gb1 F2 - F2 . | Ab1 . Ab1 C2 Ab1 - Ab1 . | Gb1 . Gb1 Ab1 Gb1 - Gb1 . | C2 . C2 F2 C2 - C2 .',
    arp: 'F3 . C4 . Gb4 . C4 . | C4 . Gb4 . Ab4 . Gb4 . | Gb4 . Ab4 . F3 . Ab4 . | Ab4 . F3 . C4 . F3 . | F3 . C4 . Gb4 . C4 . | Gb4 . Ab4 . F3 . Ab4 . | C4 . Gb4 . Ab4 . Gb4 . | Ab4 . F3 . C4 . F3 .',
    harmony: 'C4 - - . F3 - . . | Gb4 - - . C4 - . . | Ab4 - - . Gb4 - . . | F3 - - . Ab4 - . . | C4 - - . F3 - . . | Ab4 - - . Gb4 - . . | Gb4 - - . C4 - . . | F3 - - . Ab4 - . .',
    drums: 'T...D.H.M.C.T.S.|T...D.H.M.C.T.S.|T...D.H.M.C.T.S.|T.H.T.D.M.K.D.O.|T...D.H.M.C.T.S.|T...D.H.M.C.T.S.|T...D.H.M.C.T.S.|T.H.T.D.M.K.D.O.',
  },
  realm_ark: {
    id: 'realm_ark', title: 'Porcelain Halo', subtitle: '기계 천국 아크', isBoss: false, bpm: 112,
    leadVoice: 'organ', bassVoice: 'sub', arpVoice: 'bell',
    lead: 'C4 - E4 G4 . C5 E4 . | D4 - F4 A4 . C5 A4 . | E4 G4 B4 - A4 G4 . . | E4 . D4 C4 - . . . | C4 - E4 G4 . C5 E4 . | E4 G4 B4 - A4 G4 . . | D4 - F4 A4 . C5 A4 . | E4 . D4 C4 - . . .',
    bass: 'C2 - - . C2 . D2 . | D2 - - . D2 . E2 . | E2 - - . E2 . G2 . | G2 - - . G2 . C2 . | C2 - - . C2 . D2 . | E2 - - . E2 . G2 . | D2 - - . D2 . E2 . | G2 - - . G2 . C2 .',
    arp: 'C4 . E4 . G4 . E4 . | E4 . G4 . B4 . G4 . | G4 . B4 . C4 . B4 . | B4 . C4 . E4 . C4 . | C4 . E4 . G4 . E4 . | G4 . B4 . C4 . B4 . | E4 . G4 . B4 . G4 . | B4 . C4 . E4 . C4 .',
    harmony: 'E4 - - . C4 - . . | G4 - - . E4 - . . | B4 - - . G4 - . . | C4 - - . B4 - . . | E4 - - . C4 - . . | B4 - - . G4 - . . | G4 - - . E4 - . . | C4 - - . B4 - . .',
    drums: 'T...C.S.H...K.H.|T...C.S.H...K.H.|T...C.S.H...K.H.|K.H...D.H.K...S.|T...C.S.H...K.H.|T...C.S.H...K.H.|T...C.S.H...K.H.|K.H...D.H.K...S.',
  },
  boss_metatron: {
    id: 'boss_metatron', title: 'Clockwork Judgment', subtitle: '190F 대천사 메타트론', isBoss: true, bpm: 144,
    leadVoice: 'brass', bassVoice: 'gallop', arpVoice: 'organ',
    lead: 'E4 . G4 B4 C5 - B4 A4 | F4 A4 C5 - B4 - G4 . | D#4 . F#4 A4 B4 D#5 C5 B4 | E4 G4 B4 . E5 - - . | E4 . G4 B4 C5 - B4 A4 | D#4 . F#4 A4 B4 D#5 C5 B4 | F4 A4 C5 - B4 - G4 . | E4 G4 B4 . E5 - - .',
    bass: 'E2 E2 . . E2 . F2 . | F2 F2 . . F2 . B1 . | B1 B1 . . B1 . E2 . | E2 E2 . . E2 . E2 . | E2 E2 . . E2 . F2 . | B1 B1 . . B1 . E2 . | F2 F2 . . F2 . B1 . | E2 E2 . . E2 . E2 .',
    arp: 'E4 . G4 . B4 . G4 . | G4 . B4 . C5 . B4 . | B4 . C5 . E4 . C5 . | C5 . E4 . G4 . E4 . | E4 . G4 . B4 . G4 . | B4 . C5 . E4 . C5 . | G4 . B4 . C5 . B4 . | C5 . E4 . G4 . E4 .',
    harmony: 'G4 - - . E4 - . . | B4 - - . G4 - . . | C5 - - . B4 - . . | E4 - - . C5 - . . | G4 - - . E4 - . . | C5 - - . B4 - . . | B4 - - . G4 - . . | E4 - - . C5 - . .',
    drums: 'T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.K.H.D.T.K.B.O.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.H.K.S.M.K.S.H.|T.K.H.D.T.K.B.O.',
  },
  realm_void: {
    id: 'realm_void', title: 'Starlight Below', subtitle: '공허의 성좌', isBoss: false, bpm: 104,
    leadVoice: 'bell', bassVoice: 'sub', arpVoice: 'bell',
    lead: 'Bb3 . F4 . Db4 - C4 . | Ab3 . Eb4 . Gb4 - . . | F4 - Db4 . C4 . Bb3 . | Eb4 . Gb4 F4 . Bb3 - . | Bb3 . F4 . Db4 - C4 . | F4 - Db4 . C4 . Bb3 . | Ab3 . Eb4 . Gb4 - . . | Eb4 . Gb4 F4 . Bb3 - .',
    bass: 'Bb1 - - . Bb1 . Ab1 . | Ab1 - - . Ab1 . Gb1 . | Gb1 - - . Gb1 . F1 . | F1 - - . F1 . Bb1 . | Bb1 - - . Bb1 . Ab1 . | Gb1 - - . Gb1 . F1 . | Ab1 - - . Ab1 . Gb1 . | F1 - - . F1 . Bb1 .',
    arp: 'Bb3 . Db4 . F4 . Db4 . | Db4 . F4 . Ab4 . F4 . | F4 . Ab4 . Bb3 . Ab4 . | Ab4 . Bb3 . Db4 . Bb3 . | Bb3 . Db4 . F4 . Db4 . | F4 . Ab4 . Bb3 . Ab4 . | Db4 . F4 . Ab4 . F4 . | Ab4 . Bb3 . Db4 . Bb3 .',
    harmony: 'Db4 - - . Bb3 - . . | F4 - - . Db4 - . . | Ab4 - - . F4 - . . | Bb3 - - . Ab4 - . . | Db4 - - . Bb3 - . . | Ab4 - - . F4 - . . | F4 - - . Db4 - . . | Bb3 - - . Ab4 - . .',
    drums: 'T...C...M...C...|T...C...M...C...|T...C...M...C...|T.....C.T...M...|T...C...M...C...|T...C...M...C...|T...C...M...C...|T.....C.T...M...',
  },
  boss_origin: {
    id: 'boss_origin', title: 'The Last Bell', subtitle: '200F 초대의 플레이어', isBoss: true, bpm: 132,
    leadVoice: 'organ', bassVoice: 'taiko', arpVoice: 'bell',
    lead: 'A3 C4 E4 - A4 - C5 B4 | F4 A4 C5 - D5 C5 A4 . | G#4 B4 D5 - E5 D5 B4 . | A4 E4 C4 E4 A4 - - . | A3 C4 E4 - A4 - C5 B4 | G#4 B4 D5 - E5 D5 B4 . | F4 A4 C5 - D5 C5 A4 . | A4 E4 C4 E4 A4 - - .',
    bass: 'A1 A1 . . A1 . F1 . | F1 F1 . . F1 . E2 . | E2 E2 . . E2 . A2 . | A2 A2 . . A2 . A1 . | A1 A1 . . A1 . F1 . | E2 E2 . . E2 . A2 . | F1 F1 . . F1 . E2 . | A2 A2 . . A2 . A1 .',
    arp: 'A3 . C4 . E4 . C4 . | C4 . E4 . G#4 . E4 . | E4 . G#4 . A3 . G#4 . | G#4 . A3 . C4 . A3 . | A3 . C4 . E4 . C4 . | E4 . G#4 . A3 . G#4 . | C4 . E4 . G#4 . E4 . | G#4 . A3 . C4 . A3 .',
    harmony: 'C4 - - . A3 - . . | E4 - - . C4 - . . | G#4 - - . E4 - . . | A3 - - . G#4 - . . | C4 - - . A3 - . . | G#4 - - . E4 - . . | E4 - - . C4 - . . | A3 - - . G#4 - . .',
    drums: 'T.K.D.H.M.C.T.S.|T.K.D.H.M.C.T.S.|T.K.D.H.M.C.T.S.|T.H.T.D.M.K.D.O.|T.K.D.H.M.C.T.S.|T.K.D.H.M.C.T.S.|T.K.D.H.M.C.T.S.|T.H.T.D.M.K.D.O.',
  },
};

const LEAGUE_STAGE_TRACK: Record<LeagueId, BgmTrackId> = {
  arena: 'stage_arena',
  western: 'stage_western',
  legends: 'stage_legends',
  martial: 'stage_martial',
  cyber: 'stage_cyber',
  mythic: 'stage_mythic',
};

const BOSS_ENEMY_TRACK: Record<string, BgmTrackId> = {
  // 6 League Final Bosses
  king: 'boss_king',
  ricochet_boss: 'boss_ricochet',
  ali: 'boss_ali',
  lubu: 'boss_lubu',
  omega_mkx: 'boss_omega_mkx',
  chronos: 'boss_chronos',
  // 7 Ascension Tower Super-Bosses
  phantom_joker: 'boss_phantom_joker',
  magnum_emperor: 'boss_magnum_emperor',
  leviathan: 'boss_leviathan',
  asura: 'boss_asura',
  zero_day: 'boss_zero_day',
  prometheus: 'boss_prometheus',
  alpha_omega: 'boss_alpha_omega',
  // 101F~200F Abyss Staircase Gatekeepers
  blackbeard: 'boss_blackbeard',
  count_volt: 'boss_count_volt',
  dracula: 'boss_dracula',
  ramses: 'boss_ramses',
  bahamut: 'boss_bahamut',
  freyja: 'boss_freyja',
  royal_flush: 'boss_royal_flush',
  dagon: 'boss_dagon',
  metatron: 'boss_metatron',
  origin: 'boss_origin',
};

/**
 * Resolves the musical track for any campaign round or Ascension/Abyss Tower floor.
 * - Bosses (6 league champions + 7 Tower super-bosses + Abyss gatekeepers) ALWAYS play their unique boss theme.
 * - 101F+ Abyss Realms play their dedicated worldview track.
 * - Regular Tower floors (31~99F) play the Ascension Tower theme.
 * - Regular campaign rounds play their league's theme track.
 */
export function resolveBgmTrack(
  leagueId: LeagueId,
  enemyId: string,
  towerFloor: number | null,
): BgmTrackId {
  const bossTrack = BOSS_ENEMY_TRACK[enemyId];
  if (bossTrack) return bossTrack;
  if (towerFloor !== null) {
    if (towerFloor >= 191 && towerFloor <= 200) return 'realm_void';
    if (towerFloor >= 181 && towerFloor <= 190) return 'realm_ark';
    if (towerFloor >= 171 && towerFloor <= 180) return 'realm_abyss';
    if (towerFloor >= 161 && towerFloor <= 170) return 'realm_casino';
    if (towerFloor >= 151 && towerFloor <= 160) return 'realm_frost';
    if (towerFloor >= 141 && towerFloor <= 150) return 'realm_dragon';
    if (towerFloor >= 131 && towerFloor <= 140) return 'realm_pharaoh';
    if (towerFloor >= 121 && towerFloor <= 130) return 'realm_gothic';
    if (towerFloor >= 111 && towerFloor <= 120) return 'realm_steampunk';
    if (towerFloor >= 101 && towerFloor <= 110) return 'realm_corsair';
    return 'stage_tower';
  }
  return LEAGUE_STAGE_TRACK[leagueId] ?? 'stage_arena';
}

interface CompiledTrack {
  spec: BgmTrackSpec;
  lead: ParsedStep[];
  bass: ParsedStep[];
  arp: ParsedStep[];
  harmony: ParsedStep[];
  drums: string[];
  length: number;
}

const BGM_PREF_KEY = 'gunglove_bgm_enabled_v1';

class BgmEngine {
  private enabled = true;
  private masterMuted = false;
  private backgroundPaused = false;
  private adPaused = false;

  private currentTrackId: BgmTrackId | null = null;
  private compiledCache = new Map<BgmTrackId, CompiledTrack>();
  private intensity: 1 | 2 = 1;

  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private boundCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(BGM_PREF_KEY);
        if (raw === '0') this.enabled = false;
      }
    } catch {
      // Ignore storage errors
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getCurrentTrack(): BgmTrackSpec | null {
    return this.currentTrackId ? BGM_TRACKS[this.currentTrackId] : null;
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(BGM_PREF_KEY, on ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
    if (!on) {
      this.stopScheduler();
      this.fadeMaster(0.0001, 0.12);
    } else {
      this.tryStartIfReady();
    }
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    if (muted) {
      this.stopScheduler();
      this.fadeMaster(0.0001, 0.08);
    } else {
      this.tryStartIfReady();
    }
  }

  private isSuspended(): boolean {
    return this.backgroundPaused || this.adPaused;
  }

  private applySuspendState(): void {
    const ctx = this.boundCtx ?? sfx.getSharedContext();
    if (this.isSuspended()) {
      this.stopScheduler();
      this.fadeMaster(0.0001, 0.03);
      if (ctx && ctx.state === 'running') {
        try {
          void ctx.suspend();
        } catch {
          // Ignore suspend errors on unsupported WebViews
        }
      }
    } else {
      if (ctx && ctx.state === 'suspended') {
        try {
          void ctx.resume();
        } catch {
          // Ignore resume errors
        }
      }
      this.tryStartIfReady();
    }
  }

  public setBackgroundPaused(paused: boolean): void {
    this.backgroundPaused = paused;
    this.applySuspendState();
  }

  public setAdPaused(paused: boolean): void {
    this.adPaused = paused;
    this.applySuspendState();
  }

  public isAdPaused(): boolean {
    return this.adPaused;
  }

  public setIntensity(level: 1 | 2): void {
    this.intensity = level;
  }

  /**
   * Smoothly ducks BGM volume during KO slow-motion or victory fanfares.
   */
  public duck(multiplier = 0.2, holdSeconds = 1.4): void {
    const ctx = this.boundCtx;
    if (!ctx || !this.duckGain) return;
    const now = ctx.currentTime;
    try {
      this.duckGain.gain.cancelScheduledValues(now);
      this.duckGain.gain.setValueAtTime(Math.max(0.01, this.duckGain.gain.value), now);
      this.duckGain.gain.linearRampToValueAtTime(multiplier, now + 0.08);
      this.duckGain.gain.setValueAtTime(multiplier, now + holdSeconds);
      this.duckGain.gain.linearRampToValueAtTime(1.0, now + holdSeconds + 0.45);
    } catch {
      // Ignore audio scheduling glitches
    }
  }

  /**
   * Switch to (or stay on) a track. Returns true if the track changed.
   */
  public playTrack(trackId: BgmTrackId, intensity: 1 | 2 = 1): boolean {
    const changed = this.currentTrackId !== trackId;
    this.currentTrackId = trackId;
    this.intensity = intensity;
    if (changed) {
      this.currentStep = 0;
    }
    this.tryStartIfReady(changed);
    return changed;
  }

  /**
   * Called on user gesture (`pointerdown` / keydown) so mobile WebView unlocks & begins BGM.
   */
  public unlockAndResume(): void {
    this.tryStartIfReady(false);
  }

  public stop(): void {
    this.stopScheduler();
    this.fadeMaster(0.0001, 0.15);
  }

  private ensureAudioGraph(): AudioContext | null {
    if (!this.enabled || this.masterMuted || this.isSuspended()) return null;
    const ctx = sfx.getSharedContext();
    if (!ctx) return null;

    if (this.boundCtx !== ctx) {
      this.boundCtx = ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(14, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.006, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(4200, ctx.currentTime);
      warmth.Q.setValueAtTime(0.65, ctx.currentTime);

      const duck = ctx.createGain();
      duck.gain.setValueAtTime(1.0, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      master.connect(duck);
      duck.connect(warmth);
      warmth.connect(comp);
      comp.connect(ctx.destination);

      this.masterGain = master;
      this.duckGain = duck;
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }

    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private fadeMaster(target: number, sec: number): void {
    if (!this.boundCtx || !this.masterGain) return;
    const now = this.boundCtx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + sec);
    } catch {
      // Ignore
    }
  }

  private getCompiled(id: BgmTrackId): CompiledTrack {
    const cached = this.compiledCache.get(id);
    if (cached) return cached;
    const spec = BGM_TRACKS[id];
    const lead = parsePattern(spec.lead);
    const bass = parsePattern(spec.bass);
    const arp = parsePattern(spec.arp);
    const harmony = parsePattern(spec.harmony);
    const drums = parseDrums(spec.drums);
    const compiled: CompiledTrack = {
      spec,
      lead,
      bass,
      arp,
      harmony,
      drums,
      length: Math.max(lead.length, drums.length),
    };
    this.compiledCache.set(id, compiled);
    return compiled;
  }

  private tryStartIfReady(restartPhrase = false): void {
    if (!this.currentTrackId || !this.enabled || this.masterMuted || this.isSuspended()) {
      return;
    }
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    // Target BGM master level balanced cleanly beneath SFX
    this.fadeMaster(0.24, 0.25);

    if (restartPhrase) {
      this.nextStepTime = ctx.currentTime + 0.05;
    }

    if (this.timerId === null && typeof window !== 'undefined') {
      this.nextStepTime = Math.max(this.nextStepTime, ctx.currentTime + 0.05);
      this.timerId = window.setInterval(() => this.schedulerTick(), 25);
    }
  }

  private stopScheduler(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private schedulerTick(): void {
    if (!this.currentTrackId || !this.enabled || this.masterMuted || this.isSuspended()) {
      this.stopScheduler();
      return;
    }
    const ctx = this.boundCtx;
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const compiled = this.getCompiled(this.currentTrackId);
    const effectiveBpm = compiled.spec.bpm * (this.intensity >= 2 ? 1.06 : 1.0);
    const stepDur = 60 / effectiveBpm / 4; // 16th note duration
    const swing = compiled.spec.swing ?? 0;

    // Prevent catch-up burst if main thread stalled
    if (this.nextStepTime < ctx.currentTime - 0.25) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    const lookaheadSec = 0.13;
    while (this.nextStepTime < ctx.currentTime + lookaheadSec) {
      const idx = this.currentStep % compiled.length;
      const swingOffset = idx % 2 === 1 ? stepDur * swing : 0;
      const playTime = this.nextStepTime + swingOffset;

      this.scheduleStep(ctx, compiled, idx, playTime, stepDur);

      this.nextStepTime += stepDur;
      this.currentStep = (this.currentStep + 1) % compiled.length;
    }
  }

  private scheduleStep(
    ctx: AudioContext,
    track: CompiledTrack,
    idx: number,
    time: number,
    stepDur: number,
  ): void {
    const { spec } = track;
    const mIdx = idx % track.lead.length;
    const dIdx = idx % track.drums.length;

    const leadStep = track.lead[mIdx];
    if (leadStep && leadStep.midi !== null) {
      this.triggerLead(
        ctx,
        spec.leadVoice,
        midiToHz(leadStep.midi),
        time,
        leadStep.lengthSteps * stepDur * 0.9,
        spec.leadGain ?? 0.2,
      );
    }

    const bassStep = track.bass[mIdx];
    if (bassStep && bassStep.midi !== null) {
      this.triggerBass(
        ctx,
        spec.bassVoice,
        midiToHz(bassStep.midi),
        time,
        bassStep.lengthSteps * stepDur * 0.86,
        spec.bassGain ?? 0.25,
      );
    }

    const arpStep = track.arp[mIdx];
    if (spec.arpVoice !== 'none' && arpStep && arpStep.midi !== null) {
      this.triggerArp(
        ctx,
        spec.arpVoice,
        midiToHz(arpStep.midi),
        time,
        Math.max(stepDur * 0.72, arpStep.lengthSteps * stepDur * 0.75),
        spec.arpGain ?? 0.085,
      );
    }

    // Phase 2 / Overdrive intensity layer!
    if (this.intensity >= 2) {
      const harmStep = track.harmony[mIdx];
      if (harmStep && harmStep.midi !== null) {
        this.triggerLead(
          ctx,
          spec.leadVoice === 'whistle' ? 'pluck' : 'square',
          midiToHz(harmStep.midi),
          time,
          harmStep.lengthSteps * stepDur * 0.82,
          (spec.leadGain ?? 0.2) * 0.42,
        );
      }
      // Subtle 16th-note pulse hat on offbeats for extra urgency
      if (dIdx % 2 === 1 && track.drums[dIdx] === '.') {
        this.triggerDrum(ctx, 'H', time, (spec.drumGain ?? 0.24) * 0.45);
      }
    }

    const drumTok = track.drums[dIdx];
    if (drumTok && drumTok !== '.') {
      this.triggerDrum(ctx, drumTok, time, spec.drumGain ?? 0.24);
    }
  }

  private triggerLead(
    ctx: AudioContext,
    voice: LeadVoice,
    hz: number,
    time: number,
    dur: number,
    vol: number,
  ): void {
    if (!this.masterGain) return;
    const safeDur = Math.max(0.05, dur);

    if (voice === 'brass') {
      // Dual slightly detuned sawtooth oscillators through punchy brass filter sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4600, hz * 2.2), time);
      filter.frequency.exponentialRampToValueAtTime(Math.min(5400, hz * 6.5), time + 0.045);
      filter.frequency.exponentialRampToValueAtTime(Math.min(3000, hz * 3.0), time + safeDur);
      filter.Q.setValueAtTime(1.4, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.018);
      gain.gain.setValueAtTime(vol * 0.85, time + Math.max(0.03, safeDur * 0.72));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.04);

      filter.connect(gain).connect(this.masterGain);
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(hz, time);
        osc.detune.setValueAtTime(detune, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + safeDur + 0.05);
      }
      return;
    }

    if (voice === 'pluck') {
      // Crisp plucked shamisen/harpsichord/western guitar
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(3400, hz * 5.2), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(340, hz * 1.3), time + Math.min(0.24, safeDur));
      filter.Q.setValueAtTime(1.4, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 1.1, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.05);

      osc.connect(filter).connect(gain).connect(this.masterGain);
      osc.start(time);
      osc.stop(time + safeDur + 0.06);
      return;
    }

    if (voice === 'whistle') {
      // Expressive Spaghetti Western whistle with subtle slide & vibrato
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz * 0.96, time);
      osc.frequency.exponentialRampToValueAtTime(hz, time + 0.045);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.8, time);
      lfoGain.gain.setValueAtTime(hz * 0.012, time);
      lfo.connect(lfoGain).connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 1.15, time + 0.035);
      gain.gain.setValueAtTime(vol * 0.95, time + Math.max(0.05, safeDur * 0.78));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.06);

      osc.connect(gain).connect(this.masterGain);
      osc.start(time);
      lfo.start(time);
      osc.stop(time + safeDur + 0.07);
      lfo.stop(time + safeDur + 0.07);
      return;
    }

    if (voice === 'organ') {
      // Gothic / baroque synth organ (fundamental + octave + fifth)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.85, time + 0.012);
      gain.gain.setValueAtTime(vol * 0.78, time + Math.max(0.03, safeDur * 0.85));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.05);

      filter.connect(gain).connect(this.masterGain);
      const ratios: Array<[number, OscillatorType, number]> = [
        [1, 'square', 0.62],
        [2, 'triangle', 0.18],
        [1.5, 'sine', 0.16],
      ];
      for (const [ratio, type, weight] of ratios) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(hz * ratio, time);
        g.gain.setValueAtTime(weight, time);
        osc.connect(g).connect(filter);
        osc.start(time);
        osc.stop(time + safeDur + 0.06);
      }
      return;
    }

    if (voice === 'bell') {
      // Crystal / sonar metallic FM chime
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const gain = ctx.createGain();

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(hz, time);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(hz * 2.0, time);
      modGain.gain.setValueAtTime(hz * 0.85, time);
      modGain.gain.exponentialRampToValueAtTime(1, time + Math.min(0.2, safeDur));

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 1.05, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.14);

      mod.connect(modGain).connect(carrier.frequency);
      carrier.connect(gain).connect(this.masterGain);
      carrier.start(time);
      mod.start(time);
      carrier.stop(time + safeDur + 0.16);
      mod.stop(time + safeDur + 0.16);
      return;
    }

    // Default: warm 'square' or cutting 'saw' retro arcade lead
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = voice === 'saw' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(hz, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(voice === 'saw' ? 3800 : 2800, time);
    filter.Q.setValueAtTime(voice === 'saw' ? 2.2 : 1.0, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.68), time + Math.min(0.09, safeDur * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.035);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + safeDur + 0.045);
  }

  private triggerBass(
    ctx: AudioContext,
    voice: BassVoice,
    hz: number,
    time: number,
    dur: number,
    vol: number,
  ): void {
    if (!this.masterGain) return;
    const safeDur = Math.max(0.05, dur);

    // Layer fundamental + warm harmonic so bass is punchy even on phone speakers!
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = voice === 'sub' ? 'triangle' : voice === 'taiko' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(hz, time);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(hz, time);

    if (voice === 'taiko') {
      osc.frequency.setValueAtTime(hz * 1.35, time);
      osc.frequency.exponentialRampToValueAtTime(hz, time + 0.055);
    }

    filter.type = 'lowpass';
    const startCut =
      voice === 'funk' ? 1450 : voice === 'synth' ? 1200 : voice === 'sub' ? 360 : 880;
    const endCut = voice === 'sub' ? 160 : 290;
    filter.frequency.setValueAtTime(startCut, time);
    filter.frequency.exponentialRampToValueAtTime(endCut, time + Math.min(0.18, safeDur));
    filter.Q.setValueAtTime(voice === 'synth' || voice === 'funk' ? 2.4 : 1.0, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.04);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, time);

    osc.connect(filter);
    sub.connect(subGain).connect(filter);
    filter.connect(gain).connect(this.masterGain);

    osc.start(time);
    sub.start(time);
    osc.stop(time + safeDur + 0.05);
    sub.stop(time + safeDur + 0.05);
  }

  private triggerArp(
    ctx: AudioContext,
    voice: ArpVoice,
    hz: number,
    time: number,
    dur: number,
    vol: number,
  ): void {
    if (!this.masterGain || voice === 'none') return;
    const safeDur = Math.max(0.04, dur);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = voice === 'pluck' ? 'sawtooth' : voice === 'bell' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(voice === 'pluck' ? 3200 : 2200, time);
    filter.frequency.exponentialRampToValueAtTime(750, time + safeDur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + safeDur + 0.03);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  private triggerDrum(ctx: AudioContext, tok: string, time: number, vol: number): void {
    if (!this.masterGain) return;
    if (tok === 'X') {
      this.playKick(ctx, time, vol);
      this.playHat(ctx, time, vol * 0.42, 0.035);
      return;
    }
    if (tok === 'B') {
      this.playSnare(ctx, time, vol * 0.85);
      this.playHat(ctx, time, vol * 0.4, 0.035);
      return;
    }
    if (tok === 'D') {
      this.playTaiko(ctx, time, vol * 0.9, 130);
      this.playSnare(ctx, time, vol * 0.65);
      return;
    }
    switch (tok) {
      case 'K':
        this.playKick(ctx, time, vol);
        break;
      case 'S':
        this.playSnare(ctx, time, vol * 0.85);
        break;
      case 'H':
        this.playHat(ctx, time, vol * 0.45, 0.035);
        break;
      case 'O':
        this.playHat(ctx, time, vol * 0.5, 0.12);
        break;
      case 'T':
        this.playTaiko(ctx, time, vol * 0.95, 118);
        break;
      case 'M':
        this.playTaiko(ctx, time, vol * 0.72, 225);
        break;
      case 'C':
        this.playClockTick(ctx, time, vol * 0.52);
        break;
      case 'W':
        this.playWhipRim(ctx, time, vol * 0.65);
        break;
    }
  }

  private playKick(ctx: AudioContext, time: number, vol: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    gain.gain.setValueAtTime(vol * 1.15, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(gain).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playSnare(ctx: AudioContext, time: number, vol: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    // Crisp filtered noise snap
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, time);
    filter.Q.setValueAtTime(0.9, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.85, time);
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    src.connect(filter).connect(ng).connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.12);

    // Snare body thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, time);
    osc.frequency.exponentialRampToValueAtTime(115, time + 0.06);
    og.gain.setValueAtTime(vol * 0.45, time);
    og.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
    osc.connect(og).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.085);
  }

  private playHat(ctx: AudioContext, time: number, vol: number, dur: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp).connect(g).connect(this.masterGain);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  private playTaiko(ctx: AudioContext, time: number, vol: number, startHz: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.58, time + 0.16);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
    osc.connect(gain).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playClockTick(ctx: AudioContext, time: number, vol: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2400, time);
    osc.frequency.exponentialRampToValueAtTime(1400, time + 0.018);
    gain.gain.setValueAtTime(vol * 0.55, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);
    osc.connect(gain).connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.03);
  }

  private playWhipRim(ctx: AudioContext, time: number, vol: number): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, time);
    bp.Q.setValueAtTime(3.2, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    src.connect(bp).connect(g).connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.065);
  }
}

export const bgm = new BgmEngine();
