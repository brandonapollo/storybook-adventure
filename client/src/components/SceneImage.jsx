import styles from './SceneImage.module.css';

export default function SceneImage({ imageData, loading }) {
  return (
    <div className={`${styles.wrapper} ${loading ? styles.loading : ''}`}>
      {imageData ? (
        <img
          src={`data:image/png;base64,${imageData}`}
          alt="Scene"
          className={styles.image}
        />
      ) : (
        <div className={styles.placeholder}>
          {loading ? <div className={styles.spinner} /> : <span className={styles.icon}>⚔</span>}
        </div>
      )}
      {loading && <div className={styles.overlay}><div className={styles.spinner} /></div>}
    </div>
  );
}
