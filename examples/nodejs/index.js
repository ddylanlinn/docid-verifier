/**
 * Node.js Example for DocID Verifier
 */

import { DocIdVerifier } from '@jko/docid-verifier';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  console.log('🚀 DocID Verifier - Node.js Example\n');

  // Create verifier instance
  const verifier = new DocIdVerifier({
    tesseractConfig: {
      lang: 'chi_tra+eng', // Traditional Chinese + English
    },
  });

  // Initialize
  console.log('⏳ Initializing verifier...');
  await verifier.initialize();
  console.log('✅ Verifier initialized\n');

  // Example 1: Verify Taiwan ID from file path
  console.log('📋 Example 1: Verify from file path');
  try {
    const imagePath = './test-images/taiwan-id.jpg';
    const result = await verifier.verifyTaiwanId(imagePath);

    if (result.isValid) {
      console.log('✅ Verification passed!');
      console.log('   ID Number:', result.extractedData?.idNumber);
      console.log('   Area:', result.extractedData?.areaName);
      console.log('   Confidence:', result.confidence.toFixed(2) + '%');
    } else {
      console.log('❌ Verification failed!');
      result.errors.forEach((error) => {
        console.log(`   ${error.code}: ${error.message}`);
      });
    }

    console.log('   Processing time:', result.metadata.processingTime + 'ms');
    console.log('   Sharpness:', result.metadata.sharpness.toFixed(2));
    console.log('   Size:', `${result.metadata.width}x${result.metadata.height}`);
  } catch (error) {
    console.error('   Error:', error.message);
  }

  console.log('\n---\n');

  // Example 2: Verify from Buffer
  console.log('📋 Example 2: Verify from Buffer');
  try {
    const imagePath = './test-images/taiwan-id.jpg';
    const imageBuffer = readFileSync(imagePath);
    const result = await verifier.verifyTaiwanId(imageBuffer);

    console.log('   Valid:', result.isValid ? '✅' : '❌');
    console.log('   ID Number:', result.extractedData?.idNumber || 'Not found');
  } catch (error) {
    console.error('   Error:', error.message);
  }

  console.log('\n---\n');

  // Example 3: Auto-detect document type
  console.log('📋 Example 3: Auto-detect document type');
  try {
    const imagePath = './test-images/unknown-document.jpg';
    const result = await verifier.verify(imagePath);

    console.log('   Document type:', result.documentType);
    console.log('   Valid:', result.isValid ? '✅' : '❌');
  } catch (error) {
    console.error('   Error:', error.message);
  }

  console.log('\n---\n');

  // Example 4: Check image quality only
  console.log('📋 Example 4: Check image quality');
  try {
    const imagePath = './test-images/taiwan-id.jpg';
    const quality = await verifier.getImageQuality(imagePath);

    console.log('   Sharpness:', quality.sharpness.toFixed(2));
    console.log('   Is sharp:', quality.isSharp ? '✅' : '❌');
    console.log('   Aspect ratio:', quality.aspectRatio.toFixed(3));
    console.log('   Valid aspect ratio:', quality.isValidAspectRatio ? '✅' : '❌');
    console.log('   Size:', `${quality.width}x${quality.height}`);
  } catch (error) {
    console.error('   Error:', error.message);
  }

  console.log('\n---\n');

  // Example 5: Batch processing
  console.log('📋 Example 5: Batch processing');
  const imagePaths = [
    './test-images/id-1.jpg',
    './test-images/id-2.jpg',
    './test-images/id-3.jpg',
  ];

  const results = await Promise.allSettled(
    imagePaths.map((path) => verifier.verifyTaiwanId(path))
  );

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      const verification = result.value;
      console.log(`   Image ${index + 1}:`, verification.isValid ? '✅' : '❌');
      if (verification.isValid) {
        console.log('     ID:', verification.extractedData?.idNumber);
      }
    } else {
      console.log(`   Image ${index + 1}: ❌ Error -`, result.reason.message);
    }
  });

  // Cleanup
  console.log('\n⏳ Cleaning up...');
  await verifier.terminate();
  console.log('✅ Done!\n');
}

// Run
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

