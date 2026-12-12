/**
 * Procedural 16-PPU pixel-art textures for the Yunus Emre Dergâh campaign:
 * hand-woven Anatolian kilims, white sheepskin fleece, warm Anatolian limestone walls,
 * aged walnut beams, and straight/crooked oak firewood.
 *
 * @import { TextureKit, TexDef } from '../Textures.js'
 */

export const DERGAH_TEXTURE_NAMES = Object.freeze([
  'kilim_anatolian',
  'kilim_runner',
  'sheepskin_wool',
  'dergah_stone',
  'dergah_beam',
  'wood_straight',
  'wood_crooked',
]);

const STONE = ['#463d34', '#5c5246', '#726658', '#8b7e6d', '#a49684', '#bdb09e'];
const MORTAR = '#312a24';
const BEAM = ['#1e140e', '#2e1f16', '#402c1f', '#543a29', '#6a4b36'];
const WOOL = ['#bfb5a4', '#d2c9b8', '#e2dacb', '#eee8dc', '#f7f3ea', '#fcfaf4'];
const STRAIGHT_BARK = ['#3b291c', '#523a27', '#6c4d34', '#866244', '#a07a58'];
const CROOKED_BARK = ['#211814', '#33251e', '#473429', '#5a4335', '#6e5442'];

/**
 * @param {TextureKit} K
 * @returns {Record<string, TexDef>}
 */
