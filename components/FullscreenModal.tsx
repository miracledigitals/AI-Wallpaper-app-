import React from 'react';
import { GeneratedImage } from '../types';
import { DownloadIcon, RemixIcon, CloseIcon, HeartIcon } from './icons';

interface FullscreenModalProps {
  image: GeneratedImage;
  onClose: () => void;
  onRemix: (image: GeneratedImage) => void;
  onToggleFavorite: (image: GeneratedImage) => void;
  isFavorited: boolean;
}

const FullscreenModal: React.FC<FullscreenModalProps> = ({ image, onClose, onRemix, onToggleFavorite, isFavorited }) => {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = image.src;
    const safePrompt = image.prompt.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
    link.download = `vibepaper_${safePrompt}.jpeg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-80 backdrop-blur-lg flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full h-full max-w-md md:max-w-lg lg:max-w-xl p-4 flex flex-col items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img 
          src={image.src} 
          alt={image.prompt}
          className="max-h-[80vh] w-auto h-auto object-contain rounded-lg shadow-2xl"
        />
        <div className="absolute bottom-4 left-4 right-4 md:relative md:bottom-auto md:left-auto md:right-auto md:mt-4 flex justify-center space-x-4">
          <button 
            onClick={() => onToggleFavorite(image)}
            className={`flex items-center space-x-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full hover:bg-white/20 transition-colors ${isFavorited ? 'text-pink-400' : 'text-white'}`}
          >
            <HeartIcon filled={isFavorited} />
            <span>{isFavorited ? 'Favorited' : 'Favorite'}</span>
          </button>
          <button 
            onClick={handleDownload}
            className="flex items-center space-x-2 bg-white/10 backdrop-blur-md text-white px-4 py-2 rounded-full hover:bg-white/20 transition-colors"
          >
            <DownloadIcon />
            <span>Download</span>
          </button>
          <button 
            onClick={() => onRemix(image)}
            className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-full hover:bg-purple-700 transition-colors"
          >
            <RemixIcon />
            <span>Remix</span>
          </button>
        </div>
      </div>
      <button 
        onClick={onClose}
        className="absolute top-4 right-4 text-white bg-black/30 rounded-full p-2 hover:bg-black/50 transition-colors"
      >
        <CloseIcon className="w-8 h-8"/>
      </button>
    </div>
  );
};

export default FullscreenModal;