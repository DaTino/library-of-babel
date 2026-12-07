import type { CultureId } from "../model/types";

/**
 * Original-language shelves (§8.9): one bookcase in each room holds that
 * culture's own literature, in its own language and script — Homer in Greek,
 * the Analects in classical Chinese, Bashō in Japanese, Hafez in Persian.
 * `npm run fetch:originals` downloads them (Project Gutenberg, Wikisource, the
 * Perseus Digital Library, Aozora Bunko) as plain text; the reader shows them
 * in the right direction and script, with a one-line English gloss — but never
 * a translation. Where a culture's corpus is thin, the shelf is topped up from
 * the random pool (§8.5).
 *
 * The Plains (Lakota) and Pacific Northwest rooms hold works written by members
 * of those nations, in English — the language they wrote in — rather than
 * ethnographers' transcriptions of sacred or clan-owned stories. Polynesia
 * likewise holds Queen Liliʻuokalani's own book.
 */

export interface OriginalWork {
  /** The title in the original language and script. */
  title: string;
  author?: string;
  /** One line of English for labels and the reader header: "the Iliad". */
  gloss: string;
  /** BCP-47 tag: grc, la, lzh, zh, ja, sa, ar, fa, is, it, fr, en, nah… */
  language: string;
  /** Verse: keep the line breaks. */
  verse?: boolean;
  /** Exactly one source: */
  gutenberg?: number;
  wikisource?: {
    lang: string;
    page: string;
    /** Fetch the chapter subpages linked from the page (up to N, or 80). */
    subpages?: boolean | number;
    /** …or exactly these pages, in order. */
    parts?: string[];
  };
  perseus?: { corpus: "greek" | "latin"; work: string };
  /** An Aozora Bunko XHTML file URL. */
  aozora?: string;
  /** Earlier Egyptian sentences from the Thesaurus Linguae Aegyptiae dated
   *  within [from, to) (years; negative = BC). */
  tla?: { from: number; to: number };
}

export interface CultureShelf {
  /** Why these, for the docs. */
  note: string;
  works: OriginalWork[];
}

const perseusGreek = (work: string) => ({ corpus: "greek" as const, work });
const perseusLatin = (work: string) => ({ corpus: "latin" as const, work });

