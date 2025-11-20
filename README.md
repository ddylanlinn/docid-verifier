# DocID Verifier

A TypeScript library for document ID verification, supporting Taiwan ID cards and other document types.

## Installation

```bash
yarn add @library/docid-verifier
```

## Quick Start

### Basic Usage

```typescript
import { DocIdVerifier } from '@library/docid-verifier';

const verifier = new DocIdVerifier();
await verifier.initialize();

const result = await verifier.verify('./path/to/id-card.jpg');

if (result.isValid) {
  console.log('Valid:', result.extractedData);
} else {
  console.log('Errors:', result.errors);
}

await verifier.terminate();
```

### Convenience Functions

```typescript
import { verifyDocument, createVerifier } from '@library/docid-verifier';

// Auto-detect document type
const result = await verifyDocument('./document.jpg');

// Custom configuration
const verifier = createVerifier({
  ocrProvider: 'tesseract',
  enhancementMode: 'opencv',
});
```

## Configuration

```typescript
interface IVerifierConfig {
  ocrProvider?: 'tesseract' | 'vision' | 'custom';
  tesseractConfig?: ITesseractConfig;
  visionConfig?: IVisionConfig;
  enhancementMode?: 'none' | 'opencv' | 'canvas';
}
```

## API

### DocIdVerifier

#### Methods

- `initialize(): Promise<void>` - Initialize OCR workers
- `verify(image: ImageInput): Promise<IVerificationResult>` - Verify document (auto-detect type)
- `setEnhancementMode(mode: EnhancementMode): void` - Set image enhancement mode
- `getEnhancementMode(): EnhancementMode` - Get current enhancement mode
- `terminate(): Promise<void>` - Cleanup resources
- `isReady(): boolean` - Check if initialized

### Image Input Types

- `string`: File path, URL, or Base64
- `Buffer`: Node.js buffer
- `Blob` / `File`: Browser file objects
- `HTMLImageElement` / `HTMLCanvasElement`: DOM elements

### Verification Result

```typescript
interface IVerificationResult {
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
```

## Architecture

The library follows Clean Architecture principles:

- **Domain**: Entities, rules, and ports
- **Application**: Use cases and types
- **Infrastructure**: OCR adapters and image processors
- **Presentation**: Public API and convenience functions