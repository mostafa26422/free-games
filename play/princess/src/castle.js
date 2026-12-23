import { renderPrinceSvg, renderGuestFigureSvg } from './ballroom.js';
import { renderPaperDollSvg } from './paper_doll.js';
import { createInitialState } from './state.js';

const CATEGORY_LABELS = {
  styles: 'Castle Style',
  wallColors: 'Wall Color',
  roofColors: 'Roof Color',
  flags: 'Flags & Banners',
  gates: 'Royal Gate',
  gardens: 'Garden & Pond',
  rugs: 'Royal Rug',
  thrones: 'Throne',
  chandeliers: 'Chandelier',
  banners: 'Wall Drapes',
  windows: 'Window View',
  beds: 'Royal Bed',
  bedding: 'Bedding',
  lamps: 'Night Lamp',
  plushies: 'Plushie',
  tables: 'Dining Table',
  tablecloths: 'Tablecloth',
  hearths: 'Kitchen Hearth',
  centerpieces: 'Centerpiece',
  colors: 'Carriage Color',
  wheels: 'Trim & Wheels',
  horses: 'Horses & Unicorns'
};

export const CARRIAGE_DESTINATIONS = [
  { id: 'enchanted-forest', label: 'Enchanted Forest', icon: '🌲', sky: '#D1FAE5', ground: '#6EE7B7', accent: '#059669' },
  { id: 'crystal-beach', label: 'Crystal Beach', icon: '🏖️', sky: '#E0F2FE', ground: '#FDE68A', accent: '#0284C7' },
  { id: 'starlight-village', label: 'Starlight Village', icon: '🏘️', sky: '#EDE9FE', ground: '#C4B5FD', accent: '#7C3AED' },
  { id: 'cloud-kingdom', label: 'Cloud Kingdom', icon: '☁️', sky: '#FFF1F2', ground: '#F8FAFC', accent: '#EC4899' }
];

export const CARRIAGE_FRIENDS = [
  { id: 'maya', label: 'Princess Maya', icon: '👸' },
  { id: 'leo', label: 'Prince Leo', icon: '🤴' },
  { id: 'pip', label: 'Fairy Pip', icon: '🧚' }
];

export const ROYAL_DISHES = [
  { id: 'royal-cupcakes', label: 'Royal Cupcakes', icon: '🧁' },
  { id: 'starlight-soup', label: 'Starlight Soup', icon: '🍲' },
  { id: 'enchanted-tea', label: 'Enchanted Tea', icon: '🫖' },
  { id: 'golden-pancakes', label: 'Golden Pancakes', icon: '🥞' }
];

export function isCastleItemOwned(state, item) {
  if (!item) return false;
  if (!item.price || item.price <= 0) return true;
  const unlocked = state?.unlockedCastleItems || [];
  return unlocked.includes(item.id);
}

export function getShopItems(castleConfig) {
  if (!castleConfig || typeof castleConfig !== 'object') return [];
  const items = [];
  for (const view of ['exterior', 'throne', 'bedroom', 'kitchen', 'carriage']) {
    const group = castleConfig[view];
    if (!group || typeof group !== 'object') continue;
    for (const [category, list] of Object.entries(group)) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (item && item.price > 0) {
          items.push({
            ...item,
            view,
            category,
            categoryLabel: CATEGORY_LABELS[category] || category
          });
        }
      }
    }
  }
  return items;
}

export function purchaseCastleItem(state, item) {
  if (!state || !item || !item.id) {
    return { ok: false, reason: 'invalid', nextState: state };
  }
  if (isCastleItemOwned(state, item)) {
    return { ok: false, reason: 'already-owned', nextState: state };
  }
  const stars = state.academy?.stars ?? 0;
  const price = Number(item.price) || 0;
  if (stars < price) {
    return { ok: false, reason: 'insufficient-stars', nextState: state };
  }
  const unlocked = Array.isArray(state.unlockedCastleItems) ? state.unlockedCastleItems : [];
  const nextState = {
    ...state,
    academy: {
      ...state.academy,
      stars: stars - price
    },
    unlockedCastleItems: [...unlocked, item.id]
  };
  return { ok: true, reason: 'purchased', nextState };
}

function findOption(list, id) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list.find((item) => item.id === id) || list[0];
}

