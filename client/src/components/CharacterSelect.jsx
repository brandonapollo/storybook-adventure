import { useState, useEffect } from 'react';
import { api } from '../services/api';
import styles from './CharacterSelect.module.css';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr + 'Z').getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function CharacterSelect({ user, onCreateNew, onGameStarted, onSwitchUser }) {
  const [characters, setCharacters] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [premise, setPremise] = useState('');
  const [starting, setStarting] = useState(false);
  const [resuming, setResuming] = useState(null);

  useEffect(() => {
    Promise.all([
      api.getCharacters(user.id),
      api.getCampaigns(user.id),
    ]).then(([chars, camps]) => {
      setCharacters(chars);
      setCampaigns(camps);
    }).finally(() => setLoading(false));
  }, [user.id]);

  const activeCampaigns = campaigns.filter(c => c.is_active);

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleResume = async (campaignId) => {
    setResuming(campaignId);
    try {
      const data = await api.resumeGame(campaignId);
      onGameStarted(data);
    } catch (err) {
      console.error(err);
    } finally {
      setResuming(null);
    }
  };

  const handleStart = async () => {
    if (selected.length === 0 || starting) return;
    setStarting(true);
    try {
      const data = await api.startGame(selected, premise.trim() || undefined);
      onGameStarted(data);
    } catch (err) {
      console.error(err);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Welcome, {user.name}</h1>
          <p className={styles.subtitle}>Continue an adventure or start a new one</p>
        </div>
        <button className={styles.switchBtn} onClick={onSwitchUser}>Switch Player</button>
      </div>

      {loading ? <p className={styles.loading}>Loading...</p> : (
        <>
          {activeCampaigns.length > 0 && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Active Campaigns</h2>
              <div className={styles.campaignList}>
                {activeCampaigns.map(camp => (
                  <div key={camp.id} className={styles.campaignCard}>
                    <div className={styles.campaignInfo}>
                      <span className={styles.campaignName}>{camp.title}</span>
                      <span className={styles.campaignMeta}>
                        {camp.characters.map(c => c.name).join(' & ')} · Turn {camp.turn_count} · {timeAgo(camp.updated_at)}
                      </span>
                    </div>
                    <div className={styles.campaignParty}>
                      {camp.characters.map(c => (
                        <span key={c.id} className={`${styles.campChar} ${!c.alive_in_campaign ? styles.campCharDead : ''}`}>
                          {c.face_photo_path
                            ? <img src={`/uploads/faces/${c.face_photo_path.split('/').pop()}`} alt={c.name} className={styles.campPortrait} />
                            : <span className={styles.campInitial}>{c.name[0]}</span>
                          }
                          <span>{c.name}</span>
                          {!c.alive_in_campaign && <span className={styles.deadBadge}>☠</span>}
                        </span>
                      ))}
                    </div>
                    <button
                      className={styles.resumeBtn}
                      onClick={() => handleResume(camp.id)}
                      disabled={resuming === camp.id}
                    >
                      {resuming === camp.id ? 'Loading...' : 'Resume'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>New Campaign</h2>
            <p className={styles.sectionHint}>Select one or more characters</p>
            <div className={styles.grid}>
              {characters.map(c => {
                const isSelected = selected.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                    onClick={() => toggleSelect(c.id)}
                  >
                    {isSelected && <div className={styles.checkmark}>✓</div>}
                    {c.face_photo_path && (
                      <img
                        src={`/uploads/faces/${c.face_photo_path.split('/').pop()}`}
                        alt={c.name}
                        className={styles.portrait}
                      />
                    )}
                    <div className={styles.cardBody}>
                      <h2 className={styles.charName}>{c.name}</h2>
                      <p className={styles.charMeta}>{c.gender} · Age {c.age}</p>
                      {c.description && <p className={styles.charDesc}>{c.description}</p>}
                    </div>
                  </div>
                );
              })}

              <button className={styles.newCard} onClick={onCreateNew}>
                <span className={styles.plus}>+</span>
                <span>New Character</span>
              </button>
            </div>

            {selected.length > 0 && (
              <div className={styles.launchPanel}>
                <div className={styles.launchParty}>
                  {selected.map(id => {
                    const c = characters.find(x => x.id === id);
                    return <span key={id} className={styles.partyPip}>{c?.name}</span>;
                  })}
                </div>
                <textarea
                  className={styles.premiseInput}
                  placeholder="Campaign premise (optional) — describe the adventure you want..."
                  value={premise}
                  onChange={e => setPremise(e.target.value)}
                  rows={2}
                />
                <button className={styles.startBtn} onClick={handleStart} disabled={starting}>
                  {starting ? 'Generating campaign...' : `Begin Adventure${selected.length > 1 ? ` (${selected.length} heroes)` : ''}`}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
