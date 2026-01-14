import React, { useState, useCallback, useRef, useEffect } from 'react';
import { generateImages, editImage } from './services/geminiService';
import { GeneratedImage, AspectRatio } from './types';
import Loader from './components/Loader';
import FullscreenModal from './components/FullscreenModal';
import { SparklesIcon, ImageIcon, CloseIcon, StarIcon } from './components/icons';

const MAX_PROMPT_LENGTH = 500;

type GenerationMode = 'wallpaper' | 'social';
type ViewMode = 'generate' | 'favorites';

const wallpaperAspectRatios: { value: AspectRatio; label: string }[] = [
    { value: '9:16', label: 'Phone' },
    { value: '16:9', label: 'Widescreen' },
    { value: '4:3', label: 'Tablet' },
    { value: '1:1', label: 'Square' },
];

const socialAspectRatios: { value: AspectRatio; label: string }[] = [
    { value: '1:1', label: 'Post (1:1)' },
    { value: '9:16', label: 'Story (9:16)' },
    { value: '3:4', label: 'Portrait (3:4)' },
    { value: '16:9', label: 'Landscape (16:9)' },
];

const wallpaperExamplePrompts = [
    "Rainy cyberpunk lo-fi cafe",
    "Serene Japanese zen garden in spring",
    "Minimalist pastel abstract shapes",
    "Bioluminescent forest at night",
    "Vintage synthwave sunset over Miami",
];

const socialExamplePrompts = [
    "A flat-lay of a delicious brunch spread",
    "3D render of a futuristic skincare product",
    "A cute cartoon cat working on a laptop",
    "Abstract geometric background for a sale announcement",
    "An inspirational quote on a misty mountain background",
];


interface UploadedImage {
    data: string; // base64
    mimeType: string;
    dataUrl: string; // base64 with mime type prefix
}

const dataUrlToImageObject = (dataUrl: string): UploadedImage => {
    const parts = dataUrl.split(',');
    const mimeType = parts[0].match(/:(.*?);/)?.[1] || '';
    const base64Data = parts[1];
    return {
        data: base64Data,
        mimeType: mimeType,
        dataUrl: dataUrl,
    };
};

