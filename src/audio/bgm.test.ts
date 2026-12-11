import { describe, expect, it } from 'vitest';
import {
  BGM_TRACKS,
  midiToHz,
  noteToMidi,
  parseDrums,
  parsePattern,
  resolveBgmTrack,
  type BgmTrackId,
} from './bgm';
import { LEAGUE_ORDER, LEAGUES } from '../game/enemies';
import { getTowerFloorConfig } from '../game/tower';

describe('GUNGLOVE Stage & Boss BGM Engine', () => {
  it('validates all 40 tracks have exact 48/64-step patterns and valid notes/BPM', () => {
    const trackIds = Object.keys(BGM_TRACKS) as BgmTrackId[];
    expect(trackIds.length).toBe(40);

    for (const id of trackIds) {
      const spec = BGM_TRACKS[id];
      expect(spec.bpm, `${id} BPM`).toBeGreaterThanOrEqual(100);
      expect(spec.bpm, `${id} BPM`).toBeLessThanOrEqual(180);

      const lead = parsePattern(spec.lead);
      const bass = parsePattern(spec.bass);
      const arp = parsePattern(spec.arp);
      const harmony = parsePattern(spec.harmony);
      const drums = parseDrums(spec.drums);

      expect([48, 64], `${id} lead steps (3/4 or 4/4)`).toContain(lead.length);
      expect(bass.length, `${id} bass steps`).toBe(lead.length);
      expect(arp.length, `${id} arp steps`).toBe(lead.length);
      expect(harmony.length, `${id} harmony steps`).toBe(lead.length);
      expect(drums.length, `${id} drum steps`).toBe(lead.length * 2);

      expect(lead.some((s) => s.midi !== null), `${id} lead has notes`).toBe(true);
      expect(bass.some((s) => s.midi !== null), `${id} bass has notes`).toBe(true);
      expect(harmony.some((s) => s.midi !== null), `${id} harmony has notes`).toBe(true);

      // Guard against shrill/piercing high-register notes across all tracks!
      const maxLead = Math.max(...lead.map((s) => s.midi ?? 0));
      const maxArp = Math.max(...arp.map((s) => s.midi ?? 0));
      const maxHarm = Math.max(...harmony.map((s) => s.midi ?? 0));
      expect(maxLead, `${id} lead pitch ceiling (<= E5)`).toBeLessThanOrEqual(76);
      expect(maxArp, `${id} arp pitch ceiling (<= C5)`).toBeLessThanOrEqual(72);
      expect(maxHarm, `${id} harmony pitch ceiling (<= D#5)`).toBeLessThanOrEqual(75);
    }
  });

  it('assigns 6 unique league stage tracks and 6 unique league final boss tracks', () => {
    const stageTracks = new Set<BgmTrackId>();
    const bossTracks = new Set<BgmTrackId>();

    for (const leagueId of LEAGUE_ORDER) {
      const enemies = LEAGUES[leagueId].enemies;
      expect(enemies.length).toBe(5);

      // Rounds 1-4 share the league's theme track
      const r1Track = resolveBgmTrack(leagueId, enemies[0].id, null);
      expect(BGM_TRACKS[r1Track].isBoss).toBe(false);
      for (let i = 0; i < 4; i++) {
        expect(resolveBgmTrack(leagueId, enemies[i].id, null)).toBe(r1Track);
      }
      stageTracks.add(r1Track);

      // Round 5 league champion gets a dedicated unique boss theme
      const bossTrack = resolveBgmTrack(leagueId, enemies[4].id, null);
      expect(BGM_TRACKS[bossTrack].isBoss).toBe(true);
      bossTracks.add(bossTrack);
    }

    expect(stageTracks.size).toBe(6);
    expect(bossTracks.size).toBe(6);
  });

  it('assigns 7 unique super-boss themes across Ascension Tower 31F-100F', () => {
    const superBossFloors = [40, 50, 60, 70, 80, 90, 100];
    const towerBossTracks = new Set<BgmTrackId>();

    for (let floor = 31; floor <= 100; floor++) {
      const cfg = getTowerFloorConfig(floor);
      const trackId = resolveBgmTrack('mythic', cfg.archetype.id, floor);
      expect(BGM_TRACKS[trackId]).toBeDefined();

      if (superBossFloors.includes(floor)) {
        expect(BGM_TRACKS[trackId].isBoss, `${floor}F super-boss`).toBe(true);
        towerBossTracks.add(trackId);
      }
    }

    expect(towerBossTracks.size).toBe(7);

    // 101F~150F Abyss Staircase Phase 1 & 2 (5 Realms + 5 Gatekeeper Bosses)
    expect(resolveBgmTrack('mythic', 'corsair_gunner', 101)).toBe('realm_corsair');
    expect(resolveBgmTrack('mythic', 'blackbeard', 110)).toBe('boss_blackbeard');
    expect(resolveBgmTrack('mythic', 'steam_golem', 111)).toBe('realm_steampunk');
    expect(resolveBgmTrack('mythic', 'count_volt', 120)).toBe('boss_count_volt');
    expect(resolveBgmTrack('mythic', 'crimson_thrall', 121)).toBe('realm_gothic');
    expect(resolveBgmTrack('mythic', 'dracula', 130)).toBe('boss_dracula');
    expect(resolveBgmTrack('mythic', 'anubis_guard', 131)).toBe('realm_pharaoh');
    expect(resolveBgmTrack('mythic', 'ramses', 140)).toBe('boss_ramses');
    expect(resolveBgmTrack('mythic', 'drake_knight', 141)).toBe('realm_dragon');
    expect(resolveBgmTrack('mythic', 'bahamut', 150)).toBe('boss_bahamut');
    expect(BGM_TRACKS.boss_blackbeard.isBoss).toBe(true);
    expect(BGM_TRACKS.boss_count_volt.isBoss).toBe(true);
    expect(BGM_TRACKS.boss_dracula.isBoss).toBe(true);
    expect(BGM_TRACKS.boss_ramses.isBoss).toBe(true);
    expect(BGM_TRACKS.boss_bahamut.isBoss).toBe(true);
    for (const [floor, track] of [
      [151, 'realm_frost'], [160, 'boss_freyja'], [161, 'realm_casino'],
      [170, 'boss_royal_flush'], [171, 'realm_abyss'], [180, 'boss_dagon'],
      [181, 'realm_ark'], [190, 'boss_metatron'], [191, 'realm_void'], [200, 'boss_origin'],
    ] as const) {
      const cfg = getTowerFloorConfig(floor);
      expect(resolveBgmTrack('mythic', cfg.archetype.id, floor)).toBe(track);
      expect(BGM_TRACKS[track].isBoss).toBe(floor % 10 === 0);
    }

    // Ensure Tower super-boss tracks do not collide with the 6 campaign league final boss tracks
    const campaignBossTracks = new Set(
      LEAGUE_ORDER.map((lid) => resolveBgmTrack(lid, LEAGUES[lid].enemies[4].id, null)),
    );
    for (const t of towerBossTracks) {
      expect(campaignBossTracks.has(t), `${t} should not collide with campaign boss`).toBe(false);
    }
  });

  it('converts note tokens to MIDI and Hz accurately', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(midiToHz(69)).toBeCloseTo(440, 4);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#3')).toBe(54);
    expect(noteToMidi('Bb2')).toBe(46);
    expect(noteToMidi('.')).toBeNull();
    expect(noteToMidi('-')).toBeNull();
  });
});
