import { TesseractAdapter, type ITesseractConfig } from '../infrastructure/ocr/TesseractAdapter';
import { VisionAdapter, type IVisionConfig } from '../infrastructure/ocr/VisionAdapter';
import { ImageProcessor, type EnhancementMode } from '../infrastructure/image/ImageProcessor';
import { VerifyDocument } from '../application/usecases/VerifyDocument';
import type { IVerificationResult } from '../application/types/VerificationResult';
import type { IOcrService } from '../domain/ports/IOcrService';

export type ImageInput = string | Buffer | Blob | File | HTMLImageElement | HTMLCanvasElement;

export interface IVerifierConfig {
  ocrProvider?: 'tesseract' | 'vision' | 'custom';
  tesseractConfig?: ITesseractConfig;
  visionConfig?: IVisionConfig;
  enhancementMode?: EnhancementMode; // 'none' | 'opencv' | 'canvas'
}

/**
 * Simplified Document ID Verifier for POC
 */
export class DocIdVerifier {
  private verifyUseCase: VerifyDocument;
  private ocrService: IOcrService;
  private imageProcessor: ImageProcessor;
  private isInitialized = false;

  constructor(config: IVerifierConfig = {}) {
    const ocrProvider = config.ocrProvider || 'tesseract';
    const enhancementMode = config.enhancementMode || 'none';

    // Initialize OCR service based on provider
    if (ocrProvider === 'vision') {
      if (!config.visionConfig) {
        throw new Error('visionConfig is required when using vision OCR provider');
      }
      this.ocrService = new VisionAdapter(config.visionConfig);
      console.log('💫 use Vision API');
    } else {
      // Default to Tesseract
      this.ocrService = new TesseractAdapter(config.tesseractConfig);
      console.log('💫 use Tesseract');
    }

    this.imageProcessor = new ImageProcessor(enhancementMode);
    this.verifyUseCase = new VerifyDocument(this.imageProcessor, this.ocrService);
  }

  /**
   * 動態設置圖像增強模式
   */
  setEnhancementMode(mode: EnhancementMode): void {
    this.imageProcessor.setEnhancementMode(mode);
  }

  /**
   * 取得當前圖像增強模式
   */
  getEnhancementMode(): EnhancementMode {
    return this.imageProcessor.getEnhancementMode();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.ocrService.initialize) {
      await this.ocrService.initialize();
    }
    this.isInitialized = true;
  }

  async verify(image: ImageInput): Promise<IVerificationResult> {
    await this.ensureInitialized();
    return this.verifyUseCase.execute(image);
  }

  async terminate(): Promise<void> {
    if (this.ocrService.terminate) {
      await this.ocrService.terminate();
    }
    this.isInitialized = false;
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }
}
