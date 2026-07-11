import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AIRCRAFT_SEED } from '../data/aircraftData';
import { MISSION_DEFINITIONS } from '../data/missionData';
import { TRIVIA_QUESTIONS } from '../data/triviaData';
import {
  applyAircraftXp,
  challengeTemplates,
  computeLevelFromXp,
  evaluateMissionPerformance,
  getAircraftPrice,
  getSpotUnlockSightingsRequired,
  getSpottingChallengeType,
  maxAircraftSlotsByLevel,
  missionRewardByPerformance,
  normalizeAircraftCategory,
} from '../services/gameLogic';
import {
  authReady,
  ensurePersistentAuth,
  signInGuest,
  signInWithUsername,
  signOutUser,
  signUpWithUsername,
  subscribeAuth,
} from '../services/authService';
import { firebaseReady, loadPlayerState, savePlayerState } from '../services/firestoreService';

const STORAGE_KEY = 'aerohunter_web_state_v1';
const GameContext = createContext(null);

const getTodayKey = () => new Date().toISOString().slice(0, 10);
const getWeekKey = () => {
  const d = new Date();
  const weekday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - weekday);
  return d.toISOString().slice(0, 10);
};

const getBaseState = () => ({
  totalXp: 0,
  coins: 25,
  aircraft: AIRCRAFT_SEED,
  activeMissions: [],
  completedMissions: 0,
  spots: [],
  trivia: {
    currentQuestionId: TRIVIA_QUESTIONS[0].id,
    answeredToday: false,
    streak: 0,
    lastAnswerDate: null,
  },
  progress: {
    missionsCompletedToday: 0,
    missionsCompletedWeek: 0,
    triviaAnsweredToday: 0,
    spotsToday: 0,
    spotsWeek: 0,
    aircraftUnlockedWeek: 0,
    militarySpotsToday: 0,
    nightSpotsToday: 0,
    highAltitudeSpotsWeek: 0,
    sunsetSpotsWeek: 0,
    twoInOneDayWeek: 0,
  },
  claimedChallenges: {
    daily: [],
    weekly: [],
  },
  spottingCategoryCounts: {
    Passenger: 0,
    Cargo: 0,
    Military: 0,
    Helicopter: 0,
    'Private Jet': 0,
  },
  tutorial: {
    completed: false,
  },
  reset: {
    day: getTodayKey(),
    week: getWeekKey(),
  },
  lastMissionResult: null,
  lastSpotUnlock: null,
  lastTriviaResult: null,
});

const normalize = (state) => {
  const base = getBaseState();
  const hasLegacyProgress =
    (state?.totalXp || 0) > 0 ||
    (state?.completedMissions || 0) > 0 ||
    (state?.spots?.length || 0) > 0;
  const tutorialFallback = state?.tutorial ? {} : hasLegacyProgress ? { completed: true } : {};

  return {
    ...base,
    ...state,
    trivia: { ...base.trivia, ...(state?.trivia || {}) },
    progress: { ...base.progress, ...(state?.progress || {}) },
    reset: { ...base.reset, ...(state?.reset || {}) },
    claimedChallenges: { ...base.claimedChallenges, ...(state?.claimedChallenges || {}) },
    spottingCategoryCounts: {
      ...base.spottingCategoryCounts,
      ...(state?.spottingCategoryCounts || {}),
    },
    tutorial: {
      ...base.tutorial,
      ...tutorialFallback,
      ...(state?.tutorial || {}),
    },
  };
};

const applyResets = (state) => {
  let next = state;
  const day = getTodayKey();
  const week = getWeekKey();

  if (next.reset.day !== day) {
    next = {
      ...next,
      reset: { ...next.reset, day },
      trivia: { ...next.trivia, answeredToday: false },
      progress: {
        ...next.progress,
        missionsCompletedToday: 0,
        triviaAnsweredToday: 0,
        spotsToday: 0,
        militarySpotsToday: 0,
        nightSpotsToday: 0,
      },
      claimedChallenges: { ...next.claimedChallenges, daily: [] },
    };
  }

  if (next.reset.week !== week) {
    next = {
      ...next,
      reset: { ...next.reset, week },
      progress: {
        ...next.progress,
        missionsCompletedWeek: 0,
        spotsWeek: 0,
        aircraftUnlockedWeek: 0,
        highAltitudeSpotsWeek: 0,
        sunsetSpotsWeek: 0,
        twoInOneDayWeek: 0,
      },
      claimedChallenges: { ...next.claimedChallenges, weekly: [] },
    };
  }

  return next;
};

