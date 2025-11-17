# React App Example

這是使用 DocID Verifier 的 React 範例。

## 開發模式（不需要 build）

在此資料夾執行：

```bash
# 安裝依賴（首次）
npm install

# 啟動 React 開發伺服器
npm run dev
```

瀏覽器開啟 `http://localhost:3000`

## 工作原理

- 本 example 有自己的 `package.json`，不影響主專案
- 使用 Vite 作為開發伺服器
- 透過 `vite.config.ts` 的 alias，`@jko/docid-verifier` 直接指向 `../../src/index.ts`
- 修改上層 `src/` 的程式碼會即時 hot reload
- **無需 build**，直接讀取 TypeScript 原始碼

## 功能

- ✅ 拖曳上傳圖片
- ✅ 即時預覽
- ✅ 驗證台灣身分證
- ✅ 顯示驗證結果
- ✅ 錯誤處理
- ✅ Hot Module Replacement (HMR)

## 注意事項

- Tesseract.js 會自動從 CDN 載入語言檔
- 首次載入可能需要幾秒鐘
- 使用 Tailwind CDN（生產環境建議改用編譯版本）
