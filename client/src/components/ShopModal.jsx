import { useState } from 'react';
import styles from './ShopModal.module.css';

export default function ShopModal({ offerings, characters, gameStates, onBuy, onClose }) {
  const [buyingFor, setBuyingFor] = useState(characters[0]?.id);
  const buyerGold = gameStates[buyingFor]?.gold ?? 0;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Shop</h2>
          <button className={styles.close} onClick={onClose}>✕</button>
        </div>

        {characters.length > 1 && (
          <div className={styles.buyerRow}>
            <span className={styles.buyerLabel}>Buying for:</span>
            <div className={styles.buyerBtns}>
              {characters.filter(c => c.is_alive).map(c => (
                <button
                  key={c.id}
                  className={`${styles.buyerBtn} ${buyingFor === c.id ? styles.active : ''}`}
                  onClick={() => setBuyingFor(c.id)}
                >
                  {c.name} <span className={styles.gold}>◈ {gameStates[c.id]?.gold ?? 0}g</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {characters.length === 1 && (
          <p className={styles.goldLine}>◈ {buyerGold}g available</p>
        )}

        <div className={styles.items}>
          {offerings.map((item, i) => (
            <div key={i} className={styles.item}>
              <div className={styles.itemInfo}>
                <span className={styles.itemName}>{item.name}</span>
                <span className={styles.itemEffect}>{item.effect}</span>
              </div>
              <div className={styles.itemRight}>
                <span className={styles.cost}>◈ {item.cost}g</span>
                <button
                  className={styles.buyBtn}
                  disabled={buyerGold < item.cost}
                  onClick={() => onBuy(buyingFor, item)}
                >
                  Buy
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
