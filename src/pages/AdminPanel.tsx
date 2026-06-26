import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase, type Player, type Song, type GameState } from '../supabase';

function AdminPanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const [players, setPlayers] = useState<Player[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [nextDate, setNextDate] = useState('');
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [lieMode, setLieMode] = useState(false);

  const isLieMode = location.pathname.includes('lie') || lieMode;

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: gs } = await supabase.from('game_state').select('*').eq('id', 1).single();
    if (gs) {
      setGameState(gs);
      setNextDate(gs.next_game_date || '');
    }
    const { data: pl } = await supabase.from('players').select('*').order('created_at');
    if (pl) setPlayers(pl);
    const { data: sn } = await supabase.from('songs').select('*').order('order_index');
    if (sn) {
      setSongs(sn);
      const descs: Record<string, string> = {};
      sn.forEach(s => { descs[s.id] = s.description || ''; });
      setDescriptions(descs);
    }
  }

  async function updateDate() {
    await supabase.from('game_state').update({ next_game_date: nextDate }).eq('id', 1);
    loadData();
  }

  async function deletePlayer(id: string) {
    await supabase.from('players').delete().eq('id', id);
    loadData();
  }

  async function deleteSong(id: string) {
    await supabase.from('songs').delete().eq('id', id);
    loadData();
  }

  async function updateDescription(songId: string) {
    await supabase.from('songs').update({ description: descriptions[songId] }).eq('id', songId);
    loadData();
  }

  async function startGame() {
    // Перемешиваем песни
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i++) {
      await supabase.from('songs').update({ order_index: i }).eq('id', shuffled[i].id);
    }
    await supabase.from('game_state').update({ status: 'voting', current_song_index: 0 }).eq('id', 1);
    loadData();
  }

  async function finishGame() {
    await supabase.from('game_state').update({ status: 'finished' }).eq('id', 1);
  }

  async function setHost(playerId: string) {
    // Снимаем хост со всех
    await supabase.from('players').update({ is_host: false }).neq('id', '00000000-0000-0000-0000-000000000000');
    // Назначаем нового
    await supabase.from('players').update({ is_host: true }).eq('id', playerId);
    await supabase.from('game_state').update({ host_id: playerId }).eq('id', 1);
    loadData();
  }

  async function resetGame() {
    await supabase.from('votes').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('songs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('players').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('game_state').update({ status: 'registration', current_song_index: 0, host_id: null }).eq('id', 1);
    loadData();
  }

  return (
    <section className="add" style={{ paddingBottom: '50px', minHeight: '100vh' }}>
      <h1 style={{ color: 'white', marginTop: '5vh' }}>Админ-панель</h1>

      <div style={{
        width: '100%', maxWidth: '900px', background: 'var(--color4)',
        borderRadius: '20px', border: '2px solid var(--color3)', padding: '30px',
        display: 'flex', flexDirection: 'column', gap: '30px',
      }}>
        {/* Дата игры */}
        <div>
          <h3>Дата ближайшей игры</h3>
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <input
              type="text"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              placeholder="10.07.2026"
              style={{
                flex: 1, padding: '10px', borderRadius: '10px', border: '2px solid var(--color2)',
                fontFamily: 'var(--text)', fontSize: '16px',
              }}
            />
            <button onClick={updateDate} style={{
              padding: '10px 20px', borderRadius: '10px', border: '2px solid var(--color3)',
              background: 'var(--color1)', fontFamily: 'var(--text)', cursor: 'pointer',
            }}>
              Сохранить
            </button>
          </div>
        </div>

        {/* Участники */}
        <div>
          <h3>Участники ({players.length})</h3>
          <ul style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {players.map(p => (
              <li key={p.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px', background: 'white', borderRadius: '10px', border: '2px solid var(--color2)',
              }}>
                <div>
                  <span style={{ fontWeight: 'bold' }}>{p.name}</span>
                  {p.is_host && <span style={{ color: 'var(--color3)', marginLeft: '10px' }}>👑 Ведущий</span>}
                  {p.songs.length > 0 && <span style={{ color: 'var(--color2)', marginLeft: '10px', fontSize: '12px' }}>({p.songs.length} песен)</span>}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => setHost(p.id)} style={{
                    padding: '5px 12px', borderRadius: '8px', border: '2px solid var(--color3)',
                    background: 'var(--color1)', fontFamily: 'var(--text)', fontSize: '12px', cursor: 'pointer',
                  }}>
                    Назначить ведущим
                  </button>
                  <button onClick={() => deletePlayer(p.id)} style={{
                    padding: '5px 12px', borderRadius: '8px', border: '2px solid red',
                    background: '#ffcccc', fontFamily: 'var(--text)', fontSize: '12px', cursor: 'pointer',
                  }}>
                    Удалить
                  </button>
                </div>
              </li>
            ))}
            {players.length === 0 && <li style={{ opacity: 0.5 }}>Нет участников</li>}
          </ul>
        </div>

        {/* Песни */}
        <div>
          <h3>Песни ({songs.length})</h3>
          <ul style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {songs.map(s => (
              <li key={s.id} style={{
                padding: '15px', background: 'white', borderRadius: '10px', border: '2px solid var(--color2)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold' }}>{s.title}</span>
                  <button onClick={() => deleteSong(s.id)} style={{
                    padding: '5px 12px', borderRadius: '8px', border: '2px solid red',
                    background: '#ffcccc', fontFamily: 'var(--text)', fontSize: '12px', cursor: 'pointer',
                  }}>
                    Удалить
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <textarea
                    value={descriptions[s.id] || ''}
                    onChange={(e) => setDescriptions({ ...descriptions, [s.id]: e.target.value })}
                    placeholder="Описание песни..."
                    style={{
                      flex: 1, padding: '8px', borderRadius: '8px', border: '2px solid var(--color2)',
                      fontFamily: 'var(--text)', fontSize: '14px', minHeight: '60px', resize: 'vertical',
                    }}
                  />
                  <button onClick={() => updateDescription(s.id)} style={{
                    padding: '8px 15px', borderRadius: '8px', border: '2px solid var(--color3)',
                    background: 'var(--color1)', fontFamily: 'var(--text)', fontSize: '12px', cursor: 'pointer',
                    alignSelf: 'flex-start',
                  }}>
                    Сохранить описание
                  </button>
                </div>
              </li>
            ))}
            {songs.length === 0 && <li style={{ opacity: 0.5 }}>Нет песен</li>}
          </ul>
        </div>

        {/* Управление игрой */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3>Управление игрой</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button onClick={startGame} disabled={players.length < 2 || songs.length === 0} style={{
              padding: '12px 25px', borderRadius: '10px', border: '2px solid var(--color3)',
              background: 'var(--color1)', fontFamily: 'var(--text)', fontSize: '16px', cursor: 'pointer',
            }}>
              🎮 Начать игру
            </button>
            <button onClick={finishGame} style={{
              padding: '12px 25px', borderRadius: '10px', border: '2px solid var(--color3)',
              background: '#ffcccc', fontFamily: 'var(--text)', fontSize: '16px', cursor: 'pointer',
            }}>
              🏁 Завершить игру
            </button>
            <button onClick={resetGame} style={{
              padding: '12px 25px', borderRadius: '10px', border: '2px solid red',
              background: '#ffaaaa', fontFamily: 'var(--text)', fontSize: '16px', cursor: 'pointer',
            }}>
              🗑️ Сбросить всё
            </button>
          </div>
          <p style={{ fontSize: '12px', opacity: 0.6 }}>
            Статус: <strong>{gameState?.status || '—'}</strong> | 
            Текущая песня: <strong>{(gameState?.current_song_index || 0) + 1}</strong> | 
            Ведущий: <strong>{players.find(p => p.id === gameState?.host_id)?.name || 'Не назначен'}</strong>
          </p>
        </div>

        {/* Режим жульничества */}
        {isLieMode && (
          <div style={{
            padding: '20px', background: '#ffeeee', borderRadius: '15px',
            border: '2px solid red',
          }}>
            <h3 style={{ color: 'red' }}>🎭 Режим жульничества</h3>
            <p style={{ fontSize: '14px', marginTop: '8px' }}>
              Отправитель каждой песни виден только здесь:
            </p>
            <ul style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {songs.map(s => (
                <li key={s.id} style={{ fontSize: '14px' }}>
                  <strong>{s.title}</strong> → {players.find(p => p.id === s.sender_id)?.name || 'Неизвестно'}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isLieMode && (
          <button
            onClick={() => setLieMode(true)}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--color2)',
              background: 'transparent', color: 'var(--color2)', fontFamily: 'var(--text)',
              fontSize: '12px', cursor: 'pointer', alignSelf: 'flex-start',
            }}
          >
            🎭 Включить режим жульничества
          </button>
        )}
      </div>
    </section>
  );
}

export default AdminPanel;