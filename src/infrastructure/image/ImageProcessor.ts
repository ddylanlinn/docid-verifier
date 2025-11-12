import type {
  IImageProcessor,
  IProcessedImage,
  IImageQualityMetrics,
  ImageInput,
} from '../../domain/ports/IImageProcessor';

/**
 * Image processor using Canvas API (Browser) and Sharp (Node.js)
 */
export class ImageProcessor implements IImageProcessor {
  // Taiwan ID card standard aspect ratio: 85.6mm × 53.98mm ≈ 1.585
  private static readonly TAIWAN_ID_ASPECT_RATIO = 1.585;
  private static readonly ASPECT_RATIO_TOLERANCE = 0.15; // ±15%

  // Sharpness threshold (Laplacian variance)
  private static readonly SHARPNESS_THRESHOLD = 100;

  // Maximum image dimension for processing (to avoid memory issues)
  private static readonly MAX_DIMENSION = 2000;

  private isNode: boolean;

  constructor() {
    this.isNode = typeof window === 'undefined';
  }

  /**
   * Process and validate an image
   */
  async processImage(image: ImageInput): Promise<IProcessedImage> {
    const errors: string[] = [];

    try {
      // Load image and get dimensions
      const { imageData, width, height } = await this.loadImage(image);

      // Calculate aspect ratio
      const aspectRatio = width / height;

      // Validate aspect ratio
      const isValidAspectRatio = this.validateAspectRatio(width, height);
      if (!isValidAspectRatio) {
        errors.push(
          `INVALID_ASPECT_RATIO: Expected ~${ImageProcessor.TAIWAN_ID_ASPECT_RATIO}, got ${aspectRatio.toFixed(2)}`
        );
      }

      // Calculate sharpness
      const sharpness = await this.calculateSharpnessFromImageData(imageData, width, height);
      const isSharp = sharpness >= ImageProcessor.SHARPNESS_THRESHOLD;
      if (!isSharp) {
        errors.push(`IMAGE_TOO_BLURRY: Sharpness ${sharpness.toFixed(2)} < ${ImageProcessor.SHARPNESS_THRESHOLD}`);
      }

      return {
        data: imageData,
        width,
        height,
        aspectRatio,
        sharpness,
        isValid: errors.length === 0,
        errors,
      };
    } catch (error) {
      errors.push(`IMAGE_PROCESSING_ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new Error(errors.join('; '));
    }
  }

  /**
   * Calculate image sharpness using Laplacian variance
   */
  async calculateSharpness(image: ImageInput): Promise<number> {
    const { imageData, width, height } = await this.loadImage(image);
    return this.calculateSharpnessFromImageData(imageData, width, height);
  }

  /**
   * Validate aspect ratio for Taiwan ID card
   */
  validateAspectRatio(width: number, height: number): boolean {
    const ratio = width / height;
    const expectedRatio = ImageProcessor.TAIWAN_ID_ASPECT_RATIO;
    const tolerance = ImageProcessor.ASPECT_RATIO_TOLERANCE;

    const minRatio = expectedRatio * (1 - tolerance);
    const maxRatio = expectedRatio * (1 + tolerance);

    return ratio >= minRatio && ratio <= maxRatio;
  }

  /**
   * Enhance image contrast using histogram equalization
   */
  async enhanceContrast(image: ImageInput): Promise<ImageData | Buffer> {
    const { imageData, width, height } = await this.loadImage(image);

    if (this.isNode) {
      // Node.js: use Sharp if available
      return this.enhanceContrastNode(imageData as Buffer);
    }

    // Browser: use Canvas API
    return this.enhanceContrastBrowser(imageData as ImageData, width, height);
  }

  /**
   * Correct image orientation based on EXIF
   */
  async correctOrientation(image: ImageInput): Promise<ImageInput> {
    // For POC, return as-is
    // In production, would read EXIF and rotate accordingly
    return image;
  }

  /**
   * Get comprehensive image quality metrics
   */
  async getQualityMetrics(image: ImageInput): Promise<IImageQualityMetrics> {
    const { imageData, width, height } = await this.loadImage(image);
    const aspectRatio = width / height;
    const sharpness = await this.calculateSharpnessFromImageData(imageData, width, height);

    return {
      sharpness,
      isSharp: sharpness >= ImageProcessor.SHARPNESS_THRESHOLD,
      aspectRatio,
      isValidAspectRatio: this.validateAspectRatio(width, height),
      width,
      height,
    };
  }

  /**
   * Load image and convert to processable format
   */
  private async loadImage(
    image: ImageInput
  ): Promise<{ imageData: ImageData | Buffer; width: number; height: number }> {
    if (this.isNode) {
      return this.loadImageNode(image);
    }
    return this.loadImageBrowser(image);
  }

  /**
   * Load image in browser environment
   */
  private async loadImageBrowser(
    image: ImageInput
  ): Promise<{ imageData: ImageData; width: number; height: number }> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to get canvas 2D context');
    }

    let img: HTMLImageElement;

    if (typeof image === 'string') {
      // Base64 or URL
      img = await this.loadImageFromUrl(image);
    } else if (image instanceof HTMLImageElement) {
      img = image;
    } else if (image instanceof HTMLCanvasElement) {
      canvas.width = image.width;
      canvas.height = image.height;
      ctx.drawImage(image, 0, 0);
      return {
        imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
        width: canvas.width,
        height: canvas.height,
      };
    } else if (image instanceof Blob || image instanceof File) {
      const url = URL.createObjectURL(image);
      img = await this.loadImageFromUrl(url);
      URL.revokeObjectURL(url);
    } else {
      throw new Error('Unsupported image input type');
    }

    // Resize if too large
    const scale = Math.min(
      1,
      ImageProcessor.MAX_DIMENSION / Math.max(img.width, img.height)
    );

    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return {
      imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
      width: canvas.width,
      height: canvas.height,
    };
  }

  /**
   * Load image from URL
   */
  private loadImageFromUrl(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = url;
    });
  }

  /**
   * Load image in Node.js environment using Sharp
   */
  private async loadImageNode(
    image: ImageInput
  ): Promise<{ imageData: Buffer; width: number; height: number }> {
    try {
      // Dynamic import of Sharp (optional dependency)
      const sharp = await import('sharp');

      let buffer: Buffer;

      if (typeof image === 'string') {
        // Base64 or file path
        if (image.startsWith('data:')) {
          const base64Data = image.split(',')[1];
          buffer = Buffer.from(base64Data, 'base64');
        } else {
          buffer = Buffer.from(image);
        }
      } else if (Buffer.isBuffer(image)) {
        buffer = image;
      } else {
        throw new Error('Unsupported image input type for Node.js');
      }

      const sharpInstance = sharp.default(buffer);
      const metadata = await sharpInstance.metadata();

      // Resize if too large
      const scale = Math.min(
        1,
        ImageProcessor.MAX_DIMENSION / Math.max(metadata.width || 0, metadata.height || 0)
      );

      if (scale < 1) {
        const resized = await sharpInstance
          .resize(Math.round((metadata.width || 0) * scale))
          .toBuffer();
        const resizedMetadata = await sharp.default(resized).metadata();
        return {
          imageData: resized,
          width: resizedMetadata.width || 0,
          height: resizedMetadata.height || 0,
        };
      }

      return {
        imageData: buffer,
        width: metadata.width || 0,
        height: metadata.height || 0,
      };
    } catch (error) {
      throw new Error(
        `Failed to load image in Node.js: ${error instanceof Error ? error.message : 'Unknown error'}. Make sure Sharp is installed.`
      );
    }
  }

  /**
   * Calculate sharpness from ImageData using Laplacian variance
   */
  private calculateSharpnessFromImageData(
    imageData: ImageData | Buffer,
    width: number,
    height: number
  ): number {
    // Convert to grayscale and calculate Laplacian variance
    const grayscale = this.toGrayscale(imageData, width, height);
    return this.laplacianVariance(grayscale, width, height);
  }

  /**
   * Convert image to grayscale
   */
  private toGrayscale(imageData: ImageData | Buffer, width: number, height: number): number[] {
    const gray = new Array(width * height);

    if (Buffer.isBuffer(imageData)) {
      // For Buffer, assume RGB or RGBA format
      const channels = imageData.length / (width * height);
      for (let i = 0; i < width * height; i++) {
        const offset = i * channels;
        gray[i] = 0.299 * imageData[offset] + 0.587 * imageData[offset + 1] + 0.114 * imageData[offset + 2];
      }
    } else {
      // For ImageData (RGBA)
      for (let i = 0; i < width * height; i++) {
        const offset = i * 4;
        gray[i] =
          0.299 * imageData.data[offset] +
          0.587 * imageData.data[offset + 1] +
          0.114 * imageData.data[offset + 2];
      }
    }

    return gray;
  }

  /**
   * Calculate Laplacian variance for sharpness detection
   */
  private laplacianVariance(gray: number[], width: number, height: number): number {
    // Laplacian kernel
    const kernel = [0, 1, 0, 1, -4, 1, 0, 1, 0];

    const laplacian: number[] = [];

    // Apply Laplacian filter
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = (y + ky) * width + (x + kx);
            const kernelIdx = (ky + 1) * 3 + (kx + 1);
            sum += gray[idx] * kernel[kernelIdx];
          }
        }
        laplacian.push(sum);
      }
    }

    // Calculate variance
    if (laplacian.length === 0) return 0;

    const mean = laplacian.reduce((a, b) => a + b, 0) / laplacian.length;
    const variance =
      laplacian.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / laplacian.length;

    return variance;
  }

  /**
   * Enhance contrast in browser using histogram equalization
   */
  private enhanceContrastBrowser(
    imageData: ImageData,
    width: number,
    height: number
  ): ImageData {
    const data = imageData.data;
    const histogram = new Array(256).fill(0);

    // Build histogram
    for (let i = 0; i < data.length; i += 4) {
      const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      histogram[gray]++;
    }

    // Calculate CDF (Cumulative Distribution Function)
    const cdf = new Array(256);
    cdf[0] = histogram[0];
    for (let i = 1; i < 256; i++) {
      cdf[i] = cdf[i - 1] + histogram[i];
    }

    // Normalize CDF
    const cdfMin = cdf.find((val) => val > 0) || 0;
    const totalPixels = width * height;

    const equalizeMap = cdf.map((val) =>
      Math.round(((val - cdfMin) / (totalPixels - cdfMin)) * 255)
    );

    // Apply equalization
    const enhanced = new ImageData(width, height);
    for (let i = 0; i < data.length; i += 4) {
      const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      const newGray = equalizeMap[gray];

      enhanced.data[i] = newGray;
      enhanced.data[i + 1] = newGray;
      enhanced.data[i + 2] = newGray;
      enhanced.data[i + 3] = data[i + 3]; // Alpha
    }

    return enhanced;
  }

  /**
   * Enhance contrast in Node.js using Sharp
   */
  private async enhanceContrastNode(imageData: Buffer): Promise<Buffer> {
    try {
      const sharp = await import('sharp');
      return await sharp.default(imageData).normalize().toBuffer();
    } catch (error) {
      // If Sharp fails, return original
      return imageData;
    }
  }
}

