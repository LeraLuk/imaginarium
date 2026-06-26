import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, type Player, type Song, type Vote, type GameState } from '../supabase';

function Who() {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<Player | null>(null);
  const [showLogin, setShowLogin] = useState(true);
  const [showDescription, setShowDescription] = useState<Song | null>(null);

  useEffect(() => {
    loadData();
    const sub = supabase
      .channel('who_updates')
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

  async function selectPlayer(playerId: string) {
    if (!currentUser) return;
    const existingVote = votes.find(v => v.song_id === songs[gameState?.current_song_index || 0]?.id && v.voter_id === currentUser.id);
    if (existingVote) {
      await supabase.from('votes').delete().eq('id', existingVote.id);
    }
    await supabase.from('votes').insert({
      song_id: songs[gameState?.current_song_index || 0]?.id,
      voter_id: currentUser.id,
      suspect_id: playerId,
    });
    setSelectedPlayer(playerId);
    loadData();
  }

  async function saveChoice() {
    if (!currentUser || !selectedPlayer) return;
    navigate('/who');
  }

  if (showLogin) {
    return (
      <section className="who" style={{ justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{
          background: 'var(--color4)', borderRadius: '20px', border: '2px solid var(--color3)',
          padding: '40px', maxWidth: '500px', width: '90%', textAlign: 'center',
        }}>
          <h2 style={{ marginBottom: '20px', color: 'var(--color3)' }}>Выберите себя</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {players.map((p) => (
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
          </div>
        </div>
      </section>
    );
  }

  const currentSong = songs[gameState?.current_song_index || 0];
  const myVote = votes.find(v => v.song_id === currentSong?.id && v.voter_id === currentUser?.id);
  const otherPlayers = players.filter(p => p.id !== currentUser?.id);

  return (
    <section className="who">
      <h1>Кто же это?</h1>

      {showDescription && (
        <div onClick={() => setShowDescription(null)} style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex',
          justifyContent: 'center', alignItems: 'center', padding: '20px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: 'var(--color4)', borderRadius: '20px', border: '2px solid var(--color3)',
            padding: '30px', maxWidth: '600px', width: '100%',
          }}>
            <h3 style={{ marginBottom: '15px' }}>{showDescription.title}</h3>
            <p style={{ lineHeight: '1.6' }}>{showDescription.description || 'Описание пока не добавлено'}</p>
            <button onClick={() => setShowDescription(null)} style={{
              marginTop: '20px', padding: '10px 30px', borderRadius: '10px',
              border: '2px solid var(--color3)', background: 'var(--color1)',
              fontFamily: 'var(--text)', cursor: 'pointer',
            }}>
              Закрыть
            </button>
          </div>
        </div>
      )}

      <div className="table">
        <div className="row head">
          <div className="nameSong">Название песни</div>
          {otherPlayers.map(p => (
            <div key={p.id}>{p.name}</div>
          ))}
        </div>

        {currentSong && (
          <div className="row body">
            <div
              className="nameSong"
              onClick={() => setShowDescription(currentSong)}
              style={{ cursor: 'pointer', textDecoration: 'underline' }}
            >
              {currentSong.title}
            </div>
            {otherPlayers.map(p => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  checked={myVote?.suspect_id === p.id}
                  onChange={() => selectPlayer(p.id)}
                />
                <span></span>
              </label>
            ))}
          </div>
        )}

        <div className="btn">
          <button onClick={saveChoice} disabled={!myVote}>
            Сохранить мой выбор
          </button>
        </div>
      </div>

      {currentUser?.is_host && (
        <button
          onClick={() => navigate('/host')}
          style={{
            marginTop: '20px', padding: '10px 30px', borderRadius: '10px',
            border: '2px solid var(--color3)', background: 'var(--color2)', color: 'white',
            fontFamily: 'var(--text)', cursor: 'pointer',
          }}
        >
          Перейти к доске ведущего
        </button>
      )}
    </section>
  );
}

export default Who;