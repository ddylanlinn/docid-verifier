/// <reference types="./vite-env.d.ts" />
import React, { useState, useEffect, useRef, type ChangeEvent, type DragEvent } from 'react';
import {
  DocIdVerifier,
  type ITaiwanIdVerificationResult,
  type EnhancementMode,
} from '../../src/index';
import { ImageProcessor } from '../../src/infrastructure/image/ImageProcessor';
import { TesseractAdapter } from '../../src/infrastructure/ocr/TesseractAdapter';

// Initialize services
const verifier = new DocIdVerifier({
  // ocrProvider: 'tesseract',
  // tesseractConfig: {
  //   lang: 'chi_tra+eng',
  // },
  // enhancementMode: 'opencv',
  // Vision API
  ocrProvider: 'vision',
  visionConfig: {
    apiKey: import.meta.env.VITE_VISION_API_KEY || '',
    languageHints: ['zh-TW', 'en'],
  },
});
const imageProcessor = new ImageProcessor();
const ocrService = new TesseractAdapter({ lang: 'chi_tra+eng' });
let isInitialized = false;

interface ComparisonData {
  original: {
    confidence: number;
    text: string;
    imageUrl: string;
    result?: ITaiwanIdVerificationResult;
  };
  opencv: {
    confidence: number;
    text: string;
    imageUrl: string;
    result?: ITaiwanIdVerificationResult;
  };
  canvas: {
    confidence: number;
    text: string;
    imageUrl: string;
    result?: ITaiwanIdVerificationResult;
  };
  improvements: {
    opencv: number;
    canvas: number;
  };
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ITaiwanIdVerificationResult | null>(null);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [enhancementMode, setEnhancementMode] = useState<EnhancementMode>('none');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('請選擇圖片檔案');
      return;
    }

    setSelectedFile(file);
    setResult(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleVerify = async () => {
    if (!selectedFile) return;

    setVerifying(true);
    setResult(null);
    setComparisonData(null);

    try {
      // Initialize services if needed
      if (!isInitialized) {
        await verifier.initialize();
        await ocrService.initialize();
        isInitialized = true;
      }

      // 設置圖像增強模式
      verifier.setEnhancementMode(enhancementMode);

      if (comparisonMode) {
        // 對比模式：比較原始 vs 增強
        await runComparison();
      } else {
        // 一般模式：直接驗證
        const verificationResult = await verifier.verify(selectedFile);
        setResult(verificationResult as ITaiwanIdVerificationResult);
      }
    } catch (error) {
      alert(`驗證錯誤: ${error instanceof Error ? error.message : '未知錯誤'}`);
    } finally {
      setVerifying(false);
    }
  };

  const runComparison = async () => {
    if (!selectedFile) return;

    // Helper function: 將 ImageData 轉為 Data URL
    const imageDataToDataUrl = (imageData: ImageData): string => {
      const canvas = document.createElement('canvas');
      canvas.width = imageData.width;
      canvas.height = imageData.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.putImageData(imageData, 0, 0);
        return canvas.toDataURL('image/png');
      }
      return '';
    };

    // 1. 原始圖片：不做任何處理
    verifier.setEnhancementMode('none');
    const originalVerification = await verifier.verify(selectedFile);

    // 2. OpenCV 增強
    imageProcessor.setEnhancementMode('opencv');
    const opencvProcessed = await imageProcessor.processImage(selectedFile);
    const opencvImageUrl =
      opencvProcessed.data instanceof ImageData
        ? imageDataToDataUrl(opencvProcessed.data)
        : previewUrl || '';

    verifier.setEnhancementMode('opencv');
    const opencvVerification = opencvImageUrl
      ? await verifier.verify(opencvImageUrl)
      : originalVerification;

    // 3. Canvas API 增強
    imageProcessor.setEnhancementMode('canvas');
    const canvasProcessed = await imageProcessor.processImage(selectedFile);
    const canvasImageUrl =
      canvasProcessed.data instanceof ImageData
        ? imageDataToDataUrl(canvasProcessed.data)
        : previewUrl || '';

    verifier.setEnhancementMode('canvas');
    const canvasVerification = canvasImageUrl
      ? await verifier.verify(canvasImageUrl)
      : originalVerification;

    // 計算改進幅度
    const opencvImprovement = opencvVerification.confidence - originalVerification.confidence;
    const canvasImprovement = canvasVerification.confidence - originalVerification.confidence;

    setComparisonData({
      original: {
        confidence: originalVerification.confidence,
        text: originalVerification.rawText || '',
        imageUrl: previewUrl || '',
        result: originalVerification as ITaiwanIdVerificationResult,
      },
      opencv: {
        confidence: opencvVerification.confidence,
        text: opencvVerification.rawText || '',
        imageUrl: opencvImageUrl,
        result: opencvVerification as ITaiwanIdVerificationResult,
      },
      canvas: {
        confidence: canvasVerification.confidence,
        text: canvasVerification.rawText || '',
        imageUrl: canvasImageUrl,
        result: canvasVerification as ITaiwanIdVerificationResult,
      },
      improvements: {
        opencv: opencvImprovement,
        canvas: canvasImprovement,
      },
    });
  };

  useEffect(() => {
    return () => {
      verifier.terminate();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-grey-100 to-indigo-600 py-12 px-4">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-2xl p-8">
        {/* Comparison Mode Toggle */}
        <div className="mb-6 flex items-center justify-center gap-4 p-4 bg-gray-50 rounded-lg">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={comparisonMode}
              onChange={(e) => setComparisonMode(e.target.checked)}
              className="w-5 h-5 text-purple-600 rounded"
            />
            <span className="text-gray-700 font-semibold">對比模式（驗證圖片增強效果）</span>
          </label>
          <span className="text-sm text-gray-500">
            {comparisonMode ? '📊 將比較原始 vs 增強圖片' : '✅ 一般驗證模式'}
          </span>
        </div>

        {/* Upload Area */}
        <div
          className="border border-dashed border-gray-900 rounded-xl p-12 text-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-all"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="text-6xl mb-4">📄</div>
          <p className="text-gray-700 mb-2">點擊上傳</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>

        {/* Preview */}
        {previewUrl && (
          <div className="mt-6">
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
            >
              {verifying ? '處理中...' : '開始驗證'}
            </button>

            <img src={previewUrl} alt="Preview" className="w-full rounded-lg shadow-md my-4" />
          </div>
        )}

        {/* Loading */}
        {verifying && (
          <div className="mt-6 text-center">
            <div className="inline-block w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
            <p className="mt-2 text-gray-600">處理中，請稍候...</p>
          </div>
        )}

        {/* Comparison Results */}
        {comparisonData && !verifying && (
          <div className="mt-6">
            <h3 className="text-2xl font-bold mb-4 text-center">對比結果（三種模式）</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Original Image */}
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                <h4 className="text-lg font-semibold mb-3 text-gray-700">原始圖片</h4>
                <img
                  src={comparisonData.original.imageUrl}
                  alt="Original"
                  className="w-full rounded mb-3"
                />
                <div className="space-y-2 text-sm">
                  <div className="bg-white p-2 rounded">
                    <strong>信心度：</strong>
                    <span className="text-lg font-bold ml-2">
                      {comparisonData.original.confidence.toFixed(2)}%
                    </span>
                  </div>
                  {comparisonData.original.result?.extractedData && (
                    <>
                      <div className="bg-blue-50 p-2 rounded border border-blue-200">
                        <strong>身分證字號：</strong>
                        <span className="ml-2 font-mono text-xs">
                          {comparisonData.original.result.extractedData.idNumber}
                        </span>
                      </div>
                      <div className="bg-blue-50 p-2 rounded border border-blue-200">
                        <strong>發證地區：</strong>
                        <span className="ml-2 text-xs">
                          {comparisonData.original.result.extractedData.areaName || 'N/A'}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="bg-white p-2 rounded">
                    <strong>辨識文字：</strong>
                    <div className="mt-1 text-xs font-mono bg-gray-100 p-2 rounded max-h-24 overflow-y-auto">
                      {comparisonData.original.text.substring(0, 150) || '無法辨識'}
                    </div>
                  </div>
                </div>
              </div>

              {/* OpenCV Enhanced */}
              <div className="border border-purple-300 rounded-lg p-4 bg-purple-50">
                <h4 className="text-lg font-semibold mb-3 text-purple-700">OpenCV 增強</h4>
                <img
                  src={comparisonData.opencv.imageUrl}
                  alt="OpenCV Enhanced"
                  className="w-full rounded mb-3"
                />
                <div className="space-y-2 text-sm">
                  <div className="bg-white p-2 rounded">
                    <strong>信心度：</strong>
                    <span className="text-lg font-bold ml-2">
                      {comparisonData.opencv.confidence.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-green-50 p-2 rounded border border-green-200">
                    <strong>身分證字號：</strong>
                    <span className="ml-2 font-mono text-xs">
                      {comparisonData?.opencv?.result?.extractedData?.idNumber || 'N/A'}
                    </span>
                  </div>
                  <div className="bg-green-50 p-2 rounded border border-green-200">
                    <strong>發證地區：</strong>
                    <span className="ml-2 text-xs">
                      {comparisonData?.opencv?.result?.extractedData?.areaName || 'N/A'}
                    </span>
                  </div>

                  <div className="bg-white p-2 rounded">
                    <strong>辨識文字：</strong>
                    <div className="mt-1 text-xs font-mono bg-gray-100 p-2 rounded max-h-24 overflow-y-auto">
                      {comparisonData.opencv.text.substring(0, 150) || 'N/A'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Canvas API Enhanced */}
              <div className="border border-blue-300 rounded-lg p-4 bg-blue-50">
                <h4 className="text-lg font-semibold mb-3 text-blue-700">Canvas API 增強</h4>
                <img
                  src={comparisonData.canvas.imageUrl}
                  alt="Canvas Enhanced"
                  className="w-full rounded mb-3"
                />
                <div className="space-y-2 text-sm">
                  <div className="bg-white p-2 rounded">
                    <strong>信心度：</strong>
                    <span className="text-lg font-bold ml-2">
                      {comparisonData.canvas.confidence.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-green-50 p-2 rounded border border-green-200">
                    <strong>身分證字號：</strong>
                    <span className="ml-2 font-mono text-xs">
                      {comparisonData?.canvas?.result?.extractedData?.idNumber || 'N/A'}
                    </span>
                  </div>
                  <div className="bg-green-50 p-2 rounded border border-green-200">
                    <strong>發證地區：</strong>
                    <span className="ml-2 text-xs">
                      {comparisonData?.canvas?.result?.extractedData?.areaName || 'N/A'}
                    </span>
                  </div>

                  <div className="bg-white p-2 rounded">
                    <strong>辨識文字：</strong>
                    <div className="mt-1 text-xs font-mono bg-gray-100 p-2 rounded max-h-24 overflow-y-auto">
                      {comparisonData.canvas.text.substring(0, 150) || 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Regular Result */}
        {result && !verifying && !comparisonMode && (
          <div
            className={`mt-6 p-6 rounded-lg ${
              result.isValid
                ? 'bg-green-50 border border-green-200'
                : 'bg-red-50 border border-red-200'
            }`}
          >
            <h3 className="text-xl font-bold mb-4">
              {result.isValid ? '驗證結果' : '❌ 驗證失敗'}
            </h3>

            {result.isValid ? (
              <>
                <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                  <strong>信心分數：</strong>
                  {result.confidence.toFixed(2)}%
                </div>
                <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                  <strong>執行時間：</strong>
                  {result.metadata.processingTime}ms
                </div>
              </>
            ) : (
              <div className="mb-3">
                <p className="mb-2 font-semibold">發現以下問題：</p>
                <ul className="list-disc list-inside space-y-1">
                  {result.errors.map((error, index) => (
                    <li key={index} className="text-sm">
                      <strong>{error.code}:</strong> {error.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 顯示提取的文字 */}
            <div className="mt-4 bg-gray-100 rounded p-3">
              <strong className="block mb-2">辨識文字：</strong>
              <div className="text-xs font-mono bg-white p-2 rounded max-h-32 overflow-y-auto">
                {result?.rawText?.substring(0, 200) || '無法辨識'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
