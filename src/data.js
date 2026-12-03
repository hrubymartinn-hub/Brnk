// ===== Rytmy, písničky, lekce =====
// Tokeny: D = úder dolů, U = nahoru (1.–3. struna), - = naprázdno, B = basa (kořen), b = střídavá basa, 1–6 = jednotlivá struna
const PAT = {
  down4:  { n: 'Jen dolů', lvl: 1, beats: 4, sub: 2, s: 'D-D-D-D-' },
  du8:    { n: 'Dolů – nahoru', lvl: 1, beats: 4, sub: 2, s: 'DUDUDUDU' },
  folk:   { n: 'Folk ↓ ↓↑ ↑↓↑', lvl: 1, beats: 4, sub: 2, s: 'D-DU-UDU' },
  rock:   { n: 'Rock ↓ ↓ ↓↑↓↑', lvl: 2, beats: 4, sub: 2, s: 'D-D-DUDU' },
  bass2:  { n: 'Basa – brnk', lvl: 3, beats: 4, sub: 2, s: 'B-D-b-D-' },
  bass:   { n: 'Basa – brnk ↑', lvl: 3, beats: 4, sub: 2, s: 'B-DUb-DU' },
  reggae: { n: 'Reggae (na „a“)', lvl: 3, beats: 4, sub: 2, s: '-U-U-U-U' },
  waltz:  { n: 'Valčík 3/4', lvl: 3, beats: 3, sub: 2, s: 'B-D-D-' },
  waltz2: { n: 'Valčík 3/4 ↑', lvl: 3, beats: 3, sub: 2, s: 'B-DUDU' },
  arp68:  { n: 'Arpeggio 6/8', lvl: 4, beats: 2, sub: 3, s: 'B32123' },
  w16:    { n: '16tiny (Wonderwall)', lvl: 5, beats: 4, sub: 4, s: 'D-D-D-DU-UD-D-DU' },
};