function renderExteriorSvg(extState, extConfig) {
  const style = findOption(extConfig.styles, extState?.style)?.id || 'classic-keep';
  const wall = findOption(extConfig.wallColors, extState?.wallColor) || { hex: '#FFF4EA', shade: '#EBD7C5' };
  const roof = findOption(extConfig.roofColors, extState?.roofColor) || { hex: '#FF70A6', shade: '#E04882' };
  const flags = findOption(extConfig.flags, extState?.flags)?.id || 'starlight-pennants';
  const gate = findOption(extConfig.gates, extState?.gates)?.id || 'oak-arch';
  const garden = findOption(extConfig.gardens, extState?.gardens)?.id || 'rose-bushes';

  const isCrystal = style === 'crystal-palace';
  const isCloud = style === 'cloud-citadel';
  const isFairy = style === 'fairy-turrets';

  const flagColor =
    flags === 'heart-banners'
      ? '#FF70A6'
      : flags === 'rainbow-ribbons'
        ? '#34D399'
        : flags === 'unicorn-crests'
          ? '#FBBF24'
          : '#60A5FA';

  const gateFill =
    gate === 'crystal-archway'
      ? '#BAE6FD'
      : gate === 'golden-sunburst'
        ? '#FBBF24'
        : gate === 'iron-scroll'
          ? '#475569'
          : '#92400E';

  return `
    <svg class="castle-scene-svg" viewBox="0 0 640 420" role="img" aria-label="Castle Exterior">
      <defs>
        <linearGradient id="castleSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#BAE6FD" />
          <stop offset="65%" stop-color="#E0F2FE" />
          <stop offset="100%" stop-color="#FCE7F3" />
        </linearGradient>
        <linearGradient id="castleGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#86EFAC" />
          <stop offset="100%" stop-color="#4ADE80" />
        </linearGradient>
      </defs>
      <rect width="640" height="420" fill="url(#castleSky)" />
      <!-- Clouds -->
      <g fill="#FFFFFF" opacity="0.88">
        <ellipse cx="110" cy="78" rx="46" ry="20" />
        <ellipse cx="140" cy="72" rx="34" ry="18" />
        <ellipse cx="515" cy="90" rx="52" ry="22" />
        <ellipse cx="485" cy="84" rx="32" ry="16" />
      </g>
      ${isCloud ? `<g fill="#FFFFFF" opacity="0.95"><ellipse cx="320" cy="340" rx="220" ry="34" /><ellipse cx="200" cy="346" rx="110" ry="24" /><ellipse cx="440" cy="346" rx="110" ry="24" /></g>` : ''}
      <!-- Ground -->
      <path d="M0 320 Q320 295 640 320 L640 420 L0 420 Z" fill="url(#castleGrass)" />
      <path d="M275 318 L365 318 L410 420 L230 420 Z" fill="#FDE68A" opacity="0.7" />

      <!-- Side Towers -->
      <rect x="145" y="160" width="70" height="165" rx="6" fill="${wall.hex}" stroke="${wall.shade}" stroke-width="3" />
      <rect x="425" y="160" width="70" height="165" rx="6" fill="${wall.hex}" stroke="${wall.shade}" stroke-width="3" />
      <!-- Center Keep -->
      <rect x="215" y="135" width="210" height="190" rx="8" fill="${wall.hex}" stroke="${wall.shade}" stroke-width="3" />
      <!-- Tall Center Spire -->
      <rect x="285" y="80" width="70" height="70" rx="4" fill="${wall.hex}" stroke="${wall.shade}" stroke-width="3" />

      <!-- Roofs -->
      <polygon points="135,162 180,95 225,162" fill="${roof.hex}" stroke="${roof.shade}" stroke-width="3" />
      <polygon points="415,162 460,95 505,162" fill="${roof.hex}" stroke="${roof.shade}" stroke-width="3" />
      <polygon points="275,82 320,22 365,82" fill="${roof.hex}" stroke="${roof.shade}" stroke-width="3" />
      ${isFairy ? `<circle cx="180" cy="90" r="7" fill="#FDE047" /><circle cx="460" cy="90" r="7" fill="#FDE047" /><circle cx="320" cy="18" r="9" fill="#FDE047" />` : ''}
      ${isCrystal ? `<polygon points="320,22 305,82 335,82" fill="#FFFFFF" opacity="0.35" /><polygon points="180,95 168,162 192,162" fill="#FFFFFF" opacity="0.35" />` : ''}

      <!-- Flags -->
      <line x1="180" y1="95" x2="180" y2="68" stroke="#94A3B8" stroke-width="3" />
      <polygon points="180,68 206,76 180,84" fill="${flagColor}" />
      <line x1="460" y1="95" x2="460" y2="68" stroke="#94A3B8" stroke-width="3" />
      <polygon points="460,68 486,76 460,84" fill="${flagColor}" />
      <line x1="320" y1="22" x2="320" y2="2" stroke="#94A3B8" stroke-width="3" />
      <polygon points="320,2 348,10 320,18" fill="${flagColor}" />

      <!-- Windows -->
      <g fill="#7DD3FC" stroke="${wall.shade}" stroke-width="2.5">
        <rect x="168" y="195" width="24" height="36" rx="12" />
        <rect x="448" y="195" width="24" height="36" rx="12" />
        <rect x="245" y="170" width="28" height="42" rx="14" />
        <rect x="367" y="170" width="28" height="42" rx="14" />
        <rect x="307" y="100" width="26" height="34" rx="13" />
      </g>

      <!-- Gate -->
      <path d="M282 325 L282 258 Q320 225 358 258 L358 325 Z" fill="${gateFill}" stroke="#475569" stroke-width="3" />
      <line x1="320" y1="242" x2="320" y2="325" stroke="#1E293B" stroke-width="2" opacity="0.4" />

      <!-- Garden / Fountain -->
      ${
        garden === 'starlight-fountain'
          ? `<g transform="translate(80, 325)"><ellipse cx="45" cy="30" rx="44" ry="14" fill="#93C5FD" stroke="#60A5FA" stroke-width="2.5" /><rect x="37" y="6" width="16" height="22" fill="#E2E8F0" /><ellipse cx="45" cy="6" rx="22" ry="7" fill="#BAE6FD" /></g>`
          : garden === 'crystal-pond'
            ? `<ellipse cx="520" cy="360" rx="64" ry="22" fill="#7DD3FC" stroke="#38BDF8" stroke-width="3" /><circle cx="505" cy="356" r="6" fill="#FFFFFF" /><circle cx="535" cy="364" r="5" fill="#F9A8D4" />`
            : `<g><circle cx="115" cy="330" r="18" fill="#22C55E" /><circle cx="108" cy="324" r="5" fill="#FB7185" /><circle cx="122" cy="332" r="5" fill="#FB7185" /><circle cx="525" cy="330" r="18" fill="#22C55E" /><circle cx="518" cy="324" r="5" fill="#FB7185" /><circle cx="532" cy="332" r="5" fill="#FB7185" /></g>`
      }
    </svg>
  `;
}

function renderThroneSvg(throneState, throneConfig, options = {}) {
  const wall = findOption(throneConfig.wallColors, throneState?.wallColor) || { hex: '#FFF9F2', trim: '#F3E1D0' };
  const rug = findOption(throneConfig.rugs, throneState?.rugs) || { hex: '#E11D48', trim: '#FBBF24' };
  const throne = findOption(throneConfig.thrones, throneState?.thrones)?.id || 'velvet-chair';
  const chandelier = findOption(throneConfig.chandeliers, throneState?.chandeliers)?.id || 'candle-ring';
  const banner = findOption(throneConfig.banners, throneState?.banners)?.id || 'crown-tapestries';
  const windowView = findOption(throneConfig.windows, throneState?.windows)?.id || 'sunny-meadow';

  const windowSky =
    windowView === 'aurora-night'
      ? '#1E1B4B'
      : windowView === 'twilight-sky'
        ? '#7C3AED'
        : windowView === 'rainbow-waterfall'
          ? '#38BDF8'
          : '#BAE6FD';

  const throneColor =
    throne === 'crystal-butterfly'
      ? '#38BDF8'
      : throne === 'moonbeam-seashell'
        ? '#F472B6'
        : throne === 'golden-crest'
          ? '#F59E0B'
          : '#E11D48';

  const bannerColor =
    banner === 'galaxy-curtains'
      ? '#4338CA'
      : banner === 'floral-swags'
        ? '#F472B6'
        : '#FB7185';

  return `
    <svg class="castle-scene-svg" viewBox="0 0 640 420" role="img" aria-label="Castle Throne Room">
      <!-- Walls -->
      <rect width="640" height="310" fill="${wall.hex}" />
      <rect y="285" width="640" height="25" fill="${wall.trim}" />
      <!-- Floor -->
      <rect y="310" width="640" height="110" fill="#FDE68A" />
      <!-- Rug -->
      <polygon points="210,310 430,310 490,420 150,420" fill="${rug.hex}" stroke="${rug.trim}" stroke-width="5" />

      <!-- Windows -->
      <g>
        <rect x="85" y="95" width="84" height="135" rx="42" fill="${windowSky}" stroke="${wall.trim}" stroke-width="6" />
        <rect x="471" y="95" width="84" height="135" rx="42" fill="${windowSky}" stroke="${wall.trim}" stroke-width="6" />
        ${windowView === 'aurora-night' ? `<path d="M95 150 Q125 120 160 145" stroke="#34D399" stroke-width="5" fill="none" opacity="0.8" /><path d="M480 150 Q515 120 545 145" stroke="#34D399" stroke-width="5" fill="none" opacity="0.8" />` : ''}
      </g>

      <!-- Wall Banners -->
      <polygon points="205,70 245,70 245,190 225,172 205,190" fill="${bannerColor}" />
      <polygon points="395,70 435,70 435,190 415,172 395,190" fill="${bannerColor}" />

      <!-- Chandelier -->
      <g transform="translate(320, 0)">
        <line x1="0" y1="0" x2="0" y2="48" stroke="#D97706" stroke-width="4" />
        <ellipse cx="0" cy="56" rx="52" ry="12" fill="none" stroke="#FBBF24" stroke-width="4" />
        ${
          chandelier === 'fairy-lanterns'
            ? `<circle cx="-38" cy="68" r="9" fill="#FDE047" /><circle cx="0" cy="74" r="10" fill="#FDE047" /><circle cx="38" cy="68" r="9" fill="#FDE047" />`
            : `<circle cx="-36" cy="52" r="5" fill="#FEF08A" /><circle cx="0" cy="48" r="6" fill="#FEF08A" /><circle cx="36" cy="52" r="5" fill="#FEF08A" />`
        }
      </g>

      <!-- Throne -->
      <g transform="translate(272, 165)">
        <rect x="10" y="18" width="76" height="108" rx="22" fill="${throneColor}" stroke="#FBBF24" stroke-width="4" />
        <rect x="4" y="110" width="88" height="28" rx="8" fill="${throneColor}" stroke="#FBBF24" stroke-width="4" />
        <circle cx="48" cy="12" r="10" fill="#FBBF24" />
      </g>

      ${options.princessSvg ? `<g transform="translate(237, 155) scale(0.52)">${options.princessSvg}</g>` : ''}
    </svg>
  `;
}

