# React App Example

React example using DocID Verifier.

## Development

Run in this directory:

```bash
# Install dependencies (first time)
npm install

# Start dev server
npm run dev
```

Open `http://localhost:3000` in browser.

## Setup

1. Copy `.env.example` to `.env`
2. Add your Google Vision API key to `.env`:
   ```
   VITE_VISION_API_KEY=your_api_key_here
   ```

## How It Works

- Separate `package.json` from main project
- Uses Vite dev server
- Alias `@library/docid-verifier` points to `../../src/index.ts` via `vite.config.ts`
- Hot reload when modifying `src/` code
- **No build required** - reads TypeScript source directly

## Notes

- Tesseract.js loads language files from CDN
- First load may take a few seconds
- Uses Tailwind CDN (use compiled version for production)