// Akordové průběhy (zjednodušené pro výuku, bez textů). Takt se dvěma akordy = půl taktu každý.
const SONGS = [
  // --- úroveň 1 ---
  { id: 'horse', yt: 'na47wMFfQCo', t: 'A Horse With No Name', a: 'America', o: 'int', bpm: 122, p: 'folk',
    sec: [['Sloka', ['Emi','Emi','D6/9','D6/9','Emi','Emi','D6/9','D6/9']], ['Refrén', ['Emi','Emi','D6/9','D6/9','Emi','Emi','D6/9','D6/9']]], form: [0,1,0,1],
    tip: 'Celá písnička jsou jen dva akordy a dva prsty, které se posouvají.' },
  { id: 'pavlinka', t: 'Pavlínka', a: 'Jan Nedvěd', o: 'cz', bpm: 92, p: 'folk',
    sec: [['Sloka', ['Ami','Ami','Ami','E7','E7','E7','E7','Ami']]], form: [0,0,0,0],
    tip: 'Ideální první česká písnička – jen Ami a E7.' },
  { id: 'skakal', t: 'Skákal pes', a: 'lidová', o: 'cz', bpm: 100, p: 'down4',
    sec: [['Sloka', ['C','C','G7','C','C','C','G7','C']]], form: [0,0],
    tip: 'Dětská klasika na dva akordy. Na ukulele jeden z prvních hmatů.' },
  { id: 'holka', t: 'Holka modrooká', a: 'lidová', o: 'cz', bpm: 92, p: 'folk',
    sec: [['Sloka', ['C','C','G7','C','C','C','G7','C']]], form: [0,0,0],
    tip: 'Lidovka na C a G7 – přechod mezi nimi je základ doprovodu.' },
  // --- úroveň 2 ---
  { id: 'knockin', yt: 'rm9coqlk8fY', t: "Knockin' on Heaven's Door", a: 'Bob Dylan', o: 'int', bpm: 69, p: 'folk',
    sec: [['Sloka', ['G','D','Ami','Ami','G','D','C','C']], ['Refrén', ['G','D','Ami','Ami','G','D','C','C']]], form: [0,1,0,1],
    tip: 'Pomalé tempo, čtyři akordy, každý celý takt. Klasika k prvnímu táboráku.' },
  { id: 'pocity', yt: 'tLRZf-ekllA', t: 'Pocity', a: 'Tomáš Klus', o: 'cz', bpm: 112, p: 'folk',
    sec: [['Sloka', ['G','D','Emi','C','G','D','Emi','C']], ['Refrén', ['G','D','Emi','C','G','D','Emi','C']]], form: [0,1,0,1],
    tip: 'Celou dobu dokola G – D – Emi – C.' },
  { id: 'standbyme', yt: 'z5i9vT8wGY8', t: 'Stand by Me', a: 'Ben E. King', o: 'int', cap: 2, bpm: 118, p: 'rock',
    sec: [['Sloka', ['G','G','Emi','Emi','C','D','G','G']]], form: [0,0,0,0],
    tip: 'Originál je v A dur – s kapodastrem na 2. pražci hraješ s nahrávkou. Bez něj vypni přepínač Kapodastr.' },
  { id: 'zombie', yt: '6Ejga4kJUts', t: 'Zombie', a: 'The Cranberries', o: 'int', bpm: 84, p: 'rock',
    sec: [['Sloka', ['Emi','C','G','D','Emi','C','G','D']]], form: [0,0,0,0],
    tip: 'Ve 2. polovině D můžeš zkusit D/Fis – palec na 6. strunu, 2. pražec.' },
  { id: 'countryroads', yt: '1vrEljMfXYo', t: 'Take Me Home, Country Roads', a: 'John Denver', o: 'int', cap: 2, bpm: 82, p: 'folk',
    sec: [['Sloka', ['G','Emi','D','C','G','Emi','D','C']], ['Refrén', ['G','D','Emi','C','G','D','C','G']]], form: [0,1,0,1],
    tip: 'Originál zní o tón výš – s nahrávkou hraj s kapodastrem na 2. pražci.' },
  { id: 'browneyed', yt: 'UfmkgQRmmeE', t: 'Brown Eyed Girl', a: 'Van Morrison', o: 'int', bpm: 150, p: 'du8',
    sec: [['Sloka', ['G','C','G','D','G','C','G','D']], ['Refrén', ['C','D','G','Emi','C','D','G','D']]], form: [0,1,0,1],
    tip: 'Rychlé tempo – začni na 60 % a přidávej.' },
  { id: 'podvod', t: 'Podvod', a: 'Jan Nedvěd', o: 'cz', cap: 2, bpm: 96, p: 'folk',
    sec: [['Sloka', ['Emi','Emi','Ami','Ami','D','D','G','G','Ami','C','Emi','Emi']], ['Mezihra', ['Emi','D','Emi','G','D','Emi']]], form: [0,1,0,1],
    tip: 'S kapodastrem na 2. pražci zní jako originál.' },
  // --- úroveň 3 ---
  { id: 'mama', yt: 'JBcuceXLtN0', t: 'Máma mi na krk dala klíč', a: 'Jaromír Nohavica', o: 'cz', bpm: 100, p: 'folk',
    sec: [['Sloka', ['D','A','Emi','G A','D','A','Emi','G A']]], form: [0,0,0,0],
    tip: 'Na konci řádku se G a A dělí o jeden takt.' },
  { id: 'badmoon', yt: 'qrP5IClb6b8', t: 'Bad Moon Rising', a: 'Creedence Clearwater Revival', o: 'int', bpm: 176, p: 'du8',
    sec: [['Sloka', ['D','A G','D','D','D','A G','D','D']], ['Refrén', ['G','G','D','D','A','G','D','D']]], form: [0,1,0,1],
    tip: 'Rychlé! Nejdřív na 50 % tempa.' },
  { id: 'threebirds', yt: 'HNBCVM4KbUM', t: 'Three Little Birds', a: 'Bob Marley', o: 'int', bpm: 76, p: 'reggae',
    sec: [['Refrén', ['A','A','D','A','A','A','D','A']], ['Sloka', ['A','E','A','D','A','E','D','A']]], form: [0,1,0],
    tip: 'Reggae: hraj jen na „a“ mezi dobami, krátce a přidušeně.' },
  { id: 'vitr', t: 'Vítr', a: 'Wabi Daněk', o: 'cz', cap: 2, bpm: 108, p: 'bass',
    sec: [['Sloka', ['G','G','Ami','Ami','D7','D7','G','G']], ['Refrén', ['G C','G C','G','D7 G']]], form: [0,1,0,1],
    tip: 'Trampská klasika na basu – brnk.' },
  { id: 'okor', t: 'Okoř', a: 'trampská', o: 'cz', bpm: 120, p: 'bass',
    sec: [['Sloka', ['D','D','A7','D','D','D','A7','D D7','G','D','E','A7','D','D','A7','D']], ['Refrén', ['D','A7','D A7','D','D','A7','D A7','D']]], form: [0,1,0,1],
    tip: 'Basa – brnk a sedmičky. Pro výuku zjednodušený průběh.' },
  { id: 'bedna', t: 'Bedna od whisky', a: 'Miki Ryvola', o: 'cz', bpm: 112, p: 'folk',
    sec: [['Sloka', ['Emi','G','Emi','H7','Emi','G','Emi H7','Emi']], ['Refrén', ['E','A','H7','E','E','A','H7','E']]], form: [0,0,1,0,1],
    tip: 'Sloka v Emi, refrén v E dur – stačí zvednout jeden prst.' },
  // --- úroveň 4 ---
  { id: 'letitbe', yt: 'CGj85pVzRJs', t: 'Let It Be', a: 'The Beatles', o: 'int', bpm: 72, p: 'folk',
    sec: [['Sloka', ['C G','Ami F','C G','F C']], ['Refrén', ['Ami G','F C','C G','F C']]], form: [0,0,1,0,1],
    tip: 'Každý akord jen půl taktu. F můžeš nahradit Fmaj7.' },
  { id: 'jozin', t: 'Jožin z bažin', a: 'Ivan Mládek', o: 'cz', bpm: 110, p: 'bass',
    sec: [['Sloka', ['Ami','Ami','Ami','E Ami','G7 C','G7 C','Ami E','Ami G7']], ['Refrén', ['C','G7','G7','C','C','G7','G7','C','F C','G7 C','F C','G7 C']]], form: [0,1,0,1],
    tip: 'Zjednodušeno bez Cdim. V refrénu se akordy střídají po půl taktu.' },
  { id: 'hlidac', yt: 'W4pzaWqphQc', t: 'Hlídač krav', a: 'Jaromír Nohavica', o: 'cz', bpm: 116, p: 'bass',
    sec: [['Sloka', ['C','C','C','C','C','C','F G','C']], ['Refrén', ['C','C','C','C','F','G','C','C']]], form: [0,1,0,1],
    tip: 'Skoro celé na C – soustřeď se na rytmus a přechod F – G.' },
  { id: 'pochod', t: 'Pochod marodů', a: 'Jaromír Nohavica', o: 'cz', cap: 3, bpm: 132, p: 'waltz',
    sec: [['Sloka', ['Ami','C','G F','Ami','Ami','C','G F','Ami']], ['Refrén', ['Ami','C','G','C','Dmi','F','E','Ami']], ['Most', ['Dmi','Ami','G','C']]], form: [0,1,2,0,1],
    tip: 'Ve třídobém taktu: basa – brnk – brnk.' },
  { id: 'cesta', t: 'Cesta', a: 'Kryštof', o: 'cz', bpm: 120, p: 'waltz2',
    sec: [['Sloka', ['C','G','Ami','F G','C','G','Ami','F G']]], form: [0,0,0],
    tip: 'Třídobý takt. Zjednodušený průběh sloky.' },
  { id: 'vrchlabi', t: 'Vrchlabí', a: 'Chinaski', o: 'cz', cap: 1, bpm: 100, p: 'rock',
    sec: [['Refrén', ['C G','Ami F','C G','Ami F']]], form: [0,0,0,0],
    tip: 'Jen refrén – C, G, Ami, F po půl taktu.' },
  { id: 'house', yt: 'MJkr0DWbhTk', t: 'Dům u vycházejícího slunce', a: 'lidová / The Animals', o: 'cz', bpm: 56, p: 'arp68',
    sec: [['Sloka', ['Ami','C','D','F','Ami','C','E','E','Ami','C','D','F','Ami','E','Ami','E']]], form: [0,0,0],
    tip: 'Arpeggio 6/8. Táborová česká verze má stejné akordy.' },
  { id: 'hallelujah', t: 'Hallelujah', a: 'Leonard Cohen', o: 'int', bpm: 56, p: 'arp68',
    sec: [['Sloka', ['C','Ami','C','Ami','F','G','C','G','C','F','G','Ami','F','G','E7','Ami']], ['Refrén', ['F','Ami','F','C','G','C']]], form: [0,1,0,1],
    tip: 'Prstový styl 6/8. Zjednodušený refrén.' },
  // --- úroveň 5 ---
  { id: 'wonderwall', yt: '6hzrDeceEKc', t: 'Wonderwall', a: 'Oasis', o: 'int', cap: 2, bpm: 87, p: 'w16',
    sec: [['Sloka', ['Emi7','G@1','Dsus4','A7sus4','Emi7','G@1','Dsus4','A7sus4']], ['Refrén', ['Cadd9','Emi7','G@1','Emi7','Cadd9','Emi7','G@1','Emi7']]], form: [0,0,1,0,1],
    tip: 'Prsteníček a malíček zůstávají celou dobu na 3. pražci.' },
  { id: 'tulacke', t: 'Tulácké ráno', a: 'Jan Nedvěd', o: 'cz', bpm: 104, p: 'folk',
    sec: [['Sloka', ['Dmi','Dmi','Ami','Dmi','Dmi','Dmi','Ami','Dmi']], ['Refrén', ['Dmi','Dmi','B C','F','Dmi','Dmi','B Ami','Dmi']]], form: [0,1,0,1],
    tip: 'B je barré na 1. pražci – hlavní výzva písničky.' },
  { id: 'darmodej', t: 'Darmoděj', a: 'Jaromír Nohavica', o: 'cz', bpm: 96, p: 'folk',
    sec: [['Sloka', ['Ami','Emi','Ami','Emi','Ami','Emi','Ami','Emi','Fisdim','E7','Ami','Ami']], ['Refrén', ['Ami','Emi','C','G','Ami','F','Fisdim','E7']]], form: [0,1,0,1],
    tip: 'Zmenšený akord Fisdim dává písni napětí. Zjednodušený průběh.' },
];

