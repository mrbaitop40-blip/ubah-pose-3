import { GoogleGenAI, Modality, Part, Type } from "@google/genai";
import type { GenerateImageParams, GeneratedImageData } from '../types';

const getAiClient = (apiKey: string): GoogleGenAI => {
    if (!apiKey) {
        // This should be caught earlier in the UI, but as a safeguard:
        throw new Error("Kunci API diperlukan tetapi tidak disediakan.");
    }
    return new GoogleGenAI({ apiKey });
}

const handleApiError = (error: unknown): never => {
    console.error("Kesalahan API Gemini:", error);
    if (error instanceof Error) {
        if (error.message.includes('API key not valid')) {
            throw new Error('Kunci API Anda tidak valid. Harap periksa dan coba lagi.');
        }
         if (error.message.includes('API key is required')) {
            throw new Error('Kunci API diperlukan. Harap masukkan kunci Anda di pengaturan.');
        }
        throw new Error(`Gagal berkomunikasi dengan AI: ${error.message}`);
    }
    throw new Error("Terjadi kesalahan yang tidak diketahui saat berkomunikasi dengan AI.");
}


function buildPrompt(params: Omit<GenerateImageParams, 'numImages'>): Part[] {
    const parts: Part[] = [];
    
    // Start with a more forceful, explicit instruction about the aspect ratio.
    let promptText = `**HIGHEST PRIORITY COMMAND: Generate a new image with a strict aspect ratio of ${params.aspectRatio}.**\n`;
    promptText += `**IGNORE the aspect ratio of ALL input images.** Your canvas for this generation is a ${params.aspectRatio === '9:16' ? 'tall portrait (9:16)' : 'wide landscape (16:9)'} frame. You must compose the entire new scene to fit this ${params.aspectRatio} frame perfectly. Do not stretch or distort the model; instead, intelligently expand or change the background and pose to fit the required dimensions.\n\n`;
    
    promptText += `Generate a new, creative, photorealistic image based on the provided images. The first image is the main model.`;

    const hasTop = !!params.topImage;
    const hasBottom = !!params.bottomImage;
    const hasProduct = !!params.productImage;

    // Add clothing instructions
    if (hasTop || hasBottom) {
        promptText += ` Dress the model in `;
        if (hasTop && hasBottom) {
            promptText += `the provided top and bottom clothing items.`;
        } else if (hasTop) {
            promptText += `the provided top, keeping the bottoms from the original model image.`;
        } else { // hasBottom is true
            promptText += `the provided bottoms, keeping the top from the original model image.`;
        }
    } else {
        promptText += ` The model should wear the complete outfit from their original image.`;
    }

    // Add product instruction
    if (hasProduct) {
        promptText += `\n\n**Product Integration Instructions:**\n`;
        promptText += `- **CRITICAL:** The model must be interacting with or using the provided product. The final image MUST feature this exact product.\n`;
        promptText += `- **High-Fidelity Replication:** Replicate the product with extreme detail. All features, colors, textures, materials, logos, and branding from the product image must be transferred perfectly and accurately to the product in the final generated image.\n`;
        promptText += `- **Intelligent Placement & Interaction:** Intelligently identify the product and its typical use. The model's pose and interaction should be natural, commercially appealing, and designed to showcase the product. For example, a watch must be worn on the wrist, a necklace around the neck, headphones on the head, a handbag held or worn, a chair sat upon. The interaction should look effortless and realistic.\n`;
        promptText += `- **Seamless Integration:** The product must be integrated seamlessly into the scene, with realistic lighting, shadows, and reflections that match the overall environment.\n`;
    }

    // Add pose instruction
    promptText += ` Place the model in a completely new and dynamic pose.`;

    // Add setting/background instruction
    if (params.prompt && params.prompt.trim() !== '') {
        promptText += ` The background and setting should be: "${params.prompt}".`;
    } else {
        promptText += ` The background should be interesting and aesthetically pleasing, complementing the outfit and product (if any).`;
    }

    // Final quality instruction
    promptText += ` The final image must be high-quality, professional, and photorealistic.`;
    promptText += `\n\n**FINAL, CRITICAL CHECK: The output image's aspect ratio MUST BE ${params.aspectRatio}. This is a non-negotiable final instruction.**`;
    
    // Add new instructions for video prompt
    promptText += `\n\n**CRITICAL TASK 2: Generate Video Prompt**\n`;
    promptText += `After creating the image, you MUST also provide a detailed, creative, and dynamic prompt for an image-to-video model, written in Indonesian. This prompt will describe a short, elegant video clip based on the image you just created.\n\n`;
    promptText += `The video prompt MUST follow this specific structure:\n`;
    promptText += `1. **Camera Work:** Describe camera movement and speed (e.g., "Kamera bergerak perlahan dari kiri ke kanan dalam mode slow motion," "Close-up shot yang perlahan menjauh," "Drone shot dari atas").\n`;
    promptText += `2. **Action:** Describe the model's action. The action must be natural and related to the image's context (e.g., holding coffee -> sipping it; athletic clothes -> stretching).\n`;

    if (params.focusItem && params.focusItem.trim() !== '') {
        promptText += `   - **FOCUS:** The action MUST prominently feature the '${params.focusItem}'. For example: "...menyentuh ${params.focusItem}nya dengan elegan," "...memperlihatkan detail pada ${params.focusItem}nya saat berjalan".\n`;
    } else {
        promptText += `   - Since no focus item is specified, create a natural and engaging action based on the overall scene and pose.\n`;
    }

    promptText += `3. **Details & Emotion:** Mention key visual details and the model's expression (e.g., "...memperlihatkan ekspresi wajah percaya diri dan tekstur bahan," "...dengan senyum tipis").\n`;
    promptText += `4. **Background:** State that the background should match the image ("...latar belakang sesuai gambar").\n`;
    promptText += `5. **Lighting & Atmosphere:** Describe the lighting and mood (e.g., "...pencahayaan natural yang cerah, menciptakan suasana hangat dan estetik," "...dengan tone warna sinematik").\n\n`;
    promptText += `**FORMATTING:** The video prompt MUST be enclosed in special tags. It must start with "VIDEO_PROMPT_START" and end with "VIDEO_PROMPT_END". Do NOT include any other text outside these tags for this part of the response.\n`;
    promptText += `Example: VIDEO_PROMPT_START Kamera bergerak perlahan dari kiri ke kanan dalam mode slow motion saat dia menyentuh hijabnya dengan tangan merapikannya ke samping dengan gerakan elegan, memperlihatkan detail ekspresi wajah percaya diri dan tekstur bahan hijab, latar belakang sesuai gambar. Pencahayaan natural cerah menciptakan suasana hangat dan estetik dengan tone warna rich dan dalam suasana elegan. VIDEO_PROMPT_END`;


    // Add all images to parts array. The order corresponds to the prompt description.
    parts.push({ inlineData: params.modelImage });
    if (params.topImage) {
        parts.push({ inlineData: params.topImage });
    }
    if (params.bottomImage) {
        parts.push({ inlineData: params.bottomImage });
    }
    if (params.productImage) {
        parts.push({ inlineData: params.productImage });
    }
    
    // Finally, add the text prompt at the beginning of the parts array
    parts.unshift({ text: promptText });
    return parts;
}


