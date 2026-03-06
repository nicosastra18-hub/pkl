import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skull, RotateCcw, Home } from 'lucide-react';

interface GameOverProps {
  onRestart: () => void;
  onMenu: () => void;
}

export function GameOver({ onRestart, onMenu }: GameOverProps) {
  const [visible, setVisible] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => setVisible(true), 100);
    const timer2 = setTimeout(() => setShowContent(true), 1000);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-black" />
      
      {/* Red glow effect */}
      <div 
        className={`absolute inset-0 bg-gradient-radial from-red-900/30 via-black to-black transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Content */}
      <div className={`relative z-10 flex flex-col items-center transition-all duration-1000 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        {/* Skull Icon */}
        <div className="mb-8">
          <Skull className="w-32 h-32 text-red-600 horror-glow animate-pulse" />
        </div>

        {/* Title */}
        <h1 
          className="text-6xl md:text-8xl font-bold mb-4 horror-text"
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 30px rgba(220, 38, 38, 1), 0 0 60px rgba(220, 38, 38, 0.8)'
          }}
        >
          <span className="text-red-600">KAMU</span>{' '}
          <span className="text-gray-400">MATI</span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl text-gray-500 mb-12 text-center max-w-md">
          Arwahmu kini bergabung dengan para penghuni yang lain...
        </p>

        {/* Buttons */}
        <div className="flex flex-col md:flex-row gap-4">
          <Button
            onClick={onRestart}
            className="px-8 py-6 text-lg font-bold bg-gradient-to-r from-red-900/80 to-red-700/80 hover:from-red-800 hover:to-red-600 border-2 border-red-600/50 horror-glow transition-all duration-300 group"
          >
            <RotateCcw className="w-5 h-5 mr-2 group-hover:rotate-180 transition-transform duration-500" />
            COBA LAGI
          </Button>
          
          <Button
            onClick={onMenu}
            variant="outline"
            className="px-8 py-6 text-lg font-bold border-2 border-red-900/50 text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all duration-300"
          >
            <Home className="w-5 h-5 mr-2" />
            MENU UTAMA
          </Button>
        </div>

        {/* Scary quote */}
        <p className="mt-12 text-gray-600 text-sm italic text-center">
          "whispering in the dark..."
        </p>
      </div>

      {/* Blood drip decorations */}
      <div className="absolute top-0 left-1/4 w-1 h-32 bg-gradient-to-b from-red-600 to-transparent opacity-50" />
      <div className="absolute top-0 right-1/3 w-1 h-24 bg-gradient-to-b from-red-600 to-transparent opacity-40" />
    </div>
  );
}
