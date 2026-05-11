import { useState, useEffect } from 'react';
import UserSelect from './components/UserSelect';
import CharacterSelect from './components/CharacterSelect';
import CharacterCreate from './components/CharacterCreate';
import GameView from './components/GameView';
import { api } from './services/api';

const STORAGE_KEY = 'ag_session';

function loadSession() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
}

function saveSession(user, campaignId) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, campaignId }));
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export default function App() {
  const [screen, setScreen] = useState('loading');
  const [user, setUser] = useState(null);
  const [gameData, setGameData] = useState(null);

  // On mount, try to restore session from localStorage
  useEffect(() => {
    const session = loadSession();
    if (session?.campaignId && session?.user) {
      api.resumeGame(session.campaignId)
        .then(data => {
          setUser(session.user);
          setGameData(data);
          setScreen('game');
        })
        .catch(() => {
          clearSession();
          setScreen('users');
        });
    } else {
      setScreen('users');
    }
  }, []);

  const handleUserSelected = (u) => { setUser(u); setScreen('characters'); };
  const handleCreateCharacter = () => setScreen('create');
  const handleCharacterCreated = () => setScreen('characters');

  const handleGameStarted = (data) => {
    setGameData(data);
    setScreen('game');
    saveSession(user, data.campaign.id);
  };

  const handleEnd = () => {
    clearSession();
    setGameData(null);
    setScreen('characters');
  };

  if (screen === 'loading') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--accent)', fontFamily: 'Cinzel, serif', fontSize: '1.2rem' }}>
      Loading...
    </div>
  );
  if (screen === 'users') return <UserSelect onSelect={handleUserSelected} />;
  if (screen === 'characters') return (
    <CharacterSelect
      user={user}
      onCreateNew={handleCreateCharacter}
      onGameStarted={handleGameStarted}
      onSwitchUser={() => { clearSession(); setScreen('users'); }}
    />
  );
  if (screen === 'create') return (
    <CharacterCreate user={user} onCreated={handleCharacterCreated} onBack={() => setScreen('characters')} />
  );
  if (screen === 'game') return (
    <GameView initialData={gameData} onEnd={handleEnd} />
  );
}