const LESSONS_G = [
  { id: 'l1', lvl: 1, t: 'Kytara a ty', d: 'Držení, struny, první zvuk', steps: [
    { k: 'info', h: 'Jak držet kytaru', viz: 'strings', b: '<p>Seď rovně, kytara leží na <b>pravém stehně</b> a krk míří mírně nahoru. <b>Pravá ruka</b> brnká nad ozvučným otvorem, <b>levá</b> tvoří tóny a akordy na hmatníku.</p><p>Palec levé ruky opři zezadu o krk, zápěstí nech volné. Ostatní prsty přicházejí <b>zespodu</b> (od podlahy) a na struny dosedají <b>špičkami</b>. Nic nemačkej silou.</p><p>První akordy se hrají <b>úplně nahoře u hlavy kytary</b> (u kolíků) – políčka 1 až 3. Políčka se počítají od hlavy, ne od těla.</p>' },
    { k: 'info', h: 'Pohled shora', viz: 'strings', b: '<p>Kytaru v appce vidíš <b>tak, jak ji vidíš ty, když se podíváš dolů</b>: nejtlustší struna nahoře, hlava kytary vlevo, ozvučný otvor vpravo.</p><p>Struny se číslují od nejtenčí: <b>1. struna</b> je dole, <b>6. struna</b> nahoře. Názvy od tlusté: <b>E A D G H e</b> – tenká e se píše malým, aby se nepletla s tlustou E (zní o dvě oktávy výš). V cizině se H říká B.</p><p><b>Pozor na zrcadlo:</b> akordové diagramy v knížkách kreslí kytaru postavenou čelem k tobě (tlustá struna vlevo). Když je v hlavě otočíš, vyjdou ti prsty zrcadlově. Proto appka ukazuje hlavně tenhle pohled shora.</p><p class="hint">Pomůcka: Eva A Dan Grilujou Hermelín Ešusem.</p>' },
    { k: 'open', h: 'Brnkni prázdné struny', b: 'Zapni mikrofon a brnkni postupně každou strunu od 6. (nahoře) po 1. Levou rukou se strun nedotýkej.' },
  ] },
  { id: 'l2', lvl: 1, t: 'Ladění', d: 'Bez naladěné kytary to nepůjde', steps: [
    { k: 'info', h: 'Jak ladit', b: '<p>Struny se samy rozlaďují – zkontroluj je pokaždé, když vezmeš kytaru do ruky. Ladíš kolíky na hlavě: <b>přitáhnutím tón zvýšíš, povolením snížíš</b>.</p><p>Brnkni strunu a sleduj ručičku. <b>Vlevo = nízko → přitáhni. Vpravo = vysoko → povol.</b> Zelená = hotovo.</p>' },
    { k: 'tune', h: 'Nalaď všech 6 strun', b: 'Postupuj od 6. struny. Ťuknutím na strunu si pustíš referenční tón.' },
  ] },
  { id: 'l3', lvl: 1, t: 'První tóny', d: 'Pražce, prsty a melodie', steps: [
    { k: 'info', h: 'Prsty levé ruky', viz: 'fingers', b: '<p>Prsty mají čísla: <b class="f1">1 ukazováček</b>, <b class="f2">2 prostředníček</b>, <b class="f3">3 prsteníček</b>, <b class="f4">4 malíček</b>. Stejné barvy uvidíš všude v appce.</p><p>Strunu tiskni <b>konečkem prstu těsně za kovovým pražcem</b>. Když drnčí, posuň prst blíž k pražci.</p>' },
    { k: 'notes', h: 'Tóny na 1. struně', b: 'Prázdná 1. struna (E), 1. pražec ukazováčkem (F), 3. pražec prsteníčkem (G).', seq: [[5,0],[5,1],[5,3]] },
    { k: 'notes', h: 'Tóny na 2. struně', b: 'Prázdná 2. struna (H), 1. pražec (C), 3. pražec (D).', seq: [[4,0],[4,1],[4,3]] },
    { k: 'notes', h: 'Melodie: Óda na radost', b: 'Beethovenova melodie jen z těch šesti tónů. Appka počká na každý správný tón.', seq: [[5,0],[5,0],[5,1],[5,3],[5,3],[5,1],[5,0],[4,3],[4,1],[4,1],[4,3],[5,0],[5,0],[4,3],[4,3]] },
  ] },
  { id: 'l4', lvl: 1, t: 'První akordy', d: 'Emi a D6/9 – celá písnička', steps: [
    { k: 'info', h: 'Jak číst akord', viz: 'diagram', b: '<p>Akord je víc tónů najednou. V diagramu stojí kytara „na výšku“: svislé čáry jsou struny (vlevo nejtlustší), vodorovné pražce. Barevné tečky jsou prsty.</p><p><b>×</b> = strunu nehraj, <b>○</b> = hraj ji prázdnou.</p>' },
    { k: 'chord', c: 'Emi' },
    { k: 'chord', c: 'D6/9' },
    { k: 'changes', cs: ['Emi','D6/9'], n: 8, h: 'Přechody Emi ↔ D6/9', b: 'Střídej akordy. Appka počká, až nový akord zazní čistě. Prsty zvedej jen kousek nad struny.' },
    { k: 'song', id: 'horse' },
  ] },
  { id: 'l5', lvl: 1, t: 'Kyvadlo pravé ruky', d: 'Rytmus, který drží písničku', steps: [
    { k: 'info', h: 'Ruka jako kyvadlo', b: '<p>Pravá ruka se hýbe <b>pořád nahoru a dolů</b> ve stejném tempu: na dobu (1, 2, 3, 4) jde dolů, mezi doby („a“) nahoru. Údery, které v rytmu nejsou, jdou <b>naprázdno</b> těsně nad strunami.</p><p>Sleduj trsátko: plné = hraješ, průsvitné = naprázdno.</p>' },
    { k: 'strum', p: 'down4', c: ['Emi'], bpm: 70, n: 4, h: 'Jen dolů', b: 'Čtyři údery dolů na takt. Ruka se mezi nimi vrací nahoru naprázdno.' },
    { k: 'strum', p: 'du8', c: ['Emi'], bpm: 70, n: 4, h: 'Dolů – nahoru', b: 'Teď zahraj i cestu nahoru. Nahoru stačí zachytit 3 tenké struny.' },
    { k: 'strum', p: 'folk', c: ['Emi','Emi','D6/9','D6/9'], bpm: 80, n: 8, h: 'Folkový rytmus ↓ ↓↑ ↑↓↑', b: 'Nejčastější rytmus u táboráku. Počítej: „1 – 2 a – a 4 a“.' },
    { k: 'song', id: 'horse' },
  ] },
  { id: 'l6', lvl: 1, t: 'Ami a E7', d: 'Molová nálada', steps: [
    { k: 'chord', c: 'Ami' }, { k: 'chord', c: 'E7' },
    { k: 'changes', cs: ['Ami','E7'], n: 8 },
    { k: 'song', id: 'pavlinka' },
  ] },
  { id: 'l7', lvl: 2, t: 'Akord G', d: 'Široký akord, plný zvuk', steps: [
    { k: 'chord', c: 'G' }, { k: 'changes', cs: ['Emi','G'], n: 8 },
    { k: 'strum', p: 'folk', c: ['G','G','Emi','Emi'], bpm: 80, n: 8 },
  ] },
  { id: 'l8', lvl: 2, t: 'Akord C', d: 'Tři prsty po diagonále', steps: [
    { k: 'chord', c: 'C' }, { k: 'changes', cs: ['C','G'], n: 8 },
    { k: 'changes', cs: ['C','Ami'], n: 8, b: 'Ukazováček a prostředníček zůstávají na místě, přesouvá se jen prsteníček.' },
  ] },
  { id: 'l9', lvl: 2, t: 'Akord D', d: 'Jen čtyři struny', steps: [
    { k: 'chord', c: 'D' }, { k: 'changes', cs: ['D','G'], n: 8 },
    { k: 'song', id: 'knockin' }, { k: 'song', id: 'pocity' },
  ] },
  { id: 'l10', lvl: 2, t: 'Plynulé přechody', d: 'G – C – D – Emi', steps: [
    { k: 'info', h: 'Jak měnit akordy rychleji', b: '<ul><li><b>Kotva:</b> prst, který v obou akordech zůstává, nezvedej.</li><li><b>Tvar ve vzduchu:</b> přesuň prsty najednou, ne po jednom.</li><li><b>Poslední úder naprázdno:</b> na „4 a“ už můžeš pustit akord a přesouvat.</li></ul>' },
    { k: 'changes', cs: ['G','C','D','Emi'], n: 12 },
    { k: 'strum', p: 'folk', c: ['G','D','Ami','Ami','G','D','C','C'], bpm: 70, n: 8, h: "Knockin' on Heaven's Door" },
    { k: 'song', id: 'standbyme' }, { k: 'song', id: 'zombie' },
  ] },
  { id: 'l11', lvl: 3, t: 'A, E a Dmi', d: 'Tři nové tvary', steps: [
    { k: 'chord', c: 'A' }, { k: 'chord', c: 'E' }, { k: 'chord', c: 'Dmi' },
    { k: 'changes', cs: ['A','D','E'], n: 9 },
    { k: 'song', id: 'mama' }, { k: 'song', id: 'badmoon' },
  ] },
  { id: 'l12', lvl: 3, t: 'Septakordy', d: 'A7, D7, G7, H7', steps: [
    { k: 'info', h: 'Sedmičky', b: '<p>Septakord zní napjatě a „táhne“ k dalšímu akordu. Hmaty jsou většinou podobné základnímu akordu – jeden prst navíc nebo méně.</p>' },
    { k: 'chord', c: 'A7' }, { k: 'chord', c: 'D7' }, { k: 'chord', c: 'G7' }, { k: 'chord', c: 'H7' },
    { k: 'changes', cs: ['Emi','H7'], n: 8 },
    { k: 'song', id: 'bedna' }, { k: 'song', id: 'vitr' },
  ] },
  { id: 'l13', lvl: 3, t: 'Basa – brnk', d: 'Trampský doprovod', steps: [
    { k: 'info', h: 'Basa a brnk', b: '<p>Místo prvního úderu zahraj jen <b>basový tón</b> – kořen akordu na nejhlubší struně. Pak brnkni zbytek. Na třetí dobu basu vystřídej o strunu vedle.</p><p>Kořen: <b>G</b> → 6. struna, <b>C a Ami</b> → 5., <b>D</b> → 4., <b>E</b> → 6.</p>' },
    { k: 'strum', p: 'bass2', c: ['G','G','C','C'], bpm: 80, n: 4, h: 'Basa – brnk' },
    { k: 'strum', p: 'bass', c: ['D','D','A7','A7'], bpm: 90, n: 4, h: 'Basa – brnk s úderem nahoru' },
    { k: 'song', id: 'okor' }, { k: 'song', id: 'threebirds' },
  ] },
  { id: 'l14', lvl: 4, t: 'Akord F', d: 'Malé barré', steps: [
    { k: 'info', h: 'První barré', b: '<p>U F tiskne jeden prst dvě struny: <b>ukazováček položený naplocho</b> přes 1. a 2. strunu na 1. pražci. Začni lehčím <b>Fmaj7</b> bez barré, pak přidej.</p><p>Tlač spíš hranou prstu blíž k hlavě kytary a palec dej níž za krk.</p>' },
    { k: 'chord', c: 'Fmaj7' }, { k: 'chord', c: 'F' },
    { k: 'changes', cs: ['C','F'], n: 8 },
    { k: 'song', id: 'letitbe' }, { k: 'song', id: 'jozin' }, { k: 'song', id: 'cesta' },
  ] },
  { id: 'l15', lvl: 4, t: 'Prstový styl', d: 'Arpeggio p – i – m – a', steps: [
    { k: 'info', h: 'Hraní prsty', b: '<p>Místo brnkání hraješ struny jednotlivě: <b>p</b> palec (basy), <b>i</b> ukazovák (3. struna), <b>m</b> prostředník (2.), <b>a</b> prsteník (1.).</p><p>Vzor v 6/8: basa – 3 – 2 – 1 – 2 – 3.</p>' },
    { k: 'strum', p: 'arp68', c: ['Ami','C','D','F'], bpm: 50, n: 4, h: 'Arpeggio 6/8' },
    { k: 'song', id: 'house' }, { k: 'song', id: 'hallelujah' },
  ] },
  { id: 'l16', lvl: 5, t: 'Velké barré', d: 'F, Hmi, B', steps: [
    { k: 'info', h: 'Barré přes celý krk', b: '<p>Ukazováček tvoří „kapodastr“ přes všechny struny, ostatní prsty hrají tvar E dur nebo A moll posunutý výš. Netlač celou silou – stačí tlak u pražce a správný úhel.</p>' },
    { k: 'chord', c: 'F', v: 1 }, { k: 'chord', c: 'Hmi' }, { k: 'chord', c: 'B' },
    { k: 'song', id: 'tulacke' },
  ] },
  { id: 'l17', lvl: 5, t: 'Kapodastr a barvy', d: 'sus, add9 a 16tiny', steps: [
    { k: 'info', h: 'Kapodastr', b: '<p>Kapodastr posune celou kytaru výš. Hraješ stejné tvary, ale zní vyšší tóninou. Appka u písní ukazuje, na který pražec ho dát, a počítá s ním i při poslechu.</p>' },
    { k: 'chord', c: 'Emi7' }, { k: 'chord', c: 'Dsus4' }, { k: 'chord', c: 'A7sus4' }, { k: 'chord', c: 'Cadd9' },
    { k: 'strum', p: 'w16', c: ['Emi7','G@1','Dsus4','A7sus4'], bpm: 70, n: 4 },
    { k: 'song', id: 'wonderwall' },
  ] },
  { id: 'l18', lvl: 5, t: 'Vlastní písničky', d: 'Import ze zpěvníku', steps: [
    { k: 'info', h: 'Tvoje písně', b: '<p>V záložce <b>Písně → Přidat</b> vlož text s akordy ze zpěvníku (akordy nad textem nebo v hranatých závorkách). Appka akordy pozná, ohodnotí obtížnost, navrhne kapodastr a umí transponovat.</p>' },
    { k: 'chord', c: 'Fisdim' },
    { k: 'song', id: 'darmodej' },
  ] },
];

