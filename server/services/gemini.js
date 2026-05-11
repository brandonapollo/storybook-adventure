const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const TEXT_MODEL = 'gemini-2.5-flash';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

async function generateTurnResponse(prompt) {
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: 'application/json', temperature: 0.9 },
  });
  return JSON.parse(response.candidates[0].content.parts[0].text);
}

async function generateCampaignOutline(premise, characters) {
  const partyDesc = characters.map(c =>
    `- ${c.name}, ${c.age}-year-old ${c.gender}${c.description ? ': ' + c.description : ''}`
  ).join('\n');

  const prompt = `Create a 3-act fantasy campaign outline for a party of adventurers:
${partyDesc}

Campaign premise: ${premise || 'A classic fantasy adventure involving ancient evil, unlikely heroes, and a world in need of saving.'}

Return a JSON object:
{
  "title": "Campaign title",
  "hook": "One dramatic sentence introducing the adventure",
  "acts": [
    { "number": 1, "title": "Act title", "summary": "2-3 sentence summary" },
    { "number": 2, "title": "Act title", "summary": "2-3 sentence summary" },
    { "number": 3, "title": "Act title", "summary": "2-3 sentence summary — climax and resolution" }
  ],
  "openingNarrative": "3-4 paragraph opening scene in second person plural (you and your companions...), introducing all party members",
  "openingImagePrompt": "Detailed visual description of the opening scene — location, atmosphere, lighting. No character descriptions."
}`;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: 'application/json', temperature: 1.0 },
  });
  return JSON.parse(response.candidates[0].content.parts[0].text);
}

async function generateInitialEntities(characters, campaignOutline) {
  const charDescs = characters.map(c =>
    `${c.name}: ${c.description || 'No description.'}`
  ).join('\n');

  const prompt = `You are building a visual consistency dictionary for a fantasy illustration campaign.

Character descriptions:
${charDescs}

Campaign setting: ${campaignOutline?.hook || 'A fantasy adventure.'}

Identify every companion animal, pet, mount, or recurring NPC that is explicitly mentioned in the character descriptions above. For each one, write a locked visual description (30-40 words) covering: species, exact size, exact colors, markings, and any distinctive features. Be extremely specific with colors and proportions.

Return a JSON object where each key is the entity's name and the value is its locked visual description. Only include entities explicitly mentioned. If none are mentioned, return {}.

Example format:
{
  "Pip the conure": "a small green cheek conure approximately 25cm long, bright emerald green body, vivid red forehead patch, yellow-orange cheeks and chest, dark grey beak, long tapered tail feathers"
}`;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: 'application/json', temperature: 0.3 },
  });
  try {
    return JSON.parse(response.candidates[0].content.parts[0].text);
  } catch {
    return {};
  }
}

async function extractNewEntities(narrative, existingEntities) {
  const existingNames = Object.keys(existingEntities).join(', ') || 'none yet';

  const prompt = `You are maintaining a visual consistency dictionary for a fantasy illustration campaign.

Existing locked entities: ${existingNames}

New narrative turn:
"${narrative}"

Identify any animal, creature, mount, or named NPC that:
1. Appears meaningfully in this narrative (not just mentioned in passing)
2. Is NOT already in the existing locked entities list
3. Is likely to recur in future scenes

For each new entity, write a locked visual description (30-40 words) covering exact species, size, colors, markings, and distinctive features.

Return a JSON object of ONLY new entities to add. If there are none, return {}.`;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: 'application/json', temperature: 0.3 },
  });
  try {
    return JSON.parse(response.candidates[0].content.parts[0].text);
  } catch {
    return {};
  }
}

async function generateVisualProfile(character, campaignOutline) {
  const prompt = `You are creating a locked visual profile for a fantasy illustration character. This profile will be injected verbatim into every image generation prompt to keep the character's appearance identical across all scenes.

Character details:
- Name: ${character.name}
- Gender: ${character.gender}
- Age: ${character.age}
- Description: ${character.description || 'An ordinary person drawn into adventure.'}
- Facial appearance: ${character.appearance || 'Not specified.'}
- Campaign setting: ${campaignOutline?.hook || 'A fantasy adventure.'}

Write a single dense paragraph (50-70 words) describing ONLY fixed visual attributes that must stay identical in every scene:
1. Exact clothing items with specific colors (e.g. "worn brown leather vest over a cream linen shirt")
2. Hair style and color
3. Any signature accessories or carried items (e.g. "a battered satchel on her left hip")
4. Skin tone and build

Do NOT include mood, expression, or setting. Be specific with colors. This is a consistency anchor.`;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { temperature: 0.4 },
  });
  return response.candidates[0].content.parts[0].text.trim();
}

async function extractAppearanceFromPhoto(photoPath) {
  const imageData = fs.readFileSync(photoPath);
  const base64 = imageData.toString('base64');
  const ext = photoPath.split('.').pop().toLowerCase();
  const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType, data: base64 } },
        { text: 'Describe this person\'s physical appearance for fantasy illustration prompts. Include: hair color and style, eye color and shape, facial structure, skin tone, notable features. Be specific and visual. 2-3 sentences.' },
      ],
    }],
  });
  return response.candidates[0].content.parts[0].text.trim();
}

async function generateSceneImage(imagePrompt, characters, persistentEntities = {}) {
  const partyClause = characters.map(c => {
    const profile = c.visual_profile || c.appearance || `a ${c.gender}, age ${c.age}`;
    return `${c.name}: ${profile}`;
  }).join(' | ');

  const entityEntries = Object.entries(persistentEntities);
  const entityClause = entityEntries.length > 0
    ? ' ENTITIES (keep identical): ' + entityEntries.map(([name, desc]) => `${name}: ${desc}`).join(' | ')
    : '';

  const fullPrompt = `IMPORTANT — keep ALL appearances EXACTLY as described. CHARACTERS: ${partyClause}.${entityClause} SCENE: ${imagePrompt}. Art style: fantasy illustration, digital painting, cinematic lighting, highly detailed, not photorealistic.`;

  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
      config: { responseModalities: ['IMAGE'] },
    });
    const parts = response.candidates[0].content.parts;
    const imagePart = parts.find(p => p.inlineData);
    return imagePart ? imagePart.inlineData.data : null;
  } catch (err) {
    console.error('Image generation failed:', err.message);
    return null;
  }
}

async function summarizeTurns(turns, existingSummary) {
  const turnText = turns.map(t =>
    `Turn ${t.turn_number}: Party action: "${t.player_action}". ${t.narrative}`
  ).join('\n\n');

  const prompt = `Summarize this ongoing D&D adventure for context compression.

Existing summary:
${existingSummary || '(None yet)'}

Recent turns:
${turnText}

Write a concise summary (max 300 words) of the complete adventure so far, including key events, discoveries, and current story state. Past tense.`;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  });
  return response.candidates[0].content.parts[0].text.trim();
}

module.exports = {
  generateTurnResponse,
  generateCampaignOutline,
  generateInitialEntities,
  extractNewEntities,
  generateVisualProfile,
  extractAppearanceFromPhoto,
  generateSceneImage,
  summarizeTurns,
};
