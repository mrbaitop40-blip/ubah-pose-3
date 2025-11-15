import React, { useState } from 'react';
import { KeyIcon, CheckCircleIcon, ExternalLinkIcon } from './Icons';

interface ApiKeyManagerProps {
  apiKey: string | null;
  onSave: (apiKey: string) => void;
  onClear: () => void;
  errorMessage?: string | null;
}

export const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({ apiKey, onSave, onClear, errorMessage }) => {
  const [apiKeyInput, setApiKeyInput] = useState('');

  const handleSave = () => {
    if (apiKeyInput.trim()) {
      onSave(apiKeyInput.trim());
      setApiKeyInput('');
    }
  };

  if (apiKey) {
    return (
      <div className="bg-green-900/50 border border-green-700 text-green-300 px-4 py-3 rounded-lg relative mb-6 flex items-center justify-between shadow-md">
        <div className="flex items-center">
          <CheckCircleIcon className="w-6 h-6 mr-3 flex-shrink-0" />
          <p className="text-sm sm:text-base">Kunci API Google Gemini Anda telah diatur.</p>
        </div>
        <button
          onClick={onClear}
          className="bg-gray-700 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-md transition-colors text-sm whitespace-nowrap"
        >
          Ubah Kunci
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 border border-purple-700/50 p-4 sm:p-6 rounded-2xl mb-8 shadow-lg">
      <div className="flex items-start">
        <KeyIcon className="w-8 h-8 mr-4 text-purple-400 flex-shrink-0 mt-1" />
        <div>
          <h2 id="api-key-section-title" className="text-lg font-bold text-white">
            Atur Kunci API Google Gemini Anda
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Untuk memulai, masukkan kunci API Anda. Kunci Anda disimpan dengan aman di browser Anda dan tidak pernah dibagikan.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        <input
          type="password"
          id="api-key-input"
          value={apiKeyInput}
          onChange={(e) => setApiKeyInput(e.target.value)}
          className="flex-grow bg-gray-700 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm placeholder-gray-500 px-3 py-2"
          placeholder="Masukkan kunci API Anda di sini"
          aria-labelledby="api-key-section-title"
        />
        <button
          type="button"
          className="flex-shrink-0 inline-flex justify-center items-center py-2 px-6 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500"
          onClick={handleSave}
          disabled={!apiKeyInput.trim()}
        >
          Simpan Kunci
        </button>
      </div>
       {(errorMessage && errorMessage.includes('API')) && <p className="text-sm text-red-400 mt-2">{errorMessage}</p>}
      <a 
        href="https://aistudio.google.com/app/apikey" 
        target="_blank" 
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center text-sm text-purple-400 hover:text-purple-300"
      >
        Dapatkan kunci API gratis di Google AI Studio
        <ExternalLinkIcon className="ml-1.5 h-4 w-4"/>
      </a>
    </div>
  );
};
