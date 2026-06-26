import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, type Player, type GameState } from '../supabase';

function Add() {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [name, setName] = useState('');
  const [nameLocked, setNameLocked] = useState(false);
  const [songs, setSongs] = useState(['', '', '']);
  const [songsLocked, setSongsLocked] = useState([false, false, false]);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
    const sub = supabase
      .channel('game_state')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_state' }, loadData)
      .subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);

  async function loadData() {
    const { data: gs } = await supabase.from('game_state').select('*').eq('id', 1).single();
    if (gs) setGameState(gs);
    const { data: pl } = await supabase.from('players').select('*').order('created_at');
    if (pl) setPlayers(pl);
  }

  function validateYandexUrl(url: string): boolean {
    return /^https:\/\/music\.yandex\.(ru|com)\/(album|track)\/\d+/.test(url.trim());
  }

  function toggleSongLock(index: number) {
    if (!songsLocked[index]) {
      if (!songs[index].trim()) return;
      if (!validateYandexUrl(songs[index])) {
        setError('Некорректная ссылка на Яндекс.Музыку');
        return;
      }
      setError('');
    }
    const newLocked = [...songsLocked];
    newLocked[index] = !newLocked[index];
    setSongsLocked(newLocked);
  }

  async function handleSubmit() {
    setError('');
    if (!name.trim()) {
      setError('Введите имя');
      return;
    }
    const filledSongs = songs.filter((s, i) => s.trim() && songsLocked[i]);
    if (filledSongs.length === 0) {
      setError('Закрепите хотя бы одну ссылку на песню');
      return;
    }

    const { data: existing } = await supabase.from('players').select('*').eq('name', name.trim());
    if (existing && existing.length > 0) {
      setError('Игрок с таким именем уже существует');
      return;
    }

    const validSongs = songs.filter((s, i) => s.trim() && songsLocked[i]);
    const { error: insertError } = await supabase.from('players').insert({
      name: name.trim(),
      songs: validSongs,
      is_host: false,
    });

    if (insertError) {
      setError('Ошибка при записи: ' + insertError.message);
      return;
    }

    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
    setName('');
    setNameLocked(false);
    setSongs(['', '', '']);
    setSongsLocked([false, false, false]);
    loadData();
  }

  return (
    <section className="add">
      {success && (
        <div style={{
          position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
          background: 'var(--color1)', padding: '15px 30px', borderRadius: '15px',
          border: '2px solid var(--color3)', zIndex: 1000, fontWeight: 'bold',
        }}>
          Запись прошла успешно!
        </div>
      )}

      <h1>Дата ближайшей игры <span>{gameState?.next_game_date || '—'}</span></h1>

      <div>
        <h2>Желаете записаться на игру?</h2>

        <div className="addName">
          <span>Введите своё имя и вас добавят в список участников:</span>
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => !nameLocked && setName(e.target.value)}
              placeholder="Ваше имя"
              disabled={nameLocked}
            />
            <button
              onClick={() => {
                if (!name.trim()) return;
                setNameLocked(!nameLocked);
              }}
              style={{
                backgroundImage: nameLocked ? 'url(/remove.svg)' : 'url(/check.svg)',
              }}
            />
          </div>
        </div>

        <div className="listNames">
          <span>Список участников:</span>
          <ul>
            {players.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
            {players.length === 0 && <li style={{ opacity: 0.5 }}>Пока никто не записался</li>}
          </ul>
        </div>

        <div className="addMusicLinks">
          <span>Добавьте 1-3 ссылки на песни из Yandex.Music:</span>
          {songs.map((song, i) => (
            <div key={i} style={{ display: 'flex', gap: '10px', width: '100%' }}>
              <input
                type="text"
                value={song}
                onChange={(e) => !songsLocked[i] && setSongs(songs.map((s, idx) => idx === i ? e.target.value : s))}
                placeholder="https://music.yandex.ru/album/..."
                disabled={songsLocked[i]}
                style={{ width: '100%' }}
              />
              <button
                onClick={() => toggleSongLock(i)}
                style={{
                  minWidth: '40px', width: '40px', height: '40px', borderRadius: '10px',
                  border: '2px solid var(--color3)', backgroundColor: 'var(--color2)',
                  backgroundImage: songsLocked[i] ? 'url(/remove.svg)' : 'url(/check.svg)',
                  backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundSize: 'contain',
                }}
              />
            </div>
          ))}
        </div>

        {error && <div style={{ color: 'red', fontSize: '14px' }}>{error}</div>}

        <button onClick={handleSubmit}>Записаться на игру!</button>
      </div>
    </section>
  );
}

export default Add;