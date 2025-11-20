import type { IOcrService, IOcrResult, ImageInput } from '../../domain/ports/IOcrService';

/**
 * Google Cloud Vision API configuration
 */
export interface IVisionConfig {
  /**
   * Google Cloud API Key (required)
   * Get it from: https://console.cloud.google.com/apis/credentials
   */
  apiKey: string;
  /**
   * Language hints for OCR (e.g., 'zh-TW', 'en')
   */
  languageHints?: string[];
  /**
   * Custom API endpoint (optional, defaults to Google Vision API)
   */
  apiEndpoint?: string;
}

/**
 * Google Cloud Vision OCR adapter using REST API
 * Works in both browser and Node.js environments
 */
export class VisionAdapter implements IOcrService {
  private config: IVisionConfig;
  private apiEndpoint: string;

  constructor(config: IVisionConfig) {
    if (!config.apiKey) {
      throw new Error('Google Vision API Key is required. Get it from Google Cloud Console.');
    }

    this.config = {
      apiKey: config.apiKey,
      languageHints: config.languageHints || ['zh-TW', 'en'],
      apiEndpoint: config.apiEndpoint,
    };

    this.apiEndpoint =
      config.apiEndpoint || `https://vision.googleapis.com/v1/images:annotate?key=${config.apiKey}`;
  }

  /**
   * Initialize (no-op for REST API)
   */
  initialize(): Promise<void> {
    return Promise.resolve();
  }

  /**
   * Extract text from image using Google Vision REST API
   */
  async extractText(image: ImageInput): Promise<IOcrResult> {
    try {
      // Convert image to base64
      const base64Content = await this.convertToBase64(image);

      // Prepare request
      const requestBody = {
        requests: [
          {
            image: {
              content: base64Content,
            },
            features: [
              {
                type: 'TEXT_DETECTION',
              },
            ],
            imageContext: {
              languageHints: this.config.languageHints,
            },
          },
        ],
      };

      // Call Google Vision API
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Google Vision API error: ${response.status} ${errorText}`);
      }

      const result = await response.json();

      // Handle API errors
      if (result.responses?.[0]?.error) {
        throw new Error(
          `Google Vision API error: ${result.responses[0].error.message || 'Unknown error'}`
        );
      }

      // Extract text annotations
      const textAnnotations = result.responses?.[0]?.textAnnotations;
      if (!textAnnotations || textAnnotations.length === 0) {
        return {
          text: '',
          confidence: 0,
          words: [],
        };
      }

      // First annotation contains full text
      const fullText = textAnnotations[0].description || '';

      // Remaining annotations are words
      const words = textAnnotations.slice(1).map((annotation: any) => {
        const vertices = annotation.boundingPoly?.vertices || [];
        if (vertices.length < 2) {
          return {
            text: annotation.description || '',
            confidence: 90,
            bbox: { x: 0, y: 0, width: 0, height: 0 },
          };
        }

        const xCoords = vertices.map((v: any) => v.x || 0);
        const yCoords = vertices.map((v: any) => v.y || 0);
        const minX = Math.min(...xCoords);
        const minY = Math.min(...yCoords);
        const maxX = Math.max(...xCoords);
        const maxY = Math.max(...yCoords);

        return {
          text: annotation.description || '',
          confidence: 90,
          bbox: {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
          },
        };
      });

      return {
        text: fullText.trim(),
        confidence: 95,
        words,
      };
    } catch (error) {
      throw new Error(`OCR failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  }

  /**
   * Convert image to base64 string
   */
  private async convertToBase64(image: ImageInput): Promise<string> {
    // Handle string (already base64 or data URL)
    if (typeof image === 'string') {
      if (image.startsWith('data:')) {
        return image.split(',')[1];
      }
      return image;
    }

    // Browser environment
    if (typeof window !== 'undefined') {
      return this.convertToBase64Browser(image);
    }

    // Node.js environment
    return this.convertToBase64Node(image);
  }

  /**
   * Convert image to base64 in browser
   */
  private async convertToBase64Browser(image: ImageInput): Promise<string> {
    // Handle Blob/File
    if (image instanceof Blob || image instanceof File) {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = (): void => {
          const result = reader.result;
          if (typeof result === 'string') {
            const base64 = result.includes(',') ? result.split(',')[1] : result;
            resolve(base64);
          } else {
            reject(new Error('Failed to read file as base64'));
          }
        };
        reader.onerror = (): void => reject(new Error('FileReader error'));
        reader.readAsDataURL(image);
      });
    }

    // Handle HTMLImageElement
    if (image instanceof HTMLImageElement) {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to get canvas context');
      ctx.drawImage(image, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1];
    }

    // Handle HTMLCanvasElement
    if (image instanceof HTMLCanvasElement) {
      return image.toDataURL('image/png').split(',')[1];
    }

    // Handle ImageData
    if (
      typeof image === 'object' &&
      image !== null &&
      'data' in image &&
      'width' in image &&
      'height' in image &&
      image.data instanceof Uint8ClampedArray
    ) {
      const imageData = image as unknown as ImageData;
      const canvas = document.createElement('canvas');
      canvas.width = imageData.width;
      canvas.height = imageData.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to get canvas context');
      ctx.putImageData(imageData, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1];
    }

    throw new Error('Unsupported image type in browser');
  }

  /**
   * Convert image to base64 in Node.js
   */
  private async convertToBase64Node(image: ImageInput): Promise<string> {
    if (typeof Buffer === 'undefined') {
      throw new Error('Buffer not available');
    }

    // Handle Buffer
    if (Buffer.isBuffer(image)) {
      return image.toString('base64');
    }

    throw new Error('Unsupported image type in Node.js');
  }

  /**
   * Cleanup (no-op for REST API)
   */
  terminate(): Promise<void> {
    return Promise.resolve();
  }

  /**
   * Check if ready (always true for REST API)
   */
  isReady(): boolean {
    return true;
  }
}