function renderBedroomSvg(bedState, bedConfig, options = {}) {
  const wall = findOption(bedConfig.wallColors, bedState?.wallColor) || { hex: '#FFF0F5', trim: '#F9C6D9' };
  const bed = findOption(bedConfig.beds, bedState?.beds)?.id || 'canopy-pink';
  const bedding = findOption(bedConfig.bedding, bedState?.bedding) || { hex: '#F472B6', trim: '#FDE68A' };
  const rug = findOption(bedConfig.rugs, bedState?.rugs) || { hex: '#FB7185', trim: '#FFE4E6' };
  const lamp = findOption(bedConfig.lamps, bedState?.lamps)?.id || 'candle-sconce';
  const plushie = findOption(bedConfig.plushies, bedState?.plushies) || { icon: '🧸' };
  const sleeping = Boolean(bedState?.sleeping);
  const lampOn = bedState?.lampOn !== false;

  const bedFrameColor =
    bed === 'crystal-fourposter' ? '#BAE6FD' : bed === 'swan-carriage-bed' ? '#FEF3C7' : bed === 'cloud-cradle' ? '#F8FAFC' : '#FBCFE8';

  return `
    <svg viewBox="0 0 640 380" class="castle-scene-svg" role="img" aria-label="Royal Bedroom">
      <rect width="640" height="380" fill="${wall.hex}" />
      ${!lampOn ? '<rect width="640" height="380" fill="#0F172A" opacity="0.28" />' : ''}
      <rect x="0" y="292" width="640" height="88" fill="#E8D5C4" />
      <rect x="0" y="286" width="640" height="10" fill="${wall.trim}" />

      <!-- Cozy Rug -->
      <ellipse cx="320" cy="336" rx="190" ry="26" fill="${rug.hex}" stroke="${rug.trim}" stroke-width="4" />

      <!-- Night Window -->
      <rect x="64" y="54" width="96" height="122" rx="48" fill="#1E1B4B" stroke="${wall.trim}" stroke-width="6" />
      <circle cx="98" cy="96" r="14" fill="#FEF08A" />
      <circle cx="130" cy="84" r="3" fill="#FFFFFF" />
      <circle cx="122" cy="120" r="2.5" fill="#FFFFFF" />

      <!-- Royal Bed -->
      <g transform="translate(195, 130)">
        <rect x="14" y="10" width="12" height="150" rx="4" fill="${bedFrameColor}" stroke="#D97706" stroke-width="2" />
        <rect x="224" y="10" width="12" height="150" rx="4" fill="${bedFrameColor}" stroke="#D97706" stroke-width="2" />
        <path d="M14,16 Q125,-22 236,16" fill="none" stroke="${bedding.hex}" stroke-width="10" stroke-linecap="round" />
        <rect x="22" y="96" width="206" height="58" rx="14" fill="#FFFFFF" stroke="${bedFrameColor}" stroke-width="4" />
        <rect x="22" y="108" width="206" height="46" rx="12" fill="${bedding.hex}" stroke="${bedding.trim}" stroke-width="3" />
        <rect x="34" y="88" width="54" height="24" rx="10" fill="#FFFFFF" stroke="${bedding.trim}" stroke-width="2" />
      </g>

      <!-- Nightstand & Lamp -->
      <g transform="translate(470, 210)">
        <rect x="0" y="28" width="68" height="56" rx="8" fill="#D97706" />
        <rect x="6" y="34" width="56" height="20" rx="4" fill="#FDE68A" />
        <rect x="28" y="4" width="12" height="24" fill="#F59E0B" />
        <polygon points="14,6 54,6 44,-18 24,-18" fill="${lamp === 'fairy-jar' ? '#A7F3D0' : '#FEF08A'}" stroke="#D97706" stroke-width="2" />
        ${lampOn ? '<circle cx="34" cy="-6" r="28" fill="#FEF08A" opacity="0.32" />' : ''}
      </g>

      <!-- Plushie -->
      <text x="248" y="232" font-size="30" text-anchor="middle">${plushie.icon || '🧸'}</text>

      <!-- Princess -->
      ${
        options.princessSvg
          ? sleeping
            ? `<g transform="translate(224, 300) rotate(-90) scale(0.42)">${options.princessSvg}</g>
               <text x="320" y="168" font-size="26">💤</text>`
            : `<g transform="translate(108, 172) scale(0.5)">${options.princessSvg}</g>`
          : ''
      }
    </svg>
  `;
}

function renderKitchenSvg(kitState, kitConfig, options = {}) {
  const wall = findOption(kitConfig.wallColors, kitState?.wallColor) || { hex: '#FFFBEB', trim: '#FDE68A' };
  const table = findOption(kitConfig.tables, kitState?.tables)?.id || 'oak-banquet';
  const cloth = findOption(kitConfig.tablecloths, kitState?.tablecloths) || { hex: '#FFFFFF', trim: '#F1F5F9' };
  const hearth = findOption(kitConfig.hearths, kitState?.hearths)?.id || 'brick-oven';
  const centerpiece = findOption(kitConfig.centerpieces, kitState?.centerpieces) || { icon: '🫖' };
  const dish = ROYAL_DISHES.find((d) => d.id === kitState?.currentDish) || ROYAL_DISHES[0];
  const dining = Boolean(kitState?.dining);

  const tableWood = table === 'crystal-feast' ? '#BAE6FD' : table === 'golden-tea' ? '#FBBF24' : '#B45309';

  return `
    <svg viewBox="0 0 640 380" class="castle-scene-svg" role="img" aria-label="Royal Kitchen and Dining">
      <rect width="640" height="380" fill="${wall.hex}" />
      <rect x="0" y="286" width="640" height="94" fill="#E8D5C4" />
      <rect x="0" y="280" width="640" height="10" fill="${wall.trim}" />

      <!-- Kitchen Hearth -->
      <g transform="translate(56, 118)">
        <rect x="0" y="0" width="136" height="164" rx="14" fill="${hearth === 'pastel-hearth' ? '#FBCFE8' : hearth === 'golden-rotisserie' ? '#FDE68A' : '#DC2626'}" stroke="#78350F" stroke-width="4" />
        <path d="M26,164 L26,96 Q68,54 110,96 L110,164 Z" fill="#1F2937" />
        <ellipse cx="68" cy="148" rx="26" ry="14" fill="#F97316" />
        <ellipse cx="68" cy="144" rx="15" ry="10" fill="#FEF08A" />
      </g>

      <!-- Dining Table -->
      <g transform="translate(244, 198)">
        <rect x="20" y="42" width="18" height="72" fill="${tableWood}" />
        <rect x="262" y="42" width="18" height="72" fill="${tableWood}" />
        <rect x="0" y="22" width="300" height="24" rx="8" fill="${tableWood}" />
        <path d="M8,22 L292,22 L286,52 Q250,40 214,52 Q178,40 150,52 Q122,40 86,52 Q50,40 14,52 Z" fill="${cloth.hex}" stroke="${cloth.trim}" stroke-width="2" />
      </g>

      <!-- Centerpiece & Dish -->
      <text x="394" y="210" font-size="34" text-anchor="middle">${centerpiece.icon || '🫖'}</text>
      <text x="328" y="212" font-size="30" text-anchor="middle">${dish.icon}</text>

      <!-- Princess -->
      ${
        options.princessSvg
          ? dining
            ? `<g transform="translate(226, 148) scale(0.48)">${options.princessSvg}</g>
               <text x="275" y="142" font-size="24">💖</text>`
            : `<g transform="translate(480, 162) scale(0.5)">${options.princessSvg}</g>`
          : ''
      }
    </svg>
  `;
}