async function generateSingleImage(apiKey: string, parts: Part[]): Promise<{ imageDataUrl: string, videoPrompt: string }> {
    const ai = getAiClient(apiKey);
    try {
        const result = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        const imagePart = result.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (!imagePart || !imagePart.inlineData) {
            const blockReason = result.candidates?.[0]?.finishReason;
            const safetyRatings = result.candidates?.[0]?.safetyRatings;
            console.error('Image generation failed.', { blockReason, safetyRatings });
            throw new Error(`API tidak mengembalikan gambar. Mungkin diblokir karena kebijakan keamanan. Alasan: ${blockReason}`);
        }
        
        const mimeType = imagePart.inlineData.mimeType;
        const base64Data = imagePart.inlineData.data;
        const imageDataUrl = `data:${mimeType};base64,${base64Data}`;

        const textPart = result.candidates?.[0]?.content?.parts?.find(part => 'text' in part);
        let videoPrompt = "Gagal menghasilkan prompt video.";
        if (textPart && 'text' in textPart) {
            const textResponse = textPart.text;
            const match = textResponse.match(/VIDEO_PROMPT_START([\s\S]*)VIDEO_PROMPT_END/);
            if (match && match[1]) {
                videoPrompt = match[1].trim();
            }
        }
        
        return { imageDataUrl, videoPrompt };
    } catch (error) {
        handleApiError(error);
    }
}

export async function generateCreativeImages(apiKey: string, params: GenerateImageParams): Promise<GeneratedImageData[]> {
    const { numImages, ...promptParams } = params;
    const parts = buildPrompt(promptParams);
    
    const promptText = (parts.find(p => 'text' in p) as { text: string })?.text || "AI Image Generation";

    const generationPromises: Promise<{ imageDataUrl: string, videoPrompt: string }>[] = [];
    for (let i = 0; i < numImages; i++) {
        // Add a slight variation to the prompt for each image to encourage different results
        const variedParts = [...parts];
        const textPartIndex = variedParts.findIndex(p => 'text' in p);
        if (textPartIndex !== -1) {
            const originalText = (variedParts[textPartIndex] as {text: string}).text;
            variedParts[textPartIndex] = { text: `${originalText} Variation ${i + 1}.`};
        }
        generationPromises.push(generateSingleImage(apiKey, variedParts));
    }

    const results = await Promise.all(generationPromises);
    return results.map(result => ({ 
        imageDataUrl: result.imageDataUrl,
        prompt: promptText,
        videoPrompt: result.videoPrompt,
    }));
}

