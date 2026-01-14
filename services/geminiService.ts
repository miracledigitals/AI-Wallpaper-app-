import { GoogleGenAI, Modality } from "@google/genai";
import { AspectRatio } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const generateImages = async (prompt: string, aspectRatio: AspectRatio, mode: 'wallpaper' | 'social'): Promise<string[]> => {
    try {
        const promptPrefix = mode === 'wallpaper' 
            ? 'phone wallpaper,' 
            : 'social media post,';

        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `${promptPrefix} ${prompt}, high-resolution, vibrant colors, cinematic`,
            config: {
                numberOfImages: 4,
                outputMimeType: 'image/jpeg',
                aspectRatio: aspectRatio,
            },
        });

        return response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);

    } catch (error) {
        console.error("Error generating images:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
             throw new Error("Invalid API Key. Please check your configuration.");
        }
        throw new Error("Failed to generate images. The model may be overloaded. Please try again later.");
    }
};

const getAspectRatioLabel = (aspectRatio: AspectRatio) => {
    switch(aspectRatio) {
        case '9:16': return 'phone or story';
        case '16:9': return 'widescreen or landscape';
        case '4:3': return 'tablet';
        case '3:4': return 'portrait';
        case '1:1': return 'square';
        default: return '';
    }
}

export const editImage = async (
    prompt: string, 
    image: { data: string; mimeType: string }, 
    aspectRatio: AspectRatio,
    mode: 'wallpaper' | 'social'
): Promise<string[]> => {
    try {
        const context = mode === 'wallpaper' ? 'wallpaper' : 'social media post';
        const fullPrompt = `remix this image into a ${getAspectRatioLabel(aspectRatio)} ${context}. ${prompt}, high-resolution, vibrant colors, cinematic`;
        
        const imagePart = {
            inlineData: {
                data: image.data,
                mimeType: image.mimeType,
            },
        };
        const textPart = { text: fullPrompt };

        const generateSingleImage = async () => {
             const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [imagePart, textPart] },
                config: {
                    responseModalities: [Modality.IMAGE],
                },
            });
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                }
            }
            throw new Error("No image data in response");
        };

        // Generate 4 images in parallel
        const imagePromises = Array(4).fill(0).map(() => generateSingleImage());
        const imageSrcs = await Promise.all(imagePromises);

        return imageSrcs;

    } catch (error) {
        console.error("Error editing image:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
             throw new Error("Invalid API Key. Please check your configuration.");
        }
        throw new Error("Failed to edit image. The model may be overloaded or the image may be unsuitable. Please try again later.");
    }
};