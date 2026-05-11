import { useState, useEffect } from 'react';
import { api } from '../services/api';
import styles from './UserSelect.module.css';

export default function UserSelect({ onSelect }) {
  const [users, setUsers] = useState([]);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError('');
    try {
      const user = await api.createUser(newName.trim());
      onSelect(user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Adventure Game</h1>
        <p className={styles.subtitle}>Who is playing?</p>

        {!loading && users.length > 0 && (
          <div className={styles.userList}>
            {users.map(u => (
              <button key={u.id} className={styles.userBtn} onClick={() => onSelect(u)}>
                {u.name}
              </button>
            ))}
          </div>
        )}

        <div className={styles.divider}><span>or</span></div>

        <form onSubmit={handleCreate} className={styles.form}>
          <input
            placeholder="Enter your name..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            maxLength={32}
            autoFocus
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submitBtn}>Begin Adventure</button>
        </form>
      </div>
    </div>
  );
}
