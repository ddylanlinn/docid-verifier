import { createWorker, type Worker, type RecognizeResult, PSM } from 'tesseract.js';
import type { IOcrService, IOcrResult, ImageInput } from '../../domain/ports/IOcrService';

/**
 * Simplified Tesseract configuration for POC
 */
export interface ITesseractConfig {
  lang?: string;
  workerPath?: string;
  langPath?: string;
  corePath?: string;
}

/**
 * Simplified Tesseract adapter for POC
 */
export class TesseractAdapter implements IOcrService {
  private worker: Worker | null = null;
  private isInitialized = false;
  private config: ITesseractConfig;

  constructor(config: ITesseractConfig = {}) {
    this.config = {
      lang: config.lang || 'chi_tra+eng',
      workerPath: config.workerPath,
      corePath: config.corePath,
      langPath: config.langPath,
    };
  }

  async initialize(): Promise<void> {
    if (this.isInitialized && this.worker) return;

    try {
      const options: {
        workerPath?: string;
        langPath?: string;
        corePath?: string;
      } = {};

      if (this.config.workerPath) options.workerPath = this.config.workerPath;
      if (this.config.langPath) options.langPath = this.config.langPath;
      if (this.config.corePath) options.corePath = this.config.corePath;

      this.worker = await createWorker(this.config.lang, undefined, options);
      this.isInitialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize Tesseract: ${error instanceof Error ? error.message : 'Unknown'}`
      );
    }
  }

  async extractText(image: ImageInput): Promise<IOcrResult> {
    if (!this.isInitialized || !this.worker) {
      await this.initialize();
    }

    if (!this.worker) {
      throw new Error('Tesseract worker not initialized');
    }

    try {
      const tesseractImage = this.convertImageForTesseract(image);
      await this.worker.setParameters({
        tessedit_pageseg_mode: PSM.AUTO,
        // tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789民國年月日',
      });

      const result: RecognizeResult = await this.worker.recognize(tesseractImage);

      const words = result.data.words.map((word) => ({
        text: word.text,
        confidence: word.confidence,
        bbox: {
          x: word.bbox.x0,
          y: word.bbox.y0,
          width: word.bbox.x1 - word.bbox.x0,
          height: word.bbox.y1 - word.bbox.y0,
        },
      }));

      return {
        text: result.data.text.trim(),
        confidence: result.data.confidence,
        words,
      };
    } catch (error) {
      throw new Error(`OCR failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
  }

  /**
   * Convert image input to a format Tesseract.js can handle
   * Tesseract.js supports: File, Blob, HTMLImageElement, HTMLCanvasElement, base64 string, Buffer (Node.js)
   */
  private convertImageForTesseract(image: ImageInput): ImageInput {
    const isBrowser = typeof window !== 'undefined';

    // If it's already a supported type, return as-is
    if (
      typeof image === 'string' ||
      image instanceof File ||
      image instanceof Blob ||
      image instanceof HTMLImageElement ||
      image instanceof HTMLCanvasElement ||
      (!isBrowser && typeof Buffer !== 'undefined' && Buffer.isBuffer(image))
    ) {
      return image;
    }

    // Handle ImageData (browser only) - convert to HTMLCanvasElement
    if (isBrowser && typeof ImageData !== 'undefined') {
      // Check if it's ImageData by checking for ImageData-specific properties
      if (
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
        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }
        ctx.putImageData(imageData, 0, 0);
        return canvas;
      }
    }

    // If we can't convert it, throw an error
    const errorMsg = `Unsupported image format. Received type: ${typeof image}, constructor: ${image?.constructor?.name}. Tesseract.js supports File, Blob, HTMLImageElement, HTMLCanvasElement, base64 string, or Buffer (Node.js)`;
    throw new Error(errorMsg);
  }

  /**
   * Terminate worker and cleanup resources
   */
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }

  /**
   * Check if worker is initialized
   */
  isReady(): boolean {
    return this.isInitialized && this.worker !== null;
  }
}