function renderCarriageBackdrop(dest) {
  const id = dest?.id || 'enchanted-forest';
  if (id === 'crystal-beach') {
    return `
      <defs>
        <linearGradient id="cg-sky-beach" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#BAE6FD" />
          <stop offset="62%" stop-color="#E0F2FE" />
          <stop offset="100%" stop-color="#FEF3C7" />
        </linearGradient>
        <linearGradient id="cg-ocean-beach" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38BDF8" />
          <stop offset="100%" stop-color="#7DD3FC" />
        </linearGradient>
      </defs>
      <rect width="640" height="380" fill="url(#cg-sky-beach)" />
      <!-- Sun & soft clouds -->
      <circle cx="540" cy="72" r="34" fill="#FDE047" opacity="0.92" />
      <circle cx="540" cy="72" r="46" fill="#FEF08A" opacity="0.32" />
      <g fill="#FFFFFF" opacity="0.82">
        <ellipse cx="122" cy="78" rx="34" ry="14" />
        <ellipse cx="148" cy="74" rx="26" ry="12" />
        <ellipse cx="430" cy="96" rx="28" ry="11" />
      </g>
      <!-- Ocean & sparkling wave crests -->
      <rect x="0" y="196" width="640" height="74" fill="url(#cg-ocean-beach)" />
      <path d="M0,218 Q40,210 80,218 T160,218 T240,218 T320,218 T400,218 T480,218 T560,218 T640,218" fill="none" stroke="#E0F2FE" stroke-width="3" opacity="0.7" />
      <path d="M20,242 Q60,235 100,242 T180,242 T260,242 T340,242 T420,242 T500,242 T580,242" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.65" />
      <!-- Sailboat silhouette -->
      <g transform="translate(468, 178)" opacity="0.85">
        <path d="M0,18 L34,18 L28,26 L6,26 Z" fill="#F472B6" />
        <polygon points="16,0 16,17 29,17" fill="#FFFFFF" />
        <polygon points="14,4 14,17 4,17" fill="#FEF08A" />
      </g>
      <!-- Sandy shore & boardwalk lane -->
      <path d="M0,262 Q160,250 320,262 T640,260 L640,380 L0,380 Z" fill="#FDE68A" />
      <rect x="0" y="290" width="640" height="46" fill="#FEF3C7" opacity="0.82" />
      <line x1="0" y1="290" x2="640" y2="290" stroke="#F59E0B" stroke-width="2" stroke-dasharray="10 10" opacity="0.35" />
      <line x1="0" y1="336" x2="640" y2="336" stroke="#F59E0B" stroke-width="2" stroke-dasharray="10 10" opacity="0.35" />
      <!-- Palm tree left -->
      <g transform="translate(36, 130)">
        <path d="M18,140 Q10,80 24,22" fill="none" stroke="#B45309" stroke-width="10" stroke-linecap="round" />
        <path d="M24,24 Q-14,12 -24,34 Q0,30 24,28 Z" fill="#10B981" />
        <path d="M24,24 Q4,-4 -12,6 Q8,14 24,26 Z" fill="#34D399" />
        <path d="M24,24 Q58,6 70,28 Q46,28 24,28 Z" fill="#10B981" />
        <path d="M24,24 Q46,-6 62,4 Q42,14 24,26 Z" fill="#34D399" />
      </g>
      <!-- Shells & starfish -->
      <circle cx="88" cy="356" r="5" fill="#F9A8D4" />
      <circle cx="96" cy="358" r="4" fill="#FBCFE8" />
      <polygon points="560,348 564,356 573,356 566,361 569,370 560,364 551,370 554,361 547,356 556,356" fill="#FB7185" />
    `;
  }

  if (id === 'starlight-village') {
    return `
      <defs>
        <linearGradient id="cg-sky-village" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#312E81" />
          <stop offset="55%" stop-color="#6D28D9" />
          <stop offset="100%" stop-color="#C4B5FD" />
        </linearGradient>
      </defs>
      <rect width="640" height="380" fill="url(#cg-sky-village)" />
      <!-- Crescent moon & twinkling stars -->
      <circle cx="545" cy="72" r="26" fill="#FEF08A" />
      <circle cx="556" cy="64" r="22" fill="#3B2B8C" />
      <g fill="#FEF9C3" opacity="0.9">
        <circle cx="74" cy="54" r="2.5" />
        <circle cx="142" cy="86" r="2" />
        <circle cx="210" cy="48" r="3" />
        <circle cx="428" cy="58" r="2.5" />
        <circle cx="486" cy="96" r="2" />
        <circle cx="595" cy="112" r="2.5" />
        <polygon points="110,118 113,125 120,128 113,131 110,138 107,131 100,128 107,125" fill="#FDE047" />
        <polygon points="468,46 470,52 476,54 470,56 468,62 466,56 460,54 466,52" fill="#FDE047" />
      </g>
      <!-- Distant hills -->
      <path d="M0,256 Q160,198 320,238 T640,224 L640,290 L0,290 Z" fill="#4C1D95" opacity="0.6" />
      <!-- Storybook cottages -->
      <g transform="translate(52, 174)">
        <rect x="8" y="34" width="76" height="62" rx="4" fill="#EDE9FE" stroke="#7C3AED" stroke-width="2" />
        <polygon points="0,38 46,2 92,38" fill="#F472B6" stroke="#BE185D" stroke-width="2" />
        <rect x="22" y="48" width="18" height="20" rx="4" fill="#FDE047" />
        <rect x="52" y="48" width="18" height="20" rx="4" fill="#FDE047" />
        <rect x="38" y="72" width="16" height="24" rx="6" fill="#A855F7" />
      </g>
      <g transform="translate(504, 166)">
        <rect x="8" y="40" width="84" height="64" rx="4" fill="#FDF4FF" stroke="#9333EA" stroke-width="2" />
        <polygon points="0,44 50,4 100,44" fill="#818CF8" stroke="#4338CA" stroke-width="2" />
        <rect x="22" y="56" width="18" height="20" rx="4" fill="#FEF08A" />
        <rect x="60" y="56" width="18" height="20" rx="4" fill="#FEF08A" />
        <rect x="42" y="78" width="16" height="26" rx="6" fill="#EC4899" />
      </g>
      <!-- Glowing lantern post -->
      <g transform="translate(174, 198)">
        <rect x="6" y="16" width="4" height="68" fill="#312E81" />
        <circle cx="8" cy="14" r="10" fill="#FEF08A" opacity="0.45" />
        <circle cx="8" cy="14" r="5" fill="#FDE047" />
      </g>
      <!-- Village meadow & cobblestone lane -->
      <rect x="0" y="268" width="640" height="112" fill="#8B5CF6" />
      <rect x="0" y="290" width="640" height="46" fill="#DDD6FE" opacity="0.72" />
      <g fill="#C4B5FD" opacity="0.65">
        <ellipse cx="90" cy="312" rx="16" ry="6" />
        <ellipse cx="220" cy="318" rx="18" ry="6" />
        <ellipse cx="380" cy="308" rx="16" ry="6" />
        <ellipse cx="520" cy="316" rx="18" ry="6" />
      </g>
    `;
  }

  if (id === 'cloud-kingdom') {
    return `
      <defs>
        <linearGradient id="cg-sky-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FBCFE8" />
          <stop offset="52%" stop-color="#FCE7F3" />
          <stop offset="100%" stop-color="#E0F2FE" />
        </linearGradient>
      </defs>
      <rect width="640" height="380" fill="url(#cg-sky-cloud)" />
      <!-- Pastel Rainbow Arch -->
      <path d="M60,275 A260,210 0 0,1 580,275" fill="none" stroke="#F9A8D4" stroke-width="10" opacity="0.55" />
      <path d="M72,275 A248,198 0 0,1 568,275" fill="none" stroke="#FDE68A" stroke-width="10" opacity="0.55" />
      <path d="M84,275 A236,186 0 0,1 556,275" fill="none" stroke="#A7F3D0" stroke-width="10" opacity="0.55" />
      <path d="M96,275 A224,174 0 0,1 544,275" fill="none" stroke="#BFDBFE" stroke-width="10" opacity="0.55" />
      <path d="M108,275 A212,162 0 0,1 532,275" fill="none" stroke="#DDD6FE" stroke-width="10" opacity="0.55" />
      <!-- Distant floating castle spires -->
      <g transform="translate(476, 132)" opacity="0.88">
        <rect x="18" y="48" width="66" height="58" rx="6" fill="#FFFFFF" stroke="#F472B6" stroke-width="2" />
        <polygon points="10,50 32,12 54,50" fill="#F472B6" />
        <polygon points="48,50 70,4 92,50" fill="#C084FC" />
        <ellipse cx="52" cy="108" rx="54" ry="18" fill="#FFFFFF" />
      </g>
      <!-- Upper fluffy clouds -->
      <g fill="#FFFFFF" opacity="0.85">
        <ellipse cx="96" cy="104" rx="44" ry="18" />
        <ellipse cx="128" cy="96" rx="30" ry="16" />
        <ellipse cx="72" cy="108" rx="26" ry="14" />
      </g>
      <!-- Cloud road & pillowy foreground -->
      <rect x="0" y="270" width="640" height="110" fill="#F8FAFC" />
      <g fill="#FFFFFF">
        <circle cx="40" cy="276" r="28" />
        <circle cx="100" cy="272" r="34" />
        <circle cx="170" cy="278" r="30" />
        <circle cx="245" cy="272" r="34" />
        <circle cx="320" cy="278" r="32" />
        <circle cx="400" cy="272" r="34" />
        <circle cx="480" cy="278" r="30" />
        <circle cx="555" cy="272" r="34" />
        <circle cx="620" cy="278" r="28" />
      </g>
      <rect x="0" y="292" width="640" height="44" fill="#FCE7F3" opacity="0.55" />
      <!-- Floating golden sparkles -->
      <polygon points="154,174 157,181 164,184 157,187 154,194 151,187 144,184 151,181" fill="#FBBF24" opacity="0.85" />
      <polygon points="442,102 444,108 450,110 444,112 442,118 440,112 434,110 440,108" fill="#F472B6" opacity="0.85" />
    `;
  }

  // Default: Enchanted Forest
  return `
    <defs>
      <linearGradient id="cg-sky-forest" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#A7F3D0" />
        <stop offset="55%" stop-color="#D1FAE5" />
        <stop offset="100%" stop-color="#FEF9C3" />
      </linearGradient>
    </defs>
    <rect width="640" height="380" fill="url(#cg-sky-forest)" />
    <!-- Sun & sunbeams -->
    <circle cx="546" cy="68" r="28" fill="#FDE047" opacity="0.92" />
    <polygon points="546,68 420,260 475,260" fill="#FEF9C3" opacity="0.22" />
    <!-- Rolling meadow hills -->
    <path d="M0,256 Q160,206 320,244 T640,224 L640,290 L0,290 Z" fill="#6EE7B7" />
    <!-- Layered forest trees -->
    <g transform="translate(26, 134)">
      <rect x="34" y="96" width="14" height="44" rx="4" fill="#92400E" />
      <polygon points="41,6 6,72 76,72" fill="#10B981" />
      <polygon points="41,38 0,106 82,106" fill="#059669" />
    </g>
    <g transform="translate(114, 158)" opacity="0.92">
      <rect x="26" y="76" width="12" height="36" rx="4" fill="#92400E" />
      <circle cx="32" cy="54" r="30" fill="#34D399" />
      <circle cx="18" cy="64" r="22" fill="#10B981" />
      <circle cx="48" cy="64" r="22" fill="#10B981" />
    </g>
    <g transform="translate(524, 132)">
      <rect x="36" y="98" width="14" height="44" rx="4" fill="#92400E" />
      <polygon points="43,4 8,70 78,70" fill="#10B981" />
      <polygon points="43,36 2,106 84,106" fill="#059669" />
    </g>
    <!-- Ground & garden lane -->
    <rect x="0" y="268" width="640" height="112" fill="#34D399" />
    <rect x="0" y="290" width="640" height="46" fill="#FEF3C7" opacity="0.72" />
    <!-- Cute toadstools & fireflies -->
    <g transform="translate(64, 344)">
      <rect x="6" y="8" width="8" height="12" rx="3" fill="#FFFBEB" />
      <path d="M0,10 Q10,-4 20,10 Z" fill="#FB7185" />
      <circle cx="7" cy="5" r="2" fill="#FFFFFF" />
      <circle cx="14" cy="7" r="1.5" fill="#FFFFFF" />
    </g>
    <g transform="translate(566, 342)">
      <rect x="6" y="8" width="8" height="12" rx="3" fill="#FFFBEB" />
      <path d="M0,10 Q10,-4 20,10 Z" fill="#F472B6" />
      <circle cx="8" cy="5" r="2" fill="#FFFFFF" />
    </g>
    <g fill="#FEF08A" opacity="0.9">
      <circle cx="188" cy="182" r="3" />
      <circle cx="480" cy="176" r="3.5" />
      <circle cx="516" cy="208" r="2.5" />
    </g>
  `;
}

