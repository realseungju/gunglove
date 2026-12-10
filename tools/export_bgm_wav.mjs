#!/usr/bin/env node
/**
 * Renders all 20 GUNGLOVE BGM tracks from src/audio/bgm.ts into playable 44.1kHz 16-bit WAV files
 * (Loop 1 = Phase 1 normal, Loop 2 = Phase 2 high-intensity) plus a local HTML playlist player.
 *
 * Output directory: ./bgm-exports/ (gitignored)
 * Usage: node tools/export_bgm_wav.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const outDir = path.join(repoRoot, 'bgm-exports');
fs.mkdirSync(outDir, { recursive: true });

// Transpile src/audio/bgm.ts on the fly (stripping sfx import so it runs cleanly in pure Node)
const bgmSource = fs.readFileSync(path.join(repoRoot, 'src/audio/bgm.ts'), 'utf8');
const strippedSource = bgmSource.replace(
  /import\s+\{\s*sfx\s*\}\s+from\s+['"]\.\/sfx['"];?/,
  'const sfx = { getSharedContext: () => null };',
);
const jsOut = ts.transpileModule(strippedSource, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;

const tmpModulePath = path.join(outDir, '.bgm_compiled.mjs');
fs.writeFileSync(tmpModulePath, jsOut, 'utf8');
const { BGM_TRACKS, parsePattern, parseDrums, midiToHz } = await import(
  pathToFileURL(tmpModulePath).href
);
fs.unlinkSync(tmpModulePath);

const SR = 44100;

function writeWav16Stereo(filePath, left, right) {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // Linear PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filePath, buf);
}

// Simple deterministic PRNG for crisp consistent drum noise
let seed = 1337;
function randNoise() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
}

function oscSample(type, phase) {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'sine':
      return Math.sin(p * Math.PI * 2);
    case 'square':
      return p < 0.5 ? 1 : -1;
    case 'sawtooth':
      return 2 * p - 1;
    case 'triangle':
      return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
    default:
      return Math.sin(p * Math.PI * 2);
  }
}

function addVoiceNote(left, right, startSec, durSec, pan, fn) {
  const startIdx = Math.max(0, Math.floor(startSec * SR));
  const len = Math.max(1, Math.floor(durSec * SR));
  const endIdx = Math.min(left.length, startIdx + len);
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);

  let lpState = 0;
  for (let i = startIdx; i < endIdx; i++) {
    const t = (i - startIdx) / SR;
    const { sample, cutoff } = fn(t, durSec);
    // Warm 1-pole lowpass filter matching Web Audio Biquad warmth
    const rc = 1 / (2 * Math.PI * Math.max(80, Math.min(16000, cutoff)));
    const dt = 1 / SR;
    const alpha = dt / (rc + dt);
    lpState += alpha * (sample - lpState);
    left[i] += lpState * panL;
    right[i] += lpState * panR;
  }
}

function synthLead(left, right, voice, hz, startSec, dur, vol) {
  const totalDur = dur + (voice === 'bell' ? 0.14 : 0.05);
  let p1 = 0;
  let p2 = 0;
  const detuneRatio = Math.pow(2, 7 / 1200);

  addVoiceNote(left, right, startSec, totalDur, -0.06, (t) => {
    const attack = voice === 'brass' ? 0.018 : voice === 'whistle' ? 0.035 : 0.006;
    let env = t < attack ? t / attack : 1;
    if (voice === 'pluck' || voice === 'bell') {
      env *= Math.exp((-t * 4.5) / Math.max(0.12, dur));
    } else if (t > dur) {
      env *= Math.max(0, 1 - (t - dur) / 0.05);
    } else {
      env *= 0.72 + 0.28 * Math.exp(-t * 8);
    }

    let s = 0;
    let cutoff = 3200;

    if (voice === 'brass') {
      p1 += (hz * detuneRatio) / SR;
      p2 += (hz / detuneRatio) / SR;
      s = 0.55 * (oscSample('sawtooth', p1) + oscSample('sawtooth', p2));
      cutoff = t < 0.045 ? hz * 2.2 + (hz * 4.3 * t) / 0.045 : hz * 3.2 + hz * 3.0 * Math.exp(-t * 6);
    } else if (voice === 'pluck') {
      p1 += hz / SR;
      s = oscSample('sawtooth', p1) * 1.05;
      cutoff = Math.max(340, Math.min(3400, hz * 1.3 + hz * 4.0 * Math.exp(-t * 14)));
    } else if (voice === 'whistle') {
      const f = hz * (1 + 0.012 * Math.sin(2 * Math.PI * 5.8 * t)) * (t < 0.045 ? 0.96 + (0.04 * t) / 0.045 : 1);
      p1 += f / SR;
      s = oscSample('triangle', p1) * 1.15;
      cutoff = 3600;
    } else if (voice === 'organ') {
      p1 += hz / SR;
      s =
        0.62 * oscSample('square', p1) +
        0.18 * oscSample('triangle', p1 * 2) +
        0.16 * oscSample('sine', p1 * 1.5);
      cutoff = 2400;
    } else if (voice === 'bell') {
      const modIdx = 0.85 * Math.exp(-t * 10);
      p1 += hz / SR;
      s = Math.sin(2 * Math.PI * p1 + modIdx * Math.sin(2 * Math.PI * p1 * 2.0));
      cutoff = 4200;
    } else if (voice === 'saw') {
      p1 += hz / SR;
      s = oscSample('sawtooth', p1);
      cutoff = 3200;
    } else {
      p1 += hz / SR;
      s = oscSample('square', p1);
      cutoff = 2600;
    }

    return { sample: s * env * vol, cutoff };
  });
}

function synthBass(left, right, voice, hz, startSec, dur, vol) {
  const totalDur = dur + 0.04;
  let p = 0;
  const startCut = voice === 'funk' ? 1450 : voice === 'synth' ? 1200 : voice === 'sub' ? 360 : 880;
  const endCut = voice === 'sub' ? 160 : 290;

  addVoiceNote(left, right, startSec, totalDur, 0, (t) => {
    const f = voice === 'taiko' && t < 0.055 ? hz * (1.35 - 0.35 * (t / 0.055)) : hz;
    p += f / SR;
    const attack = 0.006;
    const env = (t < attack ? t / attack : 1) * Math.exp((-t * 2.8) / Math.max(0.15, dur));
    const wave =
      voice === 'sub' || voice === 'taiko'
        ? oscSample('triangle', p)
        : oscSample('sawtooth', p);
    const sub = oscSample('sine', p) * 0.55;
    const cutoff = endCut + (startCut - endCut) * Math.exp(-t * 14);
    return { sample: (wave + sub) * 0.7 * env * vol, cutoff };
  });
}

function synthArp(left, right, voice, hz, startSec, dur, vol) {
  if (voice === 'none') return;
  let p = 0;
  const waveType = voice === 'pluck' ? 'sawtooth' : voice === 'bell' ? 'sine' : 'triangle';
  addVoiceNote(left, right, startSec, dur + 0.03, 0.22, (t) => {
    p += hz / SR;
    const env = (t < 0.004 ? t / 0.004 : 1) * Math.exp((-t * 5.2) / Math.max(0.08, dur));
    const cutoff = 750 + (voice === 'pluck' ? 2450 : 1450) * Math.exp(-t * 10);
    return { sample: oscSample(waveType, p) * env * vol, cutoff };
  });
}

function synthDrum(left, right, tok, startSec, vol) {
  const addKick = (v) => {
    let p = 0;
    addVoiceNote(left, right, startSec, 0.15, 0, (t) => {
      const hz = 42 + 103 * Math.exp(-t * 26);
      p += hz / SR;
      const env = Math.exp(-t * 24);
      return { sample: Math.sin(2 * Math.PI * p) * env * v * 1.15, cutoff: 1200 };
    });
  };
  const addSnare = (v) => {
    let p = 0;
    addVoiceNote(left, right, startSec, 0.12, 0.04, (t) => {
      const hz = 115 + 95 * Math.exp(-t * 35);
      p += hz / SR;
      const body = oscSample('triangle', p) * Math.exp(-t * 36) * 0.45;
      const snap = randNoise() * Math.exp(-t * 28) * 0.72;
      return { sample: (body + snap) * v * 0.85, cutoff: 3400 };
    });
  };
  const addHat = (v, d) => {
    let prev = 0;
    addVoiceNote(left, right, startSec, d + 0.01, -0.18, (t) => {
      const n = randNoise();
      const hp = n - prev * 0.88;
      prev = n;
      const env = Math.exp((-t * 5) / d);
      return { sample: hp * env * v * 0.55, cutoff: 9500 };
    });
  };
  const addTaiko = (v, baseHz) => {
    let p = 0;
    addVoiceNote(left, right, startSec, 0.2, 0, (t) => {
      const hz = baseHz * (0.58 + 0.87 * Math.exp(-t * 18));
      p += hz / SR;
      const env = Math.exp(-t * 16);
      return { sample: oscSample('triangle', p) * env * v, cutoff: 900 };
    });
  };
  const addClock = (v) => {
    let p = 0;
    addVoiceNote(left, right, startSec, 0.03, 0.14, (t) => {
      p += (1400 + 1000 * Math.exp(-t * 110)) / SR;
      const env = Math.exp(-t * 140);
      return { sample: oscSample('square', p) * env * v * 0.55, cutoff: 4200 };
    });
  };
  const addWhip = (v) => {
    let prev = 0;
    addVoiceNote(left, right, startSec, 0.065, 0.16, (t) => {
      const n = randNoise();
      const bp = n - prev * 0.7;
      prev = n;
      const env = Math.exp(-t * 55);
      return { sample: bp * env * v * 0.7, cutoff: 4600 };
    });
  };

  if (tok === 'X') {
    addKick(vol);
    addHat(vol * 0.42, 0.035);
  } else if (tok === 'B') {
    addSnare(vol * 0.85);
    addHat(vol * 0.4, 0.035);
  } else if (tok === 'D') {
    addTaiko(vol * 0.9, 130);
    addSnare(vol * 0.65);
  } else if (tok === 'K') addKick(vol);
  else if (tok === 'S') addSnare(vol * 0.85);
  else if (tok === 'H') addHat(vol * 0.45, 0.035);
  else if (tok === 'O') addHat(vol * 0.5, 0.12);
  else if (tok === 'T') addTaiko(vol * 0.95, 118);
  else if (tok === 'M') addTaiko(vol * 0.72, 225);
  else if (tok === 'C') addClock(vol * 0.52);
  else if (tok === 'W') addWhip(vol * 0.65);
}

function renderTrackWav(spec, outPath) {
  const lead = parsePattern(spec.lead);
  const bass = parsePattern(spec.bass);
  const arp = parsePattern(spec.arp);
  const harmony = parsePattern(spec.harmony);
  const drums = parseDrums(spec.drums);

  // Render 1 full drum cycle at Phase 1 (normal) + 1 full cycle at Phase 2 (+6% BPM + harmony!)
  const loopSteps = drums.length;
  const stepDur1 = 60 / spec.bpm / 4;
  const stepDur2 = 60 / (spec.bpm * 1.06) / 4;
  const swing = spec.swing ?? 0;

  const totalSec = loopSteps * stepDur1 + loopSteps * stepDur2 + 0.8;
  const numSamples = Math.ceil(totalSec * SR);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const renderHalf = (offsetSec, stepDur, intensity) => {
    for (let idx = 0; idx < loopSteps; idx++) {
      const mIdx = idx % lead.length;
      const dIdx = idx % drums.length;
      const t = offsetSec + idx * stepDur + (idx % 2 === 1 ? stepDur * swing : 0);

      const ls = lead[mIdx];
      if (ls && ls.midi !== null) {
        synthLead(left, right, spec.leadVoice, midiToHz(ls.midi), t, ls.lengthSteps * stepDur * 0.9, spec.leadGain ?? 0.2);
      }
      const bs = bass[mIdx];
      if (bs && bs.midi !== null) {
        synthBass(left, right, spec.bassVoice, midiToHz(bs.midi), t, bs.lengthSteps * stepDur * 0.86, spec.bassGain ?? 0.25);
      }
      const as = arp[mIdx];
      if (spec.arpVoice !== 'none' && as && as.midi !== null) {
        synthArp(left, right, spec.arpVoice, midiToHz(as.midi), t, Math.max(stepDur * 0.72, as.lengthSteps * stepDur * 0.75), spec.arpGain ?? 0.085);
      }
      if (intensity >= 2) {
        const hs = harmony[mIdx];
        if (hs && hs.midi !== null) {
          synthLead(
            left,
            right,
            spec.leadVoice === 'whistle' ? 'pluck' : 'square',
            midiToHz(hs.midi),
            t,
            hs.lengthSteps * stepDur * 0.82,
            (spec.leadGain ?? 0.2) * 0.42,
          );
        }
        if (dIdx % 2 === 1 && drums[dIdx] === '.') {
          synthDrum(left, right, 'H', t, (spec.drumGain ?? 0.24) * 0.45);
        }
      }
      const dt = drums[dIdx];
      if (dt && dt !== '.') {
        synthDrum(left, right, dt, t, spec.drumGain ?? 0.24);
      }
    }
  };

  renderHalf(0.05, stepDur1, 1);
  renderHalf(0.05 + 128 * stepDur1, stepDur2, 2);

  // Soft-clip master warmth + normalize cleanly to -1.5 dBFS
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    left[i] = Math.tanh(left[i] * 1.35);
    right[i] = Math.tanh(right[i] * 1.35);
    const a = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (a > peak) peak = a;
  }
  const scale = peak > 0 ? 0.84 / peak : 1;
  // Gentle 0.4s tail fade-out
  const fadeStart = numSamples - Math.floor(0.45 * SR);
  for (let i = 0; i < numSamples; i++) {
    let f = scale;
    if (i > fadeStart) f *= Math.max(0, 1 - (i - fadeStart) / (numSamples - fadeStart));
    left[i] *= f;
    right[i] *= f;
  }

  writeWav16Stereo(outPath, left, right);
  return totalSec;
}

const entries = Object.values(BGM_TRACKS);
const rows = [];

entries.forEach((spec, i) => {
  const num = String(i + 1).padStart(2, '0');
  const fileName = `${num}_${spec.id}.wav`;
  const outPath = path.join(outDir, fileName);
  const dur = renderTrackWav(spec, outPath);
  rows.push({ num, fileName, spec, dur });
  console.log(`✓ ${fileName} (${spec.title} · ${spec.bpm} BPM · ${dur.toFixed(1)}s)`);
});

// Generate a sleek offline HTML jukebox playlist right inside bgm-exports/index.html
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>GUNGLOVE BGM 20곡 미리듣기</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Malgun Gothic", sans-serif; background:#120c14; color:#f4ecd8; margin:0; padding:24px 16px; }
  .wrap { max-width: 820px; margin: 0 auto; }
  h1 { color:#f5b82e; margin:0 0 6px; font-size:24px; }
  .sub { color:#b8adc6; font-size:13px; margin:0 0 20px; }
  .sec { margin:22px 0 10px; font-size:15px; color:#38bdf8; border-bottom:1px solid #352740; padding-bottom:4px; }
  .card { display:grid; grid-template-columns: 1fr auto; gap:10px; align-items:center; background:#1c1424; border:1px solid #352740; border-radius:10px; padding:10px 14px; margin-bottom:8px; }
  .card.boss { border-color:#7f1d1d; background:#231420; }
  .title { font-weight:700; font-size:14px; }
  .meta { font-size:12px; color:#a99eb8; margin-top:2px; }
  .tag { display:inline-block; font-size:10px; padding:1px 6px; border-radius:999px; margin-right:6px; background:#2e203a; color:#f5b82e; }
  .card.boss .tag { background:#7f1d1d; color:#fecaca; }
  audio { height:34px; width:280px; max-width:100%; }
  @media (max-width: 640px) { .card { grid-template-columns: 1fr; } audio { width:100%; } }
</style>
</head>
<body>
<div class="wrap">
  <h1>🎵 GUNGLOVE 오리지널 BGM 20곡 미리듣기</h1>
  <p class="sub">각 파일은 <strong>전반부 = 1페이즈(기본)</strong>, <strong>후반부 = 2페이즈/오버드라이브(+6% 가속 + 하모니 레이어)</strong> 구성입니다.</p>
  <div class="sec">기본 스테이지 테마 (7곡)</div>
  ${rows
    .filter((r) => !r.spec.isBoss)
    .map(
      (r) => `<div class="card">
        <div>
          <div class="title"><span class="tag">${r.num}</span>${r.spec.title}</div>
          <div class="meta">${r.spec.subtitle} · ${r.spec.bpm} BPM · ${r.spec.leadVoice} · ${r.fileName}</div>
        </div>
        <audio controls preload="none" src="./${r.fileName}"></audio>
      </div>`,
    )
    .join('\n')}
  <div class="sec">보스 전용 테마 (13곡 — 리그 최종보스 6인 + 초월의 탑 보스 7인)</div>
  ${rows
    .filter((r) => r.spec.isBoss)
    .map(
      (r) => `<div class="card boss">
        <div>
          <div class="title"><span class="tag">BOSS ${r.num}</span>${r.spec.title}</div>
          <div class="meta">${r.spec.subtitle} · ${r.spec.bpm} BPM · ${r.spec.leadVoice} · ${r.fileName}</div>
        </div>
        <audio controls preload="none" src="./${r.fileName}"></audio>
      </div>`,
    )
    .join('\n')}
</div>
<script>
  const players = Array.from(document.querySelectorAll('audio'));
  players.forEach((p, idx) => {
    p.addEventListener('play', () => players.forEach((o) => { if (o !== p) o.pause(); }));
    p.addEventListener('ended', () => { if (players[idx + 1]) players[idx + 1].play(); });
  });
</script>
</body>
</html>`;

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log(`\n✓ Exported ${rows.length} WAV files + playlist to: ${outDir}`);
