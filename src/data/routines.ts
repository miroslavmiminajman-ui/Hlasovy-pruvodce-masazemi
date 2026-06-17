export interface MassageStep {
  id: number;
  name: string;
  tip?: string;
}

export interface Routine {
  id: string;
  name: string;
  defaultDurationMin: number;
  steps: MassageStep[];
  notes?: string[];
  notesDetail?: string;
}

export const MASSAGE_ROUTINES: Routine[] = [
  {
    id: "zada",
    name: "Záda vleže",
    defaultDurationMin: 15,
    notes: [
      "Klient leží na břiše v pohodné pozici.",
      "Ujistěte se, že máte teplé ruce a dostatek masážního oleje.",
      "Hmaty 1–5 se provádějí na obou polovinách zad současně.",
      "Hmaty 6–15 se dělají pro každou polovinu zad zvlášť (nejprve levá, pak pravá strana).",
      "Hmaty 16–23 se opět provádějí na obou polovinách zad současně."
    ],
    steps: [
      { id: 1, name: "Tření plochou dlaní rovně", tip: "Ploché dlaně kloužou od beder k ramenům a zpět po stranách." },
      { id: 2, name: "Tření dlaněmi a bříšky prstů vlnovitě", tip: "Vlnovitý pohyb dlaní a prstů pro uvolnění povrchového napětí." },
      { id: 3, name: "Tření trapézu hřbetem ruky ven a dlaní zpět - ruce stejně", tip: "Obě ruce současně třou oblast trapézů hřbetem ven a dlaněmi se vrací." },
      { id: 4, name: "Tření trapézu hřbetem - ruce střídavě", tip: "Střídavý rytmický pohyb rukou přes trapézový sval." },
      { id: 5, name: "Tření zad obtahováním", tip: "Obtahování siluet zad pro celkové propojení hmatů." },
      { id: 6, name: "Hnětení vlnovité - širokého svalu zádového", tip: "Uchopte a promačkejte široký sval zádový vlnovitým pohybem." },
      { id: 7, name: "Roztírání patkou", tip: "Tlakem patky dlaně krouživě uvolňujeme ztuhlá místa podél páteře." },
      { id: 8, name: "Roztírání 4 prsty", tip: "Použijte bříška čtyř prstů pro detailnější roztírání svalových vláken." },
      { id: 9, name: "Roztírání 8 prsty (pavouk)", tip: "Roztáhněte prsty obou rukou a pracujte synchronizovaně." },
      { id: 10, name: "Roztírání palcem", tip: "Intenzivní krouživé roztírání palci podél páteře (mimo kosti)." },
      { id: 11, name: "Stoupání palci", tip: "Rytmické střídavé stoupání palci směrem nahoru podél páteře." },
      { id: 12, name: "Roztírání pěstí (žehlička)", tip: "Složenou pěstí přejíždějte podél zad jako žehličkou pro hluboký tlak." },
      { id: 13, name: "Vytírání vnitřního okraje lopatky palcem", tip: "Palcem obtahujeme a uvolňujeme vnitřní hranu lopatky." },
      { id: 14, name: "Vytírání vnitřního okraje lopatky hranou ruky", tip: "Použijte malíkovou hranu ruky k vytažení pod lopatkou." },
      { id: 15, name: "Vytírání mezižeberních prostor", tip: "Prsty kopírují a jemně roztírají svaly v prostorech mezi žebry." },
      { id: 16, name: "Tepání - vějířovité", tip: "Rychlé, uvolněné tepání hranami roztažených prstů (vějíř)." },
      { id: 17, name: "Tepání - měkkými pěstmi", tip: "Lehké rytmické bušení uvolněnými, polootevřenými pěstmi." },
      { id: 18, name: "Tepání - tvrdými pěstmi (mezi lopatkami)", tip: "Rytmické poklepávání klouby pěstí v oblasti mezi lopatkami." },
      { id: 19, name: "Tepání pleskáním (mističky)", tip: "Dlaně prohnuté do tvaru mističky vytváří při pleskání podtlak." },
      { id: 20, name: "Tepání - škubáním", tip: "Rychlé, jemné vytahování a uvolňování kůže prsty." },
      { id: 21, name: "Tepání - smetáním", tip: "Rychlé, střídavé pohyby rukou, jako byste smetali prach ze zad." },
      { id: 22, name: "Chvění", tip: "Položte dlaně na záda a rozvibrujte celé tělo pro hluboké uvolnění svalů." },
      { id: 23, name: "Závěrečné tření (opačně než úvodní)", tip: "Pomalé, zklidňující dlouhé tahy plochou dlaní k ukončení masáže." }
    ]
  },
  {
    id: "hyzde",
    name: "Hýždě",
    defaultDurationMin: 8,
    notes: [
      "Masírovaný leží na břiše.",
      "Pracujte přesně s anatomií hýžďových svalů pro uvolnění bederních blokád."
    ],
    steps: [
      { id: 1, name: "Úvodní tření dlaní (krouživě)", tip: "Krouživými pohyby dlaní s olejem navažte kontakt se svaly." },
      { id: 2, name: "Hnětení vlnovité", tip: "Pevně uchopte hýžďový sval celou dlaní a hněťte ve vlnách." },
      { id: 3, name: "Hnětení pěstí (šroubovat)", tip: "Zatlačte klouby pěstí a šroubovitým pohybem hněťte hluboké vrstvy." },
      { id: 4, name: "Roztírání patkou ve třech řadách", tip: "Roztírejte patkou dlaně: nejprve nahoru na pánevní hřeben, poté dolů z hřebene a dolů přes hýždě." },
      { id: 5, name: "Roztírání 4 prsty", tip: "Krouživé roztírání bříšky čtyř prstů pro uvolnění hlubších partií." },
      { id: 6, name: "Roztírání 8 prsty (pavouk)", tip: "Roztáhněte prsty, připojte přítlačnou druhou ruku a provádějte intenzivní kroužení jako v bodě 5." },
      { id: 7, name: "Tepání vějířovité", tip: "Rychlý, elastický vějířovitý poklep hranou prstů." },
      { id: 8, name: "Tepání měkkými pěstmi", tip: "Rytmické, středně silné tepání uvolněnými měkkými pěstmi." },
      { id: 9, name: "Tepání tvrdými pěstmi", tip: "Intenzivnější rytmický poklep klouby pěstí pro stimulaci hlubokého svalstva." },
      { id: 10, name: "Tepání smetáním", tip: "Smetavé, svižné pohyby rukou přes celou plochu hýždí." },
      { id: 11, name: "Závěrečné tření", tip: "Uklidňující pomalé kroužité dlaně k doznění masáže." }
    ]
  },
  {
    id: "leg_back",
    name: "Dolní končetina - zadní strana",
    defaultDurationMin: 22,
    notes: [
      "Klient leží na břiše.",
      "Pracujeme od plosky nohy, přes patu, achillovku, lýtko až k zadnímu stehnu."
    ],
    steps: [
      { id: 1, name: "Úvodní tření oběma dlaněmi", tip: "Plynulý velký nátěr dlaněmi od paty až po hýžďový záhyb." },
      { id: 2, name: "Tření hřbetem ruky", tip: "Zpětné nebo vzestupné tření hřbety rukou." },
      { id: 3, name: "PLOSKA – tření hřbetem ruky", tip: "Intenzivní prohřátí plosky chodidla třením hřbetem zavřené pěsti." },
      { id: 4, name: "PLOSKA – roztírání patkou", tip: "Patkou dlaně uvolňujeme podélnou klenbu nohy." },
      { id: 5, name: "PLOSKA – roztírání palci", tip: "Palci krouživě promačkáváme podélné i příčné struktury chodidla." },
      { id: 6, name: "PLOSKA – roztírání pěstí", tip: "Klouby zatnuté pěsti silně roztírají klenbu chodidla." },
      { id: 7, name: "PATA – roztírání palcem krouživě", tip: "Palcem krouživě ošetříme patu po obou stranách." },
      { id: 8, name: "PATA – roztírání kloubem (vrtání)", tip: "Kloubem prstu zavrtáváme tlak do středu paty pro uvolnění aponeurózy." },
      { id: 9, name: "ACHILLOVKA – tření vidlicí", tip: "Sevřete achillovku mezi ukazovák a prostředník a vytírejte nahoru." },
      { id: 10, name: "ACHILLOVKA – kolébka", tip: "Kolébavé uchopení a uvolnění paty a šlachy do stran." },
      { id: 11, name: "Tření plosky hřbetem ruky", tip: "Přejetí a protažení plosky chodidla nahoru." },
      { id: 12, name: "ACHILLOVKA – hnětení vlnovité", tip: "Jemné a pečlivé příčné hnětení šlachy prsty." },
      { id: 13, name: "ACHILLOVKA – protlačování palci", tip: "Palci jemně tlačíme z obou stran šlachy směrem k patní kosti." },
      { id: 14, name: "LÝTKO – tření oběma dlaněmi", tip: "Tahy oběma dlaněmi přes lýtkový sval směrem k podkolenní jamce." },
      { id: 15, name: "LÝTKO – tření hřbetem ruky", tip: "Tření lýtka s mírným tlakem vzhůru pomocí hřbetu ruky." },
      { id: 16, name: "LÝTKO – vytírání dlaněmi přes ruku", tip: "Překřižte ruce a vytírejte postranní hlavy lýtkového svalu." },
      { id: 17, name: "LÝTKO – hnětení vlnovité", tip: "Hlubší vlnovité hnětení bříška lýtka dlaní a prsty." },
      { id: 18, name: "LÝTKO – hnětení palci podélné (LYŽAŘ)", tip: "Palce stoupají souběžně středem lýtkového svalu nahoru." },
      { id: 19, name: "LÝTKO – hnětení palci krouživě (PLAVEC)", tip: "Střídavé krouživé pohyby obou palců po celém lýtku." },
      { id: 20, name: "LÝTKO – uchopování a odtahování", tip: "Uchopte sval lýtka a jemně ho odtahujte od holenní kosti." },
      { id: 21, name: "LÝTKO – Tepání – vějíř, měkké pěsti, škubání, smetání", tip: "Rytmické uvolňující poklepy na svalech lýtka (mimo oblast podkolenní jamky!)." },
      { id: 22, name: "LÝTKO – chvění", tip: "Rozvibrování celého lýtka pro stažení svalového napětí." },
      { id: 23, name: "STEHNO – tření oběma dlaněmi", tip: "Dlouhé tahy od podkolení k hýždím přes hamstringy." },
      { id: 24, name: "STEHNO – tření hřbetem ruky", tip: "Třecí pohyb nahoru hřbety dlaní." },
      { id: 25, name: "STEHNO – vytírání přes ruku", tip: "Boční vytírání svalů zadního stehna diagonálními tahy." },
      { id: 26, name: "STEHNO – hnětení vlnovité", tip: "Kompletní promačkání a hnětení hamstringů dlaní." },
      { id: 27, name: "STEHNO – hnětení palci podélné (LYŽAŘ)", tip: "Oba palce pracují souběžně podél svalových linií hamstringů." },
      { id: 28, name: "STEHNO – hnětení palci krouživě (PLAVEC)", tip: "Střídavé kroužení palci na zadním stehně." },
      { id: 29, name: "STEHNO – uchopování a odtahování", tip: "Pevné odtahování svalové masy hamstringů do stran." },
      { id: 30, name: "STEHNO – tření hřbetem ruky postranní fascie", tip: "Tření vnější šlachy a fascie stehna hřbetem dlaně." },
      { id: 31, name: "STEHNO – tření patkou postranní fascie", tip: "Tlak patkou ruky podél vnějšího hamstringu." },
      { id: 32, name: "STEHNO – Tepání – vějíř, měkké pěsti, škubání, smetání", tip: "Rytmická stimulace zadního stehna prokrvením." },
      { id: 33, name: "STEHNO – chvění", tip: "Jemné protřepání celého stehna dlaněmi." },
      { id: 34, name: "Závěrečné tření", tip: "Dlouhé pohlazení celé zadní strany nohy od chodidla až nahoru." }
    ]
  },
  {
    id: "leg_front",
    name: "Dolní končetina - přední strana",
    defaultDurationMin: 21,
    notes: [
      "Klient leží na zádech, pod kolena můžete dát podhlavník.",
      "Sestava začíná prsty, pokračuje přes nárt, kotník, holeň, koleno a stehno."
    ],
    steps: [
      { id: 1, name: "Úvodní tření dlaněmi", tip: "Celkový klouzavý tah dlaněmi od prstů nohy až po stehno." },
      { id: 2, name: "Tření hřbetem ruky", tip: "Zpáteční nebo vzestupný tah hřbety rukou." },
      { id: 3, name: "Roztírání prstů", tip: "Jemné promačkání a krouživé roztírání každého prstu na noze." },
      { id: 4, name: "NÁRT - roztírání patkou (palcovou, malíkovou)", tip: "Patkou dlaně roztírejte nárt nohy podél okrajů." },
      { id: 5, name: "NÁRT - roztírání špetkou", tip: "Prsty sevřené do špetky jedou v mezikůstkách nártu." },
      { id: 6, name: "NÁRT - vytírání mezikostních prostor", tip: "Ukazováky a palci projedete mezikostní rýhy." },
      { id: 7, name: "KOTNÍK - roztírání patkou", tip: "Vytírejte okolí vnějšího i vnitřního kotníku patkou dlaně." },
      { id: 8, name: "KOTNÍK - roztírání prsty", tip: "Bříšky prstů obkružujte kotníkové kůstky." },
      { id: 9, name: "KOTNÍK - roztírání palcem (obkružováním)", tip: "Palci krouživě uvolňujte úžlabí kolem kotníků." },
      { id: 10, name: "HOLEŇ - tření dlaněmi", tip: "Tření dlaněmi podél přední holenní kosti směrem nahoru (netlačte přímo na kost)." },
      { id: 11, name: "HOLEŇ - tření hřbetem vnější strany lýtka (obtahováním)", tip: "Hřbetem ruky obtahujeme vnější stranu podkolení." },
      { id: 12, name: "HOLEŇ - roztírání palcem krouživě vnější strany lýtka", tip: "Krouživými pohyby palce uvolňujte svaly vedle holenní kosti." },
      { id: 13, name: "KOLENO - roztírání prsty (špetkou)", tip: "Špetkou prstů krouživě roztírejte úpony kolem čéšky." },
      { id: 14, name: "KOLENO - roztírání palci (půlměsíc)", tip: "Palce obou rukou tvoří kroutivé polokruhy kolem čéšky." },
      { id: 15, name: "KOLENO - roztírání palci (osmička) - křížový hmat", tip: "Křížový pohyb palců opisující osmičku kolem kolene." },
      { id: 16, name: "KOLENO - roztírání vidlicí (ohýnek)", tip: "Dlaň obepíná koleno jako vidlice a rychlým třením ho prohřívá." },
      { id: 17, name: "KOLENO - nahrnování a odtahování", tip: "Uchopit svalovou tkáň nad a pod kolenem a nahrnovat." },
      { id: 18, name: "KOLENO - roztírání patkou", tip: "Krouživé roztírání patkou dlaně v horním úžlabí čéšky." },
      { id: 19, name: "KOLENO - roztírání špetkou", tip: "Vyladění úponů kolene detailní špetkou prstů." },
      { id: 20, name: "STEHNO – tření oběma dlaněmi", tip: "Velké tahy oběma dlaněmi po celém kvadricepsu nahoru k tříslu." },
      { id: 21, name: "STEHNO – tření hřbetem ruky", tip: "Klouzání hřbetem dlaní s jemným tlakem vzhůru." },
      { id: 22, name: "STEHNO – vytírání přes ruku", tip: "Vytírání bočních částí stehna s překřížením." },
      { id: 23, name: "STEHNO – hnětení vlnovité", tip: "Hloboké promačkání a hnětení předních stehenních svalů oběma rukama." },
      { id: 24, name: "STEHNO – hnětení palci podélné (LYŽAŘ)", tip: "Palce jedou podélně vedle sebe nahoru jako lyže ve stopě." },
      { id: 25, name: "STEHNO – hnětení palci krouživě (PLAVEC)", tip: "Krouživý střídavý pohyb palců simulující záběry plavce." },
      { id: 26, name: "STEHNO – uchopování a odtahování", tip: "Uchopte sval stehna pevně a odtahujte ho od kosti pro zvýšení elasticity." },
      { id: 27, name: "STEHNO – tření hřbetem ruky postranní fascie", tip: "Tření vnější strany stehna (IT pás) hřbety rukou." },
      { id: 28, name: "STEHNO – tření patkou postranní fascie", tip: "Intenzivní tlak patkou dlaně podél vnější strany stehna." },
      { id: 29, name: "STEHNO - pomalé válení", tip: "Pomalé převalování svalstva stehna mezi dlaněmi ze strany na stranu." },
      { id: 30, name: "STEHNO - tepání přitahovačů", tip: "Velmi jemné, opatrné tepání vnitřní strany stehna." },
      { id: 31, name: "STEHNO - rychlé válení", tip: "Rychlý stimulační kmitavý pohyb rukou převalující stehno." },
      { id: 32, name: "STEHNO – Tepání – vějíř, měkké pěsti, škubání, smetání", tip: "Kombinace rychlého uvolňujícího tepání na velkých svalech stehna." },
      { id: 33, name: "STEHNO – chvění", tip: "Uchopte stehno a jemně ho rozkmitejte k doznění tonusu." },
      { id: 34, name: "Závěrečné tření", tip: "Dlouhé, spojující a uklidňující tahy od chodidla po tříslo." }
    ]
  },
  {
    id: "hrudnik",
    name: "Hrudník",
    defaultDurationMin: 8,
    notes: [
      "Klient leží na zádech.",
      "U mužů masírujeme celý prsní sval, u žen se prsní žláze vyhýbáme a masírujeme pouze horní úpony a mezižebří."
    ],
    steps: [
      { id: 1, name: "Úvodní tření plochami dlaní - ramena -> hrudní kost -> okolo zpět", tip: "Klouzání dlaněmi od ramen, přes střed hrudní kosti a zpátky k ramenům." },
      { id: 2, name: "Vlnovité hnětení okraje prsního svalu", tip: "Jemné uchopení a hnětení postranního okraje velkého prsního svalu." },
      { id: 3, name: "Roztírání patkou - malík od hrudní kosti -> palec úpon", tip: "Uvolňujeme úpony podél hrudní kosti patkou dlaně směrem ven k rameni." },
      { id: 4, name: "Roztírání 4 prsty", tip: "Vytírání mezižeberních prostor pod klíční kostí bříšky čtyř prstů." },
      { id: 5, name: "Roztírání 8 prsty", tip: "Souběžné oboustranné jemné kroužení v podklíčkové a žebrové oblasti." },
      { id: 6, name: "Vytírání žeber - hrudní kost -> podložka", tip: "Plynulý odtokový tah prsty v rýhách žeber od středu do stran k podložce." },
      { id: 7, name: "Tepání vějířovité", tip: "Velmi uvolněné, elastické a lehoučké poklepání prsty (vějíř)." },
      { id: 8, name: "Tepání smetáním", tip: "Svižné smetavé pohyby od středu hrudníku ven k ramenům." },
      { id: 9, name: "Chvění vidlicí", tip: "Jemné vibrační chvění prstovými strukturami." },
      { id: 10, name: "Závěrečné tření plochami dlaní", tip: "Klidné zklidňující dlaně natahující se od klíčních kostí k ramenům." }
    ]
  },
  {
    id: "bricho",
    name: "Břicho",
    defaultDurationMin: 5,
    notes: [
      "Pravidla: 1. Vždy stojím na pravé straně masírovaného. 2. Vždy má masírovaný pokrčená kolena (uleví se tím břišní stěně). 3. Vždy masírujeme výhradně po směru hodinových ručiček (kopíruje se tím tlusté střevo)."
    ],
    steps: [
      { id: 1, name: "Úvodní tření dlaní krouživě (obkružuji pupík)", tip: "Naneste olej a pomalu kroužive třete břicho po směru hodinových ručiček." },
      { id: 2, name: "Tření hřbetem ruky - DIAMANT podbřišek -> podél žeber -> dlaněmi podél kyčelní kosti", tip: "Spirálovitá dráha hřbety rukou od podbřišku, podél žeberních oblouků a dlaněmi zpět nahoru ke sponě." },
      { id: 3, name: "Tření miskou (pravá miska, levá špetka)", tip: "Pravá ruka tvoří misku tiskoucí tlusté střevo, levá špetka doplňuje kruhový hmat." },
      { id: 4, name: "Hnětení vlnovité krouživě - od pupíku spirála k žebrům -> spirála zpět", tip: "Vlnovité stlačování a hnětení břišních svalů ve vzrůstající spirále." },
      { id: 5, name: "Hnětení vlnovité příčně (velký ohýnek - pupík mezi rukama)", tip: "Ruce se pohybují protisměrně, břišní řasa se vlní s pupíkem uprostřed." },
      { id: 6, name: "Hnětení vlnovité po stranách břicha (kyčel->žebra; žebra->kyčel)", tip: "Hnětení šikmých břišních svalů od kyčelních lopat k dolním žebrům a zpět." },
      { id: 7, name: "Roztírání špetkou (kytička kolem pupíku)", tip: "Špetkou prstů ošetřujeme jemné fascialní vazby hvězdicovitě kolem dokola pupíku." },
      { id: 8, name: "Roztírání prsty krouživě - PAVOUČEK", tip: "Pavoučí krouživý pohyb roztažených prstů lehce masírující podkoží." },
      { id: 9, name: "Tepání smetáním", tip: "Velmi něžné, bezkontaktní nebo jen mírně povrchové stíravé tepání." },
      { id: 10, name: "Tepání bubnováním prsty (DÉŠŤ)", tip: "Rytmické poklepávání bříšky prstů obou rukou simulující jemné dešťové kapky." },
      { id: 11, name: "Chvění vidlicí - nádech do břicha -> výdech chvěji", tip: "Vyzvěte klienta k hlubokému nádechu a s jeho výdechem jemně vibrujte rukou nad solar plexem." },
      { id: 12, name: "Chvění plochou dlaně - prsty k solaru a chvěji při výdechu", tip: "Plná plochá dlaň vibruje s jemným přítlakem při uvolněném výdechu klienta." },
      { id: 13, name: "Závěrečné tření DIAMANT", tip: "Pomalé, geometrické obtahování břišního diamantu." },
      { id: 14, name: "Závěrečné tření dlaní", tip: "Finální propojení břišního krytí krouživými tahy dlaně." }
    ]
  },
  {
    id: "arm",
    name: "Horní končetina",
    defaultDurationMin: 17,
    notes: [
      "Masírovaná ruka leží vedle těla.",
      "Postupujeme od prstů, hřbetu ruky, dlaně, přes zápěstí, předloktí, loket až na pažní svaly a rameno."
    ],
    steps: [
      { id: 1, name: "Úvodní tření - OBLOUČEK", tip: "Dlouhý plynulý nátěr dlaní tvořící oblouček od prstů k rameni." },
      { id: 2, name: "Úvodní tření - OSMIČKA", tip: "Tření dlaní opisující plynulou osmičku přes celou paži." },
      { id: 3, name: "PRSTY - Roztírání prstů dlaní - DOJENÍ", tip: "Třením dlaní stahujeme jednotlivé prsty jako při dojení." },
      { id: 4, name: "PRSTY - Roztírání prstů špetkou - SUNDAVÁNÍ PRSTÝNKU", tip: "Spirálovitý pohyb špetkou po prstech jako při sundávání prstýnku." },
      { id: 5, name: "PRSTY - Roztírání prstů palcem krouživě", tip: "Palcem krouživě uvolňujeme články na každém prstu." },
      { id: 6, name: "PRSTY - Roztírání prstů vidlicí", tip: "Prsty klienta projíždíme sevřenou vidlicí našich prstů." },
      { id: 7, name: "PRSTY - Roztírání prstů rozevřenými prsty - RANDĚNÍ", tip: "Propletenými prsty obou rukou kmitáme a roztíráme dlaně." },
      { id: 8, name: "HŘBET - Tření dlaní", tip: "Ploché tření dlaní přes zadní stranu ruky (hřbet)." },
      { id: 9, name: "HŘBET - Tření hřbetem ruky", tip: "Tření hřbety našich rukou přes hřbet ruky klienta." },
      { id: 10, name: "HŘBET - Roztírání patkou", tip: "Patkou dlaně krouživě masírujeme hřbet ruky." },
      { id: 11, name: "HŘBET - Roztírání prsty", tip: "Bříšky čtyř prstů roztíráme krouživě hřbet ruky." },
      { id: 12, name: "HŘBET - Vytírání mezikostních prostor", tip: "Prsty projíždíme rýhy mezi kostmi zápěstními." },
      { id: 13, name: "HŘBET - Lámání housky", tip: "Uchopte hřbet ruky oběma rukama a jemně ohýbejte palci dolů." },
      { id: 14, name: "DLAŇ - Tření hřbetem", tip: "Prohřátí dlaně klienta třením naším hřbetem ruky." },
      { id: 15, name: "DLAŇ - Hnětení vlnovité", tip: "Jemné stlačování svalů dlaně (palcového a malíkového valu)." },
      { id: 16, name: "DLAŇ - Roztírání patkou", tip: "Tlakem patky dlaně kroužíme ve středu dlaně klienta." },
      { id: 17, name: "DLAŇ - Roztírání palci krouživě", tip: "Oběma palci intenzivně roztíráme celou dlaň krouživými tahy." },
      { id: 18, name: "DLAŇ - Roztírání pěstí krouživě", tip: "Kmitavé roztírání dlaně klienta naší sevřenou pěstí." },
      { id: 19, name: "ZÁPĚSTÍ - Roztírání patkou", tip: "Patkou kroužíme na kloubu zápěstí." },
      { id: 20, name: "ZÁPĚSTÍ - Roztírání špetkou", tip: "Krouživé roztírání špetkou prstů kolem zápěstních kůstek." },
      { id: 21, name: "ZÁPĚSTÍ - Roztírání oběma palci", tip: "Palci obou rukou otevíráme průchod zápěstím do stran." },
      { id: 22, name: "ZÁPĚSTÍ - Tření vidlicí - NÁRAMEK", tip: "Třecí prstenec kolem dokola zápěstí (jakoby náramek)." },
      { id: 23, name: "Předloktí - Vytírání dlaní - JEZDEC (L)", tip: "Vytírání svalu předloktí dlaní zformovanou do písmene L." },
      { id: 24, name: "PŘEDLOKTÍ - Vytírání přes ruku střídavě", tip: "Střídavé vytírání horní i dolní strany předloktí." },
      { id: 25, name: "PŘEDLOKTÍ - Lyžař", tip: "Palce jedou souběžně nahoru po předloktí." },
      { id: 26, name: "PŘEDLOKTÍ - Plavec", tip: "Krouživé záběry palců po svalech vnějšího předloktí." },
      { id: 27, name: "PŘEDLOKTÍ - Hnětení vlnovité", tip: "Uchopte svalovou masu předloktí a vlnovitě ji promačkejte." },
      { id: 28, name: "PŘEDLOKTÍ - Pomalé válení", tip: "Pomalé, elastické válení předloktí mezi našimi dlaněmi." },
      { id: 29, name: "PŘEDLOKTÍ - Uchopování a odtahování", tip: "Pevnější stahování svalů předloktí směrem od kosti." },
      { id: 30, name: "PŘEDLOKTÍ - Tepání vějířovité", tip: "Lehoučký poklep vějířem roztažených prstů." },
      { id: 31, name: "PŘEDLOKTÍ - Tepání škubáním", tip: "Rychlé, jemné uštipování kůže." },
      { id: 32, name: "PŘEDLOKTÍ - Tepání smetáním", tip: "Rychlé, uvolňující tahy pryč k prstům." },
      { id: 33, name: "PŘEDLOKTÍ - Chvění + Rychlé válení", tip: "Rychlé protřepání předloktí k úplnému uvolnění." },
      { id: 34, name: "LOKET - Roztírání patkou", tip: "Krouživá masáž patkou dlaně kolem loketního kloubu." },
      { id: 35, name: "LOKET - Roztírání špetkou", tip: "Špetkou prstů detailně uvolnit jamku lokte a postranní vazy." },
      { id: 36, name: "LOKET - Roztírání palci OSMIČKA", tip: "Kroužení palci opisujícími ležatou osmičku přes loket." },
      { id: 37, name: "PAŽE - Vytírání přes ruku střídavě", tip: "Masírujeme paži střídavě (nejprve triceps, pak biceps). Ruka může být ohnutá za hlavou." },
      { id: 38, name: "PAŽE - Uchopování a odtahování", tip: "Uchopte trojhlavý/dvojhlavý sval pažní a odtahujte." },
      { id: 39, name: "PAŽE - Hnětení vlnovité", tip: "Hlubší promačkání paže pro zvýšení trofiky." },
      { id: 40, name: "PAŽE - Lyžař + Plavec", tip: "Palcové hmatové linky podél svalového vřetene paže." },
      { id: 41, name: "PAŽE - Pomalé válení", tip: "Válení svalstva paže mezi oběma dlaněmi." },
      { id: 42, name: "PAŽE - Tepání vějířové", tip: "Rytmické vějířové poklepání na pažních svalech." },
      { id: 43, name: "PAŽE - Tepání smetáním", tip: "Smetavé uklidňující pohyby." },
      { id: 44, name: "PAŽE - Chvění", tip: "Dlaň položená na biceps/triceps vibracemi zklidňuje tkáň." },
      { id: 45, name: "PAŽE - Rychlé válení", tip: "Svižné převalování a stimulace paže." },
      { id: 46, name: "RAMENO - Tření dlaní krouživě", tip: "Kroužící nátěr přes ramenní kloub a deltový sval." },
      { id: 47, name: "RAMENO - Hnětení vlnovité", tip: "Stlačování a hnětení deltového svalu." },
      { id: 48, name: "RAMENO - Lyžař + Plavec", tip: "Palcové linky přes hlavu ramene." },
      { id: 49, name: "RAMENO - Roztírání patkou", tip: "Patkou kroužíme na úponu ramene." },
      { id: 50, name: "RAMENO - Roztírání špetkou", tip: "Prsty ve špetce uvolňují přední a zadní rýhu ramenního kloubu." },
      { id: 51, name: "RAMENO - Roztírání 4 prsty", tip: "Čtyřprsté kroužení po zadní straně ramene." },
      { id: 52, name: "RAMENO - Tepání vějířovité", tip: "Rytmické poklepy po ramenním svalu dlaní hranou." },
      { id: 53, name: "RAMENO - Tepání smetáním", tip: "Smetavý tah z ramene dolů po celé délce paže." },
      { id: 54, name: "RAMENO - Chvění", tip: "Chvění ramene pro doznění svalového tonusu." },
      { id: 55, name: "Závěrečné tření - OSMIČKA", tip: "Klidná osmička přes celou paži od prstů k rameni." },
      { id: 56, name: "Závěrečné tření - OBLOUČEK", tip: "Poslední dlouhý plynulý tah uzavírající celou sestavu." }
    ]
  },
  {
    id: "sije",
    name: "Šíje v sedě",
    defaultDurationMin: 10,
    notes: [
      "Klient sedí pohodlně na židli, případně opřený o stůl.",
      "Stůjte za klientem v stabilním postoji."
    ],
    notesDetail: "U většiny hmatů na trapézu a šíji se opisuje obrácené L od spodní roviny lopatek ke krku a po vrchní hraně trapézu.",
    steps: [
      { id: 1, name: "Tření dlaní (obrácené L)", tip: "Hmat vede ze spodní úrovně lopatek nahoru podél páteře k vlasové linii, přes vrchní hranu trapézu přes ramena dolů zpět do výchozí pozice." },
      { id: 2, name: "Střídavě dlaní (strany zvlášť)", tip: "Křížové tření protilehlé strany šíje a ramene se střídáním stran. Jeden tah je jedna polovina zad a druhý tah je druhá polovina." },
      { id: 3, name: "Vytírání přes ruku (strany zvlášť)", tip: "Vytírání svalů šíje klouzavým pohybem přes ruku. Postupně pro levou i pravou polovinu vršku zad." },
      { id: 4, name: "Tření vidlicí (pouze vrchní hrana trapézu)", tip: "Vidlicí z ukazováku a prostředníku se obtahuje výhradně pouze vrchní hrana trapézu." },
      { id: 5, name: "Hnětení vlnovité dlaněmi a prsty (pouze vrchní hrana trapézu)", tip: "Uchopte svaly a vlnovitě hněťte - ošetřuje se pouze vrchní hrana trapézu. Postupně levá a pak pravá polovina." },
      { id: 6, name: "Hnětení vlnovité prsty a palci (pouze vrchní hrana trapézu)", tip: "Hnětení svalových snopců zaměřené výhradně na vrchní hranu trapézu. Postupně levá a pak pravá polovina." },
      { id: 7, name: "Roztírání částí dlaně - patkou (obrácené L)", tip: "Roztírá se od spodní úrovně lopatek, podél páteře nahoru k vlasové linii a stranou po horní hraně trapézu a obloukem přes ramena zpět. Postupně levá a pak pravá polovina." },
      { id: 8, name: "Roztírání hranou ruky (pouze vrchní hrana trapézu)", tip: "Roztírá se vrchní hrana trapézu táhlým pohybem obou rukou od krku k ramenům a zpět." },
      { id: 9, name: "Roztírání špetkou (obrácené L)", tip: "Roztírá se od spodní roviny lopatek, podél páteře nahoru k vlasové linii, přes vrchní hranu trapézu, obloukem přes ramena zpět. Postupně levá a pak pravá polovina." },
      { id: 10, name: "Roztírání palci krouživě (obrácené L)", tip: "Krouživé roztírání palci po dráze obráceného L od spodní roviny lopatek nahoru k vlasové linii a přes horní hranu trapézu dolů k ramenům. Postupně levá a pak pravá polovina." },
      { id: 11, name: "Stoupající palce (obrácené L)", tip: "Rytmické stoupání palci podél svalových linií po dráze obráceného L od spodní roviny lopatek přes krk k trapézům. Postupně levá a pak pravá polovina." },
      { id: 12, name: "Tepání vějířovité (obrácené L)", tip: "Lehké vějířovité poklepy hranami prstů. Pohyb kopíruje dráhu obráceného L od splavu lopatek přes krk k trapézům." },
      { id: 13, name: "Tepání měkkými pěstmi (obrácené L)", tip: "Pružný a měkký poklep uvolněnou pěstí. Kopíruje dráhu obráceného L od spodní úrovně lopatek ke krku a po horní hraně trapézu." },
      { id: 14, name: "Tepání tvrdými pěstmi (obrácené L)", tip: "Poklep klouby prstů na ramena a trapéz. Pohyb kopíruje dráhu obráceného L od spodní urovně lopatek podél páteře k šíji a po trapézu." },
      { id: 15, name: "Tepání pleskáním (obrácené L)", tip: "Rytmické pleskavé doteky dlaněmi ve tvaru mističek po dráze obráceného L od lopatek ke krku a přes horní hranu trapézů." },
      { id: 16, name: "Tepání škubáním (obrácené L)", tip: "Rychlé prstové uchopování a mírné uvolňování kůže. Kopíruje dráhu obráceného L od spodní roviny lopatek ke krku a přes hranu trapézu." },
      { id: 17, name: "Tepání smetáním (obrácené L)", tip: "Svižné stíravé smetavé pohyby rukou odvádějící napětí po dráze obráceného L od lopatek ke krku a ven z ramen." },
      { id: 18, name: "Chvění", tip: "Jemné vibrační chvění položenými dlaněmi přes celou oblast šíje a trapézů." },
      { id: 19, name: "Závěrečné tření (opačně než úvodní)", tip: "Pomalé, dlouhé pohlazení dlaněmi od ramen vzhůru k ukončení masáže šíje." }
    ]
  }
];