export function dergahTextures(K) {
  const { hash2, field, clamp } = K;
  const ri = (R, i) => R[i < 0 ? 0 : i >= R.length ? R.length - 1 : i | 0];

  return {
    kilim_anatolian: {
      px: [32, 32],
      gen(s) {
        const CRIMSON = ['#5e1d18', '#7c2820', '#963529'];
        const INDIGO = ['#1c273a', '#26364f'];
        const OCHRE = ['#9d7434', '#be9248'];
        const CREAM = ['#cfc2a8', '#e0d5be'];
        s.each((x, y, i) => {
          const weave = ((x + y) & 1) ? 1 : 0;
          const n = hash2(x, y, 71);
          const bx = Math.min(x, 31 - x);
          const by = Math.min(y, 31 - y);
          const border = Math.min(bx, by);
          let col;
          let h = 0.45 + weave * 0.14 + (n - 0.5) * 0.08;
          if (border <= 1) {
            col = INDIGO[weave];
          } else if (border === 2) {
            col = ((x + y) % 3 === 0) ? CREAM[0] : OCHRE[weave];
            h += 0.06;
          } else if (border === 3) {
            col = INDIGO[0];
          } else {
            // Anatolian diamond medallion (göbek) in the center
            const dx = Math.abs(x - 15.5);
            const dy = Math.abs(y - 15.5);
            const d = dx + dy;
            if (d < 4.5) {
              col = d < 2.2 ? OCHRE[1] : CREAM[weave];
              h += 0.08;
            } else if (d < 6.2) {
              col = INDIGO[weave];
            } else if (d < 9.5) {
              col = ((Math.round(dx) + Math.round(dy)) % 2 === 0) ? OCHRE[0] : CRIMSON[2];
            } else if (Math.abs(dx - dy) < 1.2 && d > 11 && d < 16) {
              col = CREAM[0];
            } else {
              col = CRIMSON[weave + (n > 0.72 ? 1 : 0)];
            }
          }
          s.set(x, y, col);
          s.hf[i] = clamp(h, 0, 1);
        });
        return { normal: 0.9 };
      },
    },

    kilim_runner: {
      px: [32, 32],
      gen(s) {
        const EARTH = ['#6e523a', '#826348', '#967456'];
        const UMBER = ['#3c2b1e', '#4c3728'];
        const OCHRE = ['#a57b3c', '#bf954f'];
        const CREAM = ['#d4c7ae', '#e2d7c2'];
        s.each((x, y, i) => {
          const weave = ((x + y) & 1) ? 1 : 0;
          const n = hash2(x, y, 73);
          const bx = Math.min(x, 31 - x);
          let col;
          if (bx <= 1) col = UMBER[weave];
          else if (bx === 2) col = ((y % 4) < 2) ? OCHRE[weave] : CREAM[0];
          else if (bx === 3) col = UMBER[0];
          else {
            const band = y % 8;
            if (band === 0 || band === 7) col = UMBER[weave];
            else if (band === 3 || band === 4) {
              const zig = Math.abs((x % 8) - 3.5);
              col = zig < 1.6 ? CREAM[weave] : OCHRE[weave];
            } else {
              col = EARTH[weave + (n > 0.7 ? 1 : 0)];
            }
          }
          s.set(x, y, col);
          s.hf[i] = clamp(0.45 + weave * 0.14 + (n - 0.5) * 0.08, 0, 1);
        });
        return { normal: 0.9 };
      },
    },

    sheepskin_wool: {
      px: [32, 32],
      gen(s, ctx) {
        const { w, h } = s;
        const F1 = field(w, h, 8, 8, ctx.seed + 81, { oct: 3 });
        const F2 = field(w, h, 14, 14, ctx.seed + 83, { oct: 2 });
        s.each((x, y, i) => {
          const curl = Math.sin(x * 1.1 + F1[i] * 4) * Math.cos(y * 1.1 + F2[i] * 4) * 0.5 + 0.5;
          const v = clamp(0.32 + F1[i] * 0.35 + curl * 0.33, 0, 1);
          s.set(x, y, ri(WOOL, Math.floor(v * (WOOL.length - 1))));
          s.hf[i] = v;
        });
        return { normal: 1.4 };
      },
    },

    dergah_stone: {
      px: [32, 32],
      gen(s, ctx) {
        const { w, h } = s;
        const G = field(w, h, 8, 8, ctx.seed + 97, { oct: 3 });
        const rows = [0, 8, 16, 24];
        s.each((x, y, i) => {
          const row = Math.floor(y / 8);
          const ry = y - rows[row];
          const off = (row & 1) ? 7 : 0;
          const sx = (x + off) % 16;
          const blockId = row * 4 + Math.floor(((x + off) % 32) / 16);
          const mortar = ry === 0 || sx === 0;
          if (mortar) {
            s.set(x, y, MORTAR);
            s.hf[i] = 0.15;
          } else {
            const baseTone = 1 + Math.floor(hash2(blockId, row, 91) * 3);
            const grain = G[i];
            const bevel = (ry === 1 || sx === 1) ? 1 : (ry === 7 || sx === 15) ? -1 : 0;
            const idx = clamp(Math.round(baseTone + (grain - 0.5) * 1.5 + bevel), 0, STONE.length - 1);
            s.set(x, y, ri(STONE, idx));
            s.hf[i] = clamp(0.5 + (grain - 0.5) * 0.25 + bevel * 0.15, 0.2, 0.95);
          }
        });
        return { normal: 1.6 };
      },
    },

    dergah_beam: {
      px: [32, 32],
      gen(s, ctx) {
        const { w, h } = s;
        const G = field(w, h, 3, 12, ctx.seed + 103, { oct: 3 });
        s.each((x, y, i) => {
          const streak = Math.sin(y * 0.75 + G[i] * 3.5) * 0.5 + 0.5;
          const v = clamp(0.2 + G[i] * 0.45 + streak * 0.35, 0, 1);
          s.set(x, y, ri(BEAM, Math.floor(v * (BEAM.length - 1))));
          s.hf[i] = v;
        });
        return { normal: 1.2 };
      },
    },

    wood_straight: {
      px: [32, 32],
      gen(s, ctx) {
        const { w, h } = s;
        const G = field(w, h, 3, 14, ctx.seed + 111, { oct: 3 });
        s.each((x, y, i) => {
          const ridge = Math.sin(y * 1.2 + G[i] * 1.5) * 0.5 + 0.5;
          const v = clamp(0.28 + G[i] * 0.42 + ridge * 0.3, 0, 1);
          s.set(x, y, ri(STRAIGHT_BARK, Math.floor(v * (STRAIGHT_BARK.length - 1))));
          s.hf[i] = v;
        });
        return { normal: 1.1 };
      },
    },

    wood_crooked: {
      px: [32, 32],
      gen(s, ctx) {
        const { w, h } = s;
        const G = field(w, h, 6, 8, ctx.seed + 127, { oct: 3 });
        s.each((x, y, i) => {
          const knot = Math.hypot((x - 16) * 0.7, (y - 14) * 0.9);
          const ring = Math.sin(knot * 1.2 + G[i] * 4) * 0.5 + 0.5;
          const v = clamp(0.15 + G[i] * 0.45 + ring * 0.35, 0, 1);
          s.set(x, y, ri(CROOKED_BARK, Math.floor(v * (CROOKED_BARK.length - 1))));
          s.hf[i] = v;
        });
        return { normal: 1.5 };
      },
    },
  };
}
