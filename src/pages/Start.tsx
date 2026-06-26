import { useNavigate } from 'react-router-dom';

function Start() {
  const navigate = useNavigate();

  return (
    <section className="start">
      <img src="/logo.svg" alt="imaginarium" />
      <h1>Игра, в которой музыкальная интуиция решает всё!</h1>
      <button onClick={() => navigate('/add')}>Начать</button>
    </section>
  );
}

export default Start;