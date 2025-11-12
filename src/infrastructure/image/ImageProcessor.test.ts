import { describe, it, expect } from 'vitest';
import { ImageProcessor } from './ImageProcessor';

describe('ImageProcessor', () => {
  describe('validateAspectRatio', () => {
    const processor = new ImageProcessor();

    it('should validate correct Taiwan ID aspect ratio', () => {
      // Taiwan ID: 85.6mm × 53.98mm ≈ 1.585
      const isValid = processor.validateAspectRatio(856, 540);
      expect(isValid).toBe(true);
    });

    it('should validate aspect ratio within tolerance', () => {
      // 1.585 ± 15%
      const isValid1 = processor.validateAspectRatio(1585, 1000); // 1.585
      const isValid2 = processor.validateAspectRatio(1400, 1000); // 1.4 (within tolerance)
      const isValid3 = processor.validateAspectRatio(1800, 1000); // 1.8 (within tolerance)

      expect(isValid1).toBe(true);
      expect(isValid2).toBe(true);
      expect(isValid3).toBe(true);
    });

    it('should reject aspect ratio outside tolerance', () => {
      const isValid1 = processor.validateAspectRatio(1000, 1000); // 1.0 (too low)
      const isValid2 = processor.validateAspectRatio(2000, 1000); // 2.0 (too high)

      expect(isValid1).toBe(false);
      expect(isValid2).toBe(false);
    });

    it('should handle vertical images', () => {
      const isValid = processor.validateAspectRatio(540, 856); // 0.63 (inverted)
      expect(isValid).toBe(false);
    });
  });

  // Note: Full image processing tests would require actual image data
  // These are left as integration tests or manual testing
});

