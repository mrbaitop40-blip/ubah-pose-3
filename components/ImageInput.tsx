import React from 'react';
import { UploadIcon, XCircleIcon } from './Icons';

interface ImageInputProps {
  label: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  previewUrl: string | null;
  onRemove: () => void;
}

export const ImageInput: React.FC<ImageInputProps> = ({ label, onChange, previewUrl, onRemove }) => {
  const inputId = `file-upload-${label.replace(/\s+/g, '-').toLowerCase()}`;

  const handleRemoveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onRemove();
    // Clear the file input value so the same file can be re-uploaded
    const inputElement = document.getElementById(inputId) as HTMLInputElement;
    if (inputElement) {
      inputElement.value = '';
    }
     const fallbackInputElement = document.getElementById(`${inputId}-fallback`) as HTMLInputElement;
    if (fallbackInputElement) {
        fallbackInputElement.value = '';
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
      <div className="group mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md relative aspect-video bg-gray-700/50 hover:border-purple-400 transition-colors">
        {previewUrl ? (
          <>
            <img src={previewUrl} alt="Preview" className="object-contain h-full w-full absolute inset-0" />
            <button
              onClick={handleRemoveClick}
              className="absolute top-2 right-2 p-1 bg-gray-900/60 rounded-full text-white hover:bg-red-500/80 backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 transform hover:scale-110"
              aria-label="Hapus gambar"
            >
              <XCircleIcon className="w-6 h-6" />
            </button>
          </>
        ) : (
          <div className="space-y-1 text-center">
             <UploadIcon className="mx-auto h-12 w-12 text-gray-500" />
            <div className="flex text-sm text-gray-400">
              <label htmlFor={inputId} className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-purple-400 hover:text-purple-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-900 focus-within:ring-purple-500 px-1">
                <span>Unggah file</span>
                <input id={inputId} name={inputId} type="file" className="sr-only" onChange={onChange} accept="image/png, image/jpeg, image/webp" />
              </label>
              <p className="pl-1">atau seret dan lepas</p>
            </div>
            <p className="text-xs text-gray-500">PNG, JPG, WEBP hingga 10MB</p>
          </div>
        )}
         <input id={`${inputId}-fallback`} name={`${inputId}-fallback`} type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={onChange} accept="image/png, image/jpeg, image/webp" />
      </div>
    </div>
  );
};