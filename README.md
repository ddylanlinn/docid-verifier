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