const recalc = (state) => {
  const prof = computeLevelFromXp(state.totalXp);

  return {
    ...state,
    level: prof.level,
    levelXp: prof.currentLevelXp,
    xpNeeded: prof.needed,
    slots: maxAircraftSlotsByLevel(prof.level),
  };
};

const randomTrivia = () => TRIVIA_QUESTIONS[Math.floor(Math.random() * TRIVIA_QUESTIONS.length)];

export const GameProvider = ({ children }) => {
  const [state, setState] = useState(() => recalc(applyResets(normalize(getBaseState()))));
  const [syncStatus, setSyncStatus] = useState(firebaseReady ? 'syncing' : 'local-only');
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(authReady);
  const [hydrating, setHydrating] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  useEffect(() => {
    if (!authReady) {
      setAuthLoading(false);
      return;
    }

    let unsubscribe = () => {};
    const init = async () => {
      try {
        await ensurePersistentAuth();
      } catch {
        // Continue with default behavior if persistence setup fails.
      }

      unsubscribe = subscribeAuth((user) => {
        setAuthUser(user || null);
        setAuthLoading(false);
      });
    };

    init();

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (authLoading) return;

    const playerId = authUser?.uid || 'guest-local';
    const userStorageKey = `${STORAGE_KEY}_${playerId}`;
    const raw = localStorage.getItem(userStorageKey);
    const localState = recalc(applyResets(normalize(raw ? JSON.parse(raw) : getBaseState())));

    setHydrating(true);
    setState(localState);

    if (!firebaseReady || !authUser) {
      setSyncStatus(firebaseReady ? 'signed-out' : 'local-only');
      setHydrating(false);
      return;
    }

    let cancelled = false;
    const hydrateFromCloud = async () => {
      try {
        const cloud = await loadPlayerState(authUser.uid);

        console.log("Loaded cloud state:", cloud);
        if (!cancelled && cloud) {
          setState((cur) => recalc(applyResets(normalize({ ...cur, ...cloud }))));
        }
        if (!cancelled) setSyncStatus('synced');
      } catch {
        if (!cancelled) setSyncStatus('cloud-error');
      }
      finally {
        if (!cancelled) {
          setHydrating(false);
          setInitialLoadComplete(true);
        }
      }
    };

    hydrateFromCloud();

    return () => {
      cancelled = true;
    };
  }, [authLoading, authUser]);

  useEffect(() => {
    const timer = setInterval(() => {
      setState((cur) => recalc(applyResets(cur)));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (authLoading || hydrating || !initialLoadComplete) return;

    const playerId = authUser?.uid || 'guest-local';
    const userStorageKey = `${STORAGE_KEY}_${playerId}`;
    localStorage.setItem(userStorageKey, JSON.stringify(state));

    if (!firebaseReady || !authUser) {
      setSyncStatus(firebaseReady ? 'signed-out' : 'local-only');
      setHydrating(false);
      setInitialLoadComplete(true);
      return;
    }

    const save = async () => {
      try {
        await savePlayerState(state, authUser.uid);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('cloud-error');
      }
    };
    save();
  }, [state, authLoading, hydrating, authUser]);

  const signIn = async (username, password) => {
    await signInWithUsername(username, password);
  };

  const signUp = async (username, password) => {
    await signUpWithUsername(username, password);
  };

  const signInAsGuest = async () => {
    await signInGuest();
  };

  const signOut = async () => {
    await signOutUser();
  };

  const startMission = (missionId, aircraftIds) => {
    const mission = MISSION_DEFINITIONS.find((m) => m.id === missionId);
    if (!mission || !aircraftIds?.length) return;

    setState((cur) => {
      const busy = new Set(cur.activeMissions.flatMap((m) => m.aircraftIds));
      const requiredCount = mission.requiredAircraftCount || 1;
      if (requiredCount > cur.slots) return cur;

      const selectedAircraft = cur.aircraft.filter((a) => aircraftIds.includes(a.id));
      const allAvailable = selectedAircraft.every((a) => a.unlocked && !busy.has(a.id));
      if (!allAvailable) return cur;
      if (aircraftIds.length !== requiredCount) return cur;

      return {
        ...cur,
        activeMissions: [
          ...cur.activeMissions,
          {
            id: `${mission.id}_${Date.now()}`,
            mission,
            aircraftIds,
            startTime: Date.now(),
            endTime: Date.now() + mission.durationSec * 1000,
          },
        ],
      };
    });
  };

  const resolveMission = (activeMissionId) => {
    setState((cur) => {
      const active = cur.activeMissions.find((m) => m.id === activeMissionId);
      if (!active) return cur;

      const selected = cur.aircraft.filter((a) => active.aircraftIds.includes(a.id));
      const missionResult = evaluateMissionPerformance(active.mission, selected);
      const reward = missionRewardByPerformance(missionResult);

      const upgraded = cur.aircraft.map((a) =>
        active.aircraftIds.includes(a.id) ? applyAircraftXp(a, reward.aircraftXp) : a
      );

      const before = cur.aircraft.filter((a) => a.unlocked).length;
      const after = upgraded.filter((a) => a.unlocked).length;

      return recalc({
        ...cur,
        activeMissions: cur.activeMissions.filter((m) => m.id !== activeMissionId),
        completedMissions: cur.completedMissions + 1,
        totalXp: cur.totalXp + reward.xp,
        coins: cur.coins + reward.coins,
        aircraft: upgraded,
        progress: {
          ...cur.progress,
          missionsCompletedToday: cur.progress.missionsCompletedToday + 1,
          missionsCompletedWeek: cur.progress.missionsCompletedWeek + 1,
          aircraftUnlockedWeek: cur.progress.aircraftUnlockedWeek + Math.max(after - before, 0),
        },
        lastMissionResult: {
          missionName: active.mission.title,
          success: missionResult.success,
          aircraftCount: active.aircraftIds.length,
          performanceScore: missionResult.performanceScore,
          breakdown: missionResult.breakdown,
          reward,
        },
      });
    });
  };

  const logSpot = ({ aircraftType, aircraftCategory, location, altitude, notes, photoUrl }) => {
    if (!aircraftType?.trim()) return;

    setState((cur) => {
      const normalizedCategory = normalizeAircraftCategory(aircraftCategory);
      const newSpot = {
        id: `${Date.now()}`,
        aircraftType: aircraftType.trim(),
        aircraftCategory: normalizedCategory,
        location: location?.trim() || '',
        altitude: altitude?.trim() || '',
        notes: notes?.trim() || '',
        photoUrl: photoUrl || '',
        time: new Date().toISOString(),
      };

      const challengeType = getSpottingChallengeType(newSpot);
      const updates = {
        spotsToday: cur.progress.spotsToday + 1,
        spotsWeek: cur.progress.spotsWeek + 1,
      };

      if (challengeType.isMilitary || normalizedCategory === 'Military') {
        updates.militarySpotsToday = cur.progress.militarySpotsToday + 1;
      }
      if (challengeType.isNight) updates.nightSpotsToday = cur.progress.nightSpotsToday + 1;
      if (challengeType.isHighAltitude) updates.highAltitudeSpotsWeek = cur.progress.highAltitudeSpotsWeek + 1;

      const spottingCategoryCounts = { ...cur.spottingCategoryCounts };
      let nextAircraft = cur.aircraft;
      let unlockBonus = { xp: 0, coins: 0 };
      let unlockedBySpot = null;

      const requiredSightings = getSpotUnlockSightingsRequired(normalizedCategory);
      const nextCount = (spottingCategoryCounts[normalizedCategory] || 0) + 1;
      spottingCategoryCounts[normalizedCategory] = nextCount;

      const lockedInCategory = cur.aircraft
        .filter((a) => !a.unlocked && a.category === normalizedCategory)
        .sort((a, b) => (a.unlockLevel || 1) - (b.unlockLevel || 1));

      if (lockedInCategory.length > 0 && spottingCategoryCounts[normalizedCategory] >= requiredSightings) {
        const unlockedAircraft = lockedInCategory[0];
        nextAircraft = cur.aircraft.map((a) => (a.id === unlockedAircraft.id ? { ...a, unlocked: true } : a));
        spottingCategoryCounts[normalizedCategory] -= requiredSightings;
        unlockBonus = { xp: 20, coins: 20 };
        unlockedBySpot = {
          aircraftId: unlockedAircraft.id,
          aircraftName: unlockedAircraft.name,
          category: normalizedCategory,
          requiredSightings,
        };
      }

      return recalc({
        ...cur,
        spots: [newSpot, ...cur.spots],
        totalXp: cur.totalXp + 8 + unlockBonus.xp,
        coins: cur.coins + 8 + unlockBonus.coins,
        aircraft: nextAircraft,
        spottingCategoryCounts,
        progress: {
          ...cur.progress,
          ...updates,
          aircraftUnlockedWeek:
            cur.progress.aircraftUnlockedWeek + (unlockedBySpot ? 1 : 0),
        },
        lastSpotUnlock: unlockedBySpot,
      });
    });
  };

  const answerTrivia = (option) => {
    setState((cur) => {
      if (cur.trivia.answeredToday) return cur;

      const q = TRIVIA_QUESTIONS.find((x) => x.id === cur.trivia.currentQuestionId) || TRIVIA_QUESTIONS[0];
      const isCorrect = q.answer === option;
      const now = new Date();
      const base = isCorrect ? { xp: 5, coins: 5 } : { xp: 2, coins: 2 };

      let streak = 1;
      if (cur.trivia.lastAnswerDate) {
        const prev = new Date(cur.trivia.lastAnswerDate);
        const diff = Math.floor((now - prev) / (24 * 60 * 60 * 1000));
        streak = diff <= 1 ? cur.trivia.streak + 1 : 1;
      }

      let bonus = { xp: 0, coins: 0 };
      if (streak === 3) bonus = { xp: 10, coins: 0 };
      if (streak === 7) bonus = { xp: 0, coins: 20 };
      if (streak === 14) bonus = { xp: 20, coins: 20 };

      return recalc({
        ...cur,
        totalXp: cur.totalXp + base.xp + bonus.xp,
        coins: cur.coins + base.coins + bonus.coins,
        trivia: {
          currentQuestionId: randomTrivia().id,
          answeredToday: true,
          streak,
          lastAnswerDate: now.toISOString(),
        },
        progress: {
          ...cur.progress,
          triviaAnsweredToday: 1,
        },
        lastTriviaResult: {
          question: q.question,
          selected: option,
          correct: q.answer,
          isCorrect,
          reward: {
            xp: base.xp + bonus.xp,
            coins: base.coins + bonus.coins,
          },
        },
      });
    });
  };

  const clearMissionResult = () => {
    setState((cur) => ({ ...cur, lastMissionResult: null }));
  };

  const completeTutorial = () => {
    setState((cur) => ({
      ...cur,
      tutorial: {
        ...cur.tutorial,
        completed: true,
      },
    }));
  };

  const buyAircraft = (aircraftId) => {
    setState((cur) => {
      const target = cur.aircraft.find((a) => a.id === aircraftId);
      if (!target || target.unlocked) return cur;
      if (cur.level < (target.unlockLevel || 1)) return cur;

      const price = getAircraftPrice(target);
      if (cur.coins < price) return cur;

      return recalc({
        ...cur,
        coins: cur.coins - price,
        aircraft: cur.aircraft.map((a) => (a.id === aircraftId ? { ...a, unlocked: true } : a)),
        progress: {
          ...cur.progress,
          aircraftUnlockedWeek: cur.progress.aircraftUnlockedWeek + 1,
        },
      });
    });
  };

  const claimChallenge = (challengeId, type) => {
    setState((cur) => {
      const challenge = (type === 'daily' ? challengeTemplates.daily : challengeTemplates.weekly).find(
        (c) => c.id === challengeId
      );
      if (!challenge || !challenge.reward) return cur;

      const already = cur.claimedChallenges[type].includes(challengeId);
      if (already) return cur;

      return recalc({
        ...cur,
        claimedChallenges: {
          ...cur.claimedChallenges,
          [type]: [...cur.claimedChallenges[type], challengeId],
        },
        totalXp: cur.totalXp + challenge.reward.xp,
        coins: cur.coins + challenge.reward.coins,
      });
    });
  };

  const challengeProgress = useMemo(
    () => ({
      daily: challengeTemplates.daily.map((c) => ({
        ...c,
        progress: Math.min(state.progress[c.key], c.target),
        claimed: state.claimedChallenges.daily.includes(c.id),
      })),
      weekly: challengeTemplates.weekly.map((c) => ({
        ...c,
        progress: Math.min(state.progress[c.key], c.target),
        claimed: state.claimedChallenges.weekly.includes(c.id),
      })),
    }),
    [state.progress, state.claimedChallenges]
  );

  const value = {
    state,
    syncStatus,
    authUser,
    authLoading,
    firebaseEnabled: authReady,
    challengeProgress,
    missionDefinitions: MISSION_DEFINITIONS,
    triviaQuestion:
      TRIVIA_QUESTIONS.find((q) => q.id === state.trivia.currentQuestionId) || TRIVIA_QUESTIONS[0],
    startMission,
    resolveMission,
    logSpot,
    answerTrivia,
    clearMissionResult,
    buyAircraft,
    claimChallenge,
    completeTutorial,
    signIn,
    signUp,
    signInAsGuest,
    signOut,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
};