export default function App() {
    const [prompt, setPrompt] = useState('');
    const [mode, setMode] = useState<GenerationMode>('wallpaper');
    const [viewMode, setViewMode] = useState<ViewMode>('generate');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
    const [images, setImages] = useState<GeneratedImage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
    const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [favorites, setFavorites] = useState<GeneratedImage[]>(() => {
        try {
            const savedFavorites = localStorage.getItem('vibepaper-favorites');
            return savedFavorites ? JSON.parse(savedFavorites) : [];
        } catch (error) {
            console.error("Could not load favorites:", error);
            return [];
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('vibepaper-favorites', JSON.stringify(favorites));
        } catch (error) {
            console.error("Could not save favorites:", error);
        }
    }, [favorites]);

    const isPromptTooLong = prompt.length > MAX_PROMPT_LENGTH;

    const handleGenerate = useCallback(async (currentPrompt: string) => {
        if (isLoading) return;
        
        const trimmedPrompt = currentPrompt.trim();
        if (!trimmedPrompt && !uploadedImage) {
            setError("A prompt or an image is required.");
            return;
        }
        if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
            setError(`Prompt must be ${MAX_PROMPT_LENGTH} characters or less.`);
            return;
        }

        setIsLoading(true);
        setError(null);
        setImages([]);
        setViewMode('generate');

        try {
            let imageSrcs: string[];
            if (uploadedImage) {
                imageSrcs = await editImage(trimmedPrompt, uploadedImage, aspectRatio, mode);
            } else {
                imageSrcs = await generateImages(trimmedPrompt, aspectRatio, mode);
            }

            const newImages: GeneratedImage[] = imageSrcs.map(src => ({
                id: crypto.randomUUID(),
                src,
                prompt: trimmedPrompt,
            }));
            setImages(newImages);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    }, [aspectRatio, isLoading, uploadedImage, mode]);

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleGenerate(prompt);
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const dataUrl = reader.result as string;
                setUploadedImage(dataUrlToImageObject(dataUrl));
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleRemix = (imageToRemix: GeneratedImage) => {
        setSelectedImage(null);
        setViewMode('generate');
        setPrompt(imageToRemix.prompt);
        setUploadedImage(dataUrlToImageObject(imageToRemix.src));
    };
    
    const handleModeChange = (newMode: GenerationMode) => {
        if (isLoading) return;
        setMode(newMode);
        setAspectRatio(newMode === 'wallpaper' ? '9:16' : '1:1');
        setImages([]);
        setError(null);
        setPrompt('');
        setUploadedImage(null);
        setViewMode('generate');
    };

    const handleExampleClick = (examplePrompt: string) => {
        setViewMode('generate');
        setPrompt(examplePrompt);
        setUploadedImage(null);
        handleGenerate(examplePrompt);
    };

    const isFavorited = (image: GeneratedImage | null): boolean => {
        if (!image) return false;
        return favorites.some(fav => fav.id === image.id);
    };
    
    const handleToggleFavorite = (imageToToggle: GeneratedImage) => {
        setFavorites(prev => {
            const isAlreadyFavorited = prev.some(fav => fav.id === imageToToggle.id);
            if (isAlreadyFavorited) {
                return prev.filter(fav => fav.id !== imageToToggle.id);
            } else {
                return [...prev, imageToToggle];
            }
        });
    };
    
    const currentAspectRatios = mode === 'wallpaper' ? wallpaperAspectRatios : socialAspectRatios;
    const currentExamplePrompts = mode === 'wallpaper' ? wallpaperExamplePrompts : socialExamplePrompts;


    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col">
            {isLoading && <Loader />}
            {selectedImage && (
                <FullscreenModal 
                    image={selectedImage} 
                    onClose={() => setSelectedImage(null)} 
                    onRemix={handleRemix}
                    onToggleFavorite={handleToggleFavorite}
                    isFavorited={isFavorited(selectedImage)}
                />
            )}

            <header className="relative text-center p-4 border-b border-gray-700/50">
                <h1 className="text-3xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">VibePaper</h1>
                <p className="text-gray-400">{mode === 'wallpaper' ? 'AI wallpapers from your imagination' : 'AI posts for your social media'}</p>
                <div className="absolute top-1/2 right-4 -translate-y-1/2">
                    <button
                        onClick={() => setViewMode(viewMode === 'generate' ? 'favorites' : 'generate')}
                        className="flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors bg-gray-800 hover:bg-gray-700"
                        aria-label={viewMode === 'generate' ? 'View favorites' : 'Back to generation'}
                    >
                        <StarIcon className={`w-5 h-5 transition-colors ${viewMode === 'favorites' ? 'text-yellow-400' : 'text-gray-400'}`} />
                        <span className="text-sm font-medium hidden sm:inline">{viewMode === 'generate' ? 'Favorites' : 'Generate'}</span>
                        {favorites.length > 0 && (
                            <span className="bg-pink-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">{favorites.length}</span>
                        )}
                    </button>
                </div>
            </header>

            <main className="flex-grow p-4 pb-48 md:pb-36">
                {viewMode === 'generate' && (
                    <div className="flex justify-center mb-6">
                        <div className="bg-gray-800 p-1 rounded-full flex space-x-1">
                            <button onClick={() => handleModeChange('wallpaper')} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-200 ease-in-out ${mode === 'wallpaper' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                                Wallpapers
                            </button>
                            <button onClick={() => handleModeChange('social')} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-200 ease-in-out ${mode === 'social' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                                Social Media
                            </button>
                        </div>
                    </div>
                )}

                {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4 text-center">{error}</div>}
                
                {viewMode === 'favorites' ? (
                     favorites.length > 0 ? (
                        <>
                            <h2 className="text-2xl font-semibold text-center text-gray-300 mb-6">Your Favorites</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                {favorites.map(image => (
                                    <div key={image.id} className="aspect-[9/16] bg-gray-800 rounded-lg overflow-hidden cursor-pointer group relative" onClick={() => setSelectedImage(image)}>
                                        <img src={image.src} alt={image.prompt} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="text-center pt-8 text-gray-500">
                             <h2 className="text-2xl font-semibold text-gray-300 mb-4">No Favorites Yet</h2>
                             <p>Click the heart icon on an image to save it here.</p>
                        </div>
                    )
                ) : images.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        {images.map(image => (
                            <div key={image.id} className="aspect-[9/16] bg-gray-800 rounded-lg overflow-hidden cursor-pointer group relative" onClick={() => setSelectedImage(image)}>
                                <img src={image.src} alt={image.prompt} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center pt-2 text-gray-500">
                        <h2 className="text-2xl font-semibold text-gray-300 mb-4">{mode === 'wallpaper' ? 'Describe your vibe' : "What's your post about?"}</h2>
                        <p>Upload an image to remix, or try an example:</p>
                        <div className="flex flex-wrap justify-center gap-2 mt-4">
                            {currentExamplePrompts.map(p => (
                                <button 
                                    key={p} 
                                    onClick={() => handleExampleClick(p)} 
                                    className="bg-gray-800 px-3 py-1 rounded-full text-sm hover:bg-purple-600 transition-colors"
                                    disabled={isLoading}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            {viewMode === 'generate' && (
                <footer className="fixed bottom-0 left-0 right-0 bg-gray-900/50 backdrop-blur-md p-4 border-t border-gray-700/50">
                    <form onSubmit={handleFormSubmit} className="max-w-2xl mx-auto flex flex-col gap-2">
                        {uploadedImage && (
                             <div className="relative self-center group">
                                <img src={uploadedImage.dataUrl} alt="Uploaded preview" className="h-20 max-w-full object-contain rounded-lg border border-gray-600"/>
                                <button
                                    type="button"
                                    onClick={() => setUploadedImage(null)}
                                    className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full p-1 hover:bg-red-500 transition-all scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100"
                                    aria-label="Remove uploaded image"
                                >
                                    <CloseIcon className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                             <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/png, image/jpeg, image/webp"
                                className="hidden"
                            />
                            <div className="relative flex-grow">
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleFormSubmit(e); } }}
                                    placeholder={uploadedImage ? "Describe how to change the image..." : (mode === 'wallpaper' ? "e.g., 'rainy cyberpunk lo-fi'" : "e.g., 'a cat in a business suit'")}
                                    className={`w-full bg-gray-800 border rounded-lg p-3 pl-12 pr-24 resize-none focus:ring-2 focus:outline-none transition-colors ${isPromptTooLong ? 'border-red-500 focus:ring-red-500 text-red-300' : 'border-gray-700 focus:ring-purple-500 focus:border-purple-500'}`}
                                    rows={1}
                                    disabled={isLoading}
                                    aria-invalid={isPromptTooLong}
                                    aria-describedby="prompt-feedback"
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors"
                                    aria-label="Upload an image"
                                    disabled={isLoading}
                                >
                                    <ImageIcon className="w-6 h-6" />
                                </button>
                                 <select 
                                    value={aspectRatio} 
                                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} 
                                    className="absolute right-14 top-1/2 -translate-y-1/2 bg-gray-700 text-gray-200 text-xs rounded-md p-1 border border-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                                    disabled={isLoading}
                                 >
                                    {currentAspectRatios.map(ar => <option key={ar.value} value={ar.value}>{ar.label}</option>)}
                                </select>
                            </div>

                            <button type="submit" disabled={isLoading || (!prompt.trim() && !uploadedImage) || isPromptTooLong} className="p-3 bg-purple-600 rounded-lg disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-purple-700 transition-colors shrink-0">
                                <SparklesIcon className="w-6 h-6" />
                            </button>
                        </div>
                        <div 
                            id="prompt-feedback" 
                            className={`text-xs text-right pr-16 ${isPromptTooLong ? 'text-red-400' : 'text-gray-400'}`}
                            aria-live="polite"
                        >
                            {prompt.length}/{MAX_PROMPT_LENGTH}
                        </div>
                    </form>
                </footer>
            )}
        </div>
    );
}