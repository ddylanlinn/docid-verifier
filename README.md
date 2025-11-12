# DocID Verifier

一個證件識別驗證的 TypeScript library，支援台灣身分證及其他證件類型。

## 特色

- ✅ **Clean Architecture**: 分層架構，易於維護與擴展
- ✅ **TypeScript**: 完整的型別定義
- ✅ **多環境支援**: 瀏覽器與 Node.js 雙支援
- ✅ **台灣身分證驗證**: 包含格式、檢查碼驗證
- ✅ **圖像品質檢測**: 清晰度、尺寸比例驗證
- ✅ **OCR 文字識別**: 使用 Tesseract.js
- ✅ **可擴展設計**: 易於新增其他證件類型

## 安裝

### NPM

```bash
npm install @jko/docid-verifier
```

### Yarn

```bash
yarn add @jko/docid-verifier
```

### PNPM

```bash
pnpm add @jko/docid-verifier
```

### CDN

```html
<script src="https://unpkg.com/@jko/docid-verifier/dist/index.umd.js"></script>
```

## 快速開始

### Node.js

```typescript
import { DocIdVerifier } from '@jko/docid-verifier';

const verifier = new DocIdVerifier();

// 初始化（載入 OCR worker）
await verifier.initialize();

// 驗證台灣身分證
const result = await verifier.verifyTaiwanId('./path/to/id-card.jpg');

if (result.isValid) {
  console.log('驗證成功！');
  console.log('身分證字號:', result.extractedData?.idNumber);
  console.log('發證地區:', result.extractedData?.areaName);
} else {
  console.log('驗證失敗:', result.errors);
}

// 清理資源
await verifier.terminate();
```

### 瀏覽器

```html
<!DOCTYPE html>
<html>
<head>
  <title>DocID Verifier</title>
</head>
<body>
  <input type="file" id="imageInput" accept="image/*">
  <div id="result"></div>

  <script type="module">
    import { DocIdVerifier } from '@jko/docid-verifier';

    const verifier = new DocIdVerifier();
    await verifier.initialize();

    document.getElementById('imageInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const result = await verifier.verifyTaiwanId(file);
      
      document.getElementById('result').innerHTML = result.isValid
        ? `✅ 驗證成功: ${result.extractedData?.idNumber}`
        : `❌ 驗證失敗: ${result.errors.map(e => e.message).join(', ')}`;
    });
  </script>
</body>
</html>
```

### 便利函數（Tree-shakable）

```typescript
import { verifyTaiwanId, verifyDocument } from '@jko/docid-verifier';

// 使用預設 verifier instance
const result = await verifyTaiwanId('./id-card.jpg');

// 自動偵測證件類型
const autoResult = await verifyDocument('./document.jpg');
```

## API 文件

### DocIdVerifier

主要驗證類別。

#### Constructor

```typescript
constructor(config?: IVerifierConfig)
```

**Config 選項：**

```typescript
interface IVerifierConfig {
  ocrProvider?: 'tesseract' | 'custom';
  tesseractConfig?: {
    lang?: string;          // 語言設定，預設 'chi_tra+eng'
    workerPath?: string;    // 自定義 worker 路徑
    langPath?: string;      // 自定義語言檔路徑
  };
}
```

#### Methods

##### `initialize(): Promise<void>`

初始化 verifier（載入 OCR worker）。

##### `verify(image: ImageInput): Promise<IVerificationResult>`

驗證證件（自動偵測類型）。

**ImageInput 類型：**
- `string`: 檔案路徑、URL 或 Base64
- `Buffer`: Node.js buffer
- `Blob` / `File`: 瀏覽器檔案物件
- `HTMLImageElement` / `HTMLCanvasElement`: DOM 元素

##### `verifyTaiwanId(image: ImageInput): Promise<ITaiwanIdVerificationResult>`

專門驗證台灣身分證。

##### `getImageQuality(image: ImageInput): Promise<IImageQualityMetrics>`

取得圖像品質指標，不執行完整驗證。

##### `terminate(): Promise<void>`

清理資源（終止 OCR worker）。

##### `isReady(): boolean`

檢查 verifier 是否已初始化。

### 驗證結果

