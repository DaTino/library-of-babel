import type { CultureId } from "../model/types";

/**
 * The hand-picked collection (§8.8): for each room, paintings *of* its culture —
 * by anyone, so an art-museum hang (David Roberts's Egypt, Panini's Rome, Emily
 * Carr's Haida villages, Hokusai) — and famous artifacts made *by* it. Each
 * visit hangs 3 of the paintings and shows 4 of the artifacts (3 on the shelves,
 * 1 in the centre case). Plus the boiler room's occult objects (§2.8).
 *
 * Every entry is a Wikimedia Commons file (which also hosts the Met's CC0
 * images). `npm run fetch:collection` re-checks each license — CC0 / PD /
 * CC BY / CC BY-SA only (§8.4) — and downloads it; labels are authored here,
 * attribution and the source link come from Commons. Generated from a reviewed
 * search; edit freely. Rooms fall back to the random pool (§9) for anything
 * missing.
 */

export interface CollectionPick {
  /** The Commons file page title, "File:…". */
  file: string;
  title: string;
  creator?: string;
  date?: string;
}

export interface CultureCollection {
  paintings: CollectionPick[];
  artifacts: CollectionPick[];
}

export const COLLECTIONS: Record<CultureId, CultureCollection> = {
  egypt: {
    paintings: [
      {
        file: "File:Colossal statues excavated at Abu Simbel, seen from the Nile Wellcome V0049352.jpg",
        title: "The Colossi of Abu Simbel, from the Nile",
        creator: "after David Roberts",
        date: "1846–49",
      },
      {
        file: "File:Part of the hall of columns at Karnak-Thebes - David Roberts, R.A. LCCN2002718672.jpg",
        title: "The Great Hall at Karnak",
        creator: "David Roberts",
        date: "1846–49",
      },
      {
        file: "File:Nebamun-Detail.JPG",
        title: "Nebamun Hunting in the Marshes (tomb painting)",
        creator: "Tomb-chapel of Nebamun, Thebes",
        date: "c. 1350 BC",
      },
      {
        file: "File:Funeral of a Mummy on the Nile - Frederick Arthur Bridgman.jpg",
        title: "Funeral of a Mummy on the Nile",
        creator: "Frederick Arthur Bridgman",
        date: "1877",
      },
      {
        file: "File:1867 Edward Poynter - Israel in Egypt.jpg",
        title: "Israel in Egypt",
        creator: "Edward Poynter",
        date: "1867",
      },
      {
        file: "File:Facsimile painting from the 'Green Room' in the North Palace at Amarna MET eg30.4.136.jpg",
        title: "Birds in a Papyrus Thicket (facsimile, Amarna)",
        creator: "Nina de Garis Davies",
        date: "1920s",
      },
    ],
    artifacts: [
      {
        file: "File:Rosetta Stone.JPG",
        title: "The Rosetta Stone",
        creator: "Ptolemaic Egypt",
        date: "196 BC",
      },
      {
        file: "File:Nofretete Neues Museum.jpg",
        title: "Bust of Nefertiti",
        creator: "Thutmose (workshop)",
        date: "c. 1345 BC",
      },
      {
        file: "File:The golden mask of Tutankhamun inside the Grand Egyptian Museum.jpg",
        title: "Funerary Mask of Tutankhamun",
        creator: "New Kingdom",
        date: "c. 1323 BC",
      },
      {
        file: "File:Standing Hippopotamus MET DP248993.jpg",
        title: "Hippopotamus (“William”)",
        creator: "Middle Kingdom",
        date: "c. 1961–1878 BC",
      },
      {
        file: "File:Large Seated Statue of Hatshepsut MET 21P FIG3A3 3R3.jpg",
        title: "Seated Statue of Hatshepsut",
        creator: "New Kingdom",
        date: "c. 1479–1458 BC",
      },
      {
        file: "File:Book of the Dead of Hunefer sheet 3.jpg",
        title: "Book of the Dead of Hunefer — the Weighing of the Heart",
        creator: "Thebes",
        date: "c. 1275 BC",
      },
      {
        file: "File:Narmer Palette (verso).jpg",
        title: "The Narmer Palette",
        creator: "Early Dynastic Egypt",
        date: "c. 3100 BC",
      },
      {
        file: "File:The seated scribe-E 3023-IMG 4267-gradient-contrast.jpg",
        title: "The Seated Scribe",
        creator: "Old Kingdom",
        date: "c. 2600 BC",
      },
    ],
  },
  mesoamerica: {
    paintings: [
      {
        file: "File:TulumCatherwood1844.jpg",
        title: "Tulum",
        creator: "Frederick Catherwood",
        date: "1844",
      },
      {
        file: "File:Altar and Stela D. Copán.jpg",
        title: "Stela D and Altar, Copán",
        creator: "Frederick Catherwood",
        date: "1844",
      },
      {
        file: "File:Codex Mendoza folio 2r.jpg",
        title: "The Founding of Tenochtitlan (Codex Mendoza)",
        creator: "Nahua scribes",
        date: "c. 1541",
      },
      {
        file: "File:Xolotl, Codex Borgia page 37.jpg",
        title: "Codex Borgia",
        creator: "Mixtec–Puebla tradition",
        date: "before 1500",
      },
      {
        file: "File:The Florentine Codex- Agriculture.tiff",
        title: "Florentine Codex",
        creator: "Bernardino de Sahagún and Nahua artists",
        date: "1577",
      },
      {
        file: "File:Bonampak painting.jpg",
        title: "The Murals of Bonampak",
        creator: "Maya",
        date: "c. AD 790",
      },
    ],
    artifacts: [
      {
        file: "File:Native Americans. Aztec Calendar Stone, also called Stone of the Sun.tif",
        title: "The Sun Stone",
        creator: "Mexica (Aztec)",
        date: "c. 1502–1521",
      },
      {
        file: "File:Villahermosa, Parque-Museo La Venta, Colossal Head (20686566115).jpg",
        title: "Colossal Head",
        creator: "Olmec",
        date: "c. 1200–900 BC",
      },
      {
        file: "File:Maya Jade Mask of Kinich Hanab Pakal, Ruler of Palenque, 615-683 AD.jpg",
        title: "Jade Funerary Mask of Pakal",
        creator: "Maya, Palenque",
        date: "AD 683",
      },
      {
        file: "File:Coatlicue (Museo Nacional de Antropología) 20250426 160346.jpg",
        title: "Coatlicue",
        creator: "Mexica (Aztec)",
        date: "c. 1500",
      },
      {
        file: "File:Moctezuma's feather headdress, ca. 1515, Mexico; Weltmuseum, Vienna (3).jpg",
        title: "Feather Headdress (“Penacho of Moctezuma”)",
        creator: "Mexica (Aztec)",
        date: "c. 1515",
      },
      {
        file: "File:Yaxchilan Lintel 24.jpg",
        title: "Lintel 24, Yaxchilan",
        creator: "Maya",
        date: "c. AD 725",
      },
      {
        file: "File:Chac Mool Chichen Itza 01.JPG",
        title: "Chac Mool",
        creator: "Maya–Toltec, Chichén Itzá",
        date: "c. 900–1200",
      },
      {
        file: "File:Mask Teotihuacan sculpture-70.1999.12.1-DSC00140-black.jpg",
        title: "Stone Mask",
        creator: "Teotihuacan",
        date: "c. 200–600",
      },
    ],
  },
  greece: {
    paintings: [
      {
        file: "File:David - The Death of Socrates.jpg",
        title: "The Death of Socrates",
        creator: "Jacques-Louis David",
        date: "1787",
      },
      {
        file: "File:1868 Lawrence Alma-Tadema - Phidias Showing the Frieze of the Parthenon to his Friends.jpg",
        title: "Phidias Showing the Frieze of the Parthenon",
        creator: "Lawrence Alma-Tadema",
        date: "1868",
      },
      {
        file: "File:Leo von Klenze - The Acropolis at Athens - WGA12199.jpg",
        title: "The Acropolis at Athens",
        creator: "Leo von Klenze",
        date: "1846",
      },
      {
        file: "File:Sir Lawrence Alma-Tadema, RA, OM - Sappho and Alcaeus - Walters 37159.jpg",
        title: "Sappho and Alcaeus",
        creator: "Lawrence Alma-Tadema",
        date: "1881",
      },
      {
        file: "File:Leighton Captive Andromache.jpg",
        title: "Captive Andromache",
        creator: "Frederic Leighton",
        date: "c. 1888",
      },
      {
        file: "File:Jean-Léon Gérôme, Pygmalion and Galatea, ca. 1890.jpg",
        title: "Pygmalion and Galatea",
        creator: "Jean-Léon Gérôme",
        date: "c. 1890",
      },
    ],
    artifacts: [
      {
        file: "File:Antikythera Fragment 20 (Front).webp",
        title: "The Antikythera Mechanism",
        creator: "Hellenistic Greece",
        date: "c. 150–100 BC",
      },
      {
        file: "File:Venus de Milo.JPG",
        title: "Aphrodite of Milos (Venus de Milo)",
        creator: "Hellenistic Greece",
        date: "c. 150–125 BC",
      },
      {
        file: "File:Aurige. Musée Delphes. Grèce.png",
        title: "The Charioteer of Delphi",
        creator: "Classical Greece",
        date: "c. 470 BC",
      },
      {
        file: "File:Agamemnon mask NAMA Athens Greece.jpg",
        title: "The “Mask of Agamemnon”",
        creator: "Mycenae",
        date: "c. 1550 BC",
      },
      {
        file: "File:Nike of Samothrace, Paris, Louvre.jpg",
        title: "Winged Victory of Samothrace",
        creator: "Hellenistic Greece",
        date: "c. 190 BC",
      },
      {
        file: "File:Achilles and Ajax playing dice, Attic black-figured amphora, signed by Exekias as both painter and potter, 540-530 BC, inv. 16757 - Museo Gregoriano Etrusco - Vatican Museums - DSC01049.jpg",
        title: "Achilles and Ajax Playing Dice",
        creator: "Exekias",
        date: "c. 540 BC",
      },
      {
        file: "File:Marble statue of a kouros (youth) MET DT247656.jpg",
        title: "Marble Statue of a Kouros",
        creator: "Archaic Attica",
        date: "c. 590–580 BC",
      },
      {
        file: "File:Bronze Zeus or Poseidon NAMA X 15161 Athens Greece.jpg",
        title: "The Artemision Bronze",
        creator: "Classical Greece",
        date: "c. 460 BC",
      },
    ],
  },
  china: {
    paintings: [
      {
        file: "File:Along the River During the Qingming Festival (Qing Court Version).jpg",
        title: "Along the River During the Qingming Festival",
        creator: "Zhang Zeduan",
        date: "12th century",
      },
      {
        file: "File:唐 韓幹 照夜白圖 卷-Night-Shining White MET DP153679.jpg",
        title: "Night-Shining White",
        creator: "Han Gan",
        date: "c. 750",
      },
      {
        file: "File:Guo Xi - Early Spring (large).jpg",
        title: "Early Spring",
        creator: "Guo Xi",
        date: "1072",
      },
      {
        file: "File:Fan Kuan - Travelers Among Mountains and Streams - Google Art Project.jpg",
        title: "Travelers among Mountains and Streams",
        creator: "Fan Kuan",
        date: "c. 1000",
      },
      {
        file: "File:Huang Gongwang. Dwelling in the Fuchun Mountains. detail. National Palace Museum, Taipei.jpg",
        title: "Dwelling in the Fuchun Mountains",
        creator: "Huang Gongwang",
        date: "1350",
      },
      {
        file: "File:元 錢選 王羲之觀鵝圖 卷-Wang Xizhi watching geese MET DP273822.jpg",
        title: "Wang Xizhi Watching Geese",
        creator: "Qian Xuan",
        date: "c. 1295",
      },
    ],
    artifacts: [
      {
        file: "File:Terracotta warriors (58322).jpg",
        title: "The Terracotta Army",
        creator: "Qin dynasty",
        date: "c. 210 BC",
      },
      {
        file: "File:Western Han Jade Burial Suit of Liu Sheng - a.jpg",
        title: "Jade Burial Suit of Liu Sheng",
        creator: "Western Han",
        date: "c. 113 BC",
      },
      {
        file: "File:Bronze Animal Mask from Sanxingdui 8.jpg",
        title: "Bronze Mask",
        creator: "Sanxingdui",
        date: "c. 1200 BC",
      },
      {
        file: "File:Shang Bronze Si Mu Wu Fang Ding, Copy (45175650294).jpg",
        title: "Simuwu (Houmuwu) Ding (replica)",
        creator: "Shang dynasty",
        date: "c. 1200 BC",
      },
      {
        file: "File:Caparisoned horse, Shaanxi or Henan province, China, Tang dynasty, 675-750 AD, earthenware with sancai glaze - Portland Art Museum - Portland, Oregon - DSC08396.jpg",
        title: "Glazed Pottery Horse (sancai)",
        creator: "Tang dynasty",
        date: "8th century",
      },
      {
        file: "File:Ming Dynasty Xuande Archaic Porcelain Vase.jpg",
        title: "Blue-and-White Porcelain",
        creator: "Ming dynasty",
        date: "15th century",
      },
      {
        file: "File:Liangzhu Culture Jade Bi Disc 07.jpg",
        title: "Jade Bi Disc",
        creator: "Liangzhu culture",
        date: "c. 3000 BC",
      },
    ],
  },
  renaissance_italy: {
    paintings: [
      {
        file: "File:Botticelli-primavera.jpg",
        title: "Primavera",
        creator: "Sandro Botticelli",
        date: "c. 1480",
      },
      {
        file: 'File:"The School of Athens" by Raffaello Sanzio da Urbino.jpg',
        title: "The School of Athens",
        creator: "Raphael",
        date: "1509–11",
      },
      {
        file: "File:Mona Lisa, by Leonardo da Vinci, from C2RMF retouched.jpg",
        title: "Mona Lisa",
        creator: "Leonardo da Vinci",
        date: "c. 1503–19",
      },
      {
        file: "File:Piero della Francesca - The Flagellation (detail) - WGA17601.jpg",
        title: "The Flagellation (detail)",
        creator: "Piero della Francesca",
        date: "c. 1460",
      },
      {
        file: "File:Michelangelo - Creation of Adam (cropped).jpg",
        title: "The Creation of Adam",
        creator: "Michelangelo",
        date: "c. 1512",
      },
      {
        file: "File:Angelico - Annunciation - San Marco north corridor.jpg",
        title: "The Annunciation",
        creator: "Fra Angelico",
        date: "c. 1440",
      },
    ],
    artifacts: [
      {
        file: "File:Michelangelo's David 2015.jpg",
        title: "David",
        creator: "Michelangelo",
        date: "1501–04",
      },
      {
        file: "File:Lorenzo ghiberti, porta del paradiso, 1425-52, 01 adamo ed eva-edit.jpg",
        title: "Adam and Eve, from the Gates of Paradise",
        creator: "Lorenzo Ghiberti",
        date: "1425–52",
      },
      {
        file: "File:Donatello - David - Florença.jpg",
        title: "David",
        creator: "Donatello",
        date: "c. 1440",
      },
      {
        file: "File:Perseus Medusa Cellini Lanzi Florence.jpg",
        title: "Perseus with the Head of Medusa",
        creator: "Benvenuto Cellini",
        date: "1545–54",
      },
      {
        file: "File:Da Vinci Vitruve Luc Viatour.jpg",
        title: "Vitruvian Man",
        creator: "Leonardo da Vinci",
        date: "c. 1490",
      },
      {
        file: "File:Bartolomeo Colleoni by Andrea del Verrocchio.jpg",
        title: "Equestrian Statue of Bartolomeo Colleoni",
        creator: "Andrea del Verrocchio",
        date: "1480s",
      },
      {
        file: "File:Galilei's older telescope, eyepiece part, Museo Galileo, Florence, Inv. 2428, 224093.jpg",
        title: "Galileo's Telescope",
        creator: "Galileo Galilei",
        date: "1609",
      },
      {
        file: "File:Saliera Cellini Vienna 18 04 2013 01 B.jpg",
        title: "The Salt Cellar (Saliera)",
        creator: "Benvenuto Cellini",
        date: "1540–43",
      },
    ],
  },
  tudor_england: {
    paintings: [
      {
        file: "File:Hans Holbein the Younger - The Ambassadors - Google Art Project.jpg",
        title: "The Ambassadors",
        creator: "Hans Holbein the Younger",
        date: "1533",
      },
      {
        file: "File:After Hans Holbein the Younger - Portrait of Henry VIII - Google Art Project.jpg",
        title: "Henry VIII",
        creator: "after Hans Holbein the Younger",
        date: "c. 1537",
      },
      {
        file: "File:Elizabeth I (Armada Portrait).jpg",
        title: "The Armada Portrait of Elizabeth I",
        creator: "attributed to George Gower",
        date: "c. 1588",
      },
      {
        file: "File:Nicholas Hilliard - Young Man Among Roses - V&A P.163-1910.jpg",
        title: "Young Man Among Roses",
        creator: "Nicholas Hilliard",
        date: "c. 1587",
      },
      {
        file: "File:The Field of the Cloth of Gold.jpg",
        title: "The Field of the Cloth of Gold",
        creator: "British School",
        date: "c. 1545",
      },
      {
        file: "File:Queen Elizabeth I ('The Ditchley portrait') by Marcus Gheeraerts the Younger.jpg",
        title: "The Ditchley Portrait",
        creator: "Marcus Gheeraerts the Younger",
        date: "c. 1592",
      },
    ],
    artifacts: [
      {
        file: "File:Field Armor of King Henry VIII of England (reigned 1509–47) MET DT205963.jpg",
        title: "Armour of Henry VIII",
        creator: "Royal Workshops, Greenwich",
        date: "1544",
      },
      {
        file: "File:The hull of the Mary Rose - geograph.org.uk - 7578831.jpg",
        title: "The Mary Rose",
        creator: "Henry VIII's navy",
        date: "1511",
      },
      {
        file: "File:WLA vanda The Great Bed of Ware 4.jpg",
        title: "The Great Bed of Ware",
        creator: "English",
        date: "c. 1590",
      },
      {
        file: "File:Hampton Court Astronomical Clock - Joy of Museums 2.jpg",
        title: "The Hampton Court Astronomical Clock",
        creator: "Nicholas Oursian",
        date: "1540",
      },
      {
        file: "File:Book of Common Prayer, 1549 (2).jpg",
        title: "The Book of Common Prayer",
        creator: "Thomas Cranmer",
        date: "1549",
      },
      {
        file: "File:Astrolabio di Thomas Gemini inv.1093, recto IF 22781.jpg",
        title: "Astrolabe",
        creator: "Thomas Gemini",
        date: "16th century",
      },
    ],
  },
  mesopotamia: {
    paintings: [
      {
        file: "File:Pieter Bruegel the Elder - The Tower of Babel (Vienna) - Google Art Project - edited.jpg",
        title: "The Tower of Babel",
        creator: "Pieter Bruegel the Elder",
        date: "1563",
      },
      {
        file: "File:Death of Sardanapalus by Eugène Delacroix.jpg",
        title: "The Death of Sardanapalus",
        creator: "Eugène Delacroix",
        date: "1827",
      },
      {
        file: "File:Babylonian marriage market.jpg",
        title: "The Babylonian Marriage Market",
        creator: "Edwin Long",
        date: "1875",
      },
      {
        file: "File:Rembrandt-Belsazar.jpg",
        title: "Belshazzar's Feast",
        creator: "Rembrandt",
        date: "c. 1636",
      },
      {
        file: "File:Fall of nineveh.jpg",
        title: "The Fall of Nineveh",
        creator: "John Martin",
        date: "1829",
      },
      {
        file: "File:Artist’s impression of Assyrian palaces from The Monuments of Nineveh by Sir Austen Henry Layard, 1853.jpg",
        title: "A Palace of Nimrud Restored",
        creator: "James Fergusson, for Layard",
        date: "1853",
      },
    ],
    artifacts: [
      {
        file: "File:Standard of Ur - War.jpg",
        title: "The Standard of Ur (war side)",
        creator: "Sumerian, Ur",
        date: "c. 2600 BC",
      },
      {
        file: "File:P1050763 Louvre code Hammurabi face rwk.JPG",
        title: "The Code of Hammurabi",
        creator: "Babylon",
        date: "c. 1754 BC",
      },
      {
        file: "File:Pergamon museum Ishtar Gate.jpg",
        title: "The Ishtar Gate",
        creator: "Neo-Babylonian",
        date: "c. 575 BC",
      },
      {
        file: "File:The Gate of Nimrud (Metropolitan Museum).jpg",
        title: "Lamassu (Human-headed Winged Bull)",
        creator: "Neo-Assyrian, Nimrud",
        date: "883–859 BC",
      },
      {
        file: "File:British Museum Flood Tablet 1.jpg",
        title: "The Flood Tablet (Epic of Gilgamesh, Tablet XI)",
        creator: "Neo-Assyrian, Nineveh",
        date: "7th century BC",
      },
      {
        file: "File:Ram in a Thicket head on.jpg",
        title: "Ram in a Thicket",
        creator: "Sumerian, Ur",
        date: "c. 2600 BC",
      },
      {
        file: "File:British Museum Queen of the Night.jpg",
        title: "The Queen of the Night",
        creator: "Old Babylonian",
        date: "c. 1800 BC",
      },
      {
        file: "File:Cyrus Cylinder 2.jpg",
        title: "The Cyrus Cylinder",
        creator: "Achaemenid Babylon",
        date: "c. 539 BC",
      },
    ],
  },
  pacific_northwest: {
    paintings: [
      {
        file: "File:Emily Carr - Indian Church.jpg",
        title: "Indian Church",
        creator: "Emily Carr",
        date: "1929",
      },
      {
        file: "File:Emily-carr-vanquished1930.png",
        title: "Vanquished",
        creator: "Emily Carr",
        date: "1930",
      },
      {
        file: "File:Paul Kane - Chinook Indians in Front of Mount Hood.jpg",
        title: "Chinook Encampment before Mount Hood",
        creator: "Paul Kane",
        date: "c. 1850",
      },
      {
        file: "File:A View of the Habitations in Nootka Sound - drawn by John Webber, during Cook's third voyage.jpg",
        title: "A View of the Habitations in Nootka Sound",
        creator: "John Webber",
        date: "1778",
      },
      {
        file: "File:Emily Carr - Totem Mother.jpg",
        title: "Totem Mother, Kitwancool",
        creator: "Emily Carr",
        date: "1928",
      },
      {
        file: "File:The Interior of a House in Nootka Sound (BM 1853,1210.360).jpg",
        title: "Interior of a House in Nootka Sound",
        creator: "John Webber",
        date: "1778",
      },
    ],
    artifacts: [
      {
        file: "File:Chilkat blanket, c. 1890, mountain goat wool and cedar bark, Lowe Art Museum.jpg",
        title: "Chilkat Robe",
        creator: "Tlingit",
        date: "c. 1890",
      },
      {
        file: "File:Haida Totem Pole, Jasper, Alta.jpg",
        title: "Totem Pole",
        creator: "Haida",
        date: "19th century",
      },
      {
        file: "File:Kwakwaka'wakw transformation mask.jpg",
        title: "Transformation Mask",
        creator: "Kwakwakaʼwakw",
        date: "19th century",
      },
      {
        file: "File:Raven Rattle, late 19th Century Tlingit culture; Fort Wrangell, Alaska.jpg",
        title: "Raven Rattle",
        creator: "Tlingit",
        date: "19th century",
      },
      {
        file: "File:Haida Wood-carving, open plaque.jpg",
        title: "Carved Plaque",
        creator: "Haida",
        date: "19th century",
      },
      {
        file: "File:Bentwood chest front.jpg",
        title: "Bentwood Chest",
        creator: "Northwest Coast",
        date: "19th century",
      },
      {
        file: "File:Casco y collera de lobo tlingit (M. América, Madrid) 01.jpg",
        title: "Wolf Helmet and Collar",
        creator: "Tlingit",
        date: "18th–19th century",
      },
      {
        file: "File:Large Haida dugout canoe with carved figures on prow (46922 LS).jpg",
        title: "Dugout Canoe",
        creator: "Haida",
        date: "19th century",
      },
    ],
  },
  rome: {
    paintings: [
      {
        file: "File:Giovanni Paolo Panini – Ancient Rome.jpg",
        title: "Ancient Rome",
        creator: "Giovanni Paolo Panini",
        date: "1757",
      },
      {
        file: "File:Jean-Leon Gerome Pollice Verso.jpg",
        title: "Pollice Verso",
        creator: "Jean-Léon Gérôme",
        date: "1872",
      },
      {
        file: "File:The Roses of Heliogabalus.jpg",
        title: "The Roses of Heliogabalus",
        creator: "Lawrence Alma-Tadema",
        date: "1888",
      },
      {
        file: "File:Cole Thomas The Consummation The Course of the Empire 1836.jpg",
        title: "The Course of Empire: The Consummation of Empire",
        creator: "Thomas Cole",
        date: "1836",
      },
      {
        file: "File:Hubert Robert - Roman Ruins with Laundresses - 2003.13 - Clark Art Institute.tiff",
        title: "Roman Ruins",
        creator: "Hubert Robert",
        date: "18th century",
      },
      {
        file: "File:Joseph Mallord William Turner - Ancient Rome; Agrippina Landing with the Ashes of Germanicus - Google Art Project.jpg",
        title: "Ancient Rome; Agrippina Landing with the Ashes of Germanicus",
        creator: "J. M. W. Turner",
        date: "1839",
      },
    ],
    artifacts: [
      {
        file: "File:Statue-Augustus.jpg",
        title: "Augustus of Prima Porta",
        creator: "Roman",
        date: "1st century AD",
      },
      {
        file: "File:Lupa Capitolina, Rome.jpg",
        title: "The Capitoline Wolf",
        creator: "Etruscan/medieval",
        date: "uncertain",
      },
      {
        file: "File:Portland vase MET DP104684.jpg",
        title: "The Portland Vase",
        creator: "Roman",
        date: "c. AD 5–25",
      },
      {
        file: "File:Marcus Aurelius Capitoline Hill September 2015-1.jpg",
        title: "Equestrian Statue of Marcus Aurelius",
        creator: "Roman",
        date: "c. AD 175",
      },
      {
        file: "File:Fayum egyptian funerary portrait 1627 NAMAthens.jpg",
        title: "Fayum Mummy Portrait",
        creator: "Roman Egypt",
        date: "2nd century AD",
      },
      {
        file: "File:Cubiculum (bedroom) from the Villa of P. Fannius Synistor at Boscoreale MET DP170943.jpg",
        title: "Cubiculum from the Villa at Boscoreale",
        creator: "Roman",
        date: "c. 50–40 BC",
      },
      {
        file: "File:Cave canem mosaic (Pompeii).jpg",
        title: "Cave Canem Mosaic",
        creator: "Pompeii",
        date: "1st century AD",
      },
      {
        file: "File:Gemma Augustea, a two-layered sardonyx depicting the Emperor Augustus surrounded by goddesses and allegories, 9-12 AD, Kunsthistorisches Museum, Vienna (21036461833).jpg",
        title: "The Gemma Augustea",
        creator: "Roman",
        date: "AD 9–12",
      },
    ],
  },
  mali_songhai: {
    paintings: [
      {
        file: "File:Catalan Atlas BNF Sheet 6 Mansa Musa (cropped).jpg",
        title: "Mansa Musa on the Catalan Atlas",
        creator: "Abraham Cresques",
        date: "1375",
      },
      {
        file: "File:Caillie 1830 Timbuktu view.jpg",
        title: "A View of Timbuktu",
        creator: "after René Caillié",
        date: "1830",
      },
      {
        file: "File:Barthtimbuktu.jpg",
        title: "Timbuktu",
        creator: "after Heinrich Barth",
        date: "1858",
      },
      {
        file: "File:Djenne Fortier 413 - Ruines de l'ancienne Mosquée.jpg",
        title: "Ruins of the Old Mosque, Djenné",
        creator: "Edmond Fortier",
        date: "c. 1906",
      },
      {
        file: "File:Dubois - Tombouctou la mystérieuse, 1897 - Frontispice.jpg",
        title: "Timbuktu the Mysterious",
        creator: "after Félix Dubois",
        date: "1897",
      },
      {
        file: "File:Sankore Moske Timboektoe.JPG",
        title: "The Sankore Mosque",
        creator: "Timbuktu",
        date: "photograph",
      },
    ],
    artifacts: [
      {
        file: "File:Timbuktu-manuscripts-astronomy-mathematics.jpg",
        title: "Timbuktu Manuscripts",
        creator: "Timbuktu scholars",
        date: "13th–19th century",
      },
      {
        file: "File:Brooklyn Museum 1989.51.14 Chi Wara Headdress Male.jpg",
        title: "Chiwara Headdress",
        creator: "Bamana",
        date: "19th–20th century",
      },
      {
        file: "File:Figure- Seated Couple MET DT1217.jpg",
        title: "Seated Couple",
        creator: "Dogon",
        date: "16th–19th century",
      },
      {
        file: "File:Seated figure grom Mali, 13th century, Djenné peoples, Metropolitan Museum of Art, 1981.218.JPG",
        title: "Terracotta Figure",
        creator: "Djenné-Djenno",
        date: "13th–15th century",
      },
      {
        file: "File:MaliDjennéMosquée.JPG",
        title: "The Great Mosque of Djenné",
        creator: "Djenné",
        date: "rebuilt 1907",
      },
      {
        file: "File:Djinguereber Mosque, Timbuktu, Mali.jpg",
        title: "The Djinguereber Mosque",
        creator: "commissioned by Mansa Musa",
        date: "1327",
      },
      {
        file: "File:Tombeau askia de loin.jpg",
        title: "Tomb of Askia Muhammad",
        creator: "Gao",
        date: "1495",
      },
    ],
  },
  napoleonic_france: {
    paintings: [
      {
        file: "File:Napoleon at the Great St. Bernard - Jacques-Louis David - Google Cultural Institute.jpg",
        title: "Napoleon Crossing the Alps",
        creator: "Jacques-Louis David",
        date: "1801",
      },
      {
        file: "File:Jacques-Louis David - The Emperor Napoleon in His Study at the Tuileries - Google Art Project.jpg",
        title: "The Emperor Napoleon in His Study at the Tuileries",
        creator: "Jacques-Louis David",
        date: "1812",
      },
      {
        file: "File:Jacques-Louis David - The Coronation of Napoleon (1805-1807).jpg",
        title: "The Coronation of Napoleon",
        creator: "Jacques-Louis David",
        date: "1805–07",
      },
      {
        file: "File:Antoine-Jean Gros - Bonaparte au pont d'Arcole(1796).jpg",
        title: "Bonaparte at the Pont d'Arcole",
        creator: "Antoine-Jean Gros",
        date: "1796",
      },
      {
        file: "File:(Venice) Portrait of Madame Récamier after François Gérard - Museo Correr.jpg",
        title: "Madame Récamier",
        creator: "after François Gérard",
        date: "1800",
      },
      {
        file: "File:Villers Young Woman Drawing.jpg",
        title: "Marie Joséphine Charlotte du Val d'Ognes",
        creator: "Marie-Denise Villers",
        date: "1801",
      },
    ],
    artifacts: [
      {
        file: "File:Hoedenmakerij Poupard - 'Bicorne' van Napoleon in 1815 5-07-2021 10-31-36.jpg",
        title: "Napoleon's Bicorne",
        creator: "Poupard, hatmaker",
        date: "1815",
      },
      {
        file: "File:Description de l'Égypte Frontispiece.png",
        title: "Description de l'Égypte (frontispiece)",
        creator: "Commission des sciences et des arts",
        date: "1809",
      },
      {
        file: "File:Code Civil 1804.png",
        title: "Code civil des Français",
        creator: "first edition",
        date: "1804",
      },
      {
        file: "File:Death mask of Napoleon-MAHG 002793-IMG 8871.JPG",
        title: "Death Mask of Napoleon",
        creator: "after Francesco Antommarchi",
        date: "1821",
      },
      {
        file: "File:Throne of Napoleon, in the throne room of Fontainebleau Palace.jpg",
        title: "Throne Room, Fontainebleau",
        creator: "Empire style",
        date: "1808",
      },
      {
        file: "File:Sèvres Porcelain Manufactory - Vase - Walters 48757.jpg",
        title: "Sèvres Porcelain Vase",
        creator: "Manufacture de Sèvres",
        date: "c. 1810",
      },
      {
        file: "File:Château de Malmaison - Bibliothèque 001.jpg",
        title: "Napoleon's Library, Château de Malmaison",
        creator: "Charles Percier and Pierre Fontaine",
        date: "1800",
      },
    ],
  },
  edo_japan: {
    paintings: [
      {
        file: "File:Tsunami by hokusai 19th century.jpg",
        title: "Under the Wave off Kanagawa",
        creator: "Katsushika Hokusai",
        date: "c. 1830–32",
      },
      {
        file: "File:Katsushika Hokusai, published by Nishimuraya Yohachi (Eijudō) - Fine Wind, Clear Weather (Gaifū kaisei), also known as Red Fuji, from the series Thirty-six Views o... - Google Art Project - Cropped.jpg",
        title: "Fine Wind, Clear Morning (Red Fuji)",
        creator: "Katsushika Hokusai",
        date: "c. 1830–32",
      },
      {
        file: "File:Hiroshige, Sudden shower over Shin-Ōhashi bridge and Atake, 1857.jpg",
        title: "Sudden Shower over Shin-Ōhashi Bridge and Atake",
        creator: "Utagawa Hiroshige",
        date: "1857",
      },
      { file: "File:KORIN-Irises-L.jpg", title: "Irises", creator: "Ogata Kōrin", date: "c. 1710" },
      {
        file: "File:Kitagawa Utamaro - Toji san bijin (Three Beauties of the Present Day)From Bijin-ga (Pictures of Beautiful Women), published by Tsutaya Juzaburo - Google Art Project.jpg",
        title: "Beauty",
        creator: "Kitagawa Utamaro",
        date: "1790s",
      },
      {
        file: "File:De pruimenboomgaard te Kameido-Rijksmuseum RP-P-1956-743.jpeg",
        title: "Plum Park in Kameido",
        creator: "Utagawa Hiroshige",
        date: "1857",
      },
    ],
    artifacts: [
      {
        file: "File:Contingent of mounted Samurai Late Edo Period Japan from the Ann and Gabriel Barbier-Mueller Collection.jpg",
        title: "Mounted Samurai in Armour",
        creator: "Ann and Gabriel Barbier-Mueller Collection",
        date: "late Edo period",
      },
      {
        file: "File:Sword, samurai, katana (AM 697114).jpg",
        title: "Sword (Katana)",
        creator: "Edo period",
        date: "17th–19th century",
      },
      {
        file: "File:Ivory netsuke with chrysanthemum, Japan, Edo period, HAA.JPG",
        title: "Netsuke",
        creator: "Edo period",
        date: "18th–19th century",
      },
      {
        file: "File:Large dish with camellia design, Imari ware, Edo period, 1600s AD, porcelain, overglaze enamel - Tokyo National Museum - Tokyo, Japan - DSC09464.jpg",
        title: "Imari Porcelain",
        creator: "Arita",
        date: "17th–18th century",
      },
      {
        file: "File:Inro with two men on a footbridge, Japan, Edo period, lacquer, gold and silver, HAA.JPG",
        title: "Inrō",
        creator: "Edo period",
        date: "18th–19th century",
      },
      { file: "File:Noh Mask (PSF).png", title: "Noh Mask", creator: "Japan", date: "Edo period" },
      {
        file: "File:白綸子地網文字散模様小袖-Robe (Kosode) with Fishing Net and Characters MET DP261468.jpg",
        title: "Kosode Robe",
        creator: "Edo period",
        date: "18th century",
      },
      {
        file: "File:Black Raku tea bowl by Dōnyū III Titled Kanzan.jpg",
        title: "Raku Tea Bowl",
        creator: "Raku ware",
        date: "Edo period",
      },
    ],
  },
  plains_lakota: {
    paintings: [
      {
        file: "File:Red Horse pictographic account of the Battle of the Little Bighorn, 1881. 0400.png",
        title: "Battle of the Little Bighorn",
        creator: "Red Horse (Minneconjou Lakota)",
        date: "1881",
      },
      {
        file: "File:A copy of the winter count kept by Yanktonai Sioux Lone Dog.png",
        title: "The Lone Dog Winter Count",
        creator: "Lakota (Yanktonai)",
        date: "1800–1871",
      },
      {
        file: "File:Ledger art of Running Antelope (Hunkpapa Lakota). 2 of 8.png",
        title: "Pictographic Autobiography",
        creator: "Running Antelope (Hunkpapa Lakota)",
        date: "1873",
      },
      {
        file: "File:George Catlin - Buffalo Chase, a Single Death - 1985.66.408 - Smithsonian American Art Museum.jpg",
        title: "Buffalo Chase",
        creator: "George Catlin",
        date: "1830s",
      },
      {
        file: "File:Sioux Tipi by Karl Bodmer 1833.jpg",
        title: "Sioux Tipi",
        creator: "Karl Bodmer",
        date: "1833",
      },
      {
        file: "File:1854 Catlin Sioux Black Rock mit Familie anagoria.JPG",
        title: "Black Rock and His Family",
        creator: "George Catlin",
        date: "1830s",
      },
    ],
    artifacts: [
      {
        file: "File:America, Native North American, Plains, Lakota(Sioux), Post-Contact - Beaded Child's Vest - 1984.1049 - Cleveland Museum of Art.jpg",
        title: "Beaded Vest",
        creator: "Lakota",
        date: "late 19th century",
      },
      {
        file: "File:Dress yoke, Lakota Sioux, c. 1890, hide, trade beads - Cincinnati Art Museum - DSC04336.JPG",
        title: "Beaded Dress",
        creator: "Lakota",
        date: "late 19th century",
      },
      {
        file: "File:Cradleboard Cover Panel MET DT258620.jpg",
        title: "Cradleboard",
        creator: "Lakota",
        date: "19th century",
      },
      {
        file: "File:Lakota Parflech Displayed at the National Museum of the American Indian, Washington, D.C..jpg",
        title: "Parfleche",
        creator: "Plains",
        date: "19th century",
      },
      {
        file: "File:Sioux Quilled Tobacco Bag.JPG",
        title: "Quilled Bag",
        creator: "Lakota",
        date: "19th century",
      },
      {
        file: "File:Lakota beaded moccasins - Royal Ontario Museum.jpg",
        title: "Moccasins",
        creator: "Lakota",
        date: "late 19th century",
      },
      {
        file: "File:Hunkpapa Lakota shield 1885.jpg",
        title: "Shield",
        creator: "Hunkpapa Lakota",
        date: "1885",
      },
      {
        file: "File:Pictographic Dress, Lakota (Teton Sioux), North or South Dakota, c. 1885 - Nelson-Atkins Museum of Art - DSC09067.JPG",
        title: "Pictographic Dress",
        creator: "Lakota",
        date: "c. 1890",
      },
    ],
  },
  ancient_india: {
    paintings: [
      {
        file: "File:Raja Ravi Varma - Mahabharata - Shakuntala.jpg",
        title: "Shakuntala",
        creator: "Raja Ravi Varma",
        date: "1870s",
      },
      {
        file: "File:Bodhisattva Padmapani, cave 1, Ajanta, India.jpg",
        title: "Padmapani (Ajanta Cave 1)",
        creator: "Ajanta",
        date: "c. 5th century",
      },
      {
        file: "File:Raja Ravi Varma, Haunsa Damayanti Sanwada (Oleograph print).jpg",
        title: "Damayanti Talking to a Swan",
        creator: "Raja Ravi Varma",
        date: "1899",
      },
      {
        file: "File:Battle at Lanka, Ramayana, Udaipur, 1649-53.jpg",
        title: "Ramayana (Mewar)",
        creator: "Mewar school",
        date: "1649–53",
      },
      {
        file: "File:Mural paintings inside The Ajanta Caves.jpg",
        title: "Ajanta Mural",
        creator: "Ajanta",
        date: "c. 5th century",
      },
      {
        file: "File:Ravi Varma-Ravana Sita Jathayu.jpg",
        title: "Sita",
        creator: "Raja Ravi Varma",
        date: "c. 1890s",
      },
    ],
    artifacts: [
      {
        file: "File:Lion Capital of Ashoka 3.jpg",
        title: "The Lion Capital of Ashoka",
        creator: "Maurya, Sarnath",
        date: "c. 250 BC",
      },
      {
        file: 'File:Bronze "Dancing Girl," Mohenjo-daro, c. 2500 BC.jpg',
        title: "The “Dancing Girl”",
        creator: "Indus civilization, Mohenjo-daro",
        date: "c. 2300 BC",
      },
      {
        file: "File:Priest King (Sculpture) of Mohenjo-daro.jpg",
        title: "The “Priest-King”",
        creator: "Indus civilization, Mohenjo-daro",
        date: "c. 2000 BC",
      },
      {
        file: "File:Indus civilisation seal unicorn at Indian Museum, Kolkata.jpg",
        title: "Seal with Unicorn",
        creator: "Indus civilization",
        date: "c. 2500 BC",
      },
      {
        file: "File:Didarganj Yakshi statue in the Bihar Museum.jpg",
        title: "The Didarganj Yakshi",
        creator: "Maurya (?)",
        date: "c. 3rd century BC",
      },
      {
        file: "File:Northern gateway sanchi 02.jpg",
        title: "Gateway of the Great Stupa, Sanchi",
        creator: "Satavahana",
        date: "1st century BC",
      },
      {
        file: "File:Standing Buddha-MA 6284-IMG 8459-gradient.jpg",
        title: "Standing Buddha",
        creator: "Gandhara",
        date: "2nd–3rd century",
      },
      {
        file: "File:Indian Museum Sculpture - Buddha Preaching, 5c, Sarnath (9220794680).jpg",
        title: "Buddha Preaching",
        creator: "Gupta, Sarnath",
        date: "5th century",
      },
    ],
  },
  viking_norse: {
    paintings: [
      {
        file: "File:Peter Nicolai Arbo - The wild Hunt of Odin - NG.M.00258 - National Museum of Art, Architecture and Design.jpg",
        title: "The Wild Hunt of Odin (Åsgårdsreien)",
        creator: "Peter Nicolai Arbo",
        date: "1872",
      },
      {
        file: "File:El funeral de un vikingo, por Frank Dicksee.jpg",
        title: "The Funeral of a Viking",
        creator: "Frank Dicksee",
        date: "1893",
      },
      {
        file: "File:Nicholas Roerich, Guests from Overseas (corrected colour).jpg",
        title: "Guests from Overseas",
        creator: "Nicholas Roerich",
        date: "1901",
      },
      {
        file: "File:Norsemen Landing in Iceland.jpg",
        title: "Norsemen Landing in Iceland",
        creator: "Oscar Wergeland",
        date: "1877",
      },
      {
        file: "File:Leif Erikson Discovers America Hans Dahl.jpg",
        title: "Leif Erikson Discovers America",
        creator: "Hans Dahl",
        date: "late 19th century",
      },
      {
        file: "File:Midvinterblot (Carl Larsson) - Nationalmuseum - edited.jpg",
        title: "Midvinterblot",
        creator: "Carl Larsson",
        date: "1915",
      },
    ],
    artifacts: [
      {
        file: "File:Oseberg Ship - Viking Ship Museum (Oslo).jpg",
        title: "The Oseberg Ship",
        creator: "Viking Age Norway",
        date: "c. 820",
      },
      {
        file: "File:Lewis Chessmen, British Museum.jpg",
        title: "The Lewis Chessmen",
        creator: "Norse, probably Trondheim",
        date: "12th century",
      },
      {
        file: "File:Gjermundbu helmet - cropped.jpg",
        title: "The Gjermundbu Helmet",
        creator: "Viking Age Norway",
        date: "10th century",
      },
      {
        file: "File:Jelling Runestone-1 KIF 3558.jpg",
        title: "The Jelling Stones",
        creator: "Harald Bluetooth",
        date: "c. 965",
      },
      {
        file: "File:Amulet Thor's hammer (copy of find from Skåne) 2010-07-10.jpg",
        title: "Thor's Hammer Amulet",
        creator: "Viking Age Scandinavia",
        date: "10th century",
      },
      {
        file: "File:Gokstad-ship---Stern-showin.jpg",
        title: "The Gokstad Ship",
        creator: "Viking Age Norway",
        date: "c. 890",
      },
      {
        file: "File:Carvings in north wall portal, Urnes Stave Church-3.jpg",
        title: "Urnes Stave Church Portal",
        creator: "Norway",
        date: "c. 1130",
      },
    ],
  },
  islamic_golden_age: {
    paintings: [
      {
        file: "File:Maqamat hariri.jpg",
        title: "Scholars at an Abbasid Library (Maqamat of al-Hariri)",
        creator: "Yahya al-Wasiti",
        date: "1237",
      },
      {
        file: "File:Taqi al din.jpg",
        title: "Taqi al-Din's Observatory",
        creator: "Ottoman miniature",
        date: "1581",
      },
      {
        file: 'File:"The Feast of Sada", Folio 22v from the Shahnama (Book of Kings) of Shah Tahmasp MET DP260189.jpg',
        title: "The Feast of Sada (Shahnameh of Shah Tahmasp)",
        creator: "attributed to Sultan Muhammad",
        date: "c. 1525",
      },
      {
        file: "File:Book of the Fixed Stars Auv0333 Orion.jpg",
        title: "Book of Fixed Stars",
        creator: "after ʿAbd al-Raḥmān al-Ṣūfī",
        date: "11th–15th century",
      },
      {
        file: 'File:"Laila and Majnun at School", Folio from a Khamsa (Quintet) of Nizami MET DP159399.jpg',
        title: "Laila and Majnun at School (Khamsa of Nizami)",
        creator: "Persian",
        date: "1524–25",
      },
      {
        file: 'File:"The Elephant Clock", Folio from a Book of the Knowledge of Ingenious Mechanical Devices by al-Jazari MET DP234075.jpg',
        title: "The Elephant Clock (Book of Ingenious Devices)",
        creator: "after al-Jazarī",
        date: "1315",
      },
    ],
    artifacts: [
      {
        file: "File:Persian astrolabe.jpg",
        title: "Astrolabe",
        creator: "Persia",
        date: "17th century",
      },
      {
        file: "File:British Museum The Islamic world Mosque lamp Enamelled and gilded glass Syria or Egypt About 1360 21022019 7585.jpg",
        title: "Mosque Lamp",
        creator: "Mamluk",
        date: "14th century",
      },
      {
        file: "File:Folio Blue Quran Met 2004.88.jpg",
        title: "The Blue Qurʼan",
        creator: "North Africa",
        date: "9th–10th century",
      },
      {
        file: "File:The Ardabil Carpet - Google Art Project.jpg",
        title: "The Ardabil Carpet",
        creator: "Safavid Persia",
        date: "1539–40",
      },
      {
        file: "File:Egyptian bowl lustreware plate of the Abbasid era.jpg",
        title: "Lustreware Bowl",
        creator: "Abbasid Iraq",
        date: "9th century",
      },
      {
        file: "File:Mezquita cordoba arco interior.jpg",
        title: "Great Mosque of Córdoba",
        creator: "Umayyad al-Andalus",
        date: "784–987",
      },
      {
        file: "File:Mihrab (Prayer Niche) dated 755 AH (1354–55 CE) Madrasa Imami, Isfahan (Abu Ishaq, Injuid period). Metropolitan Museum of Art.jpg",
        title: "Mihrab",
        creator: "Isfahan",
        date: "1354–55",
      },
      {
        file: "File:Jerusalem-2013-Temple Mount-Dome of the Rock & Chain 02.jpg",
        title: "The Dome of the Rock",
        creator: "Umayyad",
        date: "691",
      },
    ],
  },
  polynesia: {
    paintings: [
      {
        file: "File:John Webber - Poedooa, the Daughter of Oree.jpg",
        title: "Poedua",
        creator: "John Webber",
        date: "1777",
      },
      {
        file: "File:Hodges Tahiti Revisited.jpg",
        title: "Tahiti Revisited",
        creator: "William Hodges",
        date: "1776",
      },
      {
        file: "File:Louis Choris (1795-1828) - Kamehameha, King of the Sandwich Islands by Louis Choris, (Russian), pen and watercolor.jpg",
        title: "Kamehameha I",
        creator: "Louis Choris",
        date: "1816",
      },
      {
        file: "File:A night dance by men, in Hapaee. J. Webber del. Wm. Sharp sculp. (London, G. Nicol and T. Cadell, 1785) (IA dr a-night-dance-by-men-in-hapaee-j-webber-del-wm-sharp-sculp-london-g-00874167).jpg",
        title: "A Night Dance by Men, in Hapaee",
        creator: "John Webber",
        date: "1777",
      },
      {
        file: "File:Hodges War Boats 1774.jpg",
        title: "The War-Boats of the Island of Otaheite",
        creator: "William Hodges",
        date: "1777",
      },
      {
        file: "File:Charles Frederick Goldie - Reverie.jpg",
        title: "Māori Portrait",
        creator: "Charles F. Goldie",
        date: "c. 1900s",
      },
    ],
    artifacts: [
      {
        file: "File:'Ahu'ula, Hawaiian feather cloak, Bishop Museum, 00323.JPG",
        title: "Feather Cloak (ʻahu ʻula)",
        creator: "Hawaiʻi",
        date: "18th century",
      },
      {
        file: "File:Hoa Hakananai'a 1.jpg",
        title: "Hoa Hakananaiʻa",
        creator: "Rapa Nui",
        date: "c. 1200",
      },
      {
        file: "File:MAP Expo Maori Hei tiki 15 01 2012 2.jpg",
        title: "Hei-tiki",
        creator: "Māori",
        date: "18th–19th century",
      },
      {
        file: "File:Tapa Marquises.JPG",
        title: "Tapa (Barkcloth)",
        creator: "Polynesia",
        date: "19th century",
      },
      {
        file: "File:Tiki des Marquises.jpg",
        title: "Tiki",
        creator: "Marquesas Islands",
        date: "19th century",
      },
      {
        file: "File:Ku Bishop Museum cropped.jpg",
        title: "Image of Kū",
        creator: "Hawaiʻi",
        date: "early 19th century",
      },
      {
        file: "File:Rongorongo R-a Atua-Mata-Riri.jpg",
        title: "Rongorongo Tablet",
        creator: "Rapa Nui",
        date: "before 1860s",
      },
      {
        file: "File:Moai Rano raraku.jpg",
        title: "Moai at Rano Raraku",
        creator: "Rapa Nui",
        date: "c. 1250–1500",
      },
    ],
  },
  american_19c: {
    paintings: [
      {
        file: "File:Washington Crossing the Delaware by Emanuel Leutze, MMA-NYC, 1851.jpg",
        title: "Washington Crossing the Delaware",
        creator: "Emanuel Leutze",
        date: "1851",
      },
      {
        file: "File:Cole Thomas The Oxbow (The Connecticut River near Northampton 1836).jpg",
        title: "View from Mount Holyoke after a Thunderstorm (The Oxbow)",
        creator: "Thomas Cole",
        date: "1836",
      },
      {
        file: "File:Church Heart of the Andes.jpg",
        title: "Heart of the Andes",
        creator: "Frederic Edwin Church",
        date: "1859",
      },
      {
        file: "File:Albert Bierstadt - The Rocky Mountains, Lander's Peak.jpg",
        title: "The Rocky Mountains, Lander's Peak",
        creator: "Albert Bierstadt",
        date: "1863",
      },
      {
        file: "File:Fur Traders Descending the Missouri MET DP316875.jpg",
        title: "Fur Traders Descending the Missouri",
        creator: "George Caleb Bingham",
        date: "1845",
      },
      {
        file: "File:Winslow Homer - The Gulf Stream - Metropolitan Museum of Art.jpg",
        title: "The Gulf Stream",
        creator: "Winslow Homer",
        date: "1899",
      },
    ],
    artifacts: [
      {
        file: "File:East and West Shaking hands at the laying of last rail Union Pacific Railroad - Restoration.jpg",
        title: "The Last Spike, Promontory Summit",
        creator: "Andrew J. Russell",
        date: "1869",
      },
      {
        file: "File:Top hat Abe Lincoln was wearing when he was assassinated (4848239575).jpg",
        title: "Abraham Lincoln's Top Hat",
        creator: "J. Y. Davis, hatter",
        date: "1865",
      },
      {
        file: "File:Baltimore Album Quilt, by Martha, May, and Margaret Riley, Baltimore, Maryland, before 1847 - Museum of Fine Arts, Boston - DSC02707.JPG",
        title: "Baltimore Album Quilt",
        creator: "Baltimore quiltmakers",
        date: "1840s",
      },
      {
        file: "File:Thomas Edison with Tin-Foil Phonograph at the studio of Mathew Brady. Edison demonstrated his Tin-Foil Phonograph to the (ccb5bd96430e424cbe03c49e2b6e8cb8).jpg",
        title: "Edison with His Tinfoil Phonograph",
        creator: "Mathew Brady studio",
        date: "1878",
      },
      {
        file: "File:Shaker student furniture.JPG",
        title: "Shaker Chair",
        creator: "Shaker community",
        date: "19th century",
      },
      {
        file: "File:A daguerreotype of a Victorian couple in 1840s clothing.jpg",
        title: "Daguerreotype",
        creator: "American",
        date: "1840s",
      },
      {
        file: "File:Colt Walker Percussion Revolver, serial no. 1017 MET 58.171.1 002feb2015.jpg",
        title: "Colt Walker Revolver",
        creator: "Samuel Colt",
        date: "1847",
      },
      {
        file: "File:Favrile Vase - Tiffany 1903 - 51.121.28.jpg",
        title: "Favrile Glass Vase",
        creator: "Louis Comfort Tiffany",
        date: "1890s",
      },
    ],
  },
};

