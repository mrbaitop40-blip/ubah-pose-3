import React, { useState } from 'react';
import type { HistoryItem } from '../types';
import { DownloadIcon, TrashIcon, ZoomInIcon, CopyIcon, CheckIcon, LoaderIcon } from './Icons';

interface GeneratedImageCardProps {
  item: HistoryItem;
  onDownload: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onZoom: (imageDataUrl: string) => void;
  onRegeneratePrompt: (id: string) => void;
  isHistory?: boolean;
}

const PROMPT_FAILED_TEXT = "Gagal menghasilkan prompt video.";

export const GeneratedImageCard: React.FC<GeneratedImageCardProps> = ({ item, onDownload, onDelete, onZoom, onRegeneratePrompt, isHistory = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent zoom from triggering
    if (!item.videoPrompt) return;
    navigator.clipboard.writeText(item.videoPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000); // Reset after 2s
    }, (err) => {
      console.error('Could not copy text: ', err);
    });
  };

  const handleRegenerate = (e: React.MouseEvent) => {
      e.stopPropagation();
      onRegeneratePrompt(item.id);
  }
  
  return (
    <div className={`group relative overflow-hidden rounded-lg shadow-lg ${isHistory ? 'aspect-w-1 aspect-h-1' : 'aspect-w-9 aspect-h-16'}`}>
      <img src={item.imageDataUrl} alt="Generated model" className="object-cover w-full h-full" />
      <div 
        className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-2 text-center"
        onClick={() => onZoom(item.imageDataUrl)}
      >
        {/* Top action buttons */}
        <div className="flex justify-center space-x-2 self-end">
          <button
            onClick={(e) => { e.stopPropagation(); onDownload(item); }}
            className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30 backdrop-blur-sm transition-colors transform hover:scale-110"
            aria-label="Unduh gambar"
          >
            <DownloadIcon className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
            className="p-2 bg-red-500/50 rounded-full text-white hover:bg-red-500/70 backdrop-blur-sm transition-colors transform hover:scale-110"
            aria-label="Hapus gambar"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
        
        {/* Bottom video prompt section */}
        <div className="w-full p-2 bg-black/40 rounded-md backdrop-blur-sm">
            {item.isGeneratingPrompt ? (
                <div className="flex items-center justify-center gap-2 text-xs text-gray-200">
                    <LoaderIcon className="w-4 h-4 animate-spin" />
                    <span>Membuat ulang prompt...</span>
                </div>
            ) : item.videoPrompt === PROMPT_FAILED_TEXT ? (
                <>
                    <p className="text-xs text-red-300 mb-2">{item.videoPrompt}</p>
                    <button
                        onClick={handleRegenerate}
                        className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium text-yellow-200 bg-yellow-600/50 rounded-full hover:bg-yellow-600/80 transition-colors"
                    >
                        Buat Ulang Prompt
                    </button>
                </>
            ) : (
                <>
                    <p className="text-xs text-gray-200 mb-2 line-clamp-3" title={item.videoPrompt}>
                        {item.videoPrompt}
                    </p>
                    <button
                        onClick={handleCopy}
                        className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium text-purple-200 bg-purple-600/50 rounded-full hover:bg-purple-600/80 transition-colors"
                        aria-label="Salin prompt video"
                    >
                        {copied ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
                        <span>{copied ? 'Disalin!' : 'Salin Prompt'}</span>
                    </button>
                </>
            )}
        </div>
      </div>
       <button
            onClick={() => onZoom(item.imageDataUrl)}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-3 bg-white/20 rounded-full text-white hover:bg-white/30 backdrop-blur-sm transition-all transform scale-0 group-hover:scale-110 opacity-0 group-hover:opacity-100"
            aria-label="Perbesar gambar"
          >
            <ZoomInIcon className="w-8 h-8" />
        </button>
    </div>
  );
};