export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const POSITIONS = ['UTG', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

export const PLAYER_TYPES = {
  TAG: 'Tight-Aggressive',
  LAG: 'Loose-Aggressive',
  CALLING_STATION: 'Calling Station',
  NIT: 'Nit',
  MANIAC: 'Maniac'
};

export function generateRandomCard() {
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
  return { rank, suit };
}

export function generateRandomHand() {
  const cards = [];
  const usedCards = new Set();
  
  while (cards.length < 2) {
    const card = generateRandomCard();
    const cardKey = `${card.rank}${card.suit}`;
    
    if (!usedCards.has(cardKey)) {
      usedCards.add(cardKey);
      cards.push(card);
    }
  }
  
  return cards;
}

export function generateRandomBoard(numCards = 5) {
  const board = [];
  const usedCards = new Set();
  
  while (board.length < numCards) {
    const card = generateRandomCard();
    const cardKey = `${card.rank}${card.suit}`;
    
    if (!usedCards.has(cardKey)) {
      usedCards.add(cardKey);
      board.push(card);
    }
  }
  
  return board;
}

export function calculatePotOdds(potSize, betSize) {
  return betSize / (potSize + betSize);
}

export function calculateOuts(hand, board) {
  const ranks = hand.concat(board).map(card => card.rank);
  const suits = hand.concat(board).map(card => card.suit);
  
  let outs = 0;
  
  if (hasFlushDraw(suits)) {
    outs += 9;
  } else if (hasOpenEndedStraightDraw(ranks)) {
    outs += 8;
  } else if (hasGutShotDraw(ranks)) {
    outs += 4;
  }
  
  const pairs = countPairs(ranks);
  if (pairs === 1) {
    outs += 2;
  } else if (pairs === 0) {
    outs += 6;
  }
  
  return Math.max(outs, 1);
}

export function outsToEquity(outs, cardsToSee = 1) {
  if (cardsToSee === 1) {
    return (outs / 47) * 100;
  } else if (cardsToSee === 2) {
    return (1 - (47 - outs) / 47 * (46 - outs) / 46) * 100;
  }
  return outs * 2;
}

function hasFlushDraw(suits) {
  const suitCounts = {};
  suits.forEach(suit => {
    suitCounts[suit] = (suitCounts[suit] || 0) + 1;
  });
  return Object.values(suitCounts).some(count => count === 4);
}

function hasOpenEndedStraightDraw(ranks) {
  const rankValues = ranks.map(rank => RANKS.indexOf(rank)).sort((a, b) => a - b);
  const unique = [...new Set(rankValues)];
  
  for (let i = 0; i < unique.length - 3; i++) {
    if (unique[i+3] - unique[i] === 3) {
      return true;
    }
  }
  return false;
}

function hasGutShotDraw(ranks) {
  return Math.random() > 0.7;
}

function countPairs(ranks) {
  const rankCounts = {};
  ranks.forEach(rank => {
    rankCounts[rank] = (rankCounts[rank] || 0) + 1;
  });
  return Object.values(rankCounts).filter(count => count === 2).length;
}

export function generateSpeedScenario(difficulty = 1) {
  const potSizes = [150, 200, 300, 450, 600, 850, 1200];
  const betMultipliers = [0.3, 0.5, 0.7, 1.0, 1.5, 2.0];
  
  const potSize = potSizes[Math.floor(Math.random() * potSizes.length)];
  const betMultiplier = betMultipliers[Math.floor(Math.random() * betMultipliers.length)];
  const betSize = Math.round(potSize * betMultiplier);
  
  const hand = generateRandomHand();
  const board = generateRandomBoard(Math.floor(Math.random() * 3) + 3);
  
  const outs = calculateOuts(hand, board);
  const equity = outsToEquity(outs, 2);
  const potOdds = calculatePotOdds(potSize, betSize) * 100;
  
  const shouldCall = equity > potOdds;
  
  return {
    potSize,
    betSize,
    hand,
    board,
    outs,
    equity: Math.round(equity),
    potOdds: Math.round(potOdds),
    correctAction: shouldCall ? 'CALL' : 'FOLD'
  };
}

export function evaluateHandStrength(hand) {
  const handStr = `${hand[0].rank}${hand[1].rank}`;
  const suited = hand[0].suit === hand[1].suit ? 's' : 'o';
  const normalizedHand = hand[0].rank === hand[1].rank ? 
    handStr.charAt(0) + handStr.charAt(0) : 
    (RANKS.indexOf(hand[0].rank) > RANKS.indexOf(hand[1].rank) ? 
      hand[0].rank + hand[1].rank + suited : 
      hand[1].rank + hand[0].rank + suited);
  
  const premiumHands = ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'];
  const strongHands = ['TT', '99', '88', 'AQs', 'AJs', 'KQs', 'AQo'];
  const playableHands = ['77', '66', '55', 'ATs', 'A9s', 'KJs', 'QJs', 'JTs'];
  
  if (premiumHands.includes(normalizedHand)) return 'premium';
  if (strongHands.includes(normalizedHand)) return 'strong';
  if (playableHands.includes(normalizedHand)) return 'playable';
  return 'weak';
}

export function generatePlayerPattern(playerType) {
  const patterns = {
    [PLAYER_TYPES.TAG]: {
      vpip: 0.2,
      pfr: 0.15,
      aggFactor: 3.0,
      cbetFreq: 0.75
    },
    [PLAYER_TYPES.LAG]: {
      vpip: 0.35,
      pfr: 0.25,
      aggFactor: 2.5,
      cbetFreq: 0.85
    },
    [PLAYER_TYPES.CALLING_STATION]: {
      vpip: 0.45,
      pfr: 0.08,
      aggFactor: 0.8,
      cbetFreq: 0.35
    },
    [PLAYER_TYPES.NIT]: {
      vpip: 0.12,
      pfr: 0.10,
      aggFactor: 2.8,
      cbetFreq: 0.90
    },
    [PLAYER_TYPES.MANIAC]: {
      vpip: 0.60,
      pfr: 0.40,
      aggFactor: 4.5,
      cbetFreq: 0.95
    }
  };
  
  return patterns[playerType] || patterns[PLAYER_TYPES.TAG];
}