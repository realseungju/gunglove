import type { BeatEvent } from '../game/types';

/**
 * Full Cinematic Retro-Arcade Web Audio Synthesizer for GUNGLOVE.
 * Layers punch impact, gun acoustics, brass shell clinks, sniper lock-on,
 * bullet-time slip whoosh, slow-mo KO bass drop, mat bounce thud, and boxing bells!
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public getSharedContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.035);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playRoundBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playBell(ctx, 2, 0.16);
  }

  public playOverdriveActivate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((hz, i) => {
      const start = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, start);
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
    this.playSubPunch(ctx, 180, 55, 0.24, 0.35);
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((hz, i) => {
      const start = now + i * 0.11;
      const dur = i === notes.length - 1 ? 0.5 : 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(hz, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
    this.playCrowdCheer(ctx, 0.9, 0.14);
  }

  public playWindup(move: string, targetMarked = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (move === 'cross') {
      if (targetMarked) {
        // Sharp double-beep sniper LOCK-ON!
        [0, 0.065].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(i === 0 ? 1180 : 1760, now + offset);
          gain.gain.setValueAtTime(0.08, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.055);
        });
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(720, now);
        osc.frequency.exponentialRampToValueAtTime(1480, now + 0.13);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } else if (move === 'upper') {
      // Heavy shotgun pump rack (chck-CHCK!)
      this.playReload(ctx, 0.06, 0.18);
    }
  }

  /**
   * Deep cinematic bass drop when entering KO slow-motion!
   */
  public playSlowMoDrop(move: string): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.72);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.8);

    // Filtered air time-warp whoosh
    this.playNoiseBurst(ctx, 0.55, 620, 0.18, 0.03, 'lowpass');

    if (move === 'jab') {
      // Cool lone brass shell clinks in slow motion!
      this.playShellClink(ctx, 0.35, 0.1);
      this.playShellClink(ctx, 0.65, 0.07);
    }
  }

  /**
   * Hollow boxing ring mat impact when a sky-launched fighter slams down!
   */
  public playMatSlam(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playSubPunch(ctx, 130, 30, 0.28, 0.5);
    this.playNoiseBurst(ctx, 0.18, 520, 0.3, 0, 'lowpass');
    this.playBell(ctx, 3, 0.19);
    this.playCrowdCheer(ctx, 0.9, 0.16);
  }

  public playEvent(ev: BeatEvent): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ev.type === 'ko') {
      this.playSlowMoDrop(ev.move);
      if (ev.move !== 'upper') {
        // Non-uppercut KOs ring bell shortly after slow-mo drop
        setTimeout(() => {
          const c = this.ensureContext();
          if (c) {
            this.playBell(c, 3, 0.19);
            this.playCrowdCheer(c, 0.85, 0.15);
          }
        }, 520);
      }
      return;
    }

    if (ev.type === 'phase_shift') {
      if (ev.isLubuSoulRebirth) {
        // 3-stage Soul Rebirth audio: eerie soul rise -> blazing scream roar -> thunderous re-entry boom!
        this.playSlowMoDrop('upper');
        setTimeout(() => {
          const c = this.ensureContext();
          if (!c) return;
          const now = c.currentTime;
          // Screaming warrior spirit roar!
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.25);
          osc.frequency.exponentialRampToValueAtTime(110, now + 0.58);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
          osc.connect(gain).connect(c.destination);
          osc.start(now);
          osc.stop(now + 0.64);
          this.playNoiseBurst(c, 0.5, 1800, 0.24, 0, 'bandpass');
        }, 620);
        setTimeout(() => {
          const c = this.ensureContext();
          if (!c) return;
          this.playShotgun(c);
          this.playBell(c, 2, 0.2);
          this.playCrowdCheer(c, 0.85, 0.18);
        }, 1360);
        return;
      }
      this.playSlowMoDrop('cross');
      this.playBell(ctx, 2, 0.14);
      this.playCrowdCheer(ctx, 0.7, 0.16);
      return;
    }

    if (ev.type === 'iaido_charge') {
      // Metallic katana unsheathe SHING!
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(3200, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
      return;
    }

    if (ev.type === 'iaido_broken' || ev.type === 'barrage_broken') {
      this.playShieldShatter(ctx);
      this.playWhiff(ctx);
      return;
    }

    if (ev.type === 'slip_ready') {
      if (ev.move === 'joker_trap') {
        this.playGlitchHack(ctx, 1120);
      } else {
        this.playSlipReady(ctx);
      }
      return;
    }
    if (ev.type === 'slip_whiff') {
      this.playWhiff(ctx);
      return;
    }
    if (ev.type === 'attack_dodged') {
      // Bullet-time air zip + crisp bolt reload + bright counter chime!
      this.playBulletZip(ctx);
      this.playReload(ctx, 0.06, 0.18);
      this.playCounterDing(ctx);
      return;
    }
    if (ev.type === 'attack_whiff' || ev.type === 'no_ammo') {
      this.playWhiff(ctx);
      return;
    }
    if (ev.type === 'guard_up') {
      if (ev.move === 'stealth_hack' || ev.move === 'rule_rewrite') {
        this.playGlitchHack(ctx, ev.move === 'stealth_hack' ? 1480 : 960);
      } else {
        this.playGuardUp(ctx);
      }
      return;
    }
    if (ev.type === 'move_step') {
      const movedForward =
        ev.actor === 'player'
          ? ev.actorPosAfter > ev.actorPosBefore
          : ev.actorPosAfter < ev.actorPosBefore;
      this.playStep(ctx, movedForward);
      return;
    }

    // Special sound for Shaolin Monk Golden Body 0-dmg bell block!
    if (ev.bonusTags.some((t) => t.includes('금강불괴'))) {
      this.playBell(ctx, 1, 0.22);
      this.playSubPunch(ctx, 220, 80, 0.16, 0.24);
      return;
    }

    // Gunfire + genre boss weapon acoustic layers (ALL 37 bosses covered + fallback!)
    if (
      ev.move === 'parthian_shot' ||
      ev.move === 'horse_volley' ||
      ev.move === 'shuriken_burst' ||
      ev.move === 'card_trick' || ev.move === 'loaded_chip' || ev.move === 'royal_showdown'
    ) {
      // Crisp bowstring / throwing blade / razor playing card zip + impact thud!
      this.playBowTwang(ctx);
      this.playBulletZip(ctx);
      this.playSubPunch(ctx, 180, 58, 0.12, 0.28);
    } else if (
      ev.move === 'shock_mine' ||
      ev.move === 'arc_bolt' ||
      ev.move === 'malware_spike'
    ) {
      // High-voltage Tesla electric arc / Zero-Day cyber data spike!
      if (ev.move === 'malware_spike') this.playGlitchHack(ctx, 1620);
      this.playElectricZap(ctx);
      this.playSubPunch(ctx, 210, 48, 0.18, 0.34);
    } else if (ev.move === 'harpoon_pull' || ev.move === 'tidal_wave' ||
               ev.move === 'tentacle_lash' || ev.move === 'abyssal_call' || ev.move === 'origin_pulse') {
      // Deep-sea harpoon winch / crashing abyssal tsunami roar!
      this.playNoiseBurst(ctx, ev.move === 'tidal_wave' ? 0.34 : 0.16, 1600, 0.44, 0, 'bandpass');
      this.playSubPunch(ctx, 145, 32, 0.28, 0.46);
    } else if (
      ev.move === 'solar_flare' ||
      ev.move === 'phoenix_dive' ||
      ev.move === 'cannon_blast' ||
      ev.move === 'steam_cannon' ||
      ev.move === 'solar_obelisk' ||
      ev.move === 'dragon_breath' || ev.move === 'ice_lance' || ev.move === 'whiteout' || ev.move === 'judgment_ray'
    ) {
      // Blazing Prometheus sun-pillar / Corsair cannonball / Steampunk pressure / Pharaoh beam / Dragon breath!
      this.playShotgun(ctx);
      this.playNoiseBurst(ctx, 0.26, 2600, 0.36, 0.03, 'bandpass');
    } else if (
      ev.move === 'musket_volley' ||
      ev.move === 'piston_smash' ||
      ev.move === 'blood_fang' ||
      ev.move === 'bat_swarm' ||
      ev.move === 'mummy_bind' ||
      ev.move === 'tail_whip'
    ) {
      // Rapid multi-hit & heavy realm attacks!
      this.playSmg(ctx);
      this.playSubPunch(ctx, 165, 38, 0.22, 0.4);
    } else if (
      ev.move === 'golden_cylinder' ||
      ev.move === 'emperor_decree' ||
      ev.move === 'omega_genesis'
    ) {
      // Imperial golden magnum thunder / Cosmic creator genesis beam!
      this.playSniper(ctx);
      this.playShotgun(ctx);
      this.playBell(ctx, 1, 0.12);
    } else if (ev.move === 'asura_wrath' || ev.move === 'asura_palm') {
      // Six-armed flurry punch impacts!
      this.playSmg(ctx);
      this.playSubPunch(ctx, 175, 36, 0.24, 0.42);
    } else if (
      ev.move === 'iaido_slash' ||
      ev.move === 'iaido_cleave' ||
      ev.move === 'dual_iaido' ||
      ev.move === 'cross_slash' ||
      ev.move === 'heaven_cleave' ||
      ev.move === 'halberd_sweep' ||
      ev.move === 'musou_rampage' ||
      ev.move === 'assassinate'
    ) {
      this.playNoiseBurst(ctx, 0.14, 5200, 0.34, 0, 'bandpass');
      this.playSubPunch(ctx, 260, 45, 0.22, 0.36);
    } else if (
      ev.move === 'spear_thrust' ||
      ev.move === 'shield_bash' ||
      ev.move === 'flame_lance' ||
      ev.move === 'axe_throw'
    ) {
      this.playNoiseBurst(ctx, 0.12, 3000, 0.28);
      this.playSubPunch(ctx, 180, 40, 0.2, 0.38);
    } else if (
      ev.move === 'palm_strike' ||
      ev.move === 'dialectic_flurry' ||
      ev.move === 'arhat_palm' ||
      ev.move === 'pull_counter' ||
      ev.move === 'flicker_jab' ||
      ev.move === 'blitz_flurry' ||
      ev.move === 'jet_kick'
    ) {
      this.playNoiseBurst(ctx, 0.09, 1400, 0.3);
      this.playSubPunch(ctx, 165, 52, 0.15, 0.36);
    } else if (
      ev.move === 'vajra_smash' ||
      ev.move === 'berserk_charge' ||
      ev.move === 'war_stomp' ||
      ev.move === 'heavy_cross' ||
      ev.move === 'wrecking_upper' ||
      ev.move === 'peekaboo_upper' ||
      ev.move === 'butterfly_sting'
    ) {
      // Heavy boxing / martial impact boom!
      this.playNoiseBurst(ctx, 0.22, 1200, 0.42);
      this.playSubPunch(ctx, 150, 30, 0.28, 0.48);
    } else if (
      ev.move === 'magnum_rush' ||
      ev.move === 'splash_missile' ||
      ev.move === 'omega_overdrive'
    ) {
      this.playShotgun(ctx);
      this.playSniper(ctx);
    } else if (
      ev.move === 'jab' || ev.move === 'origin_jab' || ev.move === 'origin_counter_jab' || ev.move === 'origin_counter' ||
      ev.move === 'quick_six' ||
      ev.move === 'gunkata_shot' ||
      ev.move === 'pencil_counter'
    ) {
      this.playNoiseBurst(ctx, 0.085, 2400, 0.28);
      this.playSubPunch(ctx, 190, 62, 0.1, 0.3);
      this.playShellClink(ctx, 0.17, 0.055);
    } else if (
      ev.move === 'cross' ||
      ev.move === 'deadeye_snipe' ||
      ev.move === 'ricochet_shot' ||
      ev.move === 'russian_roulette' ||
      ev.move === 'reaper_brand' ||
      ev.move === 'death_toll' ||
      ev.move === 'chrono_pulse' ||
      ev.move === 'time_rift' ||
      ev.move === 'chrono_collapse'
    ) {
      this.playSniper(ctx);
      this.playShellClink(ctx, 0.28, 0.065);
    } else if (ev.move === 'upper') {
      this.playShotgun(ctx);
      this.playShellClink(ctx, 0.24, 0.06);
      this.playShellClink(ctx, 0.34, 0.045);
    } else if (
      ev.move === 'hook' ||
      ev.move === 'tommy_burst' ||
      ev.move === 'fan_hammer' ||
      ev.move === 'gatling_spin' ||
      ev.move === 'magnum_barrage'
    ) {
      this.playSmg(ctx);
      this.playShellClink(ctx, 0.22, 0.05);
    } else {
      // Guaranteed fallback so NO attack move can ever be silent!
      this.playNoiseBurst(ctx, 0.11, 2000, 0.3);
      this.playSubPunch(ctx, 180, 50, 0.16, 0.34);
    }

    if (ev.isLucky || ev.bonusTags.some((t) => t.includes('스캔 크래시') || t.includes('OVERDRIVE'))) {
      this.playCounterDing(ctx);
    }

    if (ev.type === 'guard_break') {
      this.playShieldShatter(ctx);
      this.playCrowdCheer(ctx, 0.45, 0.12);
    }
    if (ev.type === 'wall_slam') {
      this.playSubPunch(ctx, 110, 26, 0.3, 0.5);
      this.playRopeTwang(ctx);
      this.playCrowdCheer(ctx, 0.55, 0.14);
    } else if (ev.damage >= 6) {
      this.playSubPunch(ctx, 130, 38, 0.2, 0.35);
      this.playCrowdCheer(ctx, 0.45, 0.12);
    }
  }

  private playNoiseBurst(
    ctx: AudioContext,
    duration: number,
    cutoff: number,
    volume: number,
    delay = 0,
    filterType: BiquadFilterType = 'lowpass',
  ): void {
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.78));
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  private playSubPunch(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    duration: number,
    vol: number,
    delay = 0,
  ): void {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playSniper(ctx: AudioContext): void {
    this.playNoiseBurst(ctx, 0.15, 5000, 0.4, 0, 'bandpass');
    this.playNoiseBurst(ctx, 0.32, 1300, 0.32);
    this.playSubPunch(ctx, 240, 38, 0.26, 0.42);
  }

  private playShotgun(ctx: AudioContext): void {
    this.playNoiseBurst(ctx, 0.38, 1100, 0.48);
    this.playNoiseBurst(ctx, 0.14, 3400, 0.28, 0.02);
    this.playSubPunch(ctx, 170, 28, 0.32, 0.52);
  }

  private playSmg(ctx: AudioContext): void {
    [0, 0.055, 0.11].forEach((d) => {
      this.playNoiseBurst(ctx, 0.055, 2500, 0.24, d);
      this.playSubPunch(ctx, 195, 72, 0.06, 0.18, d);
    });
  }

  private playBulletZip(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playBowTwang(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.14);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playElectricZap(ctx: AudioContext): void {
    const now = ctx.currentTime;
    [0, 0.045, 0.09].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 1850 : 920, now + off);
      osc.frequency.exponentialRampToValueAtTime(240, now + off + 0.045);
      gain.gain.setValueAtTime(0.14, now + off);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.055);
    });
    this.playNoiseBurst(ctx, 0.12, 4200, 0.22, 0, 'bandpass');
  }

  private playShieldShatter(ctx: AudioContext): void {
    const now = ctx.currentTime;
    [1800, 2450, 3100].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now + i * 0.025);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.6, now + i * 0.025 + 0.14);
      gain.gain.setValueAtTime(0.12, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.025);
      osc.stop(now + i * 0.025 + 0.16);
    });
  }

  private playRopeTwang(ctx: AudioContext): void {
    const now = ctx.currentTime + 0.04;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.25);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playReload(ctx: AudioContext, gap = 0.065, vol = 0.15): void {
    const now = ctx.currentTime;
    [0, gap].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 840 : 1280, now + offset);
      gain.gain.setValueAtTime(vol, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  private playShellClink(ctx: AudioContext, delay: number, vol = 0.05): void {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3500 + Math.random() * 600, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  private playStep(ctx: AudioContext, forward = true): void {
    // Crisp boxing shoe scuff on ring canvas + clear boot tap (audible on phone speakers!)
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, 0.09, forward ? 1750 : 1350, 0.34, 0, 'bandpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(forward ? 310 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(forward ? 120 : 95, now + 0.085);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  private playGuardUp(ctx: AudioContext): void {
    // Crisp metallic shield raise clank!
    const now = ctx.currentTime;
    [
      [540, 860, 0.22, 0],
      [1480, 1120, 0.12, 0.02],
    ].forEach(([startHz, endHz, vol, delay]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startHz, now + delay);
      osc.frequency.exponentialRampToValueAtTime(endHz, now + delay + 0.12);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.13);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.14);
    });
    this.playNoiseBurst(ctx, 0.07, 2200, 0.22, 0, 'bandpass');
  }

  private playSlipReady(ctx: AudioContext): void {
    // Quick dodging air whoosh!
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, 0.1, 1950, 0.28, 0, 'bandpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.095);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);
  }

  private playGlitchHack(ctx: AudioContext, baseHz = 1400): void {
    // Crisp cyber hacker bit-beep burst!
    const now = ctx.currentTime;
    [0, 0.04, 0.08].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 1 ? baseHz * 0.62 : baseHz * (1 + i * 0.14), now + off);
      gain.gain.setValueAtTime(0.11, now + off);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.038);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.042);
    });
  }

  private playWhiff(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playCounterDing(ctx: AudioContext): void {
    const now = ctx.currentTime + 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.setValueAtTime(1620, now + 0.055);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  private playCrowdCheer(ctx: AudioContext, duration: number, vol = 0.12): void {
    this.playNoiseBurst(ctx, duration, 1050, vol, 0.04, 'bandpass');
  }

  private playBell(ctx: AudioContext, rings: number, gap = 0.2): void {
    const now = ctx.currentTime;
    for (let i = 0; i < rings; i++) {
      const start = now + i * gap;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1060, start);
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    }
  }
}

export const sfx = new SoundEngine();
