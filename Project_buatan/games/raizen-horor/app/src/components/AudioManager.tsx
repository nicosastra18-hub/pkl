import { useEffect, useRef } from 'react';
import type { GameState } from '@/types/game';

interface AudioManagerProps {
  enabled: boolean;
  gameState: GameState;
}

export function AudioManager({ enabled, gameState }: AudioManagerProps) {
  const ambienceRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const thunderRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio elements
  useEffect(() => {
    ambienceRef.current = new Audio('/assets/horror_ambience.mp3');
    ambienceRef.current.loop = true;
    ambienceRef.current.volume = 0.3;

    musicRef.current = new Audio('/assets/trailer_music.mp3');
    musicRef.current.loop = true;
    musicRef.current.volume = 0.2;

    thunderRef.current = new Audio('/assets/thunder_sound.mp3');
    thunderRef.current.volume = 0.4;

    return () => {
      ambienceRef.current?.pause();
      musicRef.current?.pause();
      thunderRef.current?.pause();
    };
  }, []);

  // Handle game state changes
  useEffect(() => {
    if (!enabled) {
      ambienceRef.current?.pause();
      musicRef.current?.pause();
      return;
    }

    const playAudio = async () => {
      try {
        if (gameState === 'menu' || gameState === 'difficulty' || gameState === 'map' || gameState === 'mapselect') {
          // Menu music
          if (musicRef.current && musicRef.current.paused) {
            musicRef.current.play().catch(() => {});
          }
          ambienceRef.current?.pause();
        } else if (gameState === 'playing') {
          // Game ambience
          if (ambienceRef.current && ambienceRef.current.paused) {
            ambienceRef.current.play().catch(() => {});
          }
          musicRef.current?.pause();
        } else {
          // Other states - stop all
          ambienceRef.current?.pause();
          musicRef.current?.pause();
        }
      } catch (error) {
        // Audio play failed (browser policy)
      }
    };

    playAudio();
  }, [gameState, enabled]);

  // Play thunder effect randomly during gameplay
  useEffect(() => {
    if (!enabled || gameState !== 'playing') return;

    const thunderInterval = setInterval(() => {
      if (Math.random() > 0.7 && thunderRef.current) {
        thunderRef.current.currentTime = 0;
        thunderRef.current.play().catch(() => {});
      }
    }, 15000);

    return () => clearInterval(thunderInterval);
  }, [gameState, enabled]);

  return null; // This is a logic-only component
}
