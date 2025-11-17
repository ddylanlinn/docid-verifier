import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { DocIdVerifier } from '../../src/presentation/DocIdVerifier';
import { DocumentType } from '../../src/domain/entities/DocumentId';

describe('Integration: Document Verification', () => {
  let verifier: DocIdVerifier;

  beforeAll(async () => {
    verifier = new DocIdVerifier();
    await verifier.initialize();
  });

  afterAll(async () => {
    await verifier.terminate();
  });

  it('should initialize verifier', () => {
    expect(verifier.isReady()).toBe(true);
  });

  // Note: These tests require actual image files
  // For POC, we'll create basic structure
  // In production, add real test images

  describe('Taiwan ID Verification', () => {
    it.skip('should verify valid Taiwan ID image', async () => {
      // TODO: Add test image
      // const imagePath = './tests/fixtures/valid-taiwan-id.jpg';
      // const result = await verifier.verifyTaiwanId(imagePath);
      // expect(result.isValid).toBe(true);
      // expect(result.documentType).toBe(DocumentType.TAIWAN_ID);
    });

    it.skip('should reject blurry Taiwan ID image', async () => {
      // TODO: Add test image
      // const imagePath = './tests/fixtures/blurry-taiwan-id.jpg';
      // const result = await verifier.verifyTaiwanId(imagePath);
      // expect(result.isValid).toBe(false);
      // expect(result.errors.some(e => e.code === 'IMAGE_TOO_BLURRY')).toBe(true);
    });
  });

  describe('Generic Document Verification', () => {
    it.skip('should auto-detect Taiwan ID', async () => {
      // TODO: Add test image
      // const imagePath = './tests/fixtures/taiwan-id.jpg';
      // const result = await verifier.verify(imagePath);
      // expect(result.documentType).toBe(DocumentType.TAIWAN_ID);
    });
  });
});

