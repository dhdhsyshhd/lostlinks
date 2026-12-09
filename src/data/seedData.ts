import type {
  DemoUser,
  FoundItem,
  LostReport,
  VisionAttributes,
} from '../lib/types.ts';

export const DEMO_USERS: Record<'student' | 'staff' | 'admin', DemoUser> = {
  student: {
    id: 'student-1',
    name: 'Maya Patel',
    role: 'student',
    email: 'maya.patel@campus.edu',
    phone: '+1 (555) 014-2201',
    department: 'Computer Science (Junior)',
  },
  staff: {
    id: 'staff-1',
    name: 'Marcus Chen',
    role: 'staff',
    email: 'marcus.chen@campus.edu',
    phone: '+1 (555) 014-3302',
    department: 'Campus Security & Lost Property Desk',
  },
  admin: {
    id: 'admin-1',
    name: 'Dr. Elena Vance',
    role: 'admin',
    email: 'elena.vance@campus.edu',
    phone: '+1 (555) 014-9900',
    department: 'Student Affairs Compliance',
  },
};

function makeItemSvgDataUrl(opts: {
  bg: string;
  accent: string;
  label: string;
  sublabel: string;
  iconType:
    | 'wallet'
    | 'id'
    | 'bottle'
    | 'umbrella'
    | 'charger'
    | 'keys'
    | 'earbuds'
    | 'calculator'
    | 'hoodie'
    | 'book'
    | 'phonecase'
    | 'glasses';
}): string {
  const { bg, accent, label, sublabel, iconType } = opts;
  let glyph = '';

  switch (iconType) {
    case 'wallet':
      glyph = `
        <rect x="85" y="75" width="150" height="100" rx="14" fill="#1e293b" stroke="#475569" stroke-width="4"/>
        <rect x="175" y="108" width="66" height="34" rx="8" fill="#334155" stroke="#64748b" stroke-width="2"/>
        <circle cx="195" cy="125" r="6" fill="#e2e8f0"/>
        <circle cx="118" cy="108" r="14" fill="#ef4444" stroke="#fca5a5" stroke-width="2"/>
        <polygon points="118,98 121,105 128,105 122,110 124,117 118,113 112,117 114,110 108,105 115,105" fill="#fef2f2"/>
      `;
      break;
    case 'id':
      glyph = `
        <rect x="75" y="75" width="170" height="105" rx="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/>
        <rect x="92" y="95" width="44" height="52" rx="6" fill="#cbd5e1"/>
        <rect x="148" y="98" width="76" height="12" rx="4" fill="#64748b"/>
        <rect x="148" y="118" width="60" height="10" rx="4" fill="#94a3b8"/>
        <rect x="148" y="138" width="76" height="10" rx="4" fill="#0f172a"/>
        <text x="160" y="166" font-family="sans-serif" font-size="10" font-weight="bold" fill="#ef4444" text-anchor="middle">ID NUMBER REDACTED</text>
      `;
      break;
    case 'bottle':
      glyph = `
        <rect x="138" y="55" width="44" height="22" rx="6" fill="#0f172a"/>
        <rect x="122" y="77" width="76" height="115" rx="20" fill="${accent}" stroke="#0f172a" stroke-width="3"/>
        <rect x="122" y="128" width="76" height="24" fill="#ffffff" opacity="0.22"/>
      `;
      break;
    case 'umbrella':
      glyph = `
        <path d="M85 125 C100 65, 220 65, 235 125 Z" fill="#1e293b"/>
        <line x1="160" y1="78" x2="160" y2="178" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
        <path d="M160 178 C160 194, 182 194, 182 178" fill="none" stroke="#92400e" stroke-width="7" stroke-linecap="round"/>
      `;
      break;
    case 'charger':
      glyph = `
        <rect x="105" y="85" width="90" height="65" rx="10" fill="#1e293b"/>
        <rect x="75" y="102" width="30" height="30" rx="4" fill="#94a3b8"/>
        <path d="M195 118 C235 118, 240 165, 190 170 C145 174, 115 170, 95 170" fill="none" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>
      `;
      break;
    case 'keys':
      glyph = `
        <circle cx="130" cy="105" r="24" fill="none" stroke="#ca8a04" stroke-width="6"/>
        <rect x="148" y="100" width="66" height="12" rx="4" fill="#94a3b8"/>
        <rect x="188" y="112" width="8" height="14" fill="#94a3b8"/>
        <rect x="202" y="112" width="8" height="18" fill="#94a3b8"/>
        <rect x="92" y="128" width="34" height="52" rx="8" fill="#2563eb"/>
      `;
      break;
    case 'earbuds':
      glyph = `
        <rect x="112" y="75" width="96" height="106" rx="28" fill="#ffffff" stroke="#cbd5e1" stroke-width="4"/>
        <line x1="112" y1="115" x2="208" y2="115" stroke="#cbd5e1" stroke-width="3"/>
        <circle cx="160" cy="136" r="5" fill="#22c55e"/>
      `;
      break;
    case 'calculator':
      glyph = `
        <rect x="110" y="58" width="100" height="136" rx="12" fill="#1e293b"/>
        <rect x="124" y="72" width="72" height="36" rx="4" fill="#cbd5e1"/>
        <rect x="124" y="122" width="16" height="12" rx="2" fill="#64748b"/>
        <rect x="148" y="122" width="16" height="12" rx="2" fill="#64748b"/>
        <rect x="172" y="122" width="24" height="12" rx="2" fill="#2563eb"/>
        <rect x="124" y="142" width="16" height="12" rx="2" fill="#94a3b8"/>
        <rect x="148" y="142" width="16" height="12" rx="2" fill="#94a3b8"/>
        <rect x="172" y="142" width="24" height="12" rx="2" fill="#94a3b8"/>
      `;
      break;
    case 'hoodie':
      glyph = `
        <path d="M110 85 L135 65 L185 65 L210 85 L230 140 L205 150 L195 112 L195 182 L125 182 L125 112 L115 150 L90 140 Z" fill="#1e3a8a"/>
        <line x1="160" y1="88" x2="160" y2="182" stroke="#93c5fd" stroke-width="3"/>
      `;
      break;
    case 'book':
      glyph = `
        <rect x="102" y="62" width="116" height="130" rx="8" fill="#0f766e"/>
        <rect x="102" y="62" width="18" height="130" rx="4" fill="#115e59"/>
        <rect x="132" y="84" width="72" height="34" rx="4" fill="#ccfbf1"/>
      `;
      break;
    case 'phonecase':
      glyph = `
        <rect x="118" y="60" width="84" height="134" rx="18" fill="#f8fafc" fill-opacity="0.7" stroke="#64748b" stroke-width="4"/>
        <rect x="128" y="70" width="28" height="28" rx="8" fill="#cbd5e1"/>
        <circle cx="160" cy="130" r="22" fill="none" stroke="#94a3b8" stroke-width="4"/>
      `;
      break;
    case 'glasses':
      glyph = `
        <rect x="78" y="102" width="66" height="44" rx="14" fill="#fef3c7" fill-opacity="0.4" stroke="#78350f" stroke-width="6"/>
        <rect x="176" y="102" width="66" height="44" rx="14" fill="#fef3c7" fill-opacity="0.4" stroke="#78350f" stroke-width="6"/>
        <line x1="144" y1="120" x2="176" y2="120" stroke="#78350f" stroke-width="6"/>
      `;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <rect width="320" height="240" fill="${bg}"/>
    ${glyph}
    <text x="160" y="212" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#0f172a" text-anchor="middle">${label}</text>
    <text x="160" y="229" font-family="system-ui, sans-serif" font-size="10" fill="#475569" text-anchor="middle">${sublabel}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createSeedFoundItems(nowMs = Date.now()): FoundItem[] {
  const hoursAgo = (h: number) => new Date(nowMs - h * 3600 * 1000).toISOString();
  const daysAgo = (d: number) => new Date(nowMs - d * 24 * 3600 * 1000).toISOString();

  return [
    {
      id: 'found-wallet-01',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f1f5f9',
        accent: '#0f172a',
        label: 'Black Leather Wallet',
        sublabel: 'Found at Library • Red Sticker',
        iconType: 'wallet',
      }),
      exifStripped: true,
      title: 'Black leather wallet with red sticker',
      description:
        'Found a black Fossil leather bifold wallet with a red star sticker near the Library ground floor entrance.',
      category: 'Wallet',
      timeFound: hoursAgo(1),
      zone: 'Library',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Locker B4',
      hiddenDetails: [
        {
          id: 'hd-w1',
          fact: 'Embossed initials M.P. inside the inner leather fold',
          promptType: 'inside_mark',
          expectedKeywords: ['mp', 'm.p', 'm p', 'initials', 'maya'],
          question: 'Are there any initials or markings inside the wallet fold? Please specify.',
        },
        {
          id: 'hd-w2',
          fact: 'Contains a green campus transit card and a coffee punch card',
          promptType: 'contents',
          expectedKeywords: ['transit', 'bus', 'metro', 'coffee', 'punch', 'cafe', 'green'],
          question: 'Name at least one non-ID card or paper item kept inside the pockets.',
        },
        {
          id: 'hd-w3',
          fact: 'Folded 20 dollar bill in the rear cash slot',
          promptType: 'contents',
          expectedKeywords: ['20', 'twenty', 'cash', 'bill', 'dollar'],
          question: 'Roughly what cash amount or bill denomination is inside the cash compartment?',
        },
      ],
      vision: {
        category: 'Wallet',
        colors: ['black', 'red'],
        brand: 'Fossil',
        visible_marks: ['red sticker', 'sticker'],
        condition: 'lightly worn',
      },
      createdAt: hoursAgo(1),
    },
    {
      id: 'found-id-02',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#eff6ff',
        accent: '#1d4ed8',
        label: 'Student ID Card (Category Only)',
        sublabel: 'Privacy Masked • Academic Block',
        iconType: 'id',
      }),
      exifStripped: true,
      title: 'Campus Student ID Card (number masked)',
      description:
        'Student ID card inside a transparent sleeve. All ID numbers are redacted for privacy.',
      category: 'ID Card',
      timeFound: hoursAgo(6),
      zone: 'Academic Block',
      heldAt: 'Library Desk',
      storageLocation: 'Library Desk — Safe Drawer 1',
      privacyRedacted: true,
      hiddenDetails: [
        {
          id: 'hd-id1',
          fact: 'Attached to a teal lanyard with a small silver star charm',
          promptType: 'accessory',
          expectedKeywords: ['teal', 'blue', 'green', 'lanyard', 'star', 'charm'],
          question: 'Describe the lanyard or attachment connected to the card holder.',
        },
        {
          id: 'hd-id2',
          fact: 'Holographic cat sticker on the back of the plastic sleeve',
          promptType: 'outer_mark',
          expectedKeywords: ['cat', 'holographic', 'sticker', 'back'],
          question: 'Is there anything stuck to the back of the plastic holder? Describe it.',
        },
      ],
      vision: {
        category: 'ID Card',
        colors: ['white', 'blue'],
        brand: null,
        visible_marks: ['sleeve'],
        condition: 'good',
      },
      createdAt: hoursAgo(6),
    },
    {
      id: 'found-bottle-03',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#ecfeff',
        accent: '#1e3a8a',
        label: 'Navy Insulated Water Bottle',
        sublabel: '32oz Flask • Sports Ground',
        iconType: 'bottle',
      }),
      exifStripped: true,
      title: 'Navy Hydro Flask insulated water bottle',
      description: '32oz insulated steel water bottle left by the bleachers at Sports Ground.',
      category: 'Water Bottle',
      timeFound: hoursAgo(14),
      zone: 'Sports Ground',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Shelf A2',
      hiddenDetails: [
        {
          id: 'hd-b1',
          fact: 'Small circular mountain sticker on the bottom base',
          promptType: 'outer_mark',
          expectedKeywords: ['mountain', 'sticker', 'bottom', 'base'],
          question: 'Is there any mark or sticker on the bottom of the bottle? Describe it.',
        },
        {
          id: 'hd-b2',
          fact: 'Dent on the lower left side and black paracord handle',
          promptType: 'condition',
          expectedKeywords: ['dent', 'paracord', 'handle', 'black'],
          question: 'Describe any physical damage or custom handle attached to the bottle.',
        },
      ],
      vision: {
        category: 'Water Bottle',
        colors: ['navy', 'blue'],
        brand: 'Hydro Flask',
        visible_marks: ['dent'],
        condition: 'lightly worn',
      },
      createdAt: hoursAgo(14),
    },
    {
      id: 'found-umbrella-04',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f8fafc',
        accent: '#1e293b',
        label: 'Compact Black Umbrella',
        sublabel: 'Wooden Handle • Cafeteria',
        iconType: 'umbrella',
      }),
      exifStripped: true,
      title: 'Compact black folding umbrella',
      description: 'Black folding umbrella with curved wooden handle found under a Cafeteria booth.',
      category: 'Umbrella',
      timeFound: daysAgo(2),
      zone: 'Cafeteria',
      heldAt: 'Cafeteria Desk',
      storageLocation: 'Cafeteria Desk — Umbrella Bin',
      hiddenDetails: [
        {
          id: 'hd-u1',
          fact: 'Carved letter K on the base of the wooden handle',
          promptType: 'inside_mark',
          expectedKeywords: ['k', 'letter', 'carved', 'handle'],
          question: 'Is there any engraving or marking on the handle? Describe it.',
        },
        {
          id: 'hd-u2',
          fact: 'Velcro closure strap has a small rip near the button',
          promptType: 'condition',
          expectedKeywords: ['velcro', 'strap', 'rip', 'tear', 'torn'],
          question: 'Describe the condition of the closure strap.',
        },
      ],
      vision: {
        category: 'Umbrella',
        colors: ['black', 'brown'],
        brand: null,
        visible_marks: ['wooden handle'],
        condition: 'good',
      },
      createdAt: daysAgo(2),
    },
    {
      id: 'found-charger-05',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f1f5f9',
        accent: '#0f172a',
        label: 'USB-C Laptop Charger (65W)',
        sublabel: 'Dell Adapter • Library',
        iconType: 'charger',
      }),
      exifStripped: true,
      title: 'Dell 65W USB-C laptop charger',
      description: 'Black Dell USB-C power adapter left plugged into a power strip in the Library.',
      category: 'Electronics',
      timeFound: daysAgo(1),
      zone: 'Library',
      heldAt: 'Library Desk',
      storageLocation: 'Library Desk — Tech Bin C',
      hiddenDetails: [
        {
          id: 'hd-c1',
          fact: 'Yellow velcro cable tie wrapped around the DC cord',
          promptType: 'accessory',
          expectedKeywords: ['yellow', 'cable', 'tie', 'velcro', 'wrap'],
          question: 'Is there any cable organizer or wrap attached to the cord? What color is it?',
        },
        {
          id: 'hd-c2',
          fact: 'Last 4 digits of serial number on underside are 4829',
          promptType: 'serial_last4',
          expectedKeywords: ['4829'],
          question: 'If known, enter the last 4 digits of the serial number printed on the brick.',
        },
      ],
      vision: {
        category: 'Electronics',
        colors: ['black'],
        brand: 'Dell',
        visible_marks: ['cable'],
        condition: 'good',
      },
      createdAt: daysAgo(1),
    },
    {
      id: 'found-keys-06',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: '/images/car-key.jpg',
      exifStripped: true,
      title: 'Black & silver car key fob on braided keyring',
      description: '5-button black and silver car key fob on a braided steel cable ring found near Bike Rack B at Parking.',
      category: 'Keys',
      timeFound: daysAgo(3),
      zone: 'Parking',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Key Hook 12',
      hiddenDetails: [
        {
          id: 'hd-k1',
          fact: 'Attached white laminated tag has a red circular emblem on the back',
          promptType: 'accessory',
          expectedKeywords: ['white', 'tag', 'red', 'circle', 'laminated', 'card'],
          question: 'Describe the small tag attached to the braided keyring.',
        },
        {
          id: 'hd-k2',
          fact: '5-button remote with lock, unlock, 2x remote start, 2x trunk, and panic horn',
          promptType: 'condition',
          expectedKeywords: ['5', 'five', 'remote', 'start', 'trunk', 'panic', 'ford'],
          question: 'What special function buttons are on the middle and bottom of the fob?',
        },
      ],
      vision: {
        category: 'Keys',
        colors: ['black', 'silver'],
        brand: 'Ford',
        visible_marks: ['keychain', 'tag'],
        condition: 'good',
      },
      createdAt: daysAgo(3),
    },
    {
      id: 'found-earbuds-07',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f8fafc',
        accent: '#64748b',
        label: 'White Wireless Earbuds Case',
        sublabel: 'Apple AirPods • Hostel A',
        iconType: 'earbuds',
      }),
      exifStripped: true,
      title: 'White wireless earbuds in charging case',
      description: 'Apple AirPods white charging case found in Hostel A common lounge.',
      category: 'Electronics',
      timeFound: daysAgo(4),
      zone: 'Hostel A',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Tech Drawer 3',
      hiddenDetails: [
        {
          id: 'hd-e1',
          fact: 'Right earbud only inside; left slot is empty',
          promptType: 'contents',
          expectedKeywords: ['right', 'one', '1', 'single', 'missing', 'empty'],
          question: 'Are both earbuds inside the case, or is one missing? Specify which side if missing.',
        },
        {
          id: 'hd-e2',
          fact: 'Tiny diagonal scratch inside the upper lid near the hinge',
          promptType: 'inside_mark',
          expectedKeywords: ['scratch', 'lid', 'hinge'],
          question: 'Is there any mark inside the charging lid? Describe it.',
        },
      ],
      vision: {
        category: 'Electronics',
        colors: ['white'],
        brand: 'Apple',
        visible_marks: [],
        condition: 'lightly worn',
      },
      createdAt: daysAgo(4),
    },
    {
      id: 'found-calc-08',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#eef2ff',
        accent: '#1e293b',
        label: 'TI-84 Plus Graphing Calculator',
        sublabel: 'Black • Academic Block',
        iconType: 'calculator',
      }),
      exifStripped: true,
      title: 'TI-84 Plus black graphing calculator',
      description: 'Graphing calculator found in Lecture Hall 204 at Academic Block.',
      category: 'Electronics',
      timeFound: daysAgo(2),
      zone: 'Academic Block',
      heldAt: 'Library Desk',
      storageLocation: 'Library Desk — Shelf B1',
      hiddenDetails: [
        {
          id: 'hd-ca1',
          fact: 'White masking tape label inside the slide cover with initials J.R.',
          promptType: 'inside_mark',
          expectedKeywords: ['tape', 'masking', 'white', 'jr', 'j.r'],
          question: 'What is on the inside of the protective slide cover?',
        },
        {
          id: 'hd-ca2',
          fact: 'Missing the bottom-left rubber grip foot on the back',
          promptType: 'condition',
          expectedKeywords: ['rubber', 'foot', 'pad', 'missing', 'bottom'],
          question: 'Describe any missing part on the back of the calculator.',
        },
      ],
      vision: {
        category: 'Electronics',
        colors: ['black'],
        brand: 'Ti-84',
        visible_marks: [],
        condition: 'lightly worn',
      },
      createdAt: daysAgo(2),
    },
    {
      id: 'found-hoodie-09',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#eff6ff',
        accent: '#1e3a8a',
        label: 'Navy Zip-Up Campus Hoodie',
        sublabel: 'Nike Size M • Sports Ground',
        iconType: 'hoodie',
      }),
      exifStripped: true,
      title: 'Navy blue Nike zip-up hoodie',
      description: 'Navy zip-up hoodie left near the track benches at Sports Ground.',
      category: 'Apparel',
      timeFound: daysAgo(5),
      zone: 'Sports Ground',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Garment Rack 2',
      hiddenDetails: [
        {
          id: 'hd-h1',
          fact: 'Size M tag and a peppermint lip balm inside the left pocket',
          promptType: 'contents',
          expectedKeywords: ['m', 'medium', 'lip', 'balm', 'chapstick', 'pocket'],
          question: 'What size is the hoodie and what small item was left in the pocket?',
        },
        {
          id: 'hd-h2',
          fact: 'Right drawstring tip is frayed without an aglet',
          promptType: 'condition',
          expectedKeywords: ['drawstring', 'frayed', 'string', 'tip'],
          question: 'Describe any wear on the hood drawstrings.',
        },
      ],
      vision: {
        category: 'Apparel',
        colors: ['navy', 'blue'],
        brand: 'Nike',
        visible_marks: [],
        condition: 'lightly worn',
      },
      createdAt: daysAgo(5),
    },
    {
      id: 'found-textbook-10',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f0fdfa',
        accent: '#0f766e',
        label: 'Calculus Textbook (4th Ed)',
        sublabel: 'Pearson • Library',
        iconType: 'book',
      }),
      exifStripped: true,
      title: 'Pearson Calculus Textbook 4th Edition',
      description: 'Hardcover Calculus textbook left on a study carrel at Library.',
      category: 'Book',
      timeFound: daysAgo(6),
      zone: 'Library',
      heldAt: 'Library Desk',
      storageLocation: 'Library Desk — Book Shelf 4',
      hiddenDetails: [
        {
          id: 'hd-t1',
          fact: 'Pink and yellow sticky tabs marking Chapter 4',
          promptType: 'inside_mark',
          expectedKeywords: ['sticky', 'note', 'tab', 'pink', 'yellow', '4', 'four'],
          question: 'Are there any bookmarks or sticky tabs inside? Mention colors or chapter.',
        },
        {
          id: 'hd-t2',
          fact: 'Small coffee ring stain on the inner front cover',
          promptType: 'condition',
          expectedKeywords: ['coffee', 'stain', 'ring', 'cover'],
          question: 'Is there any stain or damage on the inside cover?',
        },
      ],
      vision: {
        category: 'Book',
        colors: ['green', 'white'],
        brand: 'Pearson',
        visible_marks: [],
        condition: 'good',
      },
      createdAt: daysAgo(6),
    },
    {
      id: 'found-phonecase-11',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#f8fafc',
        accent: '#64748b',
        label: 'Clear MagSafe Phone Case',
        sublabel: 'Casetify • Cafeteria (9 days old)',
        iconType: 'phonecase',
      }),
      exifStripped: true,
      title: 'Clear Casetify MagSafe phone case',
      description: 'Clear protective phone case found on a Cafeteria patio table.',
      category: 'Phone Accessory',
      timeFound: daysAgo(9),
      zone: 'Cafeteria',
      heldAt: 'Cafeteria Desk',
      storageLocation: 'Cafeteria Desk — Drawer 2',
      hiddenDetails: [
        {
          id: 'hd-p1',
          fact: 'Pressed yellow daisy sticker insert trapped inside the back',
          promptType: 'inside_mark',
          expectedKeywords: ['flower', 'daisy', 'yellow', 'sticker', 'pressed'],
          question: 'Was anything tucked inside the clear case? Describe it.',
        },
        {
          id: 'hd-p2',
          fact: 'Hairline crack near the top-right camera bezel',
          promptType: 'condition',
          expectedKeywords: ['crack', 'camera', 'bezel', 'corner'],
          question: 'Where is the small damage located on the case?',
        },
      ],
      vision: {
        category: 'Phone Accessory',
        colors: ['clear', 'white'],
        brand: 'Casetify',
        visible_marks: ['crack'],
        condition: 'lightly worn',
      },
      createdAt: daysAgo(9),
    },
    {
      id: 'found-glasses-12',
      finderId: 'staff-1',
      finderName: 'Marcus Chen',
      photoDataUrl: makeItemSvgDataUrl({
        bg: '#fffbeb',
        accent: '#78350f',
        label: 'Tortoiseshell Glasses in Case',
        sublabel: 'Ray-Ban • Admin Block (35 days old)',
        iconType: 'glasses',
      }),
      exifStripped: true,
      title: 'Ray-Ban tortoiseshell glasses in hard case',
      description: 'Prescription eyeglasses in a hard shell case found in Admin Block waiting area.',
      category: 'Eyewear',
      timeFound: daysAgo(35),
      zone: 'Admin Block',
      heldAt: 'Security Desk',
      storageLocation: 'Security Desk — Archive Bin 1',
      hiddenDetails: [
        {
          id: 'hd-g1',
          fact: 'Light blue campus optometry microfiber cloth inside the case',
          promptType: 'contents',
          expectedKeywords: ['blue', 'cloth', 'microfiber', 'wipe'],
          question: 'What color is the cleaning cloth inside the glasses case?',
        },
        {
          id: 'hd-g2',
          fact: 'Left temple hinge is slightly loose',
          promptType: 'condition',
          expectedKeywords: ['left', 'hinge', 'loose'],
          question: 'Which side of the frame has a loose hinge or mechanical issue?',
        },
      ],
      vision: {
        category: 'Eyewear',
        colors: ['brown', 'tan'],
        brand: 'Ray-Ban',
        visible_marks: [],
        condition: 'good',
      },
      createdAt: daysAgo(35),
    },
  ];
}

