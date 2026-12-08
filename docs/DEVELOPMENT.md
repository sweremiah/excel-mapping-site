# Development Guide — `excel-map-site`

## Prerequisites

- **Node.js** `>= 20`
- **pnpm** `>= 10` (do **not** use `npm install`—`package.json` uses the pnpm-specific `link:` protocol for `excel-mapping`)
- The sibling repository `../excel-map-lib` with `packages/core` built (`dist/` generated)

---

## Initial Setup

1. Build the core library in `excel-map-lib`:
   ```powershell
   cd ..\excel-map-lib
   pnpm install
   pnpm run build
   ```
2. Install dependencies and start the dev server in `excel-map-site`:
   ```powershell
   cd ..\excel-map-site
   pnpm install
   pnpm dev
   ```
3. Open `http://localhost:3001` (Studio) or `http://localhost:3001/home` (Home overview).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Next.js dev server on port `3001` (`next dev -p 3001`) |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Serve the production build on port `3001` (`next start -p 3001`) |
| `pnpm typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |

---

## Troubleshooting (Windows / pnpm)

### 1. `Cannot find module '.../node_modules/next/dist/bin/next'` or `Can't resolve 'zod'` after moving folders
On Windows, `pnpm` creates NTFS directory junctions with **absolute paths**. If you move or rename the parent folder containing `excel-map-site` or `excel-map-lib`, those junctions become stale.

Fix by forcing `pnpm` to recreate the junctions in **both** repos:
```powershell
cd ..\excel-map-lib
pnpm install --force

cd ..\excel-map-site
pnpm install --force
```

### 2. PowerShell blocks `pnpm` / `npm` scripts
If PowerShell reports that `pnpm.ps1` cannot be loaded due to execution policy, either invoke `pnpm.cmd` directly, run in Command Prompt / Git Bash, or allow local scripts:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### 3. Page renders unstyled after running `pnpm build` while `pnpm dev` is running
`next build` overwrites the `.next` directory used by `next dev`. Stop the dev server (`Ctrl+C`), run `pnpm dev` again, and hard-refresh the browser (`Ctrl+Shift+R`).

### 4. Updated sample rules don't appear on reload
`MapperStudio` restores `excel-map-studio:autosave:v1` from `localStorage` on mount. Clear `localStorage` for `http://localhost:3001` in DevTools (or click the **Clear all** button twice) to load the fresh starter sample rules.

---

## Extending the App

- **Adding a new sample workbook**: Add a new `SampleWorkbook` entry in `src/lib/samples.ts` using `createGridFromArray` and a `specVersion: 1` `starterConfig`.
- **Adding a new modal**: Wrap its content in `src/components/Modal.tsx` so `Escape` dismissal, backdrop click-to-close, and ARIA dialog attributes work consistently.
- **Updating `excel-mapping` library code**: After editing `../excel-map-lib/packages/core/src`, run `pnpm run build` in `excel-map-lib` so `packages/core/dist` updates for `excel-map-site`.
