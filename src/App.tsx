import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Start from './pages/Start';
import Add from './pages/Add';
import Who from './pages/Who';
import Host from './pages/Host';
import Results from './pages/Results';
import AdminPanel from './pages/AdminPanel';
import './index.scss';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/add" element={<Add />} />
        <Route path="/who" element={<Who />} />
        <Route path="/host" element={<Host />} />
        <Route path="/results" element={<Results />} />
        <Route path="/admin-panel" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;