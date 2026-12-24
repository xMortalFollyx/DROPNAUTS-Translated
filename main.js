// DROPNAUTS Translated - main.js
// =============================================================================
// WHAT THIS FILE DOES (for the DROPNAUTS developers, modders, or an LLM reading it)
//
//   1. A language picker that opens the first time the player reaches the main menu,
//      and a "Language" button in the main menu that opens it again.
//   2. Voices: when the game asks for a Dropnaut or radio voice clip, it is given the
//      clip in the current language instead.
//
// WHAT IT DOES NOT DO
//   - It does not translate text. The game does that by itself from i18n/<code>.json, using
//     its own mod support. The text therefore works even when the player has not allowed
//     this script to run.
//   - It never touches saves, campaigns, balance or random numbers.
//
// HOW TO MOVE THIS INTO THE GAME PROPERLY: see FOR-DEVELOPERS.md.
// Short version: ship the i18n rows, and make the voice loader look in
// voice/<language>/ first. Sections 3 and 5 below then become unnecessary.
//
// GAME PARTS THIS FILE LEANS ON (check these first if a game update breaks it)
//   - globalThis.__sys.get('settings')  .get(group, key) / .set(group, key, value)
//   - <html lang="...">                  the game updates it when the language changes
//   - body.menu-title and button.m-btn[data-act="settings"]   the main menu
//   - assets/sfx/voice/<m1..m4|f1..f4|radio>/<line>.(mp3|ogg)  the game's voice files
//   - the audio engine object: { bank, buffers: Map(url -> decoded clip) }
// Everything is guarded: if one of them is missing, the game keeps its normal behaviour.
// =============================================================================

// -----------------------------------------------------------------------------
// 1. LANGUAGES
// To add one: add i18n/<code>.json, a voice/<code>/ folder (optional) and a line here.
//   code      the game's language code, the same as the i18n file name
//   name      the language's own name, as players of that language write it
//   english   its English name
//   text      share of the game's text that is translated, in percent (see COVERAGE.md)
//   official  true = the game ships this language itself; this mod only fills its gaps
//   voice     true = voice/<code>/ exists
// -----------------------------------------------------------------------------
const LANGUAGES = [
  { code: 'en',      name: 'English',             english: 'English',              text: 100, official: true,  voice: false },
  { code: 'de',      name: 'Deutsch',             english: 'German',               text: 99,  official: true,  voice: true },
  { code: 'es',      name: 'Español',             english: 'Spanish',              text: 99,  official: true,  voice: true },
  { code: 'fr',      name: 'Français',            english: 'French',               text: 99,  official: true,  voice: true },
  { code: 'pt-BR',   name: 'Português (Brasil)',  english: 'Portuguese (Brazil)',  text: 99,  official: true,  voice: true },
  { code: 'ru',      name: 'Русский',             english: 'Russian',              text: 99,  official: true,  voice: true },
  { code: 'zh-Hans', name: '简体中文',             english: 'Chinese (Simplified)', text: 99,  official: true,  voice: true },
  { code: 'tr',      name: 'Türkçe',              english: 'Turkish',              text: 58,  official: false, voice: true },
  { code: 'pl',      name: 'Polski',              english: 'Polish',               text: 58,  official: false, voice: true },
  { code: 'cs',      name: 'Čeština',             english: 'Czech',                text: 58,  official: false, voice: true },
];

