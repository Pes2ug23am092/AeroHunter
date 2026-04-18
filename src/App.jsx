import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GameProvider, useGame } from './state/GameContext';
import { getAircraftPrice, getSpotUnlockSightingsRequired } from './services/gameLogic';
import { getStoredUsername } from './services/authService';

const tabs = ['Home', 'Airport', 'Hangar', 'Missions', 'Spot Log', 'Trivia', 'Profile'];
const tabIcons = {
  Home: '🏠',
  Airport: '🛫',
  Hangar: '🛩️',
  Missions: '🎯',
  'Spot Log': '📸',
  Trivia: '🧠',
  Profile: '👨‍✈️',
};

const cardAnim = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
};

function Header({ activeTab, setActiveTab }) {
  const { state, syncStatus, authUser, firebaseEnabled, signOut } = useGame();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const storedUsername = getStoredUsername();
  const accountLabel = authUser
    ? storedUsername || (authUser.isAnonymous ? 'Guest Pilot' : 'Pilot')
    : '';

  useEffect(() => {
    setMobileNavOpen(false);
  }, [activeTab]);

  const renderTabButton = (tab) => (
    <button
      key={tab}
      type="button"
      onClick={() => setActiveTab(tab)}
      className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
        activeTab === tab
          ? 'border-amber-400 bg-amber-400 text-slate-950'
          : 'border-sky-800/70 bg-slate-900/70 text-cyan-100 hover:border-cyan-400'
      }`}
    >
      <span className="mr-1">{tabIcons[tab]}</span>
      {tab}
    </button>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-sky-900/60 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-2 py-1.5 md:gap-3 md:px-8 md:py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black tracking-tight text-cyan-100 md:text-3xl">✈️ AeroHunter</h1>
            <p className="hidden text-sm text-cyan-200/80 sm:block">Aviation spotting journal + strategy airport game</p>
          </div>
          <div className="min-w-[126px] rounded-xl border border-sky-800/70 bg-slate-900/80 px-2 py-0.5 text-[10px] leading-tight text-cyan-100 md:min-w-[138px] md:px-3 md:py-2 md:text-xs">
            <div className="grid grid-cols-2 gap-x-2">
              <div className="truncate">Lv {state.level}</div>
              <div className="truncate text-right text-cyan-300">{syncStatus === 'local-only' ? 'Local Save' : syncStatus}</div>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-cyan-100">
              <span>{state.coins}c</span>
              {firebaseEnabled && authUser ? <span className="truncate text-cyan-300">{accountLabel}</span> : null}
            </div>
            {firebaseEnabled && authUser ? (
              <button
                type="button"
                onClick={signOut}
                className="mt-1 w-full rounded-md border border-sky-700 px-2 py-0.5 text-[10px] font-bold text-cyan-100 md:mt-2 md:py-1"
              >
                Sign Out
              </button>
            ) : null}
          </div>
        </div>
        <div className="md:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen((cur) => !cur)}
            className="w-full rounded-xl border border-sky-800/70 bg-slate-900/70 px-3 py-2 text-sm font-bold text-cyan-100"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav-panel"
          >
            {mobileNavOpen ? 'Hide Navigation' : `Open Navigation (${activeTab})`}
          </button>
          <AnimatePresence initial={false}>
            {mobileNavOpen ? (
              <motion.nav
                id="mobile-nav-panel"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="mt-2 grid grid-cols-2 gap-2"
              >
                {tabs.map((tab) => renderTabButton(tab))}
              </motion.nav>
            ) : null}
          </AnimatePresence>
        </div>
        <nav className="hidden grid-cols-3 gap-2 md:grid lg:grid-cols-6">{tabs.map((tab) => renderTabButton(tab))}</nav>
      </div>
    </header>
  );
}

function AirportTab({ registerTutorialTarget }) {
  const { state, missionDefinitions, startMission } = useGame();
  const [selectedMissionId, setSelectedMissionId] = useState('');
  const [picked, setPicked] = useState([]);

  const availableAircraft = useMemo(() => {
    const busy = new Set(state.activeMissions.flatMap((m) => m.aircraftIds));
    return state.aircraft.filter((a) => a.unlocked && !busy.has(a.id));
  }, [state.aircraft, state.activeMissions]);

  const selectedMission = missionDefinitions.find((m) => m.id === selectedMissionId);

  const togglePick = (id) => {
    setPicked((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (!selectedMission) return cur;
      const needed = selectedMission.requiredAircraftCount || 1;
      if (cur.length >= needed) return cur;
      return [...cur, id];
    });
  };

  return (
    <motion.section className="space-y-5" variants={cardAnim} initial="hidden" animate="show">
      <div ref={registerTutorialTarget('airport-intro')} className="panel p-5 shadow-glow">
        <h2 className="text-xl font-extrabold text-cyan-50">🛫 Airport Operations</h2>
        <p className="mt-1 text-sm text-cyan-200/85">Select aircraft yourself. Some missions require multiple specific-role planes.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div ref={registerTutorialTarget('airport-board')} className="panel p-4">
          <h3 className="mb-3 text-lg font-bold text-cyan-100">Mission Board</h3>
          <div className="space-y-3">
            {missionDefinitions.map((mission) => (
              <button
                key={mission.id}
                type="button"
                onClick={() => {
                  setSelectedMissionId(mission.id);
                  setPicked([]);
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedMissionId === mission.id
                    ? 'border-amber-400 bg-amber-400/10'
                    : 'border-sky-800/70 bg-slate-900/50 hover:border-cyan-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-cyan-100">{mission.title}</p>
                  <span className="rounded-full bg-sky-900/70 px-2 py-1 text-xs text-cyan-200">{mission.type}</span>
                </div>
                <p className="mt-1 text-xs text-cyan-300">
                  ✈️ {mission.requiredAircraftCount || 1} planes | Role: {mission.requiredRole} | Cap: {mission.capacityNeeded} | Spd: {mission.speedRequired} | Rng:{' '}
                  {mission.rangeRequired}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div ref={registerTutorialTarget('airport-selection')} className="panel p-4">
          <h3 className="mb-3 text-lg font-bold text-cyan-100">🧭 Flight Crew Selection</h3>
          {!selectedMission ? (
            <p className="text-sm text-cyan-300">Pick a mission first, then choose aircraft manually.</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-cyan-300">Selected mission: <span className="text-cyan-100 font-bold">{selectedMission.title}</span></p>
              <p className="text-sm text-cyan-300">Required aircraft: {selectedMission.requiredAircraftCount || 1}</p>
              <p className="text-sm text-cyan-300">Your slot limit: {state.slots}</p>
              <p className="text-sm text-cyan-300">Picked: {picked.length}/{selectedMission.requiredAircraftCount || 1}</p>
              <p className="mb-3 text-sm text-cyan-300">Available aircraft: {availableAircraft.length}</p>
              {(selectedMission.requiredAircraftCount || 1) > state.slots ? (
                <p className="mb-3 text-xs text-amber-300">⚠️ Level up to unlock more slots for this mission.</p>
              ) : null}
              <div className="mb-3 space-y-2">
                {availableAircraft.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => togglePick(a.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${
                      picked.includes(a.id)
                        ? 'border-amber-400 bg-amber-400/10 text-amber-100'
                        : 'border-sky-800/70 bg-slate-900/60 text-cyan-100'
                    }`}
                  >
                    ✈️ {a.name} ({a.role}) | Lv {a.level} | Rel {a.reliability} | Cap {a.capacity} | Spd {a.speed} | Rng {a.range}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-sky-800/70 bg-slate-900/50 p-3 text-xs text-cyan-200">
                🎯 Mission score uses role relevance + stat fit + aircraft usage quality (level + reliability).
              </div>
              <button
                type="button"
                onClick={() => {
                  startMission(selectedMission.id, picked);
                  setPicked([]);
                }}
                disabled={
                  picked.length !== (selectedMission.requiredAircraftCount || 1) ||
                  (selectedMission.requiredAircraftCount || 1) > state.slots
                }
                className="mt-4 w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                🚀 Start Mission With Selected Aircraft
              </button>
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}

