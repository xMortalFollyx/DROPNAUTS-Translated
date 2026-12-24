# For the developers of DROPNAUTS

This file explains how to move this mod into the game. It is written to be read by a person or pasted into an LLM together with the files it names.

Checked against game build `0.1.0+20261223.0142.2f8a060a`.

## The files

| Path | What it is |
|---|---|
| `dev/rows/<lang>.json` | **Start here.** The translations in the shape of your own locale chunks |
| `i18n/<lang>.json` | The same translations in mod format, with notes and section headings |
| `voice/<lang>/<set>/<line>.mp3` | Voice clips. `<set>` is `m1`, `m2`, `f1`, `f2` or `radio`; `<line>` is your own file name |
| `main.js` | The language menu and the voice switch, with comments throughout |
| `COVERAGE.md` | What is translated and what is not |
| `CREDITS.md` | Voice licences. Read this before shipping any clip |

## 1. Text

`dev/rows/<lang>.json` holds rows like yours:

```json
{"rows": {
  "n.menus.continue": ["<hash of the English text>", "Kontynuuj"],
  "d01.a17.free":     ["<hash>", {"one": "...", "few": "...", "many": "...", "other": "..."}]
}}
```

- The first value is your 8-character hash of the English source, copied from the build named above. If the English has changed since, your loader falls back to English, as it does now.
- **de, es, fr, pt-BR, ru, zh-Hans:** the file holds only the rows your own translation lacks. Merge them in.
- **tr, pl, cs:** new languages, 13,738 rows each. Merge them as new locale chunks and register the language.
- Plural forms follow `Intl.PluralRules`: Turkish `one, other`; Polish and Czech `one, few, many, other`.
- `set.gameplay.language.desc` is left out, because the mod's version of it talks about the mod.

## 2. Voices

Clips are mono MP3 at 32 kbps. They were set to about the same loudness as your originals, and the radio clips are clean, because your engine adds the radio effect.

There are four speakers per language, not eight. Map them like this:

`m1, m3 -> m1` · `m2, m4 -> m2` · `f1, f3 -> f1` · `f2, f4 -> f2` · `radio -> radio`

In the game this needs one change: when the voice loader builds the address of a clip, look in `voice/<language>/` first and fall back to the English file. When the language changes, forget the decoded voice clips so they load again. `main.js` section 3 does exactly this from the outside.

The words each clip says are the `bark.*` rows, so subtitles and speech match.

## 3. The language menu

`main.js` sections 4 and 5. If you build your own, the picker's words in ten languages are in the `WORDS` table.

## 4. A problem we found in the game

**A language added by a mod is lost at every start.** The saved language is checked before the mods' `i18n` files are registered. A language only a mod adds is unknown at that moment, so the game changes the setting to English and saves it. Starting a new campaign does the same, because it reloads the page.

To repeat it: add a language with a mod that has no script, choose it in Settings, restart.

Suggested fix: check the saved language after mods have registered theirs, or do not save the fallback. `keepLanguage()` in `main.js` works around it.

## 5. Rules used for the translations (useful as an LLM prompt)

- Keep every `{placeholder}`, HTML tag, `<b>` and key name exactly as it is.
- Do not translate: DROPNAUTS, Dropnaut(s), Kestrel, Bulwark, FOB, HUD, CR, CAS, ROE, LZ, LMB, RMB, MMB.
- Buttons and `bw.*` tile labels must be short. `fob.build.*.name` holds the full name of the same building.
- The same English word can need different translations. "Credits" is money in `p.shell.res_credits` and the credits screen in `n.menus.credits`; "Mine" is a landmine in `bw.landmine` and a mine site in `pg.icon.mine`; "Recruit" is a rank in `difficulty.preset.recruit.label` and an action in `p.rdesk.recruit`. Always read the key.
- Where a name is inserted into a sentence, the wording avoids case endings, for example `Kamera: {name}`, because names cannot be declined.

| English | Turkish | Polish | Czech |
|---|---|---|---|
| Supply | ikmal | zaopatrzenie | zásoby |
| campaign | sefer | kampania | kampaň |
| Megaship | mega gemi | megastatek | megaloď |
| Governor | vali | gubernator | guvernér |
| outpost | karakol | placówka | základna |
| drop | atlayış, iniş | zrzut, desant | výsadek |
| site | alan | miejsce | lokalita |
| the Frontier, the Reach | Uzam | Rubież | Pohraničí |
| Feed | Akış | Kanał | Přehled |
| Reavers | Yağmacılar | Łupieżcy | Nájezdníci |

## 6. Limits

All text is machine-made and unreviewed. Please have a native speaker read it before you call a language finished. No one has listened to all the clips.
