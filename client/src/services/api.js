const BASE = '/api';

async function req(method, path, body, isFormData = false) {
  const opts = { method, headers: {} };
  if (body) {
    if (isFormData) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  getUsers: () => req('GET', '/users'),
  createUser: (name) => req('POST', '/users', { name }),

  getCharacters: (userId) => req('GET', `/characters/user/${userId}`),
  getCampaigns: (userId) => req('GET', `/campaigns/user/${userId}`),
  createCharacter: (formData) => req('POST', '/characters', formData, true),

  startGame: (characterIds, premise) => req('POST', '/game/start', { characterIds, premise }),
  resumeGame: (campaignId) => req('POST', `/game/${campaignId}/resume`),
  submitAction: (campaignId, action) => req('POST', `/game/${campaignId}/action`, { action }),
  buyItem: (campaignId, characterId, item) => req('POST', `/game/${campaignId}/shop/buy`, { characterId, item }),
};
