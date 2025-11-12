import type { IOcrService } from '../../domain/ports/IOcrService';
import type { IImageProcessor } from '../../domain/ports/IImageProcessor';
import { DocumentId, DocumentType } from '../../domain/entities/DocumentId';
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
 * Verify Document UseCase
 * Orchestrates the complete document verification flow
 */
export class VerifyDocument {
  constructor(
    private imageProcessor: IImageProcessor,
    private ocrService: IOcrService
  ) {}

  /**
   * Execute document verification
   */
  async execute(image: ImageInput): Promise<IVerificationResult> {
    const startTime = Date.now();
    const errors: IVerificationError[] = [];

    try {
      // Step 1: Process and validate image
      const processedImage = await this.imageProcessor.processImage(image);

      if (!processedImage.isValid) {
        processedImage.errors.forEach((error) => {
          const [code, ...messageParts] = error.split(': ');
          errors.push({
            code: code || 'IMAGE_VALIDATION_ERROR',
            message: messageParts.join(': ') || error,
          });
        });
      }

      // Step 2: Enhance contrast for better OCR
      let enhancedImage: ImageInput;
      try {
        enhancedImage = (await this.imageProcessor.enhanceContrast(image)) as ImageInput;
      } catch {
        // If enhancement fails, use original
        enhancedImage = image;
      }

      // Step 3: Extract text using OCR
      let ocrResult;
      try {
        ocrResult = await this.ocrService.extractText(enhancedImage);
      } catch (error) {
        errors.push({
          code: 'OCR_FAILED',
          message: error instanceof Error ? error.message : 'OCR extraction failed',
        });

        return {
          isValid: false,
          confidence: 0,
          documentType: DocumentType.UNKNOWN,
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

      // Step 4: Identify document type and validate
      const documentType = this.identifyDocumentType(ocrResult.text);

      // Step 5: Type-specific validation
      if (documentType === DocumentType.TAIWAN_ID) {
        return this.verifyTaiwanId(
          ocrResult.text,
          ocrResult.confidence,
          processedImage,
          errors,
          startTime
        );
      }

      // For other document types (not yet implemented)
      return {
        isValid: errors.length === 0,
        confidence: ocrResult.confidence,
        documentType,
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
        message: error instanceof Error ? error.message : 'Unknown verification error',
      });

      return {
        isValid: false,
        confidence: 0,
        documentType: DocumentType.UNKNOWN,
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

  /**
   * Verify Taiwan ID specifically
   */
  async verifyTaiwanId(
    image: ImageInput
  ): Promise<ITaiwanIdVerificationResult> {
    const startTime = Date.now();
    const errors: IVerificationError[] = [];

    try {
      // Process image
      const processedImage = await this.imageProcessor.processImage(image);

      if (!processedImage.isValid) {
        processedImage.errors.forEach((error) => {
          const [code, ...messageParts] = error.split(': ');
          errors.push({
            code: code || 'IMAGE_VALIDATION_ERROR',
            message: messageParts.join(': ') || error,
          });
        });
      }

      // Enhance and extract text
      let enhancedImage: ImageInput;
      try {
        enhancedImage = (await this.imageProcessor.enhanceContrast(image)) as ImageInput;
      } catch {
        enhancedImage = image;
      }

      const ocrResult = await this.ocrService.extractText(enhancedImage);

      // Verify Taiwan ID format
      return this.verifyTaiwanId(
        ocrResult.text,
        ocrResult.confidence,
        processedImage,
        errors,
        startTime
      );
    } catch (error) {
      errors.push({
        code: 'VERIFICATION_ERROR',
        message: error instanceof Error ? error.message : 'Unknown verification error',
      });

      return {
        isValid: false,
        confidence: 0,
        documentType: DocumentType.TAIWAN_ID,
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

  /**
   * Identify document type from extracted text
   */
  private identifyDocumentType(text: string): DocumentType {
    // Try to extract Taiwan ID pattern
    const taiwanIds = TaiwanIdValidator.extractFromText(text);
    if (taiwanIds.length > 0) {
      return DocumentType.TAIWAN_ID;
    }

    // Check for passport indicators (not implemented yet)
    if (text.includes('PASSPORT') || text.includes('護照')) {
      return DocumentType.PASSPORT;
    }

    // Check for driver license indicators (not implemented yet)
    if (text.includes('駕照') || text.includes('DRIVER')) {
      return DocumentType.DRIVER_LICENSE;
    }

    return DocumentType.UNKNOWN;
  }

  /**
   * Verify Taiwan ID with detailed validation
   */
  private verifyTaiwanId(
    extractedText: string,
    confidence: number,
    processedImage: { width: number; height: number; aspectRatio: number; sharpness: number },
    existingErrors: IVerificationError[],
    startTime: number
  ): ITaiwanIdVerificationResult {
    const errors = [...existingErrors];

    // Extract Taiwan ID from text
    const taiwanIds = TaiwanIdValidator.extractFromText(extractedText);

    if (taiwanIds.length === 0) {
      errors.push({
        code: 'NO_TAIWAN_ID_FOUND',
        message: 'No valid Taiwan ID number pattern found in the document',
      });

      return {
        isValid: false,
        confidence,
        documentType: DocumentType.TAIWAN_ID,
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

    // Validate the first found Taiwan ID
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