// The picker's own words. They live here, not in i18n/, because the picker must be able to
// show a language before the game has switched to it.
//   title, sub      heading and the line under it
//   starter         label on languages that are only partly translated
//   voices          the voice switch
//   close, menu     the close button, and the button in the main menu
const WORDS = {
  en:        { title: 'Choose your language', sub: 'You can change this at any time from the main menu.', starter: 'Part done: menus, tutorials, ship, ground, colonies, events, dialogue, contracts and diplomacy, the rest is English', voices: 'Dropnaut and radio voices in this language', close: 'Continue', menu: 'Language' },
  de:        { title: 'Wähle deine Sprache', sub: 'Du kannst das jederzeit im Hauptmenü ändern.', starter: '', voices: 'Stimmen der Dropnauts und des Funks in dieser Sprache', close: 'Weiter', menu: 'Sprache' },
  es:        { title: 'Elige tu idioma', sub: 'Puedes cambiarlo cuando quieras en el menú principal.', starter: '', voices: 'Voces de los Dropnauts y de la radio en este idioma', close: 'Continuar', menu: 'Idioma' },
  fr:        { title: 'Choisissez votre langue', sub: 'Vous pouvez la changer à tout moment dans le menu principal.', starter: '', voices: 'Voix des Dropnauts et de la radio dans cette langue', close: 'Continuer', menu: 'Langue' },
  'pt-BR':   { title: 'Escolha seu idioma', sub: 'Você pode mudar isso a qualquer momento no menu principal.', starter: '', voices: 'Vozes dos Dropnauts e do rádio neste idioma', close: 'Continuar', menu: 'Idioma' },
  ru:        { title: 'Выберите язык', sub: 'Его можно сменить в любой момент в главном меню.', starter: '', voices: 'Голоса дропнавтов и радио на этом языке', close: 'Продолжить', menu: 'Язык' },
  'zh-Hans': { title: '选择语言', sub: '你可以随时在主菜单中更改。', starter: '', voices: '空降兵与无线电使用此语言配音', close: '继续', menu: '语言' },
  tr:        { title: 'Dilinizi seçin', sub: 'Bunu ana menüden istediğiniz an değiştirebilirsiniz.', starter: 'Kısmen: menüler, eğitimler, gemi, yer, koloniler, olaylar, konuşmalar, sözleşmeler ve diplomasi, gerisi İngilizce', voices: 'Dropnaut ve telsiz sesleri bu dilde', close: 'Devam', menu: 'Dil' },
  pl:        { title: 'Wybierz język', sub: 'Możesz to zmienić w każdej chwili w menu głównym.', starter: 'Częściowo: menu, samouczki, statek, ziemia, kolonie, wydarzenia, rozmowy, kontrakty i dyplomacja, reszta po angielsku', voices: 'Głosy Dropnautów i radia w tym języku', close: 'Dalej', menu: 'Język' },
  cs:        { title: 'Vyberte jazyk', sub: 'Kdykoli ho můžete změnit v hlavní nabídce.', starter: 'Zčásti: nabídky, výuka, loď, bojiště, kolonie, události, rozhovory, zakázky a diplomacie, zbytek anglicky', voices: 'Hlasy Dropnautů a vysílačky v tomto jazyce', close: 'Pokračovat', menu: 'Jazyk' },
};

// -----------------------------------------------------------------------------
// 2. SETTINGS
// The language itself is the game's own setting (Settings > Interface > Language), so this
// mod and that menu always agree. This mod remembers three things of its own.
// -----------------------------------------------------------------------------
const KEY_CHOSEN = 'translated.mod.chosen';   // "1" once the player has used the picker
const KEY_LANGUAGE = 'translated.mod.language'; // the last language chosen, see keepLanguage()
const KEY_VOICES = 'translated.mod.voices';   // "0" when translated voices are switched off

const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage blocked: ask again next time */ } };
const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };

const gameSettings = () => { try { return globalThis.__sys?.get('settings') || null; } catch { return null; } };
const currentLanguage = () => {
  try { const v = gameSettings()?.get('gameplay', 'language'); if (typeof v === 'string' && v) return v; } catch { /* fall through */ }
  return document.documentElement.lang || 'en';
};
const voicesWanted = () => recall(KEY_VOICES) !== '0';

