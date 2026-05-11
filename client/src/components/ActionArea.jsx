import { useState } from 'react';
import styles from './ActionArea.module.css';

export default function ActionArea({ choices, onAction, loading }) {
  const [freeText, setFreeText] = useState('');

  const handleFree = (e) => {
    e.preventDefault();
    if (!freeText.trim() || loading) return;
    onAction(freeText.trim());
    setFreeText('');
  };

  const handleChoice = (choice) => {
    if (loading) return;
    onAction(choice);
  };

  return (
    <div className={styles.wrapper}>
      {choices.length > 0 && (
        <div className={styles.choices}>
          {choices.map((c, i) => (
            <button
              key={i}
              className={styles.choice}
              onClick={() => handleChoice(c)}
              disabled={loading}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className={styles.divider}><span>or act freely</span></div>

      <form onSubmit={handleFree} className={styles.freeForm}>
        <input
          placeholder="Type your own action..."
          value={freeText}
          onChange={e => setFreeText(e.target.value)}
          disabled={loading}
          autoComplete="off"
        />
        <button type="submit" className={styles.goBtn} disabled={loading || !freeText.trim()}>
          {loading ? '...' : 'Go'}
        </button>
      </form>
    </div>
  );
}
