import { TesseractAdapter, type ITesseractConfig } from '../infrastructure/ocr/TesseractAdapter';
import { ImageProcessor } from '../infrastructure/image/ImageProcessor';
import { VerifyDocument } from '../application/usecases/VerifyDocument';
import type {
  IVerificationResult,
  ITaiwanIdVerificationResult,
} from '../application/types/VerificationResult';
import type { IImageQualityMetrics } from '../domain/ports/IImageProcessor';

/**
 * Image input type
 */
export type ImageInput = string | Buffer | Blob | File | HTMLImageElement | HTMLCanvasElement;

/**
 * Verifier configuration
 */
export interface IVerifierConfig {
  /**
   * OCR provider type
   */
  ocrProvider?: 'tesseract' | 'custom';

  /**
   * Tesseract-specific configuration
   */
  tesseractConfig?: ITesseractConfig;
}

/**
 * Document ID Verifier
 * Main class for document verification
 */
export class DocIdVerifier {
  private verifyUseCase: VerifyDocument;
  private ocrService: TesseractAdapter;
  private imageProcessor: ImageProcessor;
  private isInitialized = false;

  constructor(config: IVerifierConfig = {}) {
    // Initialize OCR service
    if (config.ocrProvider === 'custom') {
      throw new Error('Custom OCR provider not yet implemented');
    }

    this.ocrService = new TesseractAdapter(config.tesseractConfig);
    this.imageProcessor = new ImageProcessor();
    this.verifyUseCase = new VerifyDocument(this.imageProcessor, this.ocrService);
  }

  /**
   * Initialize the verifier (loads OCR workers)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    await this.ocrService.initialize();
    this.isInitialized = true;
  }

  /**
   * Verify a document (auto-detect type)
   */
  async verify(image: ImageInput): Promise<IVerificationResult> {
    await this.ensureInitialized();
    return this.verifyUseCase.execute(image);
  }

  /**
   * Verify Taiwan ID specifically
   */
  async verifyTaiwanId(image: ImageInput): Promise<ITaiwanIdVerificationResult> {
    await this.ensureInitialized();
    return this.verifyUseCase.verifyTaiwanId(image);
  }

  /**
   * Get image quality metrics without full verification
   */
  async getImageQuality(image: ImageInput): Promise<IImageQualityMetrics> {
    return this.imageProcessor.getQualityMetrics(image);
  }

  /**
   * Cleanup resources
   */
  async terminate(): Promise<void> {
    await this.ocrService.terminate();
    this.isInitialized = false;
  }

  /**
   * Check if verifier is initialized
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Ensure verifier is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }
}