// WHY THIS EXISTS: the game checks its saved language before mods have loaded. A language that
// only a mod adds (Turkish, Polish, Czech) is still unknown then, so the game falls back to
// English and saves that, at every start and every new campaign. We keep our own copy of the
// choice and put it back. (Game-side fix: check the saved language after the mods' i18n files
// are registered. The languages the game ships are not affected.)
let restoring = false;
function keepLanguage(api) {
  const wanted = recall(KEY_LANGUAGE);
  const known = LANGUAGES.find(l => l.code === wanted);
  if (!known || known.official) return;
  restoring = true;                                  // the fallback to English is not the player's choice
  const started = Date.now();
  let steady = 0;                                    // done once the language has stayed put for three seconds: a new campaign loads slowly
  (function tick() {
    if (!restoring) return;                          // the player has picked something in the meantime
    const s = gameSettings();
    if (s && currentLanguage() !== wanted) {
      steady = 0;
      try { s.set('gameplay', 'language', wanted); } catch (e) { api.warn('could not restore the language:', e?.message || e); }
    } else if (s) steady++;
    if (steady < 60 && Date.now() - started < 30000) setTimeout(tick, 50);
    else restoring = false;
  })();
}
// -----------------------------------------------------------------------------
// 3. VOICES
// The game loads every clip with fetch(). We answer the requests for Dropnaut and radio
// clips from voice/<language>/ and pass everything else on untouched.
//   - Clips that another mod supplies come from that mod's own address, so they are left alone.
//   - If a clip is missing here, the game's English original plays.
// There are two male and two female voices per language (the game has four of each), so
// m3 shares m1's files, m4 shares m2's, and the same for f3 and f4.
// -----------------------------------------------------------------------------
const VOICE_FILE = /(?:^|\/)assets\/sfx\/voice\/(m[1-4]|f[1-4]|radio)\/([a-z0-9_]+)\.(?:mp3|ogg)(?:[?#].*)?$/i;
const SHARED = { m1: 'm1', m2: 'm2', m3: 'm1', m4: 'm2', f1: 'f1', f2: 'f2', f3: 'f1', f4: 'f2', radio: 'radio' };

function installVoices(api) {
  const original = globalThis.fetch;
  if (typeof original !== 'function') return;
  globalThis.fetch = async function translatedFetch(input, init) {
    const address = typeof input === 'string' ? input : input?.url || String(input);
    const hit = VOICE_FILE.exec(address);
    if (hit && !address.includes('/mods/') && voicesWanted()) {
      const lang = LANGUAGES.find(l => l.code === currentLanguage());
      if (lang?.voice) {
        try {
          const reply = await original.call(globalThis, `${api.url}voice/${lang.code}/${SHARED[hit[1].toLowerCase()]}/${hit[2]}.mp3`);
          if (reply.ok) return reply;
        } catch { /* not there: use the game's own clip */ }
      }
    }
    return original.call(globalThis, input, init);
  };
}

// The game keeps decoded clips in memory. After a language change they must be forgotten, or
// the old language keeps playing. The audio engine is not part of the mod API, so we look
// for it among the exports of the game's main module by its shape.
let engine;
async function findAudioEngine() {
  if (engine !== undefined) return engine;
  engine = null;
  const urls = new Set();
  const consider = u => { if (/\/boot-[\w-]+\.js$/.test(u)) urls.add(u); };
  performance.getEntriesByType('resource').forEach(e => consider(e.name));
  document.querySelectorAll('link[href]').forEach(l => consider(l.href));
  if (!urls.size) {                               // last resort: read the name out of the entry script
    for (const s of document.querySelectorAll('script[src]')) {
      try { const m = /boot-[\w-]+\.js/.exec(await (await fetch(s.src)).text()); if (m) consider(new URL(m[0], s.src).href); } catch { /* try the next */ }
    }
  }
  for (const u of urls) {
    try {
      // Same address as the game used, so this returns the running module, not a second copy.
      for (const v of Object.values(await import(u))) if (v && typeof v === 'object' && v.buffers instanceof Map && v.bank) return (engine = v);
    } catch { /* try the next */ }
  }
  return null;
}
async function forgetVoiceClips() {
  const audio = await findAudioEngine();
  if (!audio) return false;
  for (const [url, clip] of [...audio.buffers]) {
    if (!VOICE_FILE.test(url)) continue;
    audio.buffers.delete(url);
    // Still loading in the old language: drop it again when it arrives, unless a new load has replaced it.
    if (clip instanceof Promise) clip.then(done => { if (audio.buffers.get(url) === done) audio.buffers.delete(url); }, () => {});
  }
  return true;
}

// -----------------------------------------------------------------------------
// 4. THE PICKER
// Plain DOM over the main menu. Mouse, keyboard (arrows, Enter, Esc) and, through the game's
// own on-screen pointer, a controller. All sizes are relative so it fits small screens.
// -----------------------------------------------------------------------------
const CSS = `
#tr-pick{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(4,7,10,.78);
  font-family:Barlow,"Sofia Sans","Noto Sans SC",system-ui,sans-serif;color:#dfe7ea;pointer-events:auto}
#tr-pick .tr-box{width:min(760px,94vw);max-height:94vh;overflow:auto;background:#0d1418;border:1px solid #31444d;border-top:3px solid #e8a33d;padding:22px 24px;box-sizing:border-box}
#tr-pick h2{margin:0 0 4px;font-size:26px;font-weight:600;line-height:1.2}
#tr-pick p{margin:0 0 16px;font-size:15px;color:#9fb0b7}
#tr-pick .tr-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:8px}
#tr-pick button{font:inherit;color:inherit;background:#142027;border:1px solid #2b3c45;cursor:pointer;text-align:left;padding:10px 12px;border-radius:0}
#tr-pick button:hover,#tr-pick button.tr-at{border-color:#e8a33d;outline:none;background:#1b2b33}
#tr-pick button[aria-pressed=true]{border-color:#e8a33d;box-shadow:inset 4px 0 0 #e8a33d}
#tr-pick b{display:block;font-size:18px;font-weight:600}
#tr-pick small{display:block;font-size:13px;color:#9fb0b7;line-height:1.3}
#tr-pick .tr-foot{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-top:16px}
#tr-pick .tr-voices{display:flex;gap:10px;align-items:center;max-width:70%}
#tr-pick .tr-go{background:#e8a33d;color:#14100a;border-color:#e8a33d;font-weight:600;padding:10px 26px;font-size:17px}
#tr-pick .tr-go:hover,#tr-pick .tr-go.tr-at{background:#ffc063;outline:2px solid #fff}
#tr-pick .tr-note{min-height:18px;margin:10px 0 0;font-size:13px;color:#e8a33d}
`;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let picker = null;
function openPicker(api) {
  if (picker) return;
  if (!document.getElementById('tr-pick-css')) document.head.append(make('style', { id: 'tr-pick-css', textContent: CSS }));

  const cameFrom = document.activeElement;
  const title = make('h2', { id: 'tr-pick-title' }), sub = make('p'), note = make('div', { className: 'tr-note' });
  note.setAttribute('role', 'status');
  const go = make('button', { type: 'button', className: 'tr-go' });
  const voices = make('button', { type: 'button', className: 'tr-voices' }), voicesName = make('b'), voicesState = make('small');
  voices.append(voicesName, voicesState);

  const rows = LANGUAGES.map(lang => {
    const info = make('small');
    const button = make('button', { type: 'button', lang: lang.code }, make('b', { textContent: lang.name }), info);
    button.addEventListener('click', () => choose(lang.code));
    return { lang, button, info };
  });

  // Redraws every word and mark for the current language.
  function draw() {
    const now = currentLanguage(), words = WORDS[now] || WORDS.en, lang = LANGUAGES.find(l => l.code === now);
    title.textContent = words.title; sub.textContent = words.sub; go.textContent = words.close;
    for (const r of rows) {
      r.button.setAttribute('aria-pressed', String(r.lang.code === now));
      const starter = r.lang.text < 50 ? (WORDS[r.lang.code]?.starter || WORDS.en.starter) : '';
      r.info.textContent = starter || r.lang.english;
    }
    voices.style.visibility = lang?.voice ? 'visible' : 'hidden';
    voices.setAttribute('aria-pressed', String(voicesWanted()));
    voicesName.textContent = voicesWanted() ? '✓' : '✕';
    voicesState.textContent = words.voices;
  }
  async function choose(code) {
    try {
      restoring = false;
      const s = gameSettings();
      if (!s) throw new Error('the settings system was not found');
      await s.set('gameplay', 'language', code);       // the game switches live and saves the choice
      remember(KEY_CHOSEN, '1'); remember(KEY_LANGUAGE, code);
      note.textContent = '';
    } catch (e) {
      api.warn('could not change the language:', e?.message || e);
      note.textContent = 'The language could not be changed here. Use Settings > Interface > Language.';
    }
    draw();
  }
  function close() {
    remember(KEY_CHOSEN, '1');
    window.removeEventListener('keydown', keys, true);
    picker?.remove(); picker = null;
    if (cameFrom?.isConnected) cameFrom.focus?.();
  }
  // The game's menu keeps pulling the keyboard focus back to itself, so the picker remembers its own
  // position (class tr-at) instead of trusting document.activeElement.
  let cursor = null;
  function point(button) {
    cursor?.classList.remove('tr-at');
    cursor = button; button.classList.add('tr-at'); button.focus();
  }
  // Keys are caught before the game sees them, so choosing a language cannot also press a menu button.
  function keys(e) {
    const all = [...picker.querySelectorAll('button')].filter(b => b.style.visibility !== 'hidden');
    const at = all.indexOf(cursor);
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Tab: e.shiftKey ? -1 : 1 }[e.key];
    if (step) point(all[(at + step + all.length) % all.length]);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) (at < 0 ? go : cursor).click(); }
    else if (/^F\d+$/.test(e.key)) return;             // leave F-keys (screenshots, help) alone
    e.preventDefault(); e.stopImmediatePropagation();
  }

  voices.addEventListener('click', () => { remember(KEY_VOICES, voicesWanted() ? '0' : '1'); forgetVoiceClips(); draw(); });
  go.addEventListener('click', close);

  picker = make('div', { id: 'tr-pick' },
    make('div', { className: 'tr-box' }, title, sub, make('div', { className: 'tr-list' }, ...rows.map(r => r.button)), note,
      make('div', { className: 'tr-foot' }, voices, go)));
  picker.setAttribute('role', 'dialog'); picker.setAttribute('aria-modal', 'true'); picker.setAttribute('aria-labelledby', 'tr-pick-title');
  // The game also listens for the mouse on the page behind.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel']) picker.addEventListener(type, e => e.stopPropagation());
  picker.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && picker) point(b); }, true);
  picker.redraw = draw;
  document.body.append(picker);
  window.addEventListener('keydown', keys, true);
  draw();
  point((rows.find(r => r.lang.code === currentLanguage()) || rows[0]).button);
}

