#!/usr/bin/env node
/**
 * make-yunus-emre.mjs — Generates the complete two-level playable demo campaign:
 *   "Yunus Emre — Huzur ve Niyet (Eğri Odun)"
 *
 * Levels:
 *   1. dergah-ici     (18×16 Anatolian Dergâh interior — stone walls, timber beams, hand-woven kilims,
 *                      corner smoldering hearth, high small autumn sunbeam windows + dust motes,
 *                      Taptuk Emre on white sheepskin with tesbih & rahle, rope & axe by the door)
 *   2. dergah-ormani  (48×42 Anatolian Dergâh courtyard & autumn forest — golden maples & birches,
 *                      drifting autumn leaves, solo Anatolian ney, 5 crooked branches + 6 straight oak
 *                      logs, firewood drop rack, and both endings)
 *
 * Run: node tools/make-yunus-emre.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLevel, parseLevel, serializeLevel } from '../src/engine/level/LevelFormat.js';
import { normalizeCampaign, serializeCampaign } from '../src/game/campaign/CampaignFormat.js';
import { serializeStory } from '../src/game/campaign/StoryFormat.js';
import { assignTextKeys, carryCampaignText, carryStoryFile, retagStoryText, seededMint } from '../src/engine/i18n/TextKeys.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REL = 'public/campaigns/yunus-emre';
const OUT = path.join(ROOT, REL);

const YUNUS_SPEC = {
  preset: 'traveler',
  skin: '#dfb089',
  hair: '#583b26',
  hairStyle: 'bald',
  beard: 'short',
  beardColor: '#583b26',
  hat: 'kavuk',
  hatColor: '#b59268',
  hatBand: '#ebe2cf',
  weapon: 'none',
  cape: false,
  outfit: {
    style: 'robe',
    top: '#8c6d4f',
    bottom: '#5a4431',
    accent: '#4a3525',
    shirt: '#cfc2ab',
  },
  gear: { sash: '#4a3525', boots: '#3c2b1e', satchel: false },
};

const TAPTUK_SPEC = {
  preset: 'elder',
  build: 'elder',
  skin: '#dcb18c',
  hair: '#e5e0d5',
  hairStyle: 'bald',
  beard: 'full',
  beardColor: '#ece7dd',
  hat: 'sarik',
  hatColor: '#4a392c',
  hatBand: '#2e6b43',
  weapon: 'none',
  cape: false,
  outfit: {
    style: 'robe',
    top: '#443b33',
    bottom: '#2f2822',
    accent: '#c8b89a',
    shirt: '#e3dac8',
  },
  gear: { sash: '#7c6a53', boots: '#2e241c', satchel: false },
};

function makeDergahIci() {
  const W = 18;
  const D = 16;
  const tiles = [];
  const heights = [];
  for (let z = 0; z < D; z++) {
    let row = '';
    let hrow = '';
    for (let x = 0; x < W; x++) {
      const isNorth = z < 2;
      const isSide = x < 2 || x >= W - 2;
      const isSouth = z === D - 1;
      const isDoor = isSouth && (x === 8 || x === 9);
      if (isNorth || isSide) {
        row += 'W';
        hrow += '7';
      } else if (isSouth) {
        row += isDoor ? 'P' : 'W';
        hrow += isDoor ? '1' : '2';
      } else {
        row += 'P';
        hrow += '1';
      }
    }
    tiles.push(row);
    heights.push(hrow);
  }

  return {
    format: 'luminati-level',
    version: 1,
    name: 'Dergâh İç Mekânı',
    subtitle: 'Huzur ve Niyet',
    author: 'ergousha',
    description: 'Taş duvarlı, ahşap tavanlı, mütevazı bir Anadolu dergâhı.',
    width: W,
    depth: D,
    waterLevel: 0.4,
    water: { flow: [0, 0.3], reflect: 0.15, neutral: 0.2 },
    environment: {
      timeOfDay: 16.4,
      clock: false,
      weather: 'clear',
      border: 'none',
      outerScenery: false,
      godRays: false,
      dust: true,
      music: false,
      minimap: false,
      backdrop: '#0c0908',
      interior: true,
      dergah: true,
      interactKey: 'E',
      noRun: true,
      walkSpeed: 1.95,
      camera: {
        distance: 19,
        pitch: 36,
        bounds: { minX: 8.2, maxX: 9.8, minZ: 7.4, maxZ: 9.4 },
      },
      highGround: null,
    },
    spawn: { x: 9.0, z: 14.3, facing: 'up' },
    legend: {
      P: { top: 'wood_planks_dark', side: 'wood_planks_dark', walkable: true, fringe: false },
      W: { top: 'dergah_stone', side: 'dergah_stone', walkable: false, overhang: false, fringe: false, uvVariation: false },
      ' ': { void: true },
    },
    tiles,
    heights,
    objects: [
      // Exposed dark walnut ceiling beams high across the stone room
      { id: 'beam_n', type: 'ceiling_beam', x: 9.0, z: 3.1, rotation: 0, opts: { length: 14.2, height: 3.7, thickness: 0.28 } },
      { id: 'beam_m', type: 'ceiling_beam', x: 9.0, z: 6.8, rotation: 0, opts: { length: 14.2, height: 3.7, thickness: 0.28 } },

      // Hand-woven Anatolian kilims guiding the eye naturally from the doorway to Taptuk Emre
      { id: 'kilim_runner_entry', type: 'kilim', x: 9.0, z: 11.4, rotation: 0, opts: { width: 2.4, length: 4.4, style: 'runner', fringe: true, seed: 3 } },
      { id: 'kilim_main', type: 'kilim', x: 9.0, z: 6.2, rotation: 0, opts: { width: 4.6, length: 4.8, style: 'anatolian', fringe: true, seed: 7 } },
      { id: 'kilim_side_w', type: 'kilim', x: 4.8, z: 8.8, rotation: Math.PI / 2, opts: { width: 2.0, length: 3.0, style: 'runner', fringe: true, seed: 11 } },

      // White sheepskin fleece (koyun postu) at the head of the room
      { id: 'post_taptuk', type: 'sheepskin', x: 9.0, z: 4.4, rotation: 0, opts: { width: 1.5, length: 1.75 } },

      // Carved wooden rahle beside Taptuk Emre — swaps live to show the dark wooden tesbih once placed
      { id: 'rahle_empty', type: 'rahle', x: 10.25, z: 4.35, rotation: -0.25, opts: { tasbih: false }, unless: 'tesbih_on_rahle' },
      { id: 'rahle_tasbih', type: 'rahle', x: 10.25, z: 4.35, rotation: -0.25, opts: { tasbih: true }, when: 'tesbih_on_rahle' },

      // Modest corner hearth (ocak) with smoldering embers & subtle smoke
      { id: 'dergah_ocagi', type: 'hearth', x: 4.1, z: 2.55, rotation: 0, opts: { width: 2.3, height: 3.1, lit: true, embers: true, pot: false, intensity: 9.5, distance: 10, seed: 4 } },
      { id: 'ocak_duman', type: 'emitter', x: 4.1, z: 2.9, preset: 'smoke', size: [0.6, 0.5, 0.5], count: 14, dy: 0.9 },

      // Modest wooden book shelf along the west stone wall (a few handwritten manuscripts)
      { id: 'raf_bati', type: 'shelf', x: 2.3, z: 6.2, rotation: Math.PI / 2, opts: { kind: 'books', width: 2.0, height: 1.5, seed: 9 } },
      { id: 'raf_dogu', type: 'shelf', x: 15.7, z: 5.0, rotation: -Math.PI / 2, opts: { kind: 'goods', width: 1.8, height: 1.4, seed: 14 } },

      // High small Anatolian windows casting slanted golden autumn light shafts across the room
      { id: 'pencere_dogu_1', type: 'wallWindow', x: 16.0, z: 5.8, rotation: -Math.PI / 2, opts: { panes: 1, sill: 2.0, glow: 'daylight', curtains: false, beam: true } },
      { id: 'pencere_dogu_2', type: 'wallWindow', x: 16.0, z: 9.6, rotation: -Math.PI / 2, opts: { panes: 1, sill: 2.0, glow: 'daylight', curtains: false, beam: true } },
      { id: 'pencere_kuzey', type: 'wallWindow', x: 12.6, z: 2.0, rotation: 0, opts: { panes: 1, sill: 2.1, glow: 'daylight', curtains: false, beam: true } },

      // Golden dust motes drifting visibly inside the slanted autumn sunbeam
      { id: 'gunisigi_toz', type: 'emitter', x: 11.4, z: 7.4, preset: 'dust', size: [5.5, 2.4, 5.5], count: 42, dy: 1.2 },

      // Subtle warm autumn light accents (guiding the eye naturally toward Taptuk & the hearth)
      { id: 'isik_huzme', type: 'light', x: 10.6, z: 6.6, dy: 2.7, color: '#ffcf86', intensity: 4.2, distance: 9, flicker: 0.04, nightOnly: false },
      { id: 'isik_post', type: 'light', x: 9.0, z: 4.8, dy: 2.4, color: '#ffe1aa', intensity: 3.4, distance: 7.5, flicker: 0.03, nightOnly: false },

      // Aged wooden dergâh door at the south entrance
      { id: 'dergah_kapisi', type: 'dergah_door', x: 9.0, z: 15.1, rotation: 0, opts: { width: 1.7, height: 2.35 } },

      // Preparation props beside the door: coiled hemp rope (urgan) and axe (balta)
      { id: 'urgan_prop', type: 'rope_coil', x: 6.7, z: 13.7, rotation: 0.4, opts: {}, unless: 'has_rope' },
      { id: 'balta_prop', type: 'wood_axe', x: 11.3, z: 13.8, rotation: -0.35, opts: {}, unless: 'has_axe' },

      // Taptuk Emre sitting cross-legged on the white sheepskin
      {
        id: 'taptuk',
        type: 'npc',
        x: 9.0,
        z: 4.4,
        name: 'Taptuk Emre',
        actor: 'taptuk',
        preset: 'elder',
        facing: 'down',
        wander: 0,
        speed: 0.5,
        portraitColor: '#c9a45c',
        action: 'none',
        item: '',
        behaviour: 'still',
        festival: true,
        script: '',
        dialogue: [],
        spec: TAPTUK_SPEC,
      },

      // Staging markers for cinematography & respectful movement
      { id: 'esik_ici', type: 'marker', x: 9.0, z: 12.6 },
      { id: 'esik_ots', type: 'marker', x: 9.0, z: 7.6 },
      { id: 'huzur_oturus', type: 'marker', x: 9.85, z: 6.15 },
      { id: 'sohbet_kadraj', type: 'marker', x: 8.6, z: 5.2 },
      { id: 'ocak_kadraj', type: 'marker', x: 5.3, z: 3.6 },
      { id: 'geri_cekil', type: 'marker', x: 9.85, z: 8.2 },

      // Story events
      // 1. Arrival: opens from black, door creaks & closes, wind drops softer, Taptuk meditates
      {
        id: 'ev_giris',
        type: 'event',
        minX: 2, maxX: 16, minZ: 2, maxZ: 15,
        on: 'arrive',
        once: true,
        run: ['call dergah-giris'],
      },
      // Re-entering later keeps Taptuk meditating peacefully on the post
      {
        id: 'ev_donus_poz',
        type: 'event',
        minX: 2, maxX: 16, minZ: 2, maxZ: 15,
        on: 'arrive',
        once: false,
        if: 'sohbet_bitti',
        run: ['pose taptuk meditate'],
      },
      // 2. Threshold trigger a few steps inside: "Destur var mıdır Şeyhim?" → 2s silence → "Gel Yunus'um."
      {
        id: 'ev_esik_destur',
        type: 'event',
        minX: 6.0, maxX: 12.0, minZ: 9.4, maxZ: 11.7,
        on: 'enter',
        once: true,
        unless: 'destur_alindi',
        run: ['call esik-destur'],
      },
      // 3. Approaching Taptuk Emre: [E] Huzura Otur → "Ocağın Niyeti" dialogue
      {
        id: 'ev_huzura_otur',
        type: 'event',
        minX: 6.8, maxX: 11.4, minZ: 5.3, maxZ: 8.0,
        on: 'use',
        label: 'Huzura Otur',
        once: true,
        when: 'destur_alindi',
        unless: 'sohbet_bitti',
        run: ['call ocagin-niyeti'],
      },
      // 4. Preparation by the door: [E] Urganı Al & [E] Baltayı Al
      {
        id: 'ev_urgan_al',
        type: 'event',
        minX: 5.7, maxX: 7.8, minZ: 12.6, maxZ: 14.6,
        on: 'use',
        label: 'Urganı Al',
        once: true,
        when: 'sohbet_bitti',
        unless: 'has_rope',
        run: ['call urgan-al'],
      },
      {
        id: 'ev_balta_al',
        type: 'event',
        minX: 10.2, maxX: 12.3, minZ: 12.7, maxZ: 14.6,
        on: 'use',
        label: 'Baltayı Al',
        once: true,
        when: 'sohbet_bitti',
        unless: 'has_axe',
        run: ['call balta-al'],
      },

      // Region banner
      { id: 'region_dergah', type: 'region', minX: 0, maxX: W, minZ: 0, maxZ: D, name: 'Dergâh', sub: 'Huzur ve Niyet', minY: null, banner: '' },

      // Exit to the Anatolian autumn forest & courtyard
      {
        id: 'exit_orman',
        type: 'exit',
        minX: 7.7, maxX: 10.3, minZ: 13.8, maxZ: 15.8,
        to: 'dergah-ormani',
        entrance: 'dergah_kapisi',
        mode: 'use',
        label: 'Dergâhtan Çık',
        requires: 'has_rope and has_axe',
        locked: ['Yola koyulmadan önce kapı yanından urganını ve baltanı al.'],
      },
      { id: 'ent_kapi', type: 'entrance', x: 9.0, z: 13.6, name: 'kapi_ici', facing: 'up' },
    ],
  };
}

function makeDergahOrmani() {
  const W = 48;
  const D = 42;
  const grid = Array.from({ length: D }, () => Array(W).fill('g'));
  const hgrid = Array.from({ length: D }, () => Array(W).fill('2'));

  const fill = (x0, z0, x1, z1, ch, h = null) => {
    for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z++) {
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
        grid[z][x] = ch;
        if (h !== null) hgrid[z][x] = h;
      }
    }
  };

  // Forest border ring
  fill(0, 0, W - 1, 2, 'T', '4');
  fill(0, D - 3, W - 1, D - 1, 'T', '3');
  fill(0, 0, 2, D - 1, 'T', '3');
  fill(W - 3, 0, W - 1, D - 1, 'T', '3');

  // Raised northern hillside terrace (upper autumn woods)
  fill(3, 3, W - 4, 15, 'L', '3');
  fill(3, 16, W - 4, 24, 'L', '2');
  // Stairs up to the upper autumn forest glade
  fill(22, 15, 25, 15, '^', '2');
  fill(11, 15, 13, 15, '^', '2');
  fill(34, 15, 36, 15, '^', '2');

  // Dergâh courtyard in the south-west (cobblestone & earth, south of the building footprint)
  fill(6, 29, 20, 36, 'c', '2');
  fill(8, 30, 18, 34, 'k', '2');

  // Winding dirt path from courtyard east and north into the autumn woods
  fill(20, 30, 31, 32, '.', '2');
  fill(29, 20, 31, 31, '.', '2');
  fill(22, 16, 31, 21, '.', '2');
  fill(22, 8, 25, 14, '.', '3');
  // Lower side trail (where easy crooked branches lie near the road)
  fill(31, 26, 40, 28, '.', '2');
  // Upper glade clearings (where clean straight oak logs wait)
  fill(9, 7, 15, 12, 'g', '3');
  fill(32, 6, 40, 11, 'g', '3');
  fill(19, 5, 28, 9, 'g', '3');

  // Scatter fallen leaves patches across lower woods
  fill(21, 22, 28, 28, 'L', '2');
  fill(32, 20, 42, 25, 'L', '2');
  fill(33, 29, 43, 35, 'L', '2');
  fill(6, 18, 18, 24, 'L', '2');

  const tiles = grid.map((r) => r.join(''));
  const heights = hgrid.map((r) => r.join(''));

  const objects = [
    // The Anatolian Dergâh stone-and-timber building in the courtyard
    {
      id: 'dergah_binasi',
      type: 'house',
      x: 11.5,
      z: 27.2,
      rotation: 0,
      name: 'Taptuk Emre Dergâhı',
      light: true,
      text: ['Taş duvarların ardından ocağın sıcaklığı ve huzurlu bir sessizlik hissediliyor.'],
      opts: {
        width: 5.5,
        depth: 3.8,
        stories: 1,
        wall: 'dergah_stone',
        upperWall: '',
        roof: 'roof_slate',
        chimney: true,
        shutters: true,
        sign: false,
        doorHood: true,
        woodpile: false,
        gableFront: false,
        seed: 19,
      },
    },

    // Courtyard stone well / şadırvan and quiet stone bench
    { id: 'avlu_kuyu', type: 'well', x: 18.8, z: 27.4, rotation: 0, text: ['Avlu kuyusunun suyu buz gibi.'], opts: { roof: 'wood_planks' } },
    { id: 'avlu_bank', type: 'bench', x: 8.0, z: 33.4, rotation: 0.3, opts: { length: 1.8, back: true } },
    { id: 'avlu_fener', type: 'lamppost', x: 14.5, z: 30.8, rotation: 0, opts: { style: 'arm' } },

    // Courtyard firewood drop rack — swaps live based on the player's harvest
    { id: 'odunluk_bos', type: 'woodpile_drop', x: 15.8, z: 27.6, rotation: 0, opts: { filled: 'none' }, unless: 'odunlar_birakildi' },
    { id: 'odunluk_duz', type: 'woodpile_drop', x: 15.8, z: 27.6, rotation: 0, opts: { filled: 'straight' }, when: 'final_duz' },
    { id: 'odunluk_egri', type: 'woodpile_drop', x: 15.8, z: 27.6, rotation: 0, opts: { filled: 'crooked' }, when: 'final_egri' },

    // Signpost at courtyard edge
    { id: 'avlu_tabela', type: 'signpost', x: 20.6, z: 29.4, rotation: -0.15, speaker: 'Tabela', text: ['↑ {Yukarı Orman} · ← {Dergâh Avlusu}'], opts: { boards: 2 } },

    // Taptuk Emre steps out into the courtyard for the finale
    {
      id: 'taptuk',
      type: 'npc',
      x: 13.4,
      z: 30.2,
      name: 'Taptuk Emre',
      actor: 'taptuk',
      preset: 'elder',
      facing: 'right',
      wander: 0,
      speed: 0.6,
      portraitColor: '#c9a45c',
      action: 'none',
      item: '',
      behaviour: 'still',
      festival: true,
      script: '',
      dialogue: [],
      spec: TAPTUK_SPEC,
      when: 'final_basladi',
    },

    // Finale staging markers
    { id: 'avlu_final', type: 'marker', x: 14.8, z: 29.5 },
    { id: 'yunus_final', type: 'marker', x: 15.6, z: 30.2 },

    // ---- 5 EASILY ACCESSIBLE CROOKED BRANCHES (right beside the lower path) ----
    ...[
      { id: 'egri_1', x: 24.4, z: 32.2, rot: 0.4 },
      { id: 'egri_2', x: 28.2, z: 28.4, rot: -0.7 },
      { id: 'egri_3', x: 33.4, z: 26.2, rot: 1.1 },
      { id: 'egri_4', x: 37.6, z: 28.8, rot: -0.3 },
      { id: 'egri_5', x: 27.2, z: 22.8, rot: 0.8 },
    ].flatMap((w) => [
      { id: `prop_${w.id}`, type: 'wood_log', x: w.x, z: w.z, rotation: w.rot, opts: { kind: 'crooked', seed: 1 }, unless: `alindi_${w.id}` },
      {
        id: `ev_${w.id}`,
        type: 'event',
        minX: w.x - 1.1, maxX: w.x + 1.1, minZ: w.z - 1.1, maxZ: w.z + 1.1,
        on: 'use',
        label: 'Odunu Al',
        once: true,
        unless: `alindi_${w.id}`,
        run: [
          `set alindi_${w.id}`,
          'call egri-odun-al',
        ],
      },
    ]),

    // ---- 6 CLEAN STRAIGHT OAK LOGS (tucked deeper in the upper autumn forest glades) ----
    ...[
      { id: 'duz_1', x: 11.4, z: 10.2, rot: 0.2 },
      { id: 'duz_2', x: 14.0, z: 7.4, rot: -0.4 },
      { id: 'duz_3', x: 21.8, z: 6.4, rot: 0.1 },
      { id: 'duz_4', x: 26.6, z: 7.2, rot: -0.25 },
      { id: 'duz_5', x: 35.4, z: 8.6, rot: 0.35 },
      { id: 'duz_6', x: 39.2, z: 11.2, rot: -0.5 },
    ].flatMap((w) => [
      { id: `prop_${w.id}`, type: 'wood_log', x: w.x, z: w.z, rotation: w.rot, opts: { kind: 'straight', seed: 2 }, unless: `alindi_${w.id}` },
      {
        id: `ev_${w.id}`,
        type: 'event',
        minX: w.x - 1.15, maxX: w.x + 1.15, minZ: w.z - 1.15, maxZ: w.z + 1.15,
        on: 'use',
        label: 'Odunu Kes ve Al',
        once: true,
        unless: `alindi_${w.id}`,
        run: [
          `set alindi_${w.id}`,
          'call duz-odun-al',
        ],
      },
    ]),

    // Autumn trees (golden birch, red/orange maple, autumn oak) framing the hillside
    ...[
      { x: 5.5, z: 23.0, kind: 'maple', h: 5.0 },
      { x: 8.8, z: 20.4, kind: 'goldbirch', h: 4.8 },
      { x: 14.5, z: 21.5, kind: 'autumn', h: 4.9 },
      { x: 19.2, z: 20.0, kind: 'maple', h: 5.2 },
      { x: 5.5, z: 36.2, kind: 'autumn', h: 4.7 },
      { x: 6.4, z: 37.8, kind: 'goldbirch', h: 4.6 },
      { x: 22.8, z: 36.2, kind: 'maple', h: 5.0 },
      { x: 32.5, z: 35.6, kind: 'autumn', h: 4.8 },
      { x: 41.2, z: 33.4, kind: 'goldbirch', h: 5.1 },
      { x: 42.0, z: 24.5, kind: 'maple', h: 5.3 },
      { x: 36.5, z: 21.5, kind: 'autumn', h: 4.7 },
      { x: 39.8, z: 18.2, kind: 'goldbirch', h: 4.9 },
      { x: 6.2, z: 12.5, kind: 'maple', h: 5.2 },
      { x: 6.8, z: 6.2, kind: 'goldbirch', h: 5.0 },
      { x: 17.5, z: 11.4, kind: 'autumn', h: 4.8 },
      { x: 17.6, z: 5.4, kind: 'maple', h: 5.1 },
      { x: 29.4, z: 11.8, kind: 'goldbirch', h: 4.9 },
      { x: 30.2, z: 5.2, kind: 'maple', h: 5.4 },
      { x: 42.4, z: 6.4, kind: 'autumn', h: 5.0 },
      { x: 42.8, z: 13.5, kind: 'goldbirch', h: 4.7 },
      { x: 25.0, z: 26.2, kind: 'maple', h: 4.6 },
      { x: 35.0, z: 31.8, kind: 'goldbirch', h: 4.8 },
    ].map((t, i) => ({
      id: `agac_${i + 1}`,
      type: 'tree',
      x: t.x,
      z: t.z,
      collider: true,
      opts: { kind: t.kind, height: t.h, seed: 30 + i * 17 },
    })),

    // Scattered mossy rocks along the forest ridges
    { id: 'kaya_1', type: 'rock', x: 17.8, z: 14.0, opts: { size: 0.9, seed: 3 } },
    { id: 'kaya_2', type: 'rock', x: 31.2, z: 14.0, opts: { size: 0.85, seed: 7 } },
    { id: 'kaya_3', type: 'rock', x: 38.4, z: 22.8, opts: { size: 0.95, seed: 11 } },
    { id: 'kaya_4', type: 'rock', x: 9.2, z: 13.8, opts: { size: 0.75, seed: 19 } },

    // Floating yellow-orange autumn leaves across the courtyard & hillside woods
    { id: 'yaprak_1', type: 'emitter', x: 16, z: 30, preset: 'leaves', size: [18, 4, 14], count: 32, dy: 3.2 },
    { id: 'yaprak_2', type: 'emitter', x: 30, z: 24, preset: 'leaves', size: [20, 4, 16], count: 40, dy: 3.5 },
    { id: 'yaprak_3', type: 'emitter', x: 24, z: 10, preset: 'leaves', size: [34, 4, 12], count: 48, dy: 3.8 },

    // Arrival sound when stepping out of the dergâh door into the autumn breeze
    {
      id: 'ev_orman_giris',
      type: 'event',
      minX: 4, maxX: 44, minZ: 4, maxZ: 38,
      on: 'arrive',
      once: true,
      run: ['sfx doorCreak'],
    },

    // Automatic stage update once 5 bundles of wood are collected (never hints straight vs crooked!)
    {
      id: 'ev_odun_tamam',
      type: 'event',
      minX: 0, maxX: W, minZ: 0, maxZ: D,
      on: 'change',
      once: true,
      if: 'toplam_odun >= 5',
      run: ['call odun-tamam'],
    },

    // Courtyard firewood drop interaction → Demo Finale (2 branches: only straight vs any crooked)
    {
      id: 'ev_odun_birak',
      type: 'event',
      minX: 13.8, maxX: 17.8, minZ: 26.8, maxZ: 30.2,
      on: 'use',
      label: 'Odunları Bırak',
      once: false,
      unless: 'odunlar_birakildi',
      run: ['call odunlari-birak'],
    },

    // Return door into the dergâh
    {
      id: 'exit_dergah_ici',
      type: 'exit',
      minX: 10.2, maxX: 12.8, minZ: 29.0, maxZ: 30.6,
      to: 'dergah-ici',
      entrance: 'kapi_ici',
      mode: 'use',
      label: 'Dergâha Gir',
      requires: '',
      locked: [],
    },
    { id: 'ent_dergah_kapisi', type: 'entrance', x: 11.5, z: 30.8, name: 'dergah_kapisi', facing: 'down' },

    // Regions (courtyard first, autumn forest covering the rest of the map)
    { id: 'region_avlu', type: 'region', minX: 4, maxX: 21, minZ: 25, maxZ: 38, name: 'Dergâh Avlusu', sub: 'Sonbahar', minY: null, banner: 'Serin sonbahar rüzgârı yaprakları savurur' },
    { id: 'region_orman', type: 'region', minX: 0, maxX: W, minZ: 0, maxZ: D, name: 'Yukarı Orman', sub: 'Anadolu Sonbaharı', minY: null, banner: 'Sarı yapraklar arasında sessiz bir orman' },
  ];

  return {
    format: 'luminati-level',
    version: 1,
    name: 'Dergâh Avlusu ve Orman',
    subtitle: 'Anadolu Sonbaharı',
    author: 'ergousha',
    description: 'Serin rüzgârlı, sarı-turuncu yaprakların uçuştuğu Anadolu sonbahar ormanı ve dergâh avlusu.',
    width: W,
    depth: D,
    waterLevel: 0.4,
    water: { flow: [0, 0.35], reflect: 0.2, neutral: 0.2 },
    environment: {
      timeOfDay: 16.5,
      clock: false,
      weather: 'clear',
      season: 'autumn',
      border: 'forest',
      outerScenery: true,
      godRays: true,
      dust: true,
      music: true,
      dergah: true,
      interactKey: 'E',
      soundtrack: { explore: 'ney_autumn' },
      camera: null,
      highGround: null,
    },
    spawn: { x: 11.5, z: 30.8, facing: 'down' },
    legend: {
      g: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: true },
      L: { top: 'fallen_leaves', side: 'cliff', lip: 'autumn_grass_side', walkable: true },
      '.': { top: 'dirt_path', side: 'dirt_side', walkable: true },
      c: { top: 'cobblestone', side: 'stone_wall', walkable: true },
      k: { top: 'stone_tiles', side: 'stone_wall', walkable: true },
      '^': { top: 'cobblestone', side: 'stone_wall', riser: 'stone_wall', stairs: 'N', walkable: true },
      T: { top: 'autumn_grass', side: 'cliff', lip: 'autumn_grass_side', walkable: false },
      ' ': { void: true },
    },
    tiles,
    heights,
    objects,
  };
}

function makeCampaign() {
  return {
    format: 'luminati-campaign',
    version: 1,
    name: 'Yunus Emre — Huzur ve Niyet',
    subtitle: 'Eğri Odun · Oynanabilir Demo',
    look: 'cinematic',
    controls: { time: false, weather: false },
    player: {
      name: 'Yunus Emre',
      preset: 'traveler',
      spec: YUNUS_SPEC,
    },
    title: {
      title: 'YUNUS EMRE',
      subtitle: 'Huzur ve Niyet · Dergâh Demosu',
      credit: 'ergousha · Luminati 2.5D Engine',
    },
    start: {
      level: 'dergah-ici',
      entrance: '',
    },
    levels: [
      { id: 'dergah-ici' },
      { id: 'dergah-ormani' },
    ],
    chapters: [
      {
        id: 'huzur-ve-niyet',
        title: 'Bölüm I',
        subtitle: 'Huzur ve Niyet',
      },
      {
        id: 'ocagin-niyeti',
        title: 'Bölüm II',
        subtitle: 'Dergâhın Ocağı',
        when: 'sohbet_bitti',
      },
    ],
    story: ['main.json', 'dialogue.story'],
  };
}

function makeStoryMain() {
  return {
    format: 'luminati-story',
    version: 1,
    vars: {
      toplam_odun: 0,
      duz_odun: 0,
      egri_odun: 0,
    },
    items: {
      urgan: {
        name: 'Hasır Urgan',
        text: 'Odunları sırtına bağlamak için sağlam, el örgü bir hasır ip.',
        key: true,
      },
      balta: {
        name: 'Odun Baltası',
        text: 'Dergâhın eski ama ağzı keskin baltası.',
        key: true,
      },
      odun: {
        name: 'Odun',
        text: 'Dergâhın ocağı için ormandan toplanan meşe odunu.',
      },
    },
    quests: {
      'ocagin-niyeti': {
        title: 'Dergâhın Ocağı',
        text: 'Kapı yanından urganı ve baltayı al, yukarıki ormandan dergâh için odun topla.',
        stages: [
          {
            id: 'hazirlik',
            text: 'Kapı yanından urganı al ve ormandan dergâh için odun topla.',
          },
          {
            id: 'orman',
            text: 'Yukarıki sonbahar ormanından dergâhın ocağı için 5 yük odun topla.',
          },
          {
            id: 'donus',
            text: 'Sırtındaki yük tamam. Dergâh avlusuna dön ve odunları odunluğa bırak.',
          },
        ],
        goals: [
          {
            text: 'Kapı yanından urganı al',
            done: 'has_rope',
          },
          {
            text: 'Kapı yanından baltayı al',
            done: 'has_axe',
          },
          {
            text: 'Ormandan odun topla (${toplam_odun} / 5)',
            done: 'toplam_odun >= 5',
          },
          {
            text: 'Odunları dergâh avlusuna bırak',
            done: 'odunlar_birakildi',
          },
        ],
      },
    },
    actors: {
      yunus: {
        name: 'Yunus Emre',
        preset: 'traveler',
        portraitColor: '#b79263',
        spec: YUNUS_SPEC,
      },
      taptuk: {
        name: 'Taptuk Emre',
        preset: 'elder',
        portraitColor: '#c9a45c',
        talk: 'taptuk_konus',
        spec: TAPTUK_SPEC,
      },
    },
    events: [],
  };
}

function makeDialogueStory() {
  return `== dergah-giris
pose taptuk meditate
sfx doorCreak
fade in 1.1
walk player esik_ici
set dergah_door_closed
wait 0.25

== esik-destur
cutscene
pose taptuk meditate
shot on esik_ots yaw 14 pitch 12 dist 7.4 fov 28 lift 0.65 1.8
face player taptuk
pose player niyaz
Yunus Emre: Destur var mıdır Şeyhim?
set dergah_hush
wait 2.0
shot on taptuk yaw -10 pitch 11 dist 5.3 fov 26 lift 0.55 1.1
pose taptuk tesbih_kiss
wait 1.15
sfx tesbihPlace
set tesbih_on_rahle
pose taptuk sit_alert
face taptuk player
wait 0.45
Taptuk Emre: Gel Yunus'um.
set destur_alindi
pose player none
shot reset 1.1

== ocagin-niyeti
cutscene
walk player huzur_oturus
face player taptuk
face taptuk player
pose player kneel_sit
pose taptuk sit_alert
shot on sohbet_kadraj yaw 52 pitch 11 dist 7.6 fov 27 lift 0.6 1.4
Taptuk Emre: Hoş geldin oğul. Sabahtan beri avluda bir gölge gibi dolanırsın. Gönlün bugün biraz dalgalı görünür, yüzünden okunur.
Yunus Emre: Bağışla Şeyhim... Günlerdir bu eşikte hizmet ederim, aş taşırım, su çekerim. Lakin içimdeki şu sızı bir türlü dinmez. Sanki bir şey eksik... Sanki ne kadar çalışsam da yerimde sayarım.
shot on ocak_kadraj yaw 24 pitch 13 dist 6.4 fov 26 lift 0.6 1.2
Taptuk Emre: Ocağa bak Yunus'um. Ateşin harı azalmış, közü kalmış. İnsan gönlü de öyledir; içine odun atılmazsa, emek verilmezse soğur. Eksik olan dışarıda değildir oğul, lakin kişi kendini bazen elinin terinde bulur.
shot on sohbet_kadraj yaw 52 pitch 11 dist 7.6 fov 27 lift 0.6 1.0
Yunus Emre: Emret Şeyhim, ne hizmet düşerse başım üstüne.
Taptuk Emre: Kış kapıya dayandı, geceler ayaza kesti. Yolcu gelir, garip gelir; bu dergâhın ocağı sönmemeli, kazanı kaynamalı. Var git yukarıki ormana, dergâh için odun topla.
pose player none
Yunus Emre: Eyvallah Şeyhim. Urganımı alıp hemen yola koyulurum.
pose taptuk hand_raise
shot on taptuk yaw 16 pitch 10 dist 5.1 fov 25 lift 0.55 0.9
Taptuk Emre: Yalnız bir şeyi unutma Yunus'um... Bu kapıdan içeri ne girerse, senin niyetin de onunla birlikte girer. Getirdiğin yük, gönlünün aynasıdır.
shot on sohbet_kadraj yaw 48 pitch 11 dist 7.4 fov 27 lift 0.6 0.8
pose player niyaz
Yunus Emre: Sözün başım gözüm üstüne Şeyhim. Desturunla...
pose taptuk sit_alert
Taptuk Emre: Yolun açık, gönlün ferah olsun oğul.
shot on sohbet_kadraj yaw 28 pitch 14 dist 8.2 fov 28 lift 0.6 0.8
pose player niyaz
wait 0.7
pose player none
face player taptuk
walk player geri_cekil back
face player down
pose taptuk bow
wait 0.55
sfx tesbihPlace
clear tesbih_on_rahle
pose taptuk meditate
clear dergah_hush
set sohbet_bitti
shot reset 1.0
quest ocagin-niyeti stage hazirlik

== taptuk_konus
if not destur_alindi
  : Taptuk Emre gözleri yarı kapalı, sakin bir zikir içinde oturuyor.
  stop
if not sohbet_bitti
  call ocagin-niyeti
  stop
if toplam_odun >= 5
  Taptuk Emre: Sırtındaki yük tamam görünüyor Yunus'um. Odunları avluya, odunluğa bırak bakalım.
  stop
if has_rope and has_axe
  Taptuk Emre: Yolun açık, gönlün ferah olsun oğul. Yukarıki orman dergâhın ardındadır.
  stop
: Şeyh Taptuk Emre tesbihini çekerek sessiz zikrine dönmüş. Kapı yanından urganı ve baltayı alıp yukarıki ormana çıkabilirsin.

== urgan-al
sfx ropeGrab
give urgan 1
set has_rope
if has_axe
  quest ocagin-niyeti stage orman
else
  toast Hasır urganı aldın. Kapının diğer yanındaki baltayı da al.

== balta-al
sfx axeGrab
give balta 1
set has_axe
if has_rope
  quest ocagin-niyeti stage orman
else
  toast Baltayı aldın. Kapı yanındaki hasır urganı da al.

== egri-odun-al
sfx woodPick
var egri_odun + 1
var toplam_odun + 1
toast Odun toplandı (\${toplam_odun} / 5)

== duz-odun-al
sfx woodChop
var duz_odun + 1
var toplam_odun + 1
toast Odun toplandı (\${toplam_odun} / 5)

== odun-tamam
quest ocagin-niyeti stage donus

== odunlari-birak
if toplam_odun < 5
  : Henüz yeterli odun toplamadın (\${toplam_odun} / 5). Yukarıki ormandan dergâhın ocağı için biraz daha odun topla.
  stop
cutscene
sfx woodDrop
set odunlar_birakildi
set final_basladi
walk player yunus_final
face player taptuk
face taptuk player
if egri_odun = 0
  set final_duz
  shot on avlu_final yaw 22 pitch 12 dist 7.4 fov 28 lift 0.6 1.3
  wait 0.8
  Taptuk Emre: Yunus'um, koca ormanda hiç mi eğri odun yoktu?
  shot on player yaw -18 pitch 11 dist 5.2 fov 25 lift 0.55 1.1
  pose player niyaz
  Yunus Emre: Vardı Şeyhim... Lakin bu dergâhtan içeri eğri odun yakışmaz.
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz.
  fade in 0.7
  ending egri-odun YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz.
else
  set final_egri
  shot on avlu_final yaw 22 pitch 12 dist 7.4 fov 28 lift 0.6 1.3
  wait 0.8
  pose taptuk bow
  wait 0.45
  pose taptuk none
  Taptuk Emre: Eline sağlık oğul, ocak yanar elbet. Lakin eğri odun ocağa sığmaz, dumanı göz yakar. Yarın bir kez daha bak bakalım ormana...
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Getirdiğin yük, gönlünün aynasıdır.
  fade in 0.7
  ending egri-dal YUNUS EMRE | Yarın bir kez daha bak bakalım ormana...
`;
}

function readPrevJson(relFile, isLevel = false) {
  const f = path.join(ROOT, relFile);
  if (!fs.existsSync(f)) return null;
  try {
    const text = fs.readFileSync(f, 'utf8');
    return isLevel ? parseLevel(text).level : JSON.parse(text);
  } catch {
    return null;
  }
}

function readPrevText(relFile) {
  const f = path.join(ROOT, relFile);
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
}

// Write all campaign files cleanly (normalized & deterministically keyed)
fs.mkdirSync(path.join(OUT, 'levels'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'story'), { recursive: true });
const oldStarter = path.join(OUT, 'levels/baslangic-koyu.json');
if (fs.existsSync(oldStarter)) fs.unlinkSync(oldStarter);

const dergahIci = normalizeLevel(makeDergahIci()).level;
assignTextKeys(dergahIci, {
  previous: readPrevJson(`${REL}/levels/dergah-ici.json`, true),
  mint: seededMint(`${REL}/levels/dergah-ici.json`),
});

const dergahOrmani = normalizeLevel(makeDergahOrmani()).level;
assignTextKeys(dergahOrmani, {
  previous: readPrevJson(`${REL}/levels/dergah-ormani.json`, true),
  mint: seededMint(`${REL}/levels/dergah-ormani.json`),
});

const campaignRaw = makeCampaign();
carryCampaignText(readPrevJson(`${REL}/campaign.json`), campaignRaw, seededMint(`${REL}/campaign.json`));
const campaign = normalizeCampaign(campaignRaw).campaign;

const storyMain = makeStoryMain();
carryStoryFile(readPrevJson(`${REL}/story/main.json`), storyMain, seededMint(`${REL}/story/main.json`));

const dialogueStory = retagStoryText(
  readPrevText(`${REL}/story/dialogue.story`),
  makeDialogueStory(),
  seededMint(`${REL}/story/dialogue.story`),
);

fs.writeFileSync(path.join(OUT, 'campaign.json'), serializeCampaign(campaign));
fs.writeFileSync(path.join(OUT, 'levels/dergah-ici.json'), serializeLevel(dergahIci));
fs.writeFileSync(path.join(OUT, 'levels/dergah-ormani.json'), serializeLevel(dergahOrmani));
fs.writeFileSync(path.join(OUT, 'story/main.json'), serializeStory(storyMain));
fs.writeFileSync(path.join(OUT, 'story/dialogue.story'), dialogueStory);

console.log('Generated Yunus Emre campaign in public/campaigns/yunus-emre/:');
console.log(`  - dergah-ici.json: ${dergahIci.width}x${dergahIci.depth}, ${dergahIci.objects.length} objects`);
console.log(`  - dergah-ormani.json: ${dergahOrmani.width}x${dergahOrmani.depth}, ${dergahOrmani.objects.length} objects`);
