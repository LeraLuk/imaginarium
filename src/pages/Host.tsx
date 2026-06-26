import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, type Player, type Song, type Vote, type GameState } from '../supabase';

function Host() {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [currentUser, setCurrentUser] = useState<Player | null>(null);
  const [showLogin, setShowLogin] = useState(true);

  useEffect(() => {
    loadData();
    const sub = supabase
      .channel('host_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_state' }, loadData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, loadData)
      .subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);

  async function loadData() {
    const { data: gs } = await supabase.from('game_state').select('*').eq('id', 1).single();
    if (gs) {
      setGameState(gs);
      if (gs.status === 'finished') {
        navigate('/results');
        return;
      }
    }
    const { data: pl } = await supabase.from('players').select('*').order('created_at');
    if (pl) setPlayers(pl);
    const { data: sn } = await supabase.from('songs').select('*').order('order_index');
    if (sn) setSongs(sn);
    const { data: vt } = await supabase.from('votes').select('*');
    if (vt) setVotes(vt);
  }

  function getYandexEmbedUrl(url: string): string {
    const match = url.match(/track\/(\d+)/);
    if (match) return `https://music.yandex.ru/iframe/#track/${match[1]}`;
    const albumMatch = url.match(/album\/(\d+)/);
    if (albumMatch) return `https://music.yandex.ru/iframe/#album/${albumMatch[1]}`;
    return url;
  }

  async function nextSong() {
    if (!gameState) return;
    const nextIndex = gameState.current_song_index + 1;
    if (nextIndex >= songs.length) {
      await supabase.from('game_state').update({ status: 'finished' }).eq('id', 1);
    } else {
      await supabase.from('game_state').update({ current_song_index: nextIndex }).eq('id', 1);
    }
  }

  async function prevSong() {
    if (!gameState || gameState.current_song_index <= 0) return;
    await supabase.from('game_state').update({ current_song_index: gameState.current_song_index - 1 }).eq('id', 1);
  }

  const currentSong = songs[gameState?.current_song_index || 0];
  const currentVotes = votes.filter(v => v.song_id === currentSong?.id);
  const votedPlayerIds = new Set(currentVotes.map(v => v.voter_id));

  if (showLogin) {
    const hosts = players.filter(p => p.is_host);
    return (
      <section className="host" style={{ justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{
          background: 'var(--color4)', borderRadius: '20px', border: '2px solid var(--color3)',
          padding: '40px', maxWidth: '500px', width: '90%', textAlign: 'center',
        }}>
          <h2 style={{ marginBottom: '20px', color: 'var(--color3)' }}>Выберите себя (ведущий)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {hosts.map((p) => (
              <button
                key={p.id}
                onClick={() => { setCurrentUser(p); setShowLogin(false); }}
                style={{
                  padding: '15px', borderRadius: '10px', border: '2px solid var(--color3)',
                  background: 'var(--color1)', fontFamily: 'var(--text)', fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                {p.name}
              </button>
            ))}
            {hosts.length === 0 && <p>Ведущий не назначен</p>}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="host">
      <h1>Доска ведущего</h1>

      <div>
        <div className="songList">
          <span>Песни:</span>
          <ul>
            {songs.map((s, i) => (
              <li
                key={s.id}
                style={{
                  fontWeight: i === (gameState?.current_song_index || 0) ? 'bold' : 'normal',
                  color: i === (gameState?.current_song_index || 0) ? 'var(--color3)' : 'inherit',
                }}
              >
                {s.title}
              </li>
            ))}
          </ul>
        </div>

        <div className="all">
          <div className="yandexMusic">
            <span>Играет песня - {currentSong?.title || '—'}</span>
            {currentSong && (
              <iframe
                src={getYandexEmbedUrl(currentSong.yandex_url)}
                width="100%"
                height="200"
                frameBorder="0"
                allow="autoplay; encrypted-media"
                style={{ borderRadius: '10px', marginTop: '10px' }}
              />
            )}
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px', justifyContent: 'center' }}>
              <button onClick={prevSong} disabled={!gameState || gameState.current_song_index <= 0} style={{
                padding: '8px 20px', borderRadius: '8px', border: '2px solid var(--color3)',
                background: 'var(--color1)', fontFamily: 'var(--text)', cursor: 'pointer',
              }}>
                ← Предыдущая
              </button>
              <button onClick={nextSong} style={{
                padding: '8px 20px', borderRadius: '8px', border: '2px solid var(--color3)',
                background: 'var(--color1)', fontFamily: 'var(--text)', cursor: 'pointer',
              }}>
                Следующая →
              </button>
            </div>
          </div>

          <div className="those">
            <span>Тот, кто отправил эту песню:</span>
            <div>
              {currentSong ? (
                <>
                  <p><strong>{players.find(p => p.id === currentSong.sender_id)?.name || 'Неизвестно'}</strong></p>
                  <p style={{ marginTop: '8px', fontSize: '14px' }}>{currentSong.description || 'Описание не добавлено'}</p>
                </>
              ) : '—'}
            </div>
          </div>

          <div className="choise">
            <span>Свой выбор сделали</span>
            <ul>
              {players.map(p => (
                <li key={p.id} className={votedPlayerIds.has(p.id) ? 'yes' : 'no'}>
                  {p.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <button
        onClick={() => navigate('/who')}
        style={{
          marginTop: '20px', padding: '10px 30px', borderRadius: '10px',
          border: '2px solid var(--color3)', background: 'var(--color2)', color: 'white',
          fontFamily: 'var(--text)', cursor: 'pointer',
        }}
      >
        Перейти к голосованию
      </button>
    </section>
  );
}

export default Host;