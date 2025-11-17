import { TesseractAdapter, type ITesseractConfig } from '../infrastructure/ocr/TesseractAdapter';
import { ImageProcessor } from '../infrastructure/image/ImageProcessor';
import { VerifyDocument } from '../application/usecases/VerifyDocument';
import type {
  IVerificationResult,
  ITaiwanIdVerificationResult,
} from '../application/types/VerificationResult';

export type ImageInput = string | Buffer | Blob | File | HTMLImageElement | HTMLCanvasElement;

export interface IVerifierConfig {
  ocrProvider?: 'tesseract' | 'custom';
  tesseractConfig?: ITesseractConfig;
}

/**
 * Simplified Document ID Verifier for POC
 */
export class DocIdVerifier {
  private verifyUseCase: VerifyDocument;
  private ocrService: TesseractAdapter;
  private isInitialized = false;

  constructor(config: IVerifierConfig = {}) {
    if (config.ocrProvider === 'custom') {
      throw new Error('Custom OCR provider not implemented');
    }

    this.ocrService = new TesseractAdapter(config.tesseractConfig);
    const imageProcessor = new ImageProcessor();
    this.verifyUseCase = new VerifyDocument(imageProcessor, this.ocrService);
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    await this.ocrService.initialize();
    this.isInitialized = true;
  }

  async verify(image: ImageInput): Promise<IVerificationResult> {
    await this.ensureInitialized();
    return this.verifyUseCase.execute(image);
  }

  async verifyTaiwanId(image: ImageInput): Promise<ITaiwanIdVerificationResult> {
    await this.ensureInitialized();
    return this.verifyUseCase.verifyTaiwanId(image);
  }

  async terminate(): Promise<void> {
    await this.ocrService.terminate();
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

