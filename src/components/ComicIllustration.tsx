import React from 'react';
import type { OrigamiCharm } from '../data/charms';

interface SceneProps {
  sceneId: string;
  highlightCue?: boolean;
}

// Expressive custom SVG anime storybook scene illustrations for every quest scenario
export const ComicIllustration: React.FC<SceneProps> = ({ sceneId, highlightCue = false }) => {
  const renderSceneContent = () => {
    switch (sceneId) {
      case 'scene_rainy_door':
        return (
          <>
            <rect width="480" height="220" fill="#EDF3F4" />
            {/* Window with falling rain */}
            <rect x="28" y="24" width="128" height="128" rx="10" fill="#B5D4DA" stroke="#8C6D53" strokeWidth="6" />
            <line x1="92" y1="24" x2="92" y2="152" stroke="#8C6D53" strokeWidth="4" />
            <line x1="28" y1="88" x2="156" y2="88" stroke="#8C6D53" strokeWidth="4" />
            <g stroke="#5D92A8" strokeWidth="3" strokeLinecap="round">
              <line x1="52" y1="44" x2="46" y2="62" />
              <line x1="74" y1="54" x2="68" y2="72" />
              <line x1="120" y1="42" x2="114" y2="60" />
              <line x1="138" y1="100" x2="132" y2="118" />
              <line x1="58" y1="108" x2="52" y2="126" />
            </g>
            {/* Hallway wall & umbrella stand */}
            <rect x="0" y="168" width="480" height="52" fill="#E8D3B3" />
            <rect x="335" y="42" width="104" height="132" rx="6" fill="#C99B72" />
            <circle cx="422" cy="112" r="5" fill="#E7B24B" />
            {/* Highlighted Umbrella */}
            <g transform="translate(230, 92)">
              <path d="M0,45 Q30,-5 60,45 Z" fill="#2A8C82" opacity={highlightCue ? 1 : 0.9} />
              <line x1="30" y1="45" x2="30" y2="86" stroke="#7A5236" strokeWidth="5" strokeLinecap="round" />
              <path d="M30,86 Q30,96 20,96" fill="none" stroke="#7A5236" strokeWidth="5" strokeLinecap="round" />
              {highlightCue && (
                <circle cx="30" cy="40" r="46" fill="none" stroke="#E7B24B" strokeWidth="4" strokeDasharray="6 5" />
              )}
            </g>
            {/* Friendly Mom & Yumo silhouettes */}
            <circle cx="195" cy="96" r="22" fill="#FCE0C8" />
            <path d="M173,94 Q195,66 217,94" fill="#3B2F2B" />
            <path d="M172,168 Q195,120 218,168 Z" fill="#DF7A5E" />
          </>
        );

      case 'scene_metaphor_snail':
        return (
          <>
            <rect width="480" height="220" fill="#FAF0DA" />
            <rect x="0" y="168" width="480" height="52" fill="#CFE2C4" />
            {/* Clock showing morning rush */}
            <circle cx="72" cy="64" r="32" fill="#FFFDF8" stroke="#DF7A5E" strokeWidth="4" />
            <line x1="72" y1="64" x2="72" y2="44" stroke="#2C2825" strokeWidth="3" strokeLinecap="round" />
            <line x1="72" y1="64" x2="88" y2="64" stroke="#DF7A5E" strokeWidth="3" strokeLinecap="round" />
            {/* Cute Snail with tiny school backpack */}
            <g transform="translate(185, 86)">
              <ellipse cx="62" cy="68" rx="54" ry="18" fill="#F2C89B" />
              <circle cx="36" cy="36" r="34" fill="#E7B24B" stroke="#B67B28" strokeWidth="3" />
              <path d="M36,36 m-18,0 a18,18 0 1,0 36,0 a14,14 0 1,0 -28,0" fill="none" stroke="#9C651D" strokeWidth="3" />
              <rect x="18" y="18" width="24" height="28" rx="6" fill="#2A8C82" />
              <circle cx="102" cy="48" r="14" fill="#F2C89B" />
              <line x1="100" y1="36" x2="96" y2="20" stroke="#9C651D" strokeWidth="2.5" />
              <line x1="108" y1="36" x2="112" y2="20" stroke="#9C651D" strokeWidth="2.5" />
              <circle cx="96" cy="19" r="3.5" fill="#2C2825" />
              <circle cx="112" cy="19" r="3.5" fill="#2C2825" />
            </g>
            {/* Motion Zzz */}
            <text x="342" y="88" fill="#8B8076" fontFamily="Fredoka" fontSize="22" fontWeight="600">
              piano...
            </text>
          </>
        );

      case 'scene_metaphor_clouds':
        return (
          <>
            <rect width="480" height="220" fill="#DCEFF2" />
            <rect x="0" y="168" width="480" height="52" fill="#E9D5B7" />
            {/* Fluffy Clouds floating around thinking character */}
            <g fill="#FFFDF8" opacity="0.95">
              <ellipse cx="145" cy="70" rx="46" ry="24" />
              <ellipse cx="175" cy="64" rx="34" ry="22" />
              <ellipse cx="330" cy="62" rx="48" ry="24" />
              <ellipse cx="362" cy="72" rx="32" ry="18" />
            </g>
            {/* Dreamy character looking out window */}
            <circle cx="240" cy="108" r="28" fill="#FCE0C8" />
            <path d="M210,104 Q240,68 270,104" fill="#3D312B" />
            <circle cx="231" cy="108" r="3" fill="#2C2825" />
            <circle cx="249" cy="108" r="3" fill="#2C2825" />
            <path d="M216,168 Q240,132 264,168 Z" fill="#2A8C82" />
            {/* Little cloud halo */}
            <ellipse cx="212" cy="78" rx="22" ry="13" fill="#FFFDF8" stroke="#BDD6DB" strokeWidth="2" />
            <ellipse cx="268" cy="74" rx="24" ry="14" fill="#FFFDF8" stroke="#BDD6DB" strokeWidth="2" />
          </>
        );

      case 'scene_metaphor_ice':
        return (
          <>
            <rect width="480" height="220" fill="#E3F3F0" />
            <rect x="0" y="152" width="480" height="68" fill="#77CAC2" />
            <path d="M0,174 Q90,164 180,174 T360,174 T480,174" fill="none" stroke="#DDF7F4" strokeWidth="3" />
            {/* Ice cube smiling & melting into warm conversation sparkles */}
            <g transform="translate(175, 48)">
              <rect x="0" y="0" width="84" height="84" rx="14" fill="#CBEAF7" stroke="#62B3D1" strokeWidth="4" />
              <polygon points="10,12 36,12 10,38" fill="#FFFFFF" opacity="0.7" />
              <path d="M40,0 L46,26 L36,46 L48,84" fill="none" stroke="#FFFDF8" strokeWidth="4" strokeLinecap="round" />
            </g>
            <circle cx="318" cy="88" r="20" fill="#FFE6A3" />
            <path d="M306,88 Q318,98 330,88" fill="none" stroke="#2C2825" strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 'scene_school_stairs':
        return (
          <>
            <rect width="480" height="220" fill="#FAF0DE" />
            {/* Staircase steps */}
            <polygon points="40,220 40,175 110,175 110,140 185,140 185,105 260,105 260,220" fill="#DFC39D" />
            {/* Two colorful boxes held */}
            <rect x="275" y="84" width="64" height="44" rx="6" fill="#E7B24B" stroke="#B68021" strokeWidth="2" />
            <rect x="282" y="42" width="54" height="40" rx="6" fill="#DF7A5E" stroke="#B8563C" strokeWidth="2" />
            <circle cx="355" cy="82" r="22" fill="#FCE0C8" />
            <path d="M333,78 Q355,48 377,78" fill="#634532" />
            <path d="M332,168 Q355,105 378,168 Z" fill="#2A8C82" />
          </>
        );

      case 'scene_swim_pool':
        return (
          <>
            <rect width="480" height="220" fill="#DDF0F2" />
            <rect x="0" y="96" width="480" height="124" fill="#5CC2BA" />
            <line x1="0" y1="138" x2="480" y2="138" stroke="#FFFDF8" strokeWidth="4" strokeDasharray="16 10" />
            <line x1="0" y1="180" x2="480" y2="180" stroke="#DF7A5E" strokeWidth="4" strokeDasharray="16 10" />
            {/* Swimmer with colorful cap */}
            <circle cx="170" cy="114" r="16" fill="#DF7A5E" />
            <ellipse cx="130" cy="118" rx="34" ry="10" fill="#FCE0C8" />
            <path d="M185,112 Q210,102 232,114" fill="none" stroke="#E0FAF7" strokeWidth="4" strokeLinecap="round" />
            <rect x="340" y="28" width="94" height="36" rx="18" fill="#FFFDF8" stroke="#2A8C82" strokeWidth="2" />
            <text x="387" y="52" textAnchor="middle" fill="#2A8C82" fontFamily="Fredoka" fontSize="18" fontWeight="600">
              25 m
            </text>
          </>
        );

      case 'scene_park_picnic':
        return (
          <>
            <rect width="480" height="220" fill="#E3F2EE" />
            <path d="M0,145 Q180,120 340,142 T480,136 L480,220 L0,220 Z" fill="#88BE8E" />
            <circle cx="88" cy="96" r="56" fill="#639E6B" />
            <rect x="81" y="128" width="14" height="44" fill="#7D563B" />
            {/* Picnic blanket */}
            <polygon points="180,192 340,192 318,156 202,156" fill="#FCECE7" stroke="#DF7A5E" strokeWidth="3" />
            <rect x="236" y="160" width="44" height="24" rx="3" fill="#FFFDF8" stroke="#C9BCA8" strokeWidth="2" />
            {/* Floating gold star */}
            <polygon points="376,68 383,84 400,87 386,98 390,114 376,105 362,114 366,98 352,87 369,84" fill="#E7B24B" />
          </>
        );

      case 'scene_origami_crane':
      case 'scene_origami_table':
      case 'scene_artist_tools':
        return (
          <>
            <rect width="480" height="220" fill="#FAF1DF" />
            <rect x="0" y="152" width="480" height="68" fill="#E3BE94" />
            {/* Origami crane & paper squares */}
            <rect x="74" y="138" width="58" height="36" rx="4" transform="rotate(-12 74 138)" fill="#A6DDD7" />
            <rect x="108" y="144" width="58" height="36" rx="4" transform="rotate(6 108 144)" fill="#F9CEBE" />
            <g transform="translate(215, 58)">
              <polygon points="0,48 48,12 82,48 40,64" fill="#FFFDF8" />
              <polygon points="48,12 82,48 56,82 40,64" fill="#EAD6BD" />
              <polygon points="82,48 112,20 96,50" fill="#FFFDF8" />
              <polygon points="0,48 -24,24 -10,56" fill="#2A8C82" />
            </g>
            {/* Paintbrush jar */}
            <rect x="368" y="102" width="42" height="58" rx="8" fill="#FFFDF8" stroke="#2A8C82" strokeWidth="3" />
            <line x1="382" y1="102" x2="374" y2="54" stroke="#DF7A5E" strokeWidth="5" strokeLinecap="round" />
            <line x1="396" y1="102" x2="404" y2="50" stroke="#2A8C82" strokeWidth="5" strokeLinecap="round" />
          </>
        );

      case 'scene_lighthouse_bay':
        return (
          <>
            <rect width="480" height="220" fill="#D5ECEF" />
            <rect x="0" y="146" width="480" height="74" fill="#5DBAB2" />
            <polygon points="150,76 480,18 480,145" fill="#FFF2AE" opacity="0.55" />
            <polygon points="108,165 162,165 152,78 118,78" fill="#FFFDF8" />
            <polygon points="113,134 157,134 155,112 115,112" fill="#DF7A5E" />
            <rect x="118" y="56" width="34" height="22" fill="#FFE68C" />
            <polygon points="112,58 135,34 158,58" fill="#2A8C82" />
            {/* Paper boat */}
            <g transform="translate(290, 146)">
              <polygon points="0,16 68,16 56,30 12,30" fill="#FFFDF8" />
              <polygon points="16,16 34,-14 54,16" fill="#DF7A5E" />
            </g>
          </>
        );

      case 'scene_antologia_book':
        return (
          <>
            <rect width="480" height="220" fill="#FFF0F4" />
            <circle cx="96" cy="54" r="36" fill="#FFE0EA" />
            <circle cx="402" cy="48" r="24" fill="#FFF2B2" />
            <rect x="0" y="164" width="480" height="56" fill="#F4C7D4" />
            {/* Open Magic Pop-up Storybook */}
            <polygon points="105,172 240,152 240,68 120,86" fill="#FFFDF9" stroke="#E11D48" strokeWidth="3" />
            <polygon points="375,172 240,152 240,68 360,86" fill="#FFF9FC" stroke="#E11D48" strokeWidth="3" />
            <line x1="240" y1="68" x2="240" y2="152" stroke="#E11D48" strokeWidth="3" />
            {/* Lines & Quill */}
            <line x1="142" y1="104" x2="218" y2="96" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            <line x1="142" y1="122" x2="218" y2="114" stroke="#FB7185" strokeWidth="3" strokeLinecap="round" />
            <line x1="262" y1="96" x2="338" y2="104" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            <polygon points="295,90 342,32 325,84" fill="#FBBF24" />
            <circle cx="178" cy="144" r="14" fill="#2A8C82" />
            <circle cx="302" cy="144" r="14" fill="#F59E0B" />
          </>
        );

      case 'scene_epica_ship':
        return (
          <>
            <rect width="480" height="220" fill="#DBEAFE" />
            <circle cx="395" cy="52" r="30" fill="#FDE047" />
            {/* Aegean Waves */}
            <rect x="0" y="148" width="480" height="72" fill="#2563EB" />
            <path d="M0,150 Q60,136 120,150 T240,150 T360,150 T480,150" fill="none" stroke="#93C5FD" strokeWidth="4" />
            {/* Trireme Hull & Stripy Sail */}
            <polygon points="118,148 358,148 326,178 150,178" fill="#B45309" />
            <rect x="234" y="42" width="8" height="106" fill="#78350F" />
            <path d="M168,54 Q238,44 308,54 L298,128 Q238,118 178,128 Z" fill="#FFFDF8" stroke="#DC2626" strokeWidth="4" />
            <polygon points="196,62 280,62 276,80 200,80" fill="#EF4444" />
            <polygon points="238,24 276,36 238,46" fill="#F59E0B" />
          </>
        );

      case 'scene_storia_castle':
        return (
          <>
            <rect width="480" height="220" fill="#EDE9FE" />
            <circle cx="92" cy="56" r="28" fill="#FDE68A" />
            <rect x="0" y="162" width="480" height="58" fill="#86EFAC" />
            {/* Feudal Castle Silhouette */}
            <rect x="135" y="76" width="52" height="90" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="3" />
            <rect x="293" y="76" width="52" height="90" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="3" />
            <rect x="187" y="96" width="106" height="70" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="3" />
            <polygon points="128,76 161,38 194,76" fill="#7C3AED" />
            <polygon points="286,76 319,38 352,76" fill="#7C3AED" />
            <path d="M218,166 L218,126 A22,22 0 0,1 262,126 L262,166 Z" fill="#78350F" />
            <polygon points="161,20 190,28 161,36" fill="#F59E0B" />
            <polygon points="319,20 348,28 319,36" fill="#F59E0B" />
          </>
        );

      case 'scene_scienze_lab':
        return (
          <>
            <rect width="480" height="220" fill="#E6FAF2" />
            <circle cx="240" cy="110" r="88" fill="#A7F3D0" opacity="0.45" />
            <rect x="0" y="166" width="480" height="54" fill="#A7F3D0" />
            {/* Lab Bench, Flask, Cell & Thermometer */}
            <rect x="110" y="148" width="260" height="22" rx="8" fill="#D97706" />
            {/* Erlenmeyer Flask */}
            <polygon points="174,80 192,80 214,144 152,144" fill="#E0F2FE" stroke="#059669" strokeWidth="3" />
            <polygon points="162,122 204,122 214,144 152,144" fill="#34D399" />
            <circle cx="176" cy="64" r="7" fill="#6EE7B7" />
            <circle cx="194" cy="52" r="5" fill="#34D399" />
            {/* Plant/Animal Cell Magnifier */}
            <circle cx="298" cy="98" r="40" fill="#FFFDF8" stroke="#059669" strokeWidth="4" />
            <circle cx="298" cy="98" r="14" fill="#8B5CF6" />
            <circle cx="278" cy="84" r="6" fill="#10B981" />
            <circle cx="318" cy="112" r="6" fill="#F59E0B" />
          </>
        );

      case 'scene_treehole_lantern':
      case 'scene_dance_stage':
      default:
        return (
          <>
            <rect width="480" height="220" fill="#F8EBD6" />
            <circle cx="240" cy="110" r="95" fill="#FFE8A3" opacity="0.45" />
            {/* Warm cozy classroom / treehouse glow */}
            <rect x="0" y="168" width="480" height="52" fill="#DFBF97" />
            <path d="M55,34 Q240,86 425,34" fill="none" stroke="#8C6447" strokeWidth="3" />
            <circle cx="145" cy="54" r="14" fill="#FFD469" />
            <circle cx="240" cy="64" r="16" fill="#FFAB86" />
            <circle cx="335" cy="54" r="14" fill="#FFD469" />
            {/* Desk / stage characters */}
            <circle cx="176" cy="118" r="22" fill="#FCE0C8" />
            <path d="M154,114 Q176,84 198,114" fill="#3B2F2B" />
            <path d="M154,168 Q176,136 198,168 Z" fill="#2A8C82" />
            <circle cx="304" cy="118" r="22" fill="#FCE0C8" />
            <path d="M282,114 Q304,84 326,114" fill="#7D5238" />
            <path d="M282,168 Q304,136 326,168 Z" fill="#DF7A5E" />
          </>
        );
    }
  };

  return (
    <div
      style={{
        borderRadius: '22px',
        overflow: 'hidden',
        border: '4px solid #ffffff',
        boxShadow: highlightCue
          ? '0 0 0 4px #fbbf24, 0 8px 0 rgba(217, 119, 6, 0.28), 0 14px 28px rgba(18, 62, 102, 0.18)'
          : '0 6px 0 rgba(28, 114, 184, 0.2), 0 12px 24px rgba(18, 62, 102, 0.14)',
        maxWidth: '480px',
        width: '100%',
        margin: '0 auto',
        transition: 'box-shadow 0.25s ease',
      }}
    >
      <svg
        viewBox="0 0 480 220"
        width="100%"
        style={{ display: 'block', height: 'auto' }}
        role="img"
        aria-label={sceneId}
      >
        {renderSceneContent()}
      </svg>
    </div>
  );
};

interface CharmSvgProps {
  charm: OrigamiCharm;
  size?: number;
}

export const CharmSvg: React.FC<CharmSvgProps> = ({ charm, size = 48 }) => {
  const renderShape = () => {
    switch (charm.shape) {
      case 'crane':
      case 'swan':
      case 'bird':
        return (
          <g>
            <polygon points="10,36 32,12 50,36 28,44" fill={charm.color} stroke={charm.accent} strokeWidth="2" />
            <polygon points="32,12 50,36 36,54 28,44" fill={charm.accent} opacity="0.35" />
            <polygon points="50,36 60,22 54,38" fill={charm.accent} />
          </g>
        );
      case 'fox':
      case 'cat':
      case 'rabbit':
        return (
          <g>
            <polygon points="18,34 15,12 30,24" fill={charm.color} />
            <polygon points="46,34 49,12 34,24" fill={charm.color} />
            <polygon points="16,32 32,20 48,32 42,50 32,54 22,50" fill={charm.color} stroke={charm.accent} strokeWidth="2" />
            <circle cx="27" cy="36" r="2.2" fill="#2C2825" />
            <circle cx="37" cy="36" r="2.2" fill="#2C2825" />
          </g>
        );
      case 'boat':
        return (
          <g>
            <polygon points="10,40 54,40 46,52 18,52" fill={charm.color} />
            <polygon points="20,40 32,14 44,40" fill={charm.accent} stroke={charm.color} strokeWidth="2" />
          </g>
        );
      case 'star':
      case 'sun':
      case 'crown':
        return (
          <polygon
            points="32,8 38,24 56,24 42,34 47,52 32,42 17,52 22,34 8,24 26,24"
            fill={charm.color}
            stroke={charm.accent}
            strokeWidth="2"
          />
        );
      case 'lotus':
      case 'tulip':
        return (
          <g>
            <polygon points="32,14 44,38 32,50 20,38" fill={charm.color} />
            <polygon points="14,26 30,38 24,50 12,40" fill={charm.accent} stroke={charm.color} strokeWidth="1.5" />
            <polygon points="50,26 34,38 40,50 52,40" fill={charm.accent} stroke={charm.color} strokeWidth="1.5" />
          </g>
        );
      case 'lantern':
      case 'balloon':
        return (
          <g>
            <ellipse cx="32" cy="30" rx="16" ry="18" fill={charm.color} stroke={charm.accent} strokeWidth="2.5" />
            <rect x="26" y="49" width="12" height="5" rx="2" fill={charm.accent} />
          </g>
        );
      case 'moon':
        return (
          <path
            d="M38,14 A18,18 0 1,0 48,46 A14,14 0 1,1 38,14 Z"
            fill={charm.color}
            stroke={charm.accent}
            strokeWidth="2"
          />
        );
      case 'heart':
        return (
          <path
            d="M32,52 L14,34 A10,10 0 0,1 32,22 A10,10 0 0,1 50,34 Z"
            fill={charm.color}
            stroke={charm.accent}
            strokeWidth="2"
          />
        );
      default:
        return (
          <g>
            <polygon points="32,10 52,32 32,54 12,32" fill={charm.color} stroke={charm.accent} strokeWidth="2.5" />
            <polygon points="32,10 52,32 32,32" fill={charm.accent} opacity="0.35" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={charm.nameIt}
      style={{ filter: 'drop-shadow(0 3px 5px rgba(82,62,41,0.16))' }}
    >
      {renderShape()}
    </svg>
  );
};