function HomeTab({ openTutorial }) {
  const { state, authUser } = useGame();
  const storedUsername = getStoredUsername();

  const playerName = authUser
    ? storedUsername || (authUser.isAnonymous ? 'Guest Pilot' : 'Pilot')
    : 'Pilot';

  return (
    <motion.section className="space-y-4" variants={cardAnim} initial="hidden" animate="show">
      <div className="panel p-6 shadow-glow" data-tutorial-target="home-intro">
        <h2 className="text-2xl font-extrabold text-cyan-50">🏠 Welcome, {playerName}</h2>
        <p className="mt-2 text-sm text-cyan-200/90">
          AeroHunter is an aviation strategy game where you manage airport missions, collect aircraft, log real-world
          spotting, and build your pilot profile over time.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-sky-900/70 px-3 py-1 text-xs text-cyan-100">🛫 Mission Strategy</span>
          <span className="rounded-full bg-sky-900/70 px-3 py-1 text-xs text-cyan-100">📸 Spotting Journal</span>
          <span className="rounded-full bg-sky-900/70 px-3 py-1 text-xs text-cyan-100">🧠 Daily Trivia</span>
          <span className="rounded-full bg-sky-900/70 px-3 py-1 text-xs text-cyan-100">🛩️ Fleet Collection</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-4" data-tutorial-target="home-stats">
          <p className="text-xs text-cyan-300">👨‍✈️ Level</p>
          <p className="text-2xl font-black text-cyan-100">{state.level}</p>
          <p className="text-xs text-cyan-300">XP {state.levelXp}/{state.xpNeeded}</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs text-cyan-300">💰 Coins</p>
          <p className="text-2xl font-black text-amber-300">{state.coins}</p>
          <p className="text-xs text-cyan-300">Use in Hangar shop</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs text-cyan-300">🛩️ Fleet</p>
          <p className="text-2xl font-black text-cyan-100">{state.aircraft.filter((a) => a.unlocked).length}</p>
          <p className="text-xs text-cyan-300">Unlocked aircraft</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs text-cyan-300">🎯 Missions</p>
          <p className="text-2xl font-black text-cyan-100">{state.completedMissions}</p>
          <p className="text-xs text-cyan-300">Completed total</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel p-5" data-tutorial-target="home-quickstart">
          <h3 className="text-lg font-bold text-cyan-100">🚀 Quick Start</h3>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-cyan-300">
            <li>Pick a mission in Airport and choose the best aircraft combo.</li>
            <li>Resolve missions from the Missions tab to earn XP and coins.</li>
            <li>Log real-world sightings in Spot Log to unlock more aircraft.</li>
            <li>Answer Daily Trivia to keep your streak and earn rewards.</li>
          </ol>
        </div>
        <div className="panel p-5" data-tutorial-target="home-tutorial">
          <h3 className="text-lg font-bold text-cyan-100">🧭 Need A Tour?</h3>
          <p className="mt-2 text-sm text-cyan-300">
            Run the interactive tutorial anytime to revisit gameplay basics and tab flow.
          </p>
          <button
            type="button"
            onClick={openTutorial}
            className="mt-4 w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-900"
          >
            ▶ Start Tutorial Tour
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function HangarTab({ registerTutorialTarget }) {
  const { state, buyAircraft } = useGame();
  return (
    <motion.section className="space-y-4" variants={cardAnim} initial="hidden" animate="show">
      <div ref={registerTutorialTarget('hangar-intro')} className="panel p-5">
        <h2 className="text-xl font-extrabold text-cyan-50">🛩️ Hangar Collection</h2>
        <p className="mt-1 text-sm text-cyan-200/85">Aircraft categories, levels, skins, and coin-based purchasing.</p>
      </div>
      <div ref={registerTutorialTarget('hangar-grid')} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.aircraft.map((a) => (
          <div key={a.id} className={`panel p-4 ${a.unlocked ? '' : 'opacity-60'}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-cyan-100">✈️ {a.name}</h3>
              <span className="rounded-full bg-sky-900/80 px-2 py-1 text-xs text-cyan-100">{a.role}</span>
            </div>
            <p className="mt-1 text-xs text-cyan-300">{a.category}</p>
            <p className="mt-2 text-sm text-cyan-100">Lv {a.level}</p>
            <p className="mt-2 text-xs text-cyan-300">Speed {a.speed} | Range {a.range} | Capacity {a.capacity}</p>
            <p className="mt-1 text-xs text-cyan-300">Skins: {a.skins.join(', ')}</p>
            {!a.unlocked ? (
              <>
                <p className="mt-2 text-xs text-amber-300">🔓 Available to buy at level {a.unlockLevel}</p>
                <p className="mt-1 text-xs text-amber-200">💰 Price: {getAircraftPrice(a)} coins</p>
                <button
                  type="button"
                  onClick={() => buyAircraft(a.id)}
                  disabled={state.level < (a.unlockLevel || 1) || state.coins < getAircraftPrice(a)}
                  className="mt-2 w-full rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  🛒 Buy Aircraft
                </button>
              </>
            ) : (
              <p className="mt-2 text-xs text-emerald-300">✅ In Fleet</p>
            )}
          </div>
        ))}
      </div>
    </motion.section>
  );
}

function MissionsTab({ registerTutorialTarget }) {
  const { state, resolveMission, clearMissionResult } = useGame();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.section className="space-y-4" variants={cardAnim} initial="hidden" animate="show">
      <div ref={registerTutorialTarget('missions-intro')} className="panel p-5">
        <h2 className="text-xl font-extrabold text-cyan-50">🎯 Active Missions</h2>
        <p className="mt-1 text-sm text-cyan-200/85">Resolve missions after countdown to collect XP and coins.</p>
      </div>

      <div ref={registerTutorialTarget('missions-grid')} className="grid gap-3 lg:grid-cols-2">
        {state.activeMissions.length === 0 ? (
          <div className="panel p-5 text-cyan-300">No missions in progress.</div>
        ) : (
          state.activeMissions.map((m) => {
            const left = Math.max(0, Math.floor((m.endTime - now) / 1000));
            const mm = Math.floor(left / 60);
            const ss = String(left % 60).padStart(2, '0');
            const ready = left === 0;
            const totalDuration = (m.endTime - m.startTime) / 1000;
            const progress = Math.max(0, 1 - left / totalDuration) * 100;

            return (
              <motion.div
                key={m.id}
                className="panel p-4"
                animate={{ scale: ready ? [1, 1.05, 1] : 1 }}
                transition={{ duration: 0.5, repeat: ready ? Infinity : 0 }}
              >
                <h3 className="text-lg font-bold text-cyan-100">{m.mission.title}</h3>
                <p className="text-xs text-cyan-300">{m.mission.type} | Required role: {m.mission.requiredRole}</p>
                <p className="text-xs text-cyan-300">🧩 Assigned aircraft: {m.aircraftIds.length}</p>
                
                {/* Mission animation */}
                <div className="mt-3 space-y-2">
                  <div className="flex justify-center text-3xl">
                    <motion.span
                      animate={{ y: ready ? 0 : [0, -20, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                    >
                      ✈️
                    </motion.span>
                  </div>
                  <p className="text-center text-xs text-cyan-200">
                    {ready ? 'Mission complete!' : 'In flight...'}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="mt-3 rounded-full bg-sky-950/50 h-1 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1 }}
                  />
                </div>

                <p className="mt-3 text-sm font-bold text-amber-200">{mm}:{ss}</p>
                <button
                  type="button"
                  onClick={() => resolveMission(m.id)}
                  disabled={!ready}
                  className="mt-3 w-full rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-slate-900 disabled:opacity-40 transition"
                >
                  {ready ? '🎯 Resolve Mission' : 'In Progress'}
                </button>
              </motion.div>
            );
          })
        )}
      </div>

      {state.lastMissionResult ? (
        <div className="panel border-amber-400/50 p-4">
          <h3 className="text-lg font-bold text-amber-100">Mission Report: {state.lastMissionResult.missionName}</h3>
          <p className="mt-1 text-sm text-cyan-200">
            Outcome: {state.lastMissionResult.success ? '✅ Success' : '❌ Failed'}
          </p>
          <p className="text-sm text-cyan-200">Aircraft used: {state.lastMissionResult.aircraftCount}</p>
          <p className="text-sm text-cyan-200">Performance: {state.lastMissionResult.performanceScore}/100</p>
          {state.lastMissionResult.breakdown ? (
            <div className="mt-2 rounded-lg border border-sky-800/70 bg-slate-900/50 p-3 text-xs text-cyan-200">
              <p>🎯 Relevance: {state.lastMissionResult.breakdown.relevance}%</p>
              <p>📈 Stat Fit: {state.lastMissionResult.breakdown.statFit}%</p>
              <p>🛠️ Usage Quality: {state.lastMissionResult.breakdown.usageQuality}%</p>
            </div>
          ) : null}
          <p className="text-sm text-cyan-200">Status: {state.lastMissionResult.reward.status}</p>
          <p className="text-sm text-cyan-200">
            Rewards: +{state.lastMissionResult.reward.xp} XP, +{state.lastMissionResult.reward.coins} Coins
          </p>
          <button
            type="button"
            onClick={clearMissionResult}
            className="mt-3 rounded-lg border border-sky-700 px-3 py-2 text-xs font-bold text-cyan-100"
          >
            Dismiss
          </button>
        </div>
      ) : null}
    </motion.section>
  );
}

function SpotLogTab({ registerTutorialTarget }) {
  const { state, logSpot } = useGame();
  const [form, setForm] = useState({
    aircraftType: '',
    aircraftCategory: 'Passenger',
    location: '',
    altitude: '',
    notes: '',
    photoUrl: '',
  });

  const spotCategories = ['Passenger', 'Cargo', 'Military', 'Helicopter', 'Private Jet'];

  const spottingUnlockTargets = useMemo(() => {
    const lockedByCategory = state.aircraft.reduce((acc, aircraft) => {
      if (!aircraft.unlocked) {
        acc[aircraft.category] = (acc[aircraft.category] || 0) + 1;
      }
      return acc;
    }, {});

    return spotCategories.map((category) => ({
      category,
      seen: state.spottingCategoryCounts?.[category] || 0,
      needed: getSpotUnlockSightingsRequired(category),
      lockedCount: lockedByCategory[category] || 0,
    }));
  }, [state.aircraft, state.spottingCategoryCounts]);

  const submit = (e) => {
    e.preventDefault();
    logSpot(form);
    setForm({
      aircraftType: '',
      aircraftCategory: 'Passenger',
      location: '',
      altitude: '',
      notes: '',
      photoUrl: '',
    });
  };

  return (
    <motion.section className="grid gap-4 xl:grid-cols-2" variants={cardAnim} initial="hidden" animate="show">
      <form ref={registerTutorialTarget('spotlog-form')} onSubmit={submit} className="panel space-y-3 p-5">
        <h2 className="text-xl font-extrabold text-cyan-50">📸 Spot Log</h2>
        <p className="text-sm text-cyan-200/85">Log sightings, earn rewards, and auto-unlock planes by rarity.</p>
        {state.lastSpotUnlock ? (
          <div className="rounded-lg border border-emerald-400/50 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            ✅ New Hangar Unlock: {state.lastSpotUnlock.aircraftName} unlocked via {state.lastSpotUnlock.category} spotting
          </div>
        ) : null}
        <select
          value={form.aircraftCategory}
          onChange={(e) => setForm((cur) => ({ ...cur, aircraftCategory: e.target.value }))}
          className="w-full rounded-lg border border-sky-800/70 bg-slate-900/60 px-3 py-2 text-sm text-cyan-100 outline-none focus:border-cyan-400"
        >
          {spotCategories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {['aircraftType', 'location', 'altitude', 'photoUrl'].map((field) => (
          <input
            key={field}
            required={field === 'aircraftType'}
            value={form[field]}
            onChange={(e) => setForm((cur) => ({ ...cur, [field]: e.target.value }))}
            placeholder={
              field === 'aircraftType'
                ? 'Aircraft model (example: B737, Rafale)'
                : field === 'photoUrl'
                  ? 'Photo URL (optional)'
                  : field
            }
            className="w-full rounded-lg border border-sky-800/70 bg-slate-900/60 px-3 py-2 text-sm text-cyan-100 outline-none focus:border-cyan-400"
          />
        ))}
        <textarea
          value={form.notes}
          onChange={(e) => setForm((cur) => ({ ...cur, notes: e.target.value }))}
          rows={4}
          placeholder="notes"
          className="w-full rounded-lg border border-sky-800/70 bg-slate-900/60 px-3 py-2 text-sm text-cyan-100 outline-none focus:border-cyan-400"
        />
        <button type="submit" className="w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-900">
          📥 Log Sighting
        </button>
        <div className="rounded-lg border border-sky-800/70 bg-slate-900/50 p-3 text-xs text-cyan-200">
          <p>🎖️ Spotting rarity rules</p>
          <p>Military: 1 sighting | Private Jet: 2 | Cargo: 2 | Helicopter: 2 | Passenger: 3</p>
        </div>
      </form>

      <div ref={registerTutorialTarget('spotlog-radar')} className="panel p-5">
        <h3 className="text-lg font-bold text-cyan-100">🛰️ Spotting Unlock Radar</h3>
        <div className="mt-3 space-y-2">
          {spottingUnlockTargets.map((target) => (
            <div key={target.category} className="rounded-lg border border-sky-900/60 bg-slate-900/50 p-2">
              <p className="text-sm font-semibold text-cyan-100">🛫 {target.category}</p>
              <p className="text-xs text-cyan-300">
                Progress {target.seen}/{target.needed} | Locked left: {target.lockedCount}
              </p>
            </div>
          ))}
        </div>

        <h3 className="mt-5 text-lg font-bold text-cyan-100">🗂️ Recent Sightings</h3>
        <div className="mt-3 space-y-3">
          {state.spots.length === 0 ? <p className="text-sm text-cyan-300">No sightings yet.</p> : null}
          {state.spots.slice(0, 8).map((spot) => (
            <div key={spot.id} className="rounded-lg border border-sky-900/60 bg-slate-900/50 p-3">
              <p className="font-bold text-cyan-100">{spot.aircraftType}</p>
              <p className="text-xs text-amber-200">Type: {spot.aircraftCategory || 'Passenger'}</p>
              <p className="text-xs text-cyan-300">{new Date(spot.time).toLocaleString()}</p>
              {spot.location ? <p className="text-xs text-cyan-300">📍 {spot.location}</p> : null}
              {spot.altitude ? <p className="text-xs text-cyan-300">🎯 {spot.altitude} ft</p> : null}
              {spot.notes ? <p className="mt-1 text-xs text-cyan-300">Note: {spot.notes}</p> : null}
              {spot.photoUrl ? (
                <div className="mt-2 rounded-lg overflow-hidden bg-slate-950">
                  <img
                    src={spot.photoUrl}
                    alt={spot.aircraftType}
                    className="max-h-32 w-full object-cover"
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function TriviaTab({ registerTutorialTarget }) {
  const { state, triviaQuestion, answerTrivia } = useGame();
  return (
    <motion.section className="grid gap-4 lg:grid-cols-2" variants={cardAnim} initial="hidden" animate="show">
      <div ref={registerTutorialTarget('trivia-question')} className="panel p-5">
        <h2 className="text-xl font-extrabold text-cyan-50">🧠 Daily Trivia</h2>
        <p className="mt-1 text-sm text-cyan-200/85">Streak: {state.trivia.streak} day(s)</p>
        <p className="mt-4 text-sm text-cyan-300">{triviaQuestion.type}</p>
        <h3 className="mt-1 text-lg font-bold text-cyan-100">{triviaQuestion.question}</h3>
        <div className="mt-4 space-y-2">
          {triviaQuestion.options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={state.trivia.answeredToday}
              onClick={() => answerTrivia(opt)}
              className={`block w-full rounded-lg border px-3 py-2 text-left text-sm text-cyan-100 disabled:opacity-40 ${
                state.lastTriviaResult && opt === state.lastTriviaResult.correct
                  ? 'border-emerald-400 bg-emerald-400/10'
                  : 'border-sky-800/70 bg-slate-900/60'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div ref={registerTutorialTarget('trivia-rewards')} className="panel p-5">
        <h3 className="text-lg font-bold text-cyan-100">🏆 Trivia Rewards</h3>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-cyan-300">
          <li>Correct answer: +5 XP, +5 coins</li>
          <li>3 day streak: bonus XP</li>
          <li>7 day streak: coin bonus</li>
          <li>14 day streak: rare reward milestone</li>
        </ul>
        <p className="mt-4 text-sm text-amber-200">
          {state.trivia.answeredToday ? 'You already answered today.' : 'Answer now to keep your streak alive.'}
        </p>
        {state.lastTriviaResult ? (
          <div className="mt-4 rounded-lg border border-sky-800/70 bg-slate-900/50 p-3 text-sm text-cyan-200">
            <p className={state.lastTriviaResult.isCorrect ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
              {state.lastTriviaResult.isCorrect ? '✅ Correct!' : '❌ Not quite.'}
            </p>
            <p className="mt-1">Your answer: {state.lastTriviaResult.selected}</p>
            <p>Correct answer: {state.lastTriviaResult.correct}</p>
            <p className="mt-1 text-xs text-cyan-300">Question: {state.lastTriviaResult.question}</p>
            <p className="mt-2 text-xs text-amber-200">
              Rewards: +{state.lastTriviaResult.reward.xp} XP, +{state.lastTriviaResult.reward.coins} Coins
            </p>
          </div>
        ) : null}
      </div>
    </motion.section>
  );
}

function ProfileTab({ registerTutorialTarget }) {
  const { state, challengeProgress, claimChallenge } = useGame();
  return (
    <motion.section className="grid gap-4 xl:grid-cols-2" variants={cardAnim} initial="hidden" animate="show">
      <div ref={registerTutorialTarget('profile-stats')} className="panel p-5 xl:col-span-2">
        <h2 className="text-xl font-extrabold text-cyan-50">👨‍✈️ Pilot Profile</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-sky-900/50 p-3">
            <p className="text-xs text-cyan-300">Level</p>
            <p className="text-2xl font-bold text-cyan-100">{state.level}</p>
          </div>
          <div className="rounded-lg bg-sky-900/50 p-3">
            <p className="text-xs text-cyan-300">XP</p>
            <p className="text-sm font-bold text-cyan-100">{state.levelXp}/{state.xpNeeded}</p>
          </div>
          <div className="rounded-lg bg-sky-900/50 p-3">
            <p className="text-xs text-cyan-300">Coins</p>
            <p className="text-2xl font-bold text-amber-300">{state.coins}</p>
          </div>
          <div className="rounded-lg bg-sky-900/50 p-3">
            <p className="text-xs text-cyan-300">Aircraft</p>
            <p className="text-2xl font-bold text-cyan-100">{state.aircraft.filter((a) => a.unlocked).length}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-cyan-300">Missions completed: {state.completedMissions}</p>
      </div>

      <div ref={registerTutorialTarget('profile-daily')} className="panel p-5">
        <h3 className="text-lg font-bold text-cyan-100">📅 Daily Challenges</h3>
        <div className="mt-3 space-y-3 text-sm">
          {challengeProgress.daily.map((c) => (
            <div key={c.id} className="rounded-lg border border-sky-800/70 bg-slate-900/50 p-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-cyan-100">{c.text}</p>
                <span className="rounded-full bg-sky-900/70 px-2 py-1 text-xs text-cyan-200">
                  {c.progress}/{c.target}
                </span>
              </div>
              {c.reward && (
                <p className="mt-1 text-xs text-amber-300">Reward: +{c.reward.xp} XP, +{c.reward.coins} Coins</p>
              )}
              <button
                type="button"
                onClick={() => claimChallenge(c.id, 'daily')}
                disabled={c.progress < c.target || c.claimed}
                className="mt-2 w-full rounded-lg border border-amber-400/50 bg-amber-400/10 px-2 py-1 text-xs font-bold text-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {c.claimed ? 'Claimed' : 'Claim'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div ref={registerTutorialTarget('profile-weekly')} className="panel p-5">
        <h3 className="text-lg font-bold text-cyan-100">🗓️ Weekly Challenges</h3>
        <div className="mt-3 space-y-3 text-sm">
          {challengeProgress.weekly.map((c) => (
            <div key={c.id} className="rounded-lg border border-sky-800/70 bg-slate-900/50 p-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-cyan-100">{c.text}</p>
                <span className="rounded-full bg-sky-900/70 px-2 py-1 text-xs text-cyan-200">
                  {c.progress}/{c.target}
                </span>
              </div>
              {c.reward && (
                <p className="mt-1 text-xs text-amber-300">Reward: +{c.reward.xp} XP, +{c.reward.coins} Coins</p>
              )}
              <button
                type="button"
                onClick={() => claimChallenge(c.id, 'weekly')}
                disabled={c.progress < c.target || c.claimed}
                className="mt-2 w-full rounded-lg border border-amber-400/50 bg-amber-400/10 px-2 py-1 text-xs font-bold text-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {c.claimed ? 'Claimed' : 'Claim'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function AppShell() {
  const { state, completeTutorial } = useGame();
  const [activeTab, setActiveTab] = useState('Home');
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialStyle, setTutorialStyle] = useState({});
  const tutorialRefs = useRef({});

  const tutorialSteps = [
    { tab: 'Home', target: 'home-intro', title: 'Welcome To AeroHunter', text: 'This is your command center: intro, progress, and quick start.' },
    { tab: 'Airport', target: 'airport-board', title: 'Airport Tab', text: 'Choose a mission and select aircraft that best match role and stats.' },
    { tab: 'Missions', target: 'missions-grid', title: 'Missions Tab', text: 'Track active missions and resolve them when timers complete.' },
    { tab: 'Hangar', target: 'hangar-grid', title: 'Hangar Tab', text: 'Buy and manage aircraft using coins and spotting unlocks.' },
    { tab: 'Spot Log', target: 'spotlog-form', title: 'Spot Log Tab', text: 'Log aircraft sightings by type to progress category unlock radar.' },
    { tab: 'Trivia', target: 'trivia-question', title: 'Trivia Tab', text: 'Answer daily trivia to gain streak rewards and extra progression.' },
    { tab: 'Profile', target: 'profile-stats', title: 'Profile Tab', text: 'Monitor your level, completed missions, and challenge rewards.' },
  ];

  const registerTutorialTarget = (key) => (node) => {
    if (node) tutorialRefs.current[key] = node;
  };

  const updateTutorialPosition = () => {
    if (!showTutorial) return;
    const step = tutorialSteps[tutorialStep];
    const target = tutorialRefs.current[step.target];
    if (!target) return;

    target.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const rect = target.getBoundingClientRect();
    const isMobile = window.innerWidth < 640;

    if (isMobile) {
      setTutorialStyle({
        position: 'fixed',
        left: 8,
        right: 8,
        bottom: 8,
        width: 'auto',
        maxHeight: Math.min(180, window.innerHeight - 16),
        zIndex: 50,
      });
      return;
    }

    const panelWidth = Math.min(400, window.innerWidth - 24);
    const panelHeight = 280;

    let top = rect.bottom + 12;
    let left = rect.left;

    if (left + panelWidth > window.innerWidth - 12) left = window.innerWidth - panelWidth - 12;
    if (left < 12) left = 12;

    if (top + panelHeight > window.innerHeight - 12) {
      top = rect.top - panelHeight - 12;
    }
    if (top < 12) top = 12;

    setTutorialStyle({
      position: 'fixed',
      top,
      left,
      width: panelWidth,
      maxHeight: Math.min(280, window.innerHeight - 24),
      zIndex: 50,
    });
  };

  useEffect(() => {
    if (!state.tutorial?.completed) {
      setShowTutorial(true);
      setTutorialStep(0);
      setActiveTab('Home');
    }
  }, [state.tutorial?.completed]);

  useEffect(() => {
    if (!showTutorial) return;
    setActiveTab(tutorialSteps[tutorialStep].tab);
    const raf = requestAnimationFrame(() => updateTutorialPosition());
    window.addEventListener('resize', updateTutorialPosition);
    window.addEventListener('scroll', updateTutorialPosition, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateTutorialPosition);
      window.removeEventListener('scroll', updateTutorialPosition, true);
    };
  }, [showTutorial, tutorialStep]);

  const closeTutorial = () => {
    setShowTutorial(false);
    completeTutorial();
  };

  const goNextTutorial = () => {
    if (tutorialStep >= tutorialSteps.length - 1) {
      closeTutorial();
      return;
    }
    setTutorialStep((cur) => cur + 1);
  };

  const content = {
    Home: <HomeTab openTutorial={() => {
      setShowTutorial(true);
      setTutorialStep(0);
      setActiveTab('Home');
    }} />,
    Airport: <AirportTab registerTutorialTarget={registerTutorialTarget} />,
    Hangar: <HangarTab registerTutorialTarget={registerTutorialTarget} />,
    Missions: <MissionsTab registerTutorialTarget={registerTutorialTarget} />,
    'Spot Log': <SpotLogTab registerTutorialTarget={registerTutorialTarget} />,
    Trivia: <TriviaTab registerTutorialTarget={registerTutorialTarget} />,
    Profile: <ProfileTab registerTutorialTarget={registerTutorialTarget} />,
  };

  return (
    <div className="min-h-screen bg-grid bg-[size:18px_18px]">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {content[activeTab]}
          </motion.div>
        </AnimatePresence>
      </main>
      {showTutorial ? (
        <>
          <div className="fixed inset-0 z-40 pointer-events-none bg-slate-950/25" />
          <div
            style={tutorialStyle}
            className="pointer-events-auto overflow-hidden rounded-xl border border-sky-800/70 bg-slate-900 p-3 shadow-2xl md:rounded-2xl md:p-5"
          >
            <div className="max-h-[inherit] overflow-y-auto pr-1">
              <p className="text-[11px] text-cyan-300 md:text-xs">Tutorial {tutorialStep + 1}/{tutorialSteps.length}</p>
              <h3 className="mt-1 text-base font-black text-cyan-100 md:mt-2 md:text-[1.15rem]">🧭 {tutorialSteps[tutorialStep].title}</h3>
              <p className="mt-1 text-xs text-cyan-200 md:mt-2 md:text-[0.95rem]">{tutorialSteps[tutorialStep].text}</p>
              <p className="mt-1 text-[11px] text-amber-200 md:mt-2 md:text-xs">Current tab: {tutorialSteps[tutorialStep].tab}</p>
              <div className="mt-3 flex gap-2 md:mt-4">
                <button
                  type="button"
                  onClick={() => setTutorialStep((cur) => Math.max(0, cur - 1))}
                  disabled={tutorialStep === 0}
                  className="flex-1 rounded-lg border border-sky-700 px-2 py-1.5 text-xs font-bold text-cyan-100 disabled:opacity-40 md:px-3 md:py-2 md:text-sm"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={goNextTutorial}
                  className="flex-1 rounded-lg bg-amber-400 px-2 py-1.5 text-xs font-black text-slate-900 md:px-3 md:py-2 md:text-sm"
                >
                  {tutorialStep === tutorialSteps.length - 1 ? 'Finish Tour' : 'Next'}
                </button>
              </div>
              <button
                type="button"
                onClick={closeTutorial}
                className="mt-3 w-full rounded-lg border border-sky-700 px-2 py-1.5 text-[11px] font-bold text-cyan-200 md:mt-4 md:px-3 md:py-2 md:text-xs"
              >
                Skip Tutorial
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function AuthScreen() {
  const { signIn, signInAsGuest, signUp, authLoading } = useGame();
  const [mode, setMode] = useState('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signin') await signIn(username, password);
      else await signUp(username, password);
    } catch (err) {
      setError(err?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const guestLogin = async () => {
    setBusy(true);
    setError('');
    try {
      await signInAsGuest();
    } catch (err) {
      setError(err?.message || 'Guest login failed');
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grid bg-[size:18px_18px]">
        <div className="panel p-6 text-cyan-100">Checking login session...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-grid bg-[size:18px_18px] px-4">
      <form onSubmit={submit} className="panel w-full max-w-md space-y-4 p-6">
        <h1 className="text-2xl font-black text-cyan-100">✈️ AeroHunter Account</h1>
        <p className="text-sm text-cyan-300">Use a local username + password, or continue as Guest. Local account is saved on this browser.</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`rounded-lg border px-3 py-2 text-sm font-bold ${
              mode === 'signin' ? 'border-amber-400 bg-amber-400 text-slate-900' : 'border-sky-700 text-cyan-100'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`rounded-lg border px-3 py-2 text-sm font-bold ${
              mode === 'signup' ? 'border-amber-400 bg-amber-400 text-slate-900' : 'border-sky-700 text-cyan-100'
            }`}
          >
            Sign Up
          </button>
        </div>
        <input
          type="text"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          className="w-full rounded-lg border border-sky-800/70 bg-slate-900/60 px-3 py-2 text-sm text-cyan-100"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min 6 chars)"
          className="w-full rounded-lg border border-sky-800/70 bg-slate-900/60 px-3 py-2 text-sm text-cyan-100"
        />
        {error ? <p className="text-xs text-rose-300">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-900 disabled:opacity-50"
        >
          {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>
        <button
          type="button"
          onClick={guestLogin}
          disabled={busy}
          className="w-full rounded-xl border border-sky-700 px-4 py-3 text-sm font-bold text-cyan-100 disabled:opacity-50"
        >
          Continue As Guest (No Password)
        </button>
      </form>
    </div>
  );
}

function RootView() {
  const { firebaseEnabled, authUser, authLoading } = useGame();
  if (!firebaseEnabled) return <AppShell />;
  if (authLoading) return <AuthScreen />;
  if (!authUser) return <AuthScreen />;
  return <AppShell />;
}

export default function App() {
  return (
    <GameProvider>
      <RootView />
    </GameProvider>
  );
}
