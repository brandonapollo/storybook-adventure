import styles from './StatsPanel.module.css';

function Bar({ value, max, color }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={styles.barTrack}>
      <div className={styles.barFill} style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export default function StatsPanel({ gameState, character }) {
  const xpForNext = [300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000];
  const xpPrev = gameState.level > 1 ? [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000][gameState.level - 1] : 0;
  const xpNext = xpForNext[gameState.level - 1] || xpForNext[xpForNext.length - 1];
  const xpProgress = gameState.xp - xpPrev;
  const xpNeeded = xpNext - xpPrev;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        {character.face_photo_path && (
          <img
            src={`/uploads/faces/${character.face_photo_path.split('/').pop()}`}
            alt={character.name}
            className={styles.portrait}
          />
        )}
        <div>
          <h3 className={styles.name}>{character.name}</h3>
          <p className={styles.meta}>{character.gender} · Age {character.age}</p>
        </div>
      </div>

      <div className={styles.statGroup}>
        <div className={styles.statRow}>
          <span className={styles.label}>HP</span>
          <span className={styles.value} style={{ color: 'var(--hp-bar)' }}>{gameState.health}/{gameState.max_health}</span>
        </div>
        <Bar value={gameState.health} max={gameState.max_health} color="var(--hp-bar)" />
      </div>

      <div className={styles.statGroup}>
        <div className={styles.statRow}>
          <span className={styles.label}>Level {gameState.level}</span>
          <span className={styles.value} style={{ color: 'var(--xp-bar)' }}>{gameState.xp} XP</span>
        </div>
        <Bar value={xpProgress} max={xpNeeded} color="var(--xp-bar)" />
      </div>

      <div className={styles.grid2}>
        <div className={styles.stat}>
          <span className={styles.statIcon}>⚔</span>
          <span className={styles.statLabel}>STR</span>
          <span className={styles.statVal}>{gameState.strength}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>✦</span>
          <span className={styles.statLabel}>MAG</span>
          <span className={styles.statVal}>{gameState.magic}</span>
        </div>
      </div>

      <div className={styles.gold}>
        <span className={styles.goldIcon}>◈</span>
        <span className={styles.goldVal}>{gameState.gold}g</span>
      </div>
    </div>
  );
}