function renderSingleSteedSvg(palette, { x = 0, y = 0, scale = 1, unicorn = false, pegasus = false, coachColor = '#FF70A6' } = {}) {
  const { body, stroke, mane, hoof } = palette;
  return `
    <g transform="translate(${x}, ${y}) scale(${scale})" class="carriage-steed-figure">
      <!-- Tail -->
      <path d="M96,44 Q118,38 120,62 Q112,56 106,68 Q104,54 94,52 Z" fill="${mane}" stroke="${stroke}" stroke-width="1.5" />
      <!-- Back legs -->
      <path d="M36,68 L28,104 L36,104 L44,72 Z" fill="${body}" stroke="${stroke}" stroke-width="1.8" />
      <path d="M84,68 L92,104 L100,104 L90,68 Z" fill="${body}" stroke="${stroke}" stroke-width="1.8" />
      <rect x="27" y="100" width="10" height="6" rx="2" fill="${hoof}" />
      <rect x="91" y="100" width="10" height="6" rx="2" fill="${hoof}" />
      <!-- Body -->
      <ellipse cx="64" cy="56" rx="36" ry="20" fill="${body}" stroke="${stroke}" stroke-width="2" />
      <!-- Royal saddle blanket -->
      <path d="M48,38 Q64,34 82,38 L86,62 Q64,68 44,62 Z" fill="${coachColor}" stroke="#FBBF24" stroke-width="2" />
      <circle cx="65" cy="50" r="4" fill="#FEF08A" />
      <!-- Front legs -->
      <path d="M42,68 L36,106 L44,106 L50,70 Z" fill="${body}" stroke="${stroke}" stroke-width="1.8" />
      <path d="M74,68 L78,106 L86,106 L82,68 Z" fill="${body}" stroke="${stroke}" stroke-width="1.8" />
      <rect x="35" y="102" width="10" height="6" rx="2" fill="${hoof}" />
      <rect x="77" y="102" width="10" height="6" rx="2" fill="${hoof}" />
      ${
        pegasus
          ? `<g class="carriage-pegasus-wing">
               <path d="M58,44 Q74,6 108,14 Q92,28 102,34 Q86,38 92,46 Q74,48 58,48 Z" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2" opacity="0.95" />
               <path d="M64,44 Q78,18 98,22" fill="none" stroke="#E0F2FE" stroke-width="2" />
             </g>`
          : ''
      }
      <!-- Neck & Head (facing left) -->
      <path d="M36,52 Q26,30 22,16 Q32,12 42,22 Q48,36 50,50 Z" fill="${body}" stroke="${stroke}" stroke-width="2" />
      <!-- Flowing Mane -->
      <path d="M34,16 Q44,18 48,32 Q42,30 46,42 Q38,38 36,24 Z" fill="${mane}" />
      <!-- Head & Muzzle -->
      <path d="M24,14 Q14,14 6,28 Q4,35 12,37 Q22,36 30,28 Q34,20 24,14 Z" fill="${body}" stroke="${stroke}" stroke-width="2" />
      <!-- Ear -->
      <polygon points="24,14 28,4 33,14" fill="${body}" stroke="${stroke}" stroke-width="1.8" />
      ${
        unicorn
          ? `<polygon points="17,15 4,0 22,11" fill="#FDE047" stroke="#D97706" stroke-width="1.3" />
             <circle cx="4" cy="0" r="3" fill="#FEF9C3" />`
          : ''
      }
      <!-- Eye & Cheek -->
      <circle cx="19" cy="22" r="2.6" fill="#1F2937" />
      <circle cx="18" cy="21" r="0.9" fill="#FFFFFF" />
      <circle cx="14" cy="28" r="2.6" fill="#F9A8D4" opacity="0.55" />
      <!-- Bridle -->
      <path d="M12,32 Q20,28 28,20" fill="none" stroke="#F59E0B" stroke-width="2" />
    </g>
  `;
}