// ---- lekce pro sopránové ukulele (G C E A) ----
const HOLD_TIPS = '<ul><li><b>Kotva:</b> prst, který v obou akordech zůstává, nezvedej.</li><li><b>Tvar ve vzduchu:</b> přesuň prsty najednou, ne po jednom.</li><li><b>Poslední úder naprázdno:</b> na „4 a“ už můžeš pustit akord a přesouvat.</li></ul>';
const LESSONS_U = [
  { id: 'u1', lvl: 1, t: 'Ukulele a ty', d: 'Držení, struny, první zvuk', steps: [
    { k: 'info', h: 'Jak držet ukulele', viz: 'strings', b: '<p>Ukulele drž <b>u hrudi</b>: tělo lehce přitiskni pravým předloktím, krk míří mírně nahoru doleva. <b>Pravá ruka</b> brnká nad místem, kde krk přechází v tělo, <b>levá</b> tvoří tóny a akordy.</p><p>Palec levé ruky je vzadu za krkem, ostatní prsty přicházejí <b>zespodu</b> (od podlahy) a na struny dosedají <b>špičkami</b>.</p><p>První akordy se hrají <b>úplně nahoře u hlavy</b> (u kolíků) – políčka 1 až 3. Políčka se počítají od hlavy, ne od těla.</p>' },
    { k: 'info', h: 'Pohled shora', viz: 'strings', b: '<p>Ukulele v appce vidíš <b>tak, jak ho vidíš ty, když se podíváš dolů</b>: hlava vlevo, tělo vpravo. Struny shora dolů: <b>G C E A</b>.</p><p>Ukulele má jednu zvláštnost: horní struna <b>G je tenká a zní vysoko</b>, ne hluboko jako u kytary. Nejtlustší je druhá struna <b>C</b>.</p><p>Struny se číslují zespodu: <b>1. struna</b> je A dole, <b>4. struna</b> je G nahoře.</p><p><b>Pozor na zrcadlo:</b> akordové diagramy kreslí ukulele postavené čelem k tobě (G vlevo). Když je v hlavě otočíš, vyjdou ti prsty zrcadlově. Proto appka ukazuje hlavně tenhle pohled shora.</p><p class="hint">Pomůcka: „Good Coffee Every Afternoon“ = G C E A.</p>' },
    { k: 'open', h: 'Brnkni prázdné struny', b: 'Zapni mikrofon a brnkni postupně každou strunu od horní G po spodní A. Levou rukou se strun nedotýkej.' },
  ] },
  { id: 'u2', lvl: 1, t: 'Ladění', d: 'G C E A', steps: [
    { k: 'info', h: 'Jak ladit', b: '<p>Nylonové struny ukulele se rozlaďují hodně – hlavně nové, ty se ještě týden natahují. Ladíš kolíky na hlavě: <b>přitáhnutím tón zvýšíš, povolením snížíš</b>.</p><p>Brnkni strunu a sleduj ručičku. <b>Vlevo = nízko → přitáhni. Vpravo = vysoko → povol.</b> Zelená = hotovo.</p>' },
    { k: 'tune', h: 'Nalaď všechny 4 struny', b: 'Postupuj od horní struny G. Ťuknutím na strunu si pustíš referenční tón.' },
  ] },
  { id: 'u3', lvl: 1, t: 'První tóny', d: 'Políčka, prsty a melodie', steps: [
    { k: 'info', h: 'Prsty levé ruky', viz: 'fingers', b: '<p>Prsty mají čísla: <b class="f1">1 ukazováček</b>, <b class="f2">2 prostředníček</b>, <b class="f3">3 prsteníček</b>, <b class="f4">4 malíček</b>. Stejné barvy uvidíš všude v appce.</p><p>Strunu tiskni <b>konečkem prstu blízko kovového pražce</b>. Když drnčí, posuň prst blíž k pražci.</p>' },
    { k: 'notes', h: 'Tóny na struně A', b: 'Prázdná A, 2. pražec prostředníčkem (H), 3. pražec prsteníčkem (C).', seq: [[3,0],[3,2],[3,3]] },
    { k: 'notes', h: 'Tóny na struně E', b: 'Prázdná E, 1. pražec ukazováčkem (F), 3. pražec prsteníčkem (G).', seq: [[2,0],[2,1],[2,3]] },
    { k: 'notes', h: 'Melodie: Óda na radost', b: 'Beethovenova melodie na strunách E a C. Appka počká na každý správný tón.', seq: [[2,0],[2,0],[2,1],[2,3],[2,3],[2,1],[2,0],[1,2],[1,0],[1,0],[1,2],[2,0],[2,0],[1,2],[1,2]] },
  ] },
  { id: 'u4', lvl: 1, t: 'První akordy', d: 'C a Ami – vždycky jeden prst', steps: [
    { k: 'info', h: 'Jak číst akord', viz: 'diagram', b: '<p>Akord je víc tónů najednou. V diagramu stojí ukulele „na výšku“: svislé čáry jsou struny (zleva <b>G C E A</b>), vodorovné pražce. Barevné tečky jsou prsty.</p><p><b>○</b> = strunu hraj prázdnou. Na ukulele se skoro vždycky brnká přes všechny 4 struny.</p>' },
    { k: 'chord', c: 'C' }, { k: 'chord', c: 'Ami' },
    { k: 'changes', cs: ['C','Ami'], n: 8, h: 'Přechody C ↔ Ami', b: 'Střídej akordy. Appka počká, až nový akord zazní čistě. Prsty zvedej jen kousek nad struny.' },
  ] },
  { id: 'u5', lvl: 1, t: 'Kyvadlo pravé ruky', d: 'Rytmus, který drží písničku', steps: [
    { k: 'info', h: 'Brnkání ukazováčkem', b: '<p>Na ukulele se brnká hlavně <b>ukazováčkem</b>: dolů nehtem, nahoru bříškem prstu. Ruka se hýbe <b>pořád nahoru a dolů</b> ve stejném tempu – na dobu dolů, mezi doby nahoru. Údery, které v rytmu nejsou, jdou naprázdno.</p><p>Sleduj trsátko v obrázku: plné = hraješ, průsvitné = naprázdno.</p>' },
    { k: 'strum', p: 'down4', c: ['C'], bpm: 70, n: 4, h: 'Jen dolů', b: 'Čtyři údery dolů na takt. Ruka se mezi nimi vrací nahoru naprázdno.' },
    { k: 'strum', p: 'du8', c: ['C','C','Ami','Ami'], bpm: 70, n: 4, h: 'Dolů – nahoru', b: 'Teď zahraj i cestu nahoru – přes všechny 4 struny.' },
    { k: 'strum', p: 'folk', c: ['C','C','Ami','Ami'], bpm: 80, n: 8, h: 'Folkový rytmus ↓ ↓↑ ↑↓↑', b: 'Nejčastější rytmus na ukulele. Počítej: „1 – 2 a – a 4 a“.' },
  ] },
  { id: 'u6', lvl: 1, t: 'F a G7', d: 'Čtyři akordy, první písničky', steps: [
    { k: 'chord', c: 'F' }, { k: 'chord', c: 'G7' },
    { k: 'changes', cs: ['Ami','F'], n: 8, b: 'Z Ami do F stačí přidat ukazováček – prostředníček na struně G zůstává.' },
    { k: 'changes', cs: ['C','G7'], n: 8 },
    { k: 'song', id: 'skakal' }, { k: 'song', id: 'holka' },
  ] },
  { id: 'u7', lvl: 2, t: 'Akord G', d: 'Trojúhelník', steps: [
    { k: 'chord', c: 'G' }, { k: 'changes', cs: ['C','G'], n: 8 }, { k: 'changes', cs: ['F','G'], n: 8 },
    { k: 'strum', p: 'folk', c: ['C','G','Ami','F'], bpm: 80, n: 8, h: 'C – G – Ami – F', b: 'Nejslavnější postup popu – stojí na něm stovky písní.' },
    { k: 'song', id: 'letitbe' }, { k: 'song', id: 'vrchlabi' },
  ] },
  { id: 'u8', lvl: 2, t: 'D, A a E7', d: 'Tři prsty vedle sebe', steps: [
    { k: 'chord', c: 'D' }, { k: 'chord', c: 'A' }, { k: 'chord', c: 'E7' },
    { k: 'changes', cs: ['D','G'], n: 8 }, { k: 'changes', cs: ['Ami','E7'], n: 8 },
    { k: 'song', id: 'knockin' }, { k: 'song', id: 'badmoon' }, { k: 'song', id: 'pavlinka' },
  ] },
  { id: 'u9', lvl: 2, t: 'Plynulé přechody', d: 'C – G – Ami – F', steps: [
    { k: 'info', h: 'Jak měnit akordy rychleji', b: HOLD_TIPS },
    { k: 'changes', cs: ['C','G','Ami','F'], n: 12 },
    { k: 'strum', p: 'folk', c: ['G','D','Ami','Ami','G','D','C','C'], bpm: 70, n: 8, h: "Knockin' on Heaven's Door" },
  ] },
  { id: 'u10', lvl: 3, t: 'Emi, Dmi a sedmičky', d: 'Emi, Dmi, A7, D7', steps: [
    { k: 'chord', c: 'Emi' }, { k: 'chord', c: 'Dmi' }, { k: 'chord', c: 'A7' }, { k: 'chord', c: 'D7' },
    { k: 'changes', cs: ['C','Emi'], n: 8 },
    { k: 'song', id: 'zombie' }, { k: 'song', id: 'pocity' }, { k: 'song', id: 'standbyme' }, { k: 'song', id: 'cesta' },
  ] },
  { id: 'u11', lvl: 3, t: 'Rytmy ukulele', d: 'Rock, reggae a valčík', steps: [
    { k: 'strum', p: 'rock', c: ['C','G','Ami','F'], bpm: 90, n: 8, h: 'Rock ↓ ↓ ↓↑↓↑' },
    { k: 'strum', p: 'reggae', c: ['C','F'], bpm: 80, n: 4, h: 'Reggae – jen na „a“', b: 'Hraj jen údery nahoru mezi doby – kousavý ostrovní zvuk.' },
    { k: 'strum', p: 'waltz2', c: ['C','G7'], bpm: 90, n: 4, h: 'Valčík 3/4' },
    { k: 'song', id: 'hlidac' }, { k: 'song', id: 'tulacke' },
  ] },
  { id: 'u12', lvl: 4, t: 'Malé barré', d: 'H7, Hmi, B a E', steps: [
    { k: 'info', h: 'Barré na ukulele', b: '<p>Ukazováček položený naplocho přes víc strun. Na ukulele je to lehčí než na kytaře – struny jsou měkké a krk úzký. Tlač blíž u pražce, ne celou silou.</p>' },
    { k: 'chord', c: 'H7' }, { k: 'chord', c: 'Hmi' }, { k: 'chord', c: 'B' }, { k: 'chord', c: 'E' },
    { k: 'song', id: 'bedna' }, { k: 'song', id: 'jozin' },
  ] },
  { id: 'u13', lvl: 4, t: 'Prstový styl', d: 'Arpeggio', steps: [
    { k: 'info', h: 'Hraní prsty', b: '<p>Místo brnkání hraješ struny jednotlivě: <b>palec</b> struny G a C, <b>ukazovák</b> E, <b>prostředník</b> A.</p><p>Vzor v 6/8: basa – 3 – 2 – 1 – 2 – 3.</p>' },
    { k: 'strum', p: 'arp68', c: ['Ami','C','D','F'], bpm: 50, n: 4, h: 'Arpeggio 6/8' },
    { k: 'song', id: 'house' }, { k: 'song', id: 'hallelujah' },
  ] },
  { id: 'u14', lvl: 5, t: 'Vlastní písničky', d: 'Import ze zpěvníku', steps: [
    { k: 'info', h: 'Tvoje písně', b: '<p>V záložce <b>Písně → Přidat</b> vlož text s akordy ze zpěvníku (akordy nad textem nebo v hranatých závorkách). Appka akordy pozná, ohodnotí obtížnost pro ukulele a umí transponovat.</p>' },
    { k: 'chord', c: 'Fisdim' }, { k: 'song', id: 'darmodej' },
  ] },
];
const PRESETS_U = [
  { id: 0, t: 'Úplný začátečník', d: 'Ukulele držím poprvé', lvl: 1, known: [] },
  { id: 1, t: 'Znám pár akordů', d: 'C, Ami, F, G', lvl: 2, known: ['C','Ami','F','G','G7'] },
  { id: 2, t: 'Hraju písničky', d: 'Otevřené akordy a sedmičky', lvl: 3, known: ['C','Ami','F','G','G7','D','A','E7','Emi','Dmi','A7','D7','C7'] },
];
const PRESETS_G = [
  { id: 0, t: 'Úplný začátečník', d: 'Kytaru držím poprvé', lvl: 1, known: [] },
  { id: 1, t: 'Znám pár akordů', d: 'G, C, D, Emi, Ami', lvl: 2, known: ['Emi','Ami','G','C','D'] },
  { id: 2, t: 'Hraju u táboráku', d: 'Otevřené akordy a sedmičky', lvl: 3, known: ['Emi','Ami','G','C','D','E','A','Dmi','A7','D7','G7','H7','E7'] },
  { id: 3, t: 'Pokročilý', d: 'F, barré, prstový styl', lvl: 4, known: ['Emi','Ami','G','C','D','E','A','Dmi','A7','D7','G7','H7','E7','F','Fmaj7','Ami7','Hmi7'] },
];
let LESSONS = LESSONS_G, PRESETS = PRESETS_G; // přepíná useInst()
if (typeof module !== 'undefined') module.exports = { PAT, SONGS, LESSONS_G, LESSONS_U, PRESETS_G, PRESETS_U };
