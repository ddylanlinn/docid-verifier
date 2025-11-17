import React, { useState, useEffect, useRef, type ChangeEvent, type DragEvent } from 'react';
import { DocIdVerifier, type ITaiwanIdVerificationResult } from '../../src/index';
import { ImageProcessor } from '../../src/infrastructure/image/ImageProcessor';
import { TesseractAdapter } from '../../src/infrastructure/ocr/TesseractAdapter';

// Initialize services
const verifier = new DocIdVerifier();
const imageProcessor = new ImageProcessor();
const ocrService = new TesseractAdapter({ lang: 'chi_tra+eng' });
let isInitialized = false;

interface ComparisonData {
  original: {
    confidence: number;
    text: string;
    imageUrl: string;
  };
  enhanced: {
    confidence: number;
    text: string;
    imageUrl: string;
    method: string;
  };
  improvement: number;
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ITaiwanIdVerificationResult | null>(null);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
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

    // 1. 原始圖片 OCR
    const originalResult = await ocrService.extractText(selectedFile);

    // 2. 處理並增強圖片
    const processedImage = await imageProcessor.processImage(selectedFile);

    // 3. 增強圖片 OCR
    const enhancedResult = await ocrService.extractText(processedImage.data);

    // 4. 將增強後的 ImageData 轉換為 data URL 以便顯示
    let enhancedImageUrl = previewUrl || '';
    if (processedImage.data instanceof ImageData) {
      const canvas = document.createElement('canvas');
      canvas.width = processedImage.width;
      canvas.height = processedImage.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.putImageData(processedImage.data, 0, 0);
        enhancedImageUrl = canvas.toDataURL();
      }
    }

    const improvement = enhancedResult.confidence - originalResult.confidence;

    setComparisonData({
      original: {
        confidence: originalResult.confidence,
        text: originalResult.text,
        imageUrl: previewUrl || '',
      },
      enhanced: {
        confidence: enhancedResult.confidence,
        text: enhancedResult.text,
        imageUrl: enhancedImageUrl,
        method: processedImage.data instanceof ImageData ? 'OpenCV/Canvas' : 'None',
      },
      improvement,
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
          className="border-3 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-all"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="text-6xl mb-4">📄</div>
          <p className="text-gray-700 mb-2">點擊選擇圖片或拖曳至此</p>
          <p className="text-sm text-gray-500">支援 JPG, PNG</p>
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
            <img src={previewUrl} alt="Preview" className="w-full rounded-lg shadow-md mb-4" />
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
            >
              {verifying ? '處理中...' : '開始驗證'}
            </button>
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
            <h3 className="text-2xl font-bold mb-4 text-center">對比結果</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Original Image */}
              <div className="border border-gray-300 rounded-lg p-4">
                <h4 className="text-lg font-semibold mb-3 text-gray-700">原始圖片</h4>
                <img
                  src={comparisonData.original.imageUrl}
                  alt="Original"
                  className="w-full rounded mb-3"
                />
                <div className="space-y-2 text-sm">
                  <div className="bg-gray-100 p-2 rounded">
                    <strong>信心度：</strong>
                    <span className="text-lg font-bold ml-2">
                      {comparisonData.original.confidence.toFixed(2)}%
                    </span>
                  </div>
                  <div className="bg-gray-100 p-2 rounded">
                    <strong>辨識文字：</strong>
                    <div className="mt-1 text-xs font-mono bg-white p-2 rounded max-h-32 overflow-y-auto">
                      {comparisonData.original.text.substring(0, 200) || '無法辨識'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Enhanced Image */}
              <div className="border border-purple-300 rounded-lg p-4 bg-purple-50">
                <h4 className="text-lg font-semibold mb-3 text-purple-700">增強後圖片</h4>
                <img
                  src={comparisonData.enhanced.imageUrl}
                  alt="Enhanced"
                  className="w-full rounded mb-3"
                />
                <div className="space-y-2 text-sm">
                  <div className="bg-white p-2 rounded">
                    <strong>處理方法：</strong>
                    <span className="ml-2">{comparisonData.enhanced.method}</span>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <strong>信心度：</strong>
                    <span className="text-lg font-bold ml-2">
                      {comparisonData.enhanced.confidence.toFixed(2)}%
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <strong>辨識文字：</strong>
                    <div className="mt-1 text-xs font-mono bg-gray-50 p-2 rounded max-h-32 overflow-y-auto">
                      {comparisonData.enhanced.text.substring(0, 200) || '無法辨識'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Improvement Summary */}
            <div
              className={`mt-6 p-6 rounded-lg text-center ${
                comparisonData.improvement > 0
                  ? 'bg-green-50 border-2 border-green-400'
                  : comparisonData.improvement < 0
                    ? 'bg-red-50 border-2 border-red-400'
                    : 'bg-gray-50 border-2 border-gray-400'
              }`}
            >
              <div className="text-4xl mb-2">
                {comparisonData.improvement > 0
                  ? '📈'
                  : comparisonData.improvement < 0
                    ? '📉'
                    : '➡️'}
              </div>
              <h4 className="text-xl font-bold mb-2">
                {comparisonData.improvement > 0
                  ? '✅ 圖片增強有效！'
                  : comparisonData.improvement < 0
                    ? '⚠️ 增強後反而下降'
                    : '➡️ 無明顯變化'}
              </h4>
              <p className="text-3xl font-bold">
                {comparisonData.improvement > 0 ? '+' : ''}
                {comparisonData.improvement.toFixed(2)}%
              </p>
              <p className="text-sm text-gray-600 mt-2">信心度變化</p>

              <div className="mt-4 text-sm text-gray-700">
                <p>
                  {comparisonData.improvement > 5
                    ? '圖片增強顯著提升了 OCR 辨識品質！'
                    : comparisonData.improvement > 0
                      ? '圖片增強略微提升了辨識品質。'
                      : comparisonData.improvement < -5
                        ? '增強反而降低了品質，可能需要調整參數。'
                        : '增強效果不明顯，原始圖片可能已經很清晰。'}
                </p>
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
              {result.isValid ? '✅ 驗證成功' : '❌ 驗證失敗'}
            </h3>

            {result.isValid ? (
              <>
                <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                  <strong>身分證字號：</strong>
                  {result.extractedData?.idNumber || 'N/A'}
                </div>
                <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                  <strong>發證地區：</strong>
                  {result.extractedData?.areaName || 'N/A'}
                </div>
                <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                  <strong>信心分數：</strong>
                  {result.confidence.toFixed(2)}%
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

            <div className="text-xs text-gray-600 mt-4">
              處理時間：{result.metadata.processingTime}ms | 清晰度：
              {result.metadata.sharpness.toFixed(2)} | 尺寸：{result.metadata.width}x
              {result.metadata.height}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
