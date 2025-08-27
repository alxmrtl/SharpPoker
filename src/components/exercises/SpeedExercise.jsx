import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { generateSpeedScenario } from '../../utils/pokerLogic';
import { storageService } from '../../utils/storage';
import './SpeedExercise.css';

function SpeedExercise() {
  const [gameState, setGameState] = useState('ready'); // ready, playing, finished
  const [scenario, setScenario] = useState(null);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [scenarioTimeLeft, setScenarioTimeLeft] = useState(5);
  const [responseTimes, setResponseTimes] = useState([]);
  const [scenarioStartTime, setScenarioStartTime] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const generateNewScenario = useCallback(() => {
    const newScenario = generateSpeedScenario();
    setScenario(newScenario);
    setScenarioTimeLeft(5);
    setScenarioStartTime(Date.now());
    setFeedback(null);
  }, []);

  const handleAnswer = useCallback((answer) => {
    if (!scenario || gameState !== 'playing') return;

    const responseTime = Date.now() - scenarioStartTime;
    const isCorrect = answer === scenario.correctAction;
    
    if (isCorrect) {
      setScore(prev => prev + 1);
      setFeedback({ type: 'correct', message: 'CORRECT!' });
    } else {
      setFeedback({ 
        type: 'incorrect', 
        message: `WRONG! Should ${scenario.correctAction}`,
        explanation: `${scenario.equity}% equity vs ${scenario.potOdds}% pot odds`
      });
    }

    setResponseTimes(prev => [...prev, responseTime]);
    setQuestionsAnswered(prev => prev + 1);

    setTimeout(() => {
      if (timeLeft > 0) {
        generateNewScenario();
      }
    }, 1000);
  }, [scenario, gameState, scenarioStartTime, timeLeft, generateNewScenario]);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setQuestionsAnswered(0);
    setTimeLeft(60);
    setResponseTimes([]);
    generateNewScenario();
  };

  const endGame = useCallback(() => {
    setGameState('finished');
    
    const avgResponseTime = responseTimes.length > 0 
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length) 
      : 0;
    const accuracy = questionsAnswered > 0 ? Math.round((score / questionsAnswered) * 100) : 0;

    storageService.updateExerciseStats('speed', {
      highScore: Math.max(score, storageService.getUserProfile().exercises.speed.highScore),
      avgResponseTime,
      accuracy,
      totalSessions: storageService.getUserProfile().exercises.speed.totalSessions + 1
    });

    checkAchievements(score);
  }, [score, questionsAnswered, responseTimes]);

  const checkAchievements = (finalScore) => {
    if (finalScore >= 10) {
      storageService.addAchievement('Speed Bronze: 10+ correct in 60 seconds');
    }
    if (finalScore >= 20) {
      storageService.addAchievement('Speed Silver: 20+ correct in 60 seconds');
    }
    if (finalScore >= 30) {
      storageService.addAchievement('Speed Gold: 30+ correct in 60 seconds');
    }
    if (finalScore >= 40) {
      storageService.addAchievement('Speed Diamond: 40+ correct in 60 seconds');
    }
  };

  useEffect(() => {
    let timer;
    if (gameState === 'playing' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && gameState === 'playing') {
      endGame();
    }

    return () => clearInterval(timer);
  }, [gameState, timeLeft, endGame]);

  useEffect(() => {
    let timer;
    if (gameState === 'playing' && scenarioTimeLeft > 0) {
      timer = setInterval(() => {
        setScenarioTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (scenarioTimeLeft === 0 && gameState === 'playing') {
      handleAnswer('TIMEOUT');
    }

    return () => clearInterval(timer);
  }, [gameState, scenarioTimeLeft, handleAnswer]);

  const renderCard = (card) => (
    <div className={`card ${card.suit === '♥' || card.suit === '♦' ? 'red' : 'black'}`}>
      <span className="rank">{card.rank}</span>
      <span className="suit">{card.suit}</span>
    </div>
  );

  if (gameState === 'ready') {
    return (
      <div className="speed-exercise">
        <div className="exercise-header">
          <Link to="/" className="back-button">← Back</Link>
          <h1>SPEED - Rapid Fire</h1>
          <p>Calculate faster than your opponents think</p>
        </div>

        <div className="ready-screen">
          <div className="instructions">
            <h2>How to Play</h2>
            <ul>
              <li>60 seconds on the clock</li>
              <li>Answer as many scenarios as possible</li>
              <li>Each scenario: 5 seconds max</li>
              <li>Calculate pot odds vs equity</li>
              <li>Decide: CALL or FOLD?</li>
            </ul>
          </div>
          <button className="start-button" onClick={startGame}>
            START RAPID FIRE
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    const accuracy = questionsAnswered > 0 ? Math.round((score / questionsAnswered) * 100) : 0;
    const avgResponseTime = responseTimes.length > 0 
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length) 
      : 0;

    return (
      <div className="speed-exercise">
        <div className="results-screen">
          <h1>RAPID FIRE COMPLETE</h1>
          
          <div className="final-stats">
            <div className="stat-item">
              <div className="stat-number">{score}</div>
              <div className="stat-label">Correct</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{questionsAnswered}</div>
              <div className="stat-label">Attempted</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{accuracy}%</div>
              <div className="stat-label">Accuracy</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{avgResponseTime}ms</div>
              <div className="stat-label">Avg Time</div>
            </div>
          </div>

          <div className="action-buttons">
            <button className="play-again-button" onClick={startGame}>
              GO AGAIN
            </button>
            <Link to="/" className="home-button">
              BACK TO DASHBOARD
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="speed-exercise playing">
      <div className="game-header">
        <div className="timer">{timeLeft}s</div>
        <div className="score">{score}/{questionsAnswered}</div>
        <div className="scenario-timer">{scenarioTimeLeft}</div>
      </div>

      {feedback && (
        <div className={`feedback ${feedback.type}`}>
          <div className="feedback-message">{feedback.message}</div>
          {feedback.explanation && (
            <div className="feedback-explanation">{feedback.explanation}</div>
          )}
        </div>
      )}

      {scenario && (
        <div className="scenario">
          <div className="pot-info">
            <div className="pot-size">Pot: ${scenario.potSize}</div>
            <div className="bet-size">Bet: ${scenario.betSize}</div>
          </div>

          <div className="cards-container">
            <div className="hand">
              <h3>Your Hand</h3>
              <div className="cards">
                {scenario.hand.map((card, index) => (
                  <div key={index}>{renderCard(card)}</div>
                ))}
              </div>
            </div>

            <div className="board">
              <h3>Board</h3>
              <div className="cards">
                {scenario.board.map((card, index) => (
                  <div key={index}>{renderCard(card)}</div>
                ))}
              </div>
            </div>
          </div>

          <div className="action-buttons">
            <button 
              className="call-button" 
              onClick={() => handleAnswer('CALL')}
              disabled={feedback !== null}
            >
              CALL
            </button>
            <button 
              className="fold-button" 
              onClick={() => handleAnswer('FOLD')}
              disabled={feedback !== null}
            >
              FOLD
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SpeedExercise;