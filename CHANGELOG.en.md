# Changelog

Every change to Povesteca, newest first. The app shows the same list under “What's new” in the page footer. The Romanian version is [CHANGELOG.md](CHANGELOG.md).

## [1.57.2] - 2026-12-19

### Changed
- On first open, the home page shows its title, search and buttons right away, with placeholders for the stories until the catalog arrives.
- In the Embroidery, Shadow play and Valve radio themes, the scene behind the page starts once the stories are on screen, so it doesn't hold them up.
- On 120 or 144 Hz screens, the scene behind the page draws every other frame, so the phone uses less battery.

### Fixed
- In the Embroidery theme, the motifs you sewed no longer disappear when the screen changes size, for example when the phone hides its address bar or turns sideways.

## [1.57.1] - 2026-12-19

### Changed
- The server now runs in Frankfurt, closer to you, and listener ratings are read from there too, so pages open faster.

## [1.57.0] - 2026-12-19

### Changed
- On first open, the catalog has another fifth less to download: the links to the sources' pages now come with the story's details.
- Story and recording pages show up sooner, and “Similar stories” are picked once the page is already on screen.
- On a source page, “Show more” responds faster.
- The Jelly theme no longer downloads fonts it doesn't use, and themes with their own title font download less.
- The server answers the first request after a quiet spell faster, and pages and listener ratings come from the cache more often.

### Fixed
- A few wrong story or person addresses gave a server error instead of the “This page doesn't exist” page.
- A story split into several YouTube videos can no longer skip a part.

## [1.56.1] - 2026-12-19

### Fixed
- The Sources page opens again. It had been blank since version 1.54.0.

## [1.56.0] - 2026-12-19

### Changed
- The catalog is a quarter smaller to download on first open, so stories show up sooner, especially on phones.
- A page opened from a link (a story, a person, Browse) downloads its code together with the catalog, not after it.
- People pages and “My stuff” no longer download the summaries and the search index, which they don't use.
- Search gets ready sooner, and the page stalls less while it sets up.
- In Browse, changing the order or the filters responds faster, especially on long lists.
- Good night and What's new open and close faster, and play buttons and Settings do less work on every tap.
- The themes with 3D scenes (Embroidery, Shadow play, Valve radio) pause their animation while the Good night screen is open, to save battery.

### Fixed
- Fonts and the files fetched ahead for a story are no longer downloaded twice.
- When a story is paused, or after a YouTube story ends, the app no longer saves the same position over and over while the page stays open.
- Rarely, a page kept its loading cards until your next tap. It now updates right away.
- The Shadow play theme no longer holds on to memory after you pick another theme.

## [1.55.1] - 2026-12-14

### Changed
- Moved the Cast / YouTube Music button in the player bar directly to the left of the playback speed (`1×`) control on both phones and desktops.

## [1.55.0] - 2026-12-14

