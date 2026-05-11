import { useEffect, useRef, useState } from 'react';
import styles from './NarrativeText.module.css';

export default function NarrativeText({ text, loading }) {
  const [displayed, setDisplayed] = useState('');
  const indexRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!text) return;
    setDisplayed('');
    indexRef.current = 0;
    clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      indexRef.current += 3;
      setDisplayed(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) clearInterval(timerRef.current);
    }, 16);

    return () => clearInterval(timerRef.current);
  }, [text]);

  const skip = () => {
    clearInterval(timerRef.current);
    setDisplayed(text || '');
  };

  return (
    <div className={styles.wrapper} onClick={skip}>
      {loading ? (
        <div className={styles.thinking}>
          <div className={styles.dot} /><div className={styles.dot} /><div className={styles.dot} />
        </div>
      ) : (
        <p className={styles.text}>{displayed}<span className={styles.cursor} /></p>
      )}
      {!loading && displayed.length < (text?.length || 0) && (
        <span className={styles.skipHint}>Click to skip</span>
      )}
    </div>
  );
}
