export const xpToNextLevel = (level) => 100 + (level - 1) * 40;

export const computeLevelFromXp = (totalXp) => {
  let level = 1;
  let remaining = totalXp;

  while (remaining >= xpToNextLevel(level)) {
    remaining -= xpToNextLevel(level);
    level += 1;
  }

  return { level, currentLevelXp: remaining, needed: xpToNextLevel(level) };
};

export const maxAircraftSlotsByLevel = (level) => {
  if (level >= 10) return 4;
  if (level >= 5) return 3;
  return 2;
};

export const getAircraftPrice = (aircraft) => {
  if (aircraft.price) return aircraft.price;
  const base = 60;
  const statWeight = aircraft.speed + aircraft.range + aircraft.capacity + aircraft.reliability;
  const levelWeight = (aircraft.unlockLevel || 1) * 18;
  return base + statWeight * 4 + levelWeight;
};

export const normalizeAircraftCategory = (category) => {
  const raw = (category || '').trim().toLowerCase();
  if (raw === 'military') return 'Military';
  if (raw === 'private jet' || raw === 'privatejet') return 'Private Jet';
  if (raw === 'cargo') return 'Cargo';
  if (raw === 'helicopter') return 'Helicopter';
  if (raw === 'passenger') return 'Passenger';
  return 'Passenger';
};

export const getSpotUnlockSightingsRequired = (categoryOrAircraft) => {
  const category =
    typeof categoryOrAircraft === 'string'
      ? normalizeAircraftCategory(categoryOrAircraft)
      : normalizeAircraftCategory(categoryOrAircraft?.category);

  if (category === 'Military') return 1;
  if (category === 'Private Jet') return 2;
  if (category === 'Cargo') return 2;
  if (category === 'Helicopter') return 2;
  return 3;
};

export const evaluateMissionPerformance = (mission, selectedAircraft) => {
  const requiredCount = mission.requiredAircraftCount || 1;
  const exactCount = selectedAircraft.length === requiredCount;
  const totalCapacity = selectedAircraft.reduce((sum, a) => sum + a.capacity, 0);
  const avgSpeed =
    selectedAircraft.length === 0
      ? 0
      : selectedAircraft.reduce((sum, a) => sum + a.speed, 0) / selectedAircraft.length;
  const avgRange =
    selectedAircraft.length === 0
      ? 0
      : selectedAircraft.reduce((sum, a) => sum + a.range, 0) / selectedAircraft.length;
  const roleMatches = selectedAircraft.filter((a) => a.role === mission.requiredRole).length;

  const capacityPass = totalCapacity >= mission.capacityNeeded;
  const speedPass = avgSpeed >= mission.speedRequired;
  const rangePass = avgRange >= mission.rangeRequired;
  const rolePass = roleMatches === requiredCount;

  const capFit = mission.capacityNeeded > 0 ? Math.min(totalCapacity / mission.capacityNeeded, 1.4) / 1.4 : 0;
  const speedFit = mission.speedRequired > 0 ? Math.min(avgSpeed / mission.speedRequired, 1.4) / 1.4 : 0;
  const rangeFit = mission.rangeRequired > 0 ? Math.min(avgRange / mission.rangeRequired, 1.4) / 1.4 : 0;
  const relevance = selectedAircraft.length === 0
    ? 0
    : roleMatches / selectedAircraft.length;

  const avgLevel = selectedAircraft.length === 0
    ? 0
    : selectedAircraft.reduce((sum, a) => sum + a.level, 0) / selectedAircraft.length;
  const avgReliability = selectedAircraft.length === 0
    ? 0
    : selectedAircraft.reduce((sum, a) => sum + a.reliability, 0) / selectedAircraft.length;
  const usageQuality = (Math.min(avgLevel / 10, 1) + Math.min(avgReliability / 10, 1)) / 2;

  const performanceScore = Math.round(
    (relevance * 0.4 + ((capFit + speedFit + rangeFit) / 3) * 0.35 + usageQuality * 0.25) * 100
  );

  const success = exactCount && rolePass && capacityPass && speedPass && rangePass;

  return {
    success,
    performanceScore,
    breakdown: {
      relevance: Math.round(relevance * 100),
      statFit: Math.round(((capFit + speedFit + rangeFit) / 3) * 100),
      usageQuality: Math.round(usageQuality * 100),
    },
  };
};

