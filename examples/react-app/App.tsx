import { useState, useRef } from 'react';
import { DocIdVerifier, type ITaiwanIdVerificationResult } from '@jko/docid-verifier';

// Initialize verifier outside component to reuse
const verifier = new DocIdVerifier();
let isInitialized = false;

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ITaiwanIdVerificationResult | null>(null);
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

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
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

    try {
      // Initialize verifier if needed
      if (!isInitialized) {
        await verifier.initialize();
        isInitialized = true;
      }

      // Verify document
      const verificationResult = await verifier.verifyTaiwanId(selectedFile);
      setResult(verificationResult);
    } catch (error) {
      alert(`驗證錯誤: ${error instanceof Error ? error.message : '未知錯誤'}`);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 to-indigo-600 py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">🪪 證件驗證系統</h1>
        <p className="text-gray-600 mb-8">上傳台灣身分證圖片進行驗證（POC 版本）</p>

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
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full rounded-lg shadow-md mb-4"
            />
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

        {/* Result */}
        {result && !verifying && (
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
              處理時間：{result.metadata.processingTime}ms |
              清晰度：{result.metadata.sharpness.toFixed(2)} |
              尺寸：{result.metadata.width}x{result.metadata.height}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

