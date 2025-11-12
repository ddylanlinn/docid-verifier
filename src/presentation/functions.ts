/**
 * Standalone functions for tree-shakable imports
 */

import { DocIdVerifier, type IVerifierConfig, type ImageInput } from './DocIdVerifier';
import type {
  IVerificationResult,
  ITaiwanIdVerificationResult,
} from '../application/types/VerificationResult';

// Singleton instance for convenience functions
let defaultVerifier: DocIdVerifier | null = null;

/**
 * Get or create default verifier instance
 */
function getDefaultVerifier(): DocIdVerifier {
  if (!defaultVerifier) {
    defaultVerifier = new DocIdVerifier();
  }
  return defaultVerifier;
}

/**
 * Verify a document (auto-detect type)
 * Convenience function that uses a default verifier instance
 */
export async function verifyDocument(image: ImageInput): Promise<IVerificationResult> {
  const verifier = getDefaultVerifier();
  return verifier.verify(image);
}

/**
 * Verify Taiwan ID specifically
 * Convenience function that uses a default verifier instance
 */
export async function verifyTaiwanId(image: ImageInput): Promise<ITaiwanIdVerificationResult> {
  const verifier = getDefaultVerifier();
  return verifier.verifyTaiwanId(image);
}

/**
 * Create a new verifier instance with custom configuration
 */
export function createVerifier(config?: IVerifierConfig): DocIdVerifier {
  return new DocIdVerifier(config);
}

/**
 * Cleanup default verifier resources
 */
export async function cleanup(): Promise<void> {
  if (defaultVerifier) {
    await defaultVerifier.terminate();
    defaultVerifier = null;
  }
}