### Added
- First external GitHub pull request from a contributor (`@radu-mereuta`, PR #1), adapted to the current codebase:
  - A Cast button in the player and Good night mode to play stories on Google Nest or Chromecast speakers while keeping your phone or computer as the remote (pause, 15 and 30 second skips, volume, sleep timer, multi-part playback, and handback to the phone where you left off). YouTube-only stories open in YouTube Music instead.
  - A Docker and Nginx self-hosting setup (`selfhost/`) for running Povesteca on a home server or NAS.

### Fixed
- From the same PR (`@radu-mereuta`, PR #1): the note under the player for YouTube stories showed Romanian text in the English interface.

## [1.54.3] - 2026-12-13

### Fixed
- Author, actor, and director portraits from Wikimedia load again across both people pages and cast lists.

## [1.54.2] - 2026-12-13

### Changed
- Replaced Browse's “Age range” buttons with a visual range slider where the upper age from Settings is already pinned on the bar and the minimum age slides from 3 up to that limit.

### Fixed
- Switching to another story (including via “Surprise me!”) no longer keeps showing the previous cover while the new image loads.

## [1.54.1] - 2026-12-13

### Changed
- Replaced Browse's “Minimum age” filter with an “Age range” filter that uses the upper limit from Settings and highlights the selected range.

### Fixed
- Turning off “Hide YouTube” while playing a non-YouTube audio source no longer opens the small YouTube video frame.

## [1.54.0] - 2026-12-13

### Changed
- Faster startup and page loads: each route now loads only its own code, fonts and the main catalogue start downloading in parallel with the app, and the saved theme is styled before first paint.
- Opening a story, recording, or collection directly now fetches only a small matching shard (~28 KB) instead of the entire catalogue's full texts and credits.
- Search indexing in Browse now runs in a background worker without blocking the screen, returns matches almost instantly, and filters long author, character, and topic lists faster.
- Audio playback, page transitions, listener ratings, and the animated backdrop scenes (Ie, Shadow Theatre, Old Radio) use less CPU and battery on phones.

## [1.53.2] - 2026-12-13

### Changed
- Automated tests now cover all logic, store, catalog, and API modules with an enforced 80% minimum threshold for lines, branches, and functions.

### Fixed
- Fully isolated API, data, and page handler tests from Vercel and production environment variables.

## [1.53.1] - 2026-12-13

### Fixed
- Isolated the rating unit tests from production environment variables during Vercel builds.

## [1.53.0] - 2026-12-13

### Added
- Minimum age filter in Browse, making it easier to find stories for older children.
- New Settings toggle (“Hide YouTube”): hides YouTube-only stories so everything plays with the screen locked, while keeping non-YouTube sources on multi-link recordings.
- Topic filter in Browse; clicking a topic tag on a story page now filters directly by that topic.
- “Similar stories” shelf on story and recording pages.
- Installable web app support (PWA) and an RSS feed (`/feed.xml`) of the latest additions.

### Changed
- Faster startup: the main catalogue is compacted and loads without blocking the page, and each theme's styles load only when selected.
- Shared links now carry per-page previews and structured metadata for stories, recordings, people, sources, and collections, and the sitemap now lists every author, actor, and crew member.

### Fixed
- Added the missing type (`disc` or `series`) to 16 collections and updated the catalogue counts.

## [1.52.1] - 2026-12-13

### Changed
- On phones, the maximum age buttons in Settings now appear in 2 rows of 6 instead of 3 rows.

## [1.52.0] - 2026-12-13

### Added
- Multi-part recording support: productions split across several files or videos now list every part on the recording page, play continuously from one part to the next, offer a part picker and prev/next controls in the player and Good night mode, and remember both the part and timestamp where you left off.
- In Good night mode, “End of part” stops playback when the current part finishes and saves your spot at the start of the next part.

### Changed
- Consolidated 48 multi-part productions (including *Povestea lui Harap-Alb* by Teatrul „Puck”, *Un colind de Crăciun*, *Zâna Zorilor*, *Tulnicele Iancului*, *Aventurile lui Tom Sawyer*, *Winnie Ursulețul*, *Ninigra și Aligru*, *Andilandi*, and *Călătoria lui Vlad în celălalt tărâm*) into single unified recordings, while keeping standalone anthology episodes and sequels separate.

## [1.51.0] - 2026-12-13

### Added
- **New stories:** 250 new stories and 313 new recordings from the catalogue's existing sources, including adventure novels and radio plays for ages 11–14 (such as *Omul cu masca de fier*, *Războiul lumilor*, *Omul invizibil*, *Un dac la Roma*, *Un yankeu la curtea regelui Arthur*, *Bătrânul și marea*, *Neamul Șoimăreștilor*, *Winnie Ursulețul*, and *Călătoria lui Orfeu*), along with 20 new collections and series.

### Changed
- Raised the catalogue's age ceiling from 10 to 14, updated the Settings and first-visit age pickers to cover ages 3 to 14, and updated the About page.
- Added 340 alternative playback links (direct audio, YouTube, and Internet Archive) to existing recordings, updated age estimates where audio review found a higher suitable age, and added Wikipedia links, Goodreads links, and freely licensed portraits for new authors, cast, directors, and books.

## [1.50.2] - 2026-12-06

### Fixed
- Fixed broken or wrong “Open source” links for the Culturalia open archive and eight collections (Culturalia, eTeatru, Radio România Archive, and Itsy Bitsy).

## [1.50.1] - 2026-12-06

### Fixed
- If the ratings service hits an internal error, the app now reports that voting is temporarily unavailable instead of showing every recording with no votes.

## [1.50.0] - 2026-12-06

### Added
- **New stories:** one new story (*Cele douăsprezece luni ale anului*) and two new 2026 radio plays from eTeatru (including the new *Privighetoarea* production directed by Gavriil Pinte).

## [1.49.1] - 2026-12-06

### Changed
- On phones, play/pause and `-15s` / `+30s` now sit centered, playback speed (`1×`) aligns to the left edge, and Surprise me and Good night align to the right edge.

## [1.49.0] - 2026-12-06

### Added
- Volume control in the player on computers: works for all stories (including YouTube), remembers your level, and fades out with the sleep timer.

### Changed
- On phones, playback speed (`1×`) moved left of `-15s` and Good night moved right of Surprise me, giving the story title more room.

## [1.48.0] - 2026-12-06

### Added
- **New stories:** 43 stories and 81 recordings added from Digitized Electrecord Discs, Maia Martin Library, Povești Audio Vinil, Arhiva Teatru Radiofonic, Teatru Radiofonic, Teatru pe Vinil, and Ady Magdici (including *Cosette*, *Ninigra și Aligru*, *Căpitanul D’Artagnan*, *Iarna pe uliță*, *Magazinul cu jucării*, and *Sciții și Darius împărat*).

### Changed
- Added 74 alternative playback links (YouTube and Internet Archive) across 68 existing catalog recordings, merged 4 duplicate recordings, and enriched author, director, and cast pages with verified links and portraits.

## [1.47.6] - 2026-12-04

### Fixed
- Playback messages and buttons sit on one row on desktop. The button to open the source takes up less space on phones.

## [1.47.5] - 2026-12-04

### Fixed
- When a recording won't play, the player suggests trying again later or picking another story.

## [1.47.4] - 2026-12-02

### Changed
- On the About page, the number of changes the project has gone through is now a link that opens “What's new”.

## [1.47.3] - 2026-12-02

### Removed
- **Removed stories:** 106 recordings and 78 stories left with no recording. The Teatrul Arlechino Brașov, Teatrul din Podul Meu, Teatrul de Animație „Piticot” Arad and Povești Tony Wolf (Silviu Popaescu) sources were removed completely; Teatrul Ariel lost “Habarnam și Știetot”, “Bunica și Cățelușul Șchiop” and “Poveștile adevărate ale lui Și - Terra”, and Teatrul Colibri lost “Povestea Scufiței Roșii”.

## [1.47.2] - 2026-12-02

### Changed
- The character list in Browse no longer shows one- or two-letter names, which took up space without helping find a story.

## [1.47.1] - 2026-12-02

### Changed
- In Browse’s filters, each name now ends with just the number of stories or recordings, without “stories” or “recordings”, so the lists take less space.

## [1.47.0] - 2026-12-02

### Changed
- Itsy Bitsy FM’s “Povești românești” podcast stories now have their own collection in the Itsy Bitsy source, and the channel and podcast share one source page.
- In Browse, the random sort shuffles stories and recordings separately, and the filter for records and series is now called “Collection”.
- Musical tales now use the “Story” genre and the production types that fit them, so “Musical story” no longer appears in the filters.

### Fixed
- The name lists in Browse’s filters no longer make the page longer, open upwards when there is no room below, and keep the list open when its scrollbar is used.

## [1.46.0] - 2026-12-02

### Added
- **New stories:** 352 stories and 451 recordings from five Romanian children’s podcasts — *Cufărul cu povești* (Alina Iga), *Povești din căsuța bunicilor* (Mariana Lucinschi), *Povești Pentru Suflet* (Adrian Nache), *Biblioteca Magică* (Andreea Tincaba), and *Povești Tony Wolf* (Silviu Popaescu).

## [1.45.0] - 2026-12-02

### Added
- **New stories:** 23 stories and 89 recordings from Internet Archive collections (classic radio drama and narrated tales, including works by Mihai Tican Rumano, Victor Ion Popa, and Nicolae Coban), along with 33 backup audio links added to existing recordings.

## [1.44.0] - 2026-12-02

### Added
- **New stories:** 37 stories and 44 recordings from Radio România’s “A fost odată ca niciodată” Culturalia series (read by Ion Caramitru, Mariana Mihuț, and Victor Rebengiuc), Ion Finteșteanu’s 1966 reading of “The Frog and the Ox”, and 5 stories from Leon Magdan’s “Povești românești” series on Itsy Bitsy FM, plus the “A fost odată ca niciodată” collection and 6 direct audio links added to existing recordings.

## [1.43.0] - 2026-12-01

### Added
- **New stories:** 118 stories and 162 recordings from five official Romanian theatre channels (Teatrul din Podul Meu, Teatrul „Stela Popescu” București, Teatrul „Ariel” Târgu Mureș, Teatrul Mic București, and Teatrul de Animație „Piticot” Arad), together with four new series collections (“Around the World in 80 Stories”, “Pippi Longstocking”, “Din lumea celor care nu cuvântă”, and “Recreația mare”), Romanian and English summaries, and Wikipedia and Goodreads links for authors and actors.

## [1.42.0] - 2026-12-01

### Added
- **New stories:** added 1,732 stories and 1,795 recordings from Radio România's open “Noapte bună, copii!” archive on Culturalia (1959–2004) with Romanian and English plot summaries, credits, and direct audio streaming, plus 13 Culturalia direct audio links added to existing recordings and new Wikipedia and Goodreads entries for authors and performers.

## [1.41.10] - 2026-11-28

### Changed
- The site now counts visits anonymously, without cookies, so we know how many people listen to the stories.

## [1.41.9] - 2026-11-27

### Changed
- The 10 recordings in the “Povești ascultătoare” (Damian Victor Oancea) collection now use automatically generated covers instead of repeating the same podcast image.

## [1.41.8] - 2026-11-27

### Changed
- The catalogue now requires every recording to be at least 3 minutes long, a rule also shown on the “About” page.

### Removed
- **Removed stories:** removed all 88 recordings under 3 minutes, along with the 74 stories left with no other recording and 3 emptied collections (including “Cutiuța cu povești” Vol. 1 and the Leo Tolstoy four-stories record).

## [1.41.7] - 2026-11-27

### Changed
- Updated `AGENTS.md` and the catalog check so every new story must include a short Romanian and English summary taken from online references or the recording's audio.

## [1.41.6] - 2026-11-27

### Added
- Added Romanian and English summaries, themes, and characters for the 14 stories in the catalogue that did not yet have a description (Petre Crăciun stories from the State Jewish Theatre and winter readings from the Baia Mare Municipal Theatre).

### Changed
- Updated and corrected summaries, characters, and themes for 79 catalogue stories after checking the actual recordings, replacing generic production notes or inaccurate details.

## [1.41.5] - 2026-11-27

### Changed
- Updated the project guidelines in `AGENTS.md` to require automatically generated covers when at least 5 recordings share the same image, and to commit and push directly to `main` by default.

## [1.41.4] - 2026-11-27

### Changed
- The 5 Electrecord vinyl recordings that shared the same cover image now use automatically generated covers for each title.

## [1.41.3] - 2026-11-27

### Changed
- Recordings from Arhiva Radio România, Radio Moldova, and eTeatru that shared the same image across more than 5 stories now use automatically generated covers for each title.

## [1.41.2] - 2026-11-27

### Changed
- Updated the app's canonical domain to povesteca.top.

## [1.41.1] - 2026-11-27

### Changed
- Cleaned up the wording on the “About the project” page, removing dashes and bold list labels.

## [1.41.0] - 2026-11-27

### Added
- New “About the project” page covering the catalogue rules, how the project is built and checked, what you can do in the app, what data is kept, and contact/feedback at the end.

### Changed
- Replaced the contact link in the footer with “About the project”, and removed the short rules section at the bottom of the Sources page.

## [1.40.2] - 2026-11-27

### Fixed
- Restored “Cavalerul jucăriilor” under “Spărgătorul de nuci” and fixed music, sound effects, and Wikipedia/Goodreads links on several recordings and authors.

## [1.40.1] - 2026-11-27

### Fixed
- Ora Magică stories now use generated covers for each title.

## [1.40.0] - 2026-11-27

### Added
- On the first visit, a prompt asks you to pick the child's maximum age, with a short explanation and the count of stories and recordings hidden for that age.

## [1.39.0] - 2026-11-27

### Added
- **New stories:** 20 additional classic fairy tales from the “Ora Magică” podcast (Brothers Grimm, Hans Christian Andersen, and Ion Creangă), with direct audio playback and YouTube backup links.

### Fixed
- Filled in and corrected audio-verified metadata (sound effects, music, production quality, cast credits, and playback boundaries) across YouTube recordings in the catalog.

## [1.38.0] - 2026-11-26

### Added
- Seven classic tales now also have a reading by Sonia from the “Ora Magică” podcast, including “Cei trei purceluși” and “Punguța cu doi bani”.

## [1.37.1] - 2026-11-26

### Changed
- Recorded why five reviewed sources were left out of the catalog.

## [1.37.0] - 2026-11-26

### Added
- **New stories:** 26 therapeutic stories, fables, and classic fairy tales from the HiKiddo channel (including works by Ion Creangă, Hans Christian Andersen, Brothers Grimm, Aesop, Anton Pann, George Topîrceanu, Mihai Eminescu, and Gabriela Chirobocia).

## [1.36.0] - 2026-11-26

### Added
- **New stories:** newly verified recordings and tales from Clopoțelul Magic, Poveștile de vineri seara (Radio România Actualități), Poveștile Cristinei, MiniPovești, Povești cu Nekta, and Sidonia Drăgușanu.

### Changed
- Merged duplicate Clopoțelul Magic recordings into single entries with fallback links, preferring direct audio first.
- Filled in verified story and artist details (casts, durations, age ratings, Wikipedia, Goodreads, and portraits) and added missing origin and theme labels.

### Fixed
- Fixed Romanian diacritics, consistent author and actor spellings, release years, exact playback boundaries on multi-story recordings, and age ratings.

### Removed
- **Removed stories:** the „Povești de adormit copiii” (Viorel Ionescu) channel and recordings using AI voices or unsuitable for children up to 10.

## [1.35.0] - 2026-11-26

### Added
- **New stories:** Two stories from the Radio Moldova archive on Zuper, “Creioanele colorate” and “Bunelul, iepurele și lupul”.

## [1.34.0] - 2026-11-26

### Added
- **New stories:** “Broscoiul cel isteț” and “Lupul și purcelușul”, plus eight other recordings from Clopoțelul Magic, including audio plays of “Motanul încălțat” and “Sarea în bucate” directed by Liviu Smântânică.

### Fixed
- Long titles and names fit inside cards on narrow screens.

## [1.33.2] - 2026-11-26

### Fixed
- Sanda Socoliuc and Vasile Socoliuc show as two people, each with a page of their own, not as “Sanda” and “Vasile Socoliuc”. The same for Simona Vasiliu and Dan Vasiliu.

## [1.33.1] - 2026-11-26

### Fixed
- On phones, the “What's new” title no longer breaks inside a word, and the number of changes no longer runs out of the window.

## [1.33.0] - 2026-11-26

### Added
- **New stories:** 21 stories and 32 recordings from the Radio Romania and Radio Moldova archives and MiniPovești.

### Changed
- 10 recordings have a second way to play the same production.

### Removed
- **Removed stories:** “Oița cea lacomă” was removed because drinking drives the plot.

## [1.32.7] - 2026-11-25

### Changed
- The home page says more clearly what you'll find: quality audio stories, radio plays and other stories performed by actors, with direction, music or sound effects.

## [1.32.6] - 2026-11-25

### Changed
- The player's shuffle button gets the same soft background as “Surprise me!”.

## [1.32.5] - 2026-11-25

### Changed
- Settings: the “All” button is gone; 10 is chosen by default and shows every story. The ages 3 … 10 sit on one line, on phones too.
- “Surprise me!” sits at the end of the menu, next to Settings, with a soft background so it stands apart.
- Recordings without a cover each get their own drawing, even when they belong to the same story.
- Teatrul Gong: the 67 “Povești șoptite” recordings that repeated the same picture now each get their own drawing.

### Fixed
- A recording's source buttons keep their icon on the first line when the name takes two lines.
- On a record's page, the icon before the source stays on the first line.
- On phones, theme names in Settings take two lines at most.

## [1.32.4] - 2026-11-25

### Fixed
- On a recording page, “Where to find it” lines up with the first source, and on phones each source keeps its “open outside” button on the same line.

## [1.32.3] - 2026-11-25

### Changed
- Settings: the language sits on one line, and the ages (All, 3 … 10) fit one line on computers and tablets. The line saying what the age hides is smaller and no longer wraps.

## [1.32.2] - 2026-11-25

### Fixed
- In Settings, an age that hides nothing (such as 10) shows the usual text, as “All” does.

## [1.32.1] - 2026-11-25

### Changed
- In Settings, the maximum age says how many stories and recordings it hides.

### Fixed
- On a computer, the player's buttons (pause, back, forward, shuffle) no longer move when a recording has several sources or the sleep timer runs. Below 1100 px they keep a row of their own, with the full seek bar.
- The right side of the player no longer runs off the screen at 900 px.
- The end of the page no longer stays under the player in any theme.
- Romanian wording of the hidden count fixed.

## [1.32.0] - 2026-11-25

### Added
- A “Settings” button (the gear) replaces the theme button: choose the language, the maximum age and the theme there.
- Maximum age: stories for older children no longer show anywhere, not in “Surprise me!”, favourites or history either. The gear shows the chosen age, and sources, records, people and search say how many recordings are hidden.
- A link to a story hidden by the age says what age it's for and has a “Show anyway” button.
- Three new themes with a moving 3D scene behind the page that answers to taps: Embroidery, Shadow play and Valve radio.

### Removed
- The age filter in Browse; the age is now chosen once, in Settings.

## [1.31.2] - 2026-11-25

### Removed
- **Removed stories:** the four Radio Zalău evening stories (“Moș Nicolae”, “Baba iarna intră-n sat”, “De ce bradul e mereu verde” and “Broasca cea fermecată”) and the source’s five recordings.
- The “Poveștile de seară ale Radio Zalău” source was removed from the catalogue; “Cenușăreasa” keeps its other recordings.

## [1.31.1] - 2026-11-25

### Changed
- Large covers (Discogs, Libsyn, CloudFront, eteatru, SRR, Radio Moldova, Radio Târgu Mureș, MiniPovești, Poveștile Cristinei) go through the resizing service; YouTube and Internet Archive covers, and people's photos, load directly from their source.
- Covers near the screen start loading earlier, so they no longer pop in late while scrolling.
- The page opens the connection to the resizing service in advance.

## [1.31.0] - 2026-11-25

### Added
- **New stories:** 4 stories and 5 recordings from Poveștile Cristinei (“Mi-e dor de tine” with Florin Coșuleț, “În căutarea lui Moș Nicolae” with Daniel Nițoiu, “Armăsarul nărăvaș” with Florin Busuioc, and “O girafă în spațiu” in two readings, with Flaviu Crișan and Teo Trandafir).
- Backup YouTube link for “Povestea Pufosului Mititel Întunecat”, plus Wikipedia and Goodreads links for Sorin Misirianțu, Bianca Mereuță and Serenela Mureșan.

### Fixed
- Separated “Călătorie în țara jucăriilor” (by Cristian Mitescu) into its own story instead of linking it under “The Nutcracker”, and completed Culturalia credits for 8 recordings.
- Added Romanian and English labels for the Armenian origin and all previously untranslated story themes in the catalogue.

## [1.30.0] - 2026-11-25

### Added
- **New stories:** 27 stories and 47 recordings from five new sources: Sidonia Drăgușanu’s stories read on the radio by Rodica Mandache, Radio România Actualități’s “Poveștile de vineri seara” series, original bedtime stories told by actor Viorel Ionescu, Nekta Ioana Dedu’s fairy tales and Radio Zalău’s evening stories.
- Portraits and Wikipedia links for Clara Cernat and Gabriela Dancău, plus voice credits for the new recordings.

### Changed
- Listened to the new recordings and noted each one’s age, characters, mood and quality. The Radio România Actualități episodes play directly from the radio archive; the rest play from YouTube.

## [1.29.0] - 2026-11-25

### Changed
- Covers and portraits load much faster: they are resized before they reach the page, and only the ones near the screen are fetched instead of a whole shelf.
- Story and recording pages appear immediately; the summary, cast and photos fill in right after.
- The catalogue loads asynchronously, and summaries arrive only in the language you are reading.
- Search starts after you stop typing and answers faster; the long filter lists are no longer sorted on the phone.
- Fonts are trimmed to the letters in use, so less is downloaded.
- Radio Moldova streams use a smaller HLS player build.
- Covers and portraits pass through `wsrv.nl` to be resized; Povesteca keeps no copy, and the README explains what data goes there.

### Added
- `robots.txt` and `sitemap.xml` for search engines.
- Link previews now carry the full image address.

## [1.28.0] - 2026-11-25

### Added
- Recordings without a picture now get a cover drawn on the spot, with the story's title on it: hills, sunbursts, waves, rainbows, night skies and more, in colours that go together. Every visit brings new drawings.

## [1.27.0] - 2026-11-25

### Added
- **New stories:** 28 stories from Radio România Târgu Mureș, Culturalia, MiniPovești and Povestile Cristinei, plus one more production each of “Lupul Pârcălab” and “The Nutcracker”.

### Fixed
- Fixed sideways scrolling in the Cosmos theme on narrow phones.

## [1.26.0] - 2026-11-25

### Added
- **New stories:** 6 stories and 8 recordings from the State Jewish Theatre (“Mărțișor” by Sadoveanu, “Papagalul” by Isaac Bashevis Singer, “Ursul păcălit de vulpe” and a second reading of “Povestea jucăușă”) and Baia Mare Municipal Theatre (“Polul Nord” by Marin Sorescu, Florence Holbrook’s “Poveste de Crăciun”, “Atelierul de jucării al lui Moș Crăciun” and “Mickey Mouse și corespondența de Crăciun”).
- Added Wikipedia links, Goodreads pages and portraits for Isaac Bashevis Singer, Marin Sorescu and Florence Holbrook.

### Fixed
- Checked all 741 YouTube links in the catalogue via the YouTube API: removed 5 truncated, mismatched or unlisted secondary mirrors where full sources remain, and filled in verified years and credits for 4 recordings and 2 stories.

### Removed
- **Removed stories:** “Povestea celor trei copăcei” (Itsy Bitsy) was removed as a Christian religious retelling.

## [1.25.5] - 2026-11-25

### Changed
- Checked all three new 1.25.0 sources (State Jewish Theatre, Arlechino Brașov and Baia Mare Municipal Theatre) for more stories and added author Petre Crăciun’s Goodreads link.

## [1.25.4] - 2026-11-25

### Changed
- Audited all 40 recordings added in 1.25.0 (all follow the catalogue rules and play properly) and filled in verified summaries, characters, themes, years, moods and ages for 18 of the new stories, plus the Wikipedia link for “Pasărea de aur”.

### Fixed
- Removed 11 previously deleted stories from the manual Wikipedia link list.

## [1.25.3] - 2026-11-25

### Added
- “What's new” now has a button that reloads the page when the list didn't load.

### Fixed
- On narrow phones, “What's new” no longer spills off the side of the screen.

## [1.25.2] - 2026-11-25

### Changed
- The note above the YouTube window now says stories pause when you minimise the app, and it only shows on phones and tablets.

## [1.25.1] - 2026-11-25

### Added
- A short note above the YouTube window now says YouTube stories pause if you leave the app.

## [1.25.0] - 2026-11-25

### Added
- **New stories:** 32 stories and 40 recordings from three new sources: “Regatul poveștilor”, stories by Petre Crăciun read by actors of the State Jewish Theatre (Maia Morgenstern among them), “O după-amiază de poveste” from the Arlechino Theatre in Brașov and “Povești la gura sobei” from the Baia Mare Municipal Theatre.

## [1.24.6] - 2026-11-24

### Fixed
- When you close the player, the filter panel in “Explore” reaches the bottom again right away, without scrolling.

## [1.24.5] - 2026-11-24

### Fixed
- In the Stickers theme, the big stickers on the shelves no longer have an empty band under the text: the picture grows to fill them.

## [1.24.4] - 2026-11-24

### Added
- In “What's new”, releases that removed stories from the catalog now carry a “Removed stories” label, just as those with new stories carry “New stories”.

### Fixed
- On a computer with the player open, the last filters in “Explore” no longer hide under the player before you scroll the page.

## [1.24.3] - 2026-11-24

### Fixed
- “Darul spiridușilor” has its own page again. It's a different Brothers Grimm tale from “Spiridușii”, the one with the shoemaker.
- “Zeii din Olimp – Poseidon” now lists the episode's own cast from eTeatru, not the whole series.

## [1.24.2] - 2026-11-24

### Changed
- Ages, production type, sound effects, music, themes, characters and credits were checked and updated for hundreds of stories and recordings, by listening to them and comparing with the sources.
- Six stories that were filed under the wrong title now have their own page, and stories inside multi-story recordings start and stop at the right moment.

### Fixed
- Corrected casts: “Vulpea albă” now lists its own actors instead of those from “Ochii mamei”, and the narrator of “Fata din dafin” is Dinu Ianculescu.

### Removed
- **Removed stories:** Removed 129 recordings that aren't stories for children up to 10: the “Români de poveste” and “Patrimoniu” documentaries, biographies, educational lessons, productions for older children and duplicates.

## [1.24.1] - 2026-11-24

### Changed
- Clearer rule: no recording with AI-generated voices joins the catalogue, not even for a single character in an otherwise human-acted production.

## [1.24.0] - 2026-11-24

### Added
- “What's new” now shows next to its title how many changes the app has had so far, for example “What's new (54 changes)”.

## [1.23.2] - 2026-11-24

### Fixed
- Under “Cast” on a recording page, the box with the director, narrator and the rest no longer shows up empty when the recording only lists actors, and the actor list no longer shows when it only has a director or narrator.

## [1.23.1] - 2026-11-24

### Removed
- The big logo above the title on the home page, in every theme: the logo showed twice, once in the menu at the top and again right below it.

## [1.23.0] - 2026-11-24

### Added
- Ten new playful themes for children that change not only the colours but where things sit on the page: Clay, Notebook, Gallery, Playbill, Map, Space, Jelly, Vinyl, Paper and Stickers.
- In Jelly the menu sits at the bottom, like in an app; in Space it is a column on the left; in Playbill the stories are a numbered programme, in Map a trail, and in Vinyl the record slides out of its sleeve and turns while you listen.

### Changed
- In the “Theme” menu the themes sit in two columns, and the language switch comes last, after a line.

### Removed
- The Boys and Girls themes. Anyone who had picked one now sees the Classic theme.

## [1.22.1] - 2026-11-24

### Changed
- For stories played from YouTube, the video now sits in a small 200×200 square on the right, above the player. On phones it no longer takes the full width of the screen, and on computers it is smaller than before.

## [1.22.0] - 2026-11-24

### Removed
- The “Listen later” button on recordings and the “Listen later” list in “My stuff”. To keep something, add it to your favourites with “Save”.

### Fixed
- The “Listen” button is back on a story's page. Version 1.21.2 had removed it by mistake.

## [1.21.2] - 2026-11-24

### Added
- In the page footer, on the right: “Contact/feedback - liviu.ovh”, linking to the author's site.

### Removed
- The “Listen” button on a story's page. “Save” stays there, and every recording in the list still has its own “Listen” button.

## [1.21.1] - 2026-11-24

### Removed
- **Removed stories:** The “Legendele Dobrogei” source and its 9 remaining legends: they were made for a general audience, not for children.

## [1.21.0] - 2026-11-24

### Added
- Stories with several authors show each of them separately, with their own page, such as Sanda Socoliuc and Vasile Socoliuc, or Charles and Mary Lamb.
- 70 stories that had no summary now have one, written after listening to the recording.

### Changed
- The catalog is for children up to 10: the age filter stops at 10, and recommended ages were checked against the source and the content (51 corrected).
- A source needs at least 5 recordings. “Teatru Subtitrat” was left with 4 and is gone.

### Removed
- **Removed stories:** Deeply religious stories: those about Jesus, the Nativity, saints or other faiths (28 stories).
- **Removed stories:** Stories that turned out to be for older children or adults after checking, such as “Hanul Ancuței”, “Luceafărul”, “Călin (file din poveste)”, “Cocoșatul de la Notre-Dame” and “Meșterul Manole”.
- **Removed stories:** Recordings that no longer started in the player: 14 YouTube videos that can't be played on other sites any more, and 14 LaTimp files their site no longer serves to other sites.

### Fixed
- 5 recordings entered twice and 2 duplicated stories (“Feciorul cel vrednic” is “Zâna Zorilor”, for example) are now one each.
- 248 cast roles now have their diacritics, and a few titles and authors were corrected.
- “Mărășești” is back: it comes from a record made for third graders.

## [1.20.2] - 2026-11-23

### Fixed
- On a phone in “Desktop site” mode, or with the page zoomed in with two fingers, the player now stays at the bottom of the screen at its usual size instead of disappearing or moving around.

## [1.20.1] - 2026-11-23

### Removed
- **Removed stories:** Removed 48 stories that weren't right for children: satire and comedy for adults, stories about suicide, murder or infidelity, the harshest Dobruja legends, and 3g RadioActiv's eight 13+ monologues.
- The 3g RadioActiv and Teatrul Stela Popescu sources are gone, since they were left with three recordings or fewer.

### Fixed
- Merged 13 stories that were the same tale under another title, such as “Spiridușii” and “Darul spiridușilor” or “Rapunzel” and “Sălățica”.
- The same actor no longer shows up under two spellings (Florian Pittiș and Florian Pitis, for example), and “X and others” is no longer treated as one name.
- Some darker recordings, such as “Barbă Albastră”, “Oliver Twist” and “Hanul Ancuței”, now have a higher recommended age.
- Corrected titles, including “Cei trei mușchetari” and “Penelul fermecat”.

## [1.20.0] - 2026-11-23

### Added
- The “Surprise me!” button is now in the top bar and in the player too: it starts a random story from the whole catalog.

### Changed
- The language button (RO/EN) moved into the “Theme” menu.

## [1.19.2] - 2026-11-23

### Removed
- **Removed stories:** Removed LibriVox’s 16 English recordings, the source, and the nine stories with no other recordings.

## [1.19.1] - 2026-11-23

### Fixed
- The app loads when a recording has no known mood; unknown metadata no longer appears as empty rows.
- Estimated classifications on new recordings now show “≈”.
- Summaries, themes and characters were filled in where sources confirmed them.

## [1.19.0] - 2026-11-23

### Added
- **New stories:** 71 stories and 93 recordings from Gong, Culturalia, LaTimp.eu, Povești Alese, MiniPovești, LibriVox, Teatru pe Vinil, Teatrul Colibri, Teatrul Stela Popescu and Internet Archive.
- 111 verified links were added to existing recordings.

### Removed
- **Removed stories:** Sources with fewer than three recordings were removed, along with the three recordings found only there.

## [1.18.0] - 2026-11-23

### Added
- New length filter: “under 6 min”. The “under 15 min” option is now “6–15 min”.

## [1.17.0] - 2026-11-23

### Changed
- The app starts faster. On an average phone the home page shows up almost a third sooner, and after an app update it downloads ten times less, because the story list stays saved in the browser.
- Search keeps up with every letter you type, typos included. Before, a single letter could take almost a second.
- Fonts now come from the Povesteca site itself, not from Google. The page no longer waits on another site, and Google no longer learns who visits. The letters look the same.

## [1.16.1] - 2026-11-23

### Added
- New freely licensed photos for nine authors, actors and musicians in the catalog, each with credit, license and source link on the person's page.

### Changed
- Besides the Creative Commons licenses we already accepted, photos can now also come under the Public Domain Mark, GFDL, Free Art License or Open Government Licence.

## [1.16.0] - 2026-11-23

### Added
- **New stories:** 35 actor-performed stories from Radio Romania’s archive on LaTimp.eu and the 3g HUB series “It Happened on a Thursday” (8 plays).
- 3g HUB recordings now include a sound design credit.

### Removed
- **Removed stories:** Removed the seven inCAP recordings that could only be played on SoundCloud.

## [1.15.7] - 2026-11-23

### Fixed
- All 19 “Cutiuța cu povești” stories now have real summaries, and the recordings have their direction, music and roles filled in from the record; “Fiii Soarelui” has the correct year, 2005.

## [1.15.6] - 2026-11-23

### Changed
- On recording pages, the current rating and the “How was it?” star picker now sit on the same line on wider screens.

## [1.15.5] - 2026-11-23

### Changed
- Internet Archive is no longer the default source when a recording is also available as direct audio or on YouTube; studio sources play first and Internet Archive stays as a fallback.
- When a story has several recordings of the same quality, direct audio and YouTube versions now come ahead of Internet Archive ones.

### Removed
- Removed the “Playback” row and the YouTube lock-screen note from recording pages.

## [1.15.4] - 2026-11-23

### Fixed
- Three characters from the “Alma” recording (Metina, Licia, Khan) added to the story page.

 - 2026-11-23

### Changed
- Metadata was checked story by story and recording by recording: 688 summaries, 652 character lists, 358 story years, 286 recording years and 369 cast and director credits filled in or corrected.
- 350 recordings got the cover of the original record or video.
- New origins in the filters: Slovak, Dutch, Welsh, Brazilian, Latvian, Slovenian, Austrian, Cypriot, Mexican, Croatian and Australian.

### Fixed
- Wrong years (“Fram, ursul polar” 1932, “Sarea în bucate” 1887, “Scufița Roșie” 1961, “Palatul de cleștar” 1884), reissue years mistaken for the production year, and segment lengths.
- Dead links and one YouTube link that played a different production.
- “Cei doi prieteni” was merged into “Prietenul devotat”, and “Câtă muncă adunată!” into the record version.
- “Povestea lui Moș Crăciun” (1994, by Maria Ioana Vasiloiu) was split from the A Fost Odată adaptation.

## [1.15.2] - 2026-11-23

### Changed
- The player's “Other source” and speed lists, “Order” and the “Age” filter now open in the theme's colours, like the filter lists, instead of the phone's standard list.

## [1.15.1] - 2026-11-23

### Changed
- On phones, the player's seek bar now spans the whole row, left to right, with the buttons below it. Jumping to the exact spot in a story is easier.

## [1.15.0] - 2026-11-23

### Added
- You can now favourite **people** (authors, actors, directors), **sources** and **records or series** too, with the heart on their page. They show up in **My stuff** next to your saved stories and recordings. Everything stays in your browser, with no account.
- In **My stuff**, **Surprise me from favourites** plays a random recording from everything you favourited.

### Changed
- 185 stories got real summaries, written from the source's description or the story's text. Summaries copied from YouTube (“I have no intent to sell…”) and placeholders like “Story: “Title”.” are gone. Where nobody knows what a story is about, its page shows no summary at all.
- Summaries that lacked Romanian diacritics have them now.
- 21 collections and records got a description.

### Fixed
- “Moșneagul și merii” (record) showed a length of 26 seconds. It now shows 4 minutes, the length of the recording.
- The origin of Romani stories now reads “rromă” in Romanian instead of “romani”.

## [1.14.0] - 2026-11-23

### Added
- **New stories:** 40 titles and 42 recordings, including all 20 radio plays in “Legendele Dobrogei”, the first three episodes of “The Adventures of Jonathan Gullible”, and the “Prezent! REscris” series.
- “Prințesa Curcubeu”, “Muntele de sticlă”, “Broscoiul” and other radio plays, plus backup links for “Muck cel mic” and “Aventura Căpitanului Vic”.

### Changed
- Stories on SoundCloud open on the source website through the “Open at source” button.

## [1.13.1] - 2026-11-23

### Added
- Expanded Wikipedia and Goodreads links across stories, authors, and cast and crew: 296 stories now link to Wikipedia (up from 68), 373 link to Goodreads (up from 29), 553 people link to Wikipedia, and 202 authors link to Goodreads.
- 117 new permissively licensed portraits for authors, actors, and directors (405 people with photos in total), sourced from Wikimedia Commons, the Romanian National Film Archive (Culturalia), and Flickr, each credited with author, license, and source link at the bottom of the person's page.

### Changed
- Person pages now display each photo's actual source (Wikimedia Commons, Culturalia, Flickr, and others) with localized license labels, and hide broken external images gracefully.

### Fixed
- Removed wrong Wikidata matches (such as *Dumitru Petrescu* and *Alexandru Minculescu*) and aligned Wikipedia links to Romanian for Romanians and Romanian stories and English for everyone else.

## [1.13.0] - 2026-11-23

### Added
- **New stories:** 85 recordings from **Radio Moldova's Golden Archive (Teleradio-Moldova)** — 25 full children's radio plays (*Teatru la microfon*, including *The Adventures of Tom Sawyer*, *The Mysterious Island*, *Pippi Longstocking*, *The Little Witch*, *Thumbelina / Crăița Florilor*, *Apolodor*, and *Mowgli*) and 60 short bedtime stories from *Povestea de seară* (Spiridon Vangheli's *Guguță* tales, Grigore Vieru, Ion Druță, Ion Creangă, the Brothers Grimm, Gianni Rodari, Dumitru Matcovschi, Nicolae Dabija, Aureliu Busuioc, and folk tales).
- Direct in-page playback for HLS (`.m3u8`) audio streams, so Radio Moldova recordings play right in the app with seeking, speed control and sleep timer, without ads.
- Five new collections (*Radio Moldova – Teatru la microfon pentru copii*, *Radio Moldova – Povestea de seară*, *Baba Dochia – Trei legende românești*, Electrecord record `EXC 401`, and *Povestiri din provincia de altădată*), plus new Wikidata photos and links for the added authors and actors.

### Changed
- Split direct-audio recordings that bundled several stories into separate stories that start and stop automatically at the right timestamp: the three *Baba Dochia* legends (*Fata de împărat*, *Soacra și nora*, *Lâna albă*, with individual YouTube backups for the first two and Vasile Manta credited as director), Leo Tolstoy's four stories on record `EXC 401` (*Un singur fiu*, *Ceașca spartă*, *Bunicul și nepotul*, *Moșneagul și merii*), and Ion Agârbiceanu's two radio sketches (*Milionul* and *Cum ne înșelăm*).

### Fixed
- Stories located in the middle of a longer recording now reliably jump to their start timestamp, show their own duration and progress bar, and display accurate resume times in “Resume from…” and the listening history.

## [1.12.2] - 2026-11-23

### Changed
- On a story page, the characters and the genre can be tapped, like the origin and the themes: they open **Browse** with every story that has the same character or genre.
- On a recording page, the production type, performance, music, sound effects and mood can be tapped too.

### Fixed
- The pages of some new collections (such as *MiniREACTOR & Radio Cluj* or *Aventurile lui Pippin cel Curios*) stayed blank. They open now.

## [1.12.1] - 2026-11-23

### Fixed
- **Surprise me!** on the home page now picks from every story. It used to apply, without showing it, the last filters chosen in **Browse**, so it kept landing on the same few.
- Every story has the same chance, however many recordings it has, and none comes back until all the others have had their turn. Stories you already heard come last.

## [1.12.0] - 2026-11-23

### Added
- A **Cast and crew** filter in **Browse**: pick an actor, a narrator, a director or the composer and see only the recordings they worked on. Each name shows how many recordings it appears on.

### Changed
- Very long filter lists show the first 300 names, so they open quickly on phones too. Type a few letters to find the rest.

## [1.11.0] - 2026-11-23

### Added
- **New stories:** 43 stories and 56 recordings from five new sources of radio plays and acted audio stories — **MiniREACTOR & Radio Cluj** (6 contemporary children's radio plays directed by Selma Dragoș), **Colibri Theatre Craiova** (6 radio drama adaptations by Adriana Ioncu), **Asociația Arteka** (*Aventura Căpitanului Vic în Lumea Reală* and *Hermann*, direct MP3), **Cutiuța cu povești & Povești ascultătoare** (albums featuring Florin Piersic, Daniela Nane, Florin Piersic Jr., Iurie Darie, Anca Pandrea and Damian Victor Oancea), and **Pippin cel Curios** (11 acted cultural-heritage audio stories).
- Selma Dragoș's radio play *Fereastra care n-avea somn* (directed by Mihnea Chelaru, 2025) from **eTeatru**, and the radio drama *Un Paște fericit!* (with Ruxandra Sireteanu, Marius Rizea and Mircea Constantinescu).
- Seven new collections for the newly added series and albums, plus Wikidata photos and links for the newly added actors and authors.

### Changed
- Added backup YouTube mirrors for *Papuciada*, *Țugulea* and *Legenda ouălor roșii* (also updated with its 1993 year and full cast).

## [1.10.1] - 2026-11-23

### Changed
- The **Sources** page shows at the top how many sources there are in total, and how many stories and recordings they hold together.
- On phones, the totals under titles no longer break between the number and the word.

## [1.10.0] - 2026-11-23

### Added
- Every name in the filter lists shows how many there are: how many stories an author or a character has, how many recordings a source or a record has.
- A source's page shows at the top how many stories and recordings it has.
- Stories with more than one recording show how many on their card.
- Section headings show how many items they hold, like **Recordings (175)** or **Stories (33)**, on source, collection and people pages, in **Browse** and in **My stuff**.

## [1.9.0] - 2026-11-23

### Added
- **New stories:** individual tracks from Electrecord records (*Păsările de lut*, *Întoarcerea cerbilor*, *Oglinda năzdrăvană*, *Alma*, *Voinicul Bob de Grâu*, *Marele duel Volta–Galvani*, *Iarnă ca-n poveste*, *O pățanie cu un toc*, *Guturaiul*, *Câtă muncă adunată!*, *Cri-Cri*, *Rodica Lăcomica*, *O întâmplare în pădure*, *Toomai și elefanții* and the Brothers Grimm's *Fata moșului cea cuminte și harnică*), replacing long files that concatenated several stories.
- Reader credits for **A Fost Odată** (~170 recordings), full casts for multi-part **eTeatru** productions (*Cărțile de lut*, *Tabloul cel viu*, *Ileana Cosânzeana și Ionică Făt-Frumos*, *Andilandi*), and missing authors, directors and adapters across sources.

### Changed
- Recordings that bundled several stories on one tape (*Recitindu-l pe Creangă*, *Poveștile Șeherezadei*, *Povești despre Iisus*, *Ciocănituri în fereastră și O veveriță care zboară*) are now split by story, and the player shows and plays only the chosen story's span.
- The 11 bedtime stories read by **Elena Pop** from the *Radio România Archive* now carry each story's real title, author and recording year (*Cine le va găsi?*, *Cocoșelul Timotei*, *Pricoliciul Alandala*, *Spiridușul*, *Fluturele*, *Fetița din ploaie*, *O poveste de necrezut*, *Ciobul de sticlă*, *Deochiatul*, *Pescarul*, *O faptă bună*).
- Duplicate stories and duplicate recordings across sources have been merged into single entries with multiple links, and actor, director and author names have been unified.

### Fixed
- Swapped cast lists between *David Copperfield* (1954) and *Oliver Twist* (1954), and mis-grouped links in *Punguța cu doi bani* (1963 / 2003), *Povestea unui om leneș* and *Amintiri din copilărie* (chapters 1 and 2).

### Removed
- **Removed stories:** Three AI-voiced recordings and two amateur recordings that did not meet the catalog rules.

## [1.8.0] - 2026-11-23

### Added
- A **character** filter in **Browse**: the Wolf, the Goat, Harap-Alb and the rest.
- A **Show** filter, with **Stories** or **Recordings**, for when you only want one of them.
- In the long lists in the filters (author, character, source, record, origin) you can type a few letters and only the matching names stay: “ion” keeps Ion Creangă, Ion Luca Caragiale and every other Ion.

### Changed
- **Browse** shows the stories first, then the recordings. Search for “capra” and you see the story first, with all its recordings below.
- The lists in the filters use the colours of your theme instead of the browser's plain list.
- The player's **Other source** button opens the list of sources, so you can pick the one you want instead of stepping through them one by one.
- In the Boys theme, **Browse** results sit in two columns next to the filters, so titles have room.

## [1.7.0] - 2026-11-23

### Added
- **Browse** has a **Random** order.

### Changed
- **Browse** now opens with the recordings shuffled, in a different order on every visit, so you keep finding something new. The order stays the same while you browse, and a search still shows the best matches first.

## [1.6.1] - 2026-11-23

### Changed
- The home page says more clearly what Povesteca is: children's stories made for listening, performed by actors, with direction, music and sound effects.
- On phones, the player bar leaves room for the title. A recording's other sources are picked from its page or from **Good night**.
- When a recording has two links on the same platform, their buttons are numbered (“Internet Archive 1”, “Internet Archive 2”).

### Fixed
- On a story page, labels such as **Origin** and **What it's about** now sit on the same line as their values.
- In the Girls theme, a row of stories that isn't full is centred, and the icons on recordings line up with the text.
- The icon next to the actors' names sits by the first line, not in the middle of the list.
- Source buttons and **Other source** are easier to tap with a finger.
- On 360 px phones, **Browse** and **Good night** fit on one line.

## [1.6.0] - 2026-11-23

### Added
- **Playback speed** in the player: the “1×” button next to the moon changes the speed from 0.5× to 2× in quarter steps. It works on YouTube and on audio files, and the chosen speed carries over to the next story.

### Changed
- On phones, the player's “Other source” button is shorter, so it fits next to the speed.

## [1.5.1] - 2026-11-23

### Changed
- On the home page, the **For tonight**, **Radio plays**, **Big casts** and **Short stories** shelves show different stories on every visit, picked at random. They stay the same while you move around the site, so you can find them again when you come back.

## [1.5.0] - 2026-11-23

### Added
- **New stories:** the catalogue grows to 1,178 stories and 1,452 recordings from 19 free sources. Six new sources join — Puck Puppet Theatre Cluj-Napoca, Gong Theatre Sibiu (including the Creangă and Petre Ispirescu radio trilogies and winter stories told by Marian Râlea), Somnoroși (the free episodes narrated by Mihaela Tatu), Comic Opera for Children (*Povești cu Bubu*), Ion Creangă Theatre and the Ady Magdici radio drama archive — alongside new additions on eTeatru, Radio România Archive, A Fost Odată, Oameni mici și mari, Teatru Radiofonic, Teatru pe Vinil, Teatru Subtitrat and Electrecord.
- 19 new collections (including *Harap-Alb* and *A Christmas Carol* from Puck Theatre, Gong Theatre's series, *Hanul Ancuței*, *Povești cu Bubu* and Ion Creangă Theatre's series).
- More person pages and book links with freely licensed photos, Wikipedia and Goodreads entries for the new casts, authors and stories.

### Changed
- Added 176 backup mirrors for existing recordings (including official Electrecord YouTube uploads), always keeping the direct ad-free audio link first so stories keep playing if one link goes down.

### Fixed
- Merged 32 duplicate stories and 28 duplicate recordings while keeping every working link, and cleaned up misattributed authors, origins, diacritics and scraped text in summaries.
- Unified actor and author names that appeared under slightly different spellings so each person has a single page.
- Fixed the broken links to Itsy Bitsy and Radio România Archive on the **Sources** page.

## [1.4.1] - 2026-11-22

### Changed
- New catalogue rule: the same recording found on another platform is added as an extra source, so the story still plays when one link disappears. The ad-free link comes first.

## [1.4.0] - 2026-11-22

### Added
- A page for everyone in the catalogue: authors, actors, narrators, directors. It shows the stories they wrote and the recordings they're in, and where possible a freely licensed photo and links to Wikipedia and Goodreads.
- Small photos next to the names in the cast.
- Links to the book (Wikipedia, Goodreads) on the page of stories that have one.

### Changed
- The author page became the person's page: it also shows recordings the author performs in or directs.

## [1.3.0] - 2026-11-22

### Added
- A **dark version** of all three themes. It turns on by itself when your phone or tablet is in dark mode, or when you use the Dark Reader extension, which then leaves the page alone instead of recolouring it.

### Fixed
- With the browser's dark mode or Dark Reader, colours, the seek bar and buttons no longer look broken.

## [1.2.3] - 2026-11-22

### Changed
- Phones now show the player's **Back 15 seconds** and **Forward 30 seconds** buttons too.

### Fixed
- The player's seek bar works with a finger on iPhone and iPad as well: tap anywhere on it to jump there, or drag it. It is thicker and easier to see, and it no longer jumps back while your finger is on it.

## [1.2.2] - 2026-11-22

### Changed
- On the home page, **Browse** now sits next to **Surprise me!** and **Good night**, so every story and filter is one tap away.

## [1.2.1] - 2026-11-22

### Changed
- The catalogue rules are now written down for everyone working on the project too: only recordings performed by actors, with checked links and no made-up details.

## [1.2.0] - 2026-11-22

### Added
- **New stories:** expanded the catalogue to 931 stories and 1,070 recordings across 13 free, ad-free archives and curated YouTube channels, adding eTeatru (National Radio Theatre), Arhiva Radio România, Culturalia (“Pe unde”), digitized Electrecord and Povești Audio Vinil records, A Fost Odată, Oameni mici și mari, Teatru Subtitrat, Teatru pe Vinil and Itsy Bitsy & Leon Magdan.
- **Direct MP3 playback** inside the in-app player for streams from eTeatru, Radio România, Culturalia, A Fost Odată and Oameni mici și mari, with seeking, saved progress and fade-out sleep timer.
- **Author pages**: tap any author's name on a story or recording page to see all of their stories in one place.
- **New genres and filters** in **Browse**: **Legend**, **Biography** and **Origin** (Romanian, German, French, Arabian Nights, etc.).
- **Story publication year** shown alongside **Recording year**, distinguishing when a work was written from when the radio drama was recorded.
- **New collections** for multi-story Electrecord vinyls and series (*Zeii din Olimp*, *Andilandi*, *Cartea cu jucării*, *Noapte bună, copii!*, *Români de poveste*, *Patrimoniu*, *Jules Verne – Teatru Radiofonic*, *Misiunile lui Itsy și ale lui Bitsy*).

### Changed
- **Browse** and source pages now reveal results in batches of 48 so scrolling stays responsive across the expanded library.
- Identical productions found across multiple platforms (eTeatru, Internet Archive, Radio România and YouTube) keep all mirror links visible and individually playable, add an in-player source switcher for instant fallback, and mark likely separate cross-source uploads as possible duplicates.

### Fixed
- Corrected Romanian diacritics and cast credits on existing records, and filled in missing cast lists for 1958–2003 radio plays.
- Story pages safely handle entries that omit optional character lists.

## [1.1.0] - 2026-11-22

### Added
- A **Sources** page in the top menu, with the archives and channels the stories come from and the rules a story has to meet to join the catalogue.
- **What's new**: the list of changes, opened from the page footer.

### Changed
- Headings use a font with every Romanian letter, so “ă”, “ș” and “ț” no longer look different from the letters around them.
- On **My stuff**, saved stories and saved recordings share one list, **Saved**.
- **Browse** shows a single list of results, without the switch between stories and recordings.
- The home page no longer shows how many stories and recordings there are.
- The **For tonight** shelf and the page behind **See all** show the same calm stories, shortest first.
- On narrow phones the language button (EN/RO) moves into the **Theme** menu, so the top menu fits on screen.
- Recordings with no cover at their source show the story's initial on a coloured tile instead of a black sound wave.
- Filter buttons, tags and names in the cast are easier to tap on a phone.

### Fixed
- On a recording's page, only the main button turns into **Pause** while the story plays. **From the start** stays as it is.
- Long lists in the filters (author, source, record) fit inside the panel, with no sideways scrolling.
- While a story plays, the player no longer covers the bottom of the filter panel.
- The top menu no longer runs off the screen on small phones and at some tablet widths.
- On phones, the **Previous** and **Next** buttons of a record with long titles no longer run off the screen.
- Pressing Enter in the **Browse** search no longer clears the chosen filters.
- The listen button works again after a recording failed to start.
- The player's cover no longer stays blank when you move to another story.
- A heart or other change made just before you close the page is kept.
- In **Good night** mode the keyboard stays inside its window and returns where it was after closing. A YouTube video stays visible above the dark screen, as YouTube's rules require.
- Screen readers hear the names of the top menu buttons on phones, no longer read the whole list after every filter, and start at the top of the page after each page change.

### Removed
- The **Rich productions** filter and the sort by production. They said the same thing as the **Performance** filter, only less clearly.
- The list of sources in the page footer. Sources have their own page now.

## [1.0.0] - 2026-11-22

### Added
- A library of Romanian audio stories: radio plays and story records published on the Internet Archive and YouTube.
- **New stories:** 62 stories in 73 recordings, most of them from digitised Electrecord records.
- Search that works without diacritics and with small typos, plus filters and several ways to sort.
- An in-page player that remembers where you stopped, and **Good night** mode with a sleep timer.
- Favourites, a **Listen later** list and history, kept in the browser.
- 1 to 5 star ratings, shared by every visitor.
- Three themes (Classic, Boys, Girls) and an interface in Romanian or English.
