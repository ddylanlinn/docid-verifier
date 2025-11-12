/**
 * Validation result for Taiwan ID
 */
export interface ITaiwanIdValidationResult {
  isValid: boolean;
  idNumber?: string;
  errors: string[];
}

/**
 * Taiwan ID Validator following ROC national identification card rules
 * Format: 1 letter + 9 digits
 * Example: A123456789
 */
export class TaiwanIdValidator {
  // Letter to number mapping for Taiwan ID check
  private static readonly LETTER_VALUES: Record<string, number> = {
    A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17, I: 34, J: 18,
    K: 19, L: 20, M: 21, N: 22, O: 35, P: 23, Q: 24, R: 25, S: 26, T: 27,
    U: 28, V: 29, W: 32, X: 30, Y: 31, Z: 33,
  };

  // Taiwan ID format regex: 1 uppercase letter + 9 digits
  private static readonly TAIWAN_ID_REGEX = /^[A-Z][12]\d{8}$/;

  /**
   * Validate Taiwan ID number format and checksum
   */
  static validate(idNumber: string): ITaiwanIdValidationResult {
    const errors: string[] = [];

    // Normalize: remove spaces and convert to uppercase
    const normalized = idNumber.replace(/\s/g, '').toUpperCase();

    // Check basic format
    if (!this.TAIWAN_ID_REGEX.test(normalized)) {
      errors.push('INVALID_FORMAT: Must be 1 letter followed by 9 digits (e.g., A123456789)');
      return { isValid: false, errors };
    }

    // Extract letter and digits
    const letter = normalized[0];
    const genderDigit = normalized[1];
    const remainingDigits = normalized.substring(2);

    // Validate letter
    if (!(letter in this.LETTER_VALUES)) {
      errors.push('INVALID_LETTER: First letter is not a valid Taiwan area code');
    }

    // Validate gender digit (1 or 2)
    if (genderDigit !== '1' && genderDigit !== '2') {
      errors.push('INVALID_GENDER: Second digit must be 1 (male) or 2 (female)');
    }

    // Validate checksum
    if (!this.validateChecksum(normalized)) {
      errors.push('INVALID_CHECKSUM: ID number checksum validation failed');
    }

    const isValid = errors.length === 0;
    return {
      isValid,
      idNumber: isValid ? normalized : undefined,
      errors,
    };
  }

  /**
   * Validate Taiwan ID checksum using weighted sum algorithm
   */
  private static validateChecksum(idNumber: string): boolean {
    const letter = idNumber[0];
    const letterValue = this.LETTER_VALUES[letter];

    if (!letterValue) return false;

    // Split letter value into two digits
    const letterDigit1 = Math.floor(letterValue / 10);
    const letterDigit2 = letterValue % 10;

    // Weights: [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1]
    const weights = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];

    // Calculate weighted sum
    let sum = letterDigit1 * weights[0] + letterDigit2 * weights[1];

    // Add weighted digits
    for (let i = 1; i < 10; i++) {
      const digit = parseInt(idNumber[i], 10);
      sum += digit * weights[i + 1];
    }

    // Valid if sum is divisible by 10
    return sum % 10 === 0;
  }

  /**
   * Extract Taiwan ID from text using regex
   */
  static extractFromText(text: string): string[] {
    const normalized = text.replace(/\s/g, '').toUpperCase();
    const matches: string[] = [];

    // Find all potential Taiwan ID patterns
    const regex = /[A-Z][12]\d{8}/g;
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
      A: '台北市', B: '台中市', C: '基隆市', D: '台南市', E: '高雄市',
      F: '新北市', G: '宜蘭縣', H: '桃園市', I: '嘉義市', J: '新竹縣',
      K: '苗栗縣', L: '台中縣', M: '南投縣', N: '彰化縣', O: '新竹市',
      P: '雲林縣', Q: '嘉義縣', R: '台南縣', S: '高雄縣', T: '屏東縣',
      U: '花蓮縣', V: '台東縣', W: '金門縣', X: '澎湖縣', Y: '陽明山',
      Z: '連江縣',
    };

    return areaMap[letter.toUpperCase()] || 'Unknown';
  }
}

