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
      aria-label="Pieghetta"
      style={{
        flexShrink: 0,
        filter: 'drop-shadow(0 4px 8px rgba(82,62,41,0.12))',
        animation: mood === 'celebrating' ? 'gentleFloat 1.8s ease-in-out infinite' : undefined,
      }}
    >
      <circle cx="60" cy="60" r="56" fill="#FAF2E4" stroke="#E8D8BF" strokeWidth="2" />
      {/* Tail tip */}
      <polygon points="82,88 106,74 100,96 84,100" fill="#E38264" />
      <polygon points="106,74 96,82 100,96" fill="#FFFDF8" />
      {/* Cloak & Teal Scarf */}
      <polygon points="40,80 80,80 86,108 34,108" fill="#FFFDF8" />
      <polygon points="39,77 81,77 77,89 43,89" fill="#2A8C82" />
      <polygon points="65,86 76,85 81,103 69,101" fill="#2E968B" />
      <polygon points="60,80 63,84 60,88 57,84" fill="#F5C34F" />
      {/* Folded Ears */}
      <polygon points="34,54 28,16 54,36" fill="#E38264" />
      <polygon points="36,48 32,24 49,38" fill="#FAD2C2" />
      <polygon points="86,54 92,16 66,36" fill="#E38264" />
      <polygon points="84,48 88,24 71,38" fill="#FAD2C2" />
      {/* Face */}
      <polygon points="31,54 44,33 60,30 76,33 89,54 82,74 60,81 38,74" fill="#FFFBF4" />
      <polygon points="44,33 60,30 76,33 67,43 60,40 53,43" fill="#EA8C6F" />
      {/* Cheeks */}
      <ellipse cx="42" cy="64" rx="5.5" ry="3.2" fill="#F4A591" opacity="0.55" />
      <ellipse cx="78" cy="64" rx="5.5" ry="3.2" fill="#F4A591" opacity="0.55" />
      {/* Eyes */}
      {isHappy ? (
        <>
          <path d="M43,57 Q48,51 53,57" fill="none" stroke="#2C2523" strokeWidth="3" strokeLinecap="round" />
          <path d="M67,57 Q72,51 77,57" fill="none" stroke="#2C2523" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="48" cy="56" rx="4.2" ry="5.2" fill="#2C2523" />
          <circle cx="46.8" cy="54" r="1.5" fill="#fff" />
          <ellipse cx="72" cy="56" rx="4.2" ry="5.2" fill="#2C2523" />
          <circle cx="70.8" cy="54" r="1.5" fill="#fff" />
        </>
      )}
      {/* Brows */}
      <path
        d={isThinking ? 'M43,47 Q48,44 53,48' : 'M43,48 Q48,46 52,48'}
        fill="none"
        stroke="#8C5E48"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d={isThinking ? 'M67,49 Q72,46 77,45' : 'M68,48 Q72,46 77,48'}
        fill="none"
        stroke="#8C5E48"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Nose & Smile */}
      <polygon points="58,64 62,64 60,67" fill="#3B2E2A" />
      <path
        d={
          mood === 'listening'
            ? 'M56,71 Q60,74 64,71'
            : 'M55,70 Q57.5,73 60,70 Q62.5,73 65,70'
        }
        fill="none"
        stroke="#5E463B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {mood === 'celebrating' && (
        <path
          d="M20,24 L23,30 L29,33 L23,36 L20,42 L17,36 L11,33 L17,30 Z"
          fill="#E7B24B"
        />
      )}
    </svg>
  );
};