function renderCarriageSteed(horseId, coachColor) {
  if (horseId === 'golden-pony') {
    return `
      <g class="carriage-steed" data-steed="golden-pony">
        ${renderSingleSteedSvg(
          { body: '#FCD34D', stroke: '#B45309', mane: '#FFFBEB', hoof: '#92400E' },
          { x: 64, y: 196, scale: 0.96, coachColor }
        )}
      </g>
    `;
  }
  if (horseId === 'unicorn-pair') {
    return `
      <g class="carriage-steed" data-steed="unicorn-pair">
        ${renderSingleSteedSvg(
          { body: '#F5F3FF', stroke: '#8B5CF6', mane: '#C084FC', hoof: '#A78BFA' },
          { x: 46, y: 186, scale: 0.88, unicorn: true, coachColor }
        )}
        ${renderSingleSteedSvg(
          { body: '#FFFFFF', stroke: '#EC4899', mane: '#F9A8D4', hoof: '#F472B6' },
          { x: 74, y: 198, scale: 0.92, unicorn: true, coachColor }
        )}
        <polygon points="56,178 59,184 65,186 59,188 56,194 53,188 47,186 53,184" fill="#FDE047" />
      </g>
    `;
  }
  if (horseId === 'pegasus-duo') {
    return `
      <g class="carriage-steed" data-steed="pegasus-duo">
        ${renderSingleSteedSvg(
          { body: '#EFF6FF', stroke: '#60A5FA', mane: '#93C5FD', hoof: '#60A5FA' },
          { x: 46, y: 182, scale: 0.88, pegasus: true, coachColor }
        )}
        ${renderSingleSteedSvg(
          { body: '#FFFFFF', stroke: '#A855F7', mane: '#E9D5FF', hoof: '#C084FC' },
          { x: 74, y: 194, scale: 0.92, pegasus: true, coachColor }
        )}
      </g>
    `;
  }
  // Default: white-steed
  return `
    <g class="carriage-steed" data-steed="white-steed">
      ${renderSingleSteedSvg(
        { body: '#FFFFFF', stroke: '#94A3B8', mane: '#E2E8F0', hoof: '#64748B' },
        { x: 64, y: 196, scale: 0.96, coachColor }
      )}
    </g>
  `;
}

function renderCarriageBanner(bannerId) {
  if (bannerId === 'floral-garland') {
    return `
      <g class="carriage-banner" data-banner="floral-garland" transform="translate(105, 16)">
        <path d="M-42,6 Q0,-10 42,6" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" />
        <circle cx="-26" cy="2" r="7" fill="#F9A8D4" />
        <circle cx="-26" cy="2" r="2.5" fill="#FDE047" />
        <circle cx="0" cy="-4" r="8.5" fill="#FB7185" />
        <circle cx="0" cy="-4" r="3" fill="#FEF08A" />
        <circle cx="26" cy="2" r="7" fill="#C084FC" />
        <circle cx="26" cy="2" r="2.5" fill="#FDE047" />
      </g>
    `;
  }
  if (bannerId === 'starlight-ribbons') {
    return `
      <g class="carriage-banner" data-banner="starlight-ribbons" transform="translate(105, 12)">
        <path d="M-12,6 Q-36,-6 -58,8" fill="none" stroke="#C084FC" stroke-width="4" stroke-linecap="round" />
        <path d="M12,6 Q38,-8 62,6" fill="none" stroke="#FDE047" stroke-width="4" stroke-linecap="round" />
        <polygon points="0,-10 4,-1 13,0 6,6 8,15 0,10 -8,15 -6,6 -13,0 -4,-1" fill="#FDE047" stroke="#D97706" stroke-width="1.5" />
      </g>
    `;
  }
  if (bannerId === 'rainbow-streamers') {
    return `
      <g class="carriage-banner" data-banner="rainbow-streamers" transform="translate(105, 14)">
        <path d="M0,4 Q42,-12 78,2" fill="none" stroke="#F472B6" stroke-width="3.5" stroke-linecap="round" />
        <path d="M0,7 Q44,-6 82,8" fill="none" stroke="#FBBF24" stroke-width="3.5" stroke-linecap="round" />
        <path d="M0,10 Q46,0 84,14" fill="none" stroke="#34D399" stroke-width="3.5" stroke-linecap="round" />
        <path d="M0,13 Q48,6 82,20" fill="none" stroke="#60A5FA" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="0" cy="6" r="6" fill="#FDE047" stroke="#EC4899" stroke-width="2" />
      </g>
    `;
  }
  // Default: crown-crest
  return `
    <g class="carriage-banner" data-banner="crown-crest" transform="translate(105, 14)">
      <path d="M-20,8 L-24,-10 L-10,0 L0,-14 L10,0 L24,-10 L20,8 Z" fill="#FBBF24" stroke="#B45309" stroke-width="2" stroke-linejoin="round" />
      <circle cx="0" cy="-2" r="3.2" fill="#EC4899" />
      <circle cx="-12" cy="2" r="2.2" fill="#38BDF8" />
      <circle cx="12" cy="2" r="2.2" fill="#38BDF8" />
    </g>
  `;
}