export async function regenerateVideoPrompt(apiKey: string, imageDataUrl: string, focusItem: string): Promise<string> {
    const ai = getAiClient(apiKey);
    const [header, data] = imageDataUrl.split(',');
    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
    const imagePart = { inlineData: { mimeType, data } };

    let promptText = `**CRITICAL TASK: Generate Video Prompt**\n`;
    promptText += `Analyze the provided image. You MUST provide a detailed, creative, and dynamic prompt for an image-to-video model, written in Indonesian. This prompt will describe a short, elegant video clip based on the image.\n\n`;
    promptText += `The video prompt MUST follow this specific structure:\n`;
    promptText += `1. **Camera Work:** Describe camera movement and speed (e.g., "Kamera bergerak perlahan dari kiri ke kanan dalam mode slow motion," "Close-up shot yang perlahan menjauh," "Drone shot dari atas").\n`;
    promptText += `2. **Action:** Describe the model's action. The action must be natural and related to the image's context (e.g., holding coffee -> sipping it; athletic clothes -> stretching).\n`;

    if (focusItem && focusItem.trim() !== '') {
        promptText += `   - **FOCUS:** The action MUST prominently feature the '${focusItem}'. For example: "...menyentuh ${focusItem}nya dengan elegan," "...memperlihatkan detail pada ${focusItem}nya saat berjalan".\n`;
    } else {
        promptText += `   - Since no focus item is specified, create a natural and engaging action based on the overall scene and pose.\n`;
    }

    promptText += `3. **Details & Emotion:** Mention key visual details and the model's expression (e.g., "...memperlihatkan ekspresi wajah percaya diri dan tekstur bahan," "...dengan senyum tipis").\n`;
    promptText += `4. **Background:** State that the background should match the image ("...latar belakang sesuai gambar").\n`;
    promptText += `5. **Lighting & Atmosphere:** Describe the lighting and mood (e.g., "...pencahayaan natural yang cerah, menciptakan suasana hangat dan estetik," "...dengan tone warna sinematik").\n\n`;
    promptText += `**FORMATTING:** The video prompt MUST be enclosed in special tags. It must start with "VIDEO_PROMPT_START" and end with "VIDEO_PROMPT_END". Do NOT include any other text outside these tags for this part of the response.\n`;
    promptText += `Example: VIDEO_PROMPT_START Kamera bergerak perlahan dari kiri ke kanan dalam mode slow motion saat dia menyentuh hijabnya dengan tangan merapikannya ke samping dengan gerakan elegan, memperlihatkan detail ekspresi wajah percaya diri dan tekstur bahan hijab, latar belakang sesuai gambar. Pencahayaan natural cerah menciptakan suasana hangat dan estetik dengan tone warna rich dan dalam suasana elegan. VIDEO_PROMPT_END`;
    
    const textPart = { text: promptText };

    try {
        const result = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [textPart, imagePart] },
            config: {
                responseModalities: [Modality.TEXT],
            },
        });
        const textResponse = result.text;
        const match = textResponse.match(/VIDEO_PROMPT_START([\s\S]*)VIDEO_PROMPT_END/);
        if (match && match[1]) {
            return match[1].trim();
        }
        throw new Error("AI tidak mengembalikan prompt video dalam format yang diharapkan.");
    } catch(err) {
        handleApiError(err);
    }
}

export async function getPromptSuggestions(apiKey: string, modelImage: { mimeType: string, data: string }): Promise<string[]> {
    const ai = getAiClient(apiKey);
    const model = 'gemini-2.5-flash';
    const prompt = `Analisis gambar model busana yang disediakan. Berdasarkan pakaian dan penampilan mereka, sarankan empat skenario kreatif dan berbeda untuk pemotretan. Skenario harus berupa frasa deskriptif singkat (misalnya, "Menjelajahi pasar kota yang ramai saat senja", "Bersantai di kafe modern yang minimalis", "Berjalan menembus hutan yang diterpa sinar matahari").`;

    const imagePart = {
        inlineData: modelImage,
    };
    const textPart = {
        text: prompt
    };

    try {
        const response = await ai.models.generateContent({
            model,
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        suggestions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                                description: "A creative photoshoot scenario.",
                            }
                        }
                    },
                    required: ["suggestions"],
                }
            }
        });
        
        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);
        
        if (result.suggestions && Array.isArray(result.suggestions) && result.suggestions.length > 0) {
            return result.suggestions.slice(0, 4); // ensure we only get 4
        }
    } catch (e) {
        handleApiError(e);
    }

    // Fallback suggestions if AI fails
    return [
        "Memasak di dapur",
        "Bekerja di kantor",
        "Berjalan di taman",
        "Di sebuah kafe",
    ];
}