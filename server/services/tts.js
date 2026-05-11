const VOICE_NAME = process.env.TTS_VOICE_NAME || 'en-US-Neural2-D';
const API_KEY = process.env.GOOGLE_TTS_API_KEY;
const TTS_URL = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${API_KEY}`;

async function synthesizeNarrative(text) {
  if (!API_KEY) throw new Error('GOOGLE_TTS_API_KEY is not set');

  const cleanText = text.replace(/[*_~`]/g, '').trim();

  const res = await fetch(TTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text: cleanText },
      voice: { languageCode: VOICE_NAME.startsWith('en-GB') ? 'en-GB' : 'en-US', name: VOICE_NAME },
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9, pitch: -2.0 },
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(`TTS API error: ${err.error?.message || res.status}`);
  }

  const data = await res.json();
  return data.audioContent;
}

module.exports = { synthesizeNarrative };
