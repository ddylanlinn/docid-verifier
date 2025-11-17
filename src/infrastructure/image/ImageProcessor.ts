/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  IImageProcessor,
  IProcessedImage,
  IImageQualityMetrics,
  ImageInput,
} from '../../domain/ports/IImageProcessor';
import cv from '@techstark/opencv-js';

/**
 * Enhanced Image processor with OpenCV.js integration
 */
export class ImageProcessor implements IImageProcessor {
  private isNode: boolean;
  private cvReady = false;

  constructor() {
    this.isNode = typeof window === 'undefined';

    // 在瀏覽器環境初始化 OpenCV
    if (!this.isNode) {
      void this.initializeOpenCV();
    }
  }

  /**
   * 初始化 OpenCV.js（簡化版）
   */
  private async initializeOpenCV(): Promise<void> {
    try {
      if (cv && typeof cv.Mat === 'function') {
        this.cvReady = true;
        return;
      }

      // 等待 10 秒（POC 版本）
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          clearInterval(checkInterval);
          this.cvReady = false;
          resolve();
        }, 10000);

        const checkInterval = setInterval(() => {
          if (cv && typeof cv.Mat === 'function') {
            clearTimeout(timeout);
            clearInterval(checkInterval);
            this.cvReady = true;
            resolve();
          }
        }, 200);
      });
    } catch {
      this.cvReady = false;
    }
  }

  /**
   * 處理圖像：載入 + 預處理增強
   */
  async processImage(image: ImageInput): Promise<IProcessedImage> {
    const { imageData, width, height } = await this.loadImage(image);
    const aspectRatio = width / height;

    try {
      // OpenCV
      const enhanced = this.enhanceWithOpenCV(imageData as ImageData);
      const sharpness = this.calculateSharpnessWithOpenCV(enhanced);
      console.log('✅ Using OpenCV enhancement');

      // Canvas API
      // const enhanced = this.enhanceWithCanvas(imageData);
      // const sharpness = this.calculateSharpnessWithCanvas(enhanced);
      // console.log('✅ Using Canvas API enhancement');
      return {
        data: enhanced,
        width,
        height,
        aspectRatio,
        sharpness,
        isValid: true,
        errors: [],
      };
    } catch (error) {
      console.warn('⚠️ Canvas API processing failed:', error);
    }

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

  /**
   * 使用 OpenCV 增強圖像（針對 OCR 優化）
   */
  private enhanceWithOpenCV(imageData: ImageData): ImageData {
    if (!cv) throw new Error('OpenCV not initialized');

    let src: any = null;
    let gray: any = null;
    let denoised: any = null;
    let binary: any = null;
    let morphed: any = null;

    try {
      // 1. 從 ImageData 建立 Mat
      src = cv.matFromImageData(imageData);

      // 2. 灰階化
      gray = new cv.Mat();
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

      // 3. 降噪（去除雜訊）
      denoised = new cv.Mat();
      cv.GaussianBlur(gray, denoised, new cv.Size(3, 3), 0);

      // 4. 自適應二值化（最重要：將文字與背景分離）
      binary = new cv.Mat();
      cv.adaptiveThreshold(
        denoised,
        binary,
        255,
        cv.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv.THRESH_BINARY,
        11, // blockSize: 局部區域大小
        2 // C: 常數調整值
      );

      // 5. 形態學操作：閉運算（填補文字斷裂）
      morphed = new cv.Mat();
      const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
      cv.morphologyEx(binary, morphed, cv.MORPH_CLOSE, kernel);
      kernel.delete();

      // 6. 轉回 ImageData
      const canvas = document.createElement('canvas');
      canvas.width = imageData.width;
      canvas.height = imageData.height;
      canvas.id = `opencv-temp-${Date.now()}`;
      document.body.appendChild(canvas);

      try {
        // 將 Mat 繪製到 canvas
        cv.imshow(canvas.id, morphed);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }

        // 從 canvas 取得增強後的 ImageData
        const enhancedImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        return enhancedImageData;
      } finally {
        // 清理臨時 canvas
        document.body.removeChild(canvas);
      }
    } finally {
      // 清理記憶體（重要！）
      if (src) src.delete();
      if (gray) gray.delete();
      if (denoised) denoised.delete();
      if (binary) binary.delete();
      if (morphed) morphed.delete();
    }
  }

  /**
   * 使用 OpenCV 計算圖像清晰度（Laplacian 方差）
   */
  private calculateSharpnessWithOpenCV(imageData: ImageData): number {
    if (!cv) return 100;

    let src: any = null;
    let gray: any = null;
    let laplacian: any = null;

    try {
      src = cv.matFromImageData(imageData);
      gray = new cv.Mat();
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

      // 計算 Laplacian（邊緣檢測）
      laplacian = new cv.Mat();
      cv.Laplacian(gray, laplacian, cv.CV_64F);

      // 計算方差（方差越高 = 越清晰）
      const mean = new cv.Mat();
      const stddev = new cv.Mat();
      cv.meanStdDev(laplacian, mean, stddev);

      const variance = stddev.data64F[0] * stddev.data64F[0];
      mean.delete();
      stddev.delete();

      // 正規化到 0-100
      const normalizedSharpness = Math.min(100, variance / 10);

      return normalizedSharpness;
    } catch (error) {
      console.warn('⚠️ Sharpness calculation failed:', error);
      return 100;
    } finally {
      if (src) src.delete();
      if (gray) gray.delete();
      if (laplacian) laplacian.delete();
    }
  }

  /**
   * 使用 Canvas API 增強圖像（不依賴 OpenCV）
   */
  private enhanceWithCanvas(imageData: ImageData): ImageData {
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // 1. 繪製原始圖像
    ctx.putImageData(imageData, 0, 0);

    // 2. 灰階化
    const grayImageData = this.toGrayscale(imageData);
    ctx.putImageData(grayImageData, 0, 0);

    // 3. 增強對比度（CLAHE 模擬）
    const contrastEnhanced = this.enhanceContrastCanvas(grayImageData);
    ctx.putImageData(contrastEnhanced, 0, 0);

    // 4. 銳化
    const sharpened = this.sharpenCanvas(contrastEnhanced);
    ctx.putImageData(sharpened, 0, 0);

    // 5. 二值化（Otsu's method 模擬）
    const binary = this.binarizeCanvas(sharpened);

    return binary;
  }

  /**
   * 灰階化
   */
  private toGrayscale(imageData: ImageData): ImageData {
    const data = new Uint8ClampedArray(imageData.data);

    for (let i = 0; i < data.length; i += 4) {
      // 使用 ITU-R BT.601 加權灰階轉換
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      data[i] = gray; // R
      data[i + 1] = gray; // G
      data[i + 2] = gray; // B
      // data[i + 3] 保持不變（Alpha）
    }

    return new ImageData(data, imageData.width, imageData.height);
  }

  /**
   * 增強對比度（直方圖均衡化）
   */
  private enhanceContrastCanvas(imageData: ImageData): ImageData {
    const data = new Uint8ClampedArray(imageData.data);
    const histogram = new Array(256).fill(0);

    // 1. 計算直方圖
    for (let i = 0; i < data.length; i += 4) {
      histogram[data[i]]++;
    }

    // 2. 計算累積分佈函數（CDF）
    const cdf = new Array(256).fill(0);
    cdf[0] = histogram[0];
    for (let i = 1; i < 256; i++) {
      cdf[i] = cdf[i - 1] + histogram[i];
    }

    // 3. 正規化 CDF
    const cdfMin = cdf.find((val) => val > 0) || 0;
    const totalPixels = imageData.width * imageData.height;
    const lookupTable = new Array(256);

    for (let i = 0; i < 256; i++) {
      lookupTable[i] = Math.round(((cdf[i] - cdfMin) / (totalPixels - cdfMin)) * 255);
    }

    // 4. 應用查找表
    for (let i = 0; i < data.length; i += 4) {
      const newValue = lookupTable[data[i]];
      data[i] = newValue;
      data[i + 1] = newValue;
      data[i + 2] = newValue;
    }

    return new ImageData(data, imageData.width, imageData.height);
  }

  /**
   * 銳化（Unsharp Masking）
   */
  private sharpenCanvas(imageData: ImageData): ImageData {
    const data = new Uint8ClampedArray(imageData.data);
    const { width, height } = imageData;

    // 銳化核心
    const kernel = [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ];

    const result = new Uint8ClampedArray(data.length);
    result.set(data);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let sum = 0;

        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pixelIndex = ((y + ky) * width + (x + kx)) * 4;
            sum += data[pixelIndex] * kernel[ky + 1][kx + 1];
          }
        }

        const index = (y * width + x) * 4;
        const value = Math.max(0, Math.min(255, sum));
        result[index] = value;
        result[index + 1] = value;
        result[index + 2] = value;
      }
    }

    return new ImageData(result, width, height);
  }

  /**
   * 二值化（Otsu's method）
   */
  private binarizeCanvas(imageData: ImageData): ImageData {
    const data = new Uint8ClampedArray(imageData.data);
    const histogram = new Array(256).fill(0);

    // 計算直方圖
    for (let i = 0; i < data.length; i += 4) {
      histogram[data[i]]++;
    }

    // Otsu's method：尋找最佳閾值
    const total = imageData.width * imageData.height;
    let sum = 0;
    for (let i = 0; i < 256; i++) {
      sum += i * histogram[i];
    }

    let sumB = 0;
    let wB = 0;
    let wF = 0;
    let maxVariance = 0;
    let threshold = 0;

    for (let t = 0; t < 256; t++) {
      wB += histogram[t];
      if (wB === 0) continue;

      wF = total - wB;
      if (wF === 0) break;

      sumB += t * histogram[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;

      const variance = wB * wF * (mB - mF) * (mB - mF);

      if (variance > maxVariance) {
        maxVariance = variance;
        threshold = t;
      }
    }

    // 應用閾值
    for (let i = 0; i < data.length; i += 4) {
      const value = data[i] > threshold ? 255 : 0;
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
    }

    return new ImageData(data, imageData.width, imageData.height);
  }

  /**
   * 使用 Canvas API 計算清晰度
   */
  private calculateSharpnessWithCanvas(imageData: ImageData): number {
    const data = imageData.data;
    const { width, height } = imageData;

    // 簡化的 Laplacian 方差計算
    let sum = 0;
    let count = 0;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        const center = data[idx];

        // 4-鄰域 Laplacian
        const top = data[((y - 1) * width + x) * 4];
        const bottom = data[((y + 1) * width + x) * 4];
        const left = data[(y * width + (x - 1)) * 4];
        const right = data[(y * width + (x + 1)) * 4];

        const laplacian = Math.abs(4 * center - top - bottom - left - right);
        sum += laplacian * laplacian;
        count++;
      }
    }

    const variance = count > 0 ? sum / count : 0;
    const normalizedSharpness = Math.min(100, variance / 1000);

    return normalizedSharpness;
  }

  /**
   * 計算圖像清晰度（對外接口）
   */
  async calculateSharpness(image: ImageInput): Promise<number> {
    if (!this.isNode && this.cvReady && cv) {
      const { imageData } = await this.loadImage(image);
      return this.calculateSharpnessWithOpenCV(imageData as ImageData);
    }
    return 100;
  }

  validateAspectRatio(width: number, height: number): boolean {
    // 台灣身分證標準尺寸比例：85.6mm × 53.98mm ≈ 1.585
    const ratio = width / height;
    const expectedRatio = 1.585;
    const tolerance = 0.2;
    return Math.abs(ratio - expectedRatio) < tolerance;
  }

  /**
   * 增強對比度
   */
  async enhanceContrast(image: ImageInput): Promise<ImageData | Buffer> {
    const { imageData } = await this.loadImage(image);

    if (!this.isNode && this.cvReady && cv && imageData instanceof ImageData) {
      try {
        return this.enhanceWithOpenCV(imageData);
      } catch (error) {
        console.warn('⚠️ OpenCV contrast enhancement failed:', error);
      }
    }

    return imageData;
  }

  correctOrientation(image: ImageInput): Promise<ImageInput> {
    // TODO: 實作 EXIF 方向校正
    return Promise.resolve(image);
  }

  async getQualityMetrics(image: ImageInput): Promise<IImageQualityMetrics> {
    const { width, height } = await this.loadImage(image);
    const aspectRatio = width / height;
    const sharpness = await this.calculateSharpness(image);

    return {
      sharpness,
      isSharp: sharpness > 50,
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
   * Load image in Node.js environment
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
