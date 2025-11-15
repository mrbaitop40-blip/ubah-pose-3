import type { AspectRatio } from '../types';

export const fileToBase64 = (file: File): Promise<{mimeType: string, data: string}> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [header, data] = result.split(',');
      const mimeType = header.match(/:(.*?);/)?.[1] || 'application/octet-stream';
      resolve({ mimeType, data });
    };
    reader.onerror = error => reject(error);
  });
};


export const padImageToAspectRatio = (
    imageSrc: { mimeType: string, data: string },
    targetAspectRatioString: AspectRatio
): Promise<{ mimeType: string, data: string }> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const targetAspectRatio = targetAspectRatioString === '16:9' ? 16 / 9 : 9 / 16;
            const imageAspectRatio = img.width / img.height;

            // Use a tolerance to avoid padding for minor differences
            if (Math.abs(targetAspectRatio - imageAspectRatio) < 0.01) {
                resolve(imageSrc); // No padding needed
                return;
            }

            const canvas = document.createElement('canvas');
            let canvasWidth, canvasHeight;

            // Use a base dimension for the longer side for consistency
            const longSide = 1280;
            if (targetAspectRatio > 1) { // Landscape
                canvasWidth = longSide;
                canvasHeight = Math.round(longSide / targetAspectRatio);
            } else { // Portrait
                canvasHeight = longSide;
                canvasWidth = Math.round(longSide * targetAspectRatio);
            }

            canvas.width = canvasWidth;
            canvas.height = canvasHeight;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            // Fill with a neutral gray background. This signals to the AI
            // that this area is meant to be filled (outpainting).
            ctx.fillStyle = '#808080';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Calculate dimensions to draw the image centered, maintaining its aspect ratio
            let drawWidth = canvas.width;
            let drawHeight = Math.round(drawWidth / imageAspectRatio);

            if (drawHeight > canvas.height) {
                drawHeight = canvas.height;
                drawWidth = Math.round(drawHeight * imageAspectRatio);
            }

            const x = (canvas.width - drawWidth) / 2;
            const y = (canvas.height - drawHeight) / 2;

            ctx.drawImage(img, x, y, drawWidth, drawHeight);
            
            // Use JPEG for efficiency as it's a common format for photos
            const dataUrl = canvas.toDataURL('image/jpeg', 0.9); // 0.9 quality
            const [header, data] = dataUrl.split(',');
            const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
            resolve({ mimeType, data });
        };
        img.onerror = (err) => reject(err);
        img.src = `data:${imageSrc.mimeType};base64,${imageSrc.data}`;
    });
};