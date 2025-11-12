/**
 * OCR result from text extraction
 */
export interface IOcrResult {
  text: string;
  confidence: number;
  words?: Array<{
    text: string;
    confidence: number;
    bbox: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
}

/**
 * Image data input for OCR
 */
export type ImageInput = string | Buffer | Blob | File | HTMLImageElement | HTMLCanvasElement;

/**
 * OCR Service port interface
 * Defines the contract for OCR implementations
 */
export interface IOcrService {
  /**
   * Extract text from an image
   */
  extractText(image: ImageInput): Promise<IOcrResult>;

  /**
   * Initialize the OCR service (if needed)
   */
  initialize?(): Promise<void>;

  /**
   * Cleanup resources (if needed)
   */
  terminate?(): Promise<void>;
}

