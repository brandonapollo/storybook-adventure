import { useEffect, useRef, useState } from 'react';
import styles from './AudioPlayer.module.css';

export default function AudioPlayer({ audioBase64 }) {
  const audioRef = useRef(null);
  const [muted, setMuted] = useState(() => localStorage.getItem('ag_muted') === 'true');

  useEffect(() => {
    if (!audioBase64 || muted) return;
    const audio = new Audio(`data:audio/mp3;base64,${audioBase64}`);
    audioRef.current = audio;
    audio.play().catch(() => {});
    return () => { audio.pause(); audio.src = ''; };
  }, [audioBase64]);

  useEffect(() => {
    if (muted && audioRef.current) {
      audioRef.current.pause();
    }
  }, [muted]);

  const toggle = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('ag_muted', String(next));
  };

  return (
    <button className={styles.btn} onClick={toggle} title={muted ? 'Unmute narration' : 'Mute narration'}>
      {muted ? '🔇' : '🔊'}
    </button>
  );
}
