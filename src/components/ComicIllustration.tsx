import React from 'react';
import type { OrigamiCharm } from '../data/charms';

import type { SchoolSubject } from '../types/curriculum';
import { getSubjectMeta } from '../utils/subjectEmblems';

interface QuestEmblemBadgeProps {
  sceneId: string;
  schoolSubject?: SchoolSubject;
  variant?: 'floating' | 'compact';
  highlightCue?: boolean;
  className?: string;
}

export const QuestEmblemBadge: React.FC<QuestEmblemBadgeProps> = ({
  sceneId,
  schoolSubject,
  variant = 'floating',
  highlightCue = false,
  className = '',
}) => {
  const meta = getSubjectMeta(schoolSubject, sceneId);
  return (
    <div
      className={`quest-emblem quest-emblem--${variant} ${highlightCue ? 'quest-emblem--glow' : ''} ${className}`}
      aria-label={`${meta.labelIt} · ${meta.labelZh}`}
    >
      <img
        src={meta.src}
        alt={meta.labelIt}
        className="quest-emblem__img"
        draggable={false}
      />
    </div>
  );
};

interface SceneProps {
  sceneId: string;
  schoolSubject?: SchoolSubject;
  highlightCue?: boolean;
}

// Upgraded 3D clay emblem renderer matching the Super Mario Bros. Wonder roadmap
export const ComicIllustration: React.FC<SceneProps> = ({
  sceneId,
  schoolSubject,
  highlightCue = false,
}) => (
  <QuestEmblemBadge
    sceneId={sceneId}
    schoolSubject={schoolSubject}
    variant="floating"
    highlightCue={highlightCue}
  />
);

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
