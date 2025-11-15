export interface HistoryItem {
  id: string;
  imageDataUrl: string;
  prompt: string;
  videoPrompt: string;
  timestamp: number;
  fileNameBase: string;
  focusItem: string;
  isGeneratingPrompt?: boolean;
}

export type AspectRatio = '9:16' | '16:9';

export interface GenerateImageParams {
  modelImage: { mimeType: string, data: string };
  topImage: { mimeType: string, data:string } | null;
  bottomImage: { mimeType: string, data: string } | null;
  productImage: { mimeType: string, data: string } | null;
  focusItem: string;
  aspectRatio: AspectRatio;
  numImages: number;
  prompt: string;
}

export interface GeneratedImageData {
    imageDataUrl: string;
    prompt: string;
    videoPrompt: string;
}