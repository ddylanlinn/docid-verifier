# Contributing to DocID Verifier

感謝你考慮為 DocID Verifier 做出貢獻！

## 開發設置

### 前置要求

- Node.js 18+
- npm, yarn 或 pnpm

### 安裝

```bash
# Clone repository
git clone https://github.com/jko/docid-verifier.git
cd docid-verifier

# Install dependencies
npm install

# Run tests
npm test

# Build
npm run build
```

## 開發流程

1. Fork 此專案
2. 建立你的 feature branch (`git checkout -b feature/amazing-feature`)
3. 提交你的變更 (`git commit -m 'feat: add amazing feature'`)
4. 推送到 branch (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## Commit 規範

我們使用 [Conventional Commits](https://www.conventionalcommits.org/)：

- `feat`: 新功能
- `fix`: 修復 bug
- `docs`: 文件變更
- `style`: 程式碼格式（不影響功能）
- `refactor`: 重構（不是新功能也不是 bug 修復）
- `test`: 新增或修改測試
- `chore`: 建置工具或輔助工具的變更

範例：
```
feat(taiwan-id): add new validation rule
fix(ocr): resolve memory leak in worker
docs(readme): update installation instructions
```

## 編碼規範

- 使用 TypeScript strict mode
- 遵循 ESLint 規則
- 使用 Prettier 格式化
- 撰寫測試覆蓋新功能
- 更新相關文件

## Pull Request 檢查清單

- [ ] 程式碼遵循專案風格
- [ ] 已撰寫/更新測試
- [ ] 所有測試通過
- [ ] 已更新文件
- [ ] Commit 訊息遵循規範
- [ ] PR 描述清楚說明變更內容

## 報告 Bug

請使用 [GitHub Issues](https://github.com/jko/docid-verifier/issues) 並包含：

- Bug 描述
- 重現步驟
- 預期行為
- 實際行為
- 環境資訊（瀏覽器/Node.js 版本等）
- 相關程式碼或截圖

## 建議新功能

我們歡迎新功能建議！請先建立 Issue 討論，避免重複工作。

## 問題？

有任何問題歡迎在 Issues 中詢問或聯繫維護者。

感謝你的貢獻！ 🎉

