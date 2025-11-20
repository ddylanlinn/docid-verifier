import type { DocumentType } from '../../domain/entities/DocumentId';

/**
 * Verification error details
 */
export interface IVerificationError {
  code: string;
  message: string;
}

/**
 * Base verification result
 */
export interface IVerificationResult {
  isValid: boolean;
  confidence: number;
  documentType: DocumentType;
  errors: IVerificationError[];
  rawText?: string;
  extractedData?: Record<string, unknown>;
  metadata: {
    width: number;
    height: number;
    aspectRatio: number;
    sharpness: number;
    processingTime: number;
  };
}

/**
 * Taiwan ID specific verification result
 */
export interface ITaiwanIdVerificationResult extends IVerificationResult {
  documentType: DocumentType.TAIWAN_ID;
  extractedData?: {
    idNumber?: string;
    name?: string;
    birthDate?: string;
    issueDate?: string;
    areaName?: string;
  };
}

/**
 * Generic document verification result
 */
export type DocumentVerificationResult = IVerificationResult | ITaiwanIdVerificationResult;

