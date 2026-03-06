import { useEffect, useState } from 'react';
import { ArrowLeft, Ghost, AlertTriangle, Skull } from 'lucide-react';
import type { Difficulty } from '@/types/game';

interface DifficultySelectProps {
  onSelect: (difficulty: Difficulty) => void;
  onBack: () => void;
}

const difficulties = [
  {
    id: 'easy' as Difficulty,
    name: 'MUDAH',
    description: 'Untuk pemain baru. Hantu lebih lambat dan kurang agresif.',
    icon: Ghost,
    color: 'text-green-500',
    bgColor: 'from-green-900/40 to-green-700/40',
    borderColor: 'border-green-600/50',
  },
  {
    id: 'normal' as Difficulty,
    name: 'NORMAL',
    description: 'Pengalaman horor standar. Hantu aktif dan berbahaya.',
    icon: AlertTriangle,
    color: 'text-yellow-500',
    bgColor: 'from-yellow-900/40 to-yellow-700/40',
    borderColor: 'border-yellow-600/50',
  },
  {
    id: 'hard' as Difficulty,
    name: 'SULIT',
    description: 'Untuk yang berani. Hantu sangat agresif dan cepat.',
    icon: Skull,
    color: 'text-red-500',
    bgColor: 'from-red-900/60 to-red-700/60',
    borderColor: 'border-red-600/50',
  },
];

export function DifficultySelect({ onSelect, onBack }: DifficultySelectProps) {
  const [hoveredDiff, setHoveredDiff] = useState<Difficulty | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden p-4">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: 'url(/assets/difficulty_screen.jpg)' }}
      />
      <div className="absolute inset-0 bg-black/70" />

      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-6 left-6 z-20 p-3 bg-black/50 border border-red-900/50 rounded-lg hover:bg-red-900/30 transition-all group"
      >
        <ArrowLeft className="w-6 h-6 text-red-500 group-hover:-translate-x-1 transition-transform" />
      </button>

      {/* Content */}
      <div className={`relative z-10 flex flex-col items-center max-w-4xl w-full transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <h1 
          className="text-4xl md:text-6xl font-bold mb-4 horror-text"
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 20px rgba(220, 38, 38, 0.8)'
          }}
        >
          <span className="text-red-600">PILIH</span>{' '}
          <span className="text-gray-300">TINGKAT KESULITAN</span>
        </h1>

        <p className="text-gray-500 mb-12 text-center max-w-lg">
          Pilih tingkat kesulitan yang sesuai dengan keberanianmu...
        </p>

        {/* Difficulty Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {difficulties.map((diff, index) => {
            const Icon = diff.icon;
            const isHovered = hoveredDiff === diff.id;
            
            return (
              <button
                key={diff.id}
                onClick={() => onSelect(diff.id)}
                onMouseEnter={() => setHoveredDiff(diff.id)}
                onMouseLeave={() => setHoveredDiff(null)}
                className={`relative p-6 rounded-xl border-2 ${diff.borderColor} bg-gradient-to-b ${diff.bgColor} 
                  hover:scale-105 transition-all duration-300 group
                  ${isHovered ? 'horror-glow' : ''}`}
                style={{ animationDelay: `${index * 150}ms` }}
              >
                {/* Icon */}
                <div className={`flex justify-center mb-4 ${diff.color}`}>
                  <Icon className={`w-16 h-16 ${isHovered ? 'animate-bounce' : ''}`} />
                </div>

                {/* Name */}
                <h2 className={`text-2xl font-bold mb-3 ${diff.color}`}>
                  {diff.name}
                </h2>

                {/* Description */}
                <p className="text-sm text-gray-400 leading-relaxed">
                  {diff.description}
                </p>

                {/* Hover effect overlay */}
                <div className={`absolute inset-0 bg-white/5 rounded-xl transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />
              </button>
            );
          })}
        </div>

        {/* Warning text */}
        <p className="mt-12 text-red-500/60 text-sm text-center animate-pulse">
          Peringatan: Game ini mengandung konten menyeramkan yang mungkin tidak cocok untuk semua pemain.
        </p>
      </div>
    </div>
  );
}
