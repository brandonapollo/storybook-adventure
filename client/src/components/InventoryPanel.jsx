import styles from './InventoryPanel.module.css';

const TYPE_ICONS = { weapon: '⚔', armor: '🛡', potion: '⚗', misc: '◆' };

export default function InventoryPanel({ inventory }) {
  return (
    <div className={styles.panel}>
      <h4 className={styles.title}>Inventory</h4>
      {inventory.length === 0 ? (
        <p className={styles.empty}>Nothing yet</p>
      ) : (
        <div className={styles.list}>
          {inventory.map((item, i) => (
            <div key={i} className={styles.item} title={item.effect}>
              <span className={styles.icon}>{TYPE_ICONS[item.type] || '◆'}</span>
              <div className={styles.info}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.effect}>{item.effect}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
