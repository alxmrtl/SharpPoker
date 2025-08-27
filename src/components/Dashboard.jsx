import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { storageService } from '../utils/storage';
import './Dashboard.css';

function Dashboard() {
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const profile = storageService.getUserProfile();
    setUserProfile(profile);
  }, []);

  if (!userProfile) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1 className="app-title">SHARP</h1>
        <p className="tagline">Three Weapons. Daily Reps. Real Results.</p>
      </header>

      <div className="sharp-score">
        <div className="score-display">
          <div className="score-number">{userProfile.sharpScore}</div>
          <div className="score-label">SHARP Score</div>
        </div>
        <div className="streak-display">
          <div className="streak-number">{userProfile.dailyStreak}</div>
          <div className="streak-label">Day Streak</div>
        </div>
      </div>

      <div className="exercises-grid">
        <div className="exercise-card speed">
          <div className="exercise-header">
            <h2>SPEED</h2>
            <p>Calculate faster than your opponents think</p>
          </div>
          <div className="exercise-stats">
            <div className="stat">
              <span className="stat-label">Best:</span>
              <span className="stat-value">{userProfile.exercises.speed.highScore}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Accuracy:</span>
              <span className="stat-value">{userProfile.exercises.speed.accuracy}%</span>
            </div>
          </div>
          <Link to="/speed" className="train-button">TRAIN NOW</Link>
        </div>

        <div className="exercise-card hunt">
          <div className="exercise-header">
            <h2>HUNT</h2>
            <p>Read patterns, exploit weakness</p>
          </div>
          <div className="exercise-stats">
            <div className="stat">
              <span className="stat-label">Accuracy:</span>
              <span className="stat-value">{userProfile.exercises.hunt.accuracy}%</span>
            </div>
            <div className="stat">
              <span className="stat-label">Streak:</span>
              <span className="stat-value">{userProfile.exercises.hunt.streak}</span>
            </div>
          </div>
          <Link to="/hunt" className="train-button">TRAIN NOW</Link>
        </div>

        <div className="exercise-card armor">
          <div className="exercise-header">
            <h2>ARMOR</h2>
            <p>Bulletproof discipline when cards run cold</p>
          </div>
          <div className="exercise-stats">
            <div className="stat">
              <span className="stat-label">Patience:</span>
              <span className="stat-value">{userProfile.exercises.armor.patienceScore}%</span>
            </div>
            <div className="stat">
              <span className="stat-label">Calibration:</span>
              <span className="stat-value">{userProfile.exercises.armor.calibrationScore}%</span>
            </div>
          </div>
          <Link to="/armor" className="train-button">TRAIN NOW</Link>
        </div>
      </div>

      <div className="achievements-section">
        <h3>Recent Achievements</h3>
        <div className="achievements-list">
          {userProfile.achievements.length > 0 ? (
            userProfile.achievements.slice(-3).map((achievement, index) => (
              <div key={index} className="achievement-badge">
                {achievement}
              </div>
            ))
          ) : (
            <p className="no-achievements">Start training to unlock achievements!</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;