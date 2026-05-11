# Adventure Game

A browser-based D&D-style adventure game. Google Gemini acts as Dungeon Master, generating story, scene images, and audio narration for each turn.

## Setup

### 1. API Keys

Copy `.env.example` to `.env` and fill in your keys:

```
GEMINI_API_KEY=...
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
```

**Gemini API key** — get one free at [aistudio.google.com](https://aistudio.google.com/app/apikey)

**Google Cloud TTS** — enable the Text-to-Speech API in a GCP project, create a service account with the `Cloud Text-to-Speech API User` role, download the JSON key, and point `GOOGLE_APPLICATION_CREDENTIALS` at it.

### 2. Install & Run

```bash
npm install
npm run dev
```

Opens:
- Server: `http://localhost:3001`
- Client: `http://localhost:5173`

## How It Works

- **Multiple players** — each person creates a local profile on the home screen
- **Characters** — human only: name, gender, age, description, optional face photo
- **Face photo** — Gemini Vision extracts an appearance description used in every scene image prompt for visual consistency (fantasy illustration style)
- **Each turn** — submit an action (pick a choice or type freely) → Gemini narrates → scene image generated → audio narration plays
- **Combat** — app rolls d20 + stat modifier, passes result to Gemini for narration
- **Context** — full turn history stored in SQLite; rolling summary auto-generated every 5 turns to prevent context loss
- **Permadeath** — dead characters are preserved in the Hall of Fallen Heroes
