const STORAGE_KEYS = {
  USER_PROFILE: 'sharp_user_profile',
  SETTINGS: 'sharp_settings'
};

const DEFAULT_PROFILE = {
  sharpScore: 0,
  dailyStreak: 0,
  exercises: {
    speed: {
      highScore: 0,
      avgResponseTime: 0,
      accuracy: 0,
      totalSessions: 0,
      history: []
    },
    hunt: {
      accuracy: 0,
      patternsIdentified: 0,
      streak: 0,
      history: []
    },
    armor: {
      patienceScore: 0,
      calibrationScore: 0,
      tiltResistance: 0,
      history: []
    }
  },
  achievements: [],
  preferences: {
    soundEnabled: true,
    notifications: true,
    darkMode: true
  },
  lastActive: new Date().toISOString()
};

export const storageService = {
  getUserProfile() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (!stored) {
        this.saveUserProfile(DEFAULT_PROFILE);
        return DEFAULT_PROFILE;
      }
      
      const profile = JSON.parse(stored);
      const merged = this.mergeWithDefaults(profile, DEFAULT_PROFILE);
      
      this.updateDailyStreak(merged);
      
      return merged;
    } catch (error) {
      console.error('Error loading user profile:', error);
      return DEFAULT_PROFILE;
    }
  },

  saveUserProfile(profile) {
    try {
      profile.lastActive = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
      return true;
    } catch (error) {
      console.error('Error saving user profile:', error);
      return false;
    }
  },

  updateExerciseStats(exerciseType, newStats) {
    const profile = this.getUserProfile();
    profile.exercises[exerciseType] = {
      ...profile.exercises[exerciseType],
      ...newStats
    };
    
    profile.exercises[exerciseType].history.push({
      date: new Date().toISOString(),
      ...newStats
    });

    if (profile.exercises[exerciseType].history.length > 100) {
      profile.exercises[exerciseType].history = profile.exercises[exerciseType].history.slice(-100);
    }

    this.calculateSharpScore(profile);
    return this.saveUserProfile(profile);
  },

  addAchievement(achievement) {
    const profile = this.getUserProfile();
    if (!profile.achievements.includes(achievement)) {
      profile.achievements.push(achievement);
      this.saveUserProfile(profile);
      return true;
    }
    return false;
  },

  calculateSharpScore(profile) {
    const speedScore = Math.min(profile.exercises.speed.accuracy * 0.4 + (profile.exercises.speed.highScore / 40) * 0.6, 100);
    const huntScore = Math.min(profile.exercises.hunt.accuracy * 0.7 + (profile.exercises.hunt.streak / 10) * 0.3, 100);
    const armorScore = Math.min((profile.exercises.armor.patienceScore + profile.exercises.armor.calibrationScore) / 2, 100);
    
    profile.sharpScore = Math.round((speedScore + huntScore + armorScore) / 3);
  },

  updateDailyStreak(profile) {
    const today = new Date().toDateString();
    const lastActive = new Date(profile.lastActive).toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    if (lastActive === today) {
      return;
    } else if (lastActive === yesterday) {
      profile.dailyStreak += 1;
    } else {
      profile.dailyStreak = 0;
    }
    
    this.saveUserProfile(profile);
  },

  mergeWithDefaults(stored, defaults) {
    const merged = { ...defaults };
    
    Object.keys(stored).forEach(key => {
      if (typeof stored[key] === 'object' && stored[key] !== null && !Array.isArray(stored[key])) {
        merged[key] = this.mergeWithDefaults(stored[key], defaults[key] || {});
      } else {
        merged[key] = stored[key];
      }
    });
    
    return merged;
  },

  exportData() {
    try {
      const profile = this.getUserProfile();
      const dataStr = JSON.stringify(profile, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `sharp-poker-data-${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  },

  importData(jsonData) {
    try {
      const imported = JSON.parse(jsonData);
      const merged = this.mergeWithDefaults(imported, DEFAULT_PROFILE);
      return this.saveUserProfile(merged);
    } catch (error) {
      console.error('Error importing data:', error);
      return false;
    }
  },

  clearAllData() {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      return true;
    } catch (error) {
      console.error('Error clearing data:', error);
      return false;
    }
  }
};