import { useState, useRef } from 'react';
import { api } from '../services/api';
import SceneImage from './SceneImage';
import NarrativeText from './NarrativeText';
import StatsPanel from './StatsPanel';
import InventoryPanel from './InventoryPanel';
import ActionArea from './ActionArea';
import AudioPlayer from './AudioPlayer';
import ShopModal from './ShopModal';
import styles from './GameView.module.css';

export default function GameView({ initialData, onEnd }) {
  const [characters, setCharacters] = useState(initialData.characters);
  const [gameStates, setGameStates] = useState(initialData.gameStates);
  const [narrative, setNarrative] = useState(initialData.narrative);
  const [imageData, setImageData] = useState(initialData.imageData);
  const [choices, setChoices] = useState(initialData.choices || []);
  const [audioBase64, setAudioBase64] = useState(initialData.audioBase64);
  const [shopOfferings, setShopOfferings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [allDead, setAllDead] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [campaignProgress, setCampaignProgress] = useState('');
  const [campaignTitle] = useState(initialData.campaignTitle || '');
  const campaignId = initialData.campaign.id;
  const narrativeRef = useRef(null);

  const handleAction = async (action) => {
    if (loading || allDead || isVictory) return;
    setLoading(true);
    try {
      const res = await api.submitAction(campaignId, action);
      setNarrative(res.narrative);
      setImageData(res.imageData);
      setChoices(res.choices || []);
      setAudioBase64(res.audioBase64);
      setGameStates(prev => ({ ...prev, ...res.gameStates }));
      narrativeRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      setCharacters(res.characters);
      setCampaignProgress(res.campaignProgress || '');
      setShopOfferings(res.shopOfferings || null);
      if (res.allDead) { setAllDead(true); setChoices([]); }
      if (res.isVictory) { setIsVictory(true); setChoices([]); }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (characterId, item) => {
    await api.buyItem(campaignId, characterId, item);
    setShopOfferings(null);
    await handleAction(`${characters.find(c => c.id === characterId)?.name} purchased ${item.name} from the shop.`);
  };

  return (
    <div className={styles.layout}>
      <AudioPlayer audioBase64={audioBase64} />

      {campaignTitle && (
        <div className={styles.campaignBar}>
          <span className={styles.campaignTitle}>{campaignTitle}</span>
          {campaignProgress && <span className={styles.campaignProgress}>{campaignProgress}</span>}
        </div>
      )}

      <SceneImage imageData={imageData} loading={loading} />

      <div className={styles.main}>
        <div className={styles.narrative} ref={narrativeRef}>
          <NarrativeText text={narrative} loading={loading} />

          {allDead && (
            <div className={styles.deathScreen}>
              <h2>☠ Your party has fallen</h2>
              <p>Their tale will be remembered in legend.</p>
              <button className={styles.deathBtn} onClick={onEnd}>Begin a New Adventure</button>
            </div>
          )}

          {isVictory && (
            <div className={styles.victoryScreen}>
              <h2>⚔ Victory!</h2>
              <p>Your party has triumphed against all odds.</p>
              <button className={styles.victoryBtn} onClick={onEnd}>Start a New Campaign</button>
            </div>
          )}

          {!allDead && !isVictory && (
            <ActionArea choices={choices} onAction={handleAction} loading={loading} />
          )}
        </div>

        <div className={styles.sidebar}>
          {characters.map(c => (
            <div key={c.id} className={`${styles.characterPanel} ${!c.is_alive ? styles.dead : ''}`}>
              <StatsPanel gameState={gameStates[c.id]} character={c} />
              <InventoryPanel inventory={gameStates[c.id] ? JSON.parse(gameStates[c.id].inventory) : []} />
            </div>
          ))}
        </div>
      </div>

      {shopOfferings && (
        <ShopModal
          offerings={shopOfferings}
          characters={characters}
          gameStates={gameStates}
          onBuy={handleBuy}
          onClose={() => setShopOfferings(null)}
        />
      )}
    </div>
  );
}
