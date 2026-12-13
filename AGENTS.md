# AGENTS.md

Rules for every AI agent working in this repository. Read this file before making changes and follow it for the whole session.

## Guides

- **UI:** follow the Taste Skill guide: https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md
- **Text** (interface copy, README, changelog, catalog summaries): follow the Humanizer guide: https://github.com/blader/humanizer/blob/main/SKILL.md

## Catalog

- Only productions made to be listened to and performed by actors join the catalog: radio plays, story records, stories told by an actor. Channels that mass-upload recordings of unclear origin don't.
- No AI-generated voices are allowed in the catalog, not even for a single character, narration segment or voice effect inside an otherwise human-acted production. All audio—voices, narration and music—must be performed and created by people. Remove any recording that uses AI-generated voices (along with its collection references and any story left without recordings). Covers and pictures of a story or recording can be anything, AI-made images included.
- Every recording is spoken in Romanian. Romanian translations of foreign works are welcome.
- Every story must suit children up to 14. A recording's `age` means "from N years" and is at most 14; a work that really needs an older listener doesn't join the catalog. Leave out, or remove when found, anything built on sexual or intimate themes, adultery, suicide, murder as the core of the plot, horror, drinking, crude humour or swearing, and productions made for adults even when harmless. Classic fairy tales, myths, legends with battles and adventure novels are fine; give darker ones an honest `age`.
- Ages are usually estimates, so never remove or keep a recording on an estimate alone. Base `age` and every removal on evidence: what the source says (a stated age, a children's programme or category), what a reliable reference says about the work (Wikipedia, the publisher, the school year where it's studied) and what actually happens in it.
- No deeply religious stories: nothing whose subject is a faith, such as Bible stories, the life or miracles of Jesus, the Nativity, lives of saints, or legends that explain a feast through faith, whatever the religion. Folk tales where God, Saint Peter or the devil appear as characters, and Christmas stories about Santa, gifts or winter, are fine. No deeply education documentaries, talking about a personality or celebrity or about a country.
- Every recording must be at least 3 minutes (180 seconds) long.
- A source needs at least 5 recordings. One with fewer is removed completely (its recordings, its stories when they have no other recording, its collections and its entry in `sources.json`), and so is one that drops below 5 after a clean-up.
- A source can be rejected as a whole, not only when it drops below 5 recordings: low quality, AI voices, unclear origin or productions that don't fit the catalog are enough. Remove all of it—its recordings, its stories when they have no other recording, its collections and its entry in `sources.json`—and log the source itself in `catalog/rejected.json` with its `id`, `name`, `url`, a clear `reason` (for example “calitate scăzută” or “voci AI”) and `date`. A source logged there is never added again, and neither are its stories or recordings.
- Every source, story, or recording that is removed or rejected during verification is logged in `catalog/rejected.json` (`sources`, `stories`, `recordings`) with its identifiers/links and a clear `reason` (and `date`) so it is never added again. Before adding any new source, story, or recording, check `catalog/rejected.json` and skip anything listed there. Entries in this file do not get a changelog note or an item in “Noutăți”. If the same change removes something from the published catalog, the changelog still records that removal.
- A story with several authors lists them: `"author": ["X Y", "Z Y"]`, so each gets a page of their own; never one text with “și” or commas.
- One person has one spelling everywhere: Romanian diacritics with ș and ț, the spelling used on Wikipedia or on the record sleeve, no ALL CAPS. Each `cast` and `narrator` entry is one real name; split “X și Y” into two entries, drop “și alții”/“and others”, and move a role written into the name (“Gina Cazan - Vrăjitoarea”) into `role`. Before adding a name, search the catalog for the same person under another spelling.
- Before adding a story, search the catalog for the same tale under another title (“Spiridușii” and “Darul spiridușilor”, a translated title, a folk tale credited to a collector). The same tale gets one story with several recordings.
- Check every link before it goes in (the archive.org metadata API, YouTube oEmbed or the page itself): it has to open and play the recording it claims to be, inside Povesteca's player. Test it the way the app asks for it: a YouTube video whose oEmbed answers 401 doesn't allow embedding; an audio file must answer with audio when the request carries the app's address as `Referer` (some sites, like LaTimp's CDN, refuse other sites and must not be used, and the app doesn't get around that); an HLS stream also needs CORS on the playlist and its segments.
- The same production found on another platform is welcome: add it as another link of the existing recording, never as a new recording. The player moves to the next link by itself when one stops working. Do not make Internet Archive the preferred or default source: uploads on Internet Archive are often amateur transfers, whereas direct audio sources (`audio`) and YouTube channels usually carry studio recordings. Order `links` with direct `audio` first, then `youtube`, then `archive` last as a fallback (and external `link` after that).
- When a recording contains more than one story (a compilation, anthology, double feature or multi-story record side), split it into separate stories and recordings—one per story—sharing the same link(s) with verified `start` and `end` timestamps (and each story's own `duration`), so the player starts automatically where each story begins and stops where it ends. Never invent timestamps: verify every boundary from the audio or a reliable chapter list.
- Conversely, when a single story or production is split across several files, episodes or videos (Part 1, Part 2, chapters of the same book/production), enter it as one recording using `parts` (`[{ title, duration, links }]`, plus optional `start`/`end` per part) instead of separate stories or separate recordings. Set the recording's `duration` to the exact sum of its parts' durations, and omit top-level `links`. Only genuinely distinct stories or sequels (such as anthology episodes or a separate second book) stay separate stories in a `series` collection.
- Every new story added to the catalog must have a short plot summary in both Romanian and English (`summary.ro` and `summary.en`), never left empty and never guessed from the title. Look up the plot in reliable references online first; if none exist, open and listen to (or transcribe) the recording's actual audio to summarize what happens in it.
- Fill in the metadata of every story and recording you add, not only the required fields: summary (Romanian and English), genre, themes, characters, origin and year for the story; kind, voices, sound effects, music, moods, age, credits and year for the recording. Work from the source's description, the recording itself, search the internet and reliable references.
- A character (`characters`) is a name or a clear label of at least three letters, never a one- or two-letter word: write “Litera A” or “Dragonul Ou” instead of “A” or “Ou”.
- `duration`, `start` and `end` are in seconds. `quality` (1–5) says how rich the production is (cast, music, direction), not how popular it is; it only feeds the “Recomandate” order. `"cover": false` marks a recording with no cover at the source, so the app draws an automatically generated cover instead of archive.org's black waveform. If at least 5 recordings share the same cover image, set `"cover": false` on all of them so each story gets an automatically generated cover instead of repeating the same picture. The allowed values of `kind`, `voices`, `sfx`, `music`, `moods` and `genre` are in `scripts/check-catalog.js`. An archive.org file name and duration are at `https://archive.org/metadata/IDENTIFIER` (field `length`).
- Never invent data. Facts (duration, years, director, cast, other credits) come only from the source or a reliable reference; what you can't find stays empty (except story summaries, which must always be obtained from reliable references or from the audio itself). Judgements you make from listening or from the description (kind, voices, sound effects, music, moods, age) go in `estimated`, so the page marks them with “≈”.
- Every recording carries two internal `YYYY-MM-DD` dates (stripped from the browser build by `vite.config.js`): `addedAt` (when it joined the catalog) and `audioVerified` (when its real audio was last verified for eligibility and extra metadata).

## People and books

- For every story added to the catalog—along with its author and every credited person (cast, narrators, directors, adaptors, composers)—check and add links whenever they exist:
  - **Wikipedia** for the story, the author and every credited person: the Romanian article for Romanians and Romanian stories, the English one for everyone else, falling back to the other language when missing.
  - **Goodreads** for the story (book or work page) and for the author.
- For every new person added to the catalog (authors, cast, narrators, directors, adaptors, composers), actively try to find and add a photo. A photo can come from anywhere on the internet, as long as its license allows reuse with credit in a non-commercial project: public domain (including Public Domain Mark), CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA, Wikimedia Commons `Attribution`, GNU Free Documentation License, Free Art License, Open Government Licence, or another clearly free license that allows reuse with credit in a non-commercial project (never `ND`, fair use or all-rights-reserved). The person's page ends with the photo's author, license and a clickable link to its source.
- Workflow: run `node scripts/wiki.js` after adding stories or credits; it fills `catalog/wiki.json` from Wikidata/Wikimedia Commons and merges curated additions from `catalog/wiki-manual.json`. Whenever Wikidata misses a story, person, Goodreads link or photo (translated titles, disambiguations, missing Goodreads IDs, or photos found on Wikimedia Commons, Openverse, Flickr CC or other open archives), verify the link and add it to `catalog/wiki-manual.json`, then re-run `node scripts/wiki.js`.
- Only add what is certainly that person, that photo or that book: the occupation and era fit the role, people in the credits are Romanian (except international composers/adaptors), and a book has the same author and title. When unsure, leave it out. A name the script matched to the wrong person goes in `wrong` in `catalog/wiki-manual.json` (or `WRONG` in `scripts/wiki.js`).

## Sources and privacy

- Nothing is downloaded or stored from any source. Recordings and videos stay where they are published and play through the platforms' own players. Large covers (Discogs, Libsyn, CloudFront, eteatru, SRR, Radio Moldova, Radio Târgu Mureș, MiniPovești, Poveștile Cristinei) pass through `wsrv.nl` only to be resized; YouTube and Internet Archive covers and people's portraits come directly from their source. Povesteca stores no copy, and the README says what that request contains.
- The YouTube player stays visible on the page, and the app doesn't get around YouTube stopping playback when the phone screen locks.
- No accounts, cookies or ads. Analytics are limited to Vercel Web Analytics (cookieless, aggregated, no personal identifiers).

## Interface

- A parent should understand every filter, label and button without an explanation. If a term needs one, first ask whether it needs to exist at all.
- Romanian text uses ș and ț with a comma below, not ş and ţ with a cedilla. Any new font must have ă, â, î, ș and ț.
- Check every visible change in the browser (`npm run dev`) before you commit it: every theme, a 320 px phone and a desktop, Romanian and English, light and dark, with the player open. Nothing scrolls sideways, tap targets are at least 44 px and everything works from the keyboard.
- Every UX or UI change (a new control, page, label, layout or style) is checked and fixed in all the themes. The themes in `src/themes.css` move things around, not only the colours (the menu sits at the bottom in one, in a left column in another; shelves become lists, grids or trails), so a change that looks right in one theme can break in another.

## Git

- Commit and push every change directly to `main` by default, unless explicitly told otherwise. No branches, pull requests or similar unless explicitly asked.
- “Push to main” means the release workflow below, including its versioning exceptions, without asking. Run `npm run check` and `npm run build`, then commit and push.
- Other people and agents may work in the same folder at the same time. Never delete, overwrite or revert uncommitted files or changes you didn't make. Commit only your own files and tell the user what else you found.
- Never commit `.env` files, tokens (Upstash or any other) or personal data, and never run anything against the production ratings database.

## Versioning

The project uses [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`. The current version is the `version` field in `package.json`.

Pick the bump from the largest change in the push.

## Every change that reaches `main`

Small or medium changes to `README.md`, updates to `catalog/rejected.json`, and documentation for that register do not need a changelog entry or a version bump when those are the only changes.

For other changes committed and pushed to `main`:

1. **Bump the version** with `npm version <major|minor|patch> --no-git-tag-version`, so `package.json` and `package-lock.json` change together.
2. **Update both changelogs**: `CHANGELOG.md` (Romanian) and `CHANGELOG.en.md` (English). Add a section for the new version at the top of each, with the same version and date:

   ```markdown
   ## [1.2.0] - 2026-11-22

   ### Added
   - Short explanation of the new thing, from the listener's point of view.

   ### Changed
   - ...

   ### Fixed
   - ...

   ### Removed
   - ...
   ```

   Use only the headings you need, and keep them in English in both files; the app shows them translated. Keep each line short and say what changed for the listener, not which files moved.
   When a release adds stories to the catalog, start that bullet with `**Povești noi:**` in `CHANGELOG.md` and `**New stories:**` in `CHANGELOG.en.md`. When a release removes stories or recordings from the catalog, start that bullet with `**Povești scoase:**` and `**Removed stories:**`. The app's “Noutăți” dialog marks each such release with its own badge.
3. **Commit** the version bump and both changelogs together with the change (or as the last commit before the push).

`npm run check` (also part of `npm run build`) fails when `package.json`, `package-lock.json` and the two changelogs don't agree on the version.

Don't create git tags or GitHub releases. If a version shipped with a mistake, fix it in a new patch version.

## General

- When there are several good ways forward, ask before you pick one.
- Use subagents when they make the work faster or more thorough.
- Search online for the current documentation of Vite, Preact, the YouTube player, Vercel and anything else you rely on, instead of working from memory.
- `README.md` and this file are public. No deploy steps, accounts, tokens, private host names or personal data in them (the public app link at the top of the README stays); notes meant only for the owner go to the owner in chat.
- Every piece of interface text exists in Romanian and English (`src/i18n.js`), and so does every changelog line. Story titles, names and catalog data stay in Romanian.
- Run `npm run build` before you commit.
- Report what you actually did. If something was skipped, failed or wasn't tested, say so.