export function createPreparedDemoLostReport(nowMs = Date.now()): LostReport {
  const vision: VisionAttributes = {
    category: 'Wallet',
    colors: ['black', 'red'],
    brand: 'Fossil',
    visible_marks: ['red sticker', 'sticker'],
    condition: 'lightly worn',
  };

  return {
    id: 'lost-demo-wallet',
    reporterId: DEMO_USERS.student.id,
    reporterName: DEMO_USERS.student.name,
    photoDataUrl: makeItemSvgDataUrl({
      bg: '#f8fafc',
      accent: '#0f172a',
      label: 'My Black Wallet (Lost)',
      sublabel: 'Library • Red Star Sticker',
      iconType: 'wallet',
    }),
    exifStripped: true,
    title: 'Black leather wallet with red sticker',
    description:
      'Lost my black Fossil leather wallet near the 2nd floor quiet reading tables at the Library. It has a red star sticker on the front.',
    category: 'Wallet',
    timeLost: new Date(nowMs - 4 * 3600 * 1000).toISOString(), // 4h ago -> found 1h ago = 3h after loss
    zone: 'Library',
    privateUniqueMark: 'Embossed initials M.P. inside inner leather fold',
    vision,
    // Set 15 minutes ago so FraudAgent (< 5 min rule) does not falsely flag the happy-path demo
    createdAt: new Date(nowMs - 15 * 60 * 1000).toISOString(),
    isDemoPrepared: true,
  };
}
