import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { generateRandomHand, evaluateHandStrength, POSITIONS } from '../../utils/pokerLogic';
import { storageService } from '../../utils/storage';
import './ArmorExercise.css';

function ArmorExercise() {
  const [gameState, setGameState] = useState('ready'); // ready, playing, finished
  const [currentHand, setCurrentHand] = useState(null);
  const [handNumber, setHandNumber] = useState(1);
  const [chipStack, setChipStack] = useState(1000);
  const [decisions, setDecisions] = useState([]);
  const [patienceMeter, setPatienceMeter] = useState(100);
  const [droughtLength, setDroughtLength] = useState(0);
  const [lastPremiumHand, setLastPremiumHand] = useState(0);
  const [position, setPosition] = useState('');
  const [potSize, setPotSize] = useState(0);
  const [actionRequired, setActionRequired] = useState('');
  const [tiltLevel, setTiltLevel] = useState(0);

  const generateScenario = useCallback(() => {
    const hand = generateRandomHand();
    const handStrength = evaluateHandStrength(hand);
    const pos = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
    const pot = Math.floor(Math.random() * 200) + 50;
    const actionOptions = ['fold', 'call', 'raise'];
    const action = actionOptions[Math.floor(Math.random() * actionOptions.length)];
    
    // Increase drought if not premium
    if (handStrength !== 'premium') {
      setDroughtLength(prev => prev + 1);
    } else {
      setLastPremiumHand(handNumber);
      setDroughtLength(0);
    }
    
    setCurrentHand({
      cards: hand,
      strength: handStrength,
      optimalPlay: getOptimalPlay(hand, handStrength, pos, pot)
    });
    setPosition(pos);
    setPotSize(pot);
    setActionRequired(action === 'fold' ? 'Action to you' : `Facing ${action}`);
    
    // Update patience meter based on drought
    if (droughtLength > 10) {
      setPatienceMeter(prev => Math.max(prev - 2, 0));
    }
  }, [handNumber, droughtLength]);

  const getOptimalPlay = (hand, strength, position, pot) => {
    // Simplified optimal play logic
    if (strength === 'premium') return 'play';
    if (strength === 'strong' && ['BTN', 'CO', 'HJ'].includes(position)) return 'play';
    if (strength === 'playable' && ['BTN', 'CO'].includes(position)) return 'play';
    return 'fold';
  };

  const makeDecision = (action) => {
    if (!currentHand) return;

    const isOptimal = (action === 'play') === (currentHand.optimalPlay === 'play');
    const decision = {
      handNumber,
      hand: currentHand,
      position,
      decision: action,
      optimal: isOptimal,
      droughtLength
    };

    setDecisions(prev => [...prev, decision]);

    // Update chip stack
    if (action === 'play') {
      if (isOptimal) {
        const gain = currentHand.strength === 'premium' ? 50 : 
                     currentHand.strength === 'strong' ? 25 : 10;
        setChipStack(prev => prev + gain);
      } else {
        // Bad play penalty
        const penalty = currentHand.strength === 'weak' ? -30 : -15;
        setChipStack(prev => prev + penalty);
        setTiltLevel(prev => Math.min(prev + 1, 5));
      }
    } else {
      // Folding
      if (!isOptimal && currentHand.strength === 'premium') {
        setTiltLevel(prev => Math.min(prev + 2, 5));
      }
    }

    // Update patience meter
    if (action === 'fold' && isOptimal) {
      setPatienceMeter(prev => Math.min(prev + 1, 100));
    } else if (action === 'play' && !isOptimal) {
      setPatienceMeter(prev => Math.max(prev - 5, 0));
    }

    // Check for tilt moments (playing bad hands after drought)
    if (action === 'play' && !isOptimal && droughtLength > 8) {
      setTiltLevel(prev => Math.min(prev + 3, 5));
    }

    if (handNumber >= 30) {
      setGameState('finished');
      saveResults();
    } else {
      setHandNumber(prev => prev + 1);
    }
  };

  const saveResults = () => {
    const optimalDecisions = decisions.filter(d => d.optimal).length;
    const totalDecisions = decisions.length;
    const patienceScore = Math.round((optimalDecisions / totalDecisions) * 100);
    
    // Calculate calibration score (how well they valued hands)
    const premiumPlayed = decisions.filter(d => 
      d.hand.strength === 'premium' && d.decision === 'play'
    ).length;
    const premiumTotal = decisions.filter(d => 
      d.hand.strength === 'premium'
    ).length;
    const weakFolded = decisions.filter(d => 
      d.hand.strength === 'weak' && d.decision === 'fold'
    ).length;
    const weakTotal = decisions.filter(d => 
      d.hand.strength === 'weak'
    ).length;
    
    const calibrationScore = Math.round(
      ((premiumPlayed / Math.max(premiumTotal, 1) + 
        weakFolded / Math.max(weakTotal, 1)) / 2) * 100
    );

    const tiltResistance = Math.max(100 - (tiltLevel * 20), 0);

    storageService.updateExerciseStats('armor', {
      patienceScore,
      calibrationScore,
      tiltResistance
    });

    checkAchievements(patienceScore);
  };

  const checkAchievements = (patienceScore) => {
    if (patienceScore >= 60) {
      storageService.addAchievement('Iron Armor: 60% patience score');
    }
    if (patienceScore >= 70) {
      storageService.addAchievement('Steel Armor: 70% patience score');
    }
    if (patienceScore >= 80) {
      storageService.addAchievement('Titanium Armor: 80% patience score');
    }
    if (patienceScore >= 90) {
      storageService.addAchievement('Diamond Armor: 90%+ patience score');
    }
  };

  const startGame = () => {
    setGameState('playing');
    setHandNumber(1);
    setChipStack(1000);
    setDecisions([]);
    setPatienceMeter(100);
    setDroughtLength(0);
    setLastPremiumHand(0);
    setTiltLevel(0);
    generateScenario();
  };

  useEffect(() => {
    if (gameState === 'playing' && handNumber > 1) {
      generateScenario();
    }
  }, [handNumber, gameState, generateScenario]);

  const renderCard = (card) => (
    <div className={`card ${card.suit === '♥' || card.suit === '♦' ? 'red' : 'black'}`}>
      <span className="rank">{card.rank}</span>
      <span className="suit">{card.suit}</span>
    </div>
  );

  const getHandDescription = (strength) => {
    switch (strength) {
      case 'premium': return 'Premium hand';
      case 'strong': return 'Strong hand';
      case 'playable': return 'Playable hand';
      case 'weak': return 'Weak hand';
      default: return '';
    }
  };

  if (gameState === 'ready') {
    return (
      <div className="armor-exercise">
        <div className="exercise-header">
          <Link to="/" className="back-button">← Back</Link>
          <h1>ARMOR - Drought Test</h1>
          <p>Bulletproof discipline when cards run cold</p>
        </div>

        <div className="ready-screen">
          <div className="instructions">
            <h2>How to Play</h2>
            <ul>
              <li>Play 30 hands of poker</li>
              <li>Make optimal fold/play decisions</li>
              <li>Resist temptation after droughts</li>
              <li>Keep your patience meter high</li>
              <li>Don't let tilt affect your play</li>
            </ul>
            
            <div className="discipline-tips">
              <h3>Discipline Keys</h3>
              <div className="tip-item">
                <strong>Premium:</strong> AA, KK, QQ, JJ, AK - Always play
              </div>
              <div className="tip-item">
                <strong>Strong:</strong> TT-88, AQ, AJ - Play in good position
              </div>
              <div className="tip-item">
                <strong>Playable:</strong> 77-55, suited aces - Play on button
              </div>
              <div className="tip-item">
                <strong>Weak:</strong> Everything else - Usually fold
              </div>
            </div>
          </div>
          
          <button className="start-button" onClick={startGame}>
            START DROUGHT TEST
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    const optimalDecisions = decisions.filter(d => d.optimal).length;
    const patienceScore = Math.round((optimalDecisions / decisions.length) * 100);
    const tiltMoments = decisions.filter(d => 
      !d.optimal && d.decision === 'play' && d.droughtLength > 8
    ).length;

    return (
      <div className="armor-exercise">
        <div className="results-screen">
          <h1>DROUGHT TEST COMPLETE</h1>
          
          <div className="final-stats">
            <div className="stat-item">
              <div className="stat-number">{chipStack}</div>
              <div className="stat-label">Final Stack</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{optimalDecisions}/{decisions.length}</div>
              <div className="stat-label">Optimal Plays</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{patienceScore}%</div>
              <div className="stat-label">Patience Score</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{tiltMoments}</div>
              <div className="stat-label">Tilt Moments</div>
            </div>
          </div>

          <div className="decision-review">
            <h3>Decision Analysis</h3>
            <div className="review-stats">
              <div className="review-item">
                <span className="label">Premium hands played:</span>
                <span className="value">
                  {decisions.filter(d => d.hand.strength === 'premium' && d.decision === 'play').length}/
                  {decisions.filter(d => d.hand.strength === 'premium').length}
                </span>
              </div>
              <div className="review-item">
                <span className="label">Weak hands folded:</span>
                <span className="value">
                  {decisions.filter(d => d.hand.strength === 'weak' && d.decision === 'fold').length}/
                  {decisions.filter(d => d.hand.strength === 'weak').length}
                </span>
              </div>
              <div className="review-item">
                <span className="label">Longest drought:</span>
                <span className="value">{Math.max(...decisions.map(d => d.droughtLength))} hands</span>
              </div>
            </div>
          </div>

          <div className="armor-rating">
            <h3>Armor Rating</h3>
            <div className="rating-display">
              {patienceScore >= 90 ? '💎 DIAMOND ARMOR' :
               patienceScore >= 80 ? '🛡️ TITANIUM ARMOR' :
               patienceScore >= 70 ? '⚔️ STEEL ARMOR' :
               patienceScore >= 60 ? '🔧 IRON ARMOR' : '📜 PAPER ARMOR'}
            </div>
          </div>

          <div className="action-buttons">
            <button className="play-again-button" onClick={startGame}>
              TEST AGAIN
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
    <div className="armor-exercise playing">
      <div className="game-header">
        <div className="hand-counter">Hand {handNumber}/30</div>
        <div className="chip-stack">${chipStack}</div>
        <div className="position-info">{position}</div>
      </div>

      <div className="meters">
        <div className="patience-meter">
          <div className="meter-label">Patience</div>
          <div className="meter-bar">
            <div 
              className="meter-fill" 
              style={{ width: `${patienceMeter}%` }}
            />
          </div>
          <div className="meter-value">{patienceMeter}%</div>
        </div>

        <div className="drought-indicator">
          <div className="drought-label">Drought Length</div>
          <div className="drought-count">{droughtLength} hands</div>
        </div>

        {tiltLevel > 0 && (
          <div className="tilt-warning">
            <div className="tilt-label">Tilt Level</div>
            <div className="tilt-level">{'🔥'.repeat(tiltLevel)}</div>
          </div>
        )}
      </div>

      {currentHand && (
        <div className="current-scenario">
          <div className="scenario-info">
            <div className="action-text">{actionRequired}</div>
            <div className="pot-size">Pot: ${potSize}</div>
          </div>

          <div className="hand-display">
            <div className="cards">
              {currentHand.cards.map((card, index) => (
                <div key={index}>{renderCard(card)}</div>
              ))}
            </div>
            <div className="hand-strength">
              {getHandDescription(currentHand.strength)}
            </div>
          </div>

          <div className="decision-buttons">
            <button 
              className="fold-button"
              onClick={() => makeDecision('fold')}
            >
              FOLD
            </button>
            <button 
              className="play-button"
              onClick={() => makeDecision('play')}
            >
              PLAY
            </button>
          </div>

          {droughtLength > 5 && (
            <div className="temptation-warning">
              ⚠️ {droughtLength} hands since premium - Stay disciplined!
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ArmorExercise;