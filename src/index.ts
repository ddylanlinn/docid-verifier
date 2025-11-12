/**
 * DocID Verifier - Document ID Verification Library
 * Supports Taiwan ID and other document types
 */

// Core classes
export { DocIdVerifier } from './presentation/DocIdVerifier';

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

