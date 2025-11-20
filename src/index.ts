/**
 * DocID Verifier - Document ID Verification Library
 * Supports Taiwan ID and other document types
 */

// Core classes
export { DocIdVerifier } from './presentation/DocIdVerifier';

// OCR Adapters (for advanced usage)
export { VisionAdapter } from './infrastructure/ocr/VisionAdapter';
export { TesseractAdapter } from './infrastructure/ocr/TesseractAdapter';
export type { IVisionConfig } from './infrastructure/ocr/VisionAdapter';
export type { ITesseractConfig } from './infrastructure/ocr/TesseractAdapter';

// Image Processing
export { ImageProcessor } from './infrastructure/image/ImageProcessor';
export type { EnhancementMode } from './infrastructure/image/ImageProcessor';

// Types
export type { IVerifierConfig } from './presentation/DocIdVerifier';
export type {
  IVerificationResult,
  ITaiwanIdVerificationResult,
  IVerificationError,
  DocumentVerificationResult,
} from './application/types/VerificationResult';
export { DocumentType } from './domain/entities/DocumentId';
export type { IImageQualityMetrics } from './domain/ports/IImageProcessor';

// Standalone functions
export { verifyDocument, verifyTaiwanId, createVerifier } from './presentation/functions';

// Domain rules (for advanced usage)
export { TaiwanIdValidator } from './domain/rules/TaiwanIdValidator';
export type { ITaiwanIdValidationResult } from './domain/rules/TaiwanIdValidator';

