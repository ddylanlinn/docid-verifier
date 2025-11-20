/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  IImageProcessor,
  IProcessedImage,
  IImageQualityMetrics,
  ImageInput,
} from '../../domain/ports/IImageProcessor';
import cv from '@techstark/opencv-js';

export type EnhancementMode = 'none' | 'opencv' | 'canvas';

/**
 * Enhanced Image processor with OpenCV.js integration
 */
export class ImageProcessor implements IImageProcessor {
  private isNode: boolean;
  private cvReady = false;
  private enhancementMode: EnhancementMode;

  constructor(enhancementMode: EnhancementMode = 'none') {
    this.isNode = typeof window === 'undefined';
    this.enhancementMode = enhancementMode;

    // 在瀏覽器環境初始化 OpenCV
    if (!this.isNode) {
      void this.initializeOpenCV();
    }
  }

  setEnhancementMode(mode: EnhancementMode): void {
    this.enhancementMode = mode;
  }

  getEnhancementMode(): EnhancementMode {
    return this.enhancementMode;
  }

  /**
   * 初始化 OpenCV.js
   */
  private async initializeOpenCV(): Promise<void> {
    try {
      if (cv && typeof cv.Mat === 'function') {
        this.cvReady = true;
        return;
      }

      // 等待 10 秒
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

    if (this.enhancementMode === 'none') {
      console.log('✅ Using original image');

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

    // 使用 OpenCV
    if (this.enhancementMode === 'opencv') {
      try {
        if (!this.cvReady || !cv) {
          throw new Error('OpenCV not ready');
        }
        const enhanced = this.enhanceWithOpenCV(imageData as ImageData);
        const sharpness = this.calculateSharpnessWithOpenCV(enhanced);
        console.log('✅ Using OpenCV enhancement');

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
        console.warn('⚠️ OpenCV enhancement failed, using original:', error);
      }
    }

    // 使用 Canvas API
    if (this.enhancementMode === 'canvas') {
      try {
        const enhanced = this.enhanceWithCanvas(imageData as ImageData);
        const sharpness = this.calculateSharpnessWithCanvas(enhanced);
        console.log('✅ Using Canvas API enhancement');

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
        console.warn('⚠️ Canvas enhancement failed, using original:', error);
      }
    }

    // Fallback: 返回原始圖像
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

  private enhanceWithOpenCV(imageData: ImageData): ImageData {
    if (!cv) throw new Error('OpenCV not initialized');

    let src: any = null;
    let resized: any = null;
    let gray: any = null;
    let denoised: any = null;
    let rgba: any = null;

    try {
      // 1. ImageData -> Mat
      src = cv.matFromImageData(imageData);

      // 2. 小幅放大 (約 1.3~1.5 倍就好)
      const scale = 1.4;
      resized = new cv.Mat();
      cv.resize(src, resized, new cv.Size(0, 0), scale, scale, cv.INTER_CUBIC);

      // 3. 灰階 (灰階化)
      gray = new cv.Mat();
      cv.cvtColor(resized, gray, cv.COLOR_RGBA2GRAY);

      // 4. 溫和去噪：雙邊濾波 (保留文字邊界)
      denoised = new cv.Mat();
      cv.bilateralFilter(gray, denoised, 3, 50, 50);

      // ⚠️ 這裡暫時不做 equalizeHist / threshold
      // 讓 Tesseract 自己決定二值化

      // 5. GRAY -> RGBA
      rgba = new cv.Mat();
      cv.cvtColor(denoised, rgba, cv.COLOR_GRAY2RGBA);

      // 6. 丟回 canvas 變成 ImageData
      const canvas = document.createElement('canvas');
      canvas.width = rgba.cols;
      canvas.height = rgba.rows;
      canvas.id = `opencv-temp-${Date.now()}`;
      document.body.appendChild(canvas);

      try {
        cv.imshow(canvas.id, rgba);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Failed to get canvas context');

        return ctx.getImageData(0, 0, canvas.width, canvas.height);
      } finally {
        document.body.removeChild(canvas);
      }
    } finally {
      if (src) src.delete();
      if (resized) resized.delete();
      if (gray) gray.delete();
      if (denoised) denoised.delete();
      if (rgba) rgba.delete();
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

  private enhanceWithCanvas(imageData: ImageData): ImageData {
    const canvas = document.createElement('canvas');
    
    // 1. 放大：Canvas 縮放演算法通常不如 OpenCV，但還是放大一點比較好識別
    const scale = 1.5;
    canvas.width = Math.round(imageData.width * scale);
    canvas.height = Math.round(imageData.height * scale);
    const ctx = canvas.getContext('2d');

    if (!ctx) throw new Error('Failed to get canvas context');

    // 使用高品質縮放
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 繪製並放大
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = imageData.width;
    tempCanvas.height = imageData.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) throw new Error('Failed to get temp canvas context');
    tempCtx.putImageData(imageData, 0, 0);

    ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);

    // 取出放大後的影像
    let processed = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // 2. 灰階化
    processed = this.toGrayscale(processed);

    // 3. 亮度調整 (稍微調亮，避免太暗)
    processed = this.enhanceBrightness(processed, 10);

    // 4. 對比度增強 (簡單線性對比度)
    // 之前的直方圖均衡化可能太強烈，改用簡單的對比度調整
    processed = this.enhanceContrastSimple(processed, 1.2); // 1.2倍對比

    // 5. 銳化
    processed = this.sharpenCanvas(processed);

    // 6. 二值化 (Canvas 模式下，二值化通常能幫助 Tesseract，因為 Canvas 的灰階對比可能不夠好)
    // 但為了避免斷字，我們使用一個較保守的閾值，或者乾脆不二值化，讓 Tesseract 處理
    // 測試結果顯示 Canvas 模式很差，可能是二值化閾值問題。
    // 這次嘗試 *不* 二值化，給 Tesseract 灰階圖。
    
    ctx.putImageData(processed, 0, 0);
    return processed;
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