export const ORIGINALS: Record<CultureId, CultureShelf> = {
  egypt: {
    note: "Old and Middle Egyptian in Unicode hieroglyphs, with transliteration beneath — the Thesaurus Linguae Aegyptiae's open release of single sentences, bound into one volume per period (it isn't published as whole texts).",
    works: [
      {
        title: "mdw nṯr · I",
        gloss: "god's words: the Old Kingdom, in hieroglyphs",
        language: "egy",
        verse: true,
        tla: { from: -3000, to: -2150 },
      },
      {
        title: "mdw nṯr · II",
        gloss: "god's words: the First Intermediate Period, in hieroglyphs",
        language: "egy",
        verse: true,
        tla: { from: -2150, to: -2030 },
      },
      {
        title: "mdw nṯr · III",
        gloss: "god's words: the Middle Kingdom, in hieroglyphs",
        language: "egy",
        verse: true,
        tla: { from: -2030, to: -1650 },
      },
      {
        title: "mdw nṯr · IV",
        gloss: "god's words: the New Kingdom, in hieroglyphs",
        language: "egy",
        verse: true,
        tla: { from: -1650, to: 500 },
      },
    ],
  },
  mesoamerica: {
    note: "Nahuatl and Maya written down in the alphabet after the conquest: Chimalpahin's annals (by a Nahua historian, in Nahuatl), the Kʼicheʼ drama Rabinal Achí, and Daniel Brinton's 1880s–90s editions of Nahuatl songs and Maya chronicles (in the original, with his English alongside).",
    works: [
      {
        title: "Yntemoca yntlacamecayo yn tlahtoque",
        author: "Domingo Chimalpahin Cuauhtlehuanitzin",
        gloss: "annals of the Chalca kings · Chimalpahin, in Nahuatl",
        language: "nah",
        gutenberg: 21802,
      },
      {
        title: "Rabinal-Achi",
        gloss: "the Rabinal Achí, a Kʼicheʼ Maya dance-drama",
        language: "quc",
        gutenberg: 15309,
      },
      {
        title: "Ancient Nahuatl Poetry",
        author: "ed. Daniel G. Brinton",
        gloss: "27 Nahuatl songs, with English alongside",
        language: "nah",
        verse: true,
        gutenberg: 12219,
      },
      {
        title: "Rig Veda Americanus",
        author: "ed. Daniel G. Brinton",
        gloss: "sacred songs of the Mexica, Nahuatl with English",
        language: "nah",
        verse: true,
        gutenberg: 14993,
      },
      {
        title: "The Annals of the Cakchiquels",
        author: "ed. Daniel G. Brinton",
        gloss: "a Kaqchikel Maya chronicle, with English alongside",
        language: "cak",
        gutenberg: 20775,
      },
      {
        title: "The Maya Chronicles",
        author: "ed. Daniel G. Brinton",
        gloss: "the Books of Chilam Balam, Yucatec with English",
        language: "yua",
        gutenberg: 20205,
      },
    ],
  },
  greece: {
    note: "Epic, drama, philosophy and history in Ancient Greek, from the Perseus Digital Library.",
    works: [
      {
        title: "Ἰλιάς",
        author: "Ὅμηρος",
        gloss: "the Iliad · Homer",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0012/tlg001"),
      },
      {
        title: "Ὀδύσσεια",
        author: "Ὅμηρος",
        gloss: "the Odyssey · Homer",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0012/tlg002"),
      },
      {
        title: "Θεογονία",
        author: "Ἡσίοδος",
        gloss: "Theogony · Hesiod",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0020/tlg001"),
      },
      {
        title: "Ἔργα καὶ Ἡμέραι",
        author: "Ἡσίοδος",
        gloss: "Works and Days · Hesiod",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0020/tlg002"),
      },
      {
        title: "Ἀγαμέμνων",
        author: "Αἰσχύλος",
        gloss: "Agamemnon · Aeschylus",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0085/tlg005"),
      },
      {
        title: "Οἰδίπους Τύραννος",
        author: "Σοφοκλῆς",
        gloss: "Oedipus the King · Sophocles",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0011/tlg004"),
      },
      {
        title: "Ἀντιγόνη",
        author: "Σοφοκλῆς",
        gloss: "Antigone · Sophocles",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0011/tlg002"),
      },
      {
        title: "Μήδεια",
        author: "Εὐριπίδης",
        gloss: "Medea · Euripides",
        language: "grc",
        verse: true,
        perseus: perseusGreek("tlg0006/tlg003"),
      },
      {
        title: "Ἀπολογία Σωκράτους",
        author: "Πλάτων",
        gloss: "the Apology of Socrates · Plato",
        language: "grc",
        perseus: perseusGreek("tlg0059/tlg002"),
      },
      {
        title: "Ἱστορίαι",
        author: "Ἡρόδοτος",
        gloss: "the Histories · Herodotus",
        language: "grc",
        perseus: perseusGreek("tlg0016/tlg001"),
      },
    ],
  },
  china: {
    note: "The classics, the Tang poets, history and the great novels, in classical and vernacular Chinese (Project Gutenberg).",
    works: [
      {
        title: "論語",
        author: "孔子",
        gloss: "the Analects · Confucius",
        language: "lzh",
        gutenberg: 23839,
      },
      {
        title: "道德經",
        author: "老子",
        gloss: "the Dao De Jing · Laozi",
        language: "lzh",
        gutenberg: 7337,
      },
      { title: "詩經", gloss: "the Book of Songs", language: "lzh", verse: true, gutenberg: 23873 },
      { title: "易經", gloss: "the Book of Changes (I Ching)", language: "lzh", gutenberg: 25501 },
      {
        title: "孫子兵法",
        author: "孫子",
        gloss: "the Art of War · Sunzi",
        language: "lzh",
        gutenberg: 23864,
      },
      {
        title: "山海經",
        gloss: "the Classic of Mountains and Seas",
        language: "lzh",
        gutenberg: 25288,
      },
      {
        title: "史記",
        author: "司馬遷",
        gloss: "Records of the Grand Historian · Sima Qian",
        language: "lzh",
        gutenberg: 24226,
      },
      {
        title: "唐詩三百首",
        gloss: "Three Hundred Tang Poems",
        language: "lzh",
        verse: true,
        gutenberg: 52323,
      },
      {
        title: "三國演義",
        author: "羅貫中",
        gloss: "Romance of the Three Kingdoms · Luo Guanzhong",
        language: "zh",
        gutenberg: 23950,
      },
      {
        title: "西遊記",
        author: "吳承恩",
        gloss: "Journey to the West · Wu Cheng'en",
        language: "zh",
        gutenberg: 23962,
      },
    ],
  },
  renaissance_italy: {
    note: "Dante, the founder of literary Italian, and the Renaissance after him — Ariosto, Machiavelli's comedies, Leonardo's notebooks, Michelangelo's letters — in Italian (Project Gutenberg).",
    works: [
      {
        title: "La Divina Commedia",
        author: "Dante Alighieri",
        gloss: "the Divine Comedy · Dante",
        language: "it",
        verse: true,
        gutenberg: 1000,
      },
      {
        title: "La Vita Nuova",
        author: "Dante Alighieri",
        gloss: "the New Life · Dante",
        language: "it",
        gutenberg: 71218,
      },
      {
        title: "Il Comento alla Divina Commedia",
        author: "Giovanni Boccaccio",
        gloss: "Boccaccio's lectures on Dante",
        language: "it",
        gutenberg: 21424,
      },
      {
        title: "Orlando Furioso",
        author: "Ludovico Ariosto",
        gloss: "Orlando Furioso · Ariosto",
        language: "it",
        verse: true,
        gutenberg: 3747,
      },
      {
        title: "La Mandragola · La Clizia · Belfagor",
        author: "Niccolò Machiavelli",
        gloss: "comedies and a fable · Machiavelli",
        language: "it",
        gutenberg: 56498,
      },
      {
        title: "Frammenti letterari e filosofici",
        author: "Leonardo da Vinci",
        gloss: "literary and philosophical fragments · Leonardo",
        language: "it",
        gutenberg: 67931,
      },
      {
        title: "Le lettere",
        author: "Michelangelo Buonarroti",
        gloss: "letters · Michelangelo",
        language: "it",
        gutenberg: 46599,
      },
    ],
  },
  tudor_england: {
    note: "Tudor and Elizabethan English: More's Utopia in Ralph Robinson's 1551 English, Marlowe, Shakespeare's Elizabethan plays, Bacon, Hakluyt.",
    works: [
      {
        title: "Utopia",
        author: "Thomas More (tr. Ralph Robinson, 1551)",
        gloss: "Utopia · Tudor English",
        language: "en",
        gutenberg: 2130,
      },
      {
        title: "The Tragical History of Doctor Faustus",
        author: "Christopher Marlowe",
        gloss: "Doctor Faustus · Marlowe",
        language: "en",
        gutenberg: 779,
      },
      {
        title: "Hamlet",
        author: "William Shakespeare",
        gloss: "Hamlet · Shakespeare",
        language: "en",
        gutenberg: 1524,
      },
      {
        title: "Romeo and Juliet",
        author: "William Shakespeare",
        gloss: "Romeo and Juliet · Shakespeare",
        language: "en",
        gutenberg: 1513,
      },
      {
        title: "A Midsummer Night's Dream",
        author: "William Shakespeare",
        gloss: "A Midsummer Night's Dream · Shakespeare",
        language: "en",
        gutenberg: 1514,
      },
      {
        title: "Essays",
        author: "Francis Bacon",
        gloss: "Essays · Bacon",
        language: "en",
        gutenberg: 575,
      },
      {
        title: "The Faerie Queene, Volume I",
        author: "Edmund Spenser",
        gloss: "The Faerie Queene · Spenser",
        language: "en",
        verse: true,
        gutenberg: 6930,
      },
      {
        title: "Astrophel and Stella",
        author: "Sir Philip Sidney",
        gloss: "Astrophel and Stella · Sidney",
        language: "en",
        verse: true,
        gutenberg: 56375,
      },
      {
        title: "A Defence of Poesie and Poems",
        author: "Sir Philip Sidney",
        gloss: "The Defence of Poesy · Sidney",
        language: "en",
        gutenberg: 1962,
      },
      {
        title: "The Principal Navigations",
        author: "Richard Hakluyt",
        gloss: "Principal Navigations · Hakluyt",
        language: "en",
        gutenberg: 7466,
      },
    ],
  },

  mesopotamia: {
    note: "No openly licensed Akkadian or Sumerian e-texts were found in a usable form; the shelf stays with the Babel pool for now.",
    works: [],
  },
  pacific_northwest: {
    note: "Squamish stories told by Chief Joe Capilano (Sa7plek) and written down by E. Pauline Johnson (Tekahionwake), who wrote in English.",
    works: [
      {
        title: "Legends of Vancouver",
        author: "E. Pauline Johnson (Tekahionwake), from Chief Joe Capilano",
        gloss: "Squamish stories · Capilano and Johnson",
        language: "en",
        gutenberg: 3478,
      },
    ],
  },
  rome: {
    note: "Virgil, Ovid, Lucretius, Catullus, Horace and Caesar in Latin (Project Gutenberg and the Perseus Digital Library).",
    works: [
      {
        title: "Aeneis",
        author: "P. Vergilius Maro",
        gloss: "the Aeneid · Virgil",
        language: "la",
        verse: true,
        gutenberg: 227,
      },
      {
        title: "Georgica",
        author: "P. Vergilius Maro",
        gloss: "the Georgics · Virgil",
        language: "la",
        verse: true,
        gutenberg: 231,
      },
      {
        title: "Bucolica",
        author: "P. Vergilius Maro",
        gloss: "the Eclogues · Virgil",
        language: "la",
        verse: true,
        gutenberg: 229,
      },
      {
        title: "Metamorphoses",
        author: "P. Ovidius Naso",
        gloss: "the Metamorphoses · Ovid",
        language: "la",
        verse: true,
        perseus: perseusLatin("phi0959/phi006"),
      },
      {
        title: "Fasti",
        author: "P. Ovidius Naso",
        gloss: "the Fasti · Ovid",
        language: "la",
        verse: true,
        gutenberg: 8738,
      },
      {
        title: "De Rerum Natura",
        author: "T. Lucretius Carus",
        gloss: "On the Nature of Things · Lucretius",
        language: "la",
        verse: true,
        perseus: perseusLatin("phi0550/phi001"),
      },
      {
        title: "Carmina",
        author: "C. Valerius Catullus",
        gloss: "Poems · Catullus",
        language: "la",
        verse: true,
        perseus: perseusLatin("phi0472/phi001"),
      },
      {
        title: "Carmina",
        author: "Q. Horatius Flaccus",
        gloss: "Odes · Horace",
        language: "la",
        verse: true,
        perseus: perseusLatin("phi0893/phi001"),
      },
      {
        title: "Commentarii de Bello Gallico I–IV",
        author: "C. Iulius Caesar",
        gloss: "the Gallic War, I–IV · Caesar",
        language: "la",
        gutenberg: 218,
      },
      {
        title: "Commentarii de Bello Gallico V–VIII",
        author: "C. Iulius Caesar",
        gloss: "the Gallic War, V–VIII · Caesar",
        language: "la",
        gutenberg: 18837,
      },
    ],
  },
  mali_songhai: {
    note: "Timbuktu's own chronicles (the Taʾrīkh al-Sūdān and Taʾrīkh al-Fattāsh) and Ibn Battuta's account of Mali aren't yet transcribed in an openly licensed e-text; the shelf stays with the Babel pool for now.",
    works: [],
  },
  napoleonic_france: {
    note: "French writing of the Empire years: Madame de Staël, Benjamin Constant, Senancour, Xavier de Maistre, Chateaubriand's memoirs, Stendhal's memory of the campaigns — and Napoleon's own writings (Project Gutenberg).",
    works: [
      {
        title: "Corinne ou l'Italie",
        author: "Madame de Staël",
        gloss: "Corinne · Staël",
        language: "fr",
        gutenberg: 60810,
      },
      {
        title: "De l'Allemagne, t. I",
        author: "Madame de Staël",
        gloss: "On Germany, vol. 1 · Staël",
        language: "fr",
        gutenberg: 66924,
      },
      {
        title: "De l'Allemagne, t. II",
        author: "Madame de Staël",
        gloss: "On Germany, vol. 2 · Staël",
        language: "fr",
        gutenberg: 67933,
      },
      {
        title: "Adolphe",
        author: "Benjamin Constant",
        gloss: "Adolphe · Constant",
        language: "fr",
        gutenberg: 13861,
      },
      {
        title: "Oberman",
        author: "Étienne Pivert de Senancour",
        gloss: "Oberman · Senancour",
        language: "fr",
        gutenberg: 32808,
      },
      {
        title: "Voyage autour de ma chambre",
        author: "Xavier de Maistre",
        gloss: "Voyage Around My Room · de Maistre",
        language: "fr",
        gutenberg: 40248,
      },
      {
        title: "Mémoires d'outre-tombe, t. I",
        author: "Chateaubriand",
        gloss: "Memoirs from Beyond the Grave · Chateaubriand",
        language: "fr",
        gutenberg: 18864,
      },
      {
        title: "La Chartreuse de Parme",
        author: "Stendhal",
        gloss: "The Charterhouse of Parma · Stendhal",
        language: "fr",
        gutenberg: 796,
      },
      {
        title: "Œuvres de Napoléon Bonaparte, t. I",
        author: "Napoléon Bonaparte",
        gloss: "Napoleon's writings, vol. 1",
        language: "fr",
        gutenberg: 12230,
      },
    ],
  },
  edo_japan: {
    note: "Bashō's travel diaries and haiku, Ueda Akinari's tales of the supernatural, and Edo scholarship — Motoori Norinaga and Sugita Genpaku — in Japanese.",
    works: [
      {
        title: "おくのほそ道",
        author: "松尾芭蕉",
        gloss: "The Narrow Road to the Deep North · Bashō",
        language: "ja",
        aozora: "https://www.aozora.gr.jp/cards/002240/files/61619_78128.html",
      },
      {
        title: "野ざらし紀行",
        author: "松尾芭蕉",
        gloss: "Journal of Bleached Bones · Bashō",
        language: "ja",
        wikisource: { lang: "ja", page: "野ざらし紀行" },
      },
      {
        title: "芭蕉俳句全集",
        author: "松尾芭蕉",
        gloss: "Bashō's collected haiku",
        language: "ja",
        verse: true,
        wikisource: { lang: "ja", page: "芭蕉俳句全集" },
      },
      {
        title: "雨月物語",
        author: "上田秋成",
        gloss: "Tales of Moonlight and Rain · Ueda Akinari",
        language: "ja",
        aozora: "https://www.aozora.gr.jp/cards/001271/files/60608_77891.html",
      },
      {
        title: "直毘霊",
        author: "本居宣長",
        gloss: "Naobi no Mitama · Motoori Norinaga",
        language: "ja",
        wikisource: { lang: "ja", page: "直毘霊" },
      },
      {
        title: "蘭學事始",
        author: "杉田玄白",
        gloss: "The Beginnings of Dutch Learning · Sugita Genpaku",
        language: "ja",
        wikisource: { lang: "ja", page: "蘭學事始", subpages: true },
      },
      {
        title: "養生七不可",
        author: "杉田玄白",
        gloss: "Seven Prohibitions for Good Health · Sugita Genpaku",
        language: "ja",
        wikisource: { lang: "ja", page: "養生七不可" },
      },
    ],
  },

  plains_lakota: {
    note: "Works by Dakota and Lakota writers themselves — Zitkála-Šá and Charles Eastman (Ohiyesa) — who wrote in English.",
    works: [
      {
        title: "Old Indian Legends",
        author: "Zitkála-Šá",
        gloss: "Dakota stories retold · Zitkála-Šá",
        language: "en",
        gutenberg: 338,
      },
      {
        title: "American Indian Stories",
        author: "Zitkála-Šá",
        gloss: "memoir and stories · Zitkála-Šá",
        language: "en",
        gutenberg: 10376,
      },
      {
        title: "Indian Boyhood",
        author: "Charles A. Eastman (Ohiyesa)",
        gloss: "a Santee Dakota childhood · Ohiyesa",
        language: "en",
        gutenberg: 337,
      },
      {
        title: "The Soul of the Indian",
        author: "Charles A. Eastman (Ohiyesa)",
        gloss: "Dakota spiritual life · Ohiyesa",
        language: "en",
        gutenberg: 340,
      },
      {
        title: "Old Indian Days",
        author: "Charles A. Eastman (Ohiyesa)",
        gloss: "stories of the old Dakota life · Ohiyesa",
        language: "en",
        gutenberg: 339,
      },
      {
        title: "Indian Heroes and Great Chieftains",
        author: "Charles A. Eastman (Ohiyesa)",
        gloss: "lives of Red Cloud, Sitting Bull, Crazy Horse and others · Ohiyesa",
        language: "en",
        gutenberg: 336,
      },
    ],
  },
  ancient_india: {
    note: "Sanskrit in Devanagari: Kālidāsa's drama and epic, Aśvaghoṣa's life of the Buddha, the Pañcatantra (Wikisource).",
    works: [
      {
        title: "अभिज्ञानशाकुन्तलम्",
        author: "कालिदासः",
        gloss: "Śakuntalā · Kālidāsa",
        language: "sa",
        verse: true,
        wikisource: { lang: "sa", page: "अभिज्ञानशाकुन्तलम्", subpages: true },
      },
      {
        title: "रघुवंशम्",
        author: "कालिदासः",
        gloss: "the Dynasty of Raghu · Kālidāsa",
        language: "sa",
        verse: true,
        wikisource: { lang: "sa", page: "रघुवंशम्", subpages: true },
      },
      {
        title: "बुद्धचरितम्",
        author: "अश्वघोषः",
        gloss: "the Life of the Buddha · Aśvaghoṣa",
        language: "sa",
        verse: true,
        wikisource: { lang: "sa", page: "बुद्धचरितम्", subpages: true },
      },
      {
        title: "पञ्चतन्त्रम्",
        author: "विष्णुशर्मा",
        gloss: "the Pañcatantra · Viṣṇuśarman",
        language: "sa",
        wikisource: { lang: "sa", page: "पञ्चतन्त्रम्", subpages: true },
      },
      {
        title: "ऋग्वेदः",
        gloss: "the Ṛgveda",
        language: "sa",
        verse: true,
        wikisource: { lang: "sa", page: "ऋग्वेदः", subpages: true },
      },
      {
        title: "भगवद्गीता",
        gloss: "the Bhagavad Gītā",
        language: "sa",
        verse: true,
        wikisource: { lang: "sa", page: "भगवद्गीता", subpages: true },
      },
    ],
  },
  viking_norse: {
    note: "The Poetic Edda's Völuspá and Hávamál and Njal's Saga, in Old Norse (modern Icelandic spelling, from Icelandic Wikisource); topped up with Babel books until more sagas are added.",
    works: [
      {
        title: "Völuspá",
        gloss: "the Prophecy of the Seeress · Poetic Edda",
        language: "is",
        verse: true,
        wikisource: { lang: "is", page: "Völuspá" },
      },
      {
        title: "Hávamál",
        gloss: "the Sayings of the High One · Poetic Edda",
        language: "is",
        verse: true,
        wikisource: { lang: "is", page: "Hávamál" },
      },
      {
        title: "Brennu-Njáls saga",
        gloss: "Njal's Saga",
        language: "is",
        wikisource: { lang: "is", page: "Brennu-Njáls saga", subpages: true },
      },
    ],
  },
  islamic_golden_age: {
    note: "Arabic and Persian: Ibn Ṭufayl's philosophical novel, Ibn al-Muqaffaʿ's Kalīla wa-Dimna, the Thousand and One Nights, Hafez's Dīvān and Rumi's Masnavi.",
    works: [
      {
        title: "حي بن يقظان",
        author: "ابن طفيل",
        gloss: "Ḥayy ibn Yaqẓān · Ibn Ṭufayl",
        language: "ar",
        wikisource: { lang: "ar", page: "حي بن يقظان" },
      },
      {
        title: "كليلة ودمنة",
        author: "ابن المقفع",
        gloss: "Kalīla wa-Dimna · Ibn al-Muqaffaʿ",
        language: "ar",
        wikisource: { lang: "ar", page: "كليلة ودمنة", subpages: true },
      },
      {
        title: "ألف ليلة وليلة",
        gloss: "the Thousand and One Nights",
        language: "ar",
        wikisource: { lang: "ar", page: "ألف ليلة وليلة", subpages: true },
      },
      {
        title: "دیوان حافظ",
        author: "حافظ",
        gloss: "the Dīvān · Hafez",
        language: "fa",
        verse: true,
        wikisource: { lang: "fa", page: "دیوان حافظ", subpages: 120 },
      },
      {
        title: "مثنوی معنوی",
        author: "مولوی",
        gloss: "the Masnavi · Rumi",
        language: "fa",
        verse: true,
        wikisource: { lang: "fa", page: "مثنوی معنوی", subpages: true },
      },
    ],
  },
  polynesia: {
    note: "The Māori legend of Hinemoa and Tūtānekai in Māori, and King Kalākaua's own retelling of the legends of Hawaiʻi, written in English (Project Gutenberg).",
    works: [
      {
        title: "Hinemoa",
        author: "ed. H. J. Fletcher",
        gloss: "the legend of Hinemoa and Tūtānekai, in Māori",
        language: "mi",
        gutenberg: 22009,
      },
      {
        title: "The Legends and Myths of Hawaii",
        author: "David Kalākaua, King of Hawaiʻi",
        gloss: "Hawaiian legends · King Kalākaua",
        language: "en",
        gutenberg: 56597,
      },
    ],
  },
  american_19c: {
    note: "The American 19th century in its own words: Melville, Whitman, Dickinson, Thoreau, Emerson, Douglass, Stowe, Hawthorne, Twain, Poe.",
    works: [
      {
        title: "Moby-Dick; or, The Whale",
        author: "Herman Melville",
        gloss: "Moby-Dick · Melville",
        language: "en",
        gutenberg: 2701,
      },
      {
        title: "Leaves of Grass",
        author: "Walt Whitman",
        gloss: "Leaves of Grass · Whitman",
        language: "en",
        verse: true,
        gutenberg: 1322,
      },
      {
        title: "Poems",
        author: "Emily Dickinson",
        gloss: "Poems · Dickinson",
        language: "en",
        verse: true,
        gutenberg: 12242,
      },
      {
        title: "Walden",
        author: "Henry David Thoreau",
        gloss: "Walden · Thoreau",
        language: "en",
        gutenberg: 205,
      },
      {
        title: "Essays: First Series",
        author: "Ralph Waldo Emerson",
        gloss: "Essays · Emerson",
        language: "en",
        gutenberg: 2944,
      },
      {
        title: "Narrative of the Life of Frederick Douglass",
        author: "Frederick Douglass",
        gloss: "Narrative · Douglass",
        language: "en",
        gutenberg: 23,
      },
      {
        title: "Uncle Tom's Cabin",
        author: "Harriet Beecher Stowe",
        gloss: "Uncle Tom's Cabin · Stowe",
        language: "en",
        gutenberg: 203,
      },
      {
        title: "The Scarlet Letter",
        author: "Nathaniel Hawthorne",
        gloss: "The Scarlet Letter · Hawthorne",
        language: "en",
        gutenberg: 25344,
      },
      {
        title: "Adventures of Huckleberry Finn",
        author: "Mark Twain",
        gloss: "Huckleberry Finn · Twain",
        language: "en",
        gutenberg: 76,
      },
      {
        title: "The Works of Edgar Allan Poe, Volume 1",
        author: "Edgar Allan Poe",
        gloss: "Tales · Poe",
        language: "en",
        gutenberg: 2147,
      },
    ],
  },
};