```typescript
interface IVerificationResult {
  isValid: boolean;                    // 是否驗證通過
  confidence: number;                  // OCR 信心分數（0-100）
  documentType: DocumentType;          // 證件類型
  errors: IVerificationError[];        // 錯誤訊息
  extractedData?: Record<string, unknown>;  // 提取的資料
  metadata: {
    width: number;                     // 圖像寬度
    height: number;                    // 圖像高度
    aspectRatio: number;               // 寬高比
    sharpness: number;                 // 清晰度分數
    processingTime: number;            // 處理時間（ms）
  };
}

interface ITaiwanIdVerificationResult extends IVerificationResult {
  documentType: DocumentType.TAIWAN_ID;
  extractedData?: {
    idNumber?: string;      // 身分證字號
    areaName?: string;      // 發證地區
  };
}
```

### 錯誤碼

| 錯誤碼 | 說明 |
|--------|------|
| `IMAGE_TOO_BLURRY` | 圖像太模糊 |
| `INVALID_ASPECT_RATIO` | 尺寸比例不符 |
| `OCR_FAILED` | OCR 識別失敗 |
| `NO_TAIWAN_ID_FOUND` | 找不到台灣身分證格式 |
| `INVALID_FORMAT` | 格式不符合台灣身分證 |
| `INVALID_CHECKSUM` | 檢查碼錯誤 |
| `INVALID_GENDER` | 性別碼錯誤 |

## 進階使用

### 自定義 Tesseract 配置

```typescript
const verifier = new DocIdVerifier({
  tesseractConfig: {
    lang: 'eng',  // 僅使用英文
    langPath: 'https://custom-cdn.com/tessdata',
  },
});
```

### 僅使用驗證規則（無 OCR）

```typescript
import { TaiwanIdValidator } from '@jko/docid-verifier';

const result = TaiwanIdValidator.validate('A123456789');
console.log(result.isValid);  // true

// 從文字中提取身分證字號
const ids = TaiwanIdValidator.extractFromText('姓名：王小明，身分證：A123456789');
console.log(ids);  // ['A123456789']

// 取得發證地區
const area = TaiwanIdValidator.getAreaName('A');
console.log(area);  // '台北市'
```

### 檢查圖像品質

```typescript
const verifier = new DocIdVerifier();
await verifier.initialize();

const quality = await verifier.getImageQuality('./image.jpg');

console.log('清晰度:', quality.sharpness);
console.log('是否清晰:', quality.isSharp);
console.log('寬高比:', quality.aspectRatio);
console.log('尺寸是否符合:', quality.isValidAspectRatio);
```

## 圖像要求

為獲得最佳驗證結果，請確保圖像符合以下條件：

- ✅ **清晰度**: 清楚對焦，文字清晰可辨
- ✅ **尺寸**: 寬高比約 1.585（台灣身分證標準）
- ✅ **光線**: 均勻光線，避免陰影或反光
- ✅ **角度**: 正面拍攝，避免過度傾斜
- ✅ **解析度**: 建議至少 800x500 像素

## 範例

更多範例請參考 [examples](./examples) 目錄：

- [Browser CDN](./examples/browser-cdn) - 使用 CDN 的瀏覽器範例
- [React App](./examples/react-app) - React 整合範例
- [Node.js](./examples/nodejs) - Node.js 服務端使用

## 效能建議

### 瀏覽器

- 使用 Web Workers 避免阻塞主執行緒
- Lazy load Tesseract.js（僅在需要時載入）
- 限制圖像大小（建議 < 2000px）

### Node.js

- 安裝 `sharp` 以獲得更好的圖像處理效能：
  ```bash
  npm install sharp
  ```
- 重用 verifier instance，避免重複初始化
- 考慮使用連線池管理多個 worker

## 擴展性

### 新增其他證件類型

```typescript
// 未來功能（規劃中）
verifier.registerDocumentType('PASSPORT', PassportValidator);
verifier.registerDocumentType('DRIVER_LICENSE', DriverLicenseValidator);
```

### 使用自定義 OCR Provider

```typescript
// 未來功能（規劃中）
import { GoogleVisionAdapter } from './custom-ocr';

const verifier = new DocIdVerifier({
  ocrProvider: 'custom',
  customOcrService: new GoogleVisionAdapter(apiKey),
});
```

## 授權

MIT License

## 貢獻

歡迎貢獻！請參考 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 問題回報

請至 [GitHub Issues](https://github.com/jko/docid-verifier/issues) 回報問題。

