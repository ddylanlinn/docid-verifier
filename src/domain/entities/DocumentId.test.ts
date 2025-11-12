import { describe, it, expect } from 'vitest';
import { DocumentId, DocumentType } from './DocumentId';

describe('DocumentId', () => {
  it('should create a DocumentId instance', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [{ text: 'A123456789', confidence: 95 }],
      95,
      { width: 856, height: 540, aspectRatio: 1.585 }
    );

    expect(doc.type).toBe(DocumentType.TAIWAN_ID);
    expect(doc.confidence).toBe(95);
  });

  it('should identify Taiwan ID', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [],
      90,
      { width: 856, height: 540, aspectRatio: 1.585 }
    );

    expect(doc.isTaiwanId()).toBe(true);
  });

  it('should get full text from extracted texts', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [
        { text: 'Name', confidence: 90 },
        { text: 'A123456789', confidence: 95 },
      ],
      92,
      { width: 856, height: 540, aspectRatio: 1.585 }
    );

    expect(doc.getFullText()).toBe('Name A123456789');
  });

  it('should use rawText if provided', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [{ text: 'partial', confidence: 90 }],
      90,
      { width: 856, height: 540, aspectRatio: 1.585 },
      'Full raw text'
    );

    expect(doc.getFullText()).toBe('Full raw text');
  });

  it('should calculate average confidence', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [
        { text: 'Text1', confidence: 80 },
        { text: 'Text2', confidence: 90 },
        { text: 'Text3', confidence: 100 },
      ],
      90,
      { width: 856, height: 540, aspectRatio: 1.585 }
    );

    expect(doc.getAverageConfidence()).toBe(90);
  });

  it('should return document confidence when no extracted texts', () => {
    const doc = new DocumentId(
      DocumentType.TAIWAN_ID,
      [],
      85,
      { width: 856, height: 540, aspectRatio: 1.585 }
    );

    expect(doc.getAverageConfidence()).toBe(85);
  });
});