/** The boiler room's occult objects (§2.8): grimoires, seals, amulets, tarot. */
export const OCCULT_OBJECTS: CollectionPick[] = [
  {
    file: "File:John Dee's Seal of God British Museum 26 07 2013.jpg",
    title: "John Dee's Seal of God (Sigillum Dei)",
    creator: "after John Dee",
    date: "16th century",
  },
  {
    file: "File:Codex Gigas fol 290r Devil.jpg",
    title: "The Devil, from the Codex Gigas",
    creator: "Bohemia",
    date: "early 13th century",
  },
  {
    file: "File:Voynich Manuscript - folio 1r détail.jpg",
    title: "A Page of the Voynich Manuscript",
    creator: "unknown",
    date: "early 15th century",
  },
  {
    file: "File:Amulet with the demon Pazuzu.jpg",
    title: "Amulet: Head of Pazuzu",
    creator: "Neo-Assyrian",
    date: "c. 800–600 BC",
  },
  {
    file: "File:Incantation bowl demon Met L1999.83.3.jpg",
    title: "Incantation Bowl",
    creator: "Babylonia",
    date: "6th–7th century",
  },
  {
    file: "File:John Dee's mirror British Museum 26 07 2013.jpg",
    title: "John Dee's “Magic Mirror”",
    creator: "Aztec obsidian",
    date: "15th–16th century",
  },
  {
    file: "File:Hand of Glory.jpg",
    title: "Hand of Glory",
    creator: "Whitby, England",
    date: "uncertain",
  },
  {
    file: "File:The Moon (Rider-Waite Smith tarot deck).png",
    title: "The Moon (tarot)",
    creator: "Pamela Colman Smith",
    date: "1909",
  },
  {
    file: "File:RWS Tarot 1910 - 13 Death.png",
    title: "Death (tarot)",
    creator: "Pamela Colman Smith",
    date: "1909",
  },
  {
    file: "File:The Tower (Rider-Waite Smith tarot deck).png",
    title: "The Tower (tarot)",
    creator: "Pamela Colman Smith",
    date: "1909",
  },
  {
    file: "File:Splendor Solis 07 drowning king.jpg",
    title: "The Drowning King (Splendor Solis)",
    creator: "attributed to Salomon Trismosin",
    date: "1582",
  },
  {
    file: "File:Bellarmine Stoneware Witch Bottle II.jpg",
    title: "Witch Bottle",
    creator: "England",
    date: "17th century",
  },
  {
    file: "File:Lamashtu amulets.jpg",
    title: "Amulet against Lamashtu",
    creator: "Mesopotamia",
    date: "1st millennium BC",
  },
  {
    file: "File:J. Sprenger and H. Institutoris, Malleus maleficarum. Wellcome L0000980.jpg",
    title: "Malleus Maleficarum",
    creator: "Heinrich Kramer",
    date: "1486 (1669 edition)",
  },
];
