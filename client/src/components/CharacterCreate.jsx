import { useState } from 'react';
import { api } from '../services/api';
import styles from './CharacterCreate.module.css';

export default function CharacterCreate({ user, onCreated, onBack }) {
  const [form, setForm] = useState({ name: '', gender: 'female', age: '25', description: '' });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name is required'); return; }
    if (!form.age || parseInt(form.age) < 1 || parseInt(form.age) > 120) { setError('Enter a valid age'); return; }

    setLoading(true);
    setError('');

    const fd = new FormData();
    fd.append('userId', user.id);
    fd.append('name', form.name.trim());
    fd.append('gender', form.gender);
    fd.append('age', form.age);
    fd.append('description', form.description);
    fd.append('campaignPremise', form.campaignPremise);
    if (photo) fd.append('facePhoto', photo);

    try {
      const character = await api.createCharacter(fd);
      onCreated(character);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.topBar}>
          <button className={styles.backBtn} onClick={onBack}>← Back</button>
          <h1 className={styles.title}>Create Character</h1>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.photoSection}>
            <div className={styles.photoBox} onClick={() => document.getElementById('photoInput').click()}>
              {photoPreview
                ? <img src={photoPreview} alt="Face preview" className={styles.photoPreview} />
                : <div className={styles.photoPlaceholder}><span>+</span><span>Add face photo</span><span className={styles.photoHint}>Optional — guides image generation</span></div>
              }
            </div>
            <input id="photoInput" type="file" accept="image/*" onChange={handlePhoto} hidden />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Character Name</label>
              <input placeholder="e.g. Elara" value={form.name} onChange={set('name')} maxLength={40} />
            </div>
            <div className={styles.field} style={{ maxWidth: 100 }}>
              <label>Age</label>
              <input type="number" min="1" max="120" value={form.age} onChange={set('age')} />
            </div>
          </div>

          <div className={styles.field}>
            <label>Gender</label>
            <div className={styles.genderRow}>
              {['female', 'male'].map(g => (
                <button
                  key={g}
                  type="button"
                  className={`${styles.genderBtn} ${form.gender === g ? styles.active : ''}`}
                  onClick={() => setForm(f => ({ ...f, gender: g }))}
                >
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label>Character Description <span className={styles.optional}>(optional)</span></label>
            <textarea
              placeholder="Who is this person? Their background, personality, skills, what brought them to adventure..."
              value={form.description}
              onChange={set('description')}
              rows={3}
            />
          </div>


{error && <p className={styles.error}>{error}</p>}

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'Creating...' : 'Create Character'}
          </button>
        </form>
      </div>
    </div>
  );
}