export const missionRewardByPerformance = (missionResult) => {
  if (!missionResult.success) {
    return { xp: 0, coins: 0, aircraftXp: 4, status: 'Mission Failed' };
  }

  const bonus = Math.floor(missionResult.performanceScore / 10);
  return {
    xp: 20 + bonus,
    coins: 20 + bonus,
    aircraftXp: 10 + Math.floor(bonus / 2),
    status: missionResult.performanceScore >= 85 ? 'Elite Success' : 'Mission Success',
  };
};

export const aircraftXpToLevel = (level) => 20 + (level - 1) * 15;

export const applyAircraftXp = (aircraft, gainedXp) => {
  let next = { ...aircraft, xp: aircraft.xp + gainedXp };

  while (next.xp >= aircraftXpToLevel(next.level)) {
    next = {
      ...next,
      xp: next.xp - aircraftXpToLevel(next.level),
      level: next.level + 1,
      speed: next.level + 1 === 3 ? next.speed + 1 : next.speed,
      capacity: next.level + 1 === 3 ? next.capacity + 1 : next.capacity,
    };

    if (next.level === 5 && !next.skins.includes('Retro Paint')) {
      next.skins = [...next.skins, 'Retro Paint'];
    }
    if (next.level === 10 && !next.skins.includes('Ace Badge')) {
      next.skins = [...next.skins, 'Ace Badge'];
    }
  }

  return next;
};

export const challengeTemplates = {
  daily: [
    { id: 'd1', text: 'Complete 2 missions', target: 2, key: 'missionsCompletedToday', reward: { xp: 15, coins: 15 } },
    { id: 'd2', text: 'Answer trivia', target: 1, key: 'triviaAnsweredToday', reward: { xp: 10, coins: 10 } },
    { id: 'd3', text: 'Spot aircraft', target: 1, key: 'spotsToday', reward: { xp: 10, coins: 10 } },
    { id: 'd4', text: 'Spot military aircraft', target: 1, key: 'militarySpotsToday', reward: { xp: 20, coins: 15 } },
    { id: 'd5', text: 'Spot at night', target: 1, key: 'nightSpotsToday', reward: { xp: 25, coins: 20 } },
  ],
  weekly: [
    { id: 'w1', text: 'Complete 10 missions', target: 10, key: 'missionsCompletedWeek', reward: { xp: 50, coins: 50 } },
    { id: 'w2', text: 'Spot 3 aircraft', target: 3, key: 'spotsWeek', reward: { xp: 30, coins: 30 } },
    { id: 'w3', text: 'Unlock aircraft', target: 1, key: 'aircraftUnlockedWeek', reward: { xp: 40, coins: 40 } },
    { id: 'w4', text: 'Spot 2 in one day', target: 1, key: 'twoInOneDayWeek', reward: { xp: 35, coins: 35 } },
    { id: 'w5', text: 'Spot above 30k ft', target: 1, key: 'highAltitudeSpotsWeek', reward: { xp: 45, coins: 40 } },
  ],
  spotting: [
    { id: 's1', text: 'Spot aircraft above 30,000 ft', key: 'highAltitudeSpotsWeek' },
    { id: 's2', text: 'Spot aircraft at sunset', key: 'sunsetSpotsWeek' },
    { id: 's3', text: 'Spot military aircraft', key: 'militarySpotsToday' },
    { id: 's4', text: 'Spot 2 aircraft in one day', key: 'twoInOneDayWeek' },
    { id: 's5', text: 'Spot at night', key: 'nightSpotsToday' },
  ],
};

export const getSpottingChallengeType = (spot) => {
  const hour = new Date(spot.time).getHours();
  const isMilitary = spot.aircraftType.toLowerCase().includes('military') ||
                     ['rafale', 'sukhoi', 'apache'].includes(spot.aircraftType.toLowerCase());
  const isNight = hour >= 20 || hour < 6;
  const altitude = spot.altitude ? parseInt(spot.altitude) : 0;
  const isHighAltitude = altitude > 30000;

  return { isMilitary, isNight, isHighAltitude };
};
