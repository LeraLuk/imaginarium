import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, type Player, type Song, type Vote, type GameState } from '../supabase';

function Results() {
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: gs } = await supabase.from('game_state').select('*').eq('id', 1).single();
    if (gs) setGameState(gs);
    const { data: pl } = await supabase.from('players').select('*');
    if (pl) setPlayers(pl);
    const { data: sn } = await supabase.from('songs').select('*').order('order_index');
    if (sn) setSongs(sn);
    const { data: vt } = await supabase.from('votes').select('*');
    if (vt) setVotes(vt);
  }

  function getStats() {
    const stats: Record<string, { correct: number; suspected: number; notSuspected: number }> = {};
    players.forEach(p => {
      stats[p.id] = { correct: 0, suspected: 0, notSuspected: 0 };
    });

    votes.forEach(vote => {
      const song = songs.find(s => s.id === vote.song_id);
      if (song && vote.suspect_id === song.sender_id) {
        stats[vote.voter_id].correct++;
      }
      stats[vote.suspect_id].suspected++;
    });

    players.forEach(p => {
      stats[p.id].notSuspected = votes.filter(v => v.suspect_id === p.id).length === 0 ? 1 : 0;
    });

    return stats;
  }

  const stats = getStats();

  const mostCorrect = [...players].sort((a, b) => stats[b.id].correct - stats[a.id].correct)[0];
  const mostSuspected = [...players].sort((a, b) => stats[b.id].suspected - stats[a.id].suspected)[0];
  const leastSuspected = [...players].sort((a, b) => stats[a.id].suspected - stats[b.id].suspected)[0];

  // Смешные номинации
  const randomGuesser = [...players].sort(() => Math.random() - 0.5)[0];
  const mostMysterious = [...players].sort((a, b) => {
    const aSongs = songs.filter(s => s.sender_id === a.id).length;
    const bSongs = songs.filter(s => s.sender_id === b.id).length;
    return bSongs - aSongs;
  })[0];

  return (
    <section className="add" style={{ paddingBottom: '50px' }}>
      <h1 style={{ color: 'white', marginTop: '5vh' }}>Результаты игры</h1>

      {selectedSong && (
        <div onClick={() => setSelectedSong(null)} style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex',
          justifyContent: 'center', alignItems: 'center', padding: '20px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: 'var(--color4)', borderRadius: '20px', border: '2px solid var(--color3)',
            padding: '30px', maxWidth: '600px', width: '100%',
          }}>
            <h3 style={{ marginBottom: '15px' }}>{selectedSong.title}</h3>
            <p style={{ lineHeight: '1.6' }}>{selectedSong.description || 'Описание не добавлено'}</p>
            <p style={{ marginTop: '10px', fontWeight: 'bold' }}>
              Отправитель: {players.find(p => p.id === selectedSong.sender_id)?.name}
            </p>
            <button onClick={() => setSelectedSong(null)} style={{
              marginTop: '20px', padding: '10px 30px', borderRadius: '10px',
              border: '2px solid var(--color3)', background: 'var(--color1)',
              fontFamily: 'var(--text)', cursor: 'pointer',
            }}>
              Закрыть
            </button>
          </div>
        </div>
      )}

      <div style={{
        width: '100%', maxWidth: '800px', background: 'var(--color4)',
        borderRadius: '20px', border: '2px solid var(--color3)', padding: '30px',
        display: 'flex', flexDirection: 'column', gap: '25px',
      }}>
        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--color1)', borderRadius: '15px', border: '2px solid var(--color3)' }}>
          <h3>🏆 Больше всех отгадал</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>{mostCorrect?.name || '—'}</p>
          <p>Правильных угадок: {stats[mostCorrect?.id]?.correct || 0}</p>
        </div>

        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--color1)', borderRadius: '15px', border: '2px solid var(--color3)' }}>
          <h3>🔍 Чаще всего подозревали</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>{mostSuspected?.name || '—'}</p>
          <p>Количество подозрений: {stats[mostSuspected?.id]?.suspected || 0}</p>
        </div>

        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--color1)', borderRadius: '15px', border: '2px solid var(--color3)' }}>
          <h3>🥷 Меньше всего подозревали</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>{leastSuspected?.name || '—'}</p>
        </div>

        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--color1)', borderRadius: '15px', border: '2px solid var(--color3)' }}>
          <h3>🎲 Случайный угадыватель</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>{randomGuesser?.name || '—'}</p>
          <p style={{ fontSize: '14px', opacity: 0.7 }}>Этот игрок выбирал наугад... или нет?</p>
        </div>

        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--color1)', borderRadius: '15px', border: '2px solid var(--color3)' }}>
          <h3>🎵 Музыкальный мистификатор</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>{mostMysterious?.name || '—'}</p>
          <p style={{ fontSize: '14px', opacity: 0.7 }}>Отправил больше всех песен</p>
        </div>

        <div style={{ marginTop: '20px' }}>
          <h3 style={{ textAlign: 'center', marginBottom: '15px' }}>Все песни:</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {songs.map(song => (
              <div
                key={song.id}
                onClick={() => setSelectedSong(song)}
                style={{
                  padding: '12px', background: 'white', borderRadius: '10px',
                  border: '2px solid var(--color2)', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}
              >
                <span>{song.title}</span>
                <span style={{ fontSize: '12px', opacity: 0.6 }}>👆 Нажми для описания</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={() => navigate('/')}
        style={{
          marginTop: '30px', padding: '12px 40px', borderRadius: '10px',
          border: '2px solid var(--color3)', background: 'var(--color2)', color: 'white',
          fontFamily: 'var(--text)', fontSize: '18px', cursor: 'pointer',
        }}
      >
        На главную
      </button>
    </section>
  );
}

export default Results;