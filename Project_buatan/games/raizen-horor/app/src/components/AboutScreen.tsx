import { useEffect, useState } from 'react';
import { ArrowLeft, Github, Twitter, Mail, Gamepad2, Users, Code2 } from 'lucide-react';

interface AboutScreenProps {
  onBack: () => void;
}

export function AboutScreen({ onBack }: AboutScreenProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden p-4">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-10"
        style={{ backgroundImage: 'url(/assets/title_card.jpg)' }}
      />
      <div className="absolute inset-0 bg-black/90" />

      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-6 left-6 z-20 p-3 bg-black/50 border border-red-900/50 rounded-lg hover:bg-red-900/30 transition-all group"
      >
        <ArrowLeft className="w-6 h-6 text-red-500 group-hover:-translate-x-1 transition-transform" />
      </button>

      {/* Content */}
      <div className={`relative z-10 flex flex-col items-center max-w-3xl w-full transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <h1 
          className="text-4xl md:text-6xl font-bold mb-8 horror-text"
          style={{ 
            fontFamily: 'serif',
            textShadow: '0 0 20px rgba(220, 38, 38, 0.8)'
          }}
        >
          <span className="text-red-600">TENTANG</span>{' '}
          <span className="text-gray-300">KAMI</span>
        </h1>

        {/* Game Info */}
        <div className="w-full bg-gradient-to-b from-red-950/30 to-black/50 border border-red-900/30 rounded-xl p-8 mb-8">
          <div className="flex items-center gap-4 mb-6">
            <Gamepad2 className="w-10 h-10 text-red-600" />
            <div>
              <h2 className="text-2xl font-bold text-white">RAIZEN: Whispering in the Dark</h2>
              <p className="text-gray-500">Versi 1.0.0</p>
            </div>
          </div>

          <p className="text-gray-400 leading-relaxed mb-6">
            RAIZEN adalah game horor survival yang mengambil tempat di lokasi-lokasi angker Indonesia. 
            Pemain harus menjelajahi lingkungan yang gelap dan menyeramkan sambil menghindari hantu 
            yang mengintai di setiap sudut. Dengan senter sebagai satu-satunya sumber cahaya, 
            keberanianmu akan diuji hingga batasnya.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-4 bg-black/40 rounded-lg">
              <Users className="w-6 h-6 text-red-500" />
              <div>
                <p className="text-sm text-gray-500">Developer</p>
                <p className="text-white font-medium">RAIZEN Studios</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-black/40 rounded-lg">
              <Code2 className="w-6 h-6 text-red-500" />
              <div>
                <p className="text-sm text-gray-500">Engine</p>
                <p className="text-white font-medium">React + WebGL</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-black/40 rounded-lg">
              <Gamepad2 className="w-6 h-6 text-red-500" />
              <div>
                <p className="text-sm text-gray-500">Genre</p>
                <p className="text-white font-medium">Horror Survival</p>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="w-full mb-8">
          <h3 className="text-xl font-bold text-white mb-4">Fitur Utama</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              'Dua lokasi berbeda: Sekolah Angker & Rumah Sakit Terbengkalai',
              'Sistem kesulitan: Mudah, Normal, dan Sulit',
              'Efek suara dan musik atmosfer yang menyeramkan',
              'Senter interaktif dengan baterai terbatas',
              'Hantu AI yang responsif dan tidak terduga',
              'Sistem kesehatan dan sanity yang realistis',
            ].map((feature, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-red-950/20 rounded-lg border border-red-900/20">
                <span className="w-2 h-2 bg-red-600 rounded-full mt-2 flex-shrink-0" />
                <p className="text-gray-400 text-sm">{feature}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Social Links */}
        <div className="flex gap-4">
          <a 
            href="#" 
            className="p-3 bg-red-950/30 border border-red-900/30 rounded-lg hover:bg-red-900/50 transition-colors group"
          >
            <Github className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
          </a>
          <a 
            href="#" 
            className="p-3 bg-red-950/30 border border-red-900/30 rounded-lg hover:bg-red-900/50 transition-colors group"
          >
            <Twitter className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
          </a>
          <a 
            href="#" 
            className="p-3 bg-red-950/30 border border-red-900/30 rounded-lg hover:bg-red-900/50 transition-colors group"
          >
            <Mail className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
          </a>
        </div>

        {/* Copyright */}
        <p className="mt-8 text-gray-600 text-sm text-center">
          © 2024 RAIZEN Studios. All rights reserved.
          <br />
          Dibuat dengan ❤️ untuk para pecinta horor.
        </p>
      </div>
    </div>
  );
}
