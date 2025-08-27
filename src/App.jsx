import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import SpeedExercise from './components/exercises/SpeedExercise';
import HuntExercise from './components/exercises/HuntExercise';
import ArmorExercise from './components/exercises/ArmorExercise';
import './App.css';

function App() {
  return (
    <div className="App">
      <Router>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/speed" element={<SpeedExercise />} />
          <Route path="/hunt" element={<HuntExercise />} />
          <Route path="/armor" element={<ArmorExercise />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App
