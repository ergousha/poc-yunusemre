/**
 * A dialog's answers, mash-proof (DialogBox: `choose` F / Enter picks, Space never does, the list
 * comes up locked until `choiceQuiet` s pass without a press, up / down arm it, `isChoiceReady`; the
 * band, the gem cursor and the F keycap hidden while locked; docs/specs/PIXEL_UI.md §5 Dialogue):
 * checks on the UI sandbox (`sandbox/ui.html`) for `sandbox/ui.choice.json`.
 *
 *   npm run check -- --page=sandbox/ui.html --query= --out=ui_choice --fps=0 --strict --script=sandbox/ui.choice.json
 *   (also --lang=ja / zh, and at --width=1280 --height=720, 1920 × 1080 and 1024 × 768: the shots
 *   of the locked and the armed list)
 *
 * The keys are real `KeyboardEvent`s on the window, read by the sandbox's StubInput as the engine's
 * Input reads them (`confirm` Space / Enter / F, `choose` Enter / F, `up` / `down`, consumeAction)
 * through `UI.update` → `DialogBox.update` on the sandbox's own frame loop (real time); the clicks
 * are the harness's real mouse clicks, aimed with `DC.at(i)` (an answer) and `DC.panel()` (the
 * window). A failed check is a console error and a page error (the harness exits 1).
 *
 * `window.DC`: `setup()` first, then one async case per eval; a case leaves no dialog open, except
 * the ones a script step moves or clicks into next (`hoverStart`, `clickStart`, `windowStart`,
 * `windowPagesStart` …: the case's next eval waits two frames, then reads what the click did). The
 * shots (`shotLocked` / `shotArmed`) keep the answers locked with a long `choiceQuiet`, so the
 * harness's own pace cannot arm them before the screenshot.
 */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
/** `n` frames: a harness click or move is read by the dialog on the sandbox's next frame. @param {number} n */
const frames = async (n) => { for (let i = 0; i < n; i++) await frame(); };
/** @returns {any} the sandbox's UI (`window.__ui`) */
const ui = () => /** @type {any} */ (window).__ui;
/** @returns {import('../src/engine/ui/DialogBox.js').DialogBox} */
const dlg = () => ui().dialog;

/** Sample texts per language (Cinderwatch Pass's own lines and the game's answers, as translated). */
const TEXT = {
  en: {
    speaker: 'Sister Ilse',
    offer: 'The pass has grown too loud for one blade. Let me walk with you, and I will mend what it breaks.',
    answers: ['Walk with me', 'Not yet'],
    ask: 'Will you rest until morning?',
    rest: ['Not yet', 'Rest until morning'],
    menu: ['Nothing more', 'Healing Draught — 25 gold', 'Whetstone (ATK +2) — 120 gold'],
    one: ['Just looking'],
  },
  ja: {
    speaker: 'シスター・イルゼ',
    offer: 'この峠は、ひと振りの剣には騒がしくなりすぎました。共に歩ませてください。峠が傷つけたものは、私が癒やしましょう。',
    answers: ['共に行こう', '今はまだ'],
    ask: '朝まで休んでいきますか？',
    rest: ['今はまだ', '朝まで休む'],
    menu: ['特にない', '回復薬 — 25ゴールド', '砥石（攻撃+2）— 120ゴールド'],
    one: ['見てるだけ'],
  },
  zh: {
    speaker: '伊尔莎修女',
    offer: '这道隘口已经喧闹得不是一把剑能应付的了。让我与您同行吧，隘口伤到的，由我来治愈。',
    answers: ['与我同行', '还不是时候'],
    ask: '要休息到天亮吗？',
    rest: ['还不是时候', '休息到天亮'],
    menu: ['不用了', '治疗药水 — 25金币', '磨刀石（攻击+2）— 120金币'],
    one: ['随便看看'],
  },
};

/** A real key tap: down, two frames (the dialog reads it in the first), up, a frame. @param {string} code */
async function press(code) {
  const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
  window.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true }));
  await frame();
  await frame();
  window.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true }));
  await frame();
}

