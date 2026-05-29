# حمّل وانجز - Backend API Server

Backend service for video extraction and downloading. Handles YouTube (via youtubei.js) and 1800+ platforms (via yt-dlp).

## Quick Deploy

### Railway (Recommended)

1. Go to [railway.app](https://railway.app) and sign up
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your fork of this repository
4. Set the **Root Directory** to `hammel-backend`
5. Add environment variables:
   - `FRONTEND_URL` = your Vercel URL (e.g. `https://hammel-w-engez.vercel.app`)
6. Deploy! 🚀

### Render

1. Go to [render.com](https://render.com) and sign up
2. Click **"New"** → **"Web Service"**
3. Connect your GitHub repo
4. Set **Root Directory** to `hammel-backend`
5. Set **Dockerfile Path** to `./Dockerfile`
6. Add environment variables:
   - `FRONTEND_URL` = your Vercel URL
7. Deploy!

## Local Development

```bash
# Install dependencies
npm install

# Install yt-dlp (required for non-YouTube platforms)
pip install yt-dlp
# or on macOS:
# brew install yt-dlp

# Start dev server
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check & capabilities |
| POST | `/api/extract` | Analyze URL & extract video info |
| POST | `/api/download-url` | Get direct download URL |
| GET | `/api/proxy-download` | Proxy stream file to browser |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3031` | Server port |
| `FRONTEND_URL` | No | `http://localhost:3000` | Frontend URL for CORS |
| `NODE_ENV` | No | `development` | Environment |

## How It Works

```
Browser → Next.js (Vercel) → Backend (Railway) → Video CDN
            ↑                      ↓
         UI only            yt-dlp / youtubei.js
         + SQLite           + File streaming
```

1. **YouTube**: Uses `youtubei.js` (pure JavaScript, no binary needed)
2. **Other platforms**: Uses `yt-dlp` (installed in Docker container)
3. **Download**: Proxied through the backend to avoid CORS issues
