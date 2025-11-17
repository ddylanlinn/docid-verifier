import type {
  IImageProcessor,
  IProcessedImage,
  IImageQualityMetrics,
  ImageInput,
} from '../../domain/ports/IImageProcessor';

/**
 * Simplified Image processor for POC
 */
export class ImageProcessor implements IImageProcessor {
  private isNode: boolean;

  constructor() {
    this.isNode = typeof window === 'undefined';
  }

  /**
   * Simplified: Just load and return basic info
   */
  async processImage(image: ImageInput): Promise<IProcessedImage> {
    const { imageData, width, height } = await this.loadImage(image);
    const aspectRatio = width / height;

    return {
      data: imageData,
      width,
      height,
      aspectRatio,
      sharpness: 100,
      isValid: true,
      errors: [],
    };
  }

  calculateSharpness(_image: ImageInput): Promise<number> {
    return Promise.resolve(100);
  }

  validateAspectRatio(_width: number, _height: number): boolean {
    return true;
  }

  async enhanceContrast(image: ImageInput): Promise<ImageData | Buffer> {
    const { imageData } = await this.loadImage(image);
    return imageData;
  }

  correctOrientation(image: ImageInput): Promise<ImageInput> {
    return Promise.resolve(image);
  }

  async getQualityMetrics(image: ImageInput): Promise<IImageQualityMetrics> {
    const { width, height } = await this.loadImage(image);
    return {
      sharpness: 100,
      isSharp: true,
      aspectRatio: width / height,
      isValidAspectRatio: true,
      width,
      height,
    };
  }

  /**
   * Load image and convert to processable format (simplified)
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
   * Load image in browser environment (simplified)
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

    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);

    return {
      imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
      width: canvas.width,
      height: canvas.height,
    };
  }

  private loadImageFromUrl(url: string): Promise<HTMLImageElement> {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = (): void => resolve(img);
      img.onerror = (): void => reject(new Error('Failed to load image'));
      img.src = url;
    });
  }

  /**
   * Load image in Node.js environment (simplified)
   */
  private async loadImageNode(
    image: ImageInput
  ): Promise<{ imageData: Buffer; width: number; height: number }> {
    if (typeof Buffer === 'undefined') {
      throw new Error('Buffer is not available');
    }

    try {
      const sharp = await import('sharp');
      let buffer: Buffer;

      if (typeof image === 'string') {
        if (image.startsWith('data:')) {
          buffer = Buffer.from(image.split(',')[1], 'base64');
        } else {
          buffer = Buffer.from(image);
        }
      } else if (Buffer.isBuffer(image)) {
        buffer = image;
      } else {
        throw new Error('Unsupported image type for Node.js');
      }

      const sharpInstance = sharp.default(buffer);
      const metadata = await sharpInstance.metadata();

      return {
        imageData: buffer,
        width: metadata.width || 0,
        height: metadata.height || 0,
      };
    } catch (error) {
      throw new Error(
        `Failed to load image: ${error instanceof Error ? error.message : 'Unknown'}`
      );
    }
  }
}