/** Wait until `fn()` holds (every frame, at most `ms`). @param {() => unknown} fn @param {number} [ms] */
async function until(fn, ms = 5000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (fn()) return true;
    await frame();
  }
  return !!fn();
}

/** Screen centre of an element (CSS px, for the harness's mouse steps). @param {Element|null} el */
function centre(el) {
  if (!el) return [0, 0];
  const r = el.getBoundingClientRect();
  return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
}

const DC = {
  /** @type {string[]} */
  failed: [],
  /** The open() under test: its result ('pending' until it settles). @type {unknown} */
  result: 'pending',
  /** The sample texts of the page's language. */
  get T() { return TEXT[/** @type {'en'|'ja'|'zh'} */ (ui()?.lang)] ?? TEXT.en; },

  /**
   * A check: a failure is a console error and a page error.
   * @param {unknown} ok @param {string} label @param {unknown} [data]
   */
  expect(ok, label, data) {
    if (ok) return true;
    const msg = `ui.choice: ${label}${data === undefined ? '' : ` — ${JSON.stringify(data)}`}`;
    DC.failed.push(msg);
    console.error(msg);
    setTimeout(() => { throw new Error(msg); });
    return false;
  },

  /** The sandbox ready for the cases: the title and the banner gone, its own talk and prompt off. */
  async setup() {
    const t0 = performance.now();
    while (!(ui() && /** @type {any} */ (window).__sandbox) && performance.now() - t0 < 20000) await sleep(50);
    const sb = /** @type {any} */ (window).__sandbox;
    await ui().fontsReady;
    // (the sandbox talks on a confirm press while no dialog is open: off, with its prompt)
    sb.state.talking = true;
    sb.skipIntro();
    ui().prompt.hide();
    // the intro shows its banner 0.65 s after the title goes: wait for it, then away
    await until(() => ui().banner.visible, 3000);
    ui().banner.hide();
    await sleep(1300);
    const d = dlg();
    DC.expect(d.choiceQuiet === 0.4 && !('choiceGuard' in d), 'choiceQuiet 0.4 s, no choiceGuard', { quiet: d.choiceQuiet, guard: 'choiceGuard' in d });
    return JSON.stringify({ lang: ui().lang, quiet: d.choiceQuiet, title: ui().title.visible });
  },

  /**
   * Open a dialog whose last line asks (its answers `choices`); `DC.result` follows its promise.
   * @param {string[]} choices @param {{ text?: string, ask?: string, lines?: any[] }} [o]
   */
  open(choices, o = {}) {
    const T = DC.T;
    DC.result = 'pending';
    const lines = [...(o.lines ?? []), { text: o.text ?? T.offer, ...(o.ask ? { ask: o.ask } : {}), choices }];
    dlg().open({ speaker: T.speaker, portraitColor: '#a7c7e7', lines }).then((v) => { DC.result = v; });
  },

  /** Close what is open and wait for it (between cases). */
  async settle() {
    const d = dlg();
    if (d.isOpen) d.close();
    await until(() => !d.isOpen, 2000);
    await sleep(100);
  },

  /** The answers' state: shown, armed, the cursor, the result, the quiet left. */
  state() {
    const d = dlg();
    return { choosing: d.isChoosing, ready: d.isChoiceReady, index: d._choiceIndex, result: DC.result, quiet: +d._quiet.toFixed(3), typing: d.isTyping, open: d.isOpen };
  },

  /**
   * The computed look of the chosen row's band and cursor and of the keycap: [visibility, opacity].
   * @returns {{ band: string[], cursor: string[], key: string[], label: string }}
   */
  look() {
    const d = dlg();
    const li = d._choiceEls[d._choiceIndex];
    const vo = (el) => { if (!el) return ['none', '-']; const cs = getComputedStyle(el); return [cs.visibility, cs.opacity]; };
    const label = li?.querySelector('.lu-choice__label');
    return {
      band: vo(li?.querySelector('.lu-choice__band')),
      cursor: vo(li?.querySelector('.lu-choice__cursor')),
      key: vo(d._keyEl),
      label: label ? getComputedStyle(label).color : '',
    };
  },

  /** Is the chosen row's band, cursor and keycap hidden (true) or shown at full opacity (false)? */
  hidden() {
    const l = DC.look();
    return [l.band, l.cursor, l.key].every(([v, o]) => v === 'hidden' || o === '0');
  },
  shown() {
    const l = DC.look();
    return [l.band, l.cursor, l.key].every(([v, o]) => v === 'visible' && o === '1');
  },

  /** Screen centre of answer `i` (a harness `click` / `move` target). @param {number} i */
  at(i) { return centre(dlg()._choiceEls[i] ?? null); },
  /** Screen point in the dialog window, left of its text (a harness `click` target: not an answer). */
  panel() {
    const r = dlg()._panel.getBoundingClientRect();
    return [Math.round(r.left + 12), Math.round(r.top + r.height / 2)];
  },

  /**
   * Case 1. Space every 120 ms through the typing and onto the answers for 2 s: the line completes,
   * the answers come up and stay locked (no band, no cursor, no keycap), nothing is picked; quiet
   * after it, the list arms within choiceQuiet (+ a frame or two) and shows its selection.
   */
  async mash() {
    await DC.settle();
    const d = dlg();
    DC.open(DC.T.answers);
    await until(() => d.isOpen, 1000);
    let shownAt = 0, presses = 0, readyWhileMashing = 0, hiddenAlways = true;
    const t0 = performance.now();
    while (performance.now() - t0 < 12000) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      presses++;
      await sleep(40);
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
      await sleep(80);
      if (d.isChoosing && !shownAt) shownAt = performance.now();
      if (d.isChoiceReady) readyWhileMashing++;
      if (d.isChoosing && !DC.hidden()) hiddenAlways = false;
      if (shownAt && performance.now() - shownAt > 2000) break;
    }
    const during = DC.state();
    DC.expect(shownAt > 0, 'the answers came up under the mashing', during);
    DC.expect(readyWhileMashing === 0 && !during.ready && during.choosing, 'Space mashed every 120 ms keeps the answers locked', { readyWhileMashing, during });
    DC.expect(during.result === 'pending' && d._lastChoice === undefined, 'Space mashed onto the answers picks nothing', during);
    DC.expect(hiddenAlways, 'locked: the band, the cursor and the keycap stay hidden', DC.look());
    // quiet now: the list arms after choiceQuiet
    const q0 = performance.now();
    await until(() => d.isChoiceReady, 3000);
    const armedMs = Math.round(performance.now() - q0);
    DC.expect(d.isChoiceReady && armedMs >= 250 && armedMs <= 900, 'quiet after the last press: armed after ≈ choiceQuiet', { armedMs });
    await sleep(250);
    DC.expect(DC.shown(), 'armed: the band, the cursor and the keycap shown (computed style)', DC.look());
    DC.expect(DC.result === 'pending', 'arming picks nothing', DC.state());
    // F picks the cursor's answer (the first)
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'F on the armed answers picks the first', DC.state());
    await DC.settle();
    return JSON.stringify({ presses, shownAfterMs: Math.round(shownAt - t0), armedMs, result: DC.result, failed: DC.failed.length });
  },

  /**
   * Case 2. An armed list ignores Space and a cancel: no pick, the keycap hops (a nudge that starts
   * over at the next Space); Enter then picks.
   */
  async armedSpace() {
    await DC.settle();
    const d = dlg();
    DC.open(DC.T.answers);
    await until(() => d.isChoiceReady, 8000);
    await sleep(200);
    const key = d._keyEl;
    await press('Space');
    const a = { cls: key.className, anims: key.getAnimations().map((x) => /** @type {any} */ (x).animationName), translate: getComputedStyle(key).translate };
    DC.expect(DC.result === 'pending' && d.isChoiceReady, 'Space on armed answers picks nothing', DC.state());
    DC.expect(a.cls.includes('is-nudge-a') && a.anims.includes('lu-dlg-key-hop-a'), 'Space on armed answers: the keycap hops', a);
    await sleep(60);
    await press('Space');
    const b = { cls: key.className, anims: key.getAnimations().map((x) => /** @type {any} */ (x).animationName) };
    DC.expect(b.cls.includes('is-nudge-b') && !b.cls.includes('is-nudge-a') && b.anims.includes('lu-dlg-key-hop-b'), 'a second Space: the hop starts over', b);
    await press('Escape');
    DC.expect(DC.result === 'pending' && d.isChoiceReady, 'cancel on the answers does nothing', DC.state());
    await press('Enter');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'Enter on the armed answers picks the cursor\'s', DC.state());
    await DC.settle();
    return JSON.stringify({ a, b, result: DC.result });
  },

  /**
   * Case 3 (a harness `move` onto `DC.at(1)` between): a hover moves the cursor without arming; F
   * inside the quiet does not pick and starts the quiet over; F after ≥ choiceQuiet of quiet picks
   * the answer under the cursor (the hovered one). The list is kept locked for the hover (a long
   * `choiceQuiet`, whatever the harness's pace), then a Space starts the 0.4 s quiet.
   */
  async hoverStart() {
    await DC.settle();
    const d = dlg();
    d.choiceQuiet = 30;
    DC.open(DC.T.rest, { lines: [{ text: DC.T.offer }], text: DC.T.ask });
    await until(() => d.isOpen, 1000);
    // page 1 by Space (typing completed, then on); the question's answers come up
    for (let k = 0; k < 40 && !d.isChoosing; k++) { await press('Space'); await sleep(90); }
    await sleep(200);
    DC.expect(d.isChoosing && !d.isChoiceReady && d._choiceIndex === 0, 'the answers up, locked, the cursor on the first', DC.state());
    return JSON.stringify(DC.state());
  },
  async quietRestart() {
    const d = dlg();
    await frames(2);
    DC.expect(d._choiceIndex === 1 && !d.isChoiceReady && DC.hidden(), 'a hover moves the cursor and does not arm', { ...DC.state(), look: DC.look() });
    d.choiceQuiet = 0.4;
    // a Space while locked starts the quiet over (now 0.4 s); F inside it does again
    await press('Space');
    DC.expect(DC.result === 'pending' && d._quiet > 0.3 && d._quiet <= 0.4, 'Space while locked: no pick, the quiet starts over', DC.state());
    await until(() => d._quiet < 0.25, 1000);
    const before = d._quiet;
    await press('KeyF');
    const after = DC.state();
    DC.expect(after.result === 'pending' && !after.ready, 'F while locked picks nothing', after);
    DC.expect(after.quiet > before && after.quiet > 0.3, 'F while locked starts the quiet over', { before, after });
    const tF = performance.now();
    await sleep(220);
    DC.expect(!d.isChoiceReady, 'still locked within choiceQuiet of the F', DC.state());
    await until(() => d.isChoiceReady, 2000);
    const waited = Math.round(performance.now() - tF);
    DC.expect(d.isChoiceReady && waited >= 300, 'armed after choiceQuiet of quiet', { waited });
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 1, 'F after the quiet picks the answer under the cursor (the hovered one)', DC.state());
    await DC.settle();
    return JSON.stringify({ before, after, waited, result: DC.result });
  },

  /**
   * Case 3b. The reaction allowance: a list armed by the quiet takes a press only once its look has
   * shown for `choiceReact` s. An F in that time (a mash with one longer pause in it) picks nothing:
   * the list locks again (look hidden) and the quiet starts over; armed again and ready, F picks.
   */
  async react() {
    await DC.settle();
    const d = dlg();
    DC.expect(d.choiceReact === 0.2, 'choiceReact 0.2 s', { react: d.choiceReact });
    DC.open(DC.T.answers);
    await until(() => d.isChoosing, 8000);
    await until(() => d._choiceArmed, 2000);
    const armed = DC.state();
    DC.expect(d._choiceArmed && !armed.ready, 'armed by the quiet: the look shows, not ready yet', armed);
    await press('KeyF');
    const after = DC.state();
    DC.expect(after.result === 'pending' && !d._choiceArmed && !after.ready && after.quiet > 0.3, 'F inside choiceReact: no pick, locked again, the quiet starts over', after);
    DC.expect(DC.hidden(), 'locked again: the band, the cursor and the keycap hidden', DC.look());
    const t0 = performance.now();
    await until(() => d.isChoiceReady, 3000);
    const readyMs = Math.round(performance.now() - t0);
    DC.expect(d.isChoiceReady && readyMs >= 450, 'ready after choiceQuiet + choiceReact of quiet', { readyMs });
    DC.expect(DC.shown(), 'ready: the look shown', DC.look());
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'F on the ready answers picks the first', DC.state());
    await DC.settle();
    return JSON.stringify({ armed, after, readyMs, result: DC.result });
  },

  /**
   * Case 3c (a harness `move` onto `DC.restAt` between): answers that appear under a resting pointer
   * do not move the cursor — only a pointer that moves does.
   */
  async restMeasure() {
    await DC.settle();
    const d = dlg();
    DC.open(DC.T.rest, { text: DC.T.ask });
    await until(() => d.isChoosing, 8000);
    DC.restAt = DC.at(1);
    await DC.settle();
    return JSON.stringify(DC.restAt);
  },
  /** @type {number[]} where answer 1 of the rest question shows (`restMeasure`) */
  restAt: [0, 0],
  async restOpen() {
    const d = dlg();
    DC.open(DC.T.rest, { text: DC.T.ask });
    await until(() => d.isChoosing, 8000);
    const under = document.elementFromPoint(DC.restAt[0], DC.restAt[1])?.closest('.lu-choice');
    DC.expect(under === d._choiceEls[1], 'the resting pointer is over answer 1', { at: DC.restAt });
    await sleep(300);
    DC.expect(d._choiceIndex === 0, 'answers shown under a resting pointer: the cursor stays on the first', DC.state());
    await until(() => d.isChoiceReady, 3000);
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'F picks the first, not the answer under the resting pointer', DC.state());
    await DC.settle();
    return JSON.stringify({ at: DC.restAt, result: DC.result });
  },

  /**
   * Case 4. Up / down are deliberate: ArrowDown while locked moves the cursor and arms at once, so an
   * F right after picks index 1; ArrowUp from the first wraps to the last, Enter picks it.
   */
  async arrows() {
    await DC.settle();
    const d = dlg();
    DC.open(DC.T.menu);
    await until(() => d.isChoosing, 8000);
    const locked = DC.state();
    DC.expect(!locked.ready && locked.index === 0, 'the menu up, locked', locked);
    await press('ArrowDown');
    const moved = DC.state();
    DC.expect(moved.index === 1 && moved.ready, 'ArrowDown while locked: the cursor moves and the list arms', moved);
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 1, 'F right after the move picks index 1', DC.state());
    await DC.settle();
    DC.open(DC.T.menu);
    await until(() => d.isChoosing, 8000);
    await press('ArrowUp');
    const wrapped = DC.state();
    DC.expect(wrapped.index === 2 && wrapped.ready, 'ArrowUp from the first wraps to the last and arms', wrapped);
    await press('Enter');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 2, 'Enter picks the last', DC.state());
    await DC.settle();
    return JSON.stringify({ locked, moved, wrapped, result: DC.result });
  },

  /**
   * Case 5 (a harness `click` on `DC.at(1)` between): a click on an answer picks it, locked or not
   * (kept locked for the click by a long `choiceQuiet`).
   */
  async clickStart() {
    await DC.settle();
    const d = dlg();
    d.choiceQuiet = 30;
    DC.open(DC.T.menu);
    await until(() => d.isChoosing, 8000);
    // (the answers' window fades in over 0.16 s: clickable once it is on)
    await sleep(250);
    return JSON.stringify(DC.state());
  },
  async clickPicked() {
    const d = dlg();
    await frames(2);
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 1 && !d.isChoiceReady, 'a click on an answer picks it, even locked', DC.state());
    d.choiceQuiet = 0.4;
    await DC.settle();
    return JSON.stringify({ result: DC.result });
  },

  /**
   * Case 6 (harness clicks on `DC.panel()` between): a click on the window while the answers show
   * picks nothing — locked, it starts the quiet over; armed, the keycap hops. F then picks. Locked
   * for the first click by a long `choiceQuiet`; then a Space starts the 0.4 s quiet and the list
   * arms for the second.
   */
  async windowStart() {
    await DC.settle();
    const d = dlg();
    d.choiceQuiet = 30;
    DC.open(DC.T.answers);
    await until(() => d.isChoosing, 8000);
    await sleep(1000);
    DC.windowQuiet = d._quiet;
    return JSON.stringify(DC.state());
  },
  /** @type {number} */
  windowQuiet: 0,
  async windowLocked() {
    const d = dlg();
    await frames(2);
    const s = DC.state();
    DC.expect(s.result === 'pending' && !s.ready && s.quiet > DC.windowQuiet, 'a click on the window while locked: no pick, the quiet starts over', { before: DC.windowQuiet, s });
    d.choiceQuiet = 0.4;
    await press('Space');
    await until(() => d.isChoiceReady, 2000);
    await sleep(150);
    DC.expect(d.isChoiceReady && DC.result === 'pending', 'armed before the second click', DC.state());
    return JSON.stringify(s);
  },
  async windowArmed() {
    const d = dlg();
    await frames(2);
    const s = DC.state();
    const cls = d._keyEl.className;
    DC.expect(s.result === 'pending' && s.ready, 'a click on the window while armed picks nothing', s);
    DC.expect(/is-nudge-[ab]/.test(cls), 'a click on the window while armed: the keycap hops', cls);
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'F then picks', DC.state());
    await DC.settle();
    return JSON.stringify({ s, cls, result: DC.result });
  },

  /** Case 7. A one-item list: F while locked picks nothing; ArrowDown arms (nowhere to move); F picks 0. */
  async oneItem() {
    await DC.settle();
    const d = dlg();
    DC.open(DC.T.one);
    await until(() => d.isChoosing, 8000);
    await press('KeyF');
    DC.expect(DC.result === 'pending' && !d.isChoiceReady, 'one item: F while locked picks nothing', DC.state());
    await press('ArrowDown');
    DC.expect(d._choiceIndex === 0 && d.isChoiceReady, 'one item: ArrowDown arms, the cursor stays', DC.state());
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'one item: F picks index 0', DC.state());
    await DC.settle();
    // and armed by the quiet alone
    DC.open(DC.T.one);
    await until(() => d.isChoiceReady, 8000);
    await press('Enter');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'one item, armed by the quiet: Enter picks index 0', DC.state());
    await DC.settle();
    return JSON.stringify({ result: DC.result });
  },

  /**
   * Case 8. A held window carrying a question: open(hold) with the speech, paged by Space; the next
   * open() with the held line plus `ask` and `choices` shows the speech at once and types the
   * question; Space mashed onto its answers picks nothing; after the quiet F picks.
   */
  async heldCarry() {
    await DC.settle();
    const d = dlg();
    const T = DC.T;
    let first = 'pending';
    d.open({ speaker: T.speaker, portraitColor: '#a7c7e7', lines: [T.offer], hold: true }).then((v) => { first = String(v); });
    await until(() => d.isOpen, 1000);
    for (let k = 0; k < 30 && !d.isHeld; k++) { await press('Space'); await sleep(90); }
    DC.expect(d.isHeld && first === 'undefined', 'hold: the window stays after its last line, the promise settled', { held: d.isHeld, first });
    const held = d.heldLine;
    DC.result = 'pending';
    d.open({ lines: [{ ...held, ask: T.ask, choices: T.rest }] }).then((v) => { DC.result = v; });
    await frame();
    const speech = d._textEl.querySelectorAll('.lu-c').length;
    const shownAtOnce = d._textEl.querySelectorAll('.lu-c.is-on').length;
    DC.expect(speech > 0 && shownAtOnce === speech && d.isTyping, 'the held speech shown at once, the question typing', { speech, shownAtOnce, typing: d.isTyping });
    let shownAt = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < 10000) {
      await press('Space');
      await sleep(70);
      if (d.isChoosing && !shownAt) shownAt = performance.now();
      if (shownAt && performance.now() - shownAt > 1500) break;
    }
    DC.expect(shownAt && DC.result === 'pending' && d.isChoosing && !d.isChoiceReady, 'carried question: Space mashed onto its answers picks nothing', DC.state());
    await until(() => d.isChoiceReady, 2000);
    await press('KeyF');
    await until(() => DC.result !== 'pending', 1500);
    DC.expect(DC.result === 0, 'carried question: F after the quiet picks', DC.state());
    await DC.settle();
    return JSON.stringify({ speech, shownAtOnce, result: DC.result });
  },

  /** Case 9. Without answers a click on the window still pages: the first completes the line, the next goes on. */
  async windowPagesStart() {
    await DC.settle();
    const d = dlg();
    DC.result = 'pending';
    d.open({ speaker: DC.T.speaker, lines: [DC.T.offer, DC.T.ask] }).then((v) => { DC.result = v; });
    await until(() => d.isOpen, 1000);
    await sleep(300);
    return JSON.stringify(DC.state());
  },
  async windowPagesTyped() {
    const d = dlg();
    await frames(2);
    DC.expect(!d.isTyping && d._index === 0, 'a click on the window completes the typing line', { typing: d.isTyping, index: d._index });
    await sleep(150);
    return JSON.stringify({ index: d._index });
  },
  async windowPagesNext() {
    const d = dlg();
    await frames(2);
    DC.expect(d._index === 1, 'the next click goes on to the next page', { index: d._index });
    await DC.settle();
    return JSON.stringify({ index: d._index, failed: DC.failed });
  },

  /**
   * Shots: the answers locked (a long quiet, so the shot's own time cannot arm them), then armed
   * the way a player sees it (a fresh list, armed by the quiet). `which`: 'answers' | 'menu'.
   * @param {'answers'|'menu'} [which]
   */
  async shotLocked(which = 'answers') {
    await DC.settle();
    const d = dlg();
    d.choiceQuiet = 30;
    DC.open(which === 'menu' ? DC.T.menu : DC.T.answers);
    await until(() => d.isChoosing, 8000);
    await sleep(300);
    DC.expect(DC.hidden() && !d.isChoiceReady, 'shot: locked, no selection shown', DC.look());
    return JSON.stringify({ look: DC.look(), state: DC.state() });
  },
  /** @param {'answers'|'menu'} [which] */
  async shotArmed(which = 'answers') {
    const d = dlg();
    DC.expect(!d.isChoiceReady, 'still locked at the shot', DC.state());
    await DC.settle();
    d.choiceQuiet = 0.4;
    DC.open(which === 'menu' ? DC.T.menu : DC.T.answers);
    await until(() => d.isChoiceReady, 8000);
    await sleep(300);
    DC.expect(DC.shown(), 'shot: armed, the selection and the keycap shown', DC.look());
    // the keycap in whole art px, inside the answers' window, clear of the labels
    const px = parseFloat(getComputedStyle(ui().root).getPropertyValue('--px')) || 2;
    const k = d._keyEl.getBoundingClientRect();
    const ul = d._choicesEl.getBoundingClientRect();
    const labels = d._choiceEls.map((li) => /** @type {HTMLElement} */ (li.querySelector('.lu-choice__label')).getBoundingClientRect());
    const box = (r) => [r.left - ul.left, r.top - ul.top, r.width, r.height].map((v) => +(v / px).toFixed(3));
    const kb = box(k);
    const whole = kb.every((v) => Math.abs(v - Math.round(v)) < 0.02);
    const inside = k.left >= ul.left && k.right <= ul.right && k.top >= ul.top && k.bottom <= ul.bottom;
    const clear = labels.every((r) => r.right <= k.left - px || r.bottom <= k.top || r.top >= k.bottom);
    DC.expect(whole && kb[2] === 11 && kb[3] === 11, 'the keycap at whole art px, 11 × 11', { kb, px });
    DC.expect(inside && clear, 'the keycap inside the answers\' window, clear of every label', { kb, ul: box(ul), labels: labels.map(box) });
    return JSON.stringify({ look: DC.look(), key: kb, ul: box(ul), px });
  },

  /** The end: every case's failures (none expected). */
  report() {
    return JSON.stringify({ failed: DC.failed, lang: ui().lang });
  },
};

/** @type {any} */ (window).DC = DC;
export default DC;
