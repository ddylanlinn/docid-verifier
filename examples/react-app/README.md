# React App Example

這是使用 DocID Verifier 的 React 範例。

## 安裝

```bash
# Create React app with TypeScript
npm create vite@latest docid-verifier-demo -- --template react-ts

# Install dependencies
cd docid-verifier-demo
npm install
npm install @jko/docid-verifier

# Install Tailwind CSS (for styling)
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

## 設定 Tailwind CSS

在 `tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

在 `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## 使用

將 `App.tsx` 複製到 `src/App.tsx`，然後：

```bash
npm run dev
```

## 功能

- 拖曳上傳圖片
- 即時預覽
- 驗證台灣身分證
- 顯示驗證結果
- 錯誤處理

## 注意事項

- Tesseract.js 會自動從 CDN 載入語言檔
- 首次載入可能需要幾秒鐘
- 建議在生產環境中使用 loading indicator

