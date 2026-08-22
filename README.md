# Seedance Video Generator

A web application that generates 15-second videos using AI. Upload 1-2 character photos, choose a style, and let Seedance AI create an amazing video via kie.ai.

## Features

- 🎬 **12+ video styles** - Comedy, Drama, Action, Sports, and more
- 📸 **Multi-character support** - Use 1 or 2 character photos
- 🎨 **Beautiful UI** - Midnight arcade aesthetic with glassmorphism
- 🚀 **Fast generation** - ~10 minutes from submission to delivery
- 💾 **Easy download** - Save your videos locally

## Supported Styles

- **Comedia** - Borracho en un bar, Hombre llega tarde
- **Deportes** - Olimpiadas (Martillo)
- **Baile** - Dance Crazy (70s Disco)
- **Drama** - Costa Medical, Melodrama
- **Sci-Fi** - Time Freeze
- **Acción** - El Gran Escape, Motorizado
- **Fama** - Famoso por 15 segundos
- **Estilo** - El Mixólogo

## Tech Stack

- **Backend**: Node.js / Express
- **Frontend**: Vanilla JavaScript
- **AI**: Seedance 2.0 Fast via [kie.ai](https://kie.ai)
- **Styling**: Custom CSS with Midnight Arcade theme

## Local Setup

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Add your KIE_API_KEY to .env
KIE_API_KEY=your_api_key_here

# Start development server
npm run dev

# Or production
npm start
```

Visit `http://localhost:3000`

## Environment Variables

- `KIE_API_KEY` - Your kie.ai API key (required)
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Set to `production` for production builds

## API Endpoints

### POST `/api/generate`
Generate a new video.

**Body:**
```
FormData:
- images: File[] (1-2 image files)
- style: string (style ID)
```

**Response:**
```json
{
  "taskId": "string",
  "status": "waiting"
}
```

### GET `/api/status/:taskId`
Poll generation progress.

**Response:**
```json
{
  "id": "string",
  "status": "starting|processing|succeeded|failed",
  "output": "string (video URL)",
  "error": "string|null",
  "progress": 0-100
}
```

## Production Deployment

### Railway

This app is configured for Railway deployment. Simply connect your GitHub repository and Railway will auto-deploy on push.

**Required env vars:**
- `KIE_API_KEY`

### Docker

```bash
docker build -t seedance .
docker run -p 3000:3000 -e KIE_API_KEY=your_key seedance
```

## License

MIT

