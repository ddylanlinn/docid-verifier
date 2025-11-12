import { createWorker, type Worker, type RecognizeResult } from 'tesseract.js';
import type { IOcrService, IOcrResult, ImageInput } from '../../domain/ports/IOcrService';

/**
 * Tesseract configuration
 */
export interface ITesseractConfig {
  lang?: string;
  workerPath?: string;
  langPath?: string;
  corePath?: string;
}

/**
 * Tesseract.js adapter implementing IOcrService
 */
export class TesseractAdapter implements IOcrService {
  private worker: Worker | null = null;
  private isInitialized = false;
  private config: ITesseractConfig;

  constructor(config: ITesseractConfig = {}) {
    this.config = {
      lang: config.lang || 'chi_tra+eng', // Traditional Chinese + English
      workerPath: config.workerPath,
      langPath: config.langPath,
      corePath: config.corePath,
    };
  }

  /**
   * Initialize Tesseract worker
   */
  async initialize(): Promise<void> {
    if (this.isInitialized && this.worker) {
      return;
    }

    try {
      this.worker = await createWorker(this.config.lang, undefined, {
        workerPath: this.config.workerPath,
        langPath: this.config.langPath,
        corePath: this.config.corePath,
      });

      this.isInitialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize Tesseract worker: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Extract text from image using Tesseract
   */
  async extractText(image: ImageInput): Promise<IOcrResult> {
    if (!this.isInitialized || !this.worker) {
      await this.initialize();
    }

    if (!this.worker) {
      throw new Error('Tesseract worker not initialized');
    }

    try {
      const result: RecognizeResult = await this.worker.recognize(image);

      // Extract words with bounding boxes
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
      throw new Error(
        `OCR extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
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

