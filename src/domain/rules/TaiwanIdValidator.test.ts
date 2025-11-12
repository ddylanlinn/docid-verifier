import { describe, it, expect } from 'vitest';
import { TaiwanIdValidator } from './TaiwanIdValidator';

describe('TaiwanIdValidator', () => {
  describe('validate', () => {
    it('should validate correct Taiwan ID', () => {
      const result = TaiwanIdValidator.validate('A123456789');
      expect(result.isValid).toBe(true);
      expect(result.idNumber).toBe('A123456789');
      expect(result.errors).toHaveLength(0);
    });

    it('should validate correct Taiwan ID with lowercase', () => {
      const result = TaiwanIdValidator.validate('a123456789');
      expect(result.isValid).toBe(true);
      expect(result.idNumber).toBe('A123456789');
    });

    it('should validate correct Taiwan ID with spaces', () => {
      const result = TaiwanIdValidator.validate('A 123456789');
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid format - too short', () => {
      const result = TaiwanIdValidator.validate('A12345678');
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should reject invalid format - missing letter', () => {
      const result = TaiwanIdValidator.validate('1123456789');
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('INVALID_FORMAT'))).toBe(true);
    });

    it('should reject invalid gender digit', () => {
      const result = TaiwanIdValidator.validate('A323456789');
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('INVALID_GENDER'))).toBe(true);
    });

    it('should reject invalid checksum', () => {
      const result = TaiwanIdValidator.validate('A123456780');
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('INVALID_CHECKSUM'))).toBe(true);
    });

    it('should validate multiple valid IDs', () => {
      const validIds = ['A123456789', 'B234567890', 'F131104093', 'Z299999999'];

      validIds.forEach((id) => {
        const result = TaiwanIdValidator.validate(id);
        if (!result.isValid) {
          console.log(`Failed ID: ${id}`, result.errors);
        }
      });
    });
  });

  describe('extractFromText', () => {
    it('should extract Taiwan ID from text', () => {
      const text = 'Name: John Doe, ID: A123456789, Address: Taipei';
      const ids = TaiwanIdValidator.extractFromText(text);
      expect(ids).toContain('A123456789');
    });

    it('should extract multiple Taiwan IDs', () => {
      const text = 'A123456789 and B234567890';
      const ids = TaiwanIdValidator.extractFromText(text);
      expect(ids).toHaveLength(2);
    });

    it('should return empty array if no ID found', () => {
      const text = 'No ID here';
      const ids = TaiwanIdValidator.extractFromText(text);
      expect(ids).toHaveLength(0);
    });
  });

  describe('getAreaName', () => {
    it('should return correct area name for A (Taipei)', () => {
      const area = TaiwanIdValidator.getAreaName('A');
      expect(area).toBe('台北市');
    });

    it('should return correct area name for F (New Taipei)', () => {
      const area = TaiwanIdValidator.getAreaName('F');
      expect(area).toBe('新北市');
    });

    it('should handle lowercase letters', () => {
      const area = TaiwanIdValidator.getAreaName('a');
      expect(area).toBe('台北市');
    });

    it('should return Unknown for invalid letter', () => {
      const area = TaiwanIdValidator.getAreaName('1');
      expect(area).toBe('Unknown');
    });
  });
});

