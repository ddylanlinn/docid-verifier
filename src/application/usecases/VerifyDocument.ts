import type { IOcrService } from '../../domain/ports/IOcrService';
import type { IImageProcessor } from '../../domain/ports/IImageProcessor';
import { DocumentType } from '../../domain/entities/DocumentId';
import { TaiwanIdValidator } from '../../domain/rules/TaiwanIdValidator';
import type {
  IVerificationResult,
  ITaiwanIdVerificationResult,
  IVerificationError,
} from '../types/VerificationResult';

/**
 * Image input type
 */
export type ImageInput = string | Buffer | Blob | File | HTMLImageElement | HTMLCanvasElement;

/**
 * Simplified Verify Document UseCase for POC
 */
export class VerifyDocument {
  constructor(
    private imageProcessor: IImageProcessor,
    private ocrService: IOcrService
  ) {}

  /**
   * Simplified: Direct OCR + validate
   */
  async execute(image: ImageInput): Promise<IVerificationResult> {
    const startTime = Date.now();
    const errors: IVerificationError[] = [];

    try {
      // 圖像處理
      const processedImage = await this.imageProcessor.processImage(image);
      console.log('1. 圖像處理完成 ~ processedImage:', processedImage);
      // OCR 提取識別及堤取
      const ocrResult = await this.ocrService.extractText(processedImage.data);
      console.log('2. OCR 提取識別及堤取完成 ~ ocrResult:', ocrResult);
      // 證件類型識別
      const documentType = this.identifyDocumentType(ocrResult.text);
      console.log('3. 證件類型識別完成 ~ documentType:', documentType);

      if (documentType === DocumentType.TAIWAN_ID) {
        return this.verifyTaiwanIdFromText(
          ocrResult.text,
          ocrResult.confidence,
          processedImage,
          errors,
          startTime
        );
      }

      return {
        isValid: errors.length === 0,
        confidence: ocrResult.confidence,
        documentType,
        rawText: ocrResult.text,
        errors,
        metadata: {
          width: processedImage.width,
          height: processedImage.height,
          aspectRatio: processedImage.aspectRatio,
          sharpness: processedImage.sharpness,
          processingTime: Date.now() - startTime,
        },
      };
    } catch (error) {
      errors.push({
        code: 'VERIFICATION_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        isValid: false,
        confidence: 0,
        documentType: DocumentType.UNKNOWN,
        rawText: '',
        errors,
        metadata: {
          width: 0,
          height: 0,
          aspectRatio: 0,
          sharpness: 0,
          processingTime: Date.now() - startTime,
        },
      };
    }
  }

  private identifyDocumentType(text: string): DocumentType {
    const taiwanIds = TaiwanIdValidator.extractFromText(text);
    if (taiwanIds.length > 0) return DocumentType.TAIWAN_ID;
    if (text.includes('PASSPORT') || text.includes('護照')) return DocumentType.PASSPORT;
    if (text.includes('駕照') || text.includes('DRIVER')) return DocumentType.DRIVER_LICENSE;
    return DocumentType.UNKNOWN;
  }

  private verifyTaiwanIdFromText(
    extractedText: string,
    confidence: number,
    processedImage: { width: number; height: number; aspectRatio: number; sharpness: number },
    existingErrors: IVerificationError[],
    startTime: number
  ): ITaiwanIdVerificationResult {
    const errors = [...existingErrors];
    const taiwanIds = TaiwanIdValidator.extractFromText(extractedText);

    if (taiwanIds.length === 0) {
      errors.push({
        code: 'NO_TAIWAN_ID_FOUND',
        message: 'No valid Taiwan ID number pattern found',
      });

      return {
        isValid: false,
        confidence,
        documentType: DocumentType.TAIWAN_ID,
        rawText: extractedText,
        errors,
        metadata: {
          width: processedImage.width,
          height: processedImage.height,
          aspectRatio: processedImage.aspectRatio,
          sharpness: processedImage.sharpness,
          processingTime: Date.now() - startTime,
        },
      };
    }

    const idNumber = taiwanIds[0];
    const validationResult = TaiwanIdValidator.validate(idNumber);

    if (!validationResult.isValid) {
      validationResult.errors.forEach((error) => {
        const [code, ...messageParts] = error.split(': ');
        errors.push({
          code: code || 'TAIWAN_ID_VALIDATION_ERROR',
          message: messageParts.join(': ') || error,
        });
      });
    }

    const areaName = validationResult.isValid
      ? TaiwanIdValidator.getAreaName(idNumber[0])
      : undefined;

    return {
      isValid: validationResult.isValid && errors.length === 0,
      confidence,
      documentType: DocumentType.TAIWAN_ID,
      rawText: extractedText,
      errors,
      extractedData: {
        idNumber: validationResult.idNumber,
        areaName,
      },
      metadata: {
        width: processedImage.width,
        height: processedImage.height,
        aspectRatio: processedImage.aspectRatio,
        sharpness: processedImage.sharpness,
        processingTime: Date.now() - startTime,
      },
    };
  }
}
