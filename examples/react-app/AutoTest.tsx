import React, { useEffect, useState } from 'react';
import {
  ImageProcessor,
  type EnhancementMode,
} from '../../src/infrastructure/image/ImageProcessor';
import { TesseractAdapter } from '../../src/infrastructure/ocr/TesseractAdapter';
import type { IOcrResult } from '../../src/domain/ports/IOcrService';

interface TestResult {
  mode: EnhancementMode;
  success: boolean;
  processTime: number;
  ocrTime: number;
  totalTime: number;
  confidence: number;
  text: string;
  words: Array<{ text: string; confidence: number }>;
  imageStats: {
    width: number;
    height: number;
    sharpness: number;
  };
  error?: string;
}

interface TestSummary {
  results: TestResult[];
  bestMode: EnhancementMode | null;
  bestConfidence: number;
}

export default function AutoTest() {
  const [loading, setLoading] = useState(true);
  const [testImage, setTestImage] = useState<string | null>(null);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  const [currentTest, setCurrentTest] = useState<string>('初始化中...');

  useEffect(() => {
    void runAutoTest();
  }, []);

  /**
   * 載入測試圖片
   * 使用多種方式嘗試載入圖片，確保在不同環境下都能正常工作
   */
  const loadTestImage = async (): Promise<string> => {
    const imageFileName = '2.png';
    const imagePath = `/${imageFileName}`;

    try {
      console.log(`嘗試載入圖片: ${imagePath}`);
      const response = await fetch(imagePath);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: 無法載入圖片 ${imagePath}`);
      }

      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) {
        throw new Error(`不是圖片格式: ${blob.type}`);
      }

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          console.log(`✅ 成功載入圖片: ${imagePath}`);
          resolve(reader.result as string);
        };
        reader.onerror = () => {
          reject(new Error('讀取圖片失敗'));
        };
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('載入圖片失敗:', errorMsg);
      throw new Error(
        `無法載入測試圖片 "${imageFileName}"。\n\n` +
          `請確認圖片位於 public 目錄：\n` +
          `  examples/react-app/public/${imageFileName}`
      );
    }
  };

  /**
   * 執行單一模式測試
   */
  const runSingleTest = async (
    mode: EnhancementMode,
    imageDataUrl: string
  ): Promise<TestResult> => {
    const result: TestResult = {
      mode,
      success: false,
      processTime: 0,
      ocrTime: 0,
      totalTime: 0,
      confidence: 0,
      text: '',
      words: [],
      imageStats: { width: 0, height: 0, sharpness: 0 },
    };

    let ocrService: TesseractAdapter | null = null;

    try {
      setCurrentTest(`測試 ${mode} 模式...`);

      // 創建 ImageProcessor
      const imageProcessor = new ImageProcessor(mode);

      // 等待 OpenCV 初始化（如果是 opencv 模式）
      if (mode === 'opencv') {
        setCurrentTest('等待 OpenCV 初始化...');
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      // 創建 TesseractAdapter
      setCurrentTest(`初始化 OCR 服務 (${mode})...`);
      ocrService = new TesseractAdapter({ lang: 'chi_tra+eng' });
      await ocrService.initialize();

      // 處理圖片
      setCurrentTest(`處理圖片 (${mode})...`);
      const processStartTime = Date.now();
      const processedImage = await imageProcessor.processImage(imageDataUrl);
      result.processTime = Date.now() - processStartTime;
      result.imageStats = {
        width: processedImage.width,
        height: processedImage.height,
        sharpness: processedImage.sharpness,
      };

      // OCR 識別
      setCurrentTest(`執行 OCR 識別 (${mode})...`);
      const ocrStartTime = Date.now();
      const ocrResult = await ocrService.extractText(processedImage.data);
      result.ocrTime = Date.now() - ocrStartTime;
      result.totalTime = result.processTime + result.ocrTime;
      result.confidence = ocrResult.confidence;
      result.text = ocrResult.text;
      result.words = (ocrResult.words || []).map((w) => ({
        text: w.text,
        confidence: w.confidence,
      }));

      result.success = true;
      console.log(`✅ ${mode} 模式測試完成:`, result);
    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      console.error(`❌ ${mode} 模式測試失敗:`, error);
    } finally {
      if (ocrService) {
        await ocrService.terminate();
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    return result;
  };

  /**
   * 執行自動化測試
   */
  const runAutoTest = async (): Promise<void> => {
    try {
      setLoading(true);
      setCurrentTest('載入測試圖片...');

      // 載入測試圖片
      const imageDataUrl = await loadTestImage();
      setTestImage(imageDataUrl);

      const modes: EnhancementMode[] = ['none', 'opencv', 'canvas'];
      const results: TestResult[] = [];

      // 依序測試三種模式
      for (const mode of modes) {
        const result = await runSingleTest(mode, imageDataUrl);
        results.push(result);
      }

      // 計算最佳模式
      const successfulResults = results.filter((r) => r.success);
      const bestResult = successfulResults.reduce(
        (best, current) => (current.confidence > best.confidence ? current : best),
        successfulResults[0]
      );

      const summary: TestSummary = {
        results,
        bestMode: bestResult?.mode || null,
        bestConfidence: bestResult?.confidence || 0,
      };

      setSummary(summary);
      setCurrentTest('測試完成！');

      // 輸出結果到控制台
      console.log('\n📊 ========== 測試結果摘要 ==========');
      console.table(
        results.map((r) => ({
          模式: r.mode,
          成功: r.success ? '✅' : '❌',
          信心度: `${r.confidence.toFixed(2)}%`,
          總時間: `${r.totalTime}ms`,
        }))
      );

      if (summary.bestMode) {
        console.log(
          `\n🏆 最佳模式: ${summary.bestMode} (信心度: ${summary.bestConfidence.toFixed(2)}%)`
        );
      }

      console.log('\n📝 詳細文字識別結果:');
      results.forEach((r) => {
        if (r.success) {
          console.log(`\n【${r.mode} 模式】`);
          console.log(`信心度: ${r.confidence.toFixed(2)}%`);
          console.log(`總時間: ${r.totalTime}ms`);
          console.log(`文字內容: ${r.text}`);
        }
      });

      console.log('\n=====================================\n');

      // console.log(`精準內容：
      //   中華民國國民身分證
      //   姓名 林小明
      //   出生年月日 民國 72 年 1 月 1 日
      //   發證日期 民國107年10月15日(北市)換發
      //   性別 男
      //   A123456789
      //   `);
    } catch (error) {
      console.error('❌ 自動化測試失敗:', error);
      setCurrentTest(`測試失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 70) return 'text-green-600';
    if (confidence >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBg = (confidence: number): string => {
    if (confidence >= 70) return 'bg-green-50 border-green-200';
    if (confidence >= 40) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-indigo-600 py-12 px-4">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold mb-2 text-center">🤖 OCR 自動化測試</h1>
        <p className="text-center text-gray-600 mb-8">
          自動測試三種增強模式（none, opencv, canvas）
        </p>

        {/* 狀態顯示 */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-3">
            {loading ? (
              <div className="w-6 h-6 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            ) : (
              <span className="text-2xl">{summary ? '✅' : '❌'}</span>
            )}
            <div>
              <div className="font-semibold text-gray-800">{currentTest}</div>
              {summary && (
                <div className="text-sm text-gray-600 mt-1">
                  最佳模式: <strong>{summary.bestMode}</strong> ({summary.bestConfidence.toFixed(2)}
                  %)
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 測試圖片預覽 */}
        {testImage && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">測試圖片</h3>
            <img
              src={testImage}
              alt="Test Image"
              className="w-full max-w-md mx-auto rounded-lg shadow-md"
            />
          </div>
        )}

        {/* 測試結果 */}
        {summary && (
          <div className="space-y-6">
            {/* 詳細結果卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {summary.results.map((result, index) => (
                <div
                  key={index}
                  className={`border rounded-lg p-4 ${getConfidenceBg(result.confidence)}`}
                >
                  <h3 className="text-lg font-semibold mb-3">
                    {result.mode}
                  </h3>

                  {result.success ? (
                    <>
                      <div className="space-y-2 text-sm mb-4">
                        <div>
                          <strong>信心度:</strong>{' '}
                          <span className={`font-bold ${getConfidenceColor(result.confidence)}`}>
                            {result.confidence.toFixed(2)}%
                          </span>
                        </div>
                        <div>
                          <strong>總時間:</strong> {result.totalTime}ms
                        </div>
                      </div>

                      <div>
                        <strong className="block mb-2">識別文字:</strong>
                        <div className="bg-white p-3 rounded text-xs font-mono max-h-32 overflow-y-auto border">
                          {result.text || '(無文字)'}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-red-600">
                      <strong>錯誤:</strong> {result.error || '未知錯誤'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 重新測試按鈕 */}
        {summary && (
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setSummary(null);
                setTestImage(null);
                void runAutoTest();
              }}
              className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-all"
            >
              🔄 重新測試
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
