import { useEffect, useState } from 'react';
import { ArrowLeft, School, Building2 } from 'lucide-react';
import type { MapType } from '@/types/game';

interface MapSelectProps {
  onSelect: (map: MapType) => void;
  onBack: () => void;
  isPreview?: boolean;
}

const maps = [
  {
    id: 'school' as MapType,
    name: 'SEKOLAH ANGKER',
    description: 'Sebuah sekolah tua yang telah ditinggalkan selama bertahun-tahun. Suara langkah kaki dan teriakan masih terdengar di koridor kosong.',
    image: '/assets/sekolah_angker.jpg',
    icon: School,
    rooms: ['Koridor Utama', 'Ruang Kelas', 'Perpustakaan'],
    difficulty: 'Normal',
  },
  {
    id: 'hospital' as MapType,
    name: 'RUMAH SAKIT TERBENGKALAI',
    description: 'Rumah sakit yang ditutup setelah insiden mengerikan. Arwah para pasien masih berkelirian di lorong-lorong gelap.',
    image: '/assets/rumah_sakit.jpg',
    icon: Building2,
    rooms: ['Ruang Rawat', 'Ruang Operasi', 'Kamar Mayat'],
    difficulty: 'Sulit',
  },
];

export function MapSelect({ onSelect, onBack, isPreview = false }: MapSelectProps) {
  const [hoveredMap, setHoveredMap] = useState<MapType | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden p-4">
      {/* Background */}
      <div className="absolute inset-0 bg-black" />
      
      {/* Animated fog effect */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-gradient-to-t from-red-900/20 via-transparent to-black" />
      </div>

      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-6 left-6 z-20 p-3 bg-black/50 border border-red-900/50 rounded-lg hover:bg-red-900/30 transition-all group"
      >
        <ArrowLeft className="w-6 h-6 text-red-500 group-hover:-translate-x-1 transition-transform" />
      </button>

      {/* Content */}
      <div className={`relative z-10 flex flex-col items-center max-w-5xl w-full transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <h1 
          className="text-4xl md:text-6xl font-bold mb-4 horror-text text-center"
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 20px rgba(220, 38, 38, 0.8)'
          }}
        >
          <span className="text-red-600">PILIH</span>{' '}
          <span className="text-gray-300">LOKASI</span>
        </h1>

        <p className="text-gray-500 mb-12 text-center max-w-lg">
          {isPreview 
            ? 'Lihat preview lokasi yang tersedia...' 
            : 'Pilih lokasi untuk memulai petualangan horormu...'}
        </p>

        {/* Map Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
          {maps.map((map, index) => {
            const Icon = map.icon;
            const isHovered = hoveredMap === map.id;
            
            return (
              <button
                key={map.id}
                onClick={() => onSelect(map.id)}
                onMouseEnter={() => setHoveredMap(map.id)}
                onMouseLeave={() => setHoveredMap(null)}
                className={`relative rounded-xl overflow-hidden border-2 border-red-900/30 
                  hover:border-red-600/60 transition-all duration-500 group
                  ${isHovered ? 'horror-glow scale-105' : ''}`}
                style={{ animationDelay: `${index * 200}ms` }}
              >
                {/* Background Image */}
                <div className="relative h-80">
                  <img 
                    src={map.image} 
                    alt={map.name}
                    className={`w-full h-full object-cover transition-transform duration-700 ${isHovered ? 'scale-110' : 'scale-100'}`}
                  />
                  
                  {/* Overlay */}
                  <div className={`absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent transition-opacity duration-300 ${isHovered ? 'opacity-80' : 'opacity-90'}`} />
                  
                  {/* Content */}
                  <div className="absolute inset-0 p-6 flex flex-col justify-end">
                    {/* Icon and Name */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`p-2 rounded-lg bg-red-900/50 ${isHovered ? 'animate-pulse' : ''}`}>
                        <Icon className="w-6 h-6 text-red-500" />
                      </div>
                      <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'serif' }}>
                        {map.name}
                      </h2>
                    </div>

                    {/* Description */}
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {map.description}
                    </p>

                    {/* Details */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {map.rooms.map((room, i) => (
                        <span key={i} className="px-2 py-1 text-xs bg-red-900/30 text-red-400 rounded border border-red-900/30">
                          {room}
                        </span>
                      ))}
                    </div>

                    {/* Difficulty badge */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        Tingkat Kesulitan: <span className={map.difficulty === 'Sulit' ? 'text-red-500' : 'text-yellow-500'}>{map.difficulty}</span>
                      </span>
                      {!isPreview && (
                        <span className={`text-sm text-red-400 font-bold transition-all duration-300 ${isHovered ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'}`}>
                          KLIK UNTUK MULAI →
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer note */}
        <p className="mt-8 text-gray-600 text-sm text-center">
          Setiap lokasi memiliki cerita dan misterinya sendiri. Berhati-hatilah...
        </p>
      </div>
    </div>
  );
}