function renderCarriageWheelSvg(cx, cy, wheelId) {
  const rimColor =
    wheelId === 'crystal-rims'
      ? '#38BDF8'
      : wheelId === 'starlight-wheels'
        ? '#FACC15'
        : wheelId === 'golden-filigree'
          ? '#F59E0B'
          : '#92400E';
  const innerAccent =
    wheelId === 'crystal-rims'
      ? '#E0F2FE'
      : wheelId === 'starlight-wheels'
        ? '#FEF9C3'
        : wheelId === 'golden-filigree'
          ? '#FDE68A'
          : '#D97706';

  return `
    <g class="carriage-wheel" data-wheel-style="${wheelId}" transform="translate(${cx}, ${cy})">
      <g class="carriage-wheel-spin">
        <circle cx="0" cy="0" r="30" fill="none" stroke="${rimColor}" stroke-width="6" />
        <circle cx="0" cy="0" r="23" fill="none" stroke="${innerAccent}" stroke-width="2" stroke-dasharray="${wheelId === 'golden-filigree' ? '5 4' : 'none'}" />
        <line x1="0" y1="-28" x2="0" y2="28" stroke="${rimColor}" stroke-width="3.5" />
        <line x1="-28" y1="0" x2="28" y2="0" stroke="${rimColor}" stroke-width="3.5" />
        <line x1="-20" y1="-20" x2="20" y2="20" stroke="${rimColor}" stroke-width="3" />
        <line x1="-20" y1="20" x2="20" y2="-20" stroke="${rimColor}" stroke-width="3" />
        <circle cx="0" cy="0" r="8" fill="${innerAccent}" stroke="${rimColor}" stroke-width="2.5" />
        ${
          wheelId === 'starlight-wheels'
            ? '<polygon points="0,-6 2,-1 7,0 2,2 0,7 -2,2 -7,0 -2,-1" fill="#F59E0B" />'
            : wheelId === 'crystal-rims'
              ? '<polygon points="0,-6 5,0 0,6 -5,0" fill="#0284C7" />'
              : '<circle cx="0" cy="0" r="3" fill="#FFFFFF" />'
        }
      </g>
    </g>
  `;
}

function renderCarriageCoachBody(styleId, color, bannerId, princessSvg) {
  const windowClipId = 'carriage-window-clip';
  const princessSeated = princessSvg
    ? `<g clip-path="url(#${windowClipId})">
         <svg x="54" y="24" width="102" height="132" viewBox="0 0 320 420">${princessSvg}</svg>
       </g>`
    : '';

  if (styleId === 'swan-carriage') {
    return `
      <g class="carriage-coach" data-style="swan-carriage" transform="translate(230, 142)">
        <defs>
          <clipPath id="${windowClipId}">
            <rect x="66" y="34" width="78" height="58" rx="22" />
          </clipPath>
        </defs>
        <!-- Graceful Swan Neck & Head Prow -->
        <path d="M22,78 Q-12,68 -14,34 Q-16,10 2,8 Q14,8 14,22 Q4,22 2,36 Q2,56 32,64 Z" fill="#FFFFFF" stroke="#F59E0B" stroke-width="2.5" />
        <polygon points="-14,18 -26,23 -13,26" fill="#F59E0B" />
        <circle cx="-4" cy="17" r="2.2" fill="#1F2937" />
        <!-- Coach Shell -->
        <path d="M20,66 Q24,20 106,18 Q186,20 194,68 Q196,118 164,124 L46,124 Q18,118 20,66 Z" fill="${color}" stroke="#FBBF24" stroke-width="4" />
        <!-- Sculpted Swan Wing Side -->
        <path d="M34,88 Q90,62 186,74 Q168,108 118,118 Q62,122 34,88 Z" fill="#FFFFFF" opacity="0.52" />
        <!-- Window & Seated Princess -->
        <rect x="66" y="34" width="78" height="58" rx="22" fill="#FFFDF7" stroke="#FBBF24" stroke-width="3" />
        ${princessSeated}
        <rect x="66" y="34" width="78" height="58" rx="22" fill="none" stroke="#FBBF24" stroke-width="3" />
        ${renderCarriageBanner(bannerId)}
      </g>
    `;
  }

  if (styleId === 'crystal-coach') {
    return `
      <g class="carriage-coach" data-style="crystal-coach" transform="translate(230, 142)">
        <defs>
          <clipPath id="${windowClipId}">
            <polygon points="74,34 136,34 148,60 136,92 74,92 62,60" />
          </clipPath>
        </defs>
        <!-- Faceted Crystal Coach -->
        <polygon points="40,16 170,16 204,68 176,124 34,124 6,68" fill="${color}" stroke="#E0F2FE" stroke-width="4" />
        <!-- Facet highlights -->
        <polygon points="40,16 105,16 74,34 6,68" fill="#FFFFFF" opacity="0.28" />
        <polygon points="170,16 204,68 148,60 136,34" fill="#FFFFFF" opacity="0.2" />
        <line x1="6" y1="68" x2="204" y2="68" stroke="#E0F2FE" stroke-width="2" opacity="0.55" />
        <!-- Faceted Window & Seated Princess -->
        <polygon points="74,34 136,34 148,60 136,92 74,92 62,60" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="3" />
        ${princessSeated}
        <polygon points="74,34 136,34 148,60 136,92 74,92 62,60" fill="none" stroke="#BAE6FD" stroke-width="3" />
        ${renderCarriageBanner(bannerId)}
      </g>
    `;
  }

  if (styleId === 'pegasus-chariot') {
    return `
      <g class="carriage-coach" data-style="pegasus-chariot" transform="translate(230, 142)">
        <defs>
          <clipPath id="${windowClipId}">
            <rect x="44" y="0" width="122" height="94" rx="12" />
          </clipPath>
        </defs>
        <!-- Open-top Chariot Backrest -->
        <path d="M132,36 Q178,28 192,68 L180,118 L128,118 Z" fill="${color}" stroke="#FBBF24" stroke-width="3.5" />
        <!-- Seated Princess (visible in open chariot) -->
        ${princessSeated}
        <!-- Sweeping Front Chariot Shell -->
        <path d="M18,52 Q32,40 48,74 L148,76 Q176,76 186,118 L34,122 Q12,102 18,52 Z" fill="${color}" stroke="#FBBF24" stroke-width="4" />
        <!-- Gilded Wing Relief -->
        <path d="M56,94 Q102,78 158,86 Q138,108 86,112 Z" fill="#FEF08A" opacity="0.72" />
        ${renderCarriageBanner(bannerId)}
      </g>
    `;
  }

  // Default: pumpkin-coach
  return `
    <g class="carriage-coach" data-style="pumpkin-coach" transform="translate(230, 142)">
      <defs>
        <clipPath id="${windowClipId}">
          <rect x="66" y="34" width="78" height="58" rx="20" />
        </clipPath>
      </defs>
      <!-- Ribbed Pumpkin Body -->
      <ellipse cx="105" cy="72" rx="92" ry="54" fill="${color}" stroke="#FBBF24" stroke-width="4" />
      <path d="M62,22 Q40,72 62,122" fill="none" stroke="#FBBF24" stroke-width="2.5" opacity="0.55" />
      <path d="M148,22 Q170,72 148,122" fill="none" stroke="#FBBF24" stroke-width="2.5" opacity="0.55" />
      <!-- Leafy Pumpkin Stem Swirl -->
      <path d="M96,18 Q104,4 114,14" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" />
      <!-- Arched Window & Seated Princess -->
      <rect x="66" y="34" width="78" height="58" rx="20" fill="#FFFDF7" stroke="#FBBF24" stroke-width="3.5" />
      ${princessSeated}
      <rect x="66" y="34" width="78" height="58" rx="20" fill="none" stroke="#FBBF24" stroke-width="3.5" />
      <!-- Gold Door Trim -->
      <path d="M74,94 L136,94" stroke="#FDE68A" stroke-width="3" stroke-linecap="round" />
      ${renderCarriageBanner(bannerId)}
    </g>
  `;
}

