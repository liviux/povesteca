# Noutăți

Toate schimbările din Povesteca, cele mai noi primele. Aceeași listă apare în aplicație, la „Noutăți”, în subsolul paginii. Versiunea în engleză e în [CHANGELOG.en.md](CHANGELOG.en.md).

## [1.57.2] - 2026-12-19

### Changed
- La prima deschidere, pagina de start arată imediat titlul, căutarea și butoanele, cu locuri goale pentru povești până sosește catalogul.
- La temele Ie, Teatru de umbre și Radio cu lămpi, scena din spatele paginii pornește după ce apar poveștile, ca să nu le întârzie.
- Pe ecranele de 120 sau 144 Hz, scena din spatele paginii desenează doar un cadru din două, așa că telefonul consumă mai puțină baterie.

### Fixed
- La tema Ie, motivele cusute nu mai dispar când ecranul își schimbă mărimea, de exemplu când telefonul ascunde bara de adrese sau când îl rotești.

## [1.57.1] - 2026-12-19

### Changed
- Serverul rulează acum în Frankfurt, mai aproape de voi, iar nota ascultătorilor se citește tot de acolo, așa că paginile se deschid mai repede.

## [1.57.0] - 2026-12-19

### Changed
- La prima deschidere, catalogul are de descărcat cu încă o cincime mai puțin: linkurile către paginile surselor vin acum odată cu detaliile poveștii.
- Paginile de poveste și de înregistrare apar mai repede, iar „Povești asemănătoare” se aleg după ce pagina e deja pe ecran.
- Pe pagina unei surse, „Arată mai multe” răspunde mai repede.
- Tema Jeleu nu mai descarcă fonturi pe care nu le folosește, iar temele cu font propriu pentru titluri descarcă mai puțin.
- Serverul răspunde mai repede la prima cerere după o pauză, iar paginile și nota ascultătorilor vin mai des din cache.

### Fixed
- Câteva adrese greșite de poveste sau de persoană dădeau o eroare de server în loc de pagina „Pagina asta nu există”.
- O poveste împărțită în mai multe videoclipuri YouTube nu mai poate sări peste o parte.

## [1.56.1] - 2026-12-19

### Fixed
- Pagina Surse se deschide din nou. Din versiunea 1.54.0 rămânea goală.

## [1.56.0] - 2026-12-19

### Changed
- La prima deschidere, catalogul are cu un sfert mai puțin de descărcat, așa că poveștile apar mai repede, mai ales pe telefon.
- O pagină deschisă dintr-un link (o poveste, o persoană, Explorează) își descarcă codul odată cu catalogul, nu după el.
- Paginile de persoane și „Ale mele” nu mai descarcă rezumatele și indexul de căutare, de care nu au nevoie.
- Căutarea se pregătește mai repede, iar pagina se blochează mai puțin cât timp o pregătește.
- În Explorează, schimbarea ordinii sau a filtrelor răspunde mai repede, mai ales la listele lungi.
- „Noapte bună” și „Noutăți” se deschid și se închid mai repede, iar butoanele de redare și setările fac mai puțină muncă la fiecare atingere.
- Temele cu scene 3D (Ie, Teatru de umbre, Radio cu lămpi) își opresc animația cât e deschis ecranul „Noapte bună”, ca să consume mai puțină baterie.

### Fixed
- Fonturile și fișierele pregătite din timp pentru o poveste nu se mai descarcă de două ori.
- Pe pauză sau după ce se termină o poveste de pe YouTube, aplicația nu mai salvează aceeași poziție iar și iar cât timp pagina stă deschisă.
- Rareori, o pagină rămânea cu cardurile de încărcare până la următoarea atingere. Acum se actualizează imediat.
- Tema Teatru de umbre nu mai ține memorie ocupată după ce alegi altă temă.

## [1.55.1] - 2026-12-14

### Changed
- Butonul de difuzare (Cast / YouTube Music) din player este acum așezat imediat în stânga butonului de viteză (`1×`), atât pe telefon, cât și pe desktop.

## [1.55.0] - 2026-12-14

