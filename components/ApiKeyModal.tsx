import React, { useState, useEffect } from 'react';
import { ExternalLinkIcon } from './Icons';

interface ApiKeyModalProps {
  isOpen: boolean;
  onSave: (apiKey: string) => void;
  currentApiKey: string | null;
  errorMessage?: string | null;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onSave, currentApiKey, errorMessage }) => {
  const [apiKeyInput, setApiKeyInput] = useState('');

  useEffect(() => {
    if (isOpen) {
        // We don't pre-fill the input for security, but you could show '•••••••' if a key exists
        setApiKeyInput('');
    }
  }, [isOpen, currentApiKey]);

  const handleSave = () => {
    if (apiKeyInput.trim()) {
      onSave(apiKeyInput.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      aria-modal="true"
      role="dialog"
      aria-labelledby="api-key-modal-title"
    >
      <div
        className="relative bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4 border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center">
          <h3 id="api-key-modal-title" className="text-lg font-medium leading-6 text-white">
            Masukkan Kunci API Google Gemini Anda
          </h3>
          <div className="mt-2 text-left">
            <p className="text-sm text-gray-400 mb-4">
              Aplikasi ini membutuhkan kunci API Google Gemini untuk berfungsi. Kunci Anda disimpan dengan aman di browser Anda dan tidak pernah dibagikan.
            </p>
            <label htmlFor="api-key-input" className="block text-sm font-medium text-gray-300">
                Kunci API
            </label>
             <input
                type="password"
                id="api-key-input"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="mt-1 block w-full bg-gray-700 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm placeholder-gray-400"
                placeholder="Masukkan kunci API Anda di sini"
             />
             {errorMessage && <p className="text-sm text-red-400 mt-2">{errorMessage}</p>}
             <a 
                href="https://aistudio.google.com/app/apikey" 
                target="_blank" 
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center text-sm text-purple-400 hover:text-purple-300"
             >
                Dapatkan kunci API di Google AI Studio
                <ExternalLinkIcon className="ml-1.5 h-4 w-4"/>
             </a>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
            onClick={handleSave}
            disabled={!apiKeyInput.trim()}
          >
            Simpan Kunci
          </button>
        </div>
      </div>
    </div>
  );
};