function renderCarriageFriends(invitedIds, options = {}) {
  const invited = Array.isArray(invitedIds) ? invitedIds : [];
  const friends = CARRIAGE_FRIENDS.filter((f) => invited.includes(f.id));
  if (friends.length === 0) return '';

  const princeCfg = options.princeConfig || {};
  const mayaSvg =
    options.mayaSvg ||
    renderPaperDollSvg(
      {
        ...createInitialState(options.princessConfig || null).princess,
        name: 'Princess Maya',
        skinTone: 'warm-tan',
        hairstyle: 'long-braid',
        hairColor: 'espresso-brown',
        gown: 'sparkle-tulle',
        gownColor: 'lavender-dream',
        tiara: 'royal-crown',
        petId: 'none'
      },
      options.princessConfig || {},
      { includePet: false }
    );

  const slots = {
    maya: { x: 452, y: 178, w: 94, h: 132, shadowCx: 499, shadowCy: 306, labelY: 320 },
    leo: { x: 526, y: 184, w: 84, h: 126, shadowCx: 568, shadowCy: 306, labelY: 320 },
    pip: { x: 468, y: 62, w: 72, h: 112, shadowCx: 504, shadowCy: 178, labelY: 178, floating: true }
  };

  return `
    <g class="carriage-friends">
      ${friends
        .map((f) => {
          const slot = slots[f.id] || slots.maya;
          let artwork = '';
          if (f.id === 'maya') {
            artwork = `<svg x="${slot.x}" y="${slot.y}" width="${slot.w}" height="${slot.h}" viewBox="0 0 320 440">${mayaSvg}</svg>`;
          } else if (f.id === 'leo') {
            artwork = `<svg x="${slot.x}" y="${slot.y}" width="${slot.w}" height="${slot.h}" viewBox="0 0 220 340">${renderPrinceSvg(
              princeCfg.outfitColor || 'royal-blue',
              princeCfg.skinHex || '#FCD5B5',
              princeCfg.hairHex || '#4B2E1E'
            )}</svg>`;
          } else {
            artwork = `<svg x="${slot.x}" y="${slot.y}" width="${slot.w}" height="${slot.h}" viewBox="0 0 120 220">${renderGuestFigureSvg({
              label: 'Fairy Pip',
              type: 'fairy',
              skinHex: '#FDE2C8',
              hairHex: '#F472B6',
              outfitHex: '#34D399',
              accentHex: '#FDE047'
            })}</svg>`;
          }

          return `
            <g class="carriage-friend carriage-friend--${f.id}${slot.floating ? ' is-floating' : ''}" data-friend-id="${f.id}">
              ${slot.floating ? '' : `<ellipse cx="${slot.shadowCx}" cy="${slot.shadowCy}" rx="24" ry="6" fill="#0F172A" opacity="0.14" />`}
              ${artwork}
              <rect x="${slot.shadowCx - 34}" y="${slot.labelY - 12}" width="68" height="17" rx="8.5" fill="#FFFFFF" opacity="0.9" stroke="#E9D5FF" stroke-width="1.2" />
              <text x="${slot.shadowCx}" y="${slot.labelY}" font-size="9.5" font-weight="700" fill="#5B21B6" text-anchor="middle">${f.label}</text>
            </g>
          `;
        })
        .join('')}
    </g>
  `;
}

export function renderCarriageSvg(carriageState, carriageConfig = {}, options = {}) {
  const dest = CARRIAGE_DESTINATIONS.find((d) => d.id === carriageState?.destination) || CARRIAGE_DESTINATIONS[0];
  const color = findOption(carriageConfig.colors, carriageState?.colors)?.hex || '#FF70A6';
  const style = findOption(carriageConfig.styles, carriageState?.styles)?.id || 'pumpkin-coach';
  const wheel = findOption(carriageConfig.wheels, carriageState?.wheels)?.id || 'wooden-spokes';
  const horse = findOption(carriageConfig.horses, carriageState?.horses)?.id || 'white-steed';
  const banner = findOption(carriageConfig.banners, carriageState?.banners)?.id || 'crown-crest';
  const travelPhase = options.travelPhase || 'idle';
  const phaseClass =
    travelPhase === 'departing'
      ? ' is-departing'
      : travelPhase === 'arriving'
        ? ' is-arriving'
        : travelPhase === 'riding'
          ? ' is-riding'
          : '';

  return `
    <svg viewBox="0 0 640 380" class="castle-scene-svg carriage-scene-svg${phaseClass}" data-destination="${dest.id}" data-travel-phase="${travelPhase}" role="img" aria-label="Royal Carriage at ${dest.label}">
      <!-- Illustrated Destination Backdrop -->
      <g class="carriage-backdrop">
        ${renderCarriageBackdrop(dest)}
      </g>

      <!-- Destination Banner -->
      <g class="carriage-dest-banner">
        <rect x="190" y="16" width="260" height="36" rx="18" fill="#FFFFFF" opacity="0.95" stroke="${dest.accent}" stroke-width="3" />
        <text x="320" y="40" font-size="16" font-weight="700" fill="${dest.accent}" text-anchor="middle">${dest.icon} ${dest.label}</text>
      </g>

      <!-- Animated Carriage Rig (Steed + Harness + Coach + Princess + Wheels) -->
      <g class="carriage-rig">
        <!-- Ground shadows -->
        <ellipse cx="122" cy="306" rx="46" ry="8" fill="#0F172A" opacity="0.14" />
        <ellipse cx="336" cy="312" rx="96" ry="10" fill="#0F172A" opacity="0.16" />

        <!-- Motion sparkle/dust trail (visible when departing/arriving/riding) -->
        <g class="carriage-motion-trail">
          <circle cx="448" cy="302" r="7" fill="#FFFFFF" opacity="0.7" />
          <circle cx="468" cy="294" r="5" fill="#FEF08A" opacity="0.85" />
          <circle cx="486" cy="304" r="4" fill="#F9A8D4" opacity="0.8" />
          <polygon points="460,276 462,281 467,283 462,285 460,290 458,285 453,283 458,281" fill="#FDE047" />
        </g>

        <!-- Steed Artwork -->
        ${renderCarriageSteed(horse, color)}

        <!-- Curved Harness Shafts & Reins -->
        <path d="M138,242 Q190,264 252,258" fill="none" stroke="#B45309" stroke-width="4" stroke-linecap="round" />
        <path d="M96,216 Q172,226 244,218" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 3" opacity="0.85" />

        <!-- Carriage Coach & Seated Princess -->
        ${renderCarriageCoachBody(style, color, banner, options.princessSvg)}

        <!-- Spinning Wheels -->
        ${renderCarriageWheelSvg(280, 286, wheel)}
        ${renderCarriageWheelSvg(396, 286, wheel)}
      </g>

      <!-- Invited Friends (Vector Artwork) -->
      ${renderCarriageFriends(carriageState?.invitedFriends, options)}
    </svg>
  `;
}

export function renderCastleSceneSvg(castleState, castleConfig, options = {}) {
  const view = castleState?.activeView || 'exterior';
  const config = castleConfig || {};
  if (view === 'throne') {
    return renderThroneSvg(castleState?.throne || {}, config.throne || {}, options);
  }
  if (view === 'bedroom') {
    return renderBedroomSvg(castleState?.bedroom || {}, config.bedroom || {}, options);
  }
  if (view === 'kitchen') {
    return renderKitchenSvg(castleState?.kitchen || {}, config.kitchen || {}, options);
  }
  return renderExteriorSvg(castleState?.exterior || {}, config.exterior || {});
}
