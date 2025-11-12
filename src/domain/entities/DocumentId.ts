/**
 * Document type enum for different ID document types
 */
export enum DocumentType {
  TAIWAN_ID = 'TAIWAN_ID',
  PASSPORT = 'PASSPORT',
  DRIVER_LICENSE = 'DRIVER_LICENSE',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Extracted text data from OCR
 */
export interface IExtractedText {
  text: string;
  confidence: number;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Document ID metadata
 */
export interface IDocumentMetadata {
  width: number;
  height: number;
  aspectRatio: number;
  sharpness?: number;
  orientation?: number;
}

/**
 * Core Document ID entity
 */
export class DocumentId {
  constructor(
    public readonly type: DocumentType,
    public readonly extractedTexts: IExtractedText[],
    public readonly confidence: number,
    public readonly metadata: IDocumentMetadata,
    public readonly rawText?: string
  ) {}

  /**
   * Check if this is a Taiwan ID document
   */
  isTaiwanId(): boolean {
    return this.type === DocumentType.TAIWAN_ID;
  }

  /**
   * Get the full extracted text
   */
  getFullText(): string {
    if (this.rawText) return this.rawText;
    return this.extractedTexts.map((t) => t.text).join(' ');
  }

  /**
   * Get average confidence score
   */
  getAverageConfidence(): number {
    if (this.extractedTexts.length === 0) return this.confidence;
    const sum = this.extractedTexts.reduce((acc, t) => acc + t.confidence, 0);
    return sum / this.extractedTexts.length;
  }
}