### Added
- Prima cerere externă de modificare din partea unui utilizator GitHub (`@radu-mereuta`, PR #1), adaptată la aplicația actuală:
  - Buton de difuzare (Cast) în player și în „Noapte bună” pentru difuzoare Google Nest și Chromecast, cu telefonul sau calculatorul pe post de telecomandă (pauză, sărituri de 15 și 30 de secunde, volum, temporizator de somn, redare pe părți și preluare înapoi pe telefon de unde ai rămas). Poveștile care există doar pe YouTube se deschid în YouTube Music.
  - Configurație Docker și Nginx (`selfhost/`) pentru găzduire proprie pe un server de acasă sau NAS.

### Fixed
- Din aceeași contribuție (`@radu-mereuta`, PR #1): nota de sub player pentru poveștile de pe YouTube afișa text în română și în interfața în engleză.

## [1.54.3] - 2026-12-13

### Fixed
- Fotografiile autorilor, actorilor și regizorilor de pe Wikimedia se încarcă din nou corect, atât pe paginile oamenilor, cât și în listele de distribuție.

## [1.54.2] - 2026-12-13

### Changed
- Filtrul „Interval de vârstă” din Explorează este acum un cursor vizual cu vârsta maximă din Setări deja fixată pe bară și capătul inferior glisabil între 3 ani și vârsta maximă aleasă.

### Fixed
- La trecerea la altă poveste (inclusiv prin „Surprinde-mă!”), nu mai rămâne afișată coperta veche cât timp se încarcă noua imagine.

## [1.54.1] - 2026-12-13

### Changed
- Filtrul „Vârsta minimă” din Explorează a devenit „Interval de vârstă”: limita de sus vine din Setări, iar vârsta minimă și intervalul se evidențiază vizual.

### Fixed
- Dezactivarea opțiunii „Ascunde YouTube” în timp ce rulează o altă sursă audio nu mai deschide fereastra mică de YouTube.

## [1.54.0] - 2026-12-13

### Changed
- Paginile se încarcă și răspund mai repede: fiecare pagină descarcă acum doar codul de care are nevoie, fonturile și catalogul pornesc în paralel cu aplicația, iar tema aleasă se aplică înainte de prima afișare.
- Deschiderea directă a unei povești, înregistrări sau colecții nu mai descarcă detaliile întregului catalog, ci doar un pachet mic aferent ei (~28 KB).
- Căutarea din Explorează indexează în fundal (fără să sacadeze ecranul), răspunde aproape instantaneu și filtrează mai repede listele lungi de autori, personaje și teme.
- Redarea audio, schimbarea paginilor, voturile ascultătorilor și scenele animate de fundal (Ie, Teatru de umbre, Radio vechi) folosesc mai puțin procesor și baterie pe telefon.

## [1.53.2] - 2026-12-13

### Changed
- Testele automate acoperă acum toate modulele de logică, stare, catalog și API cu prag minim de 80% la linii, ramuri și funcții.

### Fixed
- Izolarea completă a testelor de API, catalog și pagini față de mediul Vercel și variabilele de producție.

## [1.53.1] - 2026-12-13

### Fixed
- Testele de voturi rulează acum izolat de variabilele de producție din mediul de build Vercel.

## [1.53.0] - 2026-12-13

### Added
- Filtru de vârstă minimă în Explorează, ca să găsești rapid povești potrivite și pentru copii mai mari.
- Opțiune nouă în Setări („Ascunde YouTube”): ascunde poveștile care sunt doar pe YouTube și păstrează doar sursele care merg și cu ecranul blocat (la înregistrările cu mai multe surse ascunde doar linkul de YouTube).
- Filtru pe teme în Explorează; etichetele de pe pagina poveștii deschid acum lista filtrată direct după tema aleasă.
- Secțiune „Povești asemănătoare” pe paginile de poveste și de înregistrare.
- Aplicația poate fi instalată pe telefon sau calculator (PWA) și are flux RSS (`/feed.xml`) cu ultimele înregistrări adăugate.

### Changed
- Pagina pornește mai repede: catalogul principal este comprimat și se încarcă fără să blocheze ecranul, iar stilurile fiecărei teme se descarcă doar când o alegi.
- Linkurile distribuite primesc titlul, descrierea și coperta poveștii sau ale înregistrării, iar harta site-ului (`sitemap.xml`) include acum toți autorii și actorii.

### Fixed
- Am completat tipul (`disc` sau `series`) pentru 16 colecții unde lipsea și am actualizat totalurile catalogului.

## [1.52.1] - 2026-12-13

### Changed
- Pe telefon, butoanele pentru vârsta maximă din Setări apar acum pe 2 rânduri de câte 6, în loc de 3 rânduri.

## [1.52.0] - 2026-12-13

### Added
- Suport pentru înregistrări cu mai multe părți sau episoade: poveștile împărțite în mai multe fișiere au acum lista completă de părți pe pagina înregistrării, trec automat de la o parte la alta, au selector rapid în player și în Modul Noapte și rețin exact partea și minutul de unde ai rămas.
- În Modul Noapte, opțiunea „La finalul părții” oprește redarea când se termină partea curentă și pregătește reluarea de la partea următoare.

### Changed
- Am unit 48 de producții care apăreau împărțite pe mai multe părți, episoade sau capitole (printre care „Povestea lui Harap-Alb” de la Teatrul „Puck”, „Un colind de Crăciun”, „Zâna Zorilor”, „Tulnicele Iancului”, „Aventurile lui Tom Sawyer”, „Winnie Ursulețul”, „Ninigra și Aligru”, „Andilandi” și „Călătoria lui Vlad în celălalt tărâm”) în înregistrări unitare, păstrând separat seriile cu povești independente și continuările.

## [1.51.0] - 2026-12-13

### Added
- **Povești noi:** 250 de povești și 313 înregistrări noi din sursele existente ale catalogului, inclusiv romane de aventuri și teatru radiofonic pentru copii de 11–14 ani (precum „Omul cu masca de fier”, „Războiul lumilor”, „Omul invizibil”, „Un dac la Roma”, „Un yankeu la curtea regelui Arthur”, „Bătrânul și marea”, „Neamul Șoimăreștilor”, „Winnie Ursulețul” sau „Călătoria lui Orfeu”), alături de 20 de colecții și serii noi.

### Changed
- Am extins catalogul pentru copii de până la 14 ani (în loc de 10 ani), cu vârstele de la 3 la 14 ani în Setări și la prima deschidere a site-ului, și am actualizat pagina „Despre proiect”.
- Am adăugat 340 de surse alternative (audio direct, YouTube și Internet Archive) pe înregistrări existente, am actualizat estimările de vârstă acolo unde verificarea a arătat o vârstă mai mare și am completat paginile noilor autori, actori, regizori și cărți cu legături spre Wikipedia, Goodreads și portrete libere.

## [1.50.2] - 2026-12-06

### Fixed
- Am reparat linkurile „Deschide sursa” greșite sau nefuncționale de la Arhiva deschisă Culturalia și de la opt colecții (Culturalia, eTeatru, Arhiva Radio România și Itsy Bitsy).

## [1.50.1] - 2026-12-06

### Fixed
- Dacă serviciul de voturi dă o eroare internă, aplicația anunță acum că voturile nu merg temporar, în loc să arate înregistrările fără niciun vot.

## [1.50.0] - 2026-12-06

### Added
- **Povești noi:** o poveste nouă („Cele douăsprezece luni ale anului”) și două spectacole noi de teatru radiofonic din 2026 de pe eTeatru (inclusiv noua montare „Privighetoarea” în regia lui Gavriil Pinte).

## [1.49.1] - 2026-12-06

### Changed
- Pe telefon, butonul de redare/pauză și cele de `-15` / `+30` secunde stau acum centrate, viteza (`1×`) la marginea stângă, iar „Surprinde-mă!” și „Noapte bună” la marginea dreaptă.

## [1.49.0] - 2026-12-06

### Added
- Control de volum în player pe calculator: funcționează la toate poveștile (inclusiv YouTube), ține minte nivelul ales și scade treptat odată cu temporizatorul de somn.

### Changed
- Pe telefon, viteza de redare (`1×`) a coborât în stânga lui `-15` secunde, iar „Noapte bună” în dreapta butonului „Surprinde-mă!”, lăsând mai mult loc titlului.

## [1.48.0] - 2026-12-06

### Added
- **Povești noi:** 43 de povești și 81 de înregistrări noi din Discuri Electrecord digitizate, Biblioteca Maia Martin, Povești Audio Vinil, Arhiva Teatru Radiofonic, Teatru Radiofonic, Teatru pe Vinil și Ady Magdici (inclusiv „Cosette”, „Ninigra și Aligru”, „Căpitanul D’Artagnan”, „Iarna pe uliță”, „Magazinul cu jucării” și „Sciții și Darius împărat”).

### Changed
- Am adăugat 74 de surse alternative (YouTube și Internet Archive) pe 68 de înregistrări deja aflate în catalog, am reunit 4 înregistrări dublate și am completat paginile de autori, regizori și actori cu legături și portrete verificate.

## [1.47.6] - 2026-12-04

### Fixed
- Mesajul de redare și butoanele încap pe același rând la desktop. Pe telefon, butonul de deschidere la sursă ocupă mai puțin loc.

## [1.47.5] - 2026-12-04

### Fixed
- Când o înregistrare nu pornește, playerul te îndeamnă să încerci mai târziu sau să alegi altă poveste.

## [1.47.4] - 2026-12-02

### Changed
- În „Despre proiect”, numărul de schimbări prin care a trecut proiectul e acum un link care deschide „Noutăți”.

## [1.47.3] - 2026-12-02

### Removed
- **Povești scoase:** 106 înregistrări și 78 de povești rămase fără nicio înregistrare. Au fost scoase complet sursele Teatrul Arlechino Brașov, Teatrul din Podul Meu, Teatrul de Animație „Piticot” Arad și Povești Tony Wolf (Silviu Popaescu); de la Teatrul Ariel au plecat „Habarnam și Știetot”, „Bunica și Cățelușul Șchiop” și „Poveștile adevărate ale lui Și - Terra”, iar de la Teatrul Colibri „Povestea Scufiței Roșii”.

## [1.47.2] - 2026-12-02

### Changed
- Lista de personaje din Explorează nu mai arată numele de una sau două litere, care ocupau loc fără să ajute la găsirea unei povești.

## [1.47.1] - 2026-12-02

### Changed
- În filtrele din Explorează, numele au la final doar numărul de povești sau înregistrări, fără textul „povești” sau „înregistrări”, ca listele să încapă mai ușor.

## [1.47.0] - 2026-12-02

### Changed
- Poveștile podcastului „Povești românești” de la Itsy Bitsy FM au acum o colecție proprie în sursa Itsy Bitsy, iar canalul și podcastul apar sub o singură sursă.
- În Explorează, sortarea „La întâmplare” amestecă separat poveștile și înregistrările, iar filtrul pentru discuri și serii se numește acum „Colecție”.
- Poveștile muzicale au trecut la genul „Poveste” și la tipurile de producție care li se potrivesc, așa că opțiunile „Poveste muzicală” au dispărut din filtre.

### Fixed
- Listele de nume din filtrele Explorează nu mai lungesc pagina și se deschid în sus când nu e loc dedesubt; bara lor de derulare nu mai închide lista imediat.

## [1.46.0] - 2026-12-02

### Added
- **Povești noi:** 352 de povești și 451 de înregistrări din cinci podcasturi românești pentru copii — *Cufărul cu povești* (Alina Iga), *Povești din căsuța bunicilor* (Mariana Lucinschi), *Povești Pentru Suflet* (Adrian Nache), *Biblioteca Magică* (Andreea Tincaba) și *Povești Tony Wolf* (Silviu Popaescu).

## [1.45.0] - 2026-12-02

### Added
- **Povești noi:** 23 de povești și 89 de înregistrări din arhivele Internet Archive (teatru radiofonic și povești clasice, inclusiv titluri de Mihai Tican Rumano, Victor Ion Popa și Nicolae Coban), împreună cu 33 de surse de rezervă adăugate pe înregistrări existente.

## [1.44.0] - 2026-12-02

### Added
- **Povești noi:** 37 de povești și 44 de înregistrări din seria Radio România „A fost odată ca niciodată” de pe Culturalia (citite de Ion Caramitru, Mariana Mihuț și Victor Rebengiuc), fabula „Broasca și vaca” în lectura lui Ion Finteșteanu (1966) și 5 povești din seria „Povești românești” de Leon Magdan la Itsy Bitsy FM, alături de colecția „A fost odată ca niciodată” și 6 surse audio directe adăugate pe înregistrări existente.

## [1.43.0] - 2026-12-01

### Added
- **Povești noi:** 118 povești și 162 de înregistrări de pe canalele oficiale a cinci teatre din România (Teatrul din Podul Meu, Teatrul „Stela Popescu” București, Teatrul „Ariel” Târgu Mureș, Teatrul Mic București și Teatrul de Animație „Piticot” Arad), alături de patru colecții noi („Ocolul Pământului în 80 de povești”, „Pippi Șosețica”, „Din lumea celor care nu cuvântă” și „Recreația mare”), rezumate în română și engleză și pagini Wikipedia și Goodreads pentru autori și actori.

## [1.42.0] - 2026-12-01

### Added
- **Povești noi:** 1.732 de povești și 1.795 de înregistrări din arhiva deschisă Radio România „Noapte bună, copii!” de pe Culturalia (1959–2004), cu rezumate în română și engleză, distribuție și sursă audio directă, plus 13 linkuri Culturalia adăugate la înregistrări existente și legături noi spre Wikipedia și Goodreads pentru autori și actori.

## [1.41.10] - 2026-11-28

### Changed
- Site-ul numără vizitele în mod anonim, fără cookie-uri, ca să știm câte persoane ascultă poveștile.

## [1.41.9] - 2026-11-27

### Changed
- Cele 10 înregistrări din colecția „Povești ascultătoare” (Damian Victor Oancea) folosesc acum coperte generate automat în locul aceleiași imagini de podcast.

## [1.41.8] - 2026-11-27

### Changed
- În catalog intră de acum doar înregistrări de cel puțin 3 minute, regulă menționată și în pagina „Despre proiect”.

### Removed
- **Povești scoase:** au fost eliminate cele 88 de înregistrări sub 3 minute, împreună cu cele 74 de povești rămase fără altă înregistrare și cu 3 colecții golite (inclusiv primul volum „Cutiuța cu povești” și discul cu cele patru povestiri de Lev Tolstoi).

## [1.41.7] - 2026-11-27

### Changed
- Regulile din `AGENTS.md` și verificarea catalogului cer acum ca fiecare poveste nouă să aibă un scurt rezumat în română și engleză, documentat online sau din ascultarea înregistrării audio.

## [1.41.6] - 2026-11-27

### Added
- Rezumate în română și engleză, teme și personaje pentru cele 14 povești din catalog care nu aveau încă descriere (poveștile de Petre Crăciun de la Teatrul Evreiesc de Stat și lecturile de iarnă de la Teatrul Municipal Baia Mare).

### Changed
- Rezumatele, personajele și temele a 79 de povești din catalog au fost completate sau corectate după înregistrările audio reale, înlocuind descrierile generale de producție sau detaliile greșite.

## [1.41.5] - 2026-11-27

### Changed
- Regulile proiectului din `AGENTS.md` au fost actualizate cu regula pentru copertele generate automat când cel puțin 5 înregistrări împart aceeași imagine și cu publicarea implicită direct pe `main`.

## [1.41.4] - 2026-11-27

### Changed
- Cele 5 înregistrări din Discuri Electrecord digitizate care împărțeau aceeași copertă folosesc acum coperte generate automat pentru fiecare titlu.

## [1.41.3] - 2026-11-27

### Changed
- Înregistrările din Arhiva Radio România, Radio Moldova și eTeatru care împărțeau aceeași imagine între mai mult de 5 povești folosesc acum coperte generate automat pentru fiecare titlu.

## [1.41.2] - 2026-11-27

### Changed
- Domeniul oficial al aplicației a fost actualizat la povesteca.top.

## [1.41.1] - 2026-11-27

### Changed
- Textele de pe pagina „Despre proiect” au fost rescrise mai curat, fără linii de pauză și etichete îngroșate în listă.

## [1.41.0] - 2026-11-27

### Added
- Pagină nouă „Despre proiect”, cu regulile catalogului, cum e construit și verificat proiectul, ce poți face în aplicație, ce date se păstrează și secțiunea de contact/feedback la final.

### Changed
- În subsolul paginii, linkul de contact a fost înlocuit cu „Despre proiect”, iar rezumatul regulilor de la finalul paginii Surse a fost scos.

## [1.40.2] - 2026-11-27

### Fixed
- Refacerea legăturii pentru „Cavalerul jucăriilor” sub povestea „Spărgătorul de nuci” și corectarea datelor despre muzică, efecte sonore și legăturilor Wikipedia și Goodreads pentru câteva înregistrări și autori.

## [1.40.1] - 2026-11-27

### Fixed
- Poveștile din Ora Magică au acum coperte generate pentru fiecare titlu.

## [1.40.0] - 2026-11-27

### Added
- La prima vizită apare o fereastră în care alegi vârsta maximă a copilului, cu o scurtă explicație și numărul de povești și înregistrări ascunse pentru vârsta aleasă.

## [1.39.0] - 2026-11-27

### Added
- **Povești noi:** 20 de basme clasice noi din podcastul „Ora Magică” (Frații Grimm, Hans Christian Andersen și Ion Creangă), cu redare audio directă și sursă de rezervă YouTube.

### Fixed
- Completarea și corectarea informațiilor verificate audio (efecte sonore, muzică, calitate, distribuții și limite de redare) pentru înregistrările YouTube din catalog.

## [1.38.0] - 2026-11-26

### Added
- Șapte povești clasice au acum și versiunea citită de Sonia în podcastul „Ora Magică”, printre care „Cei trei purceluși” și „Punguța cu doi bani”.

## [1.37.1] - 2026-11-26

### Changed
- Am consemnat motivele pentru care cinci surse evaluate au fost lăsate în afara catalogului.

## [1.37.0] - 2026-11-26

### Added
- **Povești noi:** 26 de povești terapeutice, fabule și basme clasice de pe canalul „HiKiddo” (inclusiv lucrări de Ion Creangă, Hans Christian Andersen, Frații Grimm, Esop, Anton Pann, George Topîrceanu, Mihai Eminescu și Gabriela Chirobocia).

## [1.36.0] - 2026-11-26

### Added
- **Povești noi:** înregistrări și povești noi din colecțiile „Clopoțelul Magic”, „Poveștile de vineri seara” (Radio România Actualități), „Poveștile Cristinei”, „MiniPovești”, „Povești cu Nekta” și „Sidonia Drăgușanu”.

### Changed
- Poveștile duplicate din „Clopoțelul Magic” au fost unite într-o singură înregistrare cu surse de rezervă, cu redarea directă pe primul loc.
- Mai multe informații verificate pentru povești și artiști (distribuții, durate, vârste recomandate, legături spre Wikipedia, Goodreads și portrete) și etichete noi pentru origini și teme.

### Fixed
- Corectări de diacritice, grafii unitare pentru autori și actori, ani de publicare, limite exacte de redare pentru înregistrările împărțite pe povești și estimări de vârstă.

### Removed
- **Povești scoase:** canalul „Povești de adormit copiii” (Viorel Ionescu) și înregistrările cu voci sintetice sau nepotrivite pentru copii până la 10 ani.

## [1.35.0] - 2026-11-26

### Added
- **Povești noi:** „Creioanele colorate” și „Bunelul, iepurele și lupul”, din fonoteca Radio Moldova, pe Zuper.

## [1.34.0] - 2026-11-26

### Added
- **Povești noi:** „Broscoiul cel isteț”, „Lupul și purcelușul” și opt înregistrări de la Clopoțelul Magic, printre care „Motanul încălțat” și „Sarea în bucate” în regia lui Liviu Smântânică.

### Fixed
- Titlurile și numele lungi încap în carduri și pe telefoane înguste.

## [1.33.2] - 2026-11-26

### Fixed
- Sanda Socoliuc și Vasile Socoliuc apar ca două persoane, fiecare cu pagina ei, nu ca „Sanda” și „Vasile Socoliuc”. La fel Simona Vasiliu și Dan Vasiliu.

## [1.33.1] - 2026-11-26

### Fixed
- Pe telefon, titlul ferestrei „Noutăți” nu se mai rupe în interiorul cuvântului, iar numărul de schimbări nu mai iese din fereastră.

## [1.33.0] - 2026-11-26

### Added
- **Povești noi:** 21 de povești și 32 de înregistrări din fonotecile Radio România și Radio Moldova și de la MiniPovești.

### Changed
- 10 înregistrări au încă o adresă de redare pentru aceeași montare.

### Removed
- **Povești scoase:** „Oița cea lacomă” a ieșit din catalog deoarece băutura este în centrul poveștii.

## [1.32.7] - 2026-11-25

### Changed
- Prima pagină spune mai clar ce găsești: povești audio de calitate, teatru radiofonic și alte povești jucate de actori, cu regie, muzică sau efecte sonore.

## [1.32.6] - 2026-11-25

### Changed
- Și în player, butonul „la întâmplare” are fundalul discret de la „Surprinde-mă!”.

## [1.32.5] - 2026-11-25

### Changed
- Setări: butonul „Toate” a dispărut; implicit e ales 10, care arată toate poveștile. Vârstele 3 … 10 stau pe un singur rând, și pe telefon.
- „Surprinde-mă!” stă la capătul meniului, lângă Setări, cu un fundal discret, ca să se deosebească de celelalte butoane.
- Înregistrările fără copertă primesc fiecare alt desen, chiar dacă sunt ale aceleiași povești.
- Teatrul Gong: cele 67 de înregistrări „Povești șoptite” care repetau aceeași poză au acum fiecare desenul ei.

### Fixed
- Butoanele cu sursele unei înregistrări își țin iconița pe primul rând când numele are două rânduri.
- Pe pagina unui disc, iconița din fața sursei stă pe primul rând.
- Pe telefon, numele temelor din Setări au cel mult două rânduri.

## [1.32.4] - 2026-11-25

### Fixed
- Pe pagina unei înregistrări, „Unde se găsește” stă la nivelul primei surse, iar pe telefon fiecare sursă are butonul de deschis în afară pe același rând.

## [1.32.3] - 2026-11-25

### Changed
- Setări: limba stă pe un singur rând, iar vârstele (Toate, 3 … 10) încap pe un rând pe calculator și pe tabletă. Rândul cu ce ascunde vârsta are litere mai mici și nu se mai rupe.

## [1.32.2] - 2026-11-25

### Fixed
- În Setări, la o vârstă care nu ascunde nimic (de exemplu 10 ani), scrie textul obișnuit, ca la „Toate”.

## [1.32.1] - 2026-11-25

### Changed
- În Setări, sub vârsta maximă scrie câte povești și înregistrări ascunde vârsta aleasă.

### Fixed
- Pe calculator, butoanele playerului (pauză, înapoi, înainte, la întâmplare) nu se mai mută când o înregistrare are mai multe surse sau când merge temporizatorul. Pe ecrane mai înguste de 1100 px stau pe un rând al lor, cu bara de derulare întreagă.
- Partea din dreapta a playerului nu mai iese din ecran la 900 px.
- Finalul paginii nu mai rămâne sub player în nicio temă.
- „618 ascunse de vârsta aleasă”, fără „de” în plus.

## [1.32.0] - 2026-11-25

### Added
- Butonul „Setări” (rotița) înlocuiește butonul de teme: de acolo alegi limba, vârsta maximă și tema.
- Vârsta maximă: poveștile pentru copii mai mari nu mai apar nicăieri, nici în „Surprinde-mă!”, nici în favorite sau în istoric. Pe rotiță apare vârsta aleasă, iar sursele, discurile, oamenii și căutarea spun câte înregistrări sunt ascunse.
- Un link spre o poveste ascunsă de vârstă spune pentru ce vârstă e și are butonul „Arată oricum”.
- Trei teme noi, cu o scenă 3D care se mișcă în spatele paginii și răspunde la atingeri: Ie, Teatru de umbre și Radio cu lămpi.

### Removed
- Filtrul de vârstă din Explorează; acum vârsta se alege o singură dată, în Setări.

## [1.31.2] - 2026-11-25

### Removed
- **Povești scoase:** cele patru povești de seară de la Radio Zalău („Moș Nicolae”, „Baba iarna intră-n sat”, „De ce bradul e mereu verde” și „Broasca cea fermecată”) și cele cinci înregistrări ale sursei.
- Sursa „Poveștile de seară ale Radio Zalău” a fost scoasă din catalog; „Cenușăreasa” rămâne cu celelalte înregistrări ale ei.

## [1.31.1] - 2026-11-25

### Changed
- Coperțile mari (Discogs, Libsyn, CloudFront, eteatru, SRR, Radio Moldova, Radio Târgu Mureș, MiniPovești, Poveștile Cristinei) trec prin serviciul de redimensionare; coperțile de pe YouTube și Internet Archive și fotografiile oamenilor se încarcă direct de la sursă.
- Coperțile apropiate de ecran încep să se încarce mai devreme, ca să nu apară cu întârziere la derulare.
- Pagina deschide din timp conexiunea către serviciul de redimensionare.

## [1.31.0] - 2026-11-25

### Added
- **Povești noi:** 4 povești și 5 înregistrări de la Poveștile Cristinei („Mi-e dor de tine” cu Florin Coșuleț, „În căutarea lui Moș Nicolae” cu Daniel Nițoiu, „Armăsarul nărăvaș” cu Florin Busuioc și „O girafă în spațiu” în două lecturi, cu Flaviu Crișan și Teo Trandafir).
- Link de rezervă pe YouTube pentru „Povestea Pufosului Mititel Întunecat” și legături Wikipedia și Goodreads pentru Sorin Misirianțu, Bianca Mereuță și Serenela Mureșan.

### Fixed
- Am desprins „Călătorie în țara jucăriilor” (de Cristian Mitescu) într-o poveste proprie, în locul legării greșite la „Spărgătorul de nuci”, și am completat creditele pentru 8 înregistrări din arhiva Culturalia.
- Am adăugat etichetele românești și englezești pentru originea „armeană” și pentru temele fără traducere din catalog.

## [1.30.0] - 2026-11-25

### Added
- **Povești noi:** 27 de povești și 47 de înregistrări din cinci surse noi: poveștile Sidoniei Drăgușanu citite la radio de Rodica Mandache, seria „Poveștile de vineri seara” a Radio România Actualități, poveștile originale spuse de actorul Viorel Ionescu, basmele Nektei Ioana Dedu și poveștile de seară ale Radio Zalău.
- Portrete și legături Wikipedia pentru Clara Cernat și Gabriela Dancău, plus credite pentru vocile noilor înregistrări.

### Changed
- Am ascultat înregistrările noi și am notat vârsta, personajele, atmosfera și calitatea fiecăreia. Cele de la Radio România Actualități se ascultă direct din arhiva radio, iar restul din YouTube.

## [1.29.0] - 2026-11-25

### Changed
- Coperțile și fotografiile se încarcă mult mai rapid: sunt redimensionate înainte să ajungă în pagină și se descarcă numai cele de lângă ecran, nu tot raftul.
- Paginile de poveste și de înregistrare apar imediat; rezumatul, distribuția și fotografiile se completează imediat după.
- Catalogul se încarcă asincron, iar rezumatele vin doar în limba în care citești.
- Căutarea pornește după ce te oprești din tastat și răspunde mai repede; listele lungi de filtre nu mai sunt sortate pe telefon.
- Fonturile au fost tăiate la literele folosite, ca să se descarce mai puțin.
- Fluxurile Radio Moldova folosesc o versiune mai mică a playerului HLS.
- Copertele și fotografiile trec prin `wsrv.nl` pentru redimensionare; Povesteca nu păstrează nicio copie, iar README explică ce date pleacă acolo.

### Added
- `robots.txt` și `sitemap.xml` pentru motoarele de căutare.
- Previzualizările linkurilor au acum adresa completă a imaginii.

## [1.28.0] - 2026-11-25

### Added
- Înregistrările fără poză au acum o copertă desenată pe loc, cu titlul poveștii pe ea: dealuri, raze, valuri, curcubee, cer de noapte și alte desene, în culori care se potrivesc între ele. La fiecare vizită desenele sunt altele.

## [1.27.0] - 2026-11-25

### Added
- **Povești noi:** 28 de povești de la Radio România Târgu Mureș, Culturalia, MiniPovești și Poveștile Cristinei, plus câte o montare nouă pentru „Lupul Pârcălab” și „Spărgătorul de nuci”.

### Fixed
- Am corectat derularea orizontală din tema Cosmos pe telefoanele înguste.

## [1.26.0] - 2026-11-25

### Added
- **Povești noi:** 6 povești și 8 înregistrări noi de la Teatrul Evreiesc de Stat („Mărțișor” de Sadoveanu, „Papagalul” de Isaac Bashevis Singer, „Ursul păcălit de vulpe” și o a doua lectură a „Poveștii jucăușe”) și Teatrul Municipal Baia Mare („Polul Nord” de Marin Sorescu, „Poveste de Crăciun” după Florence Holbrook, „Atelierul de jucării al lui Moș Crăciun” și „Mickey Mouse și corespondența de Crăciun”).
- Linkuri Wikipedia, Goodreads și portrete noi pentru autorii Isaac Bashevis Singer, Marin Sorescu și Florence Holbrook.

### Fixed
- Verificare completă pe YouTube pentru toate cele 741 de linkuri din catalog: au fost scoase 5 linkuri secundare trunchiate, nepotrivite ca durată sau ascunse, acolo unde existau alte surse complete, și au fost completate credite și ani verificați pentru 4 înregistrări și 2 povești.

### Removed
- **Povești scoase:** „Povestea celor trei copăcei” (Itsy Bitsy) a fost eliminată, fiind o adaptare cu temă religioasă creștină.

## [1.25.5] - 2026-11-25

### Changed
- Am verificat toate cele trei surse noi din 1.25.0 (Teatrul Evreiesc de Stat, Teatrul Arlechino Brașov și Teatrul Municipal Baia Mare) și am adăugat legătura Goodreads pentru autorul Petre Crăciun.

## [1.25.4] - 2026-11-25

### Changed
- Am verificat cele 40 de înregistrări adăugate în 1.25.0 (toate respectă regulile catalogului și merg în player) și am completat rezumate, personaje, teme, ani, dispoziții și vârste pentru 18 dintre poveștile noi, plus legătura Wikipedia pentru „Pasărea de aur”.

### Fixed
- Am scos din lista de legături Wikipedia 11 povești eliminate anterior din catalog.

## [1.25.3] - 2026-11-25

### Added
- În „Noutăți” e acum un buton care reîncarcă pagina, dacă lista nu s-a încărcat.

### Fixed
- Pe telefoanele înguste, „Noutăți” nu mai iese din ecran în lateral.

## [1.25.2] - 2026-11-25

### Changed
- Nota de deasupra ferestrei YouTube spune acum că poveștile se pun pe pauză când minimizezi aplicația și apare doar pe telefon și tabletă.

## [1.25.1] - 2026-11-25

### Added
- Deasupra ferestrei YouTube scrie acum că poveștile de pe YouTube se opresc dacă ieși din aplicație.

## [1.25.0] - 2026-11-25

### Added
- **Povești noi:** 32 de povești și 40 de înregistrări din trei surse noi: „Regatul poveștilor”, povești de Petre Crăciun citite de actorii Teatrului Evreiesc de Stat (între ei Maia Morgenstern), „O după-amiază de poveste” de la Teatrul Arlechino din Brașov și „Povești la gura sobei” de la Teatrul Municipal Baia Mare.

## [1.24.6] - 2026-11-24

### Fixed
- Când închizi playerul, panoul de filtre din „Explorează” coboară din nou până jos, fără să mai trebuiască să derulezi.

## [1.24.5] - 2026-11-24

### Fixed
- În tema Abțibilduri, abțibildurile mari de pe rafturi nu mai au o bandă goală sub text: poza crește cât să le umple.

## [1.24.4] - 2026-11-24

### Added
- La „Noutăți”, versiunile care au scos povești din catalog au acum eticheta „Povești scoase”, la fel cum cele cu povești noi au „Povești noi”.

### Fixed
- Pe calculator, cu playerul pornit, ultimele filtre din „Explorează” nu mai rămân ascunse sub player înainte să derulezi pagina.

## [1.24.3] - 2026-11-24

### Fixed
- „Darul spiridușilor” are din nou pagina ei. E altă poveste a Fraților Grimm decât „Spiridușii” cu cizmarul.
- „Zeii din Olimp – Poseidon” are distribuția episodului, luată de pe eTeatru, nu pe cea a întregului serial.

## [1.24.2] - 2026-11-24

### Changed
- Vârstele, tipul producției, efectele, muzica, temele, personajele și creditele au fost verificate și actualizate la sute de povești și înregistrări, ascultând înregistrările și comparându-le cu sursele.
- Șase povești care erau puse greșit sub alt titlu au acum pagina lor, iar poveștile din înregistrările cu mai multe povești pornesc și se opresc la momentul potrivit.

### Fixed
- Distribuții corectate: „Vulpea albă” are actorii ei, nu pe cei de la „Ochii mamei”, iar la „Fata din dafin” povestitor e Dinu Ianculescu.

### Removed
- **Povești scoase:** Au fost scoase 129 de înregistrări care nu sunt povești pentru copii de până la 10 ani: documentarele „Români de poveste” și „Patrimoniu”, biografii, lecții educative, producții pentru copii mai mari și dubluri.

## [1.24.1] - 2026-11-24

### Changed
- Regulă mai clară: în catalog nu intră înregistrări cu voci generate cu AI, nici măcar pentru un singur personaj dintr-o producție cu actori.

## [1.24.0] - 2026-11-24

### Added
- La „Noutăți”, lângă titlu scrie câte schimbări s-au făcut până acum în aplicație, de exemplu „Noutăți (54 de schimbări)”.

## [1.23.2] - 2026-11-24

### Fixed
- La „Distribuția” de pe pagina unei înregistrări, caseta cu regia, povestitorul și ceilalți nu mai apare goală când înregistrarea are doar actori, și nici lista de actori când are doar regie sau povestitor.

## [1.23.1] - 2026-11-24

### Removed
- Sigla mare de deasupra titlului de pe prima pagină, în toate temele: sigla apărea de două ori, o dată sus, în meniu, și o dată chiar dedesubt.

## [1.23.0] - 2026-11-24

### Added
- Zece teme noi, vesele, pentru copii, care schimbă nu doar culorile, ci și locul lucrurilor pe pagină: Plastilină, Caiet, Galerie, Afiș, Hartă, Cosmos, Jeleu, Vinil, Hârtie și Abțibilduri.
- În Jeleu meniul stă jos, ca într-o aplicație; în Cosmos stă într-o coloană în stânga; în Afiș poveștile sunt un program numerotat, în Hartă o potecă, în Vinil discul iese din copertă și se învârte cât timp asculți.

### Changed
- În meniul „Temă”, temele stau pe două coloane, iar schimbarea limbii e la sfârșit, după o linie.

### Removed
- Temele Băieți și Fete. Cine le alesese vede acum tema Clasică.

## [1.22.1] - 2026-11-24

### Changed
- La poveștile de pe YouTube, video-ul apare acum într-un pătrat mic, de 200×200, în dreapta, deasupra playerului. Pe telefon nu mai ocupă toată lățimea ecranului, iar pe calculator e mai mic decât înainte.

## [1.22.0] - 2026-11-24

### Removed
- Butonul „De ascultat” de la înregistrări și lista „De ascultat” din „Ale mele”. Ce vrei să păstrezi pui la favorite, cu „Salvează”.

### Fixed
- Butonul „Ascultă” e din nou pe pagina unei povești. Versiunea 1.21.2 îl scosese din greșeală.

## [1.21.2] - 2026-11-24

### Added
- În subsolul paginii, în dreapta: „Contact/feedback - liviu.ovh”, cu link spre site-ul autorului.

### Removed
- Butonul „Ascultă” de pe pagina unei povești. Acolo rămâne „Salvează”; fiecare înregistrare din listă are în continuare butonul ei „Ascultă”.

## [1.21.1] - 2026-11-24

### Removed
- **Povești scoase:** Sursa „Legendele Dobrogei” și cele 9 legende rămase de acolo: au fost făcute pentru publicul larg, nu pentru copii.

## [1.21.0] - 2026-11-24

### Added
- Poveștile scrise de mai mulți autori îi arată pe fiecare separat, cu pagina lui, de exemplu Sanda Socoliuc și Vasile Socoliuc sau Charles și Mary Lamb.
- 70 de povești care nu aveau rezumat au acum unul, scris după ce s-a ascultat înregistrarea.

### Changed
- Catalogul e pentru copii de până la 10 ani: filtrul de vârstă se oprește la 10 ani, iar vârstele recomandate au fost verificate după sursă și după conținut (51 corectate).
- O sursă trebuie să aibă cel puțin 5 înregistrări. „Teatru Subtitrat” a rămas cu 4 și nu mai apare.

### Removed
- **Povești scoase:** Poveștile profund religioase: cele despre Iisus, Nașterea Domnului, sfinți sau alte credințe (28 de povești).
- **Povești scoase:** Poveștile care sunt pentru copii mai mari sau adulți, după ce au fost verificate: „Hanul Ancuței”, „Luceafărul”, „Călin (file din poveste)”, „Cocoșatul de la Notre-Dame”, „Meșterul Manole” și altele.
- **Povești scoase:** Înregistrările care nu mai porneau în player: 14 videoclipuri YouTube care nu mai pot fi redate pe alte site-uri și 14 fișiere LaTimp pe care site-ul lor nu le mai dă altor site-uri.

### Fixed
- 5 înregistrări puse de două ori și 2 povești dublate (de exemplu „Feciorul cel vrednic” e „Zâna Zorilor”) sunt acum una singură.
- 248 de roluri din distribuții au acum diacritice, iar câteva titluri și autori au fost corectați.
- „Mărășești” a revenit: e de pe un disc pentru elevii de clasa a III-a.

## [1.20.2] - 2026-11-23

### Fixed
- Pe telefon, în modul „Versiune pentru desktop” sau cu pagina mărită cu două degete, playerul stă acum jos pe ecran, la mărimea obișnuită, în loc să dispară sau să se miște.

## [1.20.1] - 2026-11-23

### Removed
- **Povești scoase:** Au fost scoase 48 de povești nepotrivite pentru copii: satire și comedii pentru adulți, povești despre sinucidere, crimă sau infidelitate, legende dobrogene prea dure și cele opt monologuri 13+ de la 3g RadioActiv.
- Sursele 3g RadioActiv și Teatrul Stela Popescu nu mai apar, pentru că au rămas cu trei înregistrări sau mai puțin.

### Fixed
- 13 povești care erau de fapt aceeași poveste sub alt titlu au fost unite, de exemplu „Spiridușii” și „Darul spiridușilor” sau „Rapunzel” și „Sălățica”.
- Același actor nu mai apare cu două nume diferite (de exemplu Florian Pittiș și Florian Pitis), iar „X și alții” nu mai e tratat ca un singur nume.
- Unele înregistrări mai grele, ca „Barbă Albastră”, „Oliver Twist” sau „Hanul Ancuței”, au acum o vârstă recomandată mai mare.
- Titluri corectate: „Cei trei mușchetari”, „Penelul fermecat” și altele.

## [1.20.0] - 2026-11-23

### Added
- Butonul „Surprinde-mă!” e acum și în bara de sus și în player: pornește o poveste la întâmplare din tot catalogul.

### Changed
- Butonul de limbă (RO/EN) s-a mutat în meniul „Temă”.

## [1.19.2] - 2026-11-23

### Removed
- **Povești scoase:** Au fost eliminate cele 16 înregistrări LibriVox în engleză, sursa și cele 9 povești care nu aveau alte înregistrări.

## [1.19.1] - 2026-11-23

### Fixed
- Aplicația se încarcă și când nu se cunoaște dispoziția unei înregistrări; metadatele necunoscute nu mai apar ca rânduri goale.
- Marcajul „≈” apare pentru clasificările estimate din înregistrările noi.
- Au fost completate rezumate, teme și personaje acolo unde sursele le confirmă.

## [1.19.0] - 2026-11-23

### Added
- **Povești noi:** 71 de povești și 93 de înregistrări noi din Gong, Culturalia, LaTimp.eu, Povești Alese, MiniPovești, LibriVox, Teatru pe Vinil, Teatrul Colibri, Teatrul Stela Popescu și Internet Archive.
- 111 linkuri verificate au fost adăugate la înregistrări existente.

### Removed
- **Povești scoase:** Au fost scoase sursele cu mai puțin de trei înregistrări și cele trei înregistrări care existau doar acolo.

## [1.18.0] - 2026-11-23

### Added
- Filtru nou de durată: „sub 6 min”. Opțiunea „sub 15 min” a devenit „6–15 min”.

## [1.17.0] - 2026-11-23

### Changed
- Aplicația pornește mai repede. Pe un telefon obișnuit, pagina principală apare cu aproape o treime mai devreme, iar după o actualizare a aplicației se descarcă de zece ori mai puțin, pentru că lista poveștilor rămâne salvată în browser.
- Căutarea răspunde pe loc la fiecare literă, chiar și cu greșeli de scriere. Până acum o literă putea dura aproape o secundă.
- Fonturile vin chiar de pe site-ul Povesteca, nu de la Google. Pagina nu mai așteaptă după alt site, iar Google nu mai află cine intră. Literele arată la fel.

## [1.16.1] - 2026-11-23

### Added
- Fotografii noi cu licențe libere pentru nouă autori, actori și muzicieni din catalog, fiecare cu autor, licență și link către sursă pe pagina persoanei.

### Changed
- Pe lângă licențele Creative Commons deja acceptate, pozele pot veni acum și sub Public Domain Mark, GFDL, Free Art License sau Open Government Licence.

## [1.16.0] - 2026-11-23

### Added
- **Povești noi:** 35 de povești interpretate de actori, din arhiva Radio România de pe LaTimp.eu și seria 3g HUB „S-a întâmplat într-o joi” (8 piese).
- În înregistrările 3g HUB apare și creditul pentru realizarea sunetului.

### Removed
- **Povești scoase:** Au fost scoase cele 7 înregistrări inCAP care se ascultau doar pe SoundCloud.

## [1.15.7] - 2026-11-23

### Fixed
- Cele 19 povești din „Cutiuța cu povești” au acum rezumate reale, iar înregistrările au regia, muzica și rolurile completate de pe disc; „Fiii Soarelui” are anul corect, 2005.

## [1.15.6] - 2026-11-23

### Changed
- Pe pagina înregistrării, nota actuală și stelele pentru vot („Cum ți s-a părut?”) stau acum pe aceeași linie pe ecranele late.

## [1.15.5] - 2026-11-23

### Changed
- Internet Archive nu mai este sursa implicită atunci când o înregistrare există și ca audio direct sau pe YouTube; sursele de studio pornesc primele, iar Internet Archive rămâne ca rezervă.
- La egalitate între mai multe înregistrări ale aceleiași povești, sursele audio directe și YouTube sunt preferate față de Internet Archive.

### Removed
- Rândul „Redare” și nota despre blocarea ecranului la YouTube au fost scoase de pe pagina înregistrării.

## [1.15.4] - 2026-11-23

### Fixed
- Trei personaje din înregistrarea „Alma” (Metina, Licia, Khan) adăugate pe pagina poveștii.

 - 2026-11-23

### Changed
- Metadatele au fost verificate poveste cu poveste și înregistrare cu înregistrare: 688 de rezumate, 652 de liste de personaje, 358 de ani de poveste, 286 de ani de înregistrare și 369 de distribuții și regii completate sau corectate.
- 350 de înregistrări au primit coperta discului sau a videoclipului original.
- Origini noi în filtre: slovacă, olandeză, galeză, braziliană, letonă, slovenă, austriacă, cipriotă, mexicană, croată și australiană.

### Fixed
- Ani greșiți („Fram, ursul polar” 1932, „Sarea în bucate” 1887, „Scufița Roșie” 1961, „Palatul de cleștar” 1884), ani de reeditare confundați cu anul producției și durate de secvențe.
- Linkuri moarte și un link YouTube care ducea la altă producție.
- „Cei doi prieteni” a fost unit cu „Prietenul devotat”, iar „Câtă muncă adunată!” cu varianta de pe disc.
- „Povestea lui Moș Crăciun” (1994, de Maria Ioana Vasiloiu) a fost separată de adaptarea A Fost Odată.

## [1.15.2] - 2026-11-23

### Changed
- Listele „Altă sursă” și viteza din player, „Ordine” și filtrul „Vârstă” se deschid acum în culorile temei, ca listele din filtre, nu în lista standard a telefonului.

## [1.15.1] - 2026-11-23

### Changed
- Pe telefon, bara de derulare din player ocupă acum tot rândul, de la stânga la dreapta, iar butoanele stau sub ea. E mai ușor să sari exact unde vrei în poveste.

## [1.15.0] - 2026-11-23

### Added
- Poți pune la favorite și **oameni** (autori, actori, regizori), **surse** și **discuri sau serii**, cu inima de pe pagina lor. Le găsești în **Ale mele**, lângă poveștile și înregistrările salvate. Totul rămâne doar în browser, fără cont.
- În **Ale mele**, butonul **Surprinde-mă din favorite** pornește o înregistrare la întâmplare din tot ce ai la favorite.

### Changed
- 185 de povești au primit rezumate adevărate, scrise după descrierea de la sursă sau după textul poveștii. Rezumatele copiate de pe YouTube („I have no intent to sell…”) și cele de forma „Poveste: „Titlu”.” au dispărut. Unde nu se știe despre ce e povestea, pagina nu mai arată niciun rezumat.
- Rezumatele care nu aveau diacritice le au acum.
- 21 de colecții și discuri au primit o descriere.

### Fixed
- „Moșneagul și merii” (disc) arăta o durată de 26 de secunde. Acum arată 4 minute, cât are înregistrarea.
- Originea poveștilor rrome apare acum ca „rromă”, nu „romani”.

## [1.14.0] - 2026-11-23

### Added
- **Povești noi:** 40 de titluri și 42 de înregistrări noi, printre care toate cele 20 de spectacole din „Legendele Dobrogei”, primele trei episoade din „Aventurile lui Jonathan Gullible” și seria „Prezent! REscris”.
- „Prințesa Curcubeu”, „Muntele de sticlă”, „Broscoiul” și alte montări radiofonice, plus noi linkuri de rezervă pentru „Muck cel mic” și „Aventura Căpitanului Vic”.

### Changed
- Poveștile disponibile pe SoundCloud se deschid la sursă prin butonul „Deschide la sursă”.

## [1.13.1] - 2026-11-23

### Added
- Legături noi spre Wikipedia și Goodreads pentru povești, autori și oamenii din distribuție: 296 de povești au acum link Wikipedia (față de 68), 373 au pagină Goodreads (față de 29), 553 de persoane au articol Wikipedia și 202 autori au pagină Goodreads.
- 117 fotografii noi cu licențe permisive pentru autori, actori și regizori (405 persoane cu poză în total), din Wikimedia Commons, Arhiva Națională de Filme (Culturalia) și Flickr, fiecare cu autor, licență și link către sursă la finalul paginii persoanei.

### Changed
- Subsolul paginilor de persoane arată acum numele real al sursei fotografiei (Wikimedia Commons, Culturalia, Flickr etc.) și licența tradusă corect, iar pozele care nu se mai încarcă se ascund discret.

### Fixed
- Scoase potriviri greșite din Wikidata (de exemplu *Dumitru Petrescu* sau *Alexandru Minculescu*) și adăugate articole Wikipedia în limba română pentru români și povești românești, respectiv engleză pentru restul.

## [1.13.0] - 2026-11-23

### Added
- **Povești noi:** 85 de înregistrări din Fonoteca de Aur **Radio Moldova (Teleradio-Moldova)** — 25 de spectacole integrale de teatru radiofonic pentru copii (*Teatru la microfon*, printre care *Aventurile lui Tom Sawyer*, *Insula misterioasă*, *Peppi Ciorap-Lung*, *Mica Vrăjitoare*, *Crăița Florilor / Degețica*, *Pinguinul Apolodor* și *Mowgli*) și 60 de povești scurte de seară din seria *Povestea de seară* (Spiridon Vangheli cu *Guguță*, Grigore Vieru, Ion Druță, Ion Creangă, Frații Grimm, Gianni Rodari, Dumitru Matcovschi, Nicolae Dabija, Aureliu Busuioc și povești populare).
- Redare directă în pagină pentru fluxuri audio HLS (`.m3u8`), astfel încât înregistrările Radio Moldova merg direct în player, cu derulare, viteză și temporizator de somn, fără reclame.
- Cinci colecții noi (*Radio Moldova – Teatru la microfon pentru copii*, *Radio Moldova – Povestea de seară*, *Baba Dochia – Trei legende românești*, discul Electrecord `EXC 401` și *Povestiri din provincia de altădată*), plus fotografii și legături noi din Wikidata pentru autorii și actorii adăugați.

### Changed
- Înregistrările care legau mai multe povești într-un singur fișier audio direct au fost împărțite în povești separate, cu pornire și oprire automată la secunda potrivită: cele trei legende *Baba Dochia* (*Fata de împărat*, *Soacra și nora*, *Lâna albă*, cu oglinzi YouTube individuale pentru primele două și regia corectată la Vasile Manta), cele patru povestiri de Lev Tolstoi de pe discul `EXC 401` (*Un singur fiu*, *Ceașca spartă*, *Bunicul și nepotul*, *Moșneagul și merii*) și cele două schițe de Ion Agârbiceanu (*Milionul* și *Cum ne înșelăm*).

### Fixed
- Pentru poveștile aflate în mijlocul unei înregistrări mai lungi, playerul pornește acum sigur de la începutul poveștii alese, arată durata și progresul ei reale, iar butonul „Continuă de la…” și barele din „Continuă să asculți” și „Istoric” afișează poziția corectă în poveste.

## [1.12.2] - 2026-11-23

### Changed
- Pe pagina poveștii, personajele și genul se pot apăsa, ca originea și temele: duc în **Explorează** la toate poveștile cu același personaj sau din același gen.
- Pe pagina înregistrării se pot apăsa și tipul, interpretarea, muzica, efectele sonore și atmosfera.

### Fixed
- Paginile unor colecții noi (de exemplu *MiniREACTOR & Radio Cluj* sau *Aventurile lui Pippin cel Curios*) rămâneau goale. Acum se deschid.

## [1.12.1] - 2026-11-23

### Fixed
- **Surprinde-mă!** de pe prima pagină alege acum din toate poveștile. Până acum folosea, fără să se vadă, ultimele filtre alese în **Explorează**, așa că dădea des aceleași câteva.
- Fiecare poveste are aceeași șansă, oricâte înregistrări ar avea, iar una nu se repetă până nu le-a dat pe toate. Cele ascultate deja vin la urmă.

## [1.12.0] - 2026-11-23

### Added
- Filtrul **Distribuție și regie** în **Explorează**: alegi un actor, un narator, un regizor sau compozitorul și vezi doar înregistrările la care a lucrat. Lângă fiecare nume scrie la câte înregistrări apare.

### Changed
- Listele foarte lungi din filtre arată primele 300 de nume, ca să se deschidă repede și pe telefon. Pe ceilalți îi găsești scriind câteva litere.

## [1.11.0] - 2026-11-23

### Added
- **Povești noi:** 43 de povești și 56 de înregistrări din cinci surse noi de teatru radiofonic și povești dramatizate — **MiniREACTOR & Radio Cluj** (6 spectacole radiofonice contemporane în regia Selmei Dragoș), **Teatrul „Colibri” Craiova** (6 adaptări de teatru radiofonic de Adriana Ioncu), **Asociația Arteka** (*Aventura Căpitanului Vic în Lumea Reală* și *Hermann*, audio direct MP3), **Cutiuța cu povești & Povești ascultătoare** (albumele cu Florin Piersic, Daniela Nane, Florin Piersic Jr., Iurie Darie, Anca Pandrea și Damian Victor Oancea) și **Pippin cel Curios** (11 povești audio dramatizate pe roluri despre patrimoniu).
- Spectacolul *Fereastra care n-avea somn* de Selma Dragoș (regia Mihnea Chelaru, 2025) de pe **eTeatru** și montarea radiofonică *Un Paște fericit!* (cu Ruxandra Sireteanu, Marius Rizea și Mircea Constantinescu).
- Șapte colecții noi pentru seriile și albumele adăugate, plus fotografii și legături noi din Wikidata pentru actorii și autorii noi.

### Changed
- Oglinzi YouTube suplimentare de rezervă pentru *Papuciada*, *Țugulea* și *Legenda ouălor roșii* (completată cu anul 1993 și restul distribuției).

## [1.10.1] - 2026-11-23

### Changed
- Pagina **Surse** arată sus câte surse sunt în total și câte povești și înregistrări au împreună.
- Pe telefon, totalurile de sub titluri nu se mai rup între număr și cuvânt.

## [1.10.0] - 2026-11-23

### Added
- Lângă fiecare nume din listele de filtre scrie câte sunt: câte povești are un autor sau un personaj, câte înregistrări are o sursă sau un disc.
- Pagina unei surse arată sus câte povești și câte înregistrări are.
- Poveștile cu mai multe înregistrări arată pe card câte sunt.
- Titlurile secțiunilor arată câte elemente au, ca **Înregistrări (175)** sau **Povești (33)**, pe paginile surselor, colecțiilor, oamenilor, în **Explorează** și în **Ale mele**.

## [1.9.0] - 2026-11-23

### Added
- **Povești noi:** pistele individuale de pe discurile Electrecord (*Păsările de lut*, *Întoarcerea cerbilor*, *Oglinda năzdrăvană*, *Alma*, *Voinicul Bob de Grâu*, *Marele duel Volta–Galvani*, *Iarnă ca-n poveste*, *O pățanie cu un toc*, *Guturaiul*, *Câtă muncă adunată!*, *Cri-Cri*, *Rodica Lăcomica*, *O întâmplare în pădure*, *Toomai și elefanții* și *Fata moșului cea cuminte și harnică* de Frații Grimm), în locul fișierelor lungi în care erau lipite mai multe povești.
- Cine citește povestea la **A Fost Odată** (~170 de înregistrări), distribuțiile complete pentru spectacolele în mai multe episoade de pe **eTeatru** (*Cărțile de lut*, *Tabloul cel viu*, *Ileana Cosânzeana și Ionică Făt-Frumos*, *Andilandi*), precum și autorii, regizorii și adaptatorii lipsă din fișele surselor.

### Changed
- Înregistrările care adunau mai multe povești pe aceeași bandă (*Recitindu-l pe Creangă*, *Poveștile Șeherezadei*, *Povești despre Iisus*, *Ciocănituri în fereastră și O veveriță care zboară*) sunt acum împărțite pe fiecare poveste în parte, iar playerul arată și redă doar durata poveștii alese.
- Cele 11 lecturi de seară ale actriței **Elena Pop** din *Arhiva Radio România* poartă acum titlurile, autorii și anii reali ai fiecărei povești (*Cine le va găsi?*, *Cocoșelul Timotei*, *Pricoliciul Alandala*, *Spiridușul*, *Fluturele*, *Fetița din ploaie*, *O poveste de necrezut*, *Ciobul de sticlă*, *Deochiatul*, *Pescarul*, *O faptă bună*).
- Poveștile și înregistrările dublate dintre surse au fost reunite într-o singură intrare cu mai multe linkuri, iar numele actorilor, regizorilor și autorilor au fost unificate.

### Fixed
- Distribuțiile inversate dintre *David Copperfield* (1954) și *Oliver Twist* (1954), precum și linkurile amestecate între *Punguța cu doi bani* (1963 / 2003), *Povestea unui om leneș* și *Amintiri din copilărie* (capitolele 1 și 2).

### Removed
- **Povești scoase:** Trei înregistrări cu voci sintetice (AI) și două înregistrări de amatori care nu respectau regulile catalogului.

## [1.8.0] - 2026-11-23

### Added
- Filtru după **personaj** în **Explorează**: Lupul, Capra, Harap-Alb și ceilalți.
- Filtrul **Arată**, cu **Povești** sau **Înregistrări**, pentru când vrei să vezi doar una dintre ele.
- În listele lungi din filtre (autor, personaj, sursă, disc, origine) poți scrie câteva litere și rămân doar numele potrivite: „ion” lasă Ion Creangă, Ion Luca Caragiale și ceilalți Ion.

### Changed
- În **Explorează** apar întâi poveștile, apoi înregistrările. Când cauți „capra”, vezi mai întâi povestea, iar dedesubt toate înregistrările ei.
- Listele din filtre au culorile temei alese, nu mai sunt lista simplă a browserului.
- Butonul **Altă sursă** din player deschide lista surselor, ca să o alegi direct pe cea dorită, nu una după alta.
- Pe tema Băieți, rezultatele din **Explorează** stau pe două coloane lângă filtre, ca titlurile să aibă loc.

## [1.7.0] - 2026-11-23

### Added
- În **Explorează** există ordinea **La întâmplare**.

### Changed
- **Explorează** se deschide acum cu înregistrările amestecate la întâmplare, în altă ordine la fiecare vizită, ca să dai mereu peste altceva. Ordinea rămâne aceeași cât răsfoiești, iar când cauți ceva, primele sunt tot cele mai potrivite.

## [1.6.1] - 2026-11-23

### Changed
- Prima pagină spune mai clar ce e Povesteca: povești pentru copii făcute ca să fie ascultate, jucate de actori, cu regie, muzică și efecte sonore.
- Pe telefon, bara playerului lasă loc titlului. Celelalte surse ale unei înregistrări se aleg de pe pagina ei sau din **Noapte bună**.
- Când o înregistrare are două linkuri pe aceeași platformă, butoanele lor sunt numerotate („Internet Archive 1”, „Internet Archive 2”).

### Fixed
- Pe pagina poveștii, etichete ca **Origine** și **Despre ce e** stau acum pe același rând cu valorile lor.
- Pe tema Fete, un rând de povești care nu e plin stă centrat, iar iconițele de pe înregistrări sunt aliniate cu textul.
- Iconița de lângă numele actorilor stă lângă primul rând, nu la mijlocul listei.
- Butoanele de sursă și **Altă sursă** se apasă mai ușor cu degetul.
- Pe telefoanele de 360 px, **Explorează** și **Noapte bună** încap pe același rând.

## [1.6.0] - 2026-11-23

### Added
- **Viteza de redare** în player: butonul „1×”, lângă lună, schimbă viteza de la 0,5× la 2×, din sfert în sfert. Merge și pe YouTube, și pe fișierele audio, iar viteza aleasă rămâne și la următoarea poveste.

### Changed
- Pe telefon, butonul „Altă sursă” din player e mai scurt, ca să încapă lângă viteză.

## [1.5.1] - 2026-11-23

### Changed
- Pe prima pagină, rafturile **Pentru seara asta**, **Teatru radiofonic**, **Cu mulți actori** și **Povești scurte** arată alte povești la fiecare vizită, alese la întâmplare. Cât navighezi prin site rămân aceleași, ca să le găsești când te întorci.

## [1.5.0] - 2026-11-23

### Added
- **Povești noi:** catalogul ajunge la 1.178 de povești și 1.452 de înregistrări din 19 surse gratuite. Au intrat șase surse noi — Teatrul de Păpuși „Puck” Cluj-Napoca, Teatrul „Gong” Sibiu (inclusiv *Trilogia Creangă*, *Trilogia Petre Ispirescu* și *Povești de iarnă* cu Marian Râlea), *Somnoroși Povești Audio* (episoadele gratuite cu Mihaela Tatu), Opera Comică pentru Copii (*Povești cu Bubu*), Teatrul Ion Creangă și arhiva de teatru radiofonic Ady Magdici — plus completări pe eTeatru, Arhiva Radio România, A Fost Odată, Oameni mici și mari, Teatru Radiofonic, Teatru pe Vinil, Teatru Subtitrat și Electrecord.
- 19 colecții noi (între care *Harap-Alb* și *Un colind de Crăciun* de la Teatrul „Puck”, seriile Teatrului „Gong”, *Hanul Ancuței*, *Povești cu Bubu* și seriile Teatrului Ion Creangă).
- Pagini și legături noi cu fotografii, Wikipedia și Goodreads pentru actorii, autorii și cărțile adăugate.

### Changed
- 176 de oglinzi de rezervă adăugate pentru înregistrări existente (inclusiv videoclipurile oficiale Electrecord), cu sursele directe fără reclame mereu primele, ca povestea să pornească și când un link dispare.

### Fixed
- 32 de povești și 28 de înregistrări duplicate au fost comasate fără să se piardă niciun link, iar titlurile, autorii, originile și rezumatele greșite au fost corectate.
- Numele de actori și autori scrise în mai multe feluri (cu sau fără diacritice) duc acum la aceeași pagină.
- Linkurile stricate spre paginile Itsy Bitsy și Arhiva Radio România din pagina **Surse** au fost reparate.

## [1.4.1] - 2026-11-22

### Changed
- Regulă nouă pentru catalog: aceeași înregistrare găsită și pe altă platformă se adaugă ca sursă în plus, ca povestea să pornească și când un link dispare. Primul vine linkul fără reclame.

## [1.4.0] - 2026-11-22

### Added
- O pagină pentru fiecare om din catalog: autori, actori, naratori, regizori. Arată poveștile scrise și înregistrările în care apare, iar unde se poate, o fotografie cu licență liberă și linkuri spre Wikipedia și Goodreads.
- Fotografii mici lângă numele din distribuție.
- Linkuri spre carte (Wikipedia, Goodreads) pe pagina poveștilor care au una.

### Changed
- Pagina autorului a devenit pagina omului: arată și înregistrările în care autorul joacă sau regizează.

## [1.3.0] - 2026-11-22

### Added
- O **variantă întunecată** pentru toate cele trei teme. Pornește singură când telefonul sau tableta e pe modul întunecat, sau când folosești extensia Dark Reader, care atunci lasă pagina în pace în loc s-o recoloreze.

### Fixed
- Cu modul întunecat al browserului sau cu Dark Reader, culorile, bara de derulare și butoanele nu mai arată stricat.

## [1.2.3] - 2026-11-22

### Changed
- Pe telefon apar acum și butoanele **Înapoi 15 secunde** și **Înainte 30 de secunde** din player.

### Fixed
- Bara de derulare din player merge cu degetul și pe iPhone și iPad: apeși oriunde pe ea ca să sari acolo, sau o tragi. E mai groasă și mai ușor de văzut, iar cât ții degetul pe ea nu mai sare înapoi.

## [1.2.2] - 2026-11-22

### Changed
- Pe prima pagină, **Explorează** stă acum lângă **Surprinde-mă!** și **Noapte bună**, ca să ajungi la toate poveștile și filtrele dintr-o apăsare.

## [1.2.1] - 2026-11-22

### Changed
- Regulile catalogului sunt scrise acum și pentru cine lucrează la proiect: intră doar înregistrări jucate de actori, cu linkuri verificate și fără date inventate.

## [1.2.0] - 2026-11-22

### Added
- **Povești noi:** catalogul ajunge la 931 de povești și 1070 de înregistrări din 13 surse gratuite și fără reclame (plus canalele YouTube selectate), acoperind eTeatru (Teatrul Național Radiofonic), Arhiva Radio România, arhiva deschisă Culturalia („Pe unde”), discuri Electrecord și Povești Audio Vinil de pe Internet Archive, A Fost Odată, Oameni mici și mari, Teatru Subtitrat, Teatru pe Vinil și Itsy Bitsy & Leon Magdan.
- **Redare audio directă** în playerul aplicației pentru fișiere MP3 de la eTeatru, Radio România, Culturalia, A Fost Odată și Oameni mici și mari, cu derulare, reluare de unde ai rămas și temporizator cu stingere treptată.
- **Pagină de autor**: poți apăsa pe numele autorului pe pagina unei povești sau a unei înregistrări ca să vezi toate poveștile lui într-un loc.
- **Genuri și filtre noi** în **Explorează**: **Legendă**, **Biografie** și filtrul de **Origine** (românească, germană, franceză, orientală și altele).
- **Anul poveștii** lângă **Anul înregistrării**, ca să vezi separat când a fost scrisă povestea și când a fost jucată la radio.
- **Colecții noi** de discuri Electrecord și serii complete (*Zeii din Olimp*, *Andilandi*, *Cartea cu jucării*, *Noapte bună, copii!*, *Români de poveste*, *Patrimoniu*, *Jules Verne – Teatru Radiofonic*, *Misiunile lui Itsy și ale lui Bitsy*).

### Changed
- **Explorează** și paginile surselor încarcă rezultatele în tranșe de câte 48, ca răsfoirea să rămână rapidă și după extinderea catalogului.
- Când aceeași înregistrare apare pe mai multe surse (eTeatru, Internet Archive, Radio România sau YouTube), toate oglinzile rămân vizibile și pot fi pornite cu un click, cu buton „Altă sursă” direct în player în caz că una nu merge; eventualele dubluri încărcate separat primesc marcajul „Posibil duplicat”.

### Fixed
- Corectări de diacritice și distribuții pe înregistrările existente, completate cu distribuțiile originale pentru spectacolele din 1958–2003.
- Verificarea paginilor de poveste nu mai presupune existența obligatorie a listei de personaje atunci când o poveste nu o are.

## [1.1.0] - 2026-11-22

### Added
- Pagina **Surse**, în meniul de sus, cu arhivele și canalele de unde vin poveștile și cu regulile după care intră o poveste în catalog.
- **Noutăți**: lista schimbărilor, deschisă din subsolul paginii.

### Changed
- Titlurile folosesc un font care are toate literele românești, așa că „ă”, „ș” și „ț” nu mai arată altfel decât restul literelor.
- Pe pagina **Ale mele**, poveștile și înregistrările salvate stau într-o singură listă, **Salvate**.
- **Explorează** arată o singură listă de rezultate, fără comutatorul între povești și înregistrări.
- Prima pagină nu mai afișează câte povești și înregistrări sunt.
- Raftul **Pentru seara asta** și pagina deschisă din **Vezi toate** arată aceleași povești liniștite, de la cea mai scurtă.
- Pe telefoanele înguste, butonul de limbă (EN/RO) se mută în meniul **Temă**, ca meniul de sus să încapă pe ecran.
- Înregistrările care n-au copertă la sursă arată inițiala poveștii pe un fundal colorat, nu o formă de undă neagră.
- Butoanele de filtre, etichetele și numele din distribuție se apasă mai ușor pe telefon.

### Fixed
- Pe pagina unei înregistrări, doar butonul principal devine **Pauză** cât timp merge povestea. **De la început** rămâne neschimbat.
- Listele lungi din filtre (autor, sursă, disc) încap în panou și nu mai trebuie derulat într-o parte.
- Cât timp merge o poveste, playerul nu mai acoperă finalul panoului de filtre.
- Meniul de sus nu mai iese din ecran pe telefoanele mici și la unele lățimi de tabletă.
- Pe telefon, butoanele **Înainte** și **Următoarea** de pe discuri, cu titluri lungi, nu mai ies din ecran.
- Enter în căutarea din **Explorează** nu mai șterge filtrele alese.
- Butonul de ascultare merge din nou după ce o înregistrare n-a pornit.
- Coperta din player nu mai rămâne goală când treci la altă poveste.
- O inimă sau o schimbare făcută chiar înainte să închizi pagina se păstrează.
- În modul **Noapte bună**, tastatura rămâne în fereastra lui și revine unde era după închidere. Un video YouTube rămâne vizibil deasupra ecranului întunecat, cum cer regulile YouTube.
- Cititoarele de ecran aud numele butoanelor din meniul de sus pe telefon, nu mai citesc toată lista la fiecare filtru și pornesc de la începutul paginii după fiecare schimbare de pagină.

### Removed
- Filtrul **Producții bogate** și ordonarea după producție. Spuneau același lucru ca filtrul **Interpretare**, doar mai neclar.
- Lista de surse din subsolul paginii. Sursele au acum pagina lor.

## [1.0.0] - 2026-11-22

### Added
- Bibliotecă de povești audio în limba română: teatru radiofonic și discuri de povești publicate pe Internet Archive și YouTube.
- **Povești noi:** 62 de povești, în 73 de înregistrări, cele mai multe de pe discuri Electrecord digitizate.
- Căutare care merge și fără diacritice, și cu mici greșeli de scriere, plus filtre și mai multe feluri de ordonare.
- Player în pagină, care ține minte unde ai rămas, și modul **Noapte bună**, cu temporizator.
- Favorite, lista **De ascultat** și istoric, păstrate în browser.
- Voturi de la 1 la 5 stele, comune tuturor vizitatorilor.
- Trei teme (Clasică, Băieți, Fete) și interfață în română sau în engleză.
