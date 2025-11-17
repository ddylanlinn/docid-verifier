/**
 * Processed image result
 */
export interface IProcessedImage {
  data: ImageData | Buffer;
  width: number;
  height: number;
  aspectRatio: number;
  sharpness: number;
  isValid: boolean;
  errors: string[];
}

/**
 * Image quality metrics
 */
export interface IImageQualityMetrics {
  sharpness: number;
  isSharp: boolean;
  aspectRatio: number;
  isValidAspectRatio: boolean;
  width: number;
  height: number;
}

/**
 * Image input types
 */
export type ImageInput =
  | string
  | Buffer
  | Blob
  | File
  | HTMLImageElement
  | HTMLCanvasElement
  | ImageData;

/**
 * Image Processor port interface
 * Defines the contract for image processing implementations
 */
export interface IImageProcessor {
  /**
   * Process and validate an image
   */
  processImage(image: ImageInput): Promise<IProcessedImage>;

  /**
   * Calculate image sharpness (Laplacian variance)
   */
  calculateSharpness(image: ImageInput): Promise<number>;

  /**
   * Validate aspect ratio for document ID
   * Taiwan ID standard: 85.6mm × 53.98mm (ratio ≈ 1.585)
   */
  validateAspectRatio(width: number, height: number): boolean;

  /**
   * Enhance image contrast for better OCR
   */
  enhanceContrast(image: ImageInput): Promise<ImageData | Buffer>;

  /**
   * Rotate image based on EXIF or detected orientation
   */
  correctOrientation(image: ImageInput): Promise<ImageInput>;

  /**
   * Get comprehensive image quality metrics
   */
  getQualityMetrics(image: ImageInput): Promise<IImageQualityMetrics>;
}