// -----------------------------------------------------------------------------
// 5. THE MAIN MENU
// The game rebuilds its menu now and then, so we watch the page and put the button back.
// The button copies the look of the Settings button and has no data-act, so the game's own
// click handler ignores it.
// -----------------------------------------------------------------------------
function installMenu(api) {
  let waiting = false, offered = false;
  function check() {
    waiting = false;
    const settings = document.querySelector('button.m-btn[data-act="settings"]');
    if (!settings || !document.body.classList.contains('menu-title')) return;
    const words = WORDS[currentLanguage()] || WORDS.en;
    let button = document.getElementById('tr-menu');
    if (!button || button.previousElementSibling !== settings) {
      button?.remove();
      button = settings.cloneNode(true);
      button.id = 'tr-menu'; button.removeAttribute('data-act');
      button.addEventListener('click', e => { e.stopPropagation(); openPicker(api); });
      settings.after(button);
    }
    // Number the menu again: Language comes after Settings, and every button below moves up by one.
    // The numbers are only decoration. This runs again after each rebuild and changes nothing when they are right.
    let n = parseInt(settings.querySelector('i')?.textContent, 10);
    for (let b = button; n && b; b = b.nextElementSibling) {
      const number = b.matches('button.m-btn') && b.querySelector('i');
      if (!number) continue;
      const text = String(++n).padStart(2, '0');
      if (number.textContent !== text) number.textContent = text;
    }
    const label = button.querySelector('span');
    if (label && label.textContent !== words.menu) label.textContent = words.menu;
    // First visit only: open the picker by itself.
    if (!offered && recall(KEY_CHOSEN) !== '1') { offered = true; openPicker(api); }
  }
  const soon = () => { if (!waiting) { waiting = true; setTimeout(check, 120); } };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  soon();

  // Fires for changes made in our picker and in the game's own Settings alike.
  let last = document.documentElement.lang;
  new MutationObserver(() => {
    if (document.documentElement.lang === last) return;
    last = document.documentElement.lang;
    if (!restoring) remember(KEY_LANGUAGE, currentLanguage());
    forgetVoiceClips().then(ok => { if (!ok) api.warn('voices change language after the game is restarted'); });
    picker?.redraw(); soon();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

export default function setup(api) {
  installVoices(api);
  installMenu(api);
  keepLanguage(api);
  api.log('ready');
}
