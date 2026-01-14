
import React, { useState, useEffect } from 'react';

const loadingMessages = [
    "Painting with pixels...",
    "Brewing your vibe...",
    "Contacting digital muses...",
    "Generating masterpiece...",
    "Reticulating splines...",
    "Almost there..."
];

const Loader = () => {
    const [message, setMessage] = useState(loadingMessages[0]);

    useEffect(() => {
        const interval = setInterval(() => {
            setMessage(prevMessage => {
                const currentIndex = loadingMessages.indexOf(prevMessage);
                const nextIndex = (currentIndex + 1) % loadingMessages.length;
                return loadingMessages[nextIndex];
            });
        }, 2500);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
            <div className="w-16 h-16 border-4 border-t-4 border-gray-600 border-t-purple-500 rounded-full animate-spin"></div>
            <p className="mt-4 text-lg text-gray-300 transition-opacity duration-500">{message}</p>
        </div>
    );
};

export default Loader;
