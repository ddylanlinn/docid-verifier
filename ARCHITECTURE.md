# 專案架構說明

## 概覽

DocID Verifier 採用 **Clean Architecture** 設計，將業務邏輯與外部依賴完全分離，確保程式碼的可測試性、可維護性與可擴展性。

## 架構分層

```
src/
├── domain/              # 領域層（核心業務邏輯）
│   ├── entities/        # 實體
│   ├── rules/           # 業務規則
│   └── ports/           # 介面定義（依賴反轉）
├── application/         # 應用層（用例編排）
│   ├── types/           # 型別定義
│   └── usecases/        # 用例
├── infrastructure/      # 基礎設施層（外部實現）
│   ├── ocr/             # OCR 服務實現
│   └── image/           # 圖像處理實現
└── presentation/        # 表現層（對外 API）
    ├── DocIdVerifier.ts # 主要類別
    └── functions.ts     # 便利函數
```

## 各層職責

### 1. Domain Layer（領域層）

**職責**：定義核心業務邏輯與規則，不依賴任何外部框架或技術細節。

**組成**：

- **Entities**: 業務實體
  - `DocumentId.ts`: 證件實體，包含證件資料與方法
  
- **Rules**: 驗證規則
  - `TaiwanIdValidator.ts`: 台灣身分證驗證規則（格式、檢查碼）
  
- **Ports**: 介面定義（依賴反轉原則）
  - `IOcrService.ts`: OCR 服務介面
  - `IImageProcessor.ts`: 圖像處理介面

**設計原則**：
- 純函數，無副作用
- 不依賴外部框架
- 可獨立測試

### 2. Application Layer（應用層）

**職責**：編排業務流程，協調領域層與基礎設施層。

**組成**：

- **UseCases**: 用例實現
  - `VerifyDocument.ts`: 完整的證件驗證流程
    1. 圖像預處理
    2. 品質驗證
    3. OCR 文字提取
    4. 證件類型識別
    5. 格式驗證
    6. 結果組裝

- **Types**: 應用層型別
  - `VerificationResult.ts`: 驗證結果型別

**設計原則**：
- 依賴介面而非實現（Dependency Inversion）
- Single Responsibility（每個用例一個職責）
- 可組合性

### 3. Infrastructure Layer（基礎設施層）

**職責**：實現 Domain 層定義的介面，處理外部系統互動。

**組成**：

- **OCR 實現**
  - `TesseractAdapter.ts`: Tesseract.js 適配器
    - 實現 `IOcrService` 介面
    - 處理 Browser/Node.js 環境差異
    - Worker 管理

- **圖像處理實現**
  - `ImageProcessor.ts`: 圖像處理器
    - 實現 `IImageProcessor` 介面
    - Canvas API（瀏覽器）
    - Sharp（Node.js，可選）
    - 清晰度檢測（Laplacian variance）
    - 尺寸驗證
    - 對比度增強

**設計原則**：
- Adapter Pattern（適配外部服務）
- Strategy Pattern（可替換實現）
- 環境適配（Browser vs Node.js）

### 4. Presentation Layer（表現層）

**職責**：提供對外 API，隱藏內部實現細節。

**組成**：

- `DocIdVerifier.ts`: 主要類別
  - 封裝完整功能
  - 管理資源生命週期
  - 提供簡單易用的 API

- `functions.ts`: 便利函數
  - Tree-shakable 導出
  - 函數式 API
  - 單例模式（預設 verifier）

**設計原則**：
- Facade Pattern（簡化介面）
- 單一入口
- 向後相容

## 依賴關係圖

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │
│  (DocIdVerifier, functions)             │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│         Application Layer               │
│  (VerifyDocument UseCase)               │
└──────────┬──────────────────────────────┘
           │
           ├──────────────┐
           ▼              ▼
┌──────────────┐  ┌───────────────────┐
│ Domain Layer │  │Infrastructure Layer│
│  (Entities,  │◀─│  (TesseractAdapter,│
│   Rules,     │  │   ImageProcessor)  │
│   Ports)     │  │                    │
└──────────────┘  └────────────────────┘
```

**依賴方向**：
- Infrastructure → Domain（實現介面）
- Application → Domain（使用介面）
- Application → Infrastructure（注入實現）
- Presentation → Application（調用用例）

## 設計模式

### 1. Dependency Inversion（依賴反轉）

```typescript
// Domain 定義介面
interface IOcrService {
  extractText(image: ImageInput): Promise<IOcrResult>;
}

