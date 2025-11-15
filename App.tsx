import React, { useState, useCallback } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { fileToBase64, padImageToAspectRatio } from './utils/fileUtils';
import { generateCreativeImages, getPromptSuggestions, regenerateVideoPrompt } from './services/geminiService';
import type { HistoryItem, AspectRatio } from './types';
import { ImageInput } from './components/ImageInput';
import { GeneratedImageCard } from './components/GeneratedImageCard';
import { ImageModal } from './components/ImageModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { ApiKeyManager } from './components/ApiKeyManager';
import { LoaderIcon } from './components/Icons';

const defaultSuggestions = [
    "Memasak di dapur",
    "Bekerja di kantor",
    "Berjalan di taman",
    "Di sebuah kafe",
];

const App: React.FC = () => {
    const [apiKey, setApiKey] = useLocalStorage<string | null>('gemini-api-key', null);
    
    const [modelImage, setModelImage] = useState<File | null>(null);
    const [topImage, setTopImage] = useState<File | null>(null);
    const [bottomImage, setBottomImage] = useState<File | null>(null);
    const [productImage, setProductImage] = useState<File | null>(null);

    const [modelPreview, setModelPreview] = useState<string | null>(null);
    const [topPreview, setTopPreview] = useState<string | null>(null);
    const [bottomPreview, setBottomPreview] = useState<string | null>(null);
    const [productPreview, setProductPreview] = useState<string | null>(null);
    
    const [focusItem, setFocusItem] = useState<string>('');
    const [customFileName, setCustomFileName] = useState<string>('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
    const [numImages, setNumImages] = useState<number>(2);
    const [prompt, setPrompt] = useState<string>('');

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [latestGeneration, setLatestGeneration] = useState<HistoryItem[]>([]);
    const [history, setHistory] = useLocalStorage<HistoryItem[]>('ai-fashion-history', []);
    
    const [promptSuggestions, setPromptSuggestions] = useState<string[]>(defaultSuggestions);
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
    const [itemToDeleteId, setItemToDeleteId] = useState<string | null>(null);

    const handleSaveApiKey = (newKey: string) => {
        setApiKey(newKey);
        setError(null); // Clear previous API-related errors
    };
    
    const handleClearApiKey = () => {
        setApiKey(null);
    };
    
    const checkApiKey = () => {
        if (!apiKey) {
            setError('Silakan atur Kunci API Anda untuk melanjutkan.');
            return false;
        }
        return true;
    };

    const handleFileChange = (setter: React.Dispatch<React.SetStateAction<File | null>>, previewSetter: React.Dispatch<React.SetStateAction<string | null>>) => (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setter(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                previewSetter(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setter(null);
            previewSetter(null);
        }
    };

    const handleModelFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setModelImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setModelPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
            
            if (!checkApiKey()) return;

            setIsSuggesting(true);
            setPromptSuggestions([]);
            try {
                const base64Image = await fileToBase64(file);
                const suggestions = await getPromptSuggestions(apiKey!, base64Image);
                setPromptSuggestions(suggestions);
            } catch (err) {
                 if (err instanceof Error) {
                    setError(err.message);
                    if (err.message.includes('API')) {
                       handleClearApiKey();
                    }
                }
                console.error("Failed to get AI suggestions", err);
                setPromptSuggestions(defaultSuggestions);
            } finally {
                setIsSuggesting(false);
            }
        } else {
            setModelImage(null);
            setModelPreview(null);
            setPromptSuggestions(defaultSuggestions);
        }
    };

    const handleRemoveModelImage = useCallback(() => {
        setModelImage(null);
        setModelPreview(null);
        setPromptSuggestions(defaultSuggestions);
    }, []);

    const handleRemoveTopImage = useCallback(() => {
        setTopImage(null);
        setTopPreview(null);
    }, []);

    const handleRemoveBottomImage = useCallback(() => {
        setBottomImage(null);
        setBottomPreview(null);
    }, []);

    const handleRemoveProductImage = useCallback(() => {
        setProductImage(null);
        setProductPreview(null);
    }, []);

    const handleGenerate = async () => {
        if (!checkApiKey() || !modelImage) {
            if (!modelImage) {
                setError('Silakan unggah gambar model untuk memulai.');
            }
            return;
        }

        setIsLoading(true);
        setError(null);
        setLatestGeneration([]);

        try {
            let modelImageBase64 = await fileToBase64(modelImage);
            modelImageBase64 = await padImageToAspectRatio(modelImageBase64, aspectRatio);
            const topImageBase64 = topImage ? await fileToBase64(topImage) : null;
            const bottomImageBase64 = bottomImage ? await fileToBase64(bottomImage) : null;
            const productImageBase64 = productImage ? await fileToBase64(productImage) : null;

            const generatedImagesData = await generateCreativeImages(apiKey!, {
                modelImage: modelImageBase64,
                topImage: topImageBase64,
                bottomImage: bottomImageBase64,
                productImage: productImageBase64,
                focusItem,
                aspectRatio,
                numImages,
                prompt,
            });

            const newHistoryItems: HistoryItem[] = generatedImagesData.map((data, index) => {
                const id = `img-${Date.now()}-${Math.random()}`;
                const trimmedFileName = customFileName.trim();
                let fileNameBase: string;

                if (trimmedFileName) {
                    fileNameBase = numImages > 1 ? `${trimmedFileName}${index + 1}` : trimmedFileName;
                } else {
                    fileNameBase = `ai-generated-${id.replace(/[^a-zA-Z0-9]/g, '-')}`;
                }
                
                return {
                    id,
                    imageDataUrl: data.imageDataUrl,
                    prompt: data.prompt,
                    videoPrompt: data.videoPrompt,
                    timestamp: Date.now(),
                    fileNameBase,
                    focusItem: focusItem,
                };
            });

            setLatestGeneration(newHistoryItems);
            setHistory(prevHistory => [...newHistoryItems, ...prevHistory]);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Terjadi kesalahan yang tidak diketahui saat pembuatan gambar.';
            setError(errorMessage);
            if (errorMessage.includes('API')) {
                handleClearApiKey();
            }
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleRegeneratePrompt = async (itemId: string) => {
        if (!checkApiKey()) return;
        setError(null);
        
        const updateItemState = (list: HistoryItem[], updateFn: (item: HistoryItem) => HistoryItem) => 
            list.map(item => item.id === itemId ? updateFn(item) : item);

        const originalItem = history.find(item => item.id === itemId);
        if (!originalItem) return;

        const setLoading = (item: HistoryItem) => ({ ...item, isGeneratingPrompt: true });
        setLatestGeneration(prev => updateItemState(prev, setLoading));
        setHistory(prev => updateItemState(prev, setLoading));

        try {
            const newVideoPrompt = await regenerateVideoPrompt(apiKey!, originalItem.imageDataUrl, originalItem.focusItem);
            
            const setSuccess = (item: HistoryItem) => ({ ...item, videoPrompt: newVideoPrompt, isGeneratingPrompt: false });
            setLatestGeneration(prev => updateItemState(prev, setSuccess));
            setHistory(prev => updateItemState(prev, setSuccess));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Gagal membuat ulang prompt.';
            setError(errorMessage);
            if (errorMessage.includes('API')) {
                handleClearApiKey();
            }
            const setErrorState = (item: HistoryItem) => ({ ...item, isGeneratingPrompt: false });
            setLatestGeneration(prev => updateItemState(prev, setErrorState));
            setHistory(prev => updateItemState(prev, setErrorState));
        }
    };

    const handleDeleteRequest = useCallback((id: string) => {
        setItemToDeleteId(id);
    }, []);

    const handleConfirmDelete = useCallback(() => {
        if (!itemToDeleteId) return;
        setHistory(prev => prev.filter(item => item.id !== itemToDeleteId));
        setLatestGeneration(prev => prev.filter(item => item.id !== itemToDeleteId));
        setItemToDeleteId(null);
    }, [itemToDeleteId, setHistory]);

    const handleCancelDelete = useCallback(() => {
        setItemToDeleteId(null);
    }, []);

    const handleDownloadImage = useCallback((item: HistoryItem) => {
        const baseFileName = item.fileNameBase || `ai-generated-${item.id.replace(/[^a-zA-Z0-9]/g, '-')}`;
        const imageLink = document.createElement('a');
        imageLink.href = item.imageDataUrl;
        imageLink.download = `${baseFileName}.png`;
        document.body.appendChild(imageLink);
        imageLink.click();
        document.body.removeChild(imageLink);

        const promptBlob = new Blob([item.videoPrompt], { type: 'text/plain;charset=utf-8' });
        const promptUrl = URL.createObjectURL(promptBlob);
        const promptLink = document.createElement('a');
        promptLink.href = promptUrl;
        promptLink.download = `${baseFileName}.txt`;
        document.body.appendChild(promptLink);
        promptLink.click();
        document.body.removeChild(promptLink);
        URL.revokeObjectURL(promptUrl);
    }, []);

    const handleZoomImage = useCallback((imageUrl: string) => {
        setModalImageUrl(imageUrl);
    }, []);

    const handleCloseModal = useCallback(() => {
        setModalImageUrl(null);
    }, []);

    const controlsDisabled = !apiKey;

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8 relative">
                    <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
                        AI pengubah pose
                    </h1>
                    <p className="mt-2 text-lg text-gray-400">
                        Unggah model, tambahkan pakaian, dan biarkan AI menciptakan visual baru yang menakjubkan.
                    </p>
                </header>
                
                <ApiKeyManager
                    apiKey={apiKey}
                    onSave={handleSaveApiKey}
                    onClear={handleClearApiKey}
                    errorMessage={error}
                />

                <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <aside className={`lg:col-span-4 bg-gray-800/50 p-6 rounded-2xl border border-gray-700 shadow-lg ${controlsDisabled ? 'opacity-50 pointer-events-none' : ''}`}>
                        <h2 className="text-2xl font-bold mb-6 text-purple-300">Kontrol</h2>
                        <div className="space-y-6">
                            <ImageInput label="1. Gambar Model" onChange={handleModelFileChange} previewUrl={modelPreview} onRemove={handleRemoveModelImage} />
                            <div>
                                <label htmlFor="focus-item" className="block text-sm font-medium text-gray-300">
                                    1a. Fokus Utama (Opsional)
                                </label>
                                <input
                                    type="text"
                                    id="focus-item"
                                    name="focus-item"
                                    className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm placeholder-gray-400"
                                    placeholder="misalnya: hijab, kemeja, celana"
                                    value={focusItem}
                                    onChange={(e) => setFocusItem(e.target.value)}
                                />
                                <p className="mt-1 text-xs text-gray-500">Bantu AI fokus pada item utama untuk prompt video.</p>
                            </div>
                             <div>
                                <label htmlFor="file-name" className="block text-sm font-medium text-gray-300">
                                    1b. Nama File (Opsional)
                                </label>
                                <input
                                    type="text"
                                    id="file-name"
                                    name="file-name"
                                    className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm placeholder-gray-400"
                                    placeholder="misalnya: hijab"
                                    value={customFileName}
                                    onChange={(e) => setCustomFileName(e.target.value)}
                                />
                                <p className="mt-1 text-xs text-gray-500">Jika diisi, nama file unduhan akan menggunakan ini.</p>
                            </div>
                            <ImageInput label="2. Atasan (Opsional)" onChange={handleFileChange(setTopImage, setTopPreview)} previewUrl={topPreview} onRemove={handleRemoveTopImage} />
                            <ImageInput label="3. Bawahan (Opsional)" onChange={handleFileChange(setBottomImage, setBottomPreview)} previewUrl={bottomPreview} onRemove={handleRemoveBottomImage} />
                            <ImageInput label="4. Produk (Opsional)" onChange={handleFileChange(setProductImage, setProductPreview)} previewUrl={productPreview} onRemove={handleRemoveProductImage} />

                            <div>
                                <label className="block text-sm font-medium text-gray-300">5. Rasio Aspek</label>
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    <button onClick={() => setAspectRatio('9:16')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${aspectRatio === '9:16' ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                                        Potret (9:16)
                                    </button>
                                    <button onClick={() => setAspectRatio('16:9')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${aspectRatio === '16:9' ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                                        Lanskap (16:9)
                                    </button>
                                </div>
                            </div>
                            
                            <div>
                                <label htmlFor="num-images" className="block text-sm font-medium text-gray-300">6. Jumlah Gambar</label>
                                <input
                                    type="range"
                                    id="num-images"
                                    min="1"
                                    max="10"
                                    value={numImages}
                                    onChange={(e) => setNumImages(parseInt(e.target.value))}
                                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer mt-2 accent-purple-500"
                                />
                                <div className="text-center text-sm text-gray-400 mt-1">{numImages}</div>
                            </div>

                            <div>
                                <label htmlFor="prompt" className="block text-sm font-medium text-gray-300">
                                    7. Prompt (Opsional)
                                </label>
                                <textarea
                                    id="prompt"
                                    name="prompt"
                                    rows={3}
                                    className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm placeholder-gray-400"
                                    placeholder="misalnya, Di sebuah kafe, atau biarkan AI menyarankan ide!"
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                />
                                <div className="mt-2 flex flex-wrap gap-2 min-h-[26px]">
                                    {isSuggesting ? (
                                        <div className="text-sm text-gray-400 flex items-center w-full">
                                            <LoaderIcon className="animate-spin mr-2 h-4 w-4" />
                                            AI sedang menghasilkan ide prompt...
                                        </div>
                                    ) : (
                                        promptSuggestions.map((suggestion) => (
                                            <button
                                                key={suggestion}
                                                type="button"
                                                onClick={() => setPrompt(suggestion)}
                                                className="px-3 py-1 text-xs font-medium text-gray-300 bg-gray-700 rounded-full hover:bg-gray-600 transition-colors"
                                            >
                                                {suggestion}
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>

                            <button
                                onClick={handleGenerate}
                                disabled={isLoading || !modelImage}
                                className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 transition-all transform hover:scale-105"
                            >
                                {isLoading && <LoaderIcon className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />}
                                {isLoading ? 'Menghasilkan...' : 'Hasilkan Gambar'}
                            </button>
                            {error && !error.includes('API') && <p className="text-sm text-red-400 mt-2">{error}</p>}
                        </div>
                    </aside>

                    <section className="lg:col-span-8">
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold mb-4 text-purple-300">Generasi Terbaru</h2>
                            {isLoading && (
                                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
                                    {[...Array(numImages)].map((_, i) => (
                                        <div key={i} className="aspect-w-9 aspect-h-16 bg-gray-800 rounded-lg animate-pulse flex items-center justify-center">
                                           <LoaderIcon className="w-10 h-10 text-gray-600 animate-spin" />
                                        </div>
                                    ))}
                                </div>
                            )}
                            {!isLoading && latestGeneration.length === 0 && !controlsDisabled && (
                                <div className="text-center py-12 px-6 bg-gray-800/50 rounded-2xl border border-dashed border-gray-700">
                                    <p className="text-gray-400">Gambar yang Anda hasilkan akan muncul di sini.</p>
                                </div>
                            )}
                             {!isLoading && latestGeneration.length === 0 && controlsDisabled && (
                                <div className="text-center py-12 px-6 bg-gray-800/50 rounded-2xl border border-dashed border-gray-700">
                                    <p className="text-gray-400">Masukkan kunci API Anda di atas untuk memulai.</p>
                                </div>
                            )}
                            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
                                {latestGeneration.map((item) => (
                                    <GeneratedImageCard
                                        key={item.id}
                                        item={item}
                                        onDownload={handleDownloadImage}
                                        onDelete={handleDeleteRequest}
                                        onZoom={handleZoomImage}
                                        onRegeneratePrompt={handleRegeneratePrompt}
                                    />
                                ))}
                            </div>
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold mb-4 text-purple-300">Riwayat</h2>
                             {history.length > 0 ? (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                                    {history.map((item) => (
                                        <GeneratedImageCard
                                            key={item.id}
                                            item={item}
                                            onDownload={handleDownloadImage}
                                            onDelete={handleDeleteRequest}
                                            onZoom={handleZoomImage}
                                            onRegeneratePrompt={handleRegeneratePrompt}
                                            isHistory
                                        />
                                    ))}
                                </div>
                             ) : (
                                <div className="text-center py-12 px-6 bg-gray-800/50 rounded-2xl border border-dashed border-gray-700">
                                    <p className="text-gray-400">Generasi masa lalu Anda akan disimpan di sini.</p>
                                </div>
                             )}
                        </div>
                    </section>
                </main>
            </div>
            <ImageModal 
                isOpen={!!modalImageUrl}
                onClose={handleCloseModal}
                imageUrl={modalImageUrl}
            />
            <ConfirmationModal
                isOpen={!!itemToDeleteId}
                onClose={handleCancelDelete}
                onConfirm={handleConfirmDelete}
                title="Konfirmasi Hapus"
            >
                Apakah Anda yakin ingin menghapus gambar ini secara permanen? Tindakan ini tidak dapat diurungkan.
            </ConfirmationModal>
        </div>
    );
};

export default App;
