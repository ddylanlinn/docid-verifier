export interface ITaiwanIdValidationResult {
  isValid: boolean;
  idNumber?: string;
  errors: string[];
}

/**
 * Simplified Taiwan ID Validator for POC
 * Format: 1 letter + 9 digits (e.g., A123456789)
 */
export class TaiwanIdValidator {
  // Simplified: 1 uppercase letter + 9 digits (no checksum validation)
  private static readonly TAIWAN_ID_REGEX = /^[A-Z]\d{9}$/;

  static validate(idNumber: string): ITaiwanIdValidationResult {
    const errors: string[] = [];
    const normalized = idNumber.replace(/\s/g, '').toUpperCase();

    // Simple format check only: 1 letter + 9 digits
    if (!this.TAIWAN_ID_REGEX.test(normalized)) {
      errors.push('INVALID_FORMAT: Must be 1 letter followed by 9 digits (e.g., A123456789)');
      return { isValid: false, errors };
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      idNumber: isValid ? normalized : undefined,
      errors,
    };
  }

  static extractFromText(text: string): string[] {
    const normalized = text.replace(/\s/g, '').toUpperCase();
    const matches: string[] = [];
    // Simplified: 1 letter + 9 digits
    const regex = /[A-Z]\d{9}/g;
    let match;

    while ((match = regex.exec(normalized)) !== null) {
      matches.push(match[0]);
    }

    return matches;
  }

  /**
   * Get area name from letter code
   */
  static getAreaName(letter: string): string {
    const areaMap: Record<string, string> = {
      A: '台北市',
      B: '台中市',
      C: '基隆市',
      D: '台南市',
      E: '高雄市',
      F: '新北市',
      G: '宜蘭縣',
      H: '桃園市',
      I: '嘉義市',
      J: '新竹縣',
      K: '苗栗縣',
      L: '台中縣',
      M: '南投縣',
      N: '彰化縣',
      O: '新竹市',
      P: '雲林縣',
      Q: '嘉義縣',
      R: '台南縣',
      S: '高雄縣',
      T: '屏東縣',
      U: '花蓮縣',
      V: '台東縣',
      W: '金門縣',
      X: '澎湖縣',
      Y: '陽明山',
      Z: '連江縣',
    };

    return areaMap[letter.toUpperCase()] || 'Unknown';
  }
}