// Infrastructure 實現介面
class TesseractAdapter implements IOcrService {
  // 實現細節
}

// Application 依賴介面
class VerifyDocument {
  constructor(private ocrService: IOcrService) {}
}
```

### 2. Adapter Pattern（適配器模式）

```typescript
// 將 Tesseract.js 適配為我們的介面
class TesseractAdapter implements IOcrService {
  async extractText(image: ImageInput): Promise<IOcrResult> {
    // 適配 Tesseract.js API
  }
}
```

### 3. Strategy Pattern（策略模式）

```typescript
// 可替換的 OCR 實現
const verifier = new DocIdVerifier({
  ocrProvider: 'tesseract', // 或 'custom'
});
```

### 4. Facade Pattern（外觀模式）

```typescript
// 簡化複雜的內部流程
class DocIdVerifier {
  async verify(image: ImageInput): Promise<IVerificationResult> {
    // 內部協調多個服務
  }
}
```

## 測試策略

### 單元測試
- **Domain Layer**: 測試純業務邏輯
  - `TaiwanIdValidator.test.ts`
  - `DocumentId.test.ts`

- **Infrastructure Layer**: 測試具體實現
  - `ImageProcessor.test.ts`

### 整合測試
- **Application Layer**: 測試完整流程
  - `verify.test.ts`

### 測試金字塔
```
         /\
        /  \  E2E (少量)
       /────\
      /      \  Integration (適量)
     /────────\
    /          \  Unit (大量)
   /────────────\
```

## 擴展點

### 1. 新增證件類型

```typescript
// 1. 在 Domain 新增驗證規則
class PassportValidator { ... }

// 2. 在 Application 整合
class VerifyDocument {
  private identifyDocumentType(text: string): DocumentType {
    // 加入新的識別邏輯
  }
}
```

### 2. 替換 OCR Provider

```typescript
// 1. 實現 IOcrService 介面
class GoogleVisionAdapter implements IOcrService { ... }

// 2. 注入新實現
const verifier = new DocIdVerifier({
  ocrProvider: 'custom',
  customOcrService: new GoogleVisionAdapter(),
});
```

### 3. 新增圖像處理功能

```typescript
// 在 IImageProcessor 介面新增方法
interface IImageProcessor {
  detectWatermark(image: ImageInput): Promise<boolean>;
}

// ImageProcessor 實現新方法
class ImageProcessor implements IImageProcessor {
  async detectWatermark(image: ImageInput): Promise<boolean> {
    // 實現邏輯
  }
}
```

## 環境適配

### 瀏覽器環境
- 使用 Canvas API 處理圖像
- Tesseract.js WebAssembly 版本
- 支援 File、Blob 輸入

### Node.js 環境
- 使用 Sharp 處理圖像（可選）
- Tesseract.js Node 版本
- 支援 Buffer、檔案路徑輸入

### 判斷邏輯
```typescript
const isNode = typeof window === 'undefined';
```

## 效能考量

1. **Lazy Loading**: Tesseract worker 延遲初始化
2. **Worker Reuse**: 重用 OCR worker，避免重複初始化
3. **Image Compression**: 限制最大尺寸（2000px）
4. **Memory Management**: 適時釋放資源

## 安全性

1. **輸入驗證**: 檢查圖像格式與大小
2. **錯誤處理**: 詳細的錯誤碼與訊息
3. **資料隱私**: 本地處理，不上傳至伺服器（除非使用雲端 OCR）

## 未來規劃

### Phase 2
- [ ] 支援更多證件類型（護照、駕照）
- [ ] 整合雲端 OCR（Google Vision, AWS Textract）
- [ ] 防偽特徵檢測

### Phase 3
- [ ] 機器學習模型整合
- [ ] 自動裁切與校正
- [ ] 批次處理 API

## 總結

此架構的優勢：
- ✅ **可測試性**: 各層獨立測試
- ✅ **可維護性**: 職責分明，易於修改
- ✅ **可擴展性**: 新增功能不影響現有程式碼
- ✅ **可替換性**: 任何外部依賴都可替換
- ✅ **跨平台**: Browser 與 Node.js 雙支援

