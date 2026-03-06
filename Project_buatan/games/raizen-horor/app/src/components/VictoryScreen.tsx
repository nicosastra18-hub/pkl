import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Trophy, RotateCcw, Home, Star } from 'lucide-react';

interface VictoryScreenProps {
  onRestart: () => void;
  onMenu: () => void;
}

export function VictoryScreen({ onRestart, onMenu }: VictoryScreenProps) {
  const [visible, setVisible] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [showStars, setShowStars] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => setVisible(true), 100);
    const timer2 = setTimeout(() => setShowContent(true), 800);
    const timer3 = setTimeout(() => setShowStars(true), 1500);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-black" />
      
      {/* Golden glow effect */}
      <div 
        className={`absolute inset-0 bg-gradient-radial from-yellow-900/20 via-black to-black transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Floating stars */}
      {showStars && (
        <>
          <div className="absolute top-1/4 left-1/4 float-animation" style={{ animationDelay: '0s' }}>
            <Star className="w-8 h-8 text-yellow-500/50" />
          </div>
          <div className="absolute top-1/3 right-1/4 float-animation" style={{ animationDelay: '0.5s' }}>
            <Star className="w-6 h-6 text-yellow-500/40" />
          </div>
          <div className="absolute bottom-1/3 left-1/3 float-animation" style={{ animationDelay: '1s' }}>
            <Star className="w-10 h-10 text-yellow-500/30" />
          </div>
          <div className="absolute top-1/2 right-1/3 float-animation" style={{ animationDelay: '1.5s' }}>
            <Star className="w-5 h-5 text-yellow-500/50" />
          </div>
        </>
      )}

      {/* Content */}
      <div className={`relative z-10 flex flex-col items-center transition-all duration-1000 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        {/* Trophy Icon */}
        <div className="mb-8">
          <Trophy className="w-32 h-32 text-yellow-500" style={{ filter: 'drop-shadow(0 0 20px rgba(234, 179, 8, 0.5))' }} />
        </div>

        {/* Title */}
        <h1 
          className="text-5xl md:text-7xl font-bold mb-4"
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 30px rgba(234, 179, 8, 0.8), 0 0 60px rgba(234, 179, 8, 0.5)'
          }}
        >
          <span className="text-yellow-500">SELAMAT!</span>
        </h1>

        {/* Subtitle */}
        <p className="text-2xl text-gray-400 mb-4 text-center">
          Kamu berhasil kabur!
        </p>

        <p className="text-gray-500 mb-12 text-center max-w-md">
          Dengan keberanian dan ketenangan, kamu berhasil menemukan jalan keluar 
          dari tempat angker tersebut.
        </p>

        {/* Buttons */}
        <div className="flex flex-col md:flex-row gap-4">
          <Button
            onClick={onRestart}
            className="px-8 py-6 text-lg font-bold bg-gradient-to-r from-yellow-700/80 to-yellow-600/80 hover:from-yellow-600 hover:to-yellow-500 border-2 border-yellow-500/50 transition-all duration-300 group"
          >
            <RotateCcw className="w-5 h-5 mr-2 group-hover:rotate-180 transition-transform duration-500" />
            MAIN LAGI
          </Button>
          
          <Button
            onClick={onMenu}
            variant="outline"
            className="px-8 py-6 text-lg font-bold border-2 border-yellow-700/50 text-yellow-500 hover:bg-yellow-900/30 hover:text-yellow-400 transition-all duration-300"
          >
            <Home className="w-5 h-5 mr-2" />
            MENU UTAMA
          </Button>
        </div>

        {/* Achievement note */}
        <div className="mt-12 p-4 bg-yellow-950/30 border border-yellow-700/30 rounded-lg">
          <p className="text-yellow-600 text-sm text-center">
            🏆 Achievement Unlocked: Survivor
          </p>
        </div>
      </div>
    </div>
  );
}
