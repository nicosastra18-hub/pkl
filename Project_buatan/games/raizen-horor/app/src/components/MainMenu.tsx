import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skull, Play, Map, Info } from 'lucide-react';

interface MainMenuProps {
  onStart: () => void;
  onMap: () => void;
  onAbout: () => void;
}

export function MainMenu({ onStart, onMap, onAbout }: MainMenuProps) {
  const [showTitle, setShowTitle] = useState(false);
  const [showButtons, setShowButtons] = useState(false);

  useEffect(() => {
    const titleTimer = setTimeout(() => setShowTitle(true), 500);
    const buttonTimer = setTimeout(() => setShowButtons(true), 1500);
    return () => {
      clearTimeout(titleTimer);
      clearTimeout(buttonTimer);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: 'url(/assets/title_card.jpg)' }}
      />
      
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />
      
      {/* Content */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Logo */}
        <div className={`transition-all duration-1000 ${showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <div className="flex items-center gap-4 mb-4">
            <Skull className="w-16 h-16 text-red-600 horror-glow" />
          </div>
        </div>

        {/* Title */}
        <h1 
          className={`text-6xl md:text-8xl font-bold text-center mb-2 transition-all duration-1000 horror-text ${
            showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 20px rgba(220, 38, 38, 0.8), 0 0 40px rgba(220, 38, 38, 0.5), 0 0 60px rgba(220, 38, 38, 0.3)'
          }}
        >
          <span className="text-red-600">RAIZEN</span>
        </h1>
        
        <p 
          className={`text-xl md:text-2xl text-gray-400 mb-12 tracking-widest transition-all duration-1000 delay-300 ${
            showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          Whispering in the Dark
        </p>

        {/* Menu Buttons */}
        <div className={`flex flex-col gap-4 w-64 transition-all duration-1000 ${showButtons ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <Button
            onClick={onStart}
            className="w-full py-6 text-xl font-bold bg-gradient-to-r from-red-900/80 to-red-700/80 hover:from-red-800 hover:to-red-600 border-2 border-red-600/50 horror-glow transition-all duration-300 group"
          >
            <Play className="w-5 h-5 mr-2 group-hover:animate-pulse" />
            MULAI
          </Button>
          
          <Button
            onClick={onMap}
            variant="outline"
            className="w-full py-6 text-xl font-bold border-2 border-red-900/50 text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all duration-300 group"
          >
            <Map className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
            MAP
          </Button>
          
          <Button
            onClick={onAbout}
            variant="outline"
            className="w-full py-6 text-xl font-bold border-2 border-red-900/50 text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all duration-300 group"
          >
            <Info className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
            TENTANG KAMI
          </Button>
        </div>

        {/* Footer text */}
        <p className={`mt-12 text-sm text-gray-600 transition-all duration-1000 delay-700 ${showButtons ? 'opacity-100' : 'opacity-0'}`}>
          © 2024 RAIZEN Studios. All rights reserved.
        </p>
      </div>

      {/* Decorative elements */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-red-900/20 to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black to-transparent pointer-events-none" />
    </div>
  );
}
