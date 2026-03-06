import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Heart, 
  Brain, 
  Key, 
  Clock, 
  Flashlight, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import type { Difficulty, MapType, Room } from '@/types/game';

interface GameScreenProps {
  difficulty: Difficulty;
  mapType: MapType;
  rooms: Room[];
  onGameOver: () => void;
  onVictory: () => void;
  onQuit: () => void;
}

const difficultySettings = {
  easy: { ghostSpeed: 8000, damage: 10, timeLimit: 600, sanityDrain: 0.5 },
  normal: { ghostSpeed: 5000, damage: 20, timeLimit: 480, sanityDrain: 1 },
  hard: { ghostSpeed: 3000, damage: 30, timeLimit: 300, sanityDrain: 2 },
};

export function GameScreen({ 
  difficulty, 
  rooms, 
  onGameOver, 
  onVictory, 
  onQuit 
}: GameScreenProps) {
  const settings = difficultySettings[difficulty];
  
  // Game state
  const [currentRoomIndex, setCurrentRoomIndex] = useState(0);
  const [health, setHealth] = useState(100);
  const [sanity, setSanity] = useState(100);
  const [keysFound, setKeysFound] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(settings.timeLimit);
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [flashlightBattery, setFlashlightBattery] = useState(100);
  const [ghostVisible, setGhostVisible] = useState(false);
  const [ghostPosition, setGhostPosition] = useState({ x: 50, y: 50 });
  const [gameMessage, setGameMessage] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const ghostTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentRoom = rooms[currentRoomIndex];

  // Mouse tracking for flashlight
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (gameAreaRef.current) {
        const rect = gameAreaRef.current.getBoundingClientRect();
        setMousePosition({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Game timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          onGameOver();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onGameOver]);

  // Sanity drain
  useEffect(() => {
    const drain = setInterval(() => {
      setSanity(prev => {
        const newSanity = Math.max(0, prev - settings.sanityDrain);
        if (newSanity <= 0) {
          onGameOver();
        }
        return newSanity;
      });
    }, 1000);

    return () => clearInterval(drain);
  }, [settings.sanityDrain, onGameOver]);

  // Flashlight battery drain
  useEffect(() => {
    if (!flashlightOn) return;
    
    const drain = setInterval(() => {
      setFlashlightBattery(prev => {
        if (prev <= 0.5) {
          setFlashlightOn(false);
          return 0;
        }
        return prev - 0.5;
      });
    }, 1000);

    return () => clearInterval(drain);
  }, [flashlightOn]);

  // Ghost AI
  useEffect(() => {
    const spawnGhost = () => {
      if (currentRoom.hasGhost && Math.random() > 0.3) {
        setGhostVisible(true);
        setGhostPosition({
          x: 20 + Math.random() * 60,
          y: 30 + Math.random() * 40,
        });
        
        // Play ghost sound effect
        const audio = new Audio('/assets/whisper_voice.mp3');
        audio.volume = 0.3;
        audio.play().catch(() => {});

        // Hide ghost after some time
        setTimeout(() => {
          setGhostVisible(false);
        }, 3000);

        // Damage if flashlight is off
        if (!flashlightOn) {
          setHealth(prev => {
            const newHealth = Math.max(0, prev - settings.damage);
            if (newHealth <= 0) {
              onGameOver();
            }
            return newHealth;
          });
          setSanity(prev => Math.max(0, prev - 15));
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
          showMessage('Hantu menyerang! Senter mati!');
        } else {
          setSanity(prev => Math.max(0, prev - 5));
          showMessage('Hantu muncul! Nyalakan senter!');
        }
      }
    };

    ghostTimerRef.current = setInterval(spawnGhost, settings.ghostSpeed);

    return () => {
      if (ghostTimerRef.current) {
        clearInterval(ghostTimerRef.current);
      }
    };
  }, [currentRoom, flashlightOn, settings, onGameOver]);

  const showMessage = useCallback((msg: string) => {
    setGameMessage(msg);
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = setTimeout(() => {
      setGameMessage('');
    }, 3000);
  }, []);

  const toggleFlashlight = useCallback(() => {
    if (flashlightBattery > 0) {
      setFlashlightOn(prev => !prev);
    } else {
      showMessage('Baterai senter habis!');
    }
  }, [flashlightBattery, showMessage]);

  const moveRoom = useCallback((direction: 'prev' | 'next') => {
    const newIndex = direction === 'next' 
      ? Math.min(rooms.length - 1, currentRoomIndex + 1)
      : Math.max(0, currentRoomIndex - 1);
    
    if (newIndex !== currentRoomIndex) {
      setCurrentRoomIndex(newIndex);
      setGhostVisible(false);
      
      // Check for key
      const room = rooms[newIndex];
      if (room.hasKey && keysFound === 0) {
        setKeysFound(1);
        showMessage('Kunci ditemukan!');
        // Play key sound
        const audio = new Audio('/assets/horror_ambience.mp3');
        audio.volume = 0.2;
        audio.play().catch(() => {});
      }
      
      // Check if exit
      if (room.isExit) {
        if (keysFound > 0) {
          onVictory();
        } else {
          setShowExitPrompt(true);
          showMessage('Pintu terkunci! Cari kuncinya!');
        }
      }
    }
  }, [currentRoomIndex, rooms, keysFound, onVictory, showMessage]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Game Area */}
      <div 
        ref={gameAreaRef}
        className={`relative w-full h-screen ${isShaking ? 'shake-effect' : ''}`}
      >
        {/* Room Background */}
        <div 
          className="absolute inset-0 bg-cover bg-center transition-all duration-500"
          style={{ backgroundImage: `url(${currentRoom.image})` }}
        />

        {/* Darkness overlay */}
        <div 
          className={`absolute inset-0 transition-all duration-300 ${
            flashlightOn ? 'bg-black/40' : 'bg-black/85'
          }`}
        />

        {/* Flashlight effect */}
        {flashlightOn && (
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle 300px at ${mousePosition.x}% ${mousePosition.y}%, transparent 0%, rgba(0,0,0,0.7) 100%)`,
            }}
          />
        )}

        {/* Ghost */}
        {ghostVisible && (
          <div 
            className="absolute ghost-appear pointer-events-none"
            style={{
              left: `${ghostPosition.x}%`,
              top: `${ghostPosition.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img 
              src="/assets/ghostly_figure.png" 
              alt="Ghost"
              className="w-48 h-72 object-contain opacity-80"
              style={{ filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.3))' }}
            />
          </div>
        )}

        {/* HUD */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Top Bar */}
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent">
            {/* Health & Sanity */}
            <div className="flex flex-col gap-2 w-48">
              <div className="flex items-center gap-2">
                <Heart className={`w-5 h-5 ${health > 30 ? 'text-red-500' : 'text-red-600 animate-pulse'}`} />
                <Progress value={health} className="h-2 flex-1" />
                <span className="text-xs text-white w-8">{health}%</span>
              </div>
              <div className="flex items-center gap-2">
                <Brain className={`w-5 h-5 ${sanity > 30 ? 'text-purple-500' : 'text-purple-600 animate-pulse'}`} />
                <Progress value={sanity} className="h-2 flex-1" />
                <span className="text-xs text-white w-8">{sanity}%</span>
              </div>
            </div>

            {/* Timer */}
            <div className="flex items-center gap-2 bg-black/50 px-4 py-2 rounded-lg border border-red-900/30">
              <Clock className={`w-5 h-5 ${timeRemaining < 60 ? 'text-red-500 animate-pulse' : 'text-yellow-500'}`} />
              <span className={`text-xl font-mono font-bold ${timeRemaining < 60 ? 'text-red-500' : 'text-white'}`}>
                {formatTime(timeRemaining)}
              </span>
            </div>

            {/* Keys & Battery */}
            <div className="flex flex-col gap-2 items-end">
              <div className="flex items-center gap-2 bg-black/50 px-3 py-1 rounded-lg border border-yellow-900/30">
                <Key className="w-4 h-4 text-yellow-500" />
                <span className="text-sm text-white">{keysFound}/1</span>
              </div>
              <div className="flex items-center gap-2">
                <Flashlight className={`w-4 h-4 ${flashlightBattery > 20 ? 'text-green-500' : 'text-red-500 animate-pulse'}`} />
                <div className="w-20 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-300 ${
                      flashlightBattery > 30 ? 'bg-green-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${flashlightBattery}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Room Info */}
          <div className="absolute top-24 left-4 bg-black/60 px-4 py-2 rounded-lg border border-red-900/30">
            <h2 className="text-lg font-bold text-white">{currentRoom.name}</h2>
            <p className="text-sm text-gray-400">{currentRoom.description}</p>
          </div>

          {/* Navigation Controls */}
          <div className="absolute bottom-32 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-auto">
            <button
              onClick={() => moveRoom('prev')}
              disabled={currentRoomIndex === 0}
              className="p-4 bg-black/60 border border-red-900/50 rounded-lg hover:bg-red-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-8 h-8 text-red-500" />
            </button>
            <button
              onClick={() => moveRoom('next')}
              disabled={currentRoomIndex === rooms.length - 1}
              className="p-4 bg-black/60 border border-red-900/50 rounded-lg hover:bg-red-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="w-8 h-8 text-red-500" />
            </button>
          </div>

          {/* Flashlight Toggle */}
          <button
            onClick={toggleFlashlight}
            className={`absolute bottom-32 right-8 p-4 rounded-lg border transition-all pointer-events-auto ${
              flashlightOn 
                ? 'bg-yellow-900/50 border-yellow-600/50' 
                : 'bg-black/60 border-red-900/50'
            }`}
          >
            <Flashlight className={`w-8 h-8 ${flashlightOn ? 'text-yellow-400' : 'text-gray-500'}`} />
          </button>

          {/* Quit Button */}
          <button
            onClick={onQuit}
            className="absolute bottom-32 left-8 p-4 bg-black/60 border border-red-900/50 rounded-lg hover:bg-red-900/30 transition-all pointer-events-auto"
          >
            <LogOut className="w-6 h-6 text-red-500" />
          </button>

          {/* Game Message */}
          {gameMessage && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/80 px-6 py-4 rounded-xl border border-red-600/50 horror-glow">
              <p className="text-xl text-red-400 font-bold text-center">{gameMessage}</p>
            </div>
          )}

          {/* Exit Prompt */}
          {showExitPrompt && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center pointer-events-auto">
              <div className="bg-black/90 p-8 rounded-xl border-2 border-red-600/50 max-w-md text-center">
                <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-white mb-2">Pintu Terkunci!</h3>
                <p className="text-gray-400 mb-6">Kamu membutuhkan kunci untuk membuka pintu ini. Jelajahi lokasi untuk menemukannya.</p>
                <Button 
                  onClick={() => setShowExitPrompt(false)}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Cari Kunci
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
