import { useState, useCallback } from 'react';
import { MainMenu } from './components/MainMenu';
import { DifficultySelect } from './components/DifficultySelect';
import { GameScreen } from './components/GameScreen';
import { MapSelect } from './components/MapSelect';
import { AboutScreen } from './components/AboutScreen';
import { GameOver } from './components/GameOver';
import { VictoryScreen } from './components/VictoryScreen';
import { AudioManager } from './components/AudioManager';
import type { GameState, Difficulty, MapType, Room } from './types/game';

const schoolRooms: Room[] = [
  { id: 'corridor', name: 'Koridor Utama', image: '/assets/horror_corridor_flashlight.jpg', description: 'Koridor gelap dengan senter yang berkedip-kedip...', hasKey: true, hasGhost: false },
  { id: 'classroom', name: 'Ruang Kelas', image: '/assets/classroom.jpg', description: 'Ruang kelas yang terbengkalai dengan papan tulis retak...', hasKey: false, hasGhost: true },
  { id: 'library', name: 'Perpustakaan', image: '/assets/library.jpg', description: 'Perpustakaan tua dengan rak buku yang penuh debu...', hasKey: false, hasGhost: false },
  { id: 'exit', name: 'Pintu Keluar', image: '/assets/sekolah_angker.jpg', description: 'Pintu keluar sekolah...', hasKey: false, hasGhost: false, isExit: true },
];

const hospitalRooms: Room[] = [
  { id: 'ward', name: 'Ruang Rawat', image: '/assets/rumah_sakit.jpg', description: 'Ruang rawat dengan tempat tidur rumah sakit yang kosong...', hasKey: true, hasGhost: false },
  { id: 'operating', name: 'Ruang Operasi', image: '/assets/operating_room.jpg', description: 'Ruang operasi dengan peralatan medis yang rusak...', hasKey: false, hasGhost: true },
  { id: 'morgue', name: 'Kamar Mayat', image: '/assets/morgue.jpg', description: 'Kamar mayat yang dingin dan menyeramkan...', hasKey: false, hasGhost: true },
  { id: 'exit', name: 'Pintu Keluar', image: '/assets/sekolah_angker.jpg', description: 'Pintu keluar rumah sakit...', hasKey: false, hasGhost: false, isExit: true },
];

function App() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [selectedMap, setSelectedMap] = useState<MapType>('school');
  const [audioEnabled, setAudioEnabled] = useState(true);

  const handleStartGame = useCallback(() => {
    setGameState('difficulty');
  }, []);

  const handleSelectDifficulty = useCallback((diff: Difficulty) => {
    setDifficulty(diff);
    setGameState('map');
  }, []);

  const handleSelectMap = useCallback((map: MapType) => {
    setSelectedMap(map);
    setGameState('playing');
  }, []);

  const handleOpenMap = useCallback(() => {
    setGameState('mapselect');
  }, []);

  const handleAbout = useCallback(() => {
    setGameState('about');
  }, []);

  const handleBackToMenu = useCallback(() => {
    setGameState('menu');
  }, []);

  const handleGameOver = useCallback(() => {
    setGameState('gameover');
  }, []);

  const handleVictory = useCallback(() => {
    setGameState('victory');
  }, []);

  const handleRestart = useCallback(() => {
    setGameState('playing');
  }, []);

  const toggleAudio = useCallback(() => {
    setAudioEnabled(prev => !prev);
  }, []);

  const rooms = selectedMap === 'school' ? schoolRooms : hospitalRooms;

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <AudioManager 
        enabled={audioEnabled} 
        gameState={gameState}
      />
      
      {/* Noise overlay for atmosphere */}
      <div className="noise-overlay" />
      
      {/* Audio toggle button */}
      <button
        onClick={toggleAudio}
        className="fixed top-4 left-4 z-50 p-2 bg-black/50 border border-red-900/50 rounded-lg hover:bg-red-900/30 transition-colors"
      >
        {audioEnabled ? (
          <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        )}
      </button>

      {gameState === 'menu' && (
        <MainMenu 
          onStart={handleStartGame}
          onMap={handleOpenMap}
          onAbout={handleAbout}
        />
      )}

      {gameState === 'difficulty' && (
        <DifficultySelect onSelect={handleSelectDifficulty} onBack={handleBackToMenu} />
      )}

      {gameState === 'map' && (
        <MapSelect onSelect={handleSelectMap} onBack={handleBackToMenu} />
      )}

      {gameState === 'mapselect' && (
        <MapSelect onSelect={handleSelectMap} onBack={handleBackToMenu} isPreview />
      )}

      {gameState === 'about' && (
        <AboutScreen onBack={handleBackToMenu} />
      )}

      {gameState === 'playing' && (
        <GameScreen 
          difficulty={difficulty}
          mapType={selectedMap}
          rooms={rooms}
          onGameOver={handleGameOver}
          onVictory={handleVictory}
          onQuit={handleBackToMenu}
        />
      )}

      {gameState === 'gameover' && (
        <GameOver 
          onRestart={handleRestart}
          onMenu={handleBackToMenu}
        />
      )}

      {gameState === 'victory' && (
        <VictoryScreen 
          onRestart={handleRestart}
          onMenu={handleBackToMenu}
        />
      )}
    </div>
  );
}

export default App;
