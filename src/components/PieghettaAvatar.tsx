import React from 'react';

export type CompanionMood =
  | 'idle'
  | 'happy'
  | 'thinking'
  | 'encouraging'
  | 'celebrating'
  | 'listening';

interface PieghettaAvatarProps {
  mood?: CompanionMood;
  size?: number;
}

export const PieghettaAvatar: React.FC<PieghettaAvatarProps> = ({
  mood = 'idle',
  size = 58,
}) => {
  const isHappy = mood === 'happy' || mood === 'celebrating';
  const isThinking = mood === 'thinking';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Gufo Wonder"
      style={{
        flexShrink: 0,
        filter: 'drop-shadow(0 4px 8px rgba(32,72,110,0.18))',
        animation: mood === 'celebrating' ? 'gentleFloat 1.8s ease-in-out infinite' : undefined,
      }}
    >
      {/* Cerulean Wonder medallion backdrop with gold & white rim */}
      <circle cx="60" cy="60" r="56" fill="#DDF4FF" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="60" cy="60" r="54" fill="none" stroke="#F6B93B" strokeWidth="2.5" />

      {/* Plump body & scalloped cream belly */}
      <ellipse cx="60" cy="92" rx="28" ry="20" fill="#9E5E34" />
      <ellipse cx="60" cy="95" rx="18" ry="14" fill="#FFF3DA" />

      {/* Turquoise Wonder adventure neckerchief */}
      <path d="M33,76 Q60,89 87,76 L79,90 Q60,96 41,90 Z" fill="#17B5CF" stroke="#11839C" strokeWidth="1.8" />
      <path d="M81,82 Q96,80 99,87 Q90,92 80,88 Z" fill="#23CBE4" stroke="#11839C" strokeWidth="1.4" />

      {/* Owl ear tufts */}
      <path d="M27,46 L18,27 L41,37 Z" fill="#8C5028" />
      <path d="M93,46 L102,27 L79,37 Z" fill="#8C5028" />

      {/* Owl head base */}
      <ellipse cx="60" cy="59" rx="34" ry="27" fill="#A9683C" />
      {/* Warm cream heart-shaped facial disc */}
      <path
        d="M32,57 C32,42 46,40 59,49 C74,40 88,42 88,57 C88,73 74,80 60,81 C46,80 32,73 32,57 Z"
        fill="#FFF7E4"
      />

      {/* Jaunty Mario-Wonder crimson explorer cap with golden star emblem */}
      <path d="M31,37 C34,18 84,16 89,37 Z" fill="#E63935" stroke="#9C1D1B" strokeWidth="2" />
      <path d="M27,37 Q60,29 93,37 Q60,44 27,37 Z" fill="#CC2925" stroke="#9C1D1B" strokeWidth="1.8" />
      <path
        d="M60,18 L63,25 L70,25.5 L64.5,30 L66.5,37 L60,33 L53.5,37 L55.5,30 L50,25.5 L57,25 Z"
        fill="#FFD426"
        stroke="#B8740A"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Rosy Wonder cheeks */}
      <ellipse cx="40" cy="66" rx="5.5" ry="3.2" fill="#FF8E7F" opacity="0.58" />
      <ellipse cx="80" cy="66" rx="5.5" ry="3.2" fill="#FF8E7F" opacity="0.58" />

      {/* Expressive glossy owl eyes */}
      {isHappy ? (
        <>
          <path d="M40,59 Q47,51 54,59" fill="none" stroke="#2B1F1B" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M66,59 Q73,51 80,59" fill="none" stroke="#2B1F1B" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="47" cy="58" r="8.2" fill="#FFFFFF" stroke="#6E4124" strokeWidth="1.6" />
          <circle cx="73" cy="58" r="8.2" fill="#FFFFFF" stroke="#6E4124" strokeWidth="1.6" />
          <circle cx="47.5" cy="58" r="5" fill="#2B1F1B" />
          <circle cx="73.5" cy="58" r="5" fill="#2B1F1B" />
          <circle cx="45.6" cy="55.6" r="2" fill="#FFFFFF" />
          <circle cx="71.6" cy="55.6" r="2" fill="#FFFFFF" />
          {mood === 'listening' && (
            <>
              <circle cx="49.5" cy="60" r="1" fill="#FFD426" />
              <circle cx="75.5" cy="60" r="1" fill="#FFD426" />
            </>
          )}
        </>
      )}

      {/* Brows */}
      <path
        d={isThinking ? 'M39,47 Q46,42 54,48' : 'M40,48 Q47,45 53,48'}
        fill="none"
        stroke="#6E4124"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={isThinking ? 'M66,50 Q73,45 81,43' : 'M67,48 Q73,45 80,48'}
        fill="none"
        stroke="#6E4124"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Golden beak */}
      <polygon points="55,61 65,61 60,69" fill="#FFAE26" stroke="#B66B0B" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M55,70 Q60,75 65,70" fill="none" stroke="#6E4124" strokeWidth="2.1" strokeLinecap="round" />

      {/* Celebratory Wonder Star Sparkles */}
      {mood === 'celebrating' && (
        <>
          <path d="M18,22 L21,28 L27,31 L21,34 L18,40 L15,34 L9,31 L15,28 Z" fill="#FFD426" />
          <path d="M102,18 L104,22 L108,24 L104,26 L102,30 L100,26 L96,24 L100,22 Z" fill="#00D9FF" />
        </>
      )}
    </svg>
  );
};
