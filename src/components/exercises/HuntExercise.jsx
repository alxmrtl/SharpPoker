import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PLAYER_TYPES, generatePlayerPattern, POSITIONS } from '../../utils/pokerLogic';
import { storageService } from '../../utils/storage';
import './HuntExercise.css';

function HuntExercise() {
  const [gameState, setGameState] = useState('ready'); // ready, observing, predicting, results, finished
  const [currentPlayerType, setCurrentPlayerType] = useState(null);
  const [playerPattern, setPlayerPattern] = useState(null);
  const [handHistory, setHandHistory] = useState([]);
  const [currentHand, setCurrentHand] = useState(0);
  const [predictions, setPredictions] = useState([]);
  const [score, setScore] = useState(0);
  const [questionsCompleted, setQuestionsCompleted] = useState(0);

  const playerTypeKeys = Object.keys(PLAYER_TYPES);

  const generatePlayerScenario = useCallback(() => {
    const randomType = playerTypeKeys[Math.floor(Math.random() * playerTypeKeys.length)];
    const pattern = generatePlayerPattern(PLAYER_TYPES[randomType]);
    
    setCurrentPlayerType(randomType);
    setPlayerPattern(pattern);
    
    const history = [];
    for (let i = 0; i < 4; i++) {
      history.push(generateHandScenario(pattern, i + 1));
    }
    setHandHistory(history);
    setCurrentHand(0);
  }, [playerTypeKeys]);

  const generateHandScenario = (pattern, handNumber) => {
    const position = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
    const actions = [];
    
    // Preflop action based on VPIP/PFR
    const willPlay = Math.random() < pattern.vpip;
    const willRaise = willPlay && Math.random() < (pattern.pfr / pattern.vpip);
    
    if (!willPlay) {
      actions.push({ street: 'preflop', action: 'fold', betSize: 0 });
      return { handNumber, position, actions, showdown: false };
    }
    
    if (willRaise) {
      actions.push({ street: 'preflop', action: 'raise', betSize: Math.floor(Math.random() * 3 + 2) });
    } else {
      actions.push({ street: 'preflop', action: 'call', betSize: 1 });
    }
    
    // Flop action
    const willCbet = Math.random() < pattern.cbetFreq;
    if (willCbet && willRaise) {
      const betSize = Math.random() > 0.5 ? 0.7 : 0.5; // 70% or 50% pot
      actions.push({ street: 'flop', action: 'bet', betSize });
    } else {
      actions.push({ street: 'flop', action: 'check', betSize: 0 });
    }
    
    return { handNumber, position, actions, showdown: Math.random() > 0.3 };
  };

  const generatePredictionQuestion = () => {
    if (!playerPattern || !currentPlayerType) return null;
    
    const scenarios = [
      {
        situation: "Opponent has AK on A-7-2 flop. What will they do?",
        options: ['Check', 'Small bet (50% pot)', 'Large bet (75% pot)', 'Check-raise'],
        correct: playerPattern.cbetFreq > 0.7 ? 2 : playerPattern.cbetFreq > 0.4 ? 1 : 0
      },
      {
        situation: "Opponent missed the flop with QJ. Action to them. What will they do?",
        options: ['Check', 'Small bet', 'Fold to bet', 'Bluff raise'],
        correct: playerPattern.aggFactor > 3 ? 3 : 0
      },
      {
        situation: "Opponent has pocket 8s on 9-7-2 board. Facing a bet. What will they do?",
        options: ['Call', 'Fold', 'Raise', 'Check-call'],
        correct: currentPlayerType === 'CALLING_STATION' ? 0 : currentPlayerType === 'NIT' ? 1 : 0
      }
    ];
    
    return scenarios[Math.floor(Math.random() * scenarios.length)];
  };

  const startObservation = () => {
    generatePlayerScenario();
    setGameState('observing');
    setScore(0);
    setQuestionsCompleted(0);
    setPredictions([]);
  };

  const nextHand = () => {
    if (currentHand < handHistory.length - 1) {
      setCurrentHand(prev => prev + 1);
    } else {
      setGameState('predicting');
    }
  };

  const submitPrediction = (answer) => {
    const question = generatePredictionQuestion();
    if (!question) return;
    
    const isCorrect = answer === question.correct;
    const prediction = {
      question,
      answer,
      correct: isCorrect,
      playerType: currentPlayerType
    };
    
    setPredictions(prev => [...prev, prediction]);
    
    if (isCorrect) {
      setScore(prev => prev + 1);
    }
    
    setQuestionsCompleted(prev => prev + 1);
    
    if (questionsCompleted < 4) {
      setTimeout(() => {
        generatePlayerScenario();
        setGameState('observing');
      }, 2000);
    } else {
      setGameState('finished');
      saveResults();
    }
  };

  const saveResults = () => {
    const accuracy = questionsCompleted > 0 ? Math.round((score / questionsCompleted) * 100) : 0;
    const profile = storageService.getUserProfile();
    
    const newStreak = accuracy >= 60 ? profile.exercises.hunt.streak + 1 : 0;
    
    storageService.updateExerciseStats('hunt', {
      accuracy,
      patternsIdentified: score,
      streak: newStreak
    });
    
    checkAchievements(newStreak);
  };

  const checkAchievements = (streak) => {
    if (streak >= 3) {
      storageService.addAchievement('Pattern Scout: 3-day streak');
    }
    if (streak >= 7) {
      storageService.addAchievement('Pattern Hunter: 7-day streak');
    }
    if (streak >= 30) {
      storageService.addAchievement('Pattern Master: 30-day streak');
    }
  };

  const renderAction = (action) => {
    const actionText = action.action === 'bet' || action.action === 'raise' 
      ? `${action.action} ${action.betSize}x` 
      : action.action;
    
    return (
      <span className={`action ${action.action}`}>
        {actionText}
      </span>
    );
  };

  if (gameState === 'ready') {
    return (
      <div className="hunt-exercise">
        <div className="exercise-header">
          <Link to="/" className="back-button">← Back</Link>
          <h1>HUNT - Pattern Lock</h1>
          <p>Read patterns, exploit weakness</p>
        </div>

        <div className="ready-screen">
          <div className="instructions">
            <h2>How to Play</h2>
            <ul>
              <li>Watch opponent play 4 hands</li>
              <li>Identify their playing style</li>
              <li>Predict their next move</li>
              <li>Complete 5 predictions total</li>
              <li>Build a player profile</li>
            </ul>
            
            <div className="player-types">
              <h3>Player Types to Identify</h3>
              <div className="type-list">
                <div className="type-item">
                  <strong>TAG:</strong> Tight-Aggressive (selective, aggressive when playing)
                </div>
                <div className="type-item">
                  <strong>LAG:</strong> Loose-Aggressive (plays many hands aggressively)
                </div>
                <div className="type-item">
                  <strong>Calling Station:</strong> Calls too much, rarely folds
                </div>
                <div className="type-item">
                  <strong>Nit:</strong> Extremely tight, only plays premium hands
                </div>
                <div className="type-item">
                  <strong>Maniac:</strong> Plays almost everything very aggressively
                </div>
              </div>
            </div>
          </div>
          
          <button className="start-button" onClick={startObservation}>
            START PATTERN LOCK
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'observing') {
    const hand = handHistory[currentHand];
    
    return (
      <div className="hunt-exercise observing">
        <div className="observation-header">
          <div className="progress">Hand {currentHand + 1} of {handHistory.length}</div>
          <div className="player-type-hint">Watch closely...</div>
        </div>

        <div className="hand-display">
          <div className="hand-info">
            <h3>Hand #{hand.handNumber}</h3>
            <div className="position">Position: {hand.position}</div>
          </div>

          <div className="action-sequence">
            {hand.actions.map((action, index) => (
              <div key={index} className="action-item">
                <span className="street">{action.street}:</span>
                {renderAction(action)}
              </div>
            ))}
            
            {hand.showdown && (
              <div className="showdown">
                <span className="street">showdown:</span>
                <span className="action">showed cards</span>
              </div>
            )}
          </div>
        </div>

        <button className="next-button" onClick={nextHand}>
          {currentHand < handHistory.length - 1 ? 'NEXT HAND' : 'MAKE PREDICTION'}
        </button>
      </div>
    );
  }

  if (gameState === 'predicting') {
    const question = generatePredictionQuestion();
    
    return (
      <div className="hunt-exercise predicting">
        <div className="prediction-header">
          <h2>Pattern Locked - Make Your Prediction</h2>
          <div className="identified-type">
            Player Type: <strong>{PLAYER_TYPES[currentPlayerType]}</strong>
          </div>
        </div>

        <div className="prediction-question">
          <h3>{question.situation}</h3>
          
          <div className="answer-options">
            {question.options.map((option, index) => (
              <button
                key={index}
                className="option-button"
                onClick={() => submitPrediction(index)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="pattern-summary">
          <h4>Observed Pattern:</h4>
          <ul>
            <li>VPIP: {Math.round(playerPattern.vpip * 100)}%</li>
            <li>PFR: {Math.round(playerPattern.pfr * 100)}%</li>
            <li>Aggression: {playerPattern.aggFactor.toFixed(1)}</li>
            <li>C-bet: {Math.round(playerPattern.cbetFreq * 100)}%</li>
          </ul>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    const accuracy = questionsCompleted > 0 ? Math.round((score / questionsCompleted) * 100) : 0;
    
    return (
      <div className="hunt-exercise">
        <div className="results-screen">
          <h1>PATTERN LOCK COMPLETE</h1>
          
          <div className="final-stats">
            <div className="stat-item">
              <div className="stat-number">{score}</div>
              <div className="stat-label">Correct</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{questionsCompleted}</div>
              <div className="stat-label">Predictions</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{accuracy}%</div>
              <div className="stat-label">Accuracy</div>
            </div>
          </div>

          <div className="predictions-review">
            <h3>Prediction Results</h3>
            {predictions.map((pred, index) => (
              <div key={index} className={`prediction-result ${pred.correct ? 'correct' : 'incorrect'}`}>
                <div className="result-icon">{pred.correct ? '✓' : '✗'}</div>
                <div className="result-details">
                  <div className="player-type">{PLAYER_TYPES[pred.playerType]}</div>
                  <div className="question-text">{pred.question.situation}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="action-buttons">
            <button className="play-again-button" onClick={startObservation}>
              HUNT AGAIN
            </button>
            <Link to="/" className="home-button">
              BACK TO DASHBOARD
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default HuntExercise;