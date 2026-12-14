/* ==========================================================================
   DYNAMIC PERISCOPE — Phase 2: Hydroelectric Turbine Environment
   Pure Vanilla JavaScript + HTML5 Canvas (900 x 550)
   ========================================================================== */

// 1. CANVAS INITIALIZATION
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const CANVAS_WIDTH = canvas.width;   // 900
const CANVAS_HEIGHT = canvas.height; // 550

// 2. CENTRALIZED GAME STATE
// Preserved for 5-level progression and future stealth/puzzle mechanics.
const gameState = {
  currentLevel: 1,
  gameStatus: "ready", // e.g., "ready", "playing", "paused", "levelComplete", "gameOver"
  score: 0,
  torque: 50,
  visibility: 100,
  playerHealth: 100,
  checkpointsReached: 0,
  pressure: 24,
  gateStatusMessage: null,
  gateStatusTimer: 0,
  missionObjective: null,
  missionProgress: null,
  missionFeedback: null,
  missionFeedbackTimer: 0,
  missionUnsafe: false,
  campaignCompleted: false
};

const CUTSCENE_DURATIONS = {
  opening: 8.5,
  missionTransition: 4.8,
  bossIntro: 6.5
};

const cutsceneSystem = {
  active: false,
  scene: null,
  level: 1,
  elapsed: 0,
  duration: CUTSCENE_DURATIONS.opening,
  queue: [],
  playedScenes: new Set(),
  storyMessage: "",
  storyMessageType: "info",
  storyMessageTimer: 0
};

const menuSystem = {
  screen: "mainMenu",
  selectedIndex: 0,
  hoveredIndex: -1,
  buttonRects: [],
  animationTime: 0,
  transitionTimer: 0.24,
  campaignStarted: false
};

const audioSystem = {
  context: null,
  masterGain: null,
  ambientNodes: [],
  muted: true,
  available:
    typeof window.AudioContext === "function" ||
    typeof window.webkitAudioContext === "function"
};

const missionPerformance = {
  elapsedSeconds: 0,
  objectivesCompleted: 0,
  checkpointsReached: 0,
  sonarUses: 0,
  sonarEnergyUsed: 0,
  backupPowerSeconds: 0,
  backupEnergyUsed: 0,
  damageTaken: 0,
  lastObservedHealth: 100,
  result: null,
  completedMissions: []
};

const EQUIPMENT_SAVE_KEY = "dynamicPeriscope.playerEquipment.v1";
const EQUIPMENT_UPGRADES = [
  {
    id: "sonarArray",
    name: "HYDROACOUSTIC ARRAY",
    unlockAfterMission: 0,
    costs: [45, 70, 100],
    description: "Extends scan range and reduces advanced-scan energy draw.",
    effects: [
      "RANGE +8% // DEEP/THREAT -2 ENERGY",
      "RANGE +16% // DEEP/THREAT -4 ENERGY",
      "RANGE +24% // DEEP/THREAT -6 ENERGY"
    ]
  },
  {
    id: "echoAnalyzer",
    name: "ECHO ANALYZER",
    unlockAfterMission: 1,
    costs: [50, 75, 105],
    description: "Classifies echoes and improves marker clarity and duration.",
    effects: [
      "CATEGORY ID // MARKERS +0.4s",
      "CLEARER ECHOES // MARKERS +0.8s",
      "HIGH-FIDELITY ID // MARKERS +1.2s"
    ]
  },
  {
    id: "capacitor",
    name: "AUXILIARY CAPACITOR",
    unlockAfterMission: 2,
    costs: [60, 85, 110],
    description: "Expands sonar reserves and improves backup battery capacity.",
    effects: [
      "+20 SONAR / +15 BACKUP // FASTER RECHARGE",
      "+40 SONAR / +30 BACKUP // FASTER RECHARGE",
      "+60 SONAR / +45 BACKUP // FASTER RECHARGE"
    ]
  },
  {
    id: "pressureSuit",
    name: "PRESSURE-SHUNT SUIT",
    unlockAfterMission: 3,
    costs: [55, 80, 110],
    description: "Improves movement efficiency and pressure recovery.",
    effects: [
      "MOVE +5% // PRESSURE RECOVERY +15%",
      "MOVE +10% // PRESSURE RECOVERY +30%",
      "MOVE +15% // PRESSURE RECOVERY +45%"
    ]
  }
];

const equipmentSystem = {
  credits: 0,
  levels: {
    sonarArray: 0,
    echoAnalyzer: 0,
    capacitor: 0,
    pressureSuit: 0
  },
  highestMissionCompleted: 0,
  rewardedMissions: [],
  claimedDiscoveries: [],
  notification: "",
  notificationTimer: 0,
  returnScreen: "mainMenu"
};

// Per-level objectives config (expandable)
const LEVEL_OBJECTIVES = [
  {
    name: "TURBINE CHAMBER",
    objectives: [
      { id: "checkpoint", label: "Reach the first checkpoint", required: 1 },
      { id: "prisms", label: "Align all prism stalks", required: 3 },
      { id: "power", label: "Restore electrical power", required: true },
      { id: "gate", label: "Open the main sluice gate", required: "GATE-02" }
    ]
  },
  {
    name: "COOLANT RELAY",
    objectives: [
      { id: "checkpoint", label: "Reach the second checkpoint", required: 2 },
      { id: "prisms", label: "Align all prism stalks", required: 3 },
      { id: "power", label: "Restore electrical power", required: true },
      { id: "gate", label: "Open the main sluice gate", required: "GATE-02" }
    ]
  },
  {
    name: "INDUCTION CORE",
    objectives: [
      { id: "checkpoint", label: "Reach the third checkpoint", required: 3 },
      { id: "prisms", label: "Align all prism stalks", required: 3 },
      { id: "power", label: "Restore electrical power", required: true },
      { id: "gate", label: "Open the main sluice gate", required: "GATE-02" }
    ]
  },
  {
    name: "PRESSURE VAULT",
    objectives: [
      { id: "checkpoint", label: "Reach all checkpoints", required: 3 },
      { id: "prisms", label: "Align all prism stalks", required: 3 },
      { id: "power", label: "Restore electrical power", required: true },
      { id: "gate", label: "Open the main sluice gate", required: "GATE-02" }
    ]
  },
  {
    name: "COMMAND TURBINE",
    objectives: [
      { id: "checkpoint", label: "Reach all checkpoints", required: 3 },
      { id: "prisms", label: "Align all prism stalks", required: 3 },
      { id: "power", label: "Restore electrical power", required: true },
      { id: "boss", label: "Stabilize the turbine core", required: true },
      { id: "gate", label: "Open the main sluice gate", required: "GATE-02" }
    ]
  }
];
// 2A. PHASE 13: HYDRAULIC GATES
// Each gate blocks/unblocks a corridor, requires safe pressure, and animates open/close
const HYDRAULIC_GATES = [
  {
    id: "GATE-01",
    x: 355, y: 275, w: 18, h: 78, // vertical gate in central corridor
    orientation: "vertical",
    state: "closed", // "closed", "opening", "open", "closing", "locked", "pressureUnsafe"
    anim: 0, // 0 = closed, 1 = open
    pressureMin: 18,
    pressureMax: 60,
    blocksWallIndex: null,
    requiresPower: false,
    statusMsg: "",
    statusLight: 0 // 0=red, 1=yellow, 2=green
  },
  {
    id: "GATE-02",
    x: 515, y: 374, w: 18, h: 78, // vertical gate in lower corridor
    orientation: "vertical",
    state: "closed",
    anim: 0,
    pressureMin: 18,
    pressureMax: 45, // only opens at low pressure
    blocksWallIndex: 7,
    requiresPower: true,
    backupPowerEligible: true,
    statusMsg: "",
    statusLight: 0
  }
];

let gateNearbyIndex = null;
let nearbyPowerNodeIndex = null;
let nearbyInteraction = null;

const POWER_NODE_INTERACT_RADIUS = 44;
const POWER_NODES = [
  { id: "PWR-01", x: 205, y: 275, active: false, pulse: 0, activation: 0 },
  { id: "PWR-02", x: 430, y: 345, active: false, pulse: 0, activation: 0 },
  { id: "PWR-03", x: 470, y: 420, active: false, pulse: 0, activation: 0 }
];

const powerSystem = {
  circuitConnected: false,
  feedbackMessage: null,
  feedbackQueue: [],
  feedbackTimer: 0,
  pulseTime: 0
};

const GENERATOR_INTERACT_RADIUS = 38;
const EMERGENCY_GENERATORS = [
  { id: "GEN-01", x: 145, y: 310, radius: 12, active: false, pulse: 0 },
  { id: "GEN-02", x: 735, y: 230, radius: 12, active: false, pulse: 0 }
];

const emergencyPowerSystem = {
  battery: 100,
  batteryCapacity: 100,
  failureActive: false,
  failureRemaining: 0,
  failureCountdown: 26,
  failureDuration: 8,
  nextFailureDelay: 42,
  backupActive: false,
  backupDrainRate: 9.5,
  generatorDrainReduction: 2,
  batteryRechargeRate: 2.5,
  generatorRechargeRate: 2.5,
  minimumBackupReserve: 12,
  powerRestoredTimer: 0,
  lightingMultiplier: 1,
  pulseTime: 0
};

const TURBINE_CORE_BOSS = {
  x: 450,
  y: 242,
  radius: 48,
  rotorRadius: 62,
  stageOneDuration: 12,
  stageTwoDuration: 16,
  shockwaveSpeed: 250,
  shockwaveMaxRadius: 530
};

const bossChallenge = {
  active: false,
  stage: 0,
  stageTimer: 0,
  stability: 100,
  mechanismAngle: 0,
  pulseTime: 0,
  shockwavePhase: "idle",
  shockwaveTimer: 0,
  shockwaveCount: 0,
  shockwaveSpeed: TURBINE_CORE_BOSS.shockwaveSpeed,
  shockwaveRadius: 0,
  shockwaveHit: false,
  message: "",
  messageTimer: 0,
  exitBlockedTimer: 0,
  victory: false
};


const TOTAL_LEVELS = 5;

// Playable boundary inside top HUD (42px) and bottom status bar (42px)
const PLAY_BOUNDS = {
  left: 20,
  right: CANVAS_WIDTH - 20,
  top: 54,
  bottom: CANVAS_HEIGHT - 54
};

// Player character (futuristic underwater explorer)
const player = {
  x: 88,
  y: 280,
  radius: 15,     // collision radius for corridor navigation
  speed: 225,     // pixels per second
  facing: 1,      // 1 = facing right, -1 = facing left
  isMoving: false,
  strideTime: 0,
  damageCooldown: 0,
  hitFlashTimer: 0
};

// Starting pad marker near the turbine chamber entrance
const START_PAD = { x: 88, y: 280, radius: 24 };

const NAVIGATION_MAP_CONFIG = {
  cellSize: 24,
  revealRadius: 118,
  panel: {
    x: CANVAS_WIDTH - 142,
    y: CANVAS_HEIGHT - 210,
    width: 130,
    height: 100
  }
};

const navigationMap = {
  visible: true,
  columns: Math.ceil(CANVAS_WIDTH / NAVIGATION_MAP_CONFIG.cellSize),
  rows: Math.ceil(CANVAS_HEIGHT / NAVIGATION_MAP_CONFIG.cellSize),
  exploredCells: new Uint8Array(
    Math.ceil(CANVAS_WIDTH / NAVIGATION_MAP_CONFIG.cellSize) *
    Math.ceil(CANVAS_HEIGHT / NAVIGATION_MAP_CONFIG.cellSize)
  ),
  renderX: player.x,
  renderY: player.y,
  heading: 0,
  objectiveId: null,
  objectivePulse: 0,
  pulseTime: 0
};

// Rotating periscope spotlight & restricted visibility state (Phase 5)
const spotlight = {
  x: CANVAS_WIDTH / 2,
  y: CANVAS_HEIGHT / 2,
  angle: 0,                  // current sweep angle in radians
  speed: 0.65,               // radians per second
  halfAngle: Math.PI / 7,    // ~25.7 deg half-width (~51.4 deg total cone)
  softEdge: 0.08,            // penumbra transition width in radians
  range: 540,                // reaches every corner from center
  inBeam: false,
  currentVisibility: gameState.visibility
};

// Patrolling robotic security sentries (Phase 6)
const SENTRY_STATE_VISUALS = {
  patrol: {
    label: "PATROL",
    color: "#72dfff",
    zoneFill: "rgba(72, 191, 255, 0.035)",
    zoneStroke: "rgba(100, 211, 255, 0.34)"
  },
  suspicious: {
    label: "SUSPICIOUS",
    color: "#ffca65",
    zoneFill: "rgba(255, 190, 72, 0.07)",
    zoneStroke: "rgba(255, 202, 101, 0.62)"
  },
  alert: {
    label: "ALERT",
    color: "#ff596d",
    zoneFill: "rgba(255, 62, 82, 0.1)",
    zoneStroke: "rgba(255, 85, 104, 0.8)"
  },
  search: {
    label: "SEARCH",
    color: "#c29aff",
    zoneFill: "rgba(164, 120, 255, 0.065)",
    zoneStroke: "rgba(194, 154, 255, 0.62)"
  },
  return: {
    label: "RETURN",
    color: "#83ffd2",
    zoneFill: "rgba(90, 255, 195, 0.04)",
    zoneStroke: "rgba(131, 255, 210, 0.46)"
  }
};

const SECURITY_CONFIG = {
  suspiciousThreshold: 0.18,
  alertThreshold: 0.92,
  alertMemory: 2.2,
  suspicionDuration: 3.8,
  searchDuration: 4.5,
  sharedAlertRange: 430
};

const securitySystem = {
  warningMessage: ""
};

const SENTRIES = [
  {
    id: "SENTRY-01",
    x: 305,
    y: 204,
    startX: 305,
    startY: 204,
    endX: 522,
    endY: 204,
    radius: 15,
    detectionRadius: 72,
    speed: 88,
    baseSpeed: 88,
    direction: 1,
    initialDirection: 1,
    progress: 0,
    initialProgress: 0,
    angle: 0,
    playerDetected: false,
    state: "patrol",
    awareness: 0,
    stateTimer: 0,
    alertTimer: 0,
    searchTimer: 0,
    lastKnownPlayerX: 305,
    lastKnownPlayerY: 204,
    patrolAnchorProgress: 0,
    investigateProgress: 0,
    coordinationTimer: 0,
    sharedAlertPending: false,
    sharedTargetX: 0,
    sharedTargetY: 0,
    alertIsShared: false,
    sonarSignalCooldown: 0
  },
  {
    id: "SENTRY-02",
    x: 805,
    y: 455,
    startX: 805,
    startY: 215,
    endX: 805,
    endY: 455,
    radius: 15,
    detectionRadius: 72,
    speed: 96,
    baseSpeed: 96,
    direction: -1,
    initialDirection: -1,
    progress: 240,
    initialProgress: 240,
    angle: -Math.PI / 2,
    playerDetected: false,
    state: "patrol",
    awareness: 0,
    stateTimer: 0,
    alertTimer: 0,
    searchTimer: 0,
    lastKnownPlayerX: 805,
    lastKnownPlayerY: 455,
    patrolAnchorProgress: 240,
    investigateProgress: 240,
    coordinationTimer: 0,
    sharedAlertPending: false,
    sharedTargetX: 0,
    sharedTargetY: 0,
    alertIsShared: false,
    sonarSignalCooldown: 0
  }
];

let sentryAlertActive = false;

// Prism rotation & energy beam puzzle system (Phase 7)
// Directions: 0 = Right (+x), 1 = Down (+y), 2 = Left (-x), 3 = Up (-y)
const DIR_VECTORS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 }
];

const PRISM_INTERACT_RADIUS = 54;

const ENERGY_EMITTER = {
  x: 280,
  y: 84,
  dir: 1, // Fires downward toward P1
  radius: 14
};

const PRISMS = [
  { id: "P1", x: 280, y: 275, radius: 14, orientation: 1, targetOrientation: 0, rotationAngle: Math.PI / 2, rotationTarget: Math.PI / 2, rotationTimer: 1 },
  { id: "P2", x: 590, y: 275, radius: 14, orientation: 1, targetOrientation: 1, rotationAngle: Math.PI / 2, rotationTarget: Math.PI / 2, rotationTimer: 1 },
  { id: "P3", x: 590, y: 464, radius: 14, orientation: 2, targetOrientation: 0, rotationAngle: Math.PI, rotationTarget: Math.PI, rotationTimer: 1 }
];

const SAFE_CORRIDOR_SEGMENTS = [
  { x1: 280, y1: 101, x2: 280, y2: 258, requiredAlignments: 1 },
  { x1: 298, y1: 275, x2: 572, y2: 275, requiredAlignments: 2 },
  { x1: 590, y1: 293, x2: 590, y2: 446, requiredAlignments: 3 },
  { x1: 608, y1: 464, x2: 717, y2: 464, requiredAlignments: 3 }
];

const CHECKPOINTS = [
  { id: "CP-01", x: 330, y: 275, radius: 22 },
  { id: "CP-02", x: 590, y: 414, radius: 22 },
  { id: "CP-03", x: 790, y: 464, radius: 22 }
];

let checkpointFeedbackTimer = 0;

const SONAR_CONFIG = {
  range: 320,
  waveDuration: 1.2,
  energyRechargeRate: 10,
  detectionDuration: 2.5,
  pathwayRevealDuration: 5
};

const SONAR_MODES = {
  standard: { label: "STANDARD", energyCost: 20, cooldown: 3, range: 300 },
  deep: { label: "DEEP", energyCost: 40, cooldown: 6, range: 320 },
  threat: { label: "THREAT", energyCost: 30, cooldown: 4, range: 320 }
};

const SONAR_HIDDEN_OBJECTS = [
  { id: "HIDDEN-BYPASS", label: "SEALED COOLANT BYPASS", x: 150, y: 268, radius: 12 },
  { id: "HIDDEN-CACHE", label: "MAINTENANCE CACHE", x: 650, y: 435, radius: 12 }
];

const SONAR_PATHWAYS = [
  {
    id: "NAV-01",
    label: "NORTH SERVICE BYPASS",
    points: [
      { x: 110, y: 280 },
      { x: 150, y: 280 },
      { x: 150, y: 268 },
      { x: 270, y: 268 },
      { x: 330, y: 275 }
    ]
  },
  {
    id: "NAV-02",
    label: "LOWER SERVICE ROUTE",
    points: [
      { x: 590, y: 275 },
      { x: 590, y: 345 },
      { x: 590, y: 414 },
      { x: 650, y: 435 },
      { x: 735, y: 464 },
      { x: 790, y: 464 }
    ]
  }
];

const sonarSystem = {
  energy: 100,
  cooldownRemaining: 0,
  mode: "standard",
  waves: [],
  detections: [],
  revealedPathways: [],
  discoveredObjects: new Set(),
  detectionCount: 0,
  feedbackTimer: 0,
  statusMessage: "",
  statusTimer: 0
};

const PRESSURE_ZONES = [
  { id: "TURBINE A PRESSURE FRONT", x: 265, y: 178, w: 84, h: 82, pressure: 78 },
  { id: "CROSSFLOW PRESSURE CHANNEL", x: 548, y: 230, w: 82, h: 148, pressure: 92 },
  { id: "DISCHARGE PRESSURE FRONT", x: 610, y: 405, w: 140, h: 38, pressure: 72 }
];

const PRESSURE_SAFE_ZONES = [
  { x: START_PAD.x, y: START_PAD.y, radius: 42 },
  ...CHECKPOINTS.map(({ x, y }) => ({ x, y, radius: 34 })),
  { x: 735, y: 464, radius: 38 }
];

const pressureSystem = {
  currentPressure: gameState.pressure,
  targetPressure: gameState.pressure,
  warningThreshold: 70,
  riseRate: 34,
  recoveryRate: 27,
  movementResistance: 0,
  activeZone: null,
  pulseTime: 0
};

const ENERGY_RECEIVER = {
  x: 735,
  y: 464,
  radius: 17,
  active: false,
  glowLevel: 0
};

const EXIT_GATE = {
  x: 846,
  y: 456,
  radius: 22,
  active: false,
  pulse: 0
};

const puzzleState = {
  solved: false,
  scoreAwarded: false,
  nearbyPrism: null,
  beamSegments: [],
  beamImpact: null,
  alignedPrisms: 0,
  alignmentComplete: false,
  safeCorridorActive: false,
  activationFeedback: 0
};

// Five-level campaign progression (Phase 9)
const LEVEL_CONFIGS = [
  { name: "TURBINE CHAMBER", sentrySpeed: 1, detection: 72, surgeBase: 50, surgePeak: 95 },
  { name: "COOLANT RELAY", sentrySpeed: 1.12, detection: 76, surgeBase: 52, surgePeak: 96 },
  { name: "INDUCTION CORE", sentrySpeed: 1.24, detection: 80, surgeBase: 54, surgePeak: 97 },
  { name: "PRESSURE VAULT", sentrySpeed: 1.36, detection: 84, surgeBase: 56, surgePeak: 98 },
  { name: "COMMAND TURBINE", sentrySpeed: 1.48, detection: 88, surgeBase: 58, surgePeak: 99 }
];

// Backspin torque & periodic turbine surge system (Phase 8)
const torqueSystem = {
  baseTorque: 50,
  peakTorque: 95,
  currentTorque: gameState.torque,
  phase: "normal",       // "normal" | "warning" | "surge" | "recovering"
  phaseTimer: 6.5,       // countdown in seconds for current phase
  normalDuration: 7.5,
  warningDuration: 2.4,
  surgeDuration: 3.6,
  pulsePhase: 0,
  spinMultiplier: 1      // 1 = forward, negative = backspin during surge
};

// 3. FACILITY ENVIRONMENT DATA (Single-Screen 900x550 Layout)
const TURBINES = [
  { x: 205, y: 195, radius: 56, speed: 0.95, direction: 1, spinAngle: 0, label: "TURBINE A-01" },
  { x: 695, y: 345, radius: 56, speed: 1.15, direction: -1, spinAngle: 0, label: "TURBINE B-02" }
];

const CURRENT_ZONES = [
  {
    id: "FLOW-H1",
    label: "HORIZONTAL FLOW",
    pattern: "horizontal",
    x: 262,
    y: 212,
    w: 82,
    h: 40,
    direction: 1,
    intensity: 0.42,
    speed: 1,
    turbineIndex: 0,
    turbineInfluence: 0.35
  },
  {
    id: "FLOW-V1",
    label: "VERTICAL FLOW",
    pattern: "vertical",
    x: 552,
    y: 307,
    w: 56,
    h: 82,
    direction: 1,
    intensity: 0.55,
    speed: 1.15,
    turbineIndex: 1,
    turbineInfluence: 0.25
  },
  {
    id: "FLOW-R1",
    label: "ROTATING FLOW",
    pattern: "rotating",
    x: 695,
    y: 345,
    radius: 84,
    intensity: 0.45,
    speed: 0.85,
    turbineIndex: 1,
    turbineInfluence: 0.45
  }
];

const CURRENT_SAFE_ZONES = [
  { id: "STARTING BERTH", x: START_PAD.x, y: START_PAD.y, radius: 44 },
  ...CHECKPOINTS.map((checkpoint) => ({
    id: checkpoint.id,
    x: checkpoint.x,
    y: checkpoint.y,
    radius: 38
  }))
];

const currentSystem = {
  flowTime: 0,
  activeZone: null,
  safeZone: null,
  vectorX: 0,
  vectorY: 0,
  intensity: 0,
  directionLabel: "CALM"
};

const INTERFERENCE_ZONES = [
  {
    id: "EMI-01",
    label: "SENTRY RELAY",
    x: 420,
    y: 204,
    radius: 70,
    intensity: 0.46,
    sentryRange: 150
  },
  {
    id: "EMI-02",
    label: "POWER JUNCTION",
    x: 430,
    y: 345,
    radius: 40,
    intensity: 0.68,
    sentryRange: 140
  },
  {
    id: "EMI-03",
    label: "INDUCTION COIL",
    x: 476,
    y: 420,
    radius: 40,
    intensity: 0.88,
    sentryRange: 110
  }
];

const interferenceSystem = {
  activeZone: null,
  recoveryZone: null,
  intensity: 0,
  elapsed: 0,
  disruptedSentries: new Set()
};

const PRESSURE_CHAMBERS = [
  { x: 48, y: 376, w: 94, h: 120, label: "PC-01", phase: 0.4 },
  { x: 758, y: 54, w: 94, h: 120, label: "PC-02", phase: 2.1 }
];

const ELECTRICAL_COILS = [
  { x: 390, y: 58, w: 34, h: 72, phase: 0.0 },
  { x: 476, y: 420, w: 34, h: 72, phase: 1.7 }
];

const METAL_PLATFORMS = [
  { x: 365, y: 236, w: 170, h: 78 },
  { x: 145, y: 58, w: 120, h: 48 },
  { x: 635, y: 438, w: 120, h: 52 }
];

// Solid obstacles & bulkheads forming navigable stealth corridors
const CORRIDOR_WALLS = [
  // Left & Right Turbine Armored Housings
  { x: 149, y: 139, w: 112, h: 112, style: "housing" },
  { x: 639, y: 289, w: 112, h: 112, style: "housing" },
  // Anchored Pressure Chambers
  { x: 48, y: 376, w: 94, h: 120, style: "chamber" },
  { x: 758, y: 54, w: 94, h: 120, style: "chamber" },
  // Electrical Inductor Coils
  { x: 390, y: 58, w: 34, h: 72, style: "coil" },
  { x: 476, y: 420, w: 34, h: 72, style: "coil" },
  // Bulkhead Dividers & Cover Pillars
  { x: 355, y: 54, w: 30, h: 122, style: "bulkhead" },
  { x: 515, y: 374, w: 30, h: 122, style: "bulkhead" },
  { x: 294, y: 326, w: 44, h: 86, style: "pillar" },
  { x: 562, y: 138, w: 44, h: 86, style: "pillar" }
];

const PIPE_NETWORKS = [
  // Upper coolant conduit feeding left turbine and right chamber
  {
    radius: 9,
    points: [
      { x: 20, y: 78 },
      { x: 175, y: 78 },
      { x: 175, y: 142 }
    ]
  },
  {
    radius: 8,
    points: [
      { x: 385, y: 86 },
      { x: 695, y: 86 },
      { x: 695, y: 288 }
    ]
  },
  // Lower discharge conduit linking lower pressure chamber and right turbine
  {
    radius: 9,
    points: [
      { x: 142, y: 454 },
      { x: 472, y: 454 },
      { x: 472, y: 484 },
      { x: 695, y: 484 },
      { x: 695, y: 400 }
    ]
  },
  // Vertical power-coolant riser on left bulkhead
  {
    radius: 7,
    points: [
      { x: 72, y: 54 },
      { x: 72, y: 376 }
    ]
  }
];

const WARNING_LIGHTS = [
  { x: 149, y: 139, color: "#ff4d4d", phase: 0.0 },
  { x: 261, y: 251, color: "#ffb833", phase: 1.4 },
  { x: 639, y: 289, color: "#ffb833", phase: 0.8 },
  { x: 751, y: 401, color: "#ff4d4d", phase: 2.3 },
  { x: 370, y: 172, color: "#00e5ff", phase: 0.5 },
  { x: 530, y: 378, color: "#00e5ff", phase: 1.9 }
];

const INDICATOR_PANELS = [
  { x: 360, y: 66, w: 20, h: 48, phase: 0.2 },
  { x: 520, y: 432, w: 20, h: 48, phase: 1.5 },
  { x: 300, y: 342, w: 32, h: 20, phase: 2.4 },
  { x: 568, y: 184, w: 32, h: 20, phase: 0.9 }
];

const ENVIRONMENT_MOODS = [
  { top: "#041a31", middle: "#031225", deep: "#020a16", rays: "0, 229, 255" },
  { top: "#062039", middle: "#041426", deep: "#020a17", rays: "73, 203, 255" },
  { top: "#101d3a", middle: "#081427", deep: "#030a18", rays: "90, 167, 255" },
  { top: "#10243b", middle: "#071728", deep: "#020b17", rays: "72, 214, 218" },
  { top: "#101b35", middle: "#091326", deep: "#020914", rays: "103, 207, 255" }
];

function getEnvironmentMood() {
  return ENVIRONMENT_MOODS[gameState.currentLevel - 1] || ENVIRONMENT_MOODS[0];
}

function getFacilityLightLevel() {
  let lightLevel = 1 / emergencyPowerSystem.lightingMultiplier;
  if (emergencyPowerSystem.failureActive && !emergencyPowerSystem.backupActive) {
    lightLevel *= 0.35;
  }
  return Math.max(0.18, Math.min(1.1, lightLevel));
}

// A fixed-size pool keeps ambient animation allocation-free after initialization.
const waterParticles = Array.from({ length: 42 }, (_, index) => {
  const kind = index % 11 === 0 ? "debris" : index % 4 === 0 ? "bubble" : "mote";
  return {
    x: (index * 67) % CANVAS_WIDTH,
    y: 50 + ((index * 43) % (CANVAS_HEIGHT - 100)),
    radius: kind === "bubble" ? 2 + (index % 3) * 0.7 : 1.1 + (index % 3) * 0.55,
    speedY: kind === "bubble" ? 12 + (index % 4) * 5 : kind === "debris" ? 5 + (index % 3) * 2 : 10 + (index % 5) * 5,
    driftAmp: 6 + (index % 4) * 3,
    driftFreq: 0.8 + (index % 3) * 0.4,
    driftSpeedX: ((index % 5) - 2) * 1.8,
    depth: 0.4 + (index % 4) * 0.16,
    phase: index * 0.7,
    isCyanMote: index % 3 === 0,
    kind,
    alpha: 0.16 + (index % 4) * 0.08
  };
});

let ambientTime = 0;

// 4. KEYBOARD INPUT HANDLING (Arrow Keys + WASD)
// Centralized keys object tracking pressed state for all movement & interaction keys
const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  w: false,
  a: false,
  s: false,
  d: false,
  eHeld: false
};

const CODE_TO_KEY = {
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  KeyW: "w",
  KeyA: "a",
  KeyS: "s",
  KeyD: "d"
};

function clearKeys() {
  for (const key in keys) {
    keys[key] = false;
  }
}

function resolveMovementKey(event) {
  if (CODE_TO_KEY[event.code]) {
    return CODE_TO_KEY[event.code];
  }
  const normalized = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  return Object.prototype.hasOwnProperty.call(keys, normalized) ? normalized : null;
}

function isInsideCurrentZone(zone, x, y) {
  if (zone.pattern === "rotating") {
    return Math.hypot(x - zone.x, y - zone.y) <= zone.radius;
  }
  return x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h;
}

function getCurrentFlowVector(zone, x, y) {
  if (zone.pattern === "horizontal") {
    return {
      x: zone.direction,
      y: 0,
      label: zone.direction > 0 ? "EAST" : "WEST"
    };
  }
  if (zone.pattern === "vertical") {
    return {
      x: 0,
      y: zone.direction,
      label: zone.direction > 0 ? "SOUTH" : "NORTH"
    };
  }

  const turbine = TURBINES[zone.turbineIndex];
  const rotationDirection = turbine.direction * Math.sign(torqueSystem.spinMultiplier || 1);
  const offsetX = x - zone.x;
  const offsetY = y - zone.y;
  const angle = Math.atan2(offsetY, offsetX) + rotationDirection * Math.PI / 2;
  return {
    x: Math.cos(angle),
    y: Math.sin(angle),
    label: rotationDirection > 0 ? "ROTATING CLOCKWISE" : "ROTATING COUNTER-CLOCKWISE"
  };
}

function getCurrentZoneStrength(zone) {
  const turbine = TURBINES[zone.turbineIndex];
  const surgeIntensity = Math.max(
    0,
    (torqueSystem.currentTorque - torqueSystem.baseTorque) /
      (torqueSystem.peakTorque - torqueSystem.baseTorque)
  );
  const turbineActivity = turbine
    ? Math.abs(torqueSystem.spinMultiplier) * (0.25 + surgeIntensity * 0.75)
    : 0;
  const turbineBoost = (zone.turbineInfluence || 0) * turbineActivity;
  return Math.min(1, zone.intensity * (1 + turbineBoost) * (1 - pressureSystem.movementResistance));
}

function updateCurrentSystem(deltaTime) {
  currentSystem.flowTime += deltaTime;
  currentSystem.safeZone = CURRENT_SAFE_ZONES.find(
    (zone) => Math.hypot(player.x - zone.x, player.y - zone.y) <= zone.radius
  ) || null;

  if (currentSystem.safeZone) {
    currentSystem.activeZone = null;
    currentSystem.vectorX = 0;
    currentSystem.vectorY = 0;
    currentSystem.intensity = 0;
    currentSystem.directionLabel = "CALM";
    return;
  }

  currentSystem.activeZone = CURRENT_ZONES.find(
    (zone) => isInsideCurrentZone(zone, player.x, player.y)
  ) || null;
  if (!currentSystem.activeZone) {
    currentSystem.vectorX = 0;
    currentSystem.vectorY = 0;
    currentSystem.intensity = 0;
    currentSystem.directionLabel = "CALM";
    return;
  }

  const flow = getCurrentFlowVector(currentSystem.activeZone, player.x, player.y);
  currentSystem.vectorX = flow.x;
  currentSystem.vectorY = flow.y;
  currentSystem.directionLabel = flow.label;
  currentSystem.intensity = getCurrentZoneStrength(currentSystem.activeZone);
}

function updateInterference(deltaTime) {
  interferenceSystem.elapsed += deltaTime;
  const previousZone = interferenceSystem.activeZone;
  let activeZone = null;
  for (const zone of INTERFERENCE_ZONES) {
    if (
      Math.hypot(player.x - zone.x, player.y - zone.y) <= zone.radius &&
      (!activeZone || zone.intensity > activeZone.intensity)
    ) {
      activeZone = zone;
    }
  }

  interferenceSystem.activeZone = activeZone;
  if (activeZone) {
    interferenceSystem.recoveryZone = activeZone;
  } else if (previousZone) {
    interferenceSystem.recoveryZone = previousZone;
  }

  const targetIntensity = activeZone ? activeZone.intensity : 0;
  const responseRate = activeZone ? 4.5 : 1.6;
  interferenceSystem.intensity +=
    (targetIntensity - interferenceSystem.intensity) * Math.min(1, deltaTime * responseRate);

  if (!activeZone && interferenceSystem.intensity < 0.01) {
    interferenceSystem.intensity = 0;
    interferenceSystem.recoveryZone = null;
  }

  interferenceSystem.disruptedSentries.clear();
  const effectZone = activeZone || interferenceSystem.recoveryZone;
  if (effectZone && interferenceSystem.intensity > 0.04) {
    for (const sentry of SENTRIES) {
      if (
        Math.hypot(player.x - sentry.x, player.y - sentry.y) <= effectZone.sentryRange
      ) {
        interferenceSystem.disruptedSentries.add(sentry.id);
      }
    }
  }
}

function getSonarModeConfig() {
  const modeConfig = SONAR_MODES[sonarSystem.mode] || SONAR_MODES.standard;
  const arrayLevel = getEquipmentLevel("sonarArray");
  return {
    ...modeConfig,
    range: Math.round(modeConfig.range * (1 + arrayLevel * 0.08)),
    energyCost: modeConfig.energyCost > SONAR_MODES.standard.energyCost
      ? Math.max(12, modeConfig.energyCost - arrayLevel * 2)
      : modeConfig.energyCost
  };
}

function getEquipmentLevel(id) {
  const level = equipmentSystem.levels[id];
  return Number.isInteger(level) ? level : 0;
}

function setEquipmentNotification(message, duration = 4) {
  equipmentSystem.notification = message;
  equipmentSystem.notificationTimer = duration;
}

function getSonarEnergyCapacity() {
  return 100 + getEquipmentLevel("capacitor") * 20;
}

function getSonarEnergyRechargeRate() {
  return SONAR_CONFIG.energyRechargeRate + getEquipmentLevel("capacitor") * 0.6;
}

function getBackupBatteryCapacity() {
  return emergencyPowerSystem.batteryCapacity + getEquipmentLevel("capacitor") * 15;
}

function getSonarDetectionDuration() {
  return SONAR_CONFIG.detectionDuration + getEquipmentLevel("echoAnalyzer") * 0.4;
}

function getSonarIdentificationLabel(target) {
  const label = target.entity.label || target.id;
  if (getEquipmentLevel("echoAnalyzer") === 0) return label;

  const categories = {
    boss: "BOSS",
    checkpoint: "NAV",
    current: "CURRENT",
    gate: "BARRIER",
    generator: "POWER",
    hidden: "CACHE",
    objective: "MISSION",
    obstacle: "STRUCTURE",
    sentry: "SECURITY",
    "security hazard": "HAZARD",
    turbine: "MECHANICAL"
  };
  return `${categories[target.type] || "STRUCTURE"} // ${label}`;
}

function saveEquipmentProgression() {
  const saveData = {
    version: 1,
    credits: equipmentSystem.credits,
    levels: equipmentSystem.levels,
    highestMissionCompleted: equipmentSystem.highestMissionCompleted,
    rewardedMissions: equipmentSystem.rewardedMissions,
    claimedDiscoveries: equipmentSystem.claimedDiscoveries
  };
  try {
    window.localStorage.setItem(EQUIPMENT_SAVE_KEY, JSON.stringify(saveData));
    return true;
  } catch (error) {
    setEquipmentNotification("SAVE FAILED // PROGRESSION NOT PERSISTED");
    return false;
  }
}

function loadEquipmentProgression() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(EQUIPMENT_SAVE_KEY);
  } catch (error) {
    setEquipmentNotification("SAVE UNAVAILABLE // PROGRESSION IS TEMPORARY");
    return;
  }
  if (!serialized) return;

  let savedData;
  try {
    savedData = JSON.parse(serialized);
  } catch (error) {
    setEquipmentNotification("SAVE DATA INVALID // DEFAULT GEAR LOADED");
    return;
  }

  if (!savedData || typeof savedData !== "object" || savedData.version !== 1) {
    setEquipmentNotification("SAVE DATA INVALID // DEFAULT GEAR LOADED");
    return;
  }

  let invalidValues = false;
  const credits = Number.isSafeInteger(savedData.credits) && savedData.credits >= 0
    ? savedData.credits
    : 0;
  if (credits !== savedData.credits) invalidValues = true;

  const levels = {};
  for (const upgrade of EQUIPMENT_UPGRADES) {
    const level = savedData.levels && savedData.levels[upgrade.id];
    if (Number.isInteger(level) && level >= 0 && level <= upgrade.costs.length) {
      levels[upgrade.id] = level;
    } else {
      levels[upgrade.id] = 0;
      invalidValues = true;
    }
  }

  const highestMissionCompleted = Number.isInteger(savedData.highestMissionCompleted) &&
      savedData.highestMissionCompleted >= 0 &&
      savedData.highestMissionCompleted <= TOTAL_LEVELS
    ? savedData.highestMissionCompleted
    : 0;
  if (highestMissionCompleted !== savedData.highestMissionCompleted) invalidValues = true;

  const rewardedMissions = Array.isArray(savedData.rewardedMissions)
    ? Array.from(new Set(savedData.rewardedMissions.filter(
        (level) => Number.isInteger(level) && level >= 1 && level <= TOTAL_LEVELS
      )))
    : [];
  const claimedDiscoveries = Array.isArray(savedData.claimedDiscoveries)
    ? Array.from(new Set(savedData.claimedDiscoveries.filter(
        (id) => SONAR_HIDDEN_OBJECTS.some((object) => object.id === id)
      )))
    : [];
  if (
    !Array.isArray(savedData.rewardedMissions) ||
    !Array.isArray(savedData.claimedDiscoveries) ||
    rewardedMissions.length !== savedData.rewardedMissions.length ||
    claimedDiscoveries.length !== savedData.claimedDiscoveries.length
  ) {
    invalidValues = true;
  }

  equipmentSystem.credits = credits;
  equipmentSystem.levels = levels;
  equipmentSystem.highestMissionCompleted = highestMissionCompleted;
  equipmentSystem.rewardedMissions = rewardedMissions;
  equipmentSystem.claimedDiscoveries = claimedDiscoveries;
  for (const id of claimedDiscoveries) sonarSystem.discoveredObjects.add(id);
  sonarSystem.energy = getSonarEnergyCapacity();
  emergencyPowerSystem.battery = getBackupBatteryCapacity();
  if (invalidValues) {
    setEquipmentNotification("SAVE DATA PARTIAL // INVALID VALUES RESET");
  }
}

function awardOptionalDiscoveryCredits(objectId) {
  if (
    equipmentSystem.claimedDiscoveries.includes(objectId) ||
    !SONAR_HIDDEN_OBJECTS.some((object) => object.id === objectId)
  ) {
    return 0;
  }

  const reward = 20;
  equipmentSystem.claimedDiscoveries.push(objectId);
  equipmentSystem.credits += reward;
  setEquipmentNotification(`OPTIONAL DISCOVERY // +${reward} CREDITS`);
  if (!saveEquipmentProgression()) {
    setEquipmentNotification("SAVE FAILED // DISCOVERY CREDITS TEMPORARY");
  }
  return reward;
}

function awardMissionCompletionCredits(record) {
  const previousHighestMission = equipmentSystem.highestMissionCompleted;
  equipmentSystem.highestMissionCompleted = Math.max(
    equipmentSystem.highestMissionCompleted,
    record.level
  );
  record.creditsEarned = 0;

  if (!equipmentSystem.rewardedMissions.includes(record.level)) {
    record.creditsEarned =
      45 +
      Math.round(record.ratingPoints * 0.45) +
      record.objectivesCompleted * 6;
    equipmentSystem.credits += record.creditsEarned;
    equipmentSystem.rewardedMissions.push(record.level);
  }

  const newEquipmentAvailable = EQUIPMENT_UPGRADES.some(
    (upgrade) =>
      upgrade.unlockAfterMission > previousHighestMission &&
      upgrade.unlockAfterMission <= equipmentSystem.highestMissionCompleted
  );
  record.newEquipmentAvailable = newEquipmentAvailable;
  const rewardMessage = record.creditsEarned > 0
    ? `MISSION CLEAR // +${record.creditsEarned} CREDITS`
    : "MISSION REPLAY // NO REPEAT CREDIT";
  setEquipmentNotification(
    newEquipmentAvailable ? `${rewardMessage} // NEW GEAR AVAILABLE` : rewardMessage,
    6
  );
  if (!saveEquipmentProgression()) {
    setEquipmentNotification("SAVE FAILED // MISSION REWARDS TEMPORARY", 6);
  }
}

function setSonarStatus(message, duration = 2.5) {
  sonarSystem.statusMessage = message;
  sonarSystem.statusTimer = duration;
}

function cycleSonarMode() {
  const modes = Object.keys(SONAR_MODES);
  const currentIndex = modes.indexOf(sonarSystem.mode);
  sonarSystem.mode = modes[(currentIndex + 1) % modes.length];
  setSonarStatus(`${getSonarModeConfig().label} SCAN SELECTED`);
  playGameSound("select");
}

function activateSonar() {
  const modeConfig = getSonarModeConfig();
  if (
    gameState.gameStatus === "gameOver" ||
    gameState.gameStatus === "levelComplete" ||
    gameState.gameStatus === "campaignComplete"
  ) {
    return;
  }

  if (sonarSystem.cooldownRemaining > 0) return;
  if (sonarSystem.energy < modeConfig.energyCost) {
    setSonarStatus(`INSUFFICIENT ENERGY // ${modeConfig.label}`);
    playGameSound("warning");
    return;
  }

  sonarSystem.energy -= modeConfig.energyCost;
  missionPerformance.sonarUses += 1;
  missionPerformance.sonarEnergyUsed += modeConfig.energyCost;
  sonarSystem.cooldownRemaining = modeConfig.cooldown;
  sonarSystem.detectionCount = 0;
  sonarSystem.feedbackTimer = SONAR_CONFIG.detectionDuration + 1;
  setSonarStatus(`${modeConfig.label} SCAN ACTIVE`, SONAR_CONFIG.detectionDuration);
  sonarSystem.waves.push({
    x: player.x,
    y: player.y,
    age: 0,
    radius: 0,
    previousRadius: 0,
    mode: sonarSystem.mode,
    range: modeConfig.range,
    detectedIds: new Set(),
    revealedPathIds: new Set()
  });
  playGameSound("sonar");
}

function getSonarTargets(originX = player.x, originY = player.y) {
  const targets = [];

  CORRIDOR_WALLS.forEach((wall, index) => {
    if (wall.hidden) return;
    targets.push({
      id: `obstacle-${index}`,
      type: "obstacle",
      entity: wall,
      x: wall.x + wall.w / 2,
      y: wall.y + wall.h / 2,
      radius: Math.hypot(wall.w, wall.h) / 2,
      modes: ["standard"]
    });
  });

  for (const sentry of SENTRIES) {
    targets.push({
      id: sentry.id,
      type: "sentry",
      entity: sentry,
      x: sentry.x,
      y: sentry.y,
      radius: sentry.radius,
      modes: ["threat"]
    });
  }
  for (const prism of PRISMS) {
    targets.push({
      id: `prism-${prism.id}`,
      type: "prism",
      entity: prism,
      x: prism.x,
      y: prism.y,
      radius: prism.radius,
      modes: ["deep"]
    });
  }
  for (const gate of HYDRAULIC_GATES) {
    targets.push({
      id: gate.id,
      type: "gate",
      entity: gate,
      x: gate.x + gate.w / 2,
      y: gate.y + gate.h / 2,
      radius: Math.hypot(gate.w, gate.h) / 2,
      modes: ["deep"]
    });
  }
  for (const node of POWER_NODES) {
    targets.push({
      id: node.id,
      type: "power node",
      entity: node,
      x: node.x,
      y: node.y,
      radius: 15,
      modes: ["deep"]
    });
  }
  for (const generator of EMERGENCY_GENERATORS) {
    targets.push({
      id: generator.id,
      type: "generator",
      entity: generator,
      x: generator.x,
      y: generator.y,
      radius: generator.radius,
      modes: ["deep"]
    });
  }
  for (const turbine of TURBINES) {
    targets.push({
      id: turbine.label,
      type: "turbine",
      entity: turbine,
      x: turbine.x,
      y: turbine.y,
      radius: turbine.radius,
      modes: ["deep"]
    });
  }
  for (const checkpoint of CHECKPOINTS) {
    targets.push({
      id: checkpoint.id,
      type: "checkpoint",
      entity: checkpoint,
      x: checkpoint.x,
      y: checkpoint.y,
      radius: checkpoint.radius,
      modes: ["deep"]
    });
  }
  for (const zone of CURRENT_ZONES) {
    targets.push({
      id: zone.id,
      type: "current",
      entity: zone,
      x: zone.pattern === "rotating" ? zone.x : zone.x + zone.w / 2,
      y: zone.pattern === "rotating" ? zone.y : zone.y + zone.h / 2,
      radius: zone.pattern === "rotating" ? zone.radius : Math.hypot(zone.w, zone.h) / 2,
      directionLabel: getCurrentFlowVector(zone, originX, originY).label,
      modes: ["standard"]
    });
  }
  if (bossChallenge.active && gameState.currentLevel === TOTAL_LEVELS) {
    targets.push({
      id: "turbine-core-boss",
      type: "boss",
      entity: TURBINE_CORE_BOSS,
      x: TURBINE_CORE_BOSS.x,
      y: TURBINE_CORE_BOSS.y,
      radius: TURBINE_CORE_BOSS.radius,
      modes: ["deep", "threat"]
    });
  }
  for (const zone of INTERFERENCE_ZONES) {
    targets.push({
      id: zone.id,
      type: "security hazard",
      entity: zone,
      x: zone.x,
      y: zone.y,
      radius: zone.radius,
      modes: ["threat"]
    });
  }
  for (const hiddenObject of SONAR_HIDDEN_OBJECTS) {
    if (sonarSystem.discoveredObjects.has(hiddenObject.id)) continue;
    targets.push({
      id: hiddenObject.id,
      type: "hidden",
      entity: hiddenObject,
      x: hiddenObject.x,
      y: hiddenObject.y,
      radius: hiddenObject.radius,
      modes: ["deep"]
    });
  }

  return targets;
}

function revealNavigationArea(x, y, radius) {
  const cellSize = NAVIGATION_MAP_CONFIG.cellSize;
  const minColumn = Math.max(0, Math.floor((x - radius) / cellSize));
  const maxColumn = Math.min(navigationMap.columns - 1, Math.floor((x + radius) / cellSize));
  const minRow = Math.max(0, Math.floor((y - radius) / cellSize));
  const maxRow = Math.min(navigationMap.rows - 1, Math.floor((y + radius) / cellSize));

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      if (Math.hypot(x - (column + 0.5) * cellSize, y - (row + 0.5) * cellSize) <= radius) {
        navigationMap.exploredCells[row * navigationMap.columns + column] = 1;
      }
    }
  }
}

function distanceToSegment(x, y, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(x - start.x, y - start.y);
  const projection = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
  return Math.hypot(x - (start.x + projection * dx), y - (start.y + projection * dy));
}

function updateSonar(deltaTime) {
  sonarSystem.cooldownRemaining = Math.max(0, sonarSystem.cooldownRemaining - deltaTime);
  sonarSystem.energy = Math.min(
    getSonarEnergyCapacity(),
    sonarSystem.energy + getSonarEnergyRechargeRate() * deltaTime
  );
  sonarSystem.feedbackTimer = Math.max(0, sonarSystem.feedbackTimer - deltaTime);
  sonarSystem.statusTimer = Math.max(0, sonarSystem.statusTimer - deltaTime);
  if (sonarSystem.statusTimer === 0) sonarSystem.statusMessage = "";
  sonarSystem.detections = sonarSystem.detections
    .map((detection) => ({ ...detection, timer: detection.timer - deltaTime }))
    .filter((detection) => detection.timer > 0);
  sonarSystem.revealedPathways = sonarSystem.revealedPathways
    .map((reveal) => ({ ...reveal, timer: reveal.timer - deltaTime }))
    .filter((reveal) => reveal.timer > 0);

  for (const wave of sonarSystem.waves) {
    const targets = getSonarTargets(wave.x, wave.y)
      .filter((target) => target.modes.includes(wave.mode));
    const effectiveRange = wave.range * (1 - interferenceSystem.intensity * 0.45);
    wave.age += deltaTime;
    wave.previousRadius = wave.radius;
    wave.radius = Math.min(
      wave.range,
      wave.range * wave.age / SONAR_CONFIG.waveDuration
    );

    for (const target of targets) {
      if (wave.detectedIds.has(target.id)) continue;
      const distance = Math.hypot(target.x - wave.x, target.y - wave.y);
      if (
        distance - target.radius <= wave.radius &&
        distance + target.radius >= wave.previousRadius &&
        distance - target.radius <= effectiveRange
      ) {
        wave.detectedIds.add(target.id);
        const noiseSeed = target.id.split("").reduce(
          (total, character) => total + character.charCodeAt(0),
          0
        );
        const echoError = interferenceSystem.intensity * 16;
        sonarSystem.detections.push({
          id: target.id,
          type: target.type,
          entity: target.entity,
          directionLabel: target.directionLabel,
          echoOffsetX: Math.sin(noiseSeed * 0.71) * echoError,
          echoOffsetY: Math.cos(noiseSeed * 0.93) * echoError,
          distance: Math.round(distance / 10) * 10,
          label: getSonarIdentificationLabel(target),
          duration: getSonarDetectionDuration(),
          timer: getSonarDetectionDuration()
        });
        if (target.type === "hidden") {
          sonarSystem.discoveredObjects.add(target.id);
          revealNavigationArea(target.x, target.y, 72);
          setSonarStatus(`DISCOVERED // ${target.entity.label}`, 4);
          awardOptionalDiscoveryCredits(target.id);
          playGameSound("discovery");
        }
      }
    }

    if (wave.mode !== "deep") continue;
    for (const pathway of SONAR_PATHWAYS) {
      if (wave.revealedPathIds.has(pathway.id)) continue;
      let nearestDistance = Infinity;
      for (let index = 1; index < pathway.points.length; index += 1) {
        nearestDistance = Math.min(
          nearestDistance,
          distanceToSegment(wave.x, wave.y, pathway.points[index - 1], pathway.points[index])
        );
      }
      if (
        nearestDistance <= wave.radius &&
        nearestDistance >= wave.previousRadius &&
        nearestDistance <= wave.range
      ) {
        wave.revealedPathIds.add(pathway.id);
        sonarSystem.revealedPathways.push({
          id: pathway.id,
          duration: SONAR_CONFIG.pathwayRevealDuration,
          timer: SONAR_CONFIG.pathwayRevealDuration
        });
      }
    }
  }

  sonarSystem.waves = sonarSystem.waves.filter(
    (wave) => wave.age < SONAR_CONFIG.waveDuration
  );
  sonarSystem.detectionCount = sonarSystem.detections.length;
}

function getCutsceneCopy() {
  if (cutsceneSystem.scene === "opening") {
    return {
      eyebrow: "DISTRESS SIGNAL // SECTOR 01",
      title: "THE SILENT FACILITY",
      lines: [
        "An underwater hydroelectric facility has gone dark after a systems failure.",
        "Investigate the damage, restore the plant, and find a safe route out."
      ],
      accent: "#67e4ff"
    };
  }

  if (cutsceneSystem.scene === "bossIntro") {
    return {
      eyebrow: "COMMAND TURBINE // CRITICAL",
      title: "TURBINE CORE ACTIVATING",
      lines: [
        "Rotating mechanisms online. Pressure surges detected.",
        "Align the prism light path and route power to stabilize the core."
      ],
      accent: "#ffca65"
    };
  }

  const mission = LEVEL_OBJECTIVES[cutsceneSystem.level - 1] || LEVEL_OBJECTIVES[0];
  const primaryObjective =
    mission.objectives.find((objective) => objective.id === "prisms") ||
    mission.objectives[0];
  return {
    eyebrow: `CAMPAIGN UPDATE // MISSION ${cutsceneSystem.level} OF ${TOTAL_LEVELS}`,
    title: mission.name,
    lines: [
      `PRIMARY OBJECTIVE: ${primaryObjective.label.toUpperCase()}.`,
      "Restore facility systems and locate a safe route through the sector."
    ],
    accent: "#67e4ff"
  };
}

function beginCutscene(scene, level) {
  cutsceneSystem.active = true;
  cutsceneSystem.scene = scene;
  cutsceneSystem.level = level;
  cutsceneSystem.elapsed = 0;
  cutsceneSystem.duration = CUTSCENE_DURATIONS[scene];
  cutsceneSystem.storyMessageTimer = 0;
}

function queueCutscene(scene, level = gameState.currentLevel) {
  const sceneKey = `${scene}:${level}`;
  if (cutsceneSystem.playedScenes.has(sceneKey)) return;
  cutsceneSystem.playedScenes.add(sceneKey);

  const queuedScene = { scene, level };
  if (cutsceneSystem.active) {
    cutsceneSystem.queue.push(queuedScene);
  } else {
    beginCutscene(scene, level);
  }
}

function finishCutscene() {
  const nextScene = cutsceneSystem.queue.shift();
  if (nextScene) {
    beginCutscene(nextScene.scene, nextScene.level);
    return;
  }

  cutsceneSystem.active = false;
  cutsceneSystem.scene = null;
  cutsceneSystem.elapsed = 0;
}

function skipCutscene() {
  if (cutsceneSystem.active) finishCutscene();
}

function updateCutscene(deltaTime) {
  cutsceneSystem.elapsed += deltaTime;
  if (cutsceneSystem.elapsed >= cutsceneSystem.duration) {
    finishCutscene();
  }
}

function showStoryMessage(message, type = "info", duration = 3.2) {
  cutsceneSystem.storyMessage = message;
  cutsceneSystem.storyMessageType = type;
  cutsceneSystem.storyMessageTimer = duration;
  if (type === "success") playGameSound("objective");
  if (type === "warning") playGameSound("warning");
}

function drawCutsceneCore(alpha) {
  const centerX = CANVAS_WIDTH / 2;
  const centerY = 277;
  const rotation = cutsceneSystem.elapsed * 1.15;
  const pulse = 0.5 + 0.5 * Math.sin(cutsceneSystem.elapsed * 4);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);
  ctx.strokeStyle = "#ffca65";
  ctx.fillStyle = "rgba(25, 68, 87, 0.92)";
  ctx.lineWidth = 2;
  for (let blade = 0; blade < 8; blade += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(20, -5);
    ctx.lineTo(76, -9);
    ctx.lineTo(88, 0);
    ctx.lineTo(76, 9);
    ctx.lineTo(20, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = `rgba(255, 202, 101, ${0.5 + pulse * 0.45})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 48 + pulse * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(6, 25, 40, 0.96)";
  ctx.beginPath();
  ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 174, 76, ${0.35 + pulse * 0.55})`;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 12 + pulse * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCutscene() {
  if (!cutsceneSystem.active) return;

  const fadeIn = Math.min(1, cutsceneSystem.elapsed / 0.8);
  const fadeOut = Math.min(1, (cutsceneSystem.duration - cutsceneSystem.elapsed) / 0.8);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  const copy = getCutsceneCopy();

  ctx.save();
  ctx.fillStyle = `rgba(1, 8, 18, ${0.82 * alpha})`;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const light = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    270,
    20,
    CANVAS_WIDTH / 2,
    270,
    420
  );
  light.addColorStop(0, `rgba(28, 132, 166, ${0.12 * alpha})`);
  light.addColorStop(1, "rgba(2, 12, 24, 0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let mote = 0; mote < 18; mote += 1) {
    const x = (mote * 67 + Math.sin(cutsceneSystem.elapsed + mote) * 18) % CANVAS_WIDTH;
    const rise = (cutsceneSystem.elapsed * (12 + mote % 5) + mote * 37) %
      (CANVAS_HEIGHT + 20);
    ctx.globalAlpha = alpha * (0.18 + (mote % 4) * 0.07);
    ctx.fillStyle = copy.accent;
    ctx.beginPath();
    ctx.arc(x, CANVAS_HEIGHT - rise, 1 + mote % 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (cutsceneSystem.scene === "bossIntro") {
    drawCutsceneCore(alpha);
  }

  ctx.globalAlpha = alpha;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.fillStyle = copy.accent;
  ctx.fillText(copy.eyebrow, CANVAS_WIDTH / 2, 168);
  ctx.font = 'bold 25px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#e6f8ff";
  ctx.shadowColor = copy.accent;
  ctx.shadowBlur = 14;
  ctx.fillText(copy.title, CANVAS_WIDTH / 2, cutsceneSystem.scene === "bossIntro" ? 205 : 238);
  ctx.shadowBlur = 0;

  const textStartY = cutsceneSystem.scene === "bossIntro" ? 354 : 285;
  ctx.font = '11px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#c5e1ed";
  copy.lines.forEach((line, index) => {
    const visibleCharacters = Math.min(
      line.length,
      Math.max(0, Math.floor((cutsceneSystem.elapsed - 0.9 - index * 0.7) * 34))
    );
    ctx.fillText(line.slice(0, visibleCharacters), CANVAS_WIDTH / 2, textStartY + index * 24);
  });

  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#a8cad8";
  ctx.fillText("PRESS C TO SKIP // OBJECTIVES WILL NOT BE SKIPPED", CANVAS_WIDTH / 2, 496);
  ctx.restore();
}

function drawStoryMessage() {
  if (cutsceneSystem.storyMessageTimer <= 0) return;

  const colors = {
    info: "#8de4ff",
    success: "#8effd0",
    warning: "#ffca65"
  };
  const color = colors[cutsceneSystem.storyMessageType] || colors.info;
  const alpha = Math.min(1, cutsceneSystem.storyMessageTimer * 2);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(3, 14, 28, 0.94)";
  drawRoundedRectPath(225, 426, 450, 28, 5);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(cutsceneSystem.storyMessage, CANVAS_WIDTH / 2, 440);
  ctx.restore();
}

function initializeAudio() {
  if (audioSystem.context) return true;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    audioSystem.available = false;
    return false;
  }

  audioSystem.context = new AudioContextConstructor();
  audioSystem.masterGain = audioSystem.context.createGain();
  audioSystem.masterGain.gain.value = 0;
  audioSystem.masterGain.connect(audioSystem.context.destination);

  const lowDrone = audioSystem.context.createOscillator();
  const lowDroneGain = audioSystem.context.createGain();
  lowDrone.type = "sine";
  lowDrone.frequency.value = 48;
  lowDroneGain.gain.value = 0.035;
  lowDrone.connect(lowDroneGain);
  lowDroneGain.connect(audioSystem.masterGain);
  lowDrone.start();

  const waterTone = audioSystem.context.createOscillator();
  const waterToneGain = audioSystem.context.createGain();
  waterTone.type = "sine";
  waterTone.frequency.value = 72;
  waterToneGain.gain.value = 0.018;
  waterTone.connect(waterToneGain);
  waterToneGain.connect(audioSystem.masterGain);
  waterTone.start();
  audioSystem.ambientNodes = [lowDrone, waterTone];
  return true;
}

function setAudioMuted(muted) {
  if (!muted && !initializeAudio()) {
    audioSystem.muted = true;
    return;
  }

  audioSystem.muted = muted;
  if (audioSystem.masterGain) {
    const now = audioSystem.context.currentTime;
    audioSystem.masterGain.gain.cancelScheduledValues(now);
    audioSystem.masterGain.gain.setTargetAtTime(muted ? 0 : 0.24, now, 0.08);
  }

  if (!muted && audioSystem.context.state === "suspended") {
    const resumePromise = audioSystem.context.resume();
    if (resumePromise && typeof resumePromise.catch === "function") {
      resumePromise.catch(() => {
        audioSystem.muted = true;
        audioSystem.masterGain.gain.setValueAtTime(0, audioSystem.context.currentTime);
      });
    }
  }
}

function toggleAudio() {
  setAudioMuted(!audioSystem.muted);
  if (!audioSystem.muted) playGameSound("select");
}

function playGameSound(kind) {
  if (audioSystem.muted || !audioSystem.context || !audioSystem.masterGain) return;

  const sounds = {
    select: { frequency: 440, duration: 0.07, waveform: "sine" },
    interact: { frequency: 560, duration: 0.1, waveform: "triangle" },
    objective: { frequency: 720, duration: 0.18, waveform: "sine" },
    warning: { frequency: 190, duration: 0.22, waveform: "triangle" },
    complete: { frequency: 880, duration: 0.3, waveform: "sine" },
    sonar: { frequency: 310, duration: 0.24, waveform: "sine" },
    discovery: { frequency: 790, duration: 0.2, waveform: "sine" }
  };
  const sound = sounds[kind];
  if (!sound) return;

  const now = audioSystem.context.currentTime;
  const oscillator = audioSystem.context.createOscillator();
  const envelope = audioSystem.context.createGain();
  oscillator.type = sound.waveform;
  oscillator.frequency.setValueAtTime(sound.frequency, now);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + sound.duration);
  oscillator.connect(envelope);
  envelope.connect(audioSystem.masterGain);
  oscillator.start(now);
  oscillator.stop(now + sound.duration + 0.02);
}

function getEquipmentUpgradeStatus(upgrade) {
  const level = getEquipmentLevel(upgrade.id);
  const unlocked = equipmentSystem.highestMissionCompleted >= upgrade.unlockAfterMission;
  const maxed = level >= upgrade.costs.length;
  return {
    level,
    unlocked,
    maxed,
    cost: maxed ? 0 : upgrade.costs[level]
  };
}

function purchaseEquipmentUpgrade(id) {
  const upgrade = EQUIPMENT_UPGRADES.find((entry) => entry.id === id);
  if (!upgrade) return false;

  const status = getEquipmentUpgradeStatus(upgrade);
  if (!status.unlocked) {
    setEquipmentNotification(`LOCKED // CLEAR MISSION ${upgrade.unlockAfterMission}`);
    playGameSound("warning");
    return false;
  }
  if (status.maxed) {
    setEquipmentNotification("UPGRADE ALREADY AT MAXIMUM LEVEL");
    playGameSound("warning");
    return false;
  }
  if (equipmentSystem.credits < status.cost) {
    setEquipmentNotification(`INSUFFICIENT CREDITS // NEED ${status.cost - equipmentSystem.credits} MORE`);
    playGameSound("warning");
    return false;
  }

  const previousCredits = equipmentSystem.credits;
  const previousLevel = status.level;
  const previousSonarEnergy = sonarSystem.energy;
  const previousBattery = emergencyPowerSystem.battery;
  const previousSonarCapacity = getSonarEnergyCapacity();
  const previousBatteryCapacity = getBackupBatteryCapacity();

  equipmentSystem.credits -= status.cost;
  equipmentSystem.levels[id] = status.level + 1;
  if (id === "capacitor") {
    sonarSystem.energy = Math.min(
      getSonarEnergyCapacity(),
      sonarSystem.energy + getSonarEnergyCapacity() - previousSonarCapacity
    );
    emergencyPowerSystem.battery = Math.min(
      getBackupBatteryCapacity(),
      emergencyPowerSystem.battery + getBackupBatteryCapacity() - previousBatteryCapacity
    );
  }

  if (!saveEquipmentProgression()) {
    equipmentSystem.credits = previousCredits;
    equipmentSystem.levels[id] = previousLevel;
    sonarSystem.energy = previousSonarEnergy;
    emergencyPowerSystem.battery = previousBattery;
    setEquipmentNotification("SAVE FAILED // PURCHASE CANCELLED");
    return false;
  }

  setEquipmentNotification(`UPGRADE INSTALLED // ${upgrade.name} L${status.level + 1}`);
  playGameSound("select");
  return true;
}

function returnFromEquipmentMenu() {
  const targetScreen = ["mainMenu", "pause", "gameplay"].includes(equipmentSystem.returnScreen)
    ? equipmentSystem.returnScreen
    : "mainMenu";
  setMenuScreen(targetScreen);
  if (targetScreen === "gameplay") clearKeys();
}

function getMenuOptions() {
  const audioLabel = audioSystem.available
    ? `AUDIO: ${audioSystem.muted ? "OFF" : "ON"} (U)`
    : "AUDIO UNAVAILABLE";

  if (menuSystem.screen === "mainMenu") {
    return [
      { label: "START GAME", action: "startGame" },
      { label: "EQUIPMENT", action: "equipment" },
      { label: "INSTRUCTIONS", action: "instructions" },
      { label: "CREDITS", action: "credits" },
      { label: audioLabel, action: "toggleAudio" }
    ];
  }
  if (menuSystem.screen === "pause") {
    return [
      { label: "RESUME", action: "resume" },
      { label: "RESTART MISSION", action: "restartMission" },
      { label: "EQUIPMENT", action: "equipment" },
      { label: "MAIN MENU", action: "mainMenu" },
      { label: audioLabel, action: "toggleAudio" }
    ];
  }
  if (menuSystem.screen === "equipment") {
    return [
      ...EQUIPMENT_UPGRADES.map((upgrade) => ({
        label: upgrade.name,
        action: "purchaseEquipment",
        id: upgrade.id
      })),
      { label: "BACK", action: "backEquipment" }
    ];
  }
  return [{ label: "BACK TO MENU", action: "back" }];
}

function setMenuScreen(screen) {
  if (menuSystem.screen === screen) return;
  menuSystem.screen = screen;
  menuSystem.selectedIndex = 0;
  menuSystem.hoveredIndex = -1;
  menuSystem.transitionTimer = 0;
  canvas.style.cursor = "default";
}

function startGameFromMenu() {
  setMenuScreen("gameplay");
  menuSystem.campaignStarted = true;

  if (gameState.gameStatus === "gameOver") {
    resetPlayerStatus(true);
  }
  if (cutsceneSystem.playedScenes.has("opening:1")) return;
  queueCutscene("opening", 1);
}

function restartCurrentMission() {
  setMenuScreen("gameplay");
  menuSystem.campaignStarted = true;
  clearKeys();
  resetPlayerStatus(true);
}

function activateMenuOption(index) {
  const option = getMenuOptions()[index];
  if (!option) return;

  if (!["toggleAudio", "purchaseEquipment"].includes(option.action)) {
    playGameSound("select");
  }
  if (option.action === "startGame") {
    startGameFromMenu();
  } else if (option.action === "instructions") {
    setMenuScreen("instructions");
  } else if (option.action === "credits") {
    setMenuScreen("credits");
  } else if (option.action === "equipment") {
    equipmentSystem.returnScreen = menuSystem.screen;
    setMenuScreen("equipment");
  } else if (option.action === "purchaseEquipment") {
    purchaseEquipmentUpgrade(option.id);
  } else if (option.action === "backEquipment") {
    returnFromEquipmentMenu();
  } else if (option.action === "resume") {
    setMenuScreen("gameplay");
    clearKeys();
  } else if (option.action === "restartMission") {
    restartCurrentMission();
  } else if (option.action === "mainMenu" || option.action === "back") {
    setMenuScreen("mainMenu");
    clearKeys();
  } else if (option.action === "toggleAudio") {
    toggleAudio();
  }
}

function handleMenuKey(event) {
  const options = getMenuOptions();
  if (
    event.key === "ArrowDown" ||
    event.key === "ArrowUp" ||
    event.key === "w" ||
    event.key === "W" ||
    event.key === "s" ||
    event.key === "S"
  ) {
    event.preventDefault();
    const movingDown =
      event.key === "ArrowDown" || event.key === "s" || event.key === "S";
    const direction = movingDown ? 1 : -1;
    menuSystem.selectedIndex =
      (menuSystem.selectedIndex + direction + options.length) % options.length;
  } else if (event.key === "Enter") {
    event.preventDefault();
    activateMenuOption(menuSystem.selectedIndex);
  }
}

function drawMenuButton(label, index, x, y, width, height) {
  const selected = index === menuSystem.selectedIndex ||
    index === menuSystem.hoveredIndex;
  const pulse = 0.5 + 0.5 * Math.sin(menuSystem.animationTime * 4);
  ctx.save();
  ctx.shadowColor = selected ? "rgba(0, 229, 255, 0.45)" : "transparent";
  ctx.shadowBlur = selected ? 8 + pulse * 5 : 0;
  ctx.fillStyle = selected ? "rgba(20, 77, 99, 0.92)" : "rgba(7, 27, 44, 0.9)";
  ctx.strokeStyle = selected
    ? `rgba(97, 230, 255, ${0.72 + pulse * 0.25})`
    : "rgba(73, 139, 162, 0.55)";
  ctx.lineWidth = selected ? 1.5 : 1;
  drawRoundedRectPath(x, y, width, height, 5);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.font = selected
    ? 'bold 10px Consolas, "Courier New", monospace'
    : '9px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = selected ? "#e4fbff" : "#b8d7e3";
  ctx.fillText(label, x + width / 2, y + height / 2);
  ctx.restore();
}

function drawEquipmentScreen() {
  const panel = { x: 54, y: 38, width: 792, height: 474 };
  menuSystem.buttonRects = [];
  ctx.save();
  ctx.globalAlpha = Math.min(1, menuSystem.transitionTimer / 0.24);
  ctx.fillStyle = "rgba(1, 8, 18, 0.76)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = "rgba(3, 17, 32, 0.98)";
  ctx.strokeStyle = "rgba(54, 185, 218, 0.82)";
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(panel.x, panel.y, panel.width, panel.height, 9);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'bold 16px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#e3f9ff";
  ctx.fillText("FIELD EQUIPMENT // SYSTEMS BAY", CANVAS_WIDTH / 2, 67);
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#8effd0";
  ctx.fillText(`AVAILABLE CREDITS // ${equipmentSystem.credits} CR`, CANVAS_WIDTH / 2, 91);
  ctx.font = '7px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#8ab8ca";
  ctx.fillText(
    `SONAR ${Math.round(sonarSystem.energy)}/${getSonarEnergyCapacity()}  //  BACKUP ${Math.round(emergencyPowerSystem.battery)}/${getBackupBatteryCapacity()}  //  MOVE ${Math.round(player.speed * (1 + getEquipmentLevel("pressureSuit") * 0.05))} PX/S`,
    CANVAS_WIDTH / 2,
    108
  );

  const options = getMenuOptions();
  const rowX = panel.x + 22;
  const rowWidth = panel.width - 44;
  const rowHeight = 58;
  const rowGap = 7;
  const firstRowY = 125;
  for (let index = 0; index < EQUIPMENT_UPGRADES.length; index += 1) {
    const upgrade = EQUIPMENT_UPGRADES[index];
    const status = getEquipmentUpgradeStatus(upgrade);
    const selected = index === menuSystem.selectedIndex || index === menuSystem.hoveredIndex;
    const rowY = firstRowY + index * (rowHeight + rowGap);
    const accent = selected ? "#83e6ff" : status.unlocked ? "#6baabd" : "#59717c";
    menuSystem.buttonRects.push({
      x: rowX,
      y: rowY,
      width: rowWidth,
      height: rowHeight,
      index
    });

    ctx.fillStyle = selected ? "rgba(16, 55, 75, 0.94)" : "rgba(7, 27, 44, 0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = selected ? 1.4 : 0.8;
    drawRoundedRectPath(rowX, rowY, rowWidth, rowHeight, 5);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(rowX + 26, rowY + rowHeight / 2);
    ctx.strokeStyle = status.unlocked ? "#68e5ff" : "#627b87";
    ctx.fillStyle = status.unlocked ? "rgba(57, 193, 224, 0.2)" : "rgba(81, 102, 113, 0.18)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (upgrade.id === "sonarArray") {
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.moveTo(-9, 0);
      ctx.arc(0, 0, 9, Math.PI * 0.8, Math.PI * 1.2);
      ctx.moveTo(9, 0);
      ctx.arc(0, 0, 9, -Math.PI * 0.2, Math.PI * 0.2);
      ctx.stroke();
    } else if (upgrade.id === "echoAnalyzer") {
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(3, 0);
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 3);
      ctx.stroke();
    } else if (upgrade.id === "capacitor") {
      ctx.strokeRect(-5, -8, 10, 16);
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.lineTo(2, -3);
      ctx.moveTo(-2, 3);
      ctx.lineTo(2, 3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, -5);
      ctx.lineTo(6, 4);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 4);
      ctx.lineTo(-7, -5);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    ctx.textAlign = "left";
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.fillStyle = status.unlocked ? "#e1faff" : "#91a7b0";
    ctx.fillText(upgrade.name, rowX + 48, rowY + 13);
    ctx.font = '6.5px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#a9c8d8";
    ctx.fillText(upgrade.description, rowX + 48, rowY + 27);
    ctx.fillStyle = status.unlocked ? "#7ee6ff" : "#ffca65";
    const nextEffect = upgrade.effects[Math.min(status.level, upgrade.effects.length - 1)];
    const rowDetail = status.maxed
      ? `${nextEffect} // MAX LEVEL`
      : status.unlocked
        ? `NEXT: ${nextEffect}`
        : `LOCKED // CLEAR MISSION ${upgrade.unlockAfterMission}`;
    ctx.fillText(rowDetail, rowX + 48, rowY + 42);

    ctx.textAlign = "right";
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.fillStyle = status.level > 0 ? "#8effd0" : "#b8ecff";
    ctx.fillText(`LV ${status.level}/${upgrade.costs.length}`, rowX + rowWidth - 12, rowY + 18);
    ctx.font = '7px Consolas, "Courier New", monospace';
    ctx.fillStyle = status.maxed ? "#8effd0" : status.unlocked ? "#ffdc93" : "#849ba6";
    ctx.fillText(
      status.maxed ? "MAXED" : status.unlocked ? `${status.cost} CR // ENTER` : "LOCKED",
      rowX + rowWidth - 12,
      rowY + 39
    );
  }

  const backIndex = EQUIPMENT_UPGRADES.length;
  const backY = firstRowY + EQUIPMENT_UPGRADES.length * (rowHeight + rowGap) + 1;
  const backWidth = 150;
  const backX = (CANVAS_WIDTH - backWidth) / 2;
  menuSystem.buttonRects.push({
    x: backX,
    y: backY,
    width: backWidth,
    height: 30,
    index: backIndex
  });
  drawMenuButton(options[backIndex].label, backIndex, backX, backY, backWidth, 30);

  ctx.textAlign = "center";
  ctx.font = '6px Consolas, "Courier New", monospace';
  ctx.fillStyle = equipmentSystem.notificationTimer > 0 ? "#8effd0" : "#7da5b7";
  ctx.fillText(
    equipmentSystem.notificationTimer > 0
      ? equipmentSystem.notification
      : "CREDITS // FIRST MISSION CLEAR + OPTIONAL DEEP-SCAN DISCOVERIES  //  ESC BACK",
    CANVAS_WIDTH / 2,
    panel.y + panel.height - 8
  );
  ctx.restore();
}

function drawMenuScreen() {
  const screen = menuSystem.screen;
  if (screen === "equipment") {
    drawEquipmentScreen();
    return;
  }
  const panel = screen === "instructions"
    ? { x: 190, y: 58, width: 520, height: 434 }
    : screen === "credits"
      ? { x: 230, y: 90, width: 440, height: 370 }
      : { x: 255, y: 64, width: 390, height: 430 };

  menuSystem.buttonRects = [];
  ctx.save();
  ctx.globalAlpha = Math.min(1, menuSystem.transitionTimer / 0.24);
  ctx.fillStyle = "rgba(1, 8, 18, 0.72)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const glow = ctx.createRadialGradient(450, 260, 20, 450, 260, 440);
  glow.addColorStop(0, `rgba(13, 111, 143, ${0.18 + Math.sin(menuSystem.animationTime * 1.5) * 0.025})`);
  glow.addColorStop(1, "rgba(2, 10, 22, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = "rgba(3, 17, 32, 0.96)";
  ctx.strokeStyle = "rgba(54, 185, 218, 0.82)";
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(panel.x, panel.y, panel.width, panel.height, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(92, 176, 202, 0.2)";
  drawRoundedRectPath(panel.x + 7, panel.y + 7, panel.width - 14, panel.height - 14, 7);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (screen === "mainMenu") {
    ctx.font = 'bold 20px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#e3f9ff";
    ctx.shadowColor = "rgba(0, 229, 255, 0.65)";
    ctx.shadowBlur = 14;
    ctx.fillText("DYNAMIC PERISCOPE", 450, 143);
    ctx.shadowBlur = 0;
    ctx.font = '8px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#8ab8ca";
    ctx.fillText("SUB-AQUATIC HYDROELECTRIC FACILITY // SECTOR 01", 450, 174);
    ctx.fillStyle = "#65d9ee";
    ctx.fillText(
      menuSystem.campaignStarted
        ? `CAMPAIGN // MISSION ${gameState.currentLevel} OF ${TOTAL_LEVELS}`
        : "A STEALTH, SYSTEMS, AND SURVIVAL MISSION",
      450,
      198
    );
  } else if (screen === "pause") {
    ctx.font = 'bold 19px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#e3f9ff";
    ctx.fillText("MISSION PAUSED", 450, 188);
    ctx.font = '8px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#8ab8ca";
    ctx.fillText("SYSTEMS AND HAZARDS ARE ON HOLD", 450, 214);
  } else if (screen === "instructions") {
    ctx.font = 'bold 17px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#e3f9ff";
    ctx.fillText("FIELD INSTRUCTIONS", 450, 103);
    const instructions = [
      "MOVE  //  WASD OR ARROW KEYS",
      "E  //  Rotate prisms; interact with nodes, gates, generators",
      "Q  //  Scan                 T  //  Standard / Deep / Threat",
      "M  //  Toggle mini-map",
      "OBJECTIVES  //  Follow the map marker and mission HUD",
      "GATES  //  E operates gates when power and pressure allow",
      "BOSS  //  Evade warned waves; route prism light and power",
      "ESC  //  Pause       C  //  Skip cutscene       U  //  Mute"
    ];
    ctx.font = '8px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#c0dce8";
    instructions.forEach((line, index) => {
      ctx.fillText(line, 450, 162 + index * 31);
    });
  } else {
    ctx.font = 'bold 18px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#e3f9ff";
    ctx.fillText("CREDITS", 450, 178);
    ctx.font = '9px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#c0dce8";
    ctx.fillText("An underwater systems, stealth, and turbine adventure.", 450, 236);
    ctx.fillText("Built with Vanilla JavaScript, HTML5 Canvas, and CSS.", 450, 263);
    ctx.fillText("No external game libraries.", 450, 290);
  }

  const options = getMenuOptions();
  const buttonWidth = screen === "instructions" || screen === "credits" ? 190 : 252;
  const buttonHeight = 34;
  const gap = 10;
  let firstButtonY;
  if (screen === "mainMenu") firstButtonY = 229;
  else if (screen === "pause") firstButtonY = 248;
  else if (screen === "instructions") firstButtonY = 414;
  else firstButtonY = 348;
  if (screen === "pause") {
    firstButtonY = 245;
  }

  options.forEach((option, index) => {
    const x = (CANVAS_WIDTH - buttonWidth) / 2;
    const y = firstButtonY + index * (buttonHeight + gap);
    menuSystem.buttonRects.push({
      x,
      y,
      width: buttonWidth,
      height: buttonHeight,
      index
    });
    drawMenuButton(option.label, index, x, y, buttonWidth, buttonHeight);
  });

  ctx.font = '7px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#7da5b7";
  ctx.textAlign = "center";
  ctx.fillText(
    screen === "pause"
      ? "ESC RESUME  //  ARROWS SELECT  //  ENTER CONFIRM"
      : "ARROWS SELECT  //  ENTER CONFIRM  //  CLICK A BUTTON",
    450,
    panel.y + panel.height - 20
  );
  ctx.restore();
}

function getCanvasPointerPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * canvas.width / bounds.width,
    y: (event.clientY - bounds.top) * canvas.height / bounds.height
  };
}

function handleMenuPointerDown(event) {
  if (event.target !== canvas || menuSystem.screen === "gameplay") return;
  const point = getCanvasPointerPosition(event);
  const button = menuSystem.buttonRects.find(
    (rect) =>
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
  );
  if (button) {
    menuSystem.selectedIndex = button.index;
    activateMenuOption(button.index);
  }
}

window.addEventListener(
  "keydown",
  (event) => {
    if (cutsceneSystem.active) {
      if (
        (event.key === "c" || event.key === "C" || event.code === "KeyC") &&
        !event.repeat
      ) {
        event.preventDefault();
        skipCutscene();
      }
      return;
    }

    if (event.key === "Escape") {
      if (
        menuSystem.screen === "gameplay" &&
        gameState.gameStatus !== "gameOver" &&
        gameState.gameStatus !== "levelComplete" &&
        gameState.gameStatus !== "campaignComplete"
      ) {
        setMenuScreen("pause");
        clearKeys();
      } else if (menuSystem.screen === "pause") {
        setMenuScreen("gameplay");
        clearKeys();
      } else if (
        menuSystem.screen === "instructions" ||
        menuSystem.screen === "credits"
      ) {
        setMenuScreen("mainMenu");
      } else if (menuSystem.screen === "equipment") {
        returnFromEquipmentMenu();
      }
      event.preventDefault();
      return;
    }

    if (event.key === "u" || event.key === "U" || event.code === "KeyU") {
      if (!event.repeat) toggleAudio();
      return;
    }

    if (menuSystem.screen !== "gameplay") {
      handleMenuKey(event);
      return;
    }

    if (
      (event.key === "r" || event.key === "R" || event.code === "KeyR") &&
      (gameState.gameStatus === "gameOver" || gameState.gameStatus === "levelComplete" || gameState.gameStatus === "campaignComplete")
    ) {
      if (gameState.gameStatus === "levelComplete") {
        advanceCampaignLevel();
      } else {
        resetPlayerStatus(gameState.gameStatus === "campaignComplete");
      }
      return;
    }

    if (event.key === "q" || event.key === "Q" || event.code === "KeyQ") {
      if (!event.repeat) activateSonar();
      return;
    }

    if (event.key === "t" || event.key === "T" || event.code === "KeyT") {
      if (!event.repeat) cycleSonarMode();
      return;
    }

    if (event.key === "m" || event.key === "M" || event.code === "KeyM") {
      if (!event.repeat) navigationMap.visible = !navigationMap.visible;
      return;
    }

    // E key: Try gate first if near, else prism
    if (event.key === "e" || event.key === "E" || event.code === "KeyE") {
      if (!event.repeat && !keys.eHeld && gameState.gameStatus !== "gameOver") {
        keys.eHeld = true;
        tryInteractWithNearest();
      }
      return;
    }

    const keyName = resolveMovementKey(event);
    if (keyName) {
      // Prevent arrow keys from scrolling the browser page
      if (keyName.startsWith("Arrow")) {
        event.preventDefault();
      }
      keys[keyName] = true;
    }
  },
  { passive: false }
);
// --- PHASE 13: HYDRAULIC GATE SYSTEM ---
function findNearestInteraction() {
  let nearest = null;
  let nearestDistance = Infinity;

  for (let index = 0; index < EMERGENCY_GENERATORS.length; index += 1) {
    const generator = EMERGENCY_GENERATORS[index];
    const distance = Math.hypot(player.x - generator.x, player.y - generator.y);
    if (distance <= GENERATOR_INTERACT_RADIUS && distance < nearestDistance) {
      nearest = { type: "generator", index };
      nearestDistance = distance;
    }
  }

  for (let index = 0; index < POWER_NODES.length; index += 1) {
    const node = POWER_NODES[index];
    const distance = Math.hypot(player.x - node.x, player.y - node.y);
    if (distance <= POWER_NODE_INTERACT_RADIUS && distance < nearestDistance) {
      nearest = { type: "power", index };
      nearestDistance = distance;
    }
  }

  for (let index = 0; index < HYDRAULIC_GATES.length; index += 1) {
    const gate = HYDRAULIC_GATES[index];
    const distance = Math.hypot(player.x - (gate.x + gate.w / 2), player.y - (gate.y + gate.h / 2));
    if (distance <= 38 && distance < nearestDistance) {
      nearest = { type: "gate", index };
      nearestDistance = distance;
    }
  }

  for (let index = 0; index < PRISMS.length; index += 1) {
    const prism = PRISMS[index];
    const distance = Math.hypot(player.x - prism.x, player.y - prism.y);
    if (distance <= PRISM_INTERACT_RADIUS && distance < nearestDistance) {
      nearest = { type: "prism", index };
      nearestDistance = distance;
    }
  }

  return nearest;
}

function setPowerFeedback(messages) {
  powerSystem.feedbackQueue = [...messages];
  powerSystem.feedbackMessage = powerSystem.feedbackQueue.shift() || null;
  powerSystem.feedbackTimer = 0.9;
}

function getActiveEmergencyGeneratorCount() {
  return EMERGENCY_GENERATORS.filter((generator) => generator.active).length;
}

function triggerPowerFailure() {
  emergencyPowerSystem.failureActive = true;
  emergencyPowerSystem.failureRemaining = emergencyPowerSystem.failureDuration;
  emergencyPowerSystem.powerRestoredTimer = 0;
  const generatorCount = getActiveEmergencyGeneratorCount();
  const drainRate = Math.max(
    2,
    emergencyPowerSystem.backupDrainRate -
      generatorCount * emergencyPowerSystem.generatorDrainReduction
  );
  const requiredCharge = Math.max(
    emergencyPowerSystem.minimumBackupReserve,
    emergencyPowerSystem.failureDuration * drainRate
  );
  emergencyPowerSystem.backupActive = emergencyPowerSystem.battery >= requiredCharge;

  setPowerFeedback(
    emergencyPowerSystem.backupActive
      ? ["POWER FAILURE", "BACKUP POWER ACTIVE"]
      : ["POWER FAILURE", "BACKUP BATTERY LOW"]
  );
  showStoryMessage(
    emergencyPowerSystem.backupActive
      ? "WARNING // FACILITY POWER LOST // BACKUP ACTIVE"
      : "WARNING // FACILITY POWER LOST // BACKUP LOW",
    "warning",
    4
  );
}

function updateEmergencyPower(deltaTime) {
  emergencyPowerSystem.pulseTime += deltaTime;
  for (const generator of EMERGENCY_GENERATORS) {
    generator.pulse += deltaTime;
  }

  if (emergencyPowerSystem.failureActive) {
    emergencyPowerSystem.failureRemaining = Math.max(
      0,
      emergencyPowerSystem.failureRemaining - deltaTime
    );
    if (emergencyPowerSystem.backupActive) {
      const backupEfficiency = 1 - getEquipmentLevel("capacitor") * 0.035;
      const drainRate = Math.max(
        2,
        emergencyPowerSystem.backupDrainRate -
          getActiveEmergencyGeneratorCount() * emergencyPowerSystem.generatorDrainReduction
      );
      const batteryBeforeDrain = emergencyPowerSystem.battery;
      emergencyPowerSystem.battery = Math.max(
        0,
        emergencyPowerSystem.battery - drainRate * backupEfficiency * deltaTime
      );
      if (
        !missionPerformance.result &&
        gameState.gameStatus !== "gameOver" &&
        gameState.gameStatus !== "levelComplete" &&
        gameState.gameStatus !== "campaignComplete"
      ) {
        missionPerformance.backupPowerSeconds += deltaTime;
        missionPerformance.backupEnergyUsed +=
          batteryBeforeDrain - emergencyPowerSystem.battery;
      }
      if (emergencyPowerSystem.battery === 0) {
        emergencyPowerSystem.backupActive = false;
        setPowerFeedback(["BACKUP BATTERY DEPLETED", "POWER FAILURE"]);
      }
    }

    if (emergencyPowerSystem.failureRemaining === 0) {
      emergencyPowerSystem.failureActive = false;
      emergencyPowerSystem.backupActive = false;
      emergencyPowerSystem.powerRestoredTimer = 4;
      emergencyPowerSystem.failureCountdown = emergencyPowerSystem.nextFailureDelay;
      setPowerFeedback(["POWER RESTORED"]);
      showStoryMessage("FACILITY POWER RESTORED", "success");
    }
  } else {
    emergencyPowerSystem.powerRestoredTimer = Math.max(
      0,
      emergencyPowerSystem.powerRestoredTimer - deltaTime
    );
    const generatorCount = getActiveEmergencyGeneratorCount();
    emergencyPowerSystem.battery = Math.min(
      getBackupBatteryCapacity(),
      emergencyPowerSystem.battery +
        (emergencyPowerSystem.batteryRechargeRate +
          generatorCount * emergencyPowerSystem.generatorRechargeRate +
          getEquipmentLevel("capacitor") * 0.6) * deltaTime
    );

    const gameIsActive =
      gameState.gameStatus !== "gameOver" &&
      gameState.gameStatus !== "levelComplete" &&
      gameState.gameStatus !== "campaignComplete";
    if (powerSystem.circuitConnected && gameIsActive) {
      emergencyPowerSystem.failureCountdown -= deltaTime;
      if (emergencyPowerSystem.failureCountdown <= 0) {
        triggerPowerFailure();
      }
    }
  }

  const targetLightingMultiplier = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive ? 0.72 : 1.28
    : 1;
  emergencyPowerSystem.lightingMultiplier +=
    (targetLightingMultiplier - emergencyPowerSystem.lightingMultiplier) *
    Math.min(1, deltaTime * 2.5);
}

function toggleEmergencyGenerator(index) {
  const generator = EMERGENCY_GENERATORS[index];
  if (!generator) return;
  generator.active = !generator.active;
  generator.pulse = 0;
  setPowerFeedback([
    `${generator.id} ${generator.active ? "ONLINE" : "STANDBY"}`
  ]);
}

function tryActivateNearbyPowerNode() {
  if (nearbyPowerNodeIndex === null) return;
  const index = nearbyPowerNodeIndex;
  const node = POWER_NODES[index];

  if (node.active) {
    for (let downstream = index; downstream < POWER_NODES.length; downstream += 1) {
      POWER_NODES[downstream].active = false;
      POWER_NODES[downstream].activation = 0;
    }
    powerSystem.circuitConnected = false;
    setPowerFeedback(["POWER NODE INACTIVE", "CIRCUIT INCOMPLETE"]);
    return;
  }

  const nextIndex = POWER_NODES.findIndex((powerNode) => !powerNode.active);
  if (index !== nextIndex) {
    setPowerFeedback(["CIRCUIT INCOMPLETE"]);
    return;
  }

  node.active = true;
  node.activation = 1;
  powerSystem.circuitConnected = POWER_NODES.every((powerNode) => powerNode.active);
  setPowerFeedback(
    powerSystem.circuitConnected
      ? ["POWER NODE ACTIVATED", "CIRCUIT CONNECTED", "POWER RESTORED", "ACCESS UNLOCKED"]
      : ["POWER NODE ACTIVATED"]
  );
  if (powerSystem.circuitConnected) {
    showStoryMessage("POWER ROUTED // CIRCUIT CONNECTED", "success");
  }
}

function tryInteractWithNearest() {
  if (
    !nearbyInteraction ||
    gameState.gameStatus === "gameOver" ||
    gameState.gameStatus === "levelComplete" ||
    gameState.gameStatus === "campaignComplete"
  ) {
    return;
  }
  playGameSound("interact");
  if (nearbyInteraction.type === "generator") {
    toggleEmergencyGenerator(nearbyInteraction.index);
  } else if (nearbyInteraction.type === "power") {
    tryActivateNearbyPowerNode();
  } else if (nearbyInteraction.type === "gate") {
    tryActivateNearbyGate();
  } else if (nearbyInteraction.type === "prism") {
    tryRotateNearbyPrism();
  }
}

function updatePowerCircuit(deltaTime) {
  powerSystem.pulseTime += deltaTime;
  for (const node of POWER_NODES) {
    node.pulse += deltaTime;
    node.activation = Math.max(0, node.activation - deltaTime * 1.8);
  }

  if (powerSystem.feedbackTimer > 0) {
    powerSystem.feedbackTimer -= deltaTime;
    if (powerSystem.feedbackTimer <= 0) {
      powerSystem.feedbackMessage = powerSystem.feedbackQueue.shift() || null;
      powerSystem.feedbackTimer = powerSystem.feedbackMessage ? 0.9 : 0;
    }
  }
}

function findNearbyGate() {
  for (let i = 0; i < HYDRAULIC_GATES.length; ++i) {
    const g = HYDRAULIC_GATES[i];
    // Use center of gate for proximity
    const gx = g.x + g.w / 2;
    const gy = g.y + g.h / 2;
    if (Math.hypot(player.x - gx, player.y - gy) < 38) {
      return i;
    }
  }
  return null;
}

function tryActivateNearbyGate() {
  if (gateNearbyIndex === null) return;
  const gate = HYDRAULIC_GATES[gateNearbyIndex];
  // Only allow interaction if not animating
  if (gate.state === "opening" || gate.state === "closing") return;
  const normalPowerAvailable =
    powerSystem.circuitConnected && !emergencyPowerSystem.failureActive;
  const backupPowerAvailable =
    gate.backupPowerEligible && emergencyPowerSystem.backupActive;
  if (
    gate.state !== "open" &&
    gate.requiresPower &&
    !normalPowerAvailable &&
    !backupPowerAvailable
  ) {
    gate.statusMsg = "GATE LOCKED";
    gate.statusLight = 0;
    gameState.gateStatusMessage = `${gate.id}: GATE LOCKED`;
    gameState.gateStatusTimer = 2.2;
    setPowerFeedback(["GATE LOCKED"]);
    return;
  }
  // Pressure check
  const p = pressureSystem.currentPressure;
  if (p < gate.pressureMin || p > gate.pressureMax) {
    gate.state = "pressureUnsafe";
    gate.statusMsg = "PRESSURE UNSAFE";
    gate.statusLight = 1;
    gameState.gateStatusMessage = `${gate.id}: PRESSURE UNSAFE`;
    gameState.gateStatusTimer = 2.2;
    return;
  }
  // Toggle open/close
  if (gate.state === "closed" || gate.state === "locked" || gate.state === "pressureUnsafe") {
    gate.state = "opening";
    gate.statusMsg = "GATE OPENING";
    gate.statusLight = 2;
    gameState.gateStatusMessage = `${gate.id}: GATE OPENING`;
    gameState.gateStatusTimer = 1.5;
  } else if (gate.state === "open") {
    gate.state = "closing";
    gate.statusMsg = "GATE CLOSING";
    gate.statusLight = 1;
    gameState.gateStatusMessage = `${gate.id}: GATE CLOSING`;
    gameState.gateStatusTimer = 1.5;
  }
}

function updateHydraulicGates(deltaTime) {
  for (let i = 0; i < HYDRAULIC_GATES.length; ++i) {
    const gate = HYDRAULIC_GATES[i];
    // Animate open/close
    if (gate.state === "opening") {
      gate.anim += deltaTime * 1.7;
      if (gate.anim >= 1) {
        gate.anim = 1;
        gate.state = "open";
        gate.statusMsg = "GATE OPEN";
        gate.statusLight = 2;
        gameState.gateStatusMessage = `${gate.id}: GATE OPEN`;
        gameState.gateStatusTimer = 1.5;
        // Remove wall to open corridor
        if (gate.blocksWallIndex !== undefined && CORRIDOR_WALLS[gate.blocksWallIndex]) {
          CORRIDOR_WALLS[gate.blocksWallIndex].hidden = true;
        }
      }
    } else if (gate.state === "closing") {
      gate.anim -= deltaTime * 1.7;
      if (gate.anim <= 0) {
        gate.anim = 0;
        gate.state = "closed";
        gate.statusMsg = "GATE CLOSED";
        gate.statusLight = 0;
        gameState.gateStatusMessage = `${gate.id}: GATE CLOSED`;
        gameState.gateStatusTimer = 1.5;
        // Restore wall to block corridor
        if (gate.blocksWallIndex !== undefined && CORRIDOR_WALLS[gate.blocksWallIndex]) {
          CORRIDOR_WALLS[gate.blocksWallIndex].hidden = false;
        }
      }
    } else if (gate.state === "pressureUnsafe") {
      // Auto-clear warning after a moment
      gate.statusLight = 1;
      gate.statusMsg = "PRESSURE UNSAFE";
    } else if (gate.state === "open") {
      gate.statusMsg = "GATE OPEN";
      gate.statusLight = 2;
    } else if (gate.state === "closed") {
      gate.statusMsg = "GATE CLOSED";
      gate.statusLight = 0;
    }
  }
  // Gate status HUD timer
  if (gameState.gateStatusTimer > 0) {
    gameState.gateStatusTimer -= deltaTime;
    if (gameState.gateStatusTimer <= 0) {
      gameState.gateStatusMessage = null;
    }
  }
}

function drawHydraulicGates() {
  for (let i = 0; i < HYDRAULIC_GATES.length; ++i) {
    const gate = HYDRAULIC_GATES[i];
    // Animate gate panel slide (vertical gates slide up)
    ctx.save();
    ctx.translate(gate.x, gate.y);
    // Gate housing
    ctx.fillStyle = "#1a2735";
    ctx.fillRect(0, 0, gate.w, gate.h);
    // Gate panel
    let panelY = 0;
    if (gate.orientation === "vertical") {
      panelY = -gate.anim * (gate.h + player.radius + 4);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, gate.w, gate.h);
    ctx.clip();
    ctx.translate(0, panelY);
    ctx.fillStyle = gate.statusLight === 2 ? "#00ffc3" : gate.statusLight === 1 ? "#ffb833" : "#ff4d4d";
    ctx.strokeStyle = "#0e1a26";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, gate.w, gate.h - 4);
    ctx.strokeRect(0, 0, gate.w, gate.h - 4);
    // Animated water flow effect when opening
    if (gate.anim > 0.05) {
      for (let j = 0; j < 3; ++j) {
        ctx.globalAlpha = 0.18 + 0.12 * Math.sin(ambientTime * 2 + j);
        ctx.fillStyle = "#00e5ff";
        ctx.beginPath();
        ctx.ellipse(gate.w / 2, gate.h - 12 + Math.sin(ambientTime * 2.5 + j) * 3, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Status light
    ctx.beginPath();
    ctx.arc(gate.w / 2, gate.h + 7, 6, 0, Math.PI * 2);
    ctx.fillStyle = gate.statusLight === 2 ? "#00ffc3" : gate.statusLight === 1 ? "#ffb833" : "#ff4d4d";
    ctx.fill();
    ctx.strokeStyle = "#0e1a26";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Gate ID
    ctx.font = 'bold 9px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#b8ecff";
    ctx.fillText(gate.id, gate.w / 2, gate.h + 22);
    // [E] prompt if nearby
    if (gateNearbyIndex === i) {
      ctx.font = 'bold 10px Consolas, "Courier New", monospace';
      ctx.fillStyle = "#fffbe0";
      ctx.fillText("[E] ACTIVATE", gate.w / 2, -16);
    }
    ctx.restore();
  }
}

function drawPowerCircuit() {
  ctx.save();
  ctx.lineCap = "round";

  for (let index = 0; index < POWER_NODES.length - 1; index += 1) {
    const from = POWER_NODES[index];
    const to = POWER_NODES[index + 1];
    const active = from.active && to.active;

    ctx.strokeStyle = active ? "rgba(0, 245, 255, 0.24)" : "rgba(112, 153, 177, 0.12)";
    ctx.lineWidth = active ? 9 : 6;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.setLineDash(active ? [8, 8] : [3, 9]);
    ctx.lineDashOffset = active ? -powerSystem.pulseTime * 28 : 0;
    ctx.strokeStyle = active ? "#78f6ff" : "rgba(139, 173, 193, 0.55)";
    ctx.lineWidth = active ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const interferenceZone = interferenceSystem.activeZone || interferenceSystem.recoveryZone;
    if (
      interferenceZone &&
      interferenceSystem.intensity > 0.02 &&
      distanceToSegment(interferenceZone.x, interferenceZone.y, from, to) <= interferenceZone.radius
    ) {
      const flicker = 0.5 + 0.5 * Math.sin(ambientTime * 31 + index * 2.4);
      ctx.globalAlpha = interferenceSystem.intensity * (0.45 + flicker * 0.35);
      ctx.strokeStyle = "#d68aff";
      ctx.lineWidth = active ? 2.8 : 2;
      ctx.setLineDash([2, 5]);
      ctx.lineDashOffset = ambientTime * 34;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    if (active) {
      const pulse = (powerSystem.pulseTime * 0.42 + index * 0.35) % 1;
      const pulseX = from.x + (to.x - from.x) * pulse;
      const pulseY = from.y + (to.y - from.y) * pulse;
      ctx.fillStyle = "#d8ffff";
      ctx.beginPath();
      ctx.arc(pulseX, pulseY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let index = 0; index < POWER_NODES.length; index += 1) {
    const node = POWER_NODES[index];
    const nearby = nearbyPowerNodeIndex === index;
    const pulse = 0.5 + 0.5 * Math.sin(powerSystem.pulseTime * 5 + index);
    const color = node.active ? "#00f5ff" : "#8ba5b6";

    ctx.fillStyle = node.active
      ? `rgba(0, 229, 255, ${0.12 + pulse * 0.12})`
      : "rgba(112, 153, 177, 0.08)";
    ctx.beginPath();
    ctx.arc(node.x, node.y, 22 + (node.active ? pulse * 3 : 0), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#102637";
    ctx.strokeStyle = color;
    ctx.lineWidth = nearby ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = node.active ? "#c9ffff" : "#516b7e";
    ctx.beginPath();
    ctx.arc(node.x, node.y, 5 + node.activation * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = node.active ? "#a8fbff" : "#c4d8e2";
    ctx.fillText(node.id, node.x, node.y + 27);
    ctx.fillStyle = node.active ? "#7dffe7" : "#ffca65";
    ctx.fillText(node.active ? "POWER NODE ACTIVE" : "POWER NODE INACTIVE", node.x, node.y + 37);

    if (nearby) {
      ctx.font = 'bold 9px Consolas, "Courier New", monospace';
      ctx.fillStyle = "#efffff";
      ctx.fillText(node.active ? "[E] DEACTIVATE" : "[E] ACTIVATE", node.x, node.y - 20);
    }
  }

  ctx.textAlign = "left";
  ctx.restore();
}

function drawEmergencyGenerators() {
  for (let index = 0; index < EMERGENCY_GENERATORS.length; index += 1) {
    const generator = EMERGENCY_GENERATORS[index];
    const nearby = nearbyInteraction?.type === "generator" &&
      nearbyInteraction.index === index;
    const pulse = 0.5 + 0.5 * Math.sin(emergencyPowerSystem.pulseTime * 5 + index);
    const powered = generator.active || emergencyPowerSystem.backupActive;
    const color = powered ? "#8effd0" : "#ffca65";
    const restorationPulse = emergencyPowerSystem.powerRestoredTimer > 0
      ? emergencyPowerSystem.powerRestoredTimer / 4
      : 0;
    const glowAlpha = (0.12 + pulse * 0.16) * getFacilityLightLevel();

    ctx.save();
    const glow = ctx.createRadialGradient(
      generator.x,
      generator.y,
      2,
      generator.x,
      generator.y,
      28 + pulse * 8
    );
    glow.addColorStop(
      0,
      `${powered ? "rgba(90, 255, 207," : "rgba(255, 188, 80,"} ${glowAlpha})`
    );
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(generator.x, generator.y, 30 + pulse * 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#14283a";
    ctx.strokeStyle = nearby ? "#d8ffff" : color;
    ctx.lineWidth = nearby ? 2 : 1.4;
    drawRoundedRectPath(generator.x - 11, generator.y - 13, 22, 26, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = powered ? `rgba(142, 255, 208, ${0.5 + pulse * 0.45})` : "#8a6e3c";
    ctx.fillRect(generator.x - 6, generator.y - 8, 12, 4);
    ctx.fillRect(generator.x - 6, generator.y - 1, 12, 4);
    ctx.fillStyle = "#e9faff";
    ctx.beginPath();
    ctx.moveTo(generator.x + 1, generator.y - 8);
    ctx.lineTo(generator.x - 4, generator.y + 1);
    ctx.lineTo(generator.x, generator.y + 1);
    ctx.lineTo(generator.x - 1, generator.y + 8);
    ctx.lineTo(generator.x + 5, generator.y - 1);
    ctx.lineTo(generator.x + 1, generator.y - 1);
    ctx.closePath();
    ctx.fill();

    if (restorationPulse > 0) {
      ctx.globalAlpha = restorationPulse * (0.25 + pulse * 0.35);
      ctx.strokeStyle = "#8effd0";
      ctx.beginPath();
      ctx.arc(generator.x, generator.y, 20 + (1 - restorationPulse) * 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = powered ? "#aaffdf" : "#d5c18f";
    ctx.fillText(`${generator.id} ${generator.active ? "ONLINE" : "STANDBY"}`, generator.x, generator.y + 23);
    if (nearby) {
      ctx.fillStyle = "#efffff";
      ctx.fillText(generator.active ? "[E] STANDBY" : "[E] ACTIVATE", generator.x, generator.y - 19);
    }
    ctx.restore();
  }
}

function drawPowerFeedback() {
  if (!powerSystem.feedbackMessage) return;
  const isFailure =
    powerSystem.feedbackMessage === "CIRCUIT INCOMPLETE" ||
    powerSystem.feedbackMessage === "GATE LOCKED" ||
    powerSystem.feedbackMessage === "POWER FAILURE" ||
    powerSystem.feedbackMessage === "BACKUP BATTERY LOW" ||
    powerSystem.feedbackMessage === "BACKUP BATTERY DEPLETED";
  drawStatusBanner(
    powerSystem.feedbackMessage,
    116,
    isFailure ? "rgba(54, 29, 12, 0.92)" : "rgba(6, 46, 48, 0.92)",
    isFailure ? "#ffb833" : "#00e5ff",
    isFailure ? "#ffebc5" : "#d6ffff"
  );
}

function drawPowerStatusIndicator() {
  const activeCount = POWER_NODES.filter((node) => node.active).length;
  const label = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive
      ? "POWER: FAILOVER"
      : "POWER: OFFLINE"
    : powerSystem.circuitConnected
      ? "POWER: ONLINE"
      : `POWER: ${activeCount}/3`;
  const supplyStatus = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive
      ? "BACKUP POWER ACTIVE"
      : "POWER FAILURE"
    : emergencyPowerSystem.powerRestoredTimer > 0
      ? "POWER RESTORED"
      : powerSystem.circuitConnected ? "NORMAL POWER" : "GRID NOT ROUTED";
  ctx.save();
  ctx.fillStyle = "rgba(3, 14, 28, 0.9)";
  drawRoundedRectPath(742, 49, 146, 55, 4);
  ctx.fill();
  ctx.strokeStyle = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive ? "#ffca65" : "#ff5c6c"
    : powerSystem.circuitConnected ? "#00e5ff" : "rgba(139, 173, 193, 0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = emergencyPowerSystem.failureActive && !emergencyPowerSystem.backupActive
    ? "#ff9ba2"
    : powerSystem.circuitConnected ? "#b8ffff" : "#b7cbd5";
  ctx.fillText(label, 815, 59);
  ctx.font = 'bold 7px Consolas, "Courier New", monospace';
  ctx.fillStyle = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive ? "#ffdc93" : "#ff9ba2"
    : emergencyPowerSystem.powerRestoredTimer > 0 ? "#8effd0" : "#b8ecff";
  ctx.fillText(supplyStatus, 815, 76);
  ctx.fillStyle = "#b8ecff";
  ctx.fillText(
    `BATTERY: ${Math.round(emergencyPowerSystem.battery)}/${getBackupBatteryCapacity()}`,
    815,
    91
  );
  ctx.restore();
}

function drawEmergencyPowerEffects() {
  if (!emergencyPowerSystem.failureActive) return;
  const pulse = 0.5 + 0.5 * Math.sin(emergencyPowerSystem.pulseTime * 9);
  ctx.save();
  ctx.globalAlpha = emergencyPowerSystem.backupActive
    ? 0.025 + pulse * 0.025
    : 0.04 + pulse * 0.04;
  ctx.fillStyle = emergencyPowerSystem.backupActive ? "#d28a3e" : "#c54d68";
  ctx.fillRect(0, 42, CANVAS_WIDTH, CANVAS_HEIGHT - 126);
  if (pulse > 0.82) {
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#d8efff";
    ctx.fillRect(0, 42 + pulse * 260, CANVAS_WIDTH, 1);
  }
  ctx.restore();
}

window.addEventListener("keyup", (event) => {
  if (event.key === "e" || event.key === "E" || event.code === "KeyE") {
    keys.eHeld = false;
  }

  const keyName = resolveMovementKey(event);
  if (keyName) {
    keys[keyName] = false;
  }
});

window.addEventListener("blur", clearKeys);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearKeys();
  }
});

// Keep keyboard focus active without requiring repeated clicks on the canvas
window.addEventListener("DOMContentLoaded", () => {
  try {
    window.focus();
    canvas.focus({ preventScroll: true });
  } catch (_) {
    // Ignore focus errors in restricted environments
  }
});

window.addEventListener("pointerdown", (event) => {
  try {
    window.focus();
  } catch (_) {
    // Ignore focus errors in restricted environments
  }
  handleMenuPointerDown(event);
});

canvas.addEventListener("pointermove", (event) => {
  if (menuSystem.screen === "gameplay") {
    menuSystem.hoveredIndex = -1;
    canvas.style.cursor = "default";
    return;
  }

  const point = getCanvasPointerPosition(event);
  const hoveredButton = menuSystem.buttonRects.findIndex(
    (rect) =>
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
  );
  menuSystem.hoveredIndex = hoveredButton;
  canvas.style.cursor = hoveredButton >= 0 ? "pointer" : "default";
});

// Collision helper: checks circle against facility corridor walls
function isCollidingWithWalls(cx, cy, radius) {
  for (const wall of CORRIDOR_WALLS) {
    if (wall.hidden) continue;
    const closestX = Math.max(wall.x, Math.min(cx, wall.x + wall.w));
    const closestY = Math.max(wall.y, Math.min(cy, wall.y + wall.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    if (dx * dx + dy * dy < radius * radius) {
      return true;
    }
  }

  for (const gate of HYDRAULIC_GATES) {
    const panelTop = gate.y - gate.anim * (gate.h + player.radius + 4);
    const panelBottom = Math.min(gate.y + gate.h, panelTop + gate.h - 4);
    const visibleTop = Math.max(gate.y, panelTop);
    if (panelBottom <= visibleTop) continue;
    const closestX = Math.max(gate.x, Math.min(cx, gate.x + gate.w));
    const closestY = Math.max(visibleTop, Math.min(cy, panelBottom));
    const dx = cx - closestX;
    const dy = cy - closestY;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  return false;
}

function resetPlayerStatus(resetMissionLayout = false) {
  const wasLevelComplete = gameState.gameStatus === "levelComplete";
  const wasCampaignComplete = gameState.gameStatus === "campaignComplete";

  sonarSystem.energy = getSonarEnergyCapacity();
  sonarSystem.cooldownRemaining = 0;
  sonarSystem.mode = "standard";
  sonarSystem.waves = [];
  sonarSystem.detections = [];
  sonarSystem.revealedPathways = [];
  sonarSystem.detectionCount = 0;
  sonarSystem.feedbackTimer = 0;
  sonarSystem.statusMessage = "";
  sonarSystem.statusTimer = 0;
  interferenceSystem.activeZone = null;
  interferenceSystem.recoveryZone = null;
  interferenceSystem.intensity = 0;
  interferenceSystem.disruptedSentries.clear();
  currentSystem.activeZone = null;
  currentSystem.safeZone = null;
  currentSystem.vectorX = 0;
  currentSystem.vectorY = 0;
  currentSystem.intensity = 0;
  currentSystem.directionLabel = "CALM";

  player.x = START_PAD.x;
  player.y = START_PAD.y;
  if (
    !resetMissionLayout &&
    !wasLevelComplete &&
    gameState.gameStatus === "gameOver" &&
    gameState.checkpointsReached > 0
  ) {
    const checkpoint = CHECKPOINTS[gameState.checkpointsReached - 1];
    player.x = checkpoint.x;
    player.y = checkpoint.y;
  }
  player.facing = 1;
  navigationMap.renderX = player.x;
  navigationMap.renderY = player.y;
  navigationMap.heading = 0;
  navigationMap.objectiveId = null;
  navigationMap.objectivePulse = 1;
  player.isMoving = false;
  player.damageCooldown = 0;
  player.hitFlashTimer = 0;
  gameState.playerHealth = 100;
  gameState.torque = torqueSystem.baseTorque;
  gameState.pressure = 24;
  pressureSystem.currentPressure = 24;
  pressureSystem.targetPressure = 24;
  pressureSystem.movementResistance = 0;
  pressureSystem.activeZone = null;
  for (const node of POWER_NODES) {
    node.active = false;
    node.activation = 0;
  }
  powerSystem.circuitConnected = false;
  powerSystem.feedbackMessage = null;
  powerSystem.feedbackQueue = [];
  powerSystem.feedbackTimer = 0;
  emergencyPowerSystem.battery = getBackupBatteryCapacity();
  emergencyPowerSystem.failureActive = false;
  emergencyPowerSystem.failureRemaining = 0;
  emergencyPowerSystem.failureCountdown = 26;
  emergencyPowerSystem.backupActive = false;
  emergencyPowerSystem.powerRestoredTimer = 0;
  emergencyPowerSystem.lightingMultiplier = 1;
  emergencyPowerSystem.pulseTime = 0;
  for (const generator of EMERGENCY_GENERATORS) {
    generator.active = false;
    generator.pulse = 0;
  }
  for (const wall of CORRIDOR_WALLS) wall.hidden = false;
  for (const gate of HYDRAULIC_GATES) {
    gate.state = "closed";
    gate.anim = 0;
    gate.statusMsg = "GATE CLOSED";
    gate.statusLight = 0;
  }
  gameState.gateStatusMessage = null;
  gameState.gateStatusTimer = 0;
  gameState.gameStatus = "ready";
  torqueSystem.currentTorque = torqueSystem.baseTorque;
  torqueSystem.phase = "normal";
  torqueSystem.phaseTimer = 6.5;
  torqueSystem.spinMultiplier = 1;
  torqueSystem.pulsePhase = 0;
  clearKeys();

  if (wasLevelComplete || wasCampaignComplete || resetMissionLayout) {
    gameState.checkpointsReached = 0;
    checkpointFeedbackTimer = 0;
    PRISMS[0].orientation = 1;
    PRISMS[1].orientation = 1;
    PRISMS[2].orientation = 2;
    for (const prism of PRISMS) {
      prism.rotationTarget = prism.orientation * (Math.PI / 2);
      prism.rotationAngle = prism.rotationTarget;
      prism.rotationTimer = 1;
    }
    ENERGY_RECEIVER.glowLevel = 0;
    ENERGY_RECEIVER.active = false;
    EXIT_GATE.active = false;
    EXIT_GATE.pulse = 0;
    puzzleState.solved = false;
    puzzleState.scoreAwarded = false;
    puzzleState.activationFeedback = 0;
    gameState.score = 0;
    updateEnergyBeam();
  }
  if (resetMissionLayout) {
    const level = LEVEL_CONFIGS[gameState.currentLevel - 1];
    for (const sentry of SENTRIES) {
      sentry.progress = sentry.initialProgress;
      sentry.direction = sentry.initialDirection;
      sentry.speed = sentry.baseSpeed * level.sentrySpeed;
      sentry.detectionRadius = level.detection;
      const segmentX = sentry.endX - sentry.startX;
      const segmentY = sentry.endY - sentry.startY;
      const segmentLength = Math.hypot(segmentX, segmentY);
      const progressRatio = segmentLength > 0 ? sentry.progress / segmentLength : 0;
      sentry.x = sentry.startX + segmentX * progressRatio;
      sentry.y = sentry.startY + segmentY * progressRatio;
      sentry.angle = Math.atan2(segmentY * sentry.direction, segmentX * sentry.direction);
    }
  }
  for (const sentry of SENTRIES) resetSentryBehavior(sentry);
  sentryAlertActive = false;
  securitySystem.warningMessage = "";
  resetMissionPerformance();
  resetBossChallenge();
}

function findNearbyPrism() {
  let closest = null;
  let bestDist = PRISM_INTERACT_RADIUS;

  for (const prism of PRISMS) {
    const dist = Math.hypot(player.x - prism.x, player.y - prism.y);
    if (dist <= bestDist) {
      bestDist = dist;
      closest = prism;
    }
  }
  return closest;
}

function tryRotateNearbyPrism() {
  const prism = findNearbyPrism();
  if (!prism || prism.rotationTimer < 1) return;

  prism.rotationTarget += Math.PI / 2;
  prism.rotationTimer = 0;
  prism.orientation = (prism.orientation + 1) % 4;
  updateEnergyBeam();
}

function rayIntersectsRectDist(ox, oy, dx, dy, rx, ry, rw, rh) {
  // Orthogonal ray intersection distance (> 1px ahead) against a rectangle
  if (dx !== 0) {
    if (oy < ry || oy > ry + rh) return null;
    if (dx > 0 && rx > ox + 1) return rx - ox;
    if (dx < 0 && rx + rw < ox - 1) return ox - (rx + rw);
    return null;
  }
  if (dy !== 0) {
    if (ox < rx || ox > rx + rw) return null;
    if (dy > 0 && ry > oy + 1) return ry - oy;
    if (dy < 0 && ry + rh < oy - 1) return oy - (ry + rh);
    return null;
  }
  return null;
}

function rayIntersectsPointDist(ox, oy, dx, dy, tx, ty, tolerance) {
  if (dx !== 0) {
    if (Math.abs(ty - oy) > tolerance) return null;
    const dist = (tx - ox) * dx;
    return dist > 1 ? dist : null;
  }
  if (dy !== 0) {
    if (Math.abs(tx - ox) > tolerance) return null;
    const dist = (ty - oy) * dy;
    return dist > 1 ? dist : null;
  }
  return null;
}

function updateEnergyBeam() {
  const segments = [];
  let impact = null;
  let receiverHit = false;

  let curX = ENERGY_EMITTER.x;
  let curY = ENERGY_EMITTER.y;
  let curDir = ENERGY_EMITTER.dir;
  const visited = new Set();

  for (let bounce = 0; bounce < 8; bounce++) {
    const vec = DIR_VECTORS[curDir];
    const dx = vec.x;
    const dy = vec.y;

    // Start with playfield boundary distance
    let bestDist = Infinity;
    if (dx > 0) bestDist = PLAY_BOUNDS.right - curX;
    else if (dx < 0) bestDist = curX - PLAY_BOUNDS.left;
    else if (dy > 0) bestDist = PLAY_BOUNDS.bottom - curY;
    else if (dy < 0) bestDist = curY - PLAY_BOUNDS.top;

    let hitType = "wall";
    let hitPrism = null;

    // Check corridor walls
    for (const wall of CORRIDOR_WALLS) {
      const d = rayIntersectsRectDist(curX, curY, dx, dy, wall.x, wall.y, wall.w, wall.h);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitType = "wall";
        hitPrism = null;
      }
    }

    // Check interactive prisms
    for (const prism of PRISMS) {
      if (visited.has(prism.id)) continue;
      const d = rayIntersectsPointDist(curX, curY, dx, dy, prism.x, prism.y, 6);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitType = "prism";
        hitPrism = prism;
      }
    }

    // Check energy receiver
    const recDist = rayIntersectsPointDist(
      curX,
      curY,
      dx,
      dy,
      ENERGY_RECEIVER.x,
      ENERGY_RECEIVER.y,
      ENERGY_RECEIVER.radius * 0.7
    );
    if (recDist !== null && recDist < bestDist) {
      bestDist = recDist;
      hitType = "receiver";
      hitPrism = null;
    }

    const endX = curX + dx * bestDist;
    const endY = curY + dy * bestDist;
    segments.push({ x1: curX, y1: curY, x2: endX, y2: endY });

    if (hitType === "prism" && hitPrism) {
      visited.add(hitPrism.id);
      curX = hitPrism.x;
      curY = hitPrism.y;
      curDir = hitPrism.orientation;
    } else if (hitType === "receiver") {
      receiverHit = true;
      impact = { x: endX, y: endY, isReceiver: true };
      break;
    } else {
      impact = { x: endX, y: endY, isReceiver: false };
      break;
    }
  }

  const wasCorridorActive = puzzleState.safeCorridorActive;
  const alignedPrisms = PRISMS.filter(
    (prism) => prism.orientation === prism.targetOrientation
  ).length;
  const alignmentComplete = alignedPrisms === PRISMS.length;
  const safeCorridorActive = receiverHit && alignmentComplete;

  puzzleState.beamSegments = segments;
  puzzleState.beamImpact = impact;
  puzzleState.alignedPrisms = alignedPrisms;
  puzzleState.alignmentComplete = alignmentComplete;
  puzzleState.safeCorridorActive = safeCorridorActive;
  puzzleState.solved = safeCorridorActive;
  ENERGY_RECEIVER.active = safeCorridorActive;
  EXIT_GATE.active = safeCorridorActive;

  if (safeCorridorActive && !wasCorridorActive) {
    puzzleState.activationFeedback = 3;
  } else if (!safeCorridorActive) {
    puzzleState.activationFeedback = 0;
  }

  if (safeCorridorActive && !puzzleState.scoreAwarded) {
    gameState.score += 250;
    puzzleState.scoreAwarded = true;
  }
}

// Compute initial beam state on startup
updateEnergyBeam();

function getCompletedMissionObjectiveCount() {
  const mission = LEVEL_OBJECTIVES[gameState.currentLevel - 1];
  if (!mission) return 0;

  let completedCount = 0;
  for (const objective of mission.objectives) {
    let completed = false;
    if (objective.id === "checkpoint") {
      completed = gameState.checkpointsReached >= objective.required;
    } else if (objective.id === "prisms") {
      completed =
        PRISMS.filter((prism) => prism.orientation === prism.targetOrientation).length >=
        objective.required;
    } else if (objective.id === "power") {
      completed = powerSystem.circuitConnected;
    } else if (objective.id === "boss") {
      completed = bossChallenge.victory;
    } else if (objective.id === "gate") {
      const gate = HYDRAULIC_GATES.find((candidate) => candidate.id === objective.required);
      completed = Boolean(gate && gate.state === "open");
    }
    if (completed) completedCount += 1;
  }
  return completedCount;
}

function calculateMissionRating(stats, totalObjectives) {
  const missingObjectives = Math.max(0, totalObjectives - stats.objectivesCompleted);
  const timePenalty = Math.min(
    18,
    Math.max(0, Math.floor((stats.elapsedSeconds - 120) / 60)) * 3
  );
  const objectivePenalty = missingObjectives * 16;
  const damagePenalty = Math.min(24, stats.damageTaken * 0.3);
  const sonarPenalty = Math.min(6, Math.max(0, stats.sonarUses - 5) * 1.5);
  const backupPenalty = Math.min(8, Math.floor(stats.backupPowerSeconds / 15) * 2);
  const points = Math.max(
    0,
    Math.round(
      100 -
      timePenalty -
      objectivePenalty -
      damagePenalty -
      sonarPenalty -
      backupPenalty
    )
  );
  const rank = points >= 86 ? "S" : points >= 70 ? "A" : points >= 50 ? "B" : "C";
  const messages = {
    S: "Excellent performance. Facility integrity maintained.",
    A: "Very good work. Only minor efficiency losses.",
    B: "Good work. Review the debrief to improve your run.",
    C: "Mission complete. Every successful return matters."
  };
  return { rank, points, message: messages[rank] };
}

function formatMissionTime(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function updateMissionPerformance(deltaTime) {
  if (
    gameState.gameStatus !== "gameOver" &&
    gameState.gameStatus !== "levelComplete" &&
    gameState.gameStatus !== "campaignComplete"
  ) {
    missionPerformance.elapsedSeconds += deltaTime;
  }

  if (gameState.playerHealth < missionPerformance.lastObservedHealth) {
    missionPerformance.damageTaken +=
      missionPerformance.lastObservedHealth - gameState.playerHealth;
  }
  missionPerformance.lastObservedHealth = gameState.playerHealth;
  missionPerformance.objectivesCompleted = getCompletedMissionObjectiveCount();
  missionPerformance.checkpointsReached = gameState.checkpointsReached;
}

function finalizeMissionPerformance() {
  if (missionPerformance.result) return;
  const mission = LEVEL_OBJECTIVES[gameState.currentLevel - 1];
  const objectivesTotal = mission ? mission.objectives.length : 0;
  const objectivesCompleted = getCompletedMissionObjectiveCount();
  const rating = calculateMissionRating(
    {
      elapsedSeconds: missionPerformance.elapsedSeconds,
      objectivesCompleted,
      damageTaken: missionPerformance.damageTaken,
      sonarUses: missionPerformance.sonarUses,
      backupPowerSeconds: missionPerformance.backupPowerSeconds
    },
    objectivesTotal
  );
  const record = {
    level: gameState.currentLevel,
    mission: LEVEL_CONFIGS[gameState.currentLevel - 1].name,
    completionTime: missionPerformance.elapsedSeconds,
    objectivesCompleted,
    objectivesTotal,
    checkpointsReached: gameState.checkpointsReached,
    sonarUses: missionPerformance.sonarUses,
    sonarEnergyUsed: missionPerformance.sonarEnergyUsed,
    backupPowerSeconds: missionPerformance.backupPowerSeconds,
    backupEnergyUsed: missionPerformance.backupEnergyUsed,
    damageTaken: missionPerformance.damageTaken,
    finalScore: gameState.score,
    rank: rating.rank,
    ratingPoints: rating.points,
    message: rating.message
  };
  awardMissionCompletionCredits(record);
  const existingIndex = missionPerformance.completedMissions.findIndex(
    (completedMission) => completedMission.level === record.level
  );
  if (existingIndex === -1) {
    missionPerformance.completedMissions.push(record);
  } else {
    missionPerformance.completedMissions[existingIndex] = record;
  }
  missionPerformance.result = record;
  missionPerformance.objectivesCompleted = objectivesCompleted;
  missionPerformance.checkpointsReached = gameState.checkpointsReached;
  playGameSound("complete");
}

function resetMissionPerformance() {
  missionPerformance.elapsedSeconds = 0;
  missionPerformance.objectivesCompleted = getCompletedMissionObjectiveCount();
  missionPerformance.checkpointsReached = gameState.checkpointsReached;
  missionPerformance.sonarUses = 0;
  missionPerformance.sonarEnergyUsed = 0;
  missionPerformance.backupPowerSeconds = 0;
  missionPerformance.backupEnergyUsed = 0;
  missionPerformance.damageTaken = 0;
  missionPerformance.lastObservedHealth = gameState.playerHealth;
  missionPerformance.result = null;
}

function resetBossChallenge() {
  bossChallenge.active = false;
  bossChallenge.stage = 0;
  bossChallenge.stageTimer = 0;
  bossChallenge.stability = 100;
  bossChallenge.mechanismAngle = 0;
  bossChallenge.pulseTime = 0;
  bossChallenge.shockwavePhase = "idle";
  bossChallenge.shockwaveTimer = 0;
  bossChallenge.shockwaveCount = 0;
  bossChallenge.shockwaveSpeed = TURBINE_CORE_BOSS.shockwaveSpeed;
  bossChallenge.shockwaveRadius = 0;
  bossChallenge.shockwaveHit = false;
  bossChallenge.message = "";
  bossChallenge.messageTimer = 0;
  bossChallenge.exitBlockedTimer = 0;
  bossChallenge.victory = false;
}

function setBossMessage(message, duration = 2.8) {
  bossChallenge.message = message;
  bossChallenge.messageTimer = duration;
}

function enterBossStage(stage) {
  bossChallenge.stage = stage;
  bossChallenge.stageTimer = 0;
  if (stage === 1) {
    bossChallenge.stability = 100;
    setBossMessage("STAGE 1 // ROTATING MECHANISMS");
  } else if (stage === 2) {
    bossChallenge.stability = 82;
    bossChallenge.shockwavePhase = "idle";
    bossChallenge.shockwaveTimer = 1.6;
    bossChallenge.shockwaveCount = 0;
    bossChallenge.shockwaveSpeed = TURBINE_CORE_BOSS.shockwaveSpeed;
    setBossMessage("STAGE 2 // PRESSURE SURGES");
  } else {
    bossChallenge.stability = 55;
    bossChallenge.shockwavePhase = "idle";
    bossChallenge.shockwaveTimer = 0;
    setBossMessage("STAGE 3 // STABILIZE THE CORE");
  }
}

function startBossChallenge() {
  if (bossChallenge.active || bossChallenge.victory) return;
  bossChallenge.active = true;
  enterBossStage(1);
}

function stabilizeBossCore() {
  if (bossChallenge.victory || bossChallenge.stage !== 3) return;
  if (!puzzleState.safeCorridorActive || !powerSystem.circuitConnected) return;

  bossChallenge.victory = true;
  bossChallenge.stability = 100;
  bossChallenge.shockwavePhase = "idle";
  bossChallenge.shockwaveRadius = 0;
  setBossMessage("CORE STABILIZED // EXIT GATE UNLOCKED", 5);
  playGameSound("objective");
  gameState.missionObjective = "Reach the exit gate";
}

function updateBossShockwave(deltaTime) {
  if (bossChallenge.shockwavePhase === "idle") {
    bossChallenge.shockwaveTimer -= deltaTime;
    if (bossChallenge.shockwaveTimer <= 0) {
      bossChallenge.shockwavePhase = "warning";
      bossChallenge.shockwaveTimer = 1.5;
      setBossMessage("PRESSURE SHOCKWAVE // MOVE CLEAR", 1.5);
    }
    return;
  }

  if (bossChallenge.shockwavePhase === "warning") {
    bossChallenge.shockwaveTimer -= deltaTime;
    if (bossChallenge.shockwaveTimer <= 0) {
      bossChallenge.shockwavePhase = "active";
      bossChallenge.shockwaveCount += 1;
      bossChallenge.shockwaveSpeed =
        TURBINE_CORE_BOSS.shockwaveSpeed +
        (bossChallenge.shockwaveCount % 3) * 35;
      bossChallenge.shockwaveRadius = 0;
      bossChallenge.shockwaveHit = false;
    }
    return;
  }

  bossChallenge.shockwaveRadius += bossChallenge.shockwaveSpeed * deltaTime;
  const playerDistance = Math.hypot(
    player.x - TURBINE_CORE_BOSS.x,
    player.y - TURBINE_CORE_BOSS.y
  );
  if (
    !bossChallenge.shockwaveHit &&
    Math.abs(playerDistance - bossChallenge.shockwaveRadius) <= player.radius + 8
  ) {
    bossChallenge.shockwaveHit = true;
    const inPressureSafeZone = PRESSURE_SAFE_ZONES.some(
      (zone) => Math.hypot(player.x - zone.x, player.y - zone.y) <= zone.radius
    );
    applyPlayerDamage(inPressureSafeZone ? 10 : 15);
  }

  if (bossChallenge.shockwaveRadius >= TURBINE_CORE_BOSS.shockwaveMaxRadius) {
    bossChallenge.shockwavePhase = "idle";
    bossChallenge.shockwaveTimer =
      1.35 + (bossChallenge.shockwaveCount % 2) * 0.45;
    bossChallenge.shockwaveRadius = 0;
    bossChallenge.shockwaveHit = false;
  }
}

function updateBossChallenge(deltaTime) {
  if (gameState.currentLevel !== TOTAL_LEVELS) return;
  if (
    gameState.gameStatus === "gameOver" ||
    gameState.gameStatus === "levelComplete" ||
    gameState.gameStatus === "campaignComplete"
  ) {
    return;
  }

  if (!bossChallenge.active && !bossChallenge.victory) {
    startBossChallenge();
  }
  if (!bossChallenge.active) return;

  bossChallenge.pulseTime += deltaTime;
  bossChallenge.mechanismAngle += deltaTime * (bossChallenge.stage === 2 ? 1.7 : 0.9);
  bossChallenge.messageTimer = Math.max(0, bossChallenge.messageTimer - deltaTime);
  bossChallenge.exitBlockedTimer = Math.max(0, bossChallenge.exitBlockedTimer - deltaTime);

  if (bossChallenge.victory) return;

  bossChallenge.stageTimer += deltaTime;
  if (bossChallenge.stage === 1) {
    const stageProgress = Math.min(1, bossChallenge.stageTimer / TURBINE_CORE_BOSS.stageOneDuration);
    bossChallenge.stability = 100 - stageProgress * 18;
    if (bossChallenge.stageTimer >= TURBINE_CORE_BOSS.stageOneDuration) {
      enterBossStage(2);
    }
  } else if (bossChallenge.stage === 2) {
    const stageProgress = Math.min(1, bossChallenge.stageTimer / TURBINE_CORE_BOSS.stageTwoDuration);
    bossChallenge.stability = 82 - stageProgress * 27;
    updateBossShockwave(deltaTime);
    if (bossChallenge.stageTimer >= TURBINE_CORE_BOSS.stageTwoDuration) {
      enterBossStage(3);
    }
  } else if (bossChallenge.stage === 3) {
    const lightRouted = puzzleState.safeCorridorActive;
    const powerRouted = powerSystem.circuitConnected;
    bossChallenge.stability =
      55 + (lightRouted ? 25 : 0) + (powerRouted ? 20 : 0);
    if (lightRouted && powerRouted) {
      stabilizeBossCore();
    }
  }
}

function getCurrentNavigationObjective() {
  const levelObjectives = LEVEL_OBJECTIVES[gameState.currentLevel - 1];
  if (!levelObjectives) return null;

  for (const objective of levelObjectives.objectives) {
    if (
      objective.id === "checkpoint" &&
      gameState.checkpointsReached < objective.required
    ) {
      const checkpoint = CHECKPOINTS[gameState.checkpointsReached];
      if (checkpoint) {
        return {
          id: `checkpoint:${checkpoint.id}`,
          shortLabel: checkpoint.id,
          x: checkpoint.x,
          y: checkpoint.y
        };
      }
    }

    if (objective.id === "prisms" && puzzleState.alignedPrisms < objective.required) {
      const prism = PRISMS
        .filter((candidate) => candidate.orientation !== candidate.targetOrientation)
        .sort((a, b) =>
          Math.hypot(player.x - a.x, player.y - a.y) -
          Math.hypot(player.x - b.x, player.y - b.y)
        )[0];
      if (prism) {
        return {
          id: `prism:${prism.id}`,
          shortLabel: `ALIGN ${prism.id}`,
          x: prism.x,
          y: prism.y
        };
      }
    }

    if (objective.id === "power" && !powerSystem.circuitConnected) {
      const node = POWER_NODES.find((candidate) => !candidate.active) ||
        POWER_NODES[POWER_NODES.length - 1];
      if (node) {
        return {
          id: `power:${node.id}`,
          shortLabel: node.id,
          x: node.x,
          y: node.y
        };
      }
    }

    if (objective.id === "boss" && !bossChallenge.victory) {
      return {
        id: "boss:turbine-core",
        shortLabel: "STABILIZE CORE",
        x: TURBINE_CORE_BOSS.x,
        y: TURBINE_CORE_BOSS.y
      };
    }

    if (objective.id === "gate") {
      const gate = HYDRAULIC_GATES.find((candidate) => candidate.id === objective.required);
      if (gate && gate.state !== "open") {
        return {
          id: `gate:${gate.id}`,
          shortLabel: gate.id,
          x: gate.x + gate.w / 2,
          y: gate.y + gate.h / 2
        };
      }
    }
  }

  return gameState.gameStatus === "levelComplete" ||
    gameState.gameStatus === "campaignComplete"
    ? null
    : { id: "exit", shortLabel: "EXIT", x: EXIT_GATE.x, y: EXIT_GATE.y };
}

function updateNavigationMap(deltaTime) {
  navigationMap.pulseTime += deltaTime;
  navigationMap.renderX +=
    (player.x - navigationMap.renderX) * Math.min(1, deltaTime * 12);
  navigationMap.renderY +=
    (player.y - navigationMap.renderY) * Math.min(1, deltaTime * 12);
  navigationMap.objectivePulse = Math.max(0, navigationMap.objectivePulse - deltaTime);

  const objective = getCurrentNavigationObjective();
  const objectiveId = objective ? objective.id : null;
  if (objectiveId !== navigationMap.objectiveId) {
    navigationMap.objectiveId = objectiveId;
    navigationMap.objectivePulse = 1;
  }

  const cellSize = NAVIGATION_MAP_CONFIG.cellSize;
  const revealRadius = NAVIGATION_MAP_CONFIG.revealRadius;
  const minColumn = Math.max(0, Math.floor((player.x - revealRadius) / cellSize));
  const maxColumn = Math.min(
    navigationMap.columns - 1,
    Math.floor((player.x + revealRadius) / cellSize)
  );
  const minRow = Math.max(0, Math.floor((player.y - revealRadius) / cellSize));
  const maxRow = Math.min(
    navigationMap.rows - 1,
    Math.floor((player.y + revealRadius) / cellSize)
  );

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      const cellX = (column + 0.5) * cellSize;
      const cellY = (row + 0.5) * cellSize;
      if (Math.hypot(player.x - cellX, player.y - cellY) <= revealRadius) {
        navigationMap.exploredCells[row * navigationMap.columns + column] = 1;
      }
    }
  }
}

// 5. UPDATE LOGIC (State & Movement)
function update(deltaTime) {
  equipmentSystem.notificationTimer = Math.max(
    0,
    equipmentSystem.notificationTimer - deltaTime
  );
  if (menuSystem.screen !== "gameplay") {
    menuSystem.animationTime += deltaTime;
    menuSystem.transitionTimer = Math.min(0.24, menuSystem.transitionTimer + deltaTime);
    return;
  }
  if (cutsceneSystem.active) {
    updateCutscene(deltaTime);
    return;
  }
  if (
    gameState.gameStatus === "gameOver" ||
    gameState.gameStatus === "levelComplete" ||
    gameState.gameStatus === "campaignComplete"
  ) {
    return;
  }
  cutsceneSystem.storyMessageTimer = Math.max(
    0,
    cutsceneSystem.storyMessageTimer - deltaTime
  );

  ambientTime += deltaTime;
  updateInterference(deltaTime);
  updateSonar(deltaTime);

  if (player.damageCooldown > 0) {
    player.damageCooldown = Math.max(0, player.damageCooldown - deltaTime);
  }
  if (player.hitFlashTimer > 0) {
    player.hitFlashTimer = Math.max(0, player.hitFlashTimer - deltaTime);
  }

  // Update floating water particles (accelerated slightly during torque surges)
  const surgeIntensity = Math.max(
    0,
    (torqueSystem.currentTorque - torqueSystem.baseTorque) /
      (torqueSystem.peakTorque - torqueSystem.baseTorque)
  );
  const particleSpeedFactor = 1 + surgeIntensity * 1.4;

  for (const particle of waterParticles) {
    particle.y -= particle.speedY * particleSpeedFactor * particle.depth * deltaTime;
    particle.x +=
      (particle.driftSpeedX + currentSystem.vectorX * currentSystem.intensity * 5) *
      deltaTime;
    if (particle.y < PLAY_BOUNDS.top - 8) {
      particle.y = PLAY_BOUNDS.bottom + 8;
    }
    if (particle.x < -12) particle.x = CANVAS_WIDTH + 12;
    if (particle.x > CANVAS_WIDTH + 12) particle.x = -12;
  }

  // Update backspin torque & periodic turbine surges
  updateTorqueSystem(deltaTime);
  updatePressureSystem(deltaTime);
  updatePowerCircuit(deltaTime);
  updateEmergencyPower(deltaTime);
  updateHydraulicGates(deltaTime);
  updateCurrentSystem(deltaTime);

  // Update ONLY the player's position from the centralized keys object + mild surge current
  let moveX = 0;
  let moveY = 0;

  const canControlPlayer =
    gameState.gameStatus !== "gameOver" &&
    gameState.gameStatus !== "levelComplete" &&
    gameState.gameStatus !== "campaignComplete";

  if (canControlPlayer) {
    if (keys.ArrowLeft || keys.a) moveX -= 1;
    if (keys.ArrowRight || keys.d) moveX += 1;
    if (keys.ArrowUp || keys.w) moveY -= 1;
    if (keys.ArrowDown || keys.s) moveY += 1;
  }

  if (moveX !== 0 || moveY !== 0) {
    navigationMap.heading = Math.atan2(moveY, moveX);
  }

  player.isMoving = moveX !== 0 || moveY !== 0 ||
    (canControlPlayer && currentSystem.intensity > 0.01);

  if (player.isMoving) {
    if (moveX < 0) player.facing = -1;
    if (moveX > 0) player.facing = 1;

    if (moveX !== 0 && moveY !== 0) {
      moveX *= Math.SQRT1_2;
      moveY *= Math.SQRT1_2;
    }

    player.strideTime += deltaTime * 10;
  }

  // Smooth hydrodynamic backspin drift during high torque (player always keeps full control)
  const currentSurge = Math.max(
    0,
    (torqueSystem.currentTorque - torqueSystem.baseTorque) /
      (torqueSystem.peakTorque - torqueSystem.baseTorque)
  );
  const suitLevel = getEquipmentLevel("pressureSuit");
  const effectiveSpeed =
    player.speed *
    (1 + suitLevel * 0.05) *
    (1 - 0.14 * currentSurge) *
    (1 - pressureSystem.movementResistance);
  let driftX = 0;
  let driftY = 0;

  if (canControlPlayer && currentSurge > 0.05) {
    driftX = Math.cos(ambientTime * 1.7) * 34 * currentSurge;
    driftY = Math.sin(ambientTime * 2.1) * 24 * currentSurge;
  }
  if (canControlPlayer && currentSystem.activeZone) {
    driftX += currentSystem.vectorX * currentSystem.intensity * 70;
    driftY += currentSystem.vectorY * currentSystem.intensity * 70;
  }

  if (player.isMoving || driftX !== 0 || driftY !== 0) {
    const r = player.radius;
    const totalStepX = (moveX * effectiveSpeed + driftX) * deltaTime;
    const totalStepY = (moveY * effectiveSpeed + driftY) * deltaTime;

    // Axis-separated movement keeps the player inside the canvas and slides smoothly along walls
    const nextX = Math.max(
      PLAY_BOUNDS.left + r,
      Math.min(PLAY_BOUNDS.right - r, player.x + totalStepX)
    );
    if (!isCollidingWithWalls(nextX, player.y, r)) {
      player.x = nextX;
    }

    const nextY = Math.max(
      PLAY_BOUNDS.top + r,
      Math.min(PLAY_BOUNDS.bottom - r, player.y + totalStepY)
    );
    if (!isCollidingWithWalls(player.x, nextY, r)) {
      player.y = nextY;
    }
  }

  // Update rotating spotlight angle and responsive visibility indicator
  spotlight.angle = (spotlight.angle + spotlight.speed * deltaTime) % (Math.PI * 2);
  updateSpotlightVisibility(deltaTime);

  // Update patrolling robotic sentries, detection, and health collision
  updateSentries(deltaTime);
  updateBossChallenge(deltaTime);
  updateMissionPerformance(deltaTime);

  // Update prism interaction proximity, receiver glow, and exit gate activation
  updatePuzzleSystem(deltaTime);
  updateNavigationMap(deltaTime);

  // Share the E interaction across nearby nodes, gates, and prisms.
  nearbyInteraction = findNearestInteraction();
  gateNearbyIndex = nearbyInteraction?.type === "gate" ? nearbyInteraction.index : null;
  nearbyPowerNodeIndex = nearbyInteraction?.type === "power" ? nearbyInteraction.index : null;
  puzzleState.nearbyPrism = nearbyInteraction?.type === "prism"
    ? PRISMS[nearbyInteraction.index]
    : null;
  // Future level-specific update hooks branch here using:
  // gameState.gameStatus and gameState.currentLevel (1..TOTAL_LEVELS)
}

function updateTorqueSystem(deltaTime) {
  torqueSystem.phaseTimer -= deltaTime;

  if (torqueSystem.phase === "normal") {
    // Gently stabilize at base torque
    torqueSystem.currentTorque +=
      (torqueSystem.baseTorque - torqueSystem.currentTorque) * Math.min(1, deltaTime * 3);
    torqueSystem.spinMultiplier += (1 - torqueSystem.spinMultiplier) * Math.min(1, deltaTime * 3);

    if (torqueSystem.phaseTimer <= 0) {
      torqueSystem.phase = "warning";
      torqueSystem.phaseTimer = torqueSystem.warningDuration;
    }
  } else if (torqueSystem.phase === "warning") {
    // Slight pre-surge pressure rise and turbine slowdown before backspin
    const preTarget = torqueSystem.baseTorque + 10;
    torqueSystem.currentTorque +=
      (preTarget - torqueSystem.currentTorque) * Math.min(1, deltaTime * 2.5);
    torqueSystem.spinMultiplier += (0.25 - torqueSystem.spinMultiplier) * Math.min(1, deltaTime * 3);

    if (torqueSystem.phaseTimer <= 0) {
      torqueSystem.phase = "surge";
      torqueSystem.phaseTimer = torqueSystem.surgeDuration;
      torqueSystem.pulsePhase = 0;
    }
  } else if (torqueSystem.phase === "surge") {
    // Climb toward peak backspin torque and spin turbines in reverse
    torqueSystem.currentTorque +=
      (torqueSystem.peakTorque - torqueSystem.currentTorque) * Math.min(1, deltaTime * 2.8);
    torqueSystem.spinMultiplier += (-2.4 - torqueSystem.spinMultiplier) * Math.min(1, deltaTime * 4);
    torqueSystem.pulsePhase = (torqueSystem.pulsePhase + deltaTime * 1.4) % 1;

    if (torqueSystem.phaseTimer <= 0) {
      torqueSystem.phase = "recovering";
    }
  } else if (torqueSystem.phase === "recovering") {
    // Gradually return torque toward normal level after surge
    torqueSystem.currentTorque +=
      (torqueSystem.baseTorque - torqueSystem.currentTorque) * Math.min(1, deltaTime * 1.35);
    torqueSystem.spinMultiplier += (1 - torqueSystem.spinMultiplier) * Math.min(1, deltaTime * 2.2);

    if (Math.abs(torqueSystem.currentTorque - torqueSystem.baseTorque) < 0.6) {
      torqueSystem.currentTorque = torqueSystem.baseTorque;
      torqueSystem.phase = "normal";
      torqueSystem.phaseTimer = torqueSystem.normalDuration;
    }
  }

  // Advance each turbine's rotation continuously using deltaTime
  for (const turbine of TURBINES) {
    turbine.spinAngle += turbine.speed * turbine.direction * torqueSystem.spinMultiplier * deltaTime;
  }

  gameState.torque = Math.round(torqueSystem.currentTorque);
}

function updatePressureSystem(deltaTime) {
  pressureSystem.pulseTime += deltaTime;
  const safeZone = PRESSURE_SAFE_ZONES.some(
    (zone) => Math.hypot(player.x - zone.x, player.y - zone.y) <= zone.radius
  );
  pressureSystem.activeZone = PRESSURE_ZONES.find(
    (zone) =>
      player.x >= zone.x &&
      player.x <= zone.x + zone.w &&
      player.y >= zone.y &&
      player.y <= zone.y + zone.h
  ) || null;

  pressureSystem.targetPressure = safeZone
    ? 18
    : pressureSystem.activeZone
      ? pressureSystem.activeZone.pressure
      : 24;

  const pressureDelta = pressureSystem.targetPressure - pressureSystem.currentPressure;
  const recoveryRate =
    pressureSystem.recoveryRate * (1 + getEquipmentLevel("pressureSuit") * 0.15);
  const adjustmentRate = pressureDelta > 0 ? pressureSystem.riseRate : recoveryRate;
  pressureSystem.currentPressure +=
    Math.sign(pressureDelta) * Math.min(Math.abs(pressureDelta), adjustmentRate * deltaTime);
  const baseMovementResistance = Math.min(
    0.24,
    Math.max(0, (pressureSystem.currentPressure - 45) * 0.0048)
  );
  pressureSystem.movementResistance = Math.min(
    0.24,
    baseMovementResistance * (1 - getEquipmentLevel("pressureSuit") * 0.08)
  );
  gameState.pressure = Math.round(pressureSystem.currentPressure);
}

function updatePuzzleSystem(deltaTime) {
  puzzleState.nearbyPrism = findNearbyPrism();
  checkpointFeedbackTimer = Math.max(0, checkpointFeedbackTimer - deltaTime);

  const nextCheckpoint = CHECKPOINTS[gameState.checkpointsReached];
  if (
    nextCheckpoint &&
    gameState.gameStatus !== "gameOver" &&
    gameState.gameStatus !== "levelComplete" &&
    Math.hypot(player.x - nextCheckpoint.x, player.y - nextCheckpoint.y) <=
      nextCheckpoint.radius + player.radius
  ) {
    gameState.checkpointsReached += 1;
    checkpointFeedbackTimer = 2.2;
    gameState.score += 50;
    showStoryMessage(
      `${nextCheckpoint.id} CHECKPOINT REACHED`,
      "success"
    );
  }

  for (const prism of PRISMS) {
    if (prism.rotationTimer < 1) {
      prism.rotationTimer = Math.min(1, prism.rotationTimer + deltaTime / 0.28);
      const progress = prism.rotationTimer;
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const startAngle = prism.rotationTarget - Math.PI / 2;
      prism.rotationAngle = startAngle + (prism.rotationTarget - startAngle) * easedProgress;
      if (progress === 1) prism.rotationAngle = prism.rotationTarget;
    }
  }

  if (puzzleState.activationFeedback > 0) {
    puzzleState.activationFeedback = Math.max(0, puzzleState.activationFeedback - deltaTime);
  }

  const targetGlow = ENERGY_RECEIVER.active ? 1 : 0;
  ENERGY_RECEIVER.glowLevel += (targetGlow - ENERGY_RECEIVER.glowLevel) * Math.min(1, deltaTime * 5);

  if (EXIT_GATE.active) {
    EXIT_GATE.pulse += deltaTime * 3.5;

    const exitDist = Math.hypot(player.x - EXIT_GATE.x, player.y - EXIT_GATE.y);
    const bossRequirementMet =
      gameState.currentLevel !== TOTAL_LEVELS || bossChallenge.victory;
    if (
      exitDist <= EXIT_GATE.radius &&
      !bossRequirementMet &&
      bossChallenge.exitBlockedTimer <= 0
    ) {
      bossChallenge.exitBlockedTimer = 2;
      setBossMessage("STABILIZE THE CORE BEFORE EXITING", 2);
    }
    if (
      exitDist <= EXIT_GATE.radius &&
      bossRequirementMet &&
      gameState.gameStatus !== "gameOver" &&
      gameState.gameStatus !== "levelComplete" &&
      gameState.gameStatus !== "campaignComplete"
    ) {
      gameState.gameStatus = "levelComplete";
      finalizeMissionPerformance();
    }
  }
}

function applyPlayerDamage(amount) {
  if (player.damageCooldown > 0 || gameState.playerHealth <= 0) return false;

  gameState.playerHealth = Math.max(0, gameState.playerHealth - amount);
  player.damageCooldown = 1;
  player.hitFlashTimer = 0.35;

  if (gameState.playerHealth === 0) {
    gameState.gameStatus = "gameOver";
  }
  return true;
}

function getSentryAdaptiveFactor() {
  const mission = LEVEL_OBJECTIVES[gameState.currentLevel - 1];
  if (!mission || mission.objectives.length === 0) return 0;

  const levelProgress = (gameState.currentLevel - 1) / Math.max(1, TOTAL_LEVELS - 1);
  const objectiveProgress = missionPerformance.objectivesCompleted / mission.objectives.length;
  return Math.min(0.12, levelProgress * 0.06 + objectiveProgress * 0.06);
}

function resetSentryBehavior(sentry) {
  sentry.state = "patrol";
  sentry.awareness = 0;
  sentry.stateTimer = 0;
  sentry.alertTimer = 0;
  sentry.searchTimer = 0;
  sentry.lastKnownPlayerX = sentry.x;
  sentry.lastKnownPlayerY = sentry.y;
  sentry.patrolAnchorProgress = sentry.progress;
  sentry.investigateProgress = sentry.progress;
  sentry.coordinationTimer = 0;
  sentry.sharedAlertPending = false;
  sentry.sharedTargetX = sentry.x;
  sentry.sharedTargetY = sentry.y;
  sentry.alertIsShared = false;
  sentry.sonarSignalCooldown = 0;
  sentry.playerDetected = false;
}

function segmentIntersectsRect(x1, y1, x2, y2, rectX, rectY, rectWidth, rectHeight) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let minT = 0;
  let maxT = 1;

  if (Math.abs(dx) < 0.0001) {
    if (x1 < rectX || x1 > rectX + rectWidth) return false;
  } else {
    let firstT = (rectX - x1) / dx;
    let secondT = (rectX + rectWidth - x1) / dx;
    if (firstT > secondT) {
      const swap = firstT;
      firstT = secondT;
      secondT = swap;
    }
    minT = Math.max(minT, firstT);
    maxT = Math.min(maxT, secondT);
    if (minT > maxT) return false;
  }

  if (Math.abs(dy) < 0.0001) {
    if (y1 < rectY || y1 > rectY + rectHeight) return false;
  } else {
    let firstT = (rectY - y1) / dy;
    let secondT = (rectY + rectHeight - y1) / dy;
    if (firstT > secondT) {
      const swap = firstT;
      firstT = secondT;
      secondT = swap;
    }
    minT = Math.max(minT, firstT);
    maxT = Math.min(maxT, secondT);
    if (minT > maxT) return false;
  }

  return maxT >= 0 && minT <= 1;
}

function hasSentryLineOfSight(sentry, targetX, targetY) {
  for (const wall of CORRIDOR_WALLS) {
    if (
      !wall.hidden &&
      segmentIntersectsRect(
        sentry.x,
        sentry.y,
        targetX,
        targetY,
        wall.x,
        wall.y,
        wall.w,
        wall.h
      )
    ) {
      return false;
    }
  }

  for (const gate of HYDRAULIC_GATES) {
    const panelTop = gate.y - gate.anim * (gate.h + player.radius + 4);
    const panelBottom = Math.min(gate.y + gate.h, panelTop + gate.h - 4);
    const visibleTop = Math.max(gate.y, panelTop);
    if (
      panelBottom > visibleTop &&
      segmentIntersectsRect(
        sentry.x,
        sentry.y,
        targetX,
        targetY,
        gate.x,
        visibleTop,
        gate.w,
        panelBottom - visibleTop
      )
    ) {
      return false;
    }
  }
  return true;
}

function getSentryRouteProgress(sentry, targetX, targetY) {
  const dx = sentry.endX - sentry.startX;
  const dy = sentry.endY - sentry.startY;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return 0;
  const projection = Math.max(
    0,
    Math.min(
      1,
      ((targetX - sentry.startX) * dx + (targetY - sentry.startY) * dy) /
        lengthSquared
    )
  );
  return projection * Math.sqrt(lengthSquared);
}

function setSentryRouteProgress(sentry, progress) {
  const dx = sentry.endX - sentry.startX;
  const dy = sentry.endY - sentry.startY;
  const length = Math.hypot(dx, dy);
  if (length === 0) return true;

  const nextProgress = Math.max(0, Math.min(length, progress));
  const x = sentry.startX + (dx / length) * nextProgress;
  const y = sentry.startY + (dy / length) * nextProgress;
  const insideBounds =
    x >= PLAY_BOUNDS.left + sentry.radius &&
    x <= PLAY_BOUNDS.right - sentry.radius &&
    y >= PLAY_BOUNDS.top + sentry.radius &&
    y <= PLAY_BOUNDS.bottom - sentry.radius;
  if (!insideBounds || isCollidingWithWalls(x, y, sentry.radius)) return false;

  sentry.progress = nextProgress;
  sentry.x = x;
  sentry.y = y;
  return true;
}

function advanceSentryPatrol(sentry, deltaTime, speedMultiplier = 1) {
  const length = Math.hypot(sentry.endX - sentry.startX, sentry.endY - sentry.startY);
  if (length === 0) return;

  let nextProgress = sentry.progress + sentry.speed * speedMultiplier * sentry.direction * deltaTime;
  if (nextProgress >= length) {
    nextProgress = length;
    sentry.direction = -1;
  } else if (nextProgress <= 0) {
    nextProgress = 0;
    sentry.direction = 1;
  }

  if (!setSentryRouteProgress(sentry, nextProgress)) {
    sentry.direction *= -1;
  }
  sentry.angle = Math.atan2(
    (sentry.endY - sentry.startY) * sentry.direction,
    (sentry.endX - sentry.startX) * sentry.direction
  );
}

function moveSentryToProgress(sentry, targetProgress, deltaTime, speedMultiplier) {
  const length = Math.hypot(sentry.endX - sentry.startX, sentry.endY - sentry.startY);
  const target = Math.max(0, Math.min(length, targetProgress));
  const difference = target - sentry.progress;
  if (Math.abs(difference) <= 0.5) return true;

  const step = sentry.speed * speedMultiplier * deltaTime;
  const nextProgress = Math.abs(difference) <= step
    ? target
    : sentry.progress + Math.sign(difference) * step;
  sentry.direction = Math.sign(difference);
  if (!setSentryRouteProgress(sentry, nextProgress)) return false;
  sentry.angle = Math.atan2(
    (sentry.endY - sentry.startY) * sentry.direction,
    (sentry.endX - sentry.startX) * sentry.direction
  );
  return nextProgress === target;
}

function turnSentryToward(sentry, targetAngle, deltaTime, turnRate = 4) {
  const difference = Math.atan2(
    Math.sin(targetAngle - sentry.angle),
    Math.cos(targetAngle - sentry.angle)
  );
  sentry.angle += difference * Math.min(1, deltaTime * turnRate);
}

function setSentryState(sentry, state) {
  if (sentry.state === state) return;
  if (state === "suspicious" && ["patrol", "return"].includes(sentry.state)) {
    sentry.patrolAnchorProgress = sentry.progress;
  }
  sentry.state = state;
  if (state === "patrol") {
    sentry.awareness = Math.min(sentry.awareness, 0.12);
    sentry.playerDetected = false;
    sentry.alertIsShared = false;
    sentry.sharedAlertPending = false;
  } else if (state === "return") {
    sentry.playerDetected = false;
    sentry.alertIsShared = false;
    sentry.sharedAlertPending = false;
  }
}

function beginSentrySuspicion(sentry, targetX, targetY, duration = SECURITY_CONFIG.suspicionDuration) {
  if (sentry.state === "alert" || sentry.state === "search") return;
  setSentryState(sentry, "suspicious");
  sentry.lastKnownPlayerX = targetX;
  sentry.lastKnownPlayerY = targetY;
  sentry.investigateProgress = getSentryRouteProgress(sentry, targetX, targetY);
  sentry.stateTimer = Math.max(sentry.stateTimer, duration);
  sentry.awareness = Math.max(sentry.awareness, SECURITY_CONFIG.suspiciousThreshold);
}

function beginSentrySearch(sentry, adaptiveFactor) {
  setSentryState(sentry, "search");
  sentry.investigateProgress = getSentryRouteProgress(
    sentry,
    sentry.lastKnownPlayerX,
    sentry.lastKnownPlayerY
  );
  sentry.searchTimer = SECURITY_CONFIG.searchDuration + adaptiveFactor * 3;
}

function beginSentryReturn(sentry) {
  setSentryState(sentry, "return");
  sentry.stateTimer = 0;
}

function getSentrySonarSignal(sentry) {
  for (const wave of sonarSystem.waves) {
    const distance = Math.hypot(sentry.x - wave.x, sentry.y - wave.y);
    if (
      distance <= wave.range &&
      wave.radius >= Math.max(0, distance - sentry.radius - 8) &&
      wave.radius <= distance + sentry.radius + 18
    ) {
      return wave;
    }
  }
  return null;
}

function broadcastSentryAlert(source) {
  for (let index = 0; index < SENTRIES.length; index += 1) {
    const other = SENTRIES[index];
    if (
      other === source ||
      ["alert", "search"].includes(other.state) ||
      other.sharedAlertPending
    ) {
      continue;
    }

    const distance = Math.hypot(other.x - source.lastKnownPlayerX, other.y - source.lastKnownPlayerY);
    if (distance > SECURITY_CONFIG.sharedAlertRange) continue;

    other.sharedAlertPending = true;
    other.coordinationTimer = 0.9 + distance / 900 + index * 0.28;
    other.sharedTargetX = source.lastKnownPlayerX + (index % 2 === 0 ? -18 : 18);
    other.sharedTargetY = source.lastKnownPlayerY + (index % 2 === 0 ? 14 : -14);
  }
}

function startSentryAlert(sentry, shared, adaptiveFactor) {
  setSentryState(sentry, "alert");
  sentry.alertIsShared = shared;
  sentry.alertTimer = shared
    ? 1.35 + adaptiveFactor
    : SECURITY_CONFIG.alertMemory + adaptiveFactor * 2;
  sentry.playerDetected = !shared;
  if (!shared) broadcastSentryAlert(sentry);
}

function updateSentries(deltaTime) {
  const adaptiveFactor = getSentryAdaptiveFactor();
  let anyDirectAlert = false;
  let anyAlertState = false;
  let anySearchState = false;

  for (const sentry of SENTRIES) {
    sentry.sonarSignalCooldown = Math.max(0, sentry.sonarSignalCooldown - deltaTime);
    if (sentry.sharedAlertPending) {
      sentry.coordinationTimer -= deltaTime;
      if (sentry.coordinationTimer <= 0) {
        sentry.sharedAlertPending = false;
        if (sentry.state !== "alert" && sentry.state !== "search") {
          if (sentry.state === "patrol" || sentry.state === "return") {
            sentry.patrolAnchorProgress = sentry.progress;
          }
          sentry.lastKnownPlayerX = sentry.sharedTargetX;
          sentry.lastKnownPlayerY = sentry.sharedTargetY;
          sentry.awareness = Math.max(sentry.awareness, 0.68);
          startSentryAlert(sentry, true, adaptiveFactor);
        }
      }
    }

    if (sentry.state === "patrol") {
      advanceSentryPatrol(sentry, deltaTime);
    } else if (sentry.state === "suspicious") {
      const arrived = moveSentryToProgress(
        sentry,
        sentry.investigateProgress,
        deltaTime,
        0.78
      );
      if (arrived) {
        const searchAngle = Math.atan2(
          sentry.lastKnownPlayerY - sentry.y,
          sentry.lastKnownPlayerX - sentry.x
        );
        turnSentryToward(
          sentry,
          searchAngle + Math.sin(ambientTime * 2.1 + sentry.initialProgress) * 0.34,
          deltaTime,
          2.4
        );
      }
    } else if (sentry.state === "alert") {
      advanceSentryPatrol(sentry, deltaTime, 0.32);
    } else if (sentry.state === "search") {
      const arrived = moveSentryToProgress(
        sentry,
        sentry.investigateProgress,
        deltaTime,
        0.7
      );
      const searchAngle = Math.atan2(
        sentry.lastKnownPlayerY - sentry.y,
        sentry.lastKnownPlayerX - sentry.x
      );
      turnSentryToward(
        sentry,
        searchAngle + Math.sin(ambientTime * 2.5 + sentry.initialProgress) * (arrived ? 0.72 : 0.2),
        deltaTime,
        2.8
      );
    } else if (sentry.state === "return") {
      const returned = moveSentryToProgress(
        sentry,
        sentry.patrolAnchorProgress,
        deltaTime,
        0.84
      );
      if (returned) setSentryState(sentry, "patrol");
    }

    const dx = player.x - sentry.x;
    const dy = player.y - sentry.y;
    const distance = Math.hypot(dx, dy);
    const hasLineOfSight = distance <= sentry.detectionRadius &&
      hasSentryLineOfSight(sentry, player.x, player.y);
    if (hasLineOfSight) {
      sentry.lastKnownPlayerX = player.x;
      sentry.lastKnownPlayerY = player.y;
      sentry.investigateProgress = getSentryRouteProgress(sentry, player.x, player.y);
      const proximity = 1 - distance / sentry.detectionRadius;
      const visibilityFactor = 0.32 + Math.max(0, gameState.visibility) / 100 * 0.68;
      const spotlightFactor = spotlight.inBeam ? 1.25 : 1;
      const interferenceFactor = interferenceSystem.disruptedSentries.has(sentry.id)
        ? 0.55
        : 1;
      sentry.awareness = Math.min(
        1,
        sentry.awareness +
          deltaTime *
            (0.1 + visibilityFactor * 0.28) *
            (0.35 + proximity * 0.65) *
            spotlightFactor *
            interferenceFactor *
            (1 + adaptiveFactor)
      );
    } else {
      sentry.awareness = Math.max(0, sentry.awareness - deltaTime * 0.13);
    }

    const sonarSignal = sentry.sonarSignalCooldown === 0
      ? getSentrySonarSignal(sentry)
      : null;
    if (
      sonarSignal &&
      sentry.state !== "alert" &&
      sentry.state !== "search"
    ) {
      sentry.sonarSignalCooldown = 5;
      beginSentrySuspicion(
        sentry,
        sonarSignal.x,
        sonarSignal.y,
        SECURITY_CONFIG.suspicionDuration + adaptiveFactor * 2
      );
    } else if (
      !hasLineOfSight &&
      player.isMoving &&
      distance <= sentry.detectionRadius * 1.25 &&
      sentry.state !== "alert" &&
      sentry.state !== "search"
    ) {
      beginSentrySuspicion(sentry, player.x, player.y, 2.8 + adaptiveFactor);
    }

    if (
      hasLineOfSight &&
      sentry.awareness >= SECURITY_CONFIG.suspiciousThreshold &&
      (sentry.state === "patrol" || sentry.state === "return")
    ) {
      beginSentrySuspicion(sentry, player.x, player.y);
    }

    if (hasLineOfSight && sentry.awareness >= SECURITY_CONFIG.alertThreshold) {
      if (sentry.state !== "alert" || sentry.alertIsShared) {
        startSentryAlert(sentry, false, adaptiveFactor);
      }
      sentry.playerDetected = true;
    } else {
      sentry.playerDetected = false;
    }

    if (sentry.state === "alert") {
      if (hasLineOfSight) {
        sentry.alertTimer = SECURITY_CONFIG.alertMemory + adaptiveFactor * 2;
        turnSentryToward(sentry, Math.atan2(dy, dx), deltaTime, 5);
      } else {
        sentry.alertTimer -= deltaTime;
        if (sentry.alertTimer <= 0) beginSentrySearch(sentry, adaptiveFactor);
      }
    } else if (sentry.state === "suspicious") {
      if (hasLineOfSight) {
        sentry.stateTimer = Math.max(sentry.stateTimer, 1.2);
      } else {
        sentry.stateTimer -= deltaTime;
        if (sentry.stateTimer <= 0) beginSentryReturn(sentry);
      }
    } else if (sentry.state === "search") {
      if (hasLineOfSight) {
        sentry.searchTimer = Math.max(sentry.searchTimer, 2);
      } else {
        sentry.searchTimer -= deltaTime;
        if (sentry.searchTimer <= 0) beginSentryReturn(sentry);
      }
    }

    if (distance <= player.radius + sentry.radius) {
      applyPlayerDamage(20);
    }

    anyDirectAlert = anyDirectAlert || sentry.playerDetected;
    anyAlertState = anyAlertState || sentry.state === "alert" || sentry.state === "search";
    anySearchState = anySearchState || sentry.state === "search";
  }

  sentryAlertActive = anyAlertState;
  securitySystem.warningMessage = anyDirectAlert
    ? "WARNING // PLAYER ACQUIRED"
    : anySearchState
      ? "SECURITY SEARCH // LAST KNOWN POSITION"
      : anyAlertState
        ? "SECURITY ALERT // RESPONSE COORDINATING"
        : "";
}

function updateSpotlightVisibility(deltaTime) {
  const dx = player.x - spotlight.x;
  const dy = player.y - spotlight.y;
  const dist = Math.hypot(dx, dy);

  const angleToPlayer = Math.atan2(dy, dx);
  const rawDiff = angleToPlayer - spotlight.angle;
  const absAngleDiff = Math.abs(Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff)));

  let targetVisibility = 20;
  spotlight.inBeam = false;

  if (dist < 16) {
    // Directly at the central scanner emitter
    targetVisibility = 95;
    spotlight.inBeam = true;
  } else if (dist <= spotlight.range) {
    if (absAngleDiff <= spotlight.halfAngle) {
      // Directly inside illuminated cone: higher near beam center & closer range
      const centerFactor = 1 - absAngleDiff / spotlight.halfAngle;
      const distFactor = 1 - (dist / spotlight.range) * 0.25;
      targetVisibility = 75 + 25 * centerFactor * distFactor;
      spotlight.inBeam = true;
    } else if (absAngleDiff <= spotlight.halfAngle + spotlight.softEdge) {
      // In soft penumbra edge of the spotlight
      const edgeT = 1 - (absAngleDiff - spotlight.halfAngle) / spotlight.softEdge;
      targetVisibility = 20 + 50 * edgeT;
      spotlight.inBeam = edgeT > 0.4;
    }
  }

  // Smooth transition so the HUD visibility indicator responds naturally
  const blend = Math.min(1, deltaTime * 7);
  spotlight.currentVisibility += (targetVisibility - spotlight.currentVisibility) * blend;
  gameState.visibility = Math.round(spotlight.currentVisibility);
}

// 6. REUSABLE ENVIRONMENT DRAWING FUNCTIONS

function drawUnderwaterBackdrop() {
  const mood = getEnvironmentMood();
  const lightLevel = getFacilityLightLevel();
  const bgGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGradient.addColorStop(0, mood.top);
  bgGradient.addColorStop(0.5, mood.middle);
  bgGradient.addColorStop(1, mood.deep);
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Distant support ribs drift slightly apart from the fixed facility layer.
  const parallaxDrift = Math.sin(ambientTime * 0.1) * 2.5;
  ctx.save();
  ctx.strokeStyle = "rgba(12, 31, 49, 0.75)";
  ctx.lineWidth = 8;
  for (let index = 0; index < 4; index += 1) {
    const x = 112 + index * 226 + parallaxDrift * (0.45 + index * 0.08);
    ctx.beginPath();
    ctx.moveTo(x - 58, 42);
    ctx.quadraticCurveTo(x, 93, x + 58, 42);
    ctx.stroke();
  }
  ctx.restore();

  // Distant submerged hydro-dam ribs remain decorative and outside collision data.
  ctx.fillStyle = "rgba(8, 28, 48, 0.55)";
  for (let x = 70; x < CANVAS_WIDTH; x += 155) {
    ctx.fillRect(x, 42, 24, CANVAS_HEIGHT - 84);
  }

  // A low-contrast, mission-tinted haze gives the boss chamber a distinct depth mood.
  if (bossChallenge.active && gameState.currentLevel === TOTAL_LEVELS) {
    const bossPulse = 0.5 + 0.5 * Math.sin(bossChallenge.pulseTime * 2.4);
    const bossHaze = ctx.createRadialGradient(
      TURBINE_CORE_BOSS.x,
      TURBINE_CORE_BOSS.y,
      24,
      TURBINE_CORE_BOSS.x,
      TURBINE_CORE_BOSS.y,
      300
    );
    bossHaze.addColorStop(0, `rgba(255, 105, 74, ${0.035 + bossPulse * 0.025})`);
    bossHaze.addColorStop(1, "rgba(20, 45, 70, 0)");
    ctx.fillStyle = bossHaze;
    ctx.fillRect(0, 42, CANVAS_WIDTH, CANVAS_HEIGHT - 84);
  }

  // Subtle recessed central mega-turbine silhouette behind the catwalk
  drawBackgroundMegaTurbine(450, 275, 118);

  // Diagonal volumetric light shafts dim on failure and warm when backup is active.
  const lightSources = [190, 450, 710];
  const rayColor = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive
      ? "255, 179, 105"
      : "255, 104, 120"
    : mood.rays;
  for (let i = 0; i < lightSources.length; i++) {
    const sx = lightSources[i] + Math.sin(ambientTime * 0.16 + i * 1.7) * 12;
    const pulse = (0.055 + Math.sin(ambientTime * 1.1 + i * 1.4) * 0.018) * lightLevel;
    const beam = ctx.createLinearGradient(sx, 40, sx + 90, 430);
    beam.addColorStop(0, `rgba(${rayColor}, ${pulse + 0.025})`);
    beam.addColorStop(1, `rgba(${rayColor}, 0)`);

    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(sx - 30, 42);
    ctx.lineTo(sx + 30, 42);
    ctx.lineTo(sx + 135, 480);
    ctx.lineTo(sx - 5, 480);
    ctx.closePath();
    ctx.fill();
  }

  // Flowing cyan water current waves
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 5; row++) {
    const baseY = 115 + row * 82;
    const waveAlpha = 0.07 + (row % 2) * 0.03;
    ctx.strokeStyle = `rgba(0, 229, 255, ${waveAlpha})`;
    ctx.beginPath();
    for (let x = 20; x <= CANVAS_WIDTH - 20; x += 18) {
      const yOffset = Math.sin(x * 0.018 + ambientTime * 1.6 + row) * 7;
      if (x === 20) {
        ctx.moveTo(x, baseY + yOffset);
      } else {
        ctx.lineTo(x, baseY + yOffset);
      }
    }
    ctx.stroke();
  }

  // Subtle industrial blueprint floor grid
  ctx.strokeStyle = "rgba(0, 229, 255, 0.045)";
  ctx.lineWidth = 1;
  for (let x = 50; x < CANVAS_WIDTH; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x, CANVAS_HEIGHT - 42);
    ctx.stroke();
  }
  for (let y = 92; y < CANVAS_HEIGHT - 42; y += 50) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(CANVAS_WIDTH - 20, y);
    ctx.stroke();
  }
}

function drawBackgroundMegaTurbine(x, y, radius) {
  ctx.save();
  ctx.translate(x, y);

  // Dark pit shadow
  const pitGrad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius + 24);
  pitGrad.addColorStop(0, "rgba(0, 229, 255, 0.12)");
  pitGrad.addColorStop(0.7, "rgba(6, 22, 40, 0.85)");
  pitGrad.addColorStop(1, "rgba(2, 10, 22, 0)");
  ctx.fillStyle = pitGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 24, 0, Math.PI * 2);
  ctx.fill();

  // Outer recessed stator ring
  ctx.strokeStyle = "rgba(70, 105, 130, 0.32)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Slow background rotor blades
  ctx.save();
  ctx.rotate(ambientTime * 0.25);
  ctx.fillStyle = "rgba(28, 48, 68, 0.52)";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(radius - 10, -14);
    ctx.lineTo(radius - 6, 10);
    ctx.lineTo(18, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Dim center hub
  ctx.fillStyle = "rgba(18, 36, 54, 0.8)";
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPipe(pipe) {
  const { points, radius } = pipe;
  if (points.length < 2) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Dark outer casing shadow
  ctx.strokeStyle = "#0a1622";
  ctx.lineWidth = radius * 2 + 4;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Metallic grey pipe body
  ctx.strokeStyle = "#3a4f63";
  ctx.lineWidth = radius * 2;
  ctx.stroke();

  // Specular metallic highlight ridge
  ctx.strokeStyle = "#6c869e";
  ctx.lineWidth = Math.max(2, radius * 0.55);
  ctx.stroke();

  // Subtle flowing cyan coolant core line
  ctx.setLineDash([12, 16]);
  ctx.lineDashOffset = -ambientTime * 32;
  ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Bolted flange collars at each bend/joint
  for (const pt of points) {
    ctx.fillStyle = "#52697d";
    ctx.strokeStyle = "#172534";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawPipeNetwork() {
  for (const pipe of PIPE_NETWORKS) {
    drawPipe(pipe);
  }
}

function drawMetalPlatform(platform) {
  const { x, y, w, h } = platform;

  // Drop shadow over water pit
  ctx.fillStyle = "rgba(0, 6, 14, 0.55)";
  ctx.fillRect(x + 4, y + 6, w, h);

  // Metallic deck gradient
  const deckGrad = ctx.createLinearGradient(x, y, x, y + h);
  deckGrad.addColorStop(0, "#2c3d4f");
  deckGrad.addColorStop(0.5, "#1f2e3d");
  deckGrad.addColorStop(1, "#15212e");
  ctx.fillStyle = deckGrad;
  ctx.fillRect(x, y, w, h);

  // Grated walkway slots
  ctx.strokeStyle = "rgba(0, 229, 255, 0.14)";
  ctx.lineWidth = 1;
  for (let gx = x + 10; gx < x + w - 6; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, y + 6);
    ctx.lineTo(gx, y + h - 6);
    ctx.stroke();
  }

  // Cyan guide rails along platform perimeter
  ctx.strokeStyle = "rgba(0, 229, 255, 0.48)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  // Corner anchor bolts
  const bolts = [
    [x + 6, y + 6],
    [x + w - 6, y + 6],
    [x + 6, y + h - 6],
    [x + w - 6, y + h - 6]
  ];
  ctx.fillStyle = "#6e88a0";
  for (const [bx, by] of bolts) {
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHydroTurbine(turbine) {
  const { x, y, radius, spinAngle, label } = turbine;
  const lightLevel = getFacilityLightLevel();
  const lightColor = emergencyPowerSystem.failureActive && emergencyPowerSystem.backupActive
    ? "255, 179, 105"
    : getEnvironmentMood().rays;
  const surgeIntensity = Math.max(
    0,
    (torqueSystem.currentTorque - torqueSystem.baseTorque) /
      (torqueSystem.peakTorque - torqueSystem.baseTorque)
  );
  const rumble =
    torqueSystem.phase === "warning"
      ? 0.9
      : surgeIntensity * 2.4;
  const vibX = rumble > 0.05 ? Math.sin(ambientTime * 48 + x) * rumble : 0;
  const vibY = rumble > 0.05 ? Math.cos(ambientTime * 54 + y) * rumble : 0;

  ctx.save();
  ctx.translate(x + vibX, y + vibY);

  // Glowing cyan/amber water discharge halo (intensifies during backspin surge)
  const waterGlow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius + 30 + surgeIntensity * 16);
  waterGlow.addColorStop(
    0,
    surgeIntensity > 0.35
      ? `rgba(255, 165, 65, ${(0.28 + surgeIntensity * 0.18) * lightLevel})`
      : `rgba(${lightColor}, ${0.28 * lightLevel})`
  );
  waterGlow.addColorStop(0.7, `rgba(0, 175, 220, ${0.12 * lightLevel})`);
  waterGlow.addColorStop(1, "rgba(0, 229, 255, 0)");
  ctx.fillStyle = waterGlow;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 30 + surgeIntensity * 16, 0, Math.PI * 2);
  ctx.fill();

  // Pre-surge / surge warning ring around turbine
  if (torqueSystem.phase === "warning" || surgeIntensity > 0.2) {
    const ringAlpha =
      torqueSystem.phase === "warning"
        ? 0.35 + 0.35 * Math.sin(ambientTime * 10)
        : 0.45 * surgeIntensity;
    ctx.strokeStyle =
      torqueSystem.phase === "surge"
        ? `rgba(255, 95, 70, ${ringAlpha})`
        : `rgba(255, 184, 51, ${ringAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Armored outer metallic casing
  const casingGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  casingGrad.addColorStop(0, "#4c6278");
  casingGrad.addColorStop(0.5, "#283848");
  casingGrad.addColorStop(1, "#182430");
  ctx.fillStyle = casingGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#6e89a3";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner dark turbine basin
  ctx.fillStyle = "#061526";
  ctx.beginPath();
  ctx.arc(0, 0, radius - 10, 0, Math.PI * 2);
  ctx.fill();

  // Rotating hydroelectric blades
  ctx.save();
  ctx.rotate(spinAngle);
  const bladeCount = 6;
  for (let i = 0; i < bladeCount; i++) {
    ctx.rotate((Math.PI * 2) / bladeCount);
    const bladeGrad = ctx.createLinearGradient(0, -7, radius - 12, 7);
    bladeGrad.addColorStop(0, "#6f8aa3");
    bladeGrad.addColorStop(1, "#293b4d");
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(10, -5);
    ctx.lineTo(radius - 13, -10);
    ctx.lineTo(radius - 11, 6);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();

    // Cyan energy edge along blade tip
    ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(radius - 14, -9);
    ctx.lineTo(radius - 12, 5);
    ctx.stroke();
  }
  ctx.restore();

  // Central glowing cyan hydro-core
  const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  coreGrad.addColorStop(0, `rgba(200, 251, 255, ${0.45 + lightLevel * 0.5})`);
  coreGrad.addColorStop(0.45, `rgba(0, 229, 255, ${0.35 + lightLevel * 0.55})`);
  coreGrad.addColorStop(1, "#0b3854");
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  // Metallic center cap ring
  ctx.strokeStyle = "#8aa5bd";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Outer housing rivets
  ctx.fillStyle = "#8fa8bf";
  for (let i = 0; i < 12; i++) {
    const rAngle = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.arc(Math.cos(rAngle) * (radius - 5), Math.sin(rAngle) * (radius - 5), 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Turbine identifier stencil
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.fillStyle = "rgba(184, 236, 255, 0.78)";
  ctx.textAlign = "center";
  ctx.fillText(label, 0, radius + 14);
  ctx.textAlign = "left";

  ctx.restore();
}

function drawPressureChamber(chamber) {
  const { x, y, w, h, label, phase } = chamber;

  // Metallic armored shell
  const tankGrad = ctx.createLinearGradient(x, y, x + w, y);
  tankGrad.addColorStop(0, "#243546");
  tankGrad.addColorStop(0.45, "#465c72");
  tankGrad.addColorStop(1, "#1b2938");
  ctx.fillStyle = tankGrad;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "#627d96";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  // Horizontal reinforcement bands
  ctx.fillStyle = "#172330";
  ctx.fillRect(x - 2, y + 14, w + 4, 8);
  ctx.fillRect(x - 2, y + h - 22, w + 4, 8);

  // Glowing cyan pressure viewport window
  const winX = x + 18;
  const winY = y + 34;
  const winW = w - 36;
  const winH = h - 68;
  const glowLevel = 0.65 + Math.sin(ambientTime * 2.3 + phase) * 0.2;

  const fluidGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  fluidGrad.addColorStop(0, `rgba(0, 229, 255, ${0.35 * glowLevel})`);
  fluidGrad.addColorStop(0.5, `rgba(0, 195, 240, ${0.75 * glowLevel})`);
  fluidGrad.addColorStop(1, "rgba(0, 90, 130, 0.9)");
  ctx.fillStyle = fluidGrad;
  ctx.fillRect(winX, winY, winW, winH);

  // Animated pressure fluid level line
  const waveY = winY + 10 + Math.sin(ambientTime * 2.8 + phase) * 3;
  ctx.strokeStyle = "#a6f7ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(winX, waveY);
  ctx.lineTo(winX + winW, waveY);
  ctx.stroke();

  ctx.strokeStyle = "#0e1a26";
  ctx.lineWidth = 2;
  ctx.strokeRect(winX, winY, winW, winH);

  // Analog pressure gauge dial on top band
  const gaugeX = x + w / 2;
  const gaugeY = y + 18;
  ctx.fillStyle = "#091522";
  ctx.beginPath();
  ctx.arc(gaugeX, gaugeY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const needleAngle = -Math.PI * 0.75 + Math.sin(ambientTime * 1.9 + phase) * 0.55;
  ctx.strokeStyle = "#ff6b4a";
  ctx.beginPath();
  ctx.moveTo(gaugeX, gaugeY);
  ctx.lineTo(gaugeX + Math.cos(needleAngle) * 6, gaugeY + Math.sin(needleAngle) * 6);
  ctx.stroke();

  // Label
  ctx.font = 'bold 10px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#9adbf0";
  ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + h - 8);
  ctx.textAlign = "left";
}

function drawElectricalCoil(coil) {
  const { x, y, w, h, phase } = coil;
  const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 4.2 + phase);
  const lightLevel = getFacilityLightLevel();
  const coilColor = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive ? "255, 179, 105" : "255, 104, 120"
    : getEnvironmentMood().rays;

  // Coil illumination follows the facility supply while retaining a visible outline.
  const aura = ctx.createRadialGradient(
    x + w / 2,
    y + h / 2,
    4,
    x + w / 2,
    y + h / 2,
    w * 1.6
  );
  aura.addColorStop(0, `rgba(${coilColor}, ${(0.18 + pulse * 0.14) * lightLevel})`);
  aura.addColorStop(1, "rgba(0, 229, 255, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(x - 24, y - 18, w + 48, h + 36);

  // Top & bottom mounting caps
  ctx.fillStyle = "#2b3d4f";
  ctx.strokeStyle = "#6c869e";
  ctx.lineWidth = 1.2;
  ctx.fillRect(x, y, w, 10);
  ctx.strokeRect(x, y, w, 10);
  ctx.fillRect(x, y + h - 10, w, 10);
  ctx.strokeRect(x, y + h - 10, w, 10);

  // Glowing energy core rod dims and shifts hue with the facility supply.
  ctx.fillStyle = `rgba(${coilColor}, ${(0.38 + pulse * 0.42) * lightLevel})`;
  ctx.fillRect(x + w / 2 - 4, y + 10, 8, h - 20);

  // Metallic induction rings
  for (let ry = y + 16; ry <= y + h - 16; ry += 10) {
    ctx.fillStyle = "#5c7388";
    ctx.fillRect(x + 2, ry - 2, w - 4, 4);
    ctx.fillStyle = `rgba(190, 244, 255, ${(0.3 + pulse * 0.35) * lightLevel})`;
    ctx.fillRect(x + 6, ry - 1, w - 12, 2);
  }
}

function drawCorridorWall(wall) {
  const { x, y, w, h, style } = wall;

  // Pressure chambers and electrical coils have their own detailed renderers
  if (style === "chamber" || style === "coil") {
    return;
  }

  if (style === "housing") {
    // Structural frame behind circular turbines
    ctx.strokeStyle = "rgba(0, 229, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    return;
  }

  // Metallic bulkhead or cover pillar
  const wallGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  wallGrad.addColorStop(0, "#314559");
  wallGrad.addColorStop(0.5, "#1f3040");
  wallGrad.addColorStop(1, "#13202c");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x, y, w, h);

  // Beveled industrial border
  ctx.strokeStyle = "#5b768f";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  // Subtle cyan edge highlight for stealth visibility
  ctx.strokeStyle = "rgba(0, 229, 255, 0.36)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

  // Hazard stripe band on pillars
  if (style === "pillar") {
    ctx.fillStyle = "rgba(0, 229, 255, 0.16)";
    ctx.fillRect(x + 4, y + h - 16, w - 8, 8);
  }
}

function drawPerimeterBulkheads() {
  ctx.fillStyle = "#122130";
  // Left & right containment walls
  ctx.fillRect(0, 42, PLAY_BOUNDS.left, CANVAS_HEIGHT - 84);
  ctx.fillRect(PLAY_BOUNDS.right, 42, CANVAS_WIDTH - PLAY_BOUNDS.right, CANVAS_HEIGHT - 84);
  // Top & bottom containment walls
  ctx.fillRect(0, 42, CANVAS_WIDTH, PLAY_BOUNDS.top - 42);
  ctx.fillRect(0, PLAY_BOUNDS.bottom, CANVAS_WIDTH, CANVAS_HEIGHT - 42 - PLAY_BOUNDS.bottom);

  ctx.strokeStyle = "rgba(0, 229, 255, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    PLAY_BOUNDS.left,
    PLAY_BOUNDS.top,
    PLAY_BOUNDS.right - PLAY_BOUNDS.left,
    PLAY_BOUNDS.bottom - PLAY_BOUNDS.top
  );
}

function drawWarningLight(light) {
  const { x, y, color, phase } = light;
  const blinkRate = emergencyPowerSystem.failureActive ? 7.5 : 3.6;
  const warningColor = emergencyPowerSystem.failureActive
    ? emergencyPowerSystem.backupActive ? "#ffca65" : "#ff5c6c"
    : emergencyPowerSystem.powerRestoredTimer > 0
      ? "#8effd0"
      : color;
  const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ambientTime * blinkRate + phase));

  // Glow halo
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 22);
  glow.addColorStop(0, warningColor);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.save();
  ctx.globalAlpha = blink * 0.55;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();

  // Light fixture dome
  ctx.globalAlpha = 0.4 + blink * 0.6;
  ctx.fillStyle = warningColor;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#1c2c3b";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawIndicatorPanel(panel) {
  const { x, y, w, h, phase } = panel;

  ctx.fillStyle = "#0b1928";
  ctx.strokeStyle = "#48637a";
  ctx.lineWidth = 1.2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  const vertical = h > w;
  const bars = 4;

  for (let i = 0; i < bars; i++) {
    const active = Math.sin(ambientTime * 2.5 + phase + i * 0.9) > -0.35;
    ctx.fillStyle = active ? (i === 3 ? "#ffb833" : "#00e5ff") : "#1b3347";
    if (vertical) {
      ctx.fillRect(x + 4, y + 5 + i * 10, w - 8, 6);
    } else {
      ctx.fillRect(x + 4 + i * 6, y + 5, 4, h - 10);
    }
  }
}

function drawWaterParticles() {
  ctx.save();
  for (const particle of waterParticles) {
    const swayX = Math.sin(ambientTime * particle.driftFreq + particle.phase) * particle.driftAmp;
    const px = particle.x + swayX;

    if (particle.kind === "bubble") {
      ctx.globalAlpha = particle.alpha * particle.depth;
      ctx.strokeStyle = "rgba(183, 244, 255, 0.9)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(px, particle.y, particle.radius * 0.78, particle.radius, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px - particle.radius * 0.28, particle.y - particle.radius * 0.35, 0.7, 0, Math.PI * 2);
      ctx.fillStyle = "#e4fcff";
      ctx.fill();
    } else if (particle.kind === "debris") {
      const visibility = 0.5 + 0.5 * Math.sin(ambientTime * 0.45 + particle.phase);
      ctx.save();
      ctx.globalAlpha = particle.alpha * particle.depth * (0.45 + visibility * 0.35);
      ctx.translate(px, particle.y);
      ctx.rotate(ambientTime * 0.16 + particle.phase);
      ctx.fillStyle = "rgba(145, 177, 188, 0.8)";
      ctx.beginPath();
      ctx.moveTo(-particle.radius, -particle.radius * 0.35);
      ctx.lineTo(particle.radius * 0.65, -particle.radius);
      ctx.lineTo(particle.radius, particle.radius * 0.55);
      ctx.lineTo(-particle.radius * 0.55, particle.radius);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.globalAlpha = particle.alpha * particle.depth;
      ctx.beginPath();
      ctx.arc(px, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fillStyle = particle.isCyanMote ? "#00e5ff" : "#aaf0ff";
      ctx.fill();
    }
  }
  ctx.restore();
}

function traceSpotlightCone(halfAngle) {
  const { x, y, angle, range } = spotlight;
  ctx.moveTo(x, y);
  ctx.arc(x, y, range, angle - halfAngle, angle + halfAngle);
  ctx.closePath();
}

function drawSpotlightSystem() {
  const { x, y, angle, halfAngle, softEdge, range } = spotlight;
  const playHeight = CANVAS_HEIGHT - 84;
  const lightingMultiplier = emergencyPowerSystem.lightingMultiplier;

  ctx.save();

  // Clip spotlight effects strictly inside the playable turbine chamber (between HUD bars)
  ctx.beginPath();
  ctx.rect(0, 42, CANVAS_WIDTH, playHeight);
  ctx.clip();

  // 1. Darken surroundings outside the spotlight using two soft-stepped even-odd fills
  ctx.fillStyle = `rgba(1, 7, 16, ${0.52 * lightingMultiplier})`;
  ctx.beginPath();
  ctx.rect(0, 42, CANVAS_WIDTH, playHeight);
  traceSpotlightCone(halfAngle + softEdge);
  ctx.fill("evenodd");

  ctx.fillStyle = `rgba(1, 7, 16, ${0.36 * lightingMultiplier})`;
  ctx.beginPath();
  ctx.rect(0, 42, CANVAS_WIDTH, playHeight);
  traceSpotlightCone(halfAngle);
  ctx.fill("evenodd");

  // 2. Illuminate the interior of the spotlight cone
  const beamGrad = ctx.createRadialGradient(x, y, 10, x, y, range);
  beamGrad.addColorStop(0, "rgba(180, 252, 255, 0.30)");
  beamGrad.addColorStop(0.45, "rgba(0, 229, 255, 0.14)");
  beamGrad.addColorStop(1, "rgba(0, 229, 255, 0.02)");

  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  traceSpotlightCone(halfAngle);
  ctx.fill();

  // Subtle beam edge lines
  ctx.strokeStyle = "rgba(140, 248, 255, 0.28)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle - halfAngle) * range, y + Math.sin(angle - halfAngle) * range);
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle + halfAngle) * range, y + Math.sin(angle + halfAngle) * range);
  ctx.stroke();

  // Central rotating periscope scanner emitter hub
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(10, 28, 46, 0.9)";
  ctx.strokeStyle = "rgba(0, 229, 255, 0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#9ef8ff";
  ctx.beginPath();
  ctx.arc(5, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawExitGate() {
  const { x, y, radius, active, pulse } = EXIT_GATE;
  const glow = active ? 0.65 + 0.35 * Math.sin(pulse) : 0.2;

  ctx.save();
  ctx.translate(x, y);

  if (active) {
    const portalGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, radius + 22);
    portalGlow.addColorStop(0, `rgba(0, 255, 195, ${0.42 * glow})`);
    portalGlow.addColorStop(1, "rgba(0, 255, 195, 0)");
    ctx.fillStyle = portalGlow;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer hatch frame
  ctx.fillStyle = active ? "#083038" : "#14202d";
  ctx.strokeStyle = active ? "#00ffc3" : "#4a5f75";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner rotating airlock ring when active
  ctx.save();
  if (active) {
    ctx.rotate(ambientTime * 1.4);
  }
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = active ? "#8cffe6" : "rgba(255, 110, 90, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Center core
  ctx.fillStyle = active ? "#00ffc3" : "#ff5c6c";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = active ? "#8cffe6" : "#ff9aa4";
  ctx.fillText(active ? "EXIT OPEN" : "LOCKED", 0, radius + 12);
  ctx.restore();
}

function drawEnergyEmitter() {
  const { x, y, dir, radius } = ENERGY_EMITTER;
  const angle = (dir * Math.PI) / 2;

  ctx.save();
  ctx.translate(x, y);

  // Cyan source glow
  const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, radius + 14);
  glow.addColorStop(0, "rgba(0, 245, 255, 0.45)");
  glow.addColorStop(1, "rgba(0, 245, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);
  ctx.fillStyle = "#26394c";
  ctx.strokeStyle = "#7ea6c4";
  ctx.lineWidth = 1.6;
  drawRoundedRectPath(-radius, -radius, radius * 2, radius * 2, 4);
  ctx.fill();
  ctx.stroke();

  // Emitter lens nozzle
  ctx.fillStyle = "#00f5ff";
  ctx.fillRect(4, -4, radius - 2, 8);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.save();
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = "#8ceeff";
  ctx.fillText("EMITTER", x, y - radius - 6);
  ctx.restore();
}

function drawPrisms() {
  for (const prism of PRISMS) {
    const { x, y, radius, orientation, id } = prism;
    const isNearby = puzzleState.nearbyPrism === prism;
    const aligned = orientation === prism.targetOrientation;
    const angle = prism.rotationAngle;

    ctx.save();
    ctx.translate(x, y);

    // Interaction range highlight when player is close enough
    if (isNearby) {
      const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 7);
      ctx.strokeStyle = `rgba(0, 255, 220, ${0.55 + pulse * 0.4})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Metallic pedestal base
    ctx.fillStyle = "#223447";
    ctx.strokeStyle = aligned ? "#00ffc3" : (isNearby ? "#00ffe0" : "#6c8ca8");
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotatable crystal prism & directional nozzle
    ctx.save();
    ctx.rotate(angle);

    // Directional output facet / guide arrow
    ctx.fillStyle = "#00e5ff";
    ctx.beginPath();
    ctx.moveTo(radius + 4, 0);
    ctx.lineTo(4, -6);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();

    // Crystal diamond core
    ctx.fillStyle = "#b8fbff";
    ctx.strokeStyle = "#00f5ff";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-7, 0);
    ctx.lineTo(0, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = aligned ? "#00ffc3" : "rgba(255, 184, 51, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-radius - 7, 0);
    ctx.lineTo(-radius - 2, 0);
    ctx.stroke();

    ctx.restore();

    // Prism ID & nearby [E] prompt
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = aligned ? "#00ffc3" : (isNearby ? "#8cffef" : "rgba(184, 236, 255, 0.85)");
    ctx.fillText(`${id} ${aligned ? "ALIGNED" : "ROTATE"}`, 0, radius + 11);

    if (isNearby) {
      ctx.fillStyle = "rgba(3, 22, 36, 0.9)";
      drawRoundedRectPath(-34, -radius - 23, 68, 16, 3);
      ctx.fill();
      ctx.strokeStyle = "#00ffe0";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = 'bold 9px Consolas, "Courier New", monospace';
      ctx.fillStyle = "#b8fff5";
      ctx.fillText("[E] ROTATE", 0, -radius - 12);
    }

    ctx.restore();
  }
}

function drawSafeCorridor() {
  ctx.save();
  ctx.lineCap = "round";

  for (const segment of SAFE_CORRIDOR_SEGMENTS) {
    const active = PRISMS.slice(0, segment.requiredAlignments).every(
      (prism) => prism.orientation === prism.targetOrientation
    );
    ctx.strokeStyle = active ? "rgba(0, 255, 195, 0.2)" : "rgba(255, 92, 108, 0.11)";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();

    ctx.strokeStyle = active ? "rgba(0, 255, 195, 0.72)" : "rgba(255, 120, 130, 0.36)";
    ctx.lineWidth = 2;
    ctx.setLineDash(active ? [] : [5, 6]);
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();
  }

  for (let index = 0; index < CHECKPOINTS.length; index += 1) {
    const checkpoint = CHECKPOINTS[index];
    const active = index < gameState.checkpointsReached;
    const next = index === gameState.checkpointsReached;
    const pulse = next ? 0.5 + 0.5 * Math.sin(ambientTime * 5) : 0;
    ctx.fillStyle = active
      ? "rgba(0, 255, 195, 0.24)"
      : `rgba(255, 184, 51, ${0.1 + pulse * 0.08})`;
    ctx.strokeStyle = active ? "#00ffc3" : (next ? "#ffca65" : "rgba(184, 236, 255, 0.42)");
    ctx.lineWidth = active || next ? 2 : 1;
    ctx.beginPath();
    ctx.arc(checkpoint.x, checkpoint.y, checkpoint.radius + pulse * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? "#00ffc3" : "#d8f3ff";
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(active ? "ACTIVE" : checkpoint.id, checkpoint.x, checkpoint.y);
  }

  ctx.setLineDash([]);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

function drawPressureZones() {
  ctx.save();
  for (const zone of PRESSURE_ZONES) {
    const active = pressureSystem.activeZone === zone;
    const pulse = 0.5 + 0.5 * Math.sin(pressureSystem.pulseTime * 3);
    ctx.fillStyle = active
      ? `rgba(255, 92, 108, ${0.08 + pulse * 0.04})`
      : "rgba(255, 92, 108, 0.035)";
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    if (active) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(zone.x, zone.y, zone.w, zone.h);
      ctx.clip();
      ctx.globalAlpha = 0.12 + pulse * 0.1;
      ctx.strokeStyle = "#ffd1c9";
      ctx.lineWidth = 1;
      for (let band = 0; band < 3; band += 1) {
        ctx.beginPath();
        for (let step = 0; step <= 6; step += 1) {
          const progress = step / 6;
          const x = zone.x + progress * zone.w;
          const y = zone.y + zone.h * (0.2 + band * 0.25) +
            Math.sin(pressureSystem.pulseTime * 2.4 + progress * 7 + band) * (1.5 + pulse);
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = active ? `rgba(255, 110, 115, ${0.55 + pulse * 0.35})` : "rgba(255, 145, 130, 0.3)";
    ctx.lineWidth = active ? 2 : 1;
    ctx.setLineDash(active ? [] : [5, 6]);
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
    ctx.setLineDash([]);
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = active ? "#ffd5cf" : "rgba(255, 190, 180, 0.72)";
    ctx.fillText(`${zone.id} ${zone.pressure}%`, zone.x + zone.w / 2, zone.y + 10);
  }

  for (const zone of PRESSURE_SAFE_ZONES) {
    ctx.strokeStyle = "rgba(0, 255, 195, 0.28)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  if (gameState.pressure >= 45) {
    const pulse = 0.5 + 0.5 * Math.sin(pressureSystem.pulseTime * 5);
    ctx.strokeStyle = `rgba(255, 120, 110, ${(gameState.pressure / 100) * (0.12 + pulse * 0.12)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26 + pulse * 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (pressureSystem.activeZone) {
    for (let index = 0; index < 3; index += 1) {
      const rise = (pressureSystem.pulseTime * 24 + index * 13) % 42;
      const bubbleX = player.x + Math.sin(pressureSystem.pulseTime * 2 + index * 2) * (8 + index * 3);
      ctx.globalAlpha = 0.45 - rise / 110;
      ctx.strokeStyle = "#9befff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bubbleX, player.y - rise, 2 + (index % 2), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawEnergyReceiver() {
  const { x, y, radius, active, glowLevel } = ENERGY_RECEIVER;
  const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 5);

  ctx.save();
  ctx.translate(x, y);

  // Glowing activation halo
  const haloRadius = radius + 14 + glowLevel * 18;
  const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, haloRadius);
  if (active) {
    halo.addColorStop(0, `rgba(0, 255, 195, ${0.55 + pulse * 0.25})`);
    halo.addColorStop(0.6, "rgba(0, 255, 195, 0)");
  } else {
    halo.addColorStop(0, "rgba(255, 92, 108, 0.35)");
    halo.addColorStop(0.6, "rgba(255, 255, 255, 0.1)");
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  // Receiver housing
  ctx.fillStyle = active ? "#0e3b44" : "#1f3042";
  ctx.strokeStyle = active ? "#00ffc3" : "#5e7d99";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner collector prongs
  ctx.save();
  ctx.rotate(active ? ambientTime * 2.4 : 0);
  ctx.strokeStyle = active ? "#a8ffeb" : "#527391";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(radius - 3, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Core crystal
  ctx.fillStyle = active ? "#b8fff0" : "#2d4c66";
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = active ? "#8cffe6" : "#8eb8d4";
  ctx.fillText(active ? "RECEIVER ON" : "RECEIVER", 0, radius + 12);

  ctx.restore();
}

function drawEnergyBeam() {
  const { beamSegments, beamImpact, solved } = puzzleState;
  if (beamSegments.length === 0) return;

  const flicker = 0.85 + 0.15 * Math.sin(ambientTime * 16);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Outer glowing beam sheath
  ctx.strokeStyle = solved
    ? `rgba(0, 255, 195, ${0.38 * flicker})`
    : `rgba(0, 229, 255, ${0.32 * flicker})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (const seg of beamSegments) {
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
  }
  ctx.stroke();

  // Mid energy beam
  ctx.strokeStyle = solved ? "#00ffc3" : "#00e5ff";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Bright plasma core
  ctx.strokeStyle = "#e6ffff";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Impact spark at wall or receiver
  if (beamImpact) {
    const sparkGrad = ctx.createRadialGradient(
      beamImpact.x,
      beamImpact.y,
      1,
      beamImpact.x,
      beamImpact.y,
      beamImpact.isReceiver ? 16 : 10
    );
    sparkGrad.addColorStop(0, "#ffffff");
    sparkGrad.addColorStop(0.5, solved ? "rgba(0, 255, 195, 0.8)" : "rgba(0, 229, 255, 0.7)");
    sparkGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.fillStyle = sparkGrad;
    ctx.beginPath();
    ctx.arc(beamImpact.x, beamImpact.y, beamImpact.isReceiver ? 16 : 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTorqueEnvironmentalPulse() {
  const surgeIntensity = Math.max(
    0,
    (torqueSystem.currentTorque - torqueSystem.baseTorque) /
      (torqueSystem.peakTorque - torqueSystem.baseTorque)
  );
  if (surgeIntensity <= 0.04 && torqueSystem.phase !== "warning") {
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 42, CANVAS_WIDTH, CANVAS_HEIGHT - 84);
  ctx.clip();

  // Brief chamber-wide cyan/amber energy tint during surge
  if (surgeIntensity > 0.04) {
    const flashAlpha = 0.05 * surgeIntensity * (0.65 + 0.35 * Math.sin(ambientTime * 8));
    ctx.fillStyle = `rgba(255, 145, 55, ${flashAlpha})`;
    ctx.fillRect(0, 42, CANVAS_WIDTH, CANVAS_HEIGHT - 84);

    // Expanding hydrodynamic wave rings from both turbines
    const pulseRadius = 60 + torqueSystem.pulsePhase * 180;
    const ringAlpha = (1 - torqueSystem.pulsePhase) * 0.28 * surgeIntensity;
    ctx.strokeStyle = `rgba(0, 235, 255, ${ringAlpha})`;
    ctx.lineWidth = 2;
    for (const turbine of TURBINES) {
      ctx.beginPath();
      ctx.arc(turbine.x, turbine.y, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawStatusBanner(text, y, bgColor, borderColor, textColor) {
  const boxW = 360;
  const boxH = 26;
  const boxX = (CANVAS_WIDTH - boxW) / 2;

  ctx.save();
  ctx.fillStyle = bgColor;
  drawRoundedRectPath(boxX, y, boxW, boxH, 4);
  ctx.fill();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = 'bold 12px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;
  ctx.fillText(text, CANVAS_WIDTH / 2, y + boxH / 2);
  ctx.restore();
}

function drawAlertBanners() {
  let nextY = 50;

  if (checkpointFeedbackTimer > 0) {
    drawStatusBanner(
      `CHECKPOINT ${gameState.checkpointsReached}/${CHECKPOINTS.length} ACTIVATED — RESPAWN POINT UPDATED`,
      nextY,
      "rgba(6, 46, 48, 0.9)",
      "#00ffc3",
      "#c8fff2"
    );
    nextY += 32;
  }

  if (gameState.gameStatus === "campaignComplete") {
    drawStatusBanner(
      "CAMPAIGN COMPLETE — ALL SECTORS CLEARED (R: RESTART)",
      nextY,
      "rgba(6, 46, 48, 0.92)",
      "#00ffc3",
      "#c8fff2"
    );
    return;
  }

  // 1. Sentry / Game Over warning banner
  if (sentryAlertActive || gameState.gameStatus === "gameOver") {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 8);
    drawStatusBanner(
      gameState.gameStatus === "gameOver"
        ? "HULL CRITICAL — GAME OVER (PRESS R TO RESET)"
        : securitySystem.warningMessage || "WARNING: SENTRY DETECTION ZONE BREACHED!",
      nextY,
      gameState.gameStatus === "gameOver"
        ? "rgba(65, 8, 18, 0.92)"
        : `rgba(55, 10, 18, ${0.78 + pulse * 0.16})`,
      gameState.gameStatus === "gameOver"
        ? "#ff4d5a"
        : `rgba(255, 80, 95, ${0.65 + pulse * 0.35})`,
      "#ffdce0"
    );
    nextY += 32;
  }

  // 2. Torque pre-surge / active backspin surge warning banner
  if (torqueSystem.phase === "warning") {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 10);
    drawStatusBanner(
      "CAUTION: TURBINE SURGE IMMINENT!",
      nextY,
      `rgba(48, 32, 6, ${0.8 + pulse * 0.14})`,
      `rgba(255, 184, 51, ${0.65 + pulse * 0.35})`,
      "#ffefc2"
    );
    nextY += 32;
  } else if (torqueSystem.phase === "surge") {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 12);
    drawStatusBanner(
      `TORQUE WARNING: BACKSPIN SURGE (${gameState.torque}%)`,
      nextY,
      `rgba(58, 22, 8, ${0.82 + pulse * 0.14})`,
      `rgba(255, 120, 55, ${0.7 + pulse * 0.3})`,
      "#ffe2d1"
    );
    nextY += 32;
  }

  if (gameState.pressure >= pressureSystem.warningThreshold) {
    const pulse = 0.5 + 0.5 * Math.sin(pressureSystem.pulseTime * 8);
    drawStatusBanner(
      `HIGH HYDROSTATIC PRESSURE // ${gameState.pressure}% // MOVEMENT RESISTED`,
      nextY,
      `rgba(58, 18, 24, ${0.82 + pulse * 0.12})`,
      `rgba(255, 105, 110, ${0.65 + pulse * 0.3})`,
      "#ffe2e2"
    );
    nextY += 32;
  }

  // 3. Puzzle solved banner
  if (puzzleState.solved) {
    drawStatusBanner(
      gameState.gameStatus === "levelComplete"
        ? "PUZZLE SOLVED — SECTOR CLEARED! (R: REPLAY)"
        : "PUZZLE SOLVED — EXIT ACTIVATED!",
      nextY,
      "rgba(6, 46, 48, 0.9)",
      "#00ffc3",
      "#c8fff2"
    );
  }
}

function drawPuzzleUI() {
  ctx.save();

  // Short on-screen prism instruction in clear top-left corridor space
  ctx.fillStyle = "rgba(4, 18, 34, 0.84)";
  drawRoundedRectPath(24, 56, 330, 22, 4);
  ctx.fill();
  ctx.strokeStyle = puzzleState.solved ? "rgba(0, 255, 195, 0.6)" : "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '11px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.fillStyle = puzzleState.solved ? "#9effea" : "#b8ecff";
  ctx.fillText(
    puzzleState.solved
      ? "SAFE CORRIDOR ACTIVE — ENTER EXIT GATE"
      : `SAFE CORRIDOR ${puzzleState.alignedPrisms}/3 — ALIGN STALKS WITH [E]`,
    34,
    67
  );

  if (puzzleState.activationFeedback > 0) {
    const feedbackAlpha = Math.min(1, puzzleState.activationFeedback);
    ctx.globalAlpha = feedbackAlpha;
    ctx.fillStyle = "#00ffc3";
    ctx.font = 'bold 12px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillText("SAFE CORRIDOR ACTIVATED", CANVAS_WIDTH / 2, 100);
  }

  ctx.restore();
}

function drawSentry(sentry) {
  const { x, y, radius, detectionRadius, angle, playerDetected, id } = sentry;
  const stateVisual = SENTRY_STATE_VISUALS[sentry.state] || SENTRY_STATE_VISUALS.patrol;
  const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 6);

  ctx.save();
  ctx.translate(x, y);

  // Detection zone reflects awareness while remaining subdued during patrol.
  ctx.fillStyle = playerDetected
    ? `rgba(255, 45, 65, ${0.14 + pulse * 0.1})`
    : stateVisual.zoneFill;
  ctx.beginPath();
  ctx.arc(0, 0, detectionRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -ambientTime * 22;
  ctx.strokeStyle = playerDetected
    ? `rgba(255, 70, 85, ${0.7 + pulse * 0.3})`
    : stateVisual.zoneStroke;
  ctx.lineWidth = playerDetected ? 1.8 : 1.2;
  ctx.stroke();
  ctx.setLineDash([]);

  const indicatorTop = -detectionRadius - 30;
  ctx.fillStyle = "rgba(3, 14, 28, 0.92)";
  drawRoundedRectPath(-24, indicatorTop, 48, 19, 3);
  ctx.fill();
  ctx.strokeStyle = stateVisual.color;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.font = 'bold 6px Consolas, "Courier New", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = stateVisual.color;
  ctx.fillText(stateVisual.label, 0, indicatorTop + 6);
  ctx.fillStyle = "rgba(99, 131, 151, 0.55)";
  drawRoundedRectPath(-17, indicatorTop + 12, 34, 3, 1);
  ctx.fill();
  ctx.fillStyle = stateVisual.color;
  drawRoundedRectPath(-17, indicatorTop + 12, 34 * Math.max(0, Math.min(1, sentry.awareness)), 3, 1);
  ctx.fill();

  // Robotic chassis (distinct dark gunmetal & crimson/amber drone design)
  ctx.save();
  ctx.rotate(angle);

  // Four armored stabilizer prongs
  ctx.fillStyle = "#343e4a";
  ctx.strokeStyle = stateVisual.color;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillRect(radius - 4, -3, 6, 6);
    ctx.strokeRect(radius - 4, -3, 6, 6);
  }

  // Main armored drone hull
  const hullGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, radius);
  hullGrad.addColorStop(0, "#4c5866");
  hullGrad.addColorStop(0.6, "#252e38");
  hullGrad.addColorStop(1, "#12171e");
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = playerDetected ? "#ff4d5a" : stateVisual.color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hazard trim ring
  ctx.strokeStyle = "rgba(255, 184, 51, 0.65)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 5, -0.8, 0.8);
  ctx.stroke();

  // Forward crimson scanner lens
  ctx.fillStyle = playerDetected ? "#ff2e43" : stateVisual.color;
  ctx.beginPath();
  ctx.arc(5, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd6d6";
  ctx.beginPath();
  ctx.arc(6.5, -1, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Sentry label
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = playerDetected ? "#ff8a95" : stateVisual.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(id, 0, radius + 12);
  if (interferenceSystem.disruptedSentries.has(id)) {
    const staticPulse = 0.45 + 0.45 * Math.sin(ambientTime * 29);
    ctx.strokeStyle = `rgba(183, 142, 255, ${staticPulse})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7 + staticPulse * 3, -0.5, 0.5);
    ctx.stroke();
    ctx.fillStyle = `rgba(211, 176, 255, ${staticPulse})`;
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.fillText("COMMS STATIC", 0, -radius - 7);
  }
  ctx.textAlign = "left";

  ctx.restore();
}

function getSonarDetectionPosition(detection) {
  const entity = detection.entity;
  if (detection.type === "gate") {
    return { x: entity.x + entity.w / 2, y: entity.y + entity.h / 2 };
  }
  if (detection.type === "obstacle") {
    return { x: entity.x + entity.w / 2, y: entity.y + entity.h / 2 };
  }
  if (detection.type === "current" && entity.pattern !== "rotating") {
    return { x: entity.x + entity.w / 2, y: entity.y + entity.h / 2 };
  }
  return { x: entity.x, y: entity.y };
}

function drawCurrentArrow(x, y, directionX, directionY, length) {
  const endX = x + directionX * length;
  const endY = y + directionY * length;
  ctx.beginPath();
  ctx.moveTo(x - directionX * length, y - directionY * length);
  ctx.lineTo(endX, endY);
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - directionX * 4 - directionY * 3, endY - directionY * 4 + directionX * 3);
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - directionX * 4 + directionY * 3, endY - directionY * 4 - directionX * 3);
  ctx.stroke();
}

function drawInterferenceZones() {
  for (const zone of INTERFERENCE_ZONES) {
    const active = interferenceSystem.activeZone === zone;
    const recovering = interferenceSystem.recoveryZone === zone;
    const visibility = active
      ? 0.42 + interferenceSystem.intensity * 0.45
      : recovering
        ? 0.18 + interferenceSystem.intensity * 0.3
        : 0.16;
    ctx.save();
    ctx.fillStyle = `rgba(157, 105, 232, ${visibility * 0.08})`;
    ctx.strokeStyle = `rgba(193, 148, 255, ${visibility})`;
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.setLineDash(active ? [5, 4] : [3, 7]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(221, 193, 255, ${visibility})`;
    ctx.fillText(`${zone.id} // ${zone.label}`, zone.x, zone.y - zone.radius - 5);
    ctx.restore();
  }
}

function drawInterferenceEffects() {
  const zone = interferenceSystem.activeZone || interferenceSystem.recoveryZone;
  const intensity = interferenceSystem.intensity;
  if (!zone || intensity <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = intensity * 0.42;
  ctx.strokeStyle = "#bd8bff";
  ctx.lineWidth = 1;
  for (let index = 0; index < 3; index += 1) {
    const progress = (interferenceSystem.elapsed * (0.32 + index * 0.08) + index * 0.34) % 1;
    const radius = zone.radius * progress;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#d9c0ff";
  for (let index = 0; index < 12; index += 1) {
    const angle = interferenceSystem.elapsed * (0.45 + index * 0.013) + index * 2.4;
    const orbitRadius = zone.radius * (0.25 + (index % 4) * 0.17);
    const x = zone.x + Math.cos(angle) * orbitRadius;
    const y = zone.y + Math.sin(angle) * orbitRadius;
    const flicker = 0.45 + 0.55 * Math.sin(interferenceSystem.elapsed * 17 + index);
    ctx.globalAlpha = intensity * 0.5 * flicker;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (index % 3) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = intensity * 0.13;
  for (let index = 0; index < 5; index += 1) {
    const y = PLAY_BOUNDS.top +
      ((interferenceSystem.elapsed * 95 + index * 83) % (PLAY_BOUNDS.bottom - PLAY_BOUNDS.top));
    const x = (interferenceSystem.elapsed * (130 + index * 31) + index * 119) % CANVAS_WIDTH;
    ctx.fillRect(x, y, 35 + (index % 3) * 22, 1.5);
  }
  ctx.restore();
}

function drawCurrentZones() {
  for (const zone of CURRENT_ZONES) {
    const strength = getCurrentZoneStrength(zone);
    ctx.save();
    ctx.beginPath();
    if (zone.pattern === "rotating") {
      ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    } else {
      ctx.rect(zone.x, zone.y, zone.w, zone.h);
    }
    ctx.fillStyle = `rgba(35, 155, 218, ${0.025 + strength * 0.045})`;
    ctx.fill();
    ctx.clip();

    if (zone.pattern !== "rotating" && strength > 0.08) {
      ctx.strokeStyle = `rgba(185, 237, 255, ${0.045 + strength * 0.08})`;
      ctx.lineWidth = 0.8;
      for (let band = 0; band < 3; band += 1) {
        ctx.beginPath();
        for (let step = 0; step <= 6; step += 1) {
          const progress = step / 6;
          const wave = Math.sin(currentSystem.flowTime * 2.2 + progress * 8 + band) *
            (1.2 + strength * 2.2);
          const x = zone.pattern === "horizontal"
            ? zone.x + progress * zone.w
            : zone.x + zone.w * (0.18 + band * 0.3) + wave;
          const y = zone.pattern === "horizontal"
            ? zone.y + zone.h * (0.2 + band * 0.3) + wave
            : zone.y + progress * zone.h;
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    ctx.strokeStyle = `rgba(89, 205, 255, ${0.28 + strength * 0.35})`;
    ctx.fillStyle = "rgba(151, 231, 255, 0.8)";
    ctx.lineWidth = 1.2;

    if (zone.pattern === "horizontal") {
      for (let index = 0; index < 5; index += 1) {
        const y = zone.y + 7 + index * 7;
        const offset = (currentSystem.flowTime * zone.speed * 46 + index * 27) % zone.w;
        const x = zone.direction > 0 ? zone.x + offset : zone.x + zone.w - offset;
        drawCurrentArrow(x, y, zone.direction, 0, 7);
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (zone.pattern === "vertical") {
      for (let index = 0; index < 4; index += 1) {
        const x = zone.x + 7 + index * 14;
        const offset = (currentSystem.flowTime * zone.speed * 42 + index * 23) % zone.h;
        const y = zone.direction > 0 ? zone.y + offset : zone.y + zone.h - offset;
        drawCurrentArrow(x, y, 0, zone.direction, 7);
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const turbine = TURBINES[zone.turbineIndex];
      const rotationDirection = turbine.direction * Math.sign(torqueSystem.spinMultiplier || 1);
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -currentSystem.flowTime * zone.speed * rotationDirection * 12;
      for (const orbitRadius of [zone.radius * 0.42, zone.radius * 0.72]) {
        ctx.beginPath();
        ctx.arc(zone.x, zone.y, orbitRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (let index = 0; index < 6; index += 1) {
        const angle = currentSystem.flowTime * zone.speed * rotationDirection + index * Math.PI / 3;
        const orbitRadius = zone.radius * (0.42 + (index % 2) * 0.3);
        const x = zone.x + Math.cos(angle) * orbitRadius;
        const y = zone.y + Math.sin(angle) * orbitRadius;
        const flow = getCurrentFlowVector(zone, x, y);
        drawCurrentArrow(x, y, flow.x, flow.y, 6);
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = `rgba(79, 197, 250, ${0.3 + strength * 0.35})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    if (zone.pattern === "rotating") {
      ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    } else {
      ctx.rect(zone.x, zone.y, zone.w, zone.h);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(164, 230, 255, 0.8)";
    ctx.fillText(
      `${zone.id} // ${zone.label}`,
      zone.pattern === "rotating" ? zone.x : zone.x + zone.w / 2,
      zone.pattern === "rotating" ? zone.y - zone.radius - 5 : zone.y - 4
    );
    ctx.restore();
  }

  for (const zone of CURRENT_SAFE_ZONES) {
    const isActive = currentSystem.safeZone === zone;
    ctx.save();
    ctx.strokeStyle = isActive ? "rgba(121, 255, 198, 0.75)" : "rgba(121, 255, 198, 0.2)";
    ctx.lineWidth = isActive ? 1.5 : 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawTurbineCoreBoss() {
  if (!bossChallenge.active || gameState.currentLevel !== TOTAL_LEVELS) return;

  const { x, y, radius, rotorRadius } = TURBINE_CORE_BOSS;
  const pulse = 0.5 + 0.5 * Math.sin(bossChallenge.pulseTime * 3);
  const coreColor = bossChallenge.victory
    ? "#8effd0"
    : bossChallenge.stage === 3
      ? "#a5ffca"
      : bossChallenge.stage === 2
        ? "#ffb75e"
        : "#5ddcff";

  ctx.save();
  ctx.globalAlpha = 0.18 + pulse * 0.12;
  const glow = ctx.createRadialGradient(x, y, radius * 0.35, x, y, rotorRadius + 26);
  glow.addColorStop(0, coreColor);
  glow.addColorStop(1, "rgba(10, 34, 52, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, rotorRadius + 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, rotorRadius + 7 + pulse * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(177, 229, 244, 0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, rotorRadius - 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(x, y);
  ctx.rotate(bossChallenge.mechanismAngle);
  ctx.strokeStyle = coreColor;
  ctx.fillStyle = "rgba(20, 54, 72, 0.92)";
  ctx.lineWidth = 2;
  for (let blade = 0; blade < 8; blade += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(radius * 0.42, -5);
    ctx.lineTo(rotorRadius - 4, -8);
    ctx.lineTo(rotorRadius + 2, 0);
    ctx.lineTo(rotorRadius - 4, 8);
    ctx.lineTo(radius * 0.42, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(5, 22, 36, 0.96)";
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgba(94, 220, 255, ${0.22 + pulse * 0.22})`;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(198, 239, 248, 0.72)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 5 + pulse * 2, 0, Math.PI * 2);
  ctx.fillStyle = coreColor;
  ctx.fill();

  if (bossChallenge.shockwavePhase === "warning") {
    ctx.globalAlpha = 0.35 + pulse * 0.3;
    ctx.strokeStyle = "#ffcf70";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(x, y, 122, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (bossChallenge.shockwavePhase === "active") {
    ctx.globalAlpha = Math.max(
      0.18,
      1 - bossChallenge.shockwaveRadius / TURBINE_CORE_BOSS.shockwaveMaxRadius
    );
    ctx.strokeStyle = "#ffb75e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, bossChallenge.shockwaveRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSonarEffects() {
  ctx.save();

  for (const pathwayReveal of sonarSystem.revealedPathways) {
    const pathway = SONAR_PATHWAYS.find((entry) => entry.id === pathwayReveal.id);
    if (!pathway) continue;

    const alpha = Math.min(1, pathwayReveal.timer / pathwayReveal.duration);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(70, 203, 255, 0.82)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -ambientTime * 18;
    ctx.beginPath();
    ctx.moveTo(pathway.points[0].x, pathway.points[0].y);
    for (let index = 1; index < pathway.points.length; index += 1) {
      ctx.lineTo(pathway.points[index].x, pathway.points[index].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const destination = pathway.points[pathway.points.length - 1];
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#b8f2ff";
    ctx.fillText(`NAV CLUE // ${pathway.label}`, destination.x, destination.y - 12);
  }

  for (const detection of sonarSystem.detections) {
    const position = getSonarDetectionPosition(detection);
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 9);
    const analyzerLevel = getEquipmentLevel("echoAnalyzer");
    const alpha =
      Math.min(1, detection.timer / detection.duration) * (0.78 + analyzerLevel * 0.07);
    ctx.save();
    ctx.translate(detection.echoOffsetX || 0, detection.echoOffsetY || 0);
    ctx.globalAlpha = alpha;
    const detectionColor = ["sentry", "boss", "security hazard"].includes(detection.type)
      ? "#ff8d78"
      : ["gate", "generator", "turbine", "hidden"].includes(detection.type)
        ? "#ffd27b"
        : "#5edbff";
    ctx.shadowColor = detectionColor;
    ctx.shadowBlur = 9 + analyzerLevel * 2;
    ctx.strokeStyle = detectionColor;
    ctx.fillStyle = `${detectionColor}22`;
    ctx.lineWidth = 1.8 + analyzerLevel * 0.25;

    if (detection.type === "current") {
      const zone = detection.entity;
      ctx.strokeStyle = "#a8f0ff";
      if (zone.pattern === "rotating") {
        ctx.beginPath();
        ctx.arc(zone.x, zone.y, zone.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(zone.x - 4, zone.y - 4, zone.w + 8, zone.h + 8);
      }
      ctx.font = 'bold 8px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#c8f5ff";
      ctx.fillText(`FLOW // ${detection.directionLabel}`, position.x, zone.pattern === "rotating"
        ? zone.y - zone.radius - 10
        : zone.y - 9);
    } else if (detection.type === "obstacle") {
      const wall = detection.entity;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeRect(wall.x - 3, wall.y - 3, wall.w + 6, wall.h + 6);
    } else if (detection.type === "boss") {
      ctx.strokeStyle = "#ffcf70";
      ctx.fillStyle = `rgba(255, 160, 64, ${0.12 + pulse * 0.1})`;
      ctx.beginPath();
      ctx.arc(position.x, position.y, detection.entity.radius + 10 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 8px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe4a8";
      ctx.fillText(
        `TURBINE CORE ~${detection.distance}m`,
        position.x,
        position.y - detection.entity.radius - 14
      );
    } else {
      const targetRadius = detection.type === "gate"
        ? Math.max(detection.entity.w, detection.entity.h) / 2
        : detection.entity.radius || 14;
      if (detection.type === "hidden") {
        const markerSize = 9 + pulse * 2;
        ctx.beginPath();
        ctx.moveTo(position.x, position.y - markerSize);
        ctx.lineTo(position.x + markerSize, position.y);
        ctx.lineTo(position.x, position.y + markerSize);
        ctx.lineTo(position.x - markerSize, position.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (detection.type === "generator") {
        ctx.strokeRect(position.x - 9, position.y - 9, 18, 18);
        ctx.fillRect(position.x - 3, position.y - 3, 6, 6);
      } else if (detection.type === "sentry") {
        ctx.beginPath();
        ctx.moveTo(position.x, position.y - targetRadius - 3);
        ctx.lineTo(position.x + targetRadius + 4, position.y);
        ctx.lineTo(position.x, position.y + targetRadius + 3);
        ctx.lineTo(position.x - targetRadius - 4, position.y);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(position.x, position.y, targetRadius + 5 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(position.x, position.y, targetRadius + 6 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (detection.type !== "boss") {
      const labelY = detection.type === "current"
        ? position.y - (detection.entity.radius || 12) - 13
        : Math.max(50, position.y - (detection.entity.radius || 12) - 13);
      ctx.shadowBlur = 0;
      ctx.font = 'bold 7px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = detectionColor;
      ctx.fillText(`${detection.label} ~${detection.distance}m`, position.x, labelY);
    }
    ctx.restore();
  }

  for (const wave of sonarSystem.waves) {
    const progress = wave.radius / wave.range;
    const alpha = Math.max(0.08, 1 - progress);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = wave.mode === "threat"
      ? "rgba(255, 141, 120, 0.9)"
      : wave.mode === "deep"
        ? "rgba(255, 210, 123, 0.9)"
        : "rgba(75, 202, 255, 0.9)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(150, 232, 255, 0.42)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, Math.max(0, wave.radius - 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(150, 232, 255, 0.2)";
    ctx.lineWidth = 1;
    for (const fraction of [0.34, 0.68]) {
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius * fraction, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.restore();
}

function drawDepthVignette() {
  const vignette = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    240,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    540
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(1, 8, 18, 0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 42, CANVAS_WIDTH, CANVAS_HEIGHT - 84);
}

function drawStartingPad() {
  const { x, y, radius } = START_PAD;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(8, 26, 44, 0.85)";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "rgba(160, 244, 255, 0.72)";
  ctx.textAlign = "center";
  ctx.fillText("ENTRY", 0, radius + 11);
  ctx.restore();
}

function drawRoundedRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPlayer() {
  const { x, y, radius, facing, isMoving, strideTime } = player;
  const stride = isMoving ? Math.sin(strideTime) * 3.5 : 0;
  const bob = isMoving ? Math.abs(Math.cos(strideTime)) * -1.2 : Math.sin(ambientTime * 2.2) * 0.8;

  ctx.save();
  ctx.translate(x, y + bob);

  // Self-illuminating cyan aura so the explorer stays visible even in dark/changing lighting
  const auraColor =
    player.hitFlashTimer > 0
      ? "rgba(255, 65, 80, 0.55)"
      : spotlight.inBeam
        ? "rgba(255, 210, 100, 0.36)"
        : "rgba(0, 240, 255, 0.36)";
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 2.3);
  aura.addColorStop(0, auraColor);
  aura.addColorStop(0.6, "rgba(0, 229, 255, 0.14)");
  aura.addColorStop(1, "rgba(0, 229, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Subtle floor shadow ring beneath explorer
  ctx.fillStyle = "rgba(0, 10, 20, 0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 16 - bob, 11, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flip horizontally according to facing direction (upright humanoid remains recognizable)
  ctx.scale(facing, 1);

  // Rear hydro-thruster backpack
  ctx.fillStyle = "#c8e9f5";
  ctx.strokeStyle = "#082538";
  ctx.lineWidth = 1.4;
  ctx.fillRect(-10, -5, 5, 11);
  ctx.strokeRect(-10, -5, 5, 11);

  // Glowing cyan thruster vent on backpack
  ctx.fillStyle = isMoving ? "#00f5ff" : "#56cde0";
  ctx.fillRect(-11, -2, 2.5, 5);

  // Back arm
  ctx.save();
  ctx.translate(-3, -2);
  ctx.rotate((-stride * 0.14));
  ctx.fillStyle = "#bfe6f5";
  ctx.strokeStyle = "#082538";
  ctx.lineWidth = 1.2;
  ctx.fillRect(-2, 0, 4, 9);
  ctx.strokeRect(-2, 0, 4, 9);
  ctx.fillStyle = "#00f0ff";
  ctx.fillRect(-2, 7, 4, 2.5);
  ctx.restore();

  // Left & right legs with boots
  const legOffsets = [
    { ox: -3.5, swing: stride },
    { ox: 2.5, swing: -stride }
  ];
  for (const leg of legOffsets) {
    ctx.save();
    ctx.translate(leg.ox, 6);
    ctx.rotate(leg.swing * 0.12);
    ctx.fillStyle = "#e6f8ff";
    ctx.strokeStyle = "#082538";
    ctx.lineWidth = 1.3;
    ctx.fillRect(-2.2, 0, 4.4, 8);
    ctx.strokeRect(-2.2, 0, 4.4, 8);
    // Cyan armored boot trim
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(-2.2, 6, 5.2, 3);
    ctx.restore();
  }

  // Explorer armored torso / body
  const bodyGrad = ctx.createLinearGradient(-6, -6, 6, 7);
  bodyGrad.addColorStop(0, "#ffffff");
  bodyGrad.addColorStop(1, "#bfe8f7");
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = "#082538";
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(-6.5, -6, 13, 13, 3);
  ctx.fill();
  ctx.stroke();

  // Glowing cyan chest power core
  ctx.fillStyle = "#00f5ff";
  ctx.beginPath();
  ctx.arc(1.5, -0.5, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Front arm
  ctx.save();
  ctx.translate(4, -2);
  ctx.rotate(stride * 0.14);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#082538";
  ctx.lineWidth = 1.2;
  ctx.fillRect(-2, 0, 4, 9);
  ctx.strokeRect(-2, 0, 4, 9);
  ctx.fillStyle = "#00f5ff";
  ctx.fillRect(-2, 7, 4.4, 2.5);
  ctx.restore();

  // Futuristic white diving helmet
  const helmetGrad = ctx.createRadialGradient(-2, -13, 2, 0, -11, 9);
  helmetGrad.addColorStop(0, "#ffffff");
  helmetGrad.addColorStop(1, "#c7ecf8");
  ctx.fillStyle = helmetGrad;
  ctx.strokeStyle = "#082538";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -11, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet cyan collar ring
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-5.5, -5.5);
  ctx.lineTo(5.5, -5.5);
  ctx.stroke();

  // Small helmet comms antenna
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-4, -17.5);
  ctx.lineTo(-5.5, -22);
  ctx.stroke();
  ctx.fillStyle = "#00f5ff";
  ctx.beginPath();
  ctx.arc(-5.5, -22, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Bright glowing cyan visor
  ctx.fillStyle = "#00f5ff";
  drawRoundedRectPath(0.5, -14.2, 6.8, 5.8, 2.2);
  ctx.fill();

  // Crisp white visor glare highlight
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(4.8, -12.4, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHUD() {
  // Top HUD strip reflecting centralized gameState
  ctx.fillStyle = "rgba(3, 14, 28, 0.88)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, 42);

  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  ctx.lineTo(CANVAS_WIDTH, 42);
  ctx.stroke();

  ctx.font = '13px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b8ecff";

  const metrics = [
    `L${gameState.currentLevel}: ${LEVEL_CONFIGS[gameState.currentLevel - 1].name}`,
    `STATUS: ${gameState.gameStatus.toUpperCase()}`,
    `SCORE: ${gameState.score}`,
    `TORQUE: ${gameState.torque}%`,
    `VISIBILITY: ${gameState.visibility}%`,
    `HEALTH: ${gameState.playerHealth}%`
  ];

  const spacing = CANVAS_WIDTH / metrics.length;
  metrics.forEach((label, index) => {
    const textX = spacing * index + 18;
    if (index === 3) {
      // Color-code TORQUE indicator based on surge level
      if (gameState.torque >= 80) {
        ctx.fillStyle = "#ff7847";
      } else if (gameState.torque >= 60) {
        ctx.fillStyle = "#ffb833";
      } else {
        ctx.fillStyle = "#b8ecff";
      }
    } else if (index === 4) {
      // Color-code VISIBILITY indicator based on spotlight exposure
      if (gameState.visibility >= 75) {
        ctx.fillStyle = "#ffb833";
      } else if (gameState.visibility >= 45) {
        ctx.fillStyle = "#00e5ff";
      } else {
        ctx.fillStyle = "#7bc8df";
      }
    } else if (index === 5 && gameState.playerHealth <= 40) {
      ctx.fillStyle = "#ff5c6c";
    } else {
      ctx.fillStyle = "#b8ecff";
    }
    ctx.fillText(label, textX, 21);
  });

  // Bottom status bar
  ctx.fillStyle = "rgba(3, 14, 28, 0.9)";
  ctx.fillRect(0, CANVAS_HEIGHT - 42, CANVAS_WIDTH, 42);

  ctx.strokeStyle = "rgba(0, 229, 255, 0.32)";
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_HEIGHT - 42);
  ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 42);
  ctx.stroke();

  const activeDirs = [];
  if (keys.ArrowUp || keys.w) activeDirs.push("UP");
  if (keys.ArrowDown || keys.s) activeDirs.push("DOWN");
  if (keys.ArrowLeft || keys.a) activeDirs.push("LEFT");
  if (keys.ArrowRight || keys.d) activeDirs.push("RIGHT");

  ctx.font = '12px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#6fbcd4";
  const inputLabel = activeDirs.length > 0 ? activeDirs.join(" + ") : "IDLE";
  const posLabel = `POS: ${Math.round(player.x)}, ${Math.round(player.y)}`;
  ctx.fillText(`INPUT: ${inputLabel}   |   ${posLabel}`, 20, CANVAS_HEIGHT - 21);
  ctx.fillStyle = gameState.checkpointsReached === CHECKPOINTS.length ? "#00ffc3" : "#ffca65";
  ctx.fillText(`CHECKPOINTS: ${gameState.checkpointsReached}/${CHECKPOINTS.length}`, 365, CANVAS_HEIGHT - 21);
  ctx.font = 'bold 11px Consolas, "Courier New", monospace';
  ctx.fillStyle = gameState.pressure >= pressureSystem.warningThreshold ? "#ff777d" : "#9befff";
  ctx.fillText(`PRESSURE: ${gameState.pressure}%`, 555, CANVAS_HEIGHT - 21);

  ctx.textAlign = "right";
  if (sentryAlertActive) {
    ctx.fillStyle = "#ff5c6c";
    ctx.fillText(
      securitySystem.warningMessage || "WARNING // SENTRY ALERT",
      CANVAS_WIDTH - 20,
      CANVAS_HEIGHT - 21
    );
  } else {
    ctx.fillStyle = spotlight.inBeam ? "#ffb833" : "rgba(0, 229, 255, 0.78)";
    ctx.fillText(
      spotlight.inBeam ? "ALERT // IN SPOTLIGHT BEAM" : "SECTOR 01 // STEALTH SHADOW",
      CANVAS_WIDTH - 20,
      CANVAS_HEIGHT - 21
    );
  }
  ctx.textAlign = "left";
}

function isNavigationAreaExplored(x, y) {
  const column = Math.floor(x / NAVIGATION_MAP_CONFIG.cellSize);
  const row = Math.floor(y / NAVIGATION_MAP_CONFIG.cellSize);
  if (
    column < 0 ||
    column >= navigationMap.columns ||
    row < 0 ||
    row >= navigationMap.rows
  ) {
    return false;
  }
  return navigationMap.exploredCells[row * navigationMap.columns + column] === 1;
}

function drawMiniMapSymbol(x, y, type, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.2;
  if (type === "turbine") {
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "gate") {
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x, y + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 3);
    ctx.lineTo(x - 2, y + 3);
    ctx.moveTo(x + 2, y - 3);
    ctx.lineTo(x + 2, y + 3);
    ctx.stroke();
  } else if (type === "generator") {
    ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
  } else if (type === "checkpoint") {
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + 3, y);
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x, y + 3);
    ctx.stroke();
  } else if (type === "power") {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "boss") {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 3);
    ctx.lineTo(x + 3, y + 3);
    ctx.moveTo(x + 3, y - 3);
    ctx.lineTo(x - 3, y + 3);
    ctx.stroke();
  } else if (type === "objective") {
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
  } else if (type === "sentry") {
    ctx.beginPath();
    ctx.moveTo(x, y - 3.5);
    ctx.lineTo(x + 3.5, y + 2.5);
    ctx.lineTo(x - 3.5, y + 2.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMiniMap() {
  const panel = NAVIGATION_MAP_CONFIG.panel;
  if (!navigationMap.visible) {
    ctx.save();
    ctx.fillStyle = "rgba(3, 14, 28, 0.88)";
    ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
    drawRoundedRectPath(panel.x + panel.width - 80, panel.y + panel.height - 24, 68, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b8ecff";
    ctx.fillText("MAP OFF [M]", panel.x + panel.width - 46, panel.y + panel.height - 15);
    ctx.restore();
    return;
  }

  const inner = {
    x: panel.x + 6,
    y: panel.y + 18,
    width: panel.width - 12,
    height: 56
  };
  const world = {
    x: PLAY_BOUNDS.left,
    y: PLAY_BOUNDS.top,
    width: PLAY_BOUNDS.right - PLAY_BOUNDS.left,
    height: PLAY_BOUNDS.bottom - PLAY_BOUNDS.top
  };
  const scale = Math.min(inner.width / world.width, inner.height / world.height);
  const mapWidth = world.width * scale;
  const mapHeight = world.height * scale;
  const mapX = inner.x + (inner.width - mapWidth) / 2;
  const mapY = inner.y + (inner.height - mapHeight) / 2;
  const toMap = (x, y) => ({
    x: mapX + (x - world.x) * scale,
    y: mapY + (y - world.y) * scale
  });
  const objective = getCurrentNavigationObjective();
  const playerPoint = toMap(navigationMap.renderX, navigationMap.renderY);

  ctx.save();
  ctx.fillStyle = "rgba(2, 11, 22, 0.94)";
  ctx.strokeStyle = "rgba(0, 229, 255, 0.72)";
  ctx.lineWidth = 1;
  drawRoundedRectPath(panel.x, panel.y, panel.width, panel.height, 5);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#b8ecff";
  ctx.fillText("FACILITY MAP", panel.x + 8, panel.y + 11);
  ctx.textAlign = "right";
  ctx.fillStyle = "#66cde2";
  ctx.fillText("[M]", panel.x + panel.width - 8, panel.y + 11);

  ctx.save();
  ctx.beginPath();
  ctx.rect(inner.x, inner.y, inner.width, inner.height);
  ctx.clip();
  ctx.fillStyle = "rgba(3, 16, 29, 0.98)";
  ctx.fillRect(inner.x, inner.y, inner.width, inner.height);

  const cellSize = NAVIGATION_MAP_CONFIG.cellSize;
  for (let row = 0; row < navigationMap.rows; row += 1) {
    for (let column = 0; column < navigationMap.columns; column += 1) {
      if (navigationMap.exploredCells[row * navigationMap.columns + column] !== 1) {
        continue;
      }
      const left = Math.max(world.x, column * cellSize);
      const top = Math.max(world.y, row * cellSize);
      const right = Math.min(world.x + world.width, (column + 1) * cellSize);
      const bottom = Math.min(world.y + world.height, (row + 1) * cellSize);
      if (right <= left || bottom <= top) continue;
      const point = toMap(left, top);
      ctx.fillStyle = "rgba(23, 73, 94, 0.54)";
      ctx.fillRect(point.x, point.y, (right - left) * scale, (bottom - top) * scale);
    }
  }

  for (const platform of METAL_PLATFORMS) {
    if (!isNavigationAreaExplored(platform.x + platform.w / 2, platform.y + platform.h / 2)) {
      continue;
    }
    const point = toMap(platform.x, platform.y);
    ctx.strokeStyle = "rgba(101, 156, 179, 0.42)";
    ctx.strokeRect(point.x, point.y, platform.w * scale, platform.h * scale);
  }
  for (const wall of CORRIDOR_WALLS) {
    if (
      wall.hidden ||
      !isNavigationAreaExplored(wall.x + wall.w / 2, wall.y + wall.h / 2)
    ) {
      continue;
    }
    const point = toMap(wall.x, wall.y);
    ctx.fillStyle = "rgba(88, 125, 145, 0.72)";
    ctx.fillRect(point.x, point.y, wall.w * scale, wall.h * scale);
  }

  for (const turbine of TURBINES) {
    if (isNavigationAreaExplored(turbine.x, turbine.y)) {
      const point = toMap(turbine.x, turbine.y);
      drawMiniMapSymbol(point.x, point.y, "turbine", "#5de8ff");
    }
  }
  for (const gate of HYDRAULIC_GATES) {
    const x = gate.x + gate.w / 2;
    const y = gate.y + gate.h / 2;
    if (isNavigationAreaExplored(x, y)) {
      const point = toMap(x, y);
      drawMiniMapSymbol(point.x, point.y, "gate", "#ffb94e");
    }
  }
  for (const generator of EMERGENCY_GENERATORS) {
    if (isNavigationAreaExplored(generator.x, generator.y)) {
      const point = toMap(generator.x, generator.y);
      drawMiniMapSymbol(point.x, point.y, "generator", "#82ffd2");
    }
  }
  for (const sentry of SENTRIES) {
    if (isNavigationAreaExplored(sentry.x, sentry.y)) {
      const point = toMap(sentry.x, sentry.y);
      const stateVisual = SENTRY_STATE_VISUALS[sentry.state] || SENTRY_STATE_VISUALS.patrol;
      drawMiniMapSymbol(point.x, point.y, "sentry", stateVisual.color);
    }
  }
  for (const checkpoint of CHECKPOINTS) {
    if (isNavigationAreaExplored(checkpoint.x, checkpoint.y)) {
      const point = toMap(checkpoint.x, checkpoint.y);
      drawMiniMapSymbol(point.x, point.y, "checkpoint", "#ffca65");
    }
  }
  for (const node of POWER_NODES) {
    if (isNavigationAreaExplored(node.x, node.y)) {
      const point = toMap(node.x, node.y);
      drawMiniMapSymbol(point.x, point.y, "power", node.active ? "#82ffd2" : "#b8ecff");
    }
  }
  if (
    bossChallenge.active &&
    isNavigationAreaExplored(TURBINE_CORE_BOSS.x, TURBINE_CORE_BOSS.y)
  ) {
    const point = toMap(TURBINE_CORE_BOSS.x, TURBINE_CORE_BOSS.y);
    drawMiniMapSymbol(point.x, point.y, "boss", bossChallenge.victory ? "#8effd0" : "#ff9d5c");
  }

  if (objective) {
    const objectivePoint = toMap(objective.x, objective.y);
    const pulse = 0.5 + 0.5 * Math.sin(navigationMap.pulseTime * 6);
    ctx.strokeStyle = `rgba(255, 105, 213, ${0.45 + pulse * 0.45})`;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(playerPoint.x, playerPoint.y);
    ctx.lineTo(objectivePoint.x, objectivePoint.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.7 + pulse * 0.3;
    drawMiniMapSymbol(objectivePoint.x, objectivePoint.y, "objective", "#ff69d5");
    if (navigationMap.objectivePulse > 0) {
      ctx.globalAlpha = navigationMap.objectivePulse;
      ctx.strokeStyle = "#ffb2eb";
      ctx.beginPath();
      ctx.arc(
        objectivePoint.x,
        objectivePoint.y,
        4 + (1 - navigationMap.objectivePulse) * 5,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(playerPoint.x, playerPoint.y);
  ctx.rotate(navigationMap.heading);
  ctx.fillStyle = "#69f4ff";
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-3, -3);
  ctx.lineTo(-1, 0);
  ctx.lineTo(-3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  ctx.font = '6px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ff91df";
  ctx.fillText(`OBJ > ${objective ? objective.shortLabel : "COMPLETE"}`, panel.x + 7, panel.y + 79);
  ctx.fillStyle = "#9bc5d5";
  ctx.font = '5.5px Consolas, "Courier New", monospace';
  ctx.fillText("T TURBINE G GATE E GEN + CP P NODE", panel.x + 7, panel.y + 91);
  ctx.restore();
}

function drawMissionSummaryStat(label, value, x, y, width, color = "#d8f3ff") {
  ctx.font = '9px Consolas, "Courier New", monospace';
  ctx.textAlign = "left";
  ctx.fillStyle = "#83aabd";
  ctx.fillText(label, x, y);
  ctx.textAlign = "right";
  ctx.fillStyle = color;
  ctx.fillText(value, x + width, y);
}

function drawMissionSummary() {
  const record = missionPerformance.result;
  if (
    !record ||
    (gameState.gameStatus !== "levelComplete" &&
      gameState.gameStatus !== "campaignComplete")
  ) {
    return;
  }

  const panel = { x: 102, y: 48, width: 696, height: 454 };
  const rankColors = { S: "#9affdf", A: "#70eaff", B: "#ffcf70", C: "#ff9d9d" };
  const rankColor = rankColors[record.rank] || "#d8f3ff";
  const completedMissions = missionPerformance.completedMissions.length;
  const progress = Math.min(1, completedMissions / TOTAL_LEVELS);
  const backupTime = record.backupPowerSeconds.toFixed(1);
  const backupEnergy = record.backupEnergyUsed.toFixed(1);
  const continuePrompt = gameState.gameStatus === "campaignComplete"
    ? "PRESS R TO REPLAY MISSION"
    : gameState.currentLevel < TOTAL_LEVELS
      ? `PRESS R TO BEGIN LEVEL ${gameState.currentLevel + 1}`
      : "PRESS R TO COMPLETE CAMPAIGN";

  ctx.save();
  ctx.fillStyle = "rgba(1, 7, 18, 0.88)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const panelGradient = ctx.createLinearGradient(0, panel.y, 0, panel.y + panel.height);
  panelGradient.addColorStop(0, "rgba(8, 29, 48, 0.98)");
  panelGradient.addColorStop(1, "rgba(3, 14, 28, 0.99)");
  ctx.fillStyle = panelGradient;
  ctx.strokeStyle = "rgba(0, 229, 255, 0.76)";
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(panel.x, panel.y, panel.width, panel.height, 8);
  ctx.fill();
  ctx.stroke();

  const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 2.2);
  ctx.strokeStyle = `rgba(0, 229, 255, ${0.1 + pulse * 0.12})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(panel.x + panel.width - 44, panel.y + 43, 19 + pulse * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(panel.x + panel.width - 44, panel.y + 43, 9 + pulse * 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'bold 10px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#77dff0";
  ctx.fillText(
    gameState.gameStatus === "campaignComplete" ? "CAMPAIGN DEBRIEF" : "MISSION DEBRIEF",
    CANVAS_WIDTH / 2,
    panel.y + 27
  );
  ctx.font = 'bold 14px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#e5faff";
  ctx.fillText(`L${record.level} // ${record.mission}`, CANVAS_WIDTH / 2, panel.y + 54);

  ctx.font = 'bold 44px Consolas, "Courier New", monospace';
  ctx.fillStyle = rankColor;
  ctx.fillText(record.rank, CANVAS_WIDTH / 2, panel.y + 103);
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = rankColor;
  ctx.fillText(`RANK // ${record.ratingPoints} PERFORMANCE POINTS`, CANVAS_WIDTH / 2, panel.y + 134);
  ctx.font = '10px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#c3dce8";
  ctx.fillText(record.message, CANVAS_WIDTH / 2, panel.y + 158);

  ctx.strokeStyle = "rgba(0, 229, 255, 0.26)";
  ctx.beginPath();
  ctx.moveTo(panel.x + 28, panel.y + 178);
  ctx.lineTo(panel.x + panel.width - 28, panel.y + 178);
  ctx.moveTo(CANVAS_WIDTH / 2, panel.y + 193);
  ctx.lineTo(CANVAS_WIDTH / 2, panel.y + 337);
  ctx.stroke();

  const leftX = panel.x + 38;
  const rightX = CANVAS_WIDTH / 2 + 22;
  const columnWidth = panel.width / 2 - 60;
  const rowYs = [panel.y + 210, panel.y + 248, panel.y + 286, panel.y + 324];
  drawMissionSummaryStat(
    "COMPLETION TIME",
    formatMissionTime(record.completionTime),
    leftX,
    rowYs[0],
    columnWidth,
    "#dff9ff"
  );
  drawMissionSummaryStat(
    "OBJECTIVES",
    `${record.objectivesCompleted} / ${record.objectivesTotal}`,
    leftX,
    rowYs[1],
    columnWidth
  );
  drawMissionSummaryStat(
    "CHECKPOINTS",
    `${record.checkpointsReached} / ${CHECKPOINTS.length}`,
    leftX,
    rowYs[2],
    columnWidth
  );
  drawMissionSummaryStat(
    "DAMAGE TAKEN",
    `${Math.round(record.damageTaken)} HP`,
    leftX,
    rowYs[3],
    columnWidth,
    record.damageTaken > 0 ? "#ffb8a8" : "#9affdf"
  );

  drawMissionSummaryStat(
    "FINAL SCORE",
    String(record.finalScore),
    rightX,
    rowYs[0],
    columnWidth
  );
  drawMissionSummaryStat(
    "SONAR PULSES",
    String(record.sonarUses),
    rightX,
    rowYs[1],
    columnWidth
  );
  drawMissionSummaryStat(
    "SONAR ENERGY USED",
    `${Math.round(record.sonarEnergyUsed)} UNITS`,
    rightX,
    rowYs[2],
    columnWidth
  );
  drawMissionSummaryStat(
    "BACKUP POWER",
    `${backupTime}s / ${backupEnergy} units`,
    rightX,
    rowYs[3],
    columnWidth,
    "#ffcf70"
  );

  ctx.textAlign = "center";
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#a9c8d8";
  ctx.fillText(
    `CAMPAIGN PROGRESS // ${completedMissions} OF ${TOTAL_LEVELS} MISSIONS`,
    CANVAS_WIDTH / 2,
    panel.y + 367
  );
  ctx.fillStyle = "rgba(0, 229, 255, 0.16)";
  drawRoundedRectPath(panel.x + 154, panel.y + 379, panel.width - 308, 7, 3);
  ctx.fill();
  ctx.fillStyle = rankColor;
  drawRoundedRectPath(
    panel.x + 154,
    panel.y + 379,
    (panel.width - 308) * progress,
    7,
    3
  );
  ctx.fill();

  const campaignRanks = Array.from({ length: TOTAL_LEVELS }, (_, index) => {
    const completedMission = missionPerformance.completedMissions.find(
      (candidate) => candidate.level === index + 1
    );
    return `L${index + 1} ${completedMission ? completedMission.rank : "--"}`;
  }).join("   ");
  ctx.font = '6px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#83aabd";
  ctx.fillText(campaignRanks, CANVAS_WIDTH / 2, panel.y + 398);

  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#8effd0";
  ctx.fillText(
    `EQUIPMENT PAYOUT // +${record.creditsEarned || 0} CR // WALLET ${equipmentSystem.credits}`,
    CANVAS_WIDTH / 2,
    panel.y + 410
  );
  if (record.newEquipmentAvailable) {
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.fillText("NEW EQUIPMENT UNLOCKED // VISIT THE SYSTEMS BAY", CANVAS_WIDTH / 2, panel.y + 422);
  }
  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#e2f8ff";
  ctx.fillText(continuePrompt, CANVAS_WIDTH / 2, panel.y + 438);
  ctx.restore();
}

function drawSonarHUD() {
  const isScanning = sonarSystem.waves.length > 0;
  const modeConfig = getSonarModeConfig();
  const isRecharging = sonarSystem.cooldownRemaining > 0 ||
    sonarSystem.energy < modeConfig.energyCost;
  const status = isScanning
    ? "SONAR SCANNING"
    : isRecharging
      ? sonarSystem.cooldownRemaining > 0
        ? `COOLDOWN ${Math.ceil(sonarSystem.cooldownRemaining)}s`
        : `NEED ${modeConfig.energyCost} UNITS`
      : "SONAR READY";
  const statusColor = isScanning ? "#83e6ff" : isRecharging ? "#ffca65" : "#8effd0";
  const energyCapacity = getSonarEnergyCapacity();
  const energyPercentage = energyCapacity > 0
    ? sonarSystem.energy / energyCapacity
    : 0;
  const energyLabel = `${Math.round(sonarSystem.energy)}/${energyCapacity}`;
  let nearestDetection = null;
  let nearestDistance = Infinity;
  for (const detection of sonarSystem.detections) {
    const position = getSonarDetectionPosition(detection);
    const distance = Math.hypot(player.x - position.x, player.y - position.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestDetection = detection;
    }
  }

  ctx.save();
  ctx.fillStyle = "rgba(3, 14, 28, 0.94)";
  drawRoundedRectPath(18, 49, 224, 67, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(75, 202, 255, 0.72)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = 'bold 8px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b8ecff";
  ctx.fillText(`MODE: ${modeConfig.label} [T]`, 27, 58);
  ctx.textAlign = "right";
  ctx.fillStyle = "#83e6ff";
  ctx.fillText(`FOUND ${sonarSystem.detections.length}`, 233, 58);
  ctx.textAlign = "left";

  ctx.font = '7px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#b8ecff";
  ctx.fillText(`ENERGY ${energyLabel}`, 27, 70);
  ctx.fillStyle = "rgba(102, 144, 164, 0.45)";
  drawRoundedRectPath(101, 67, 53, 6, 2);
  ctx.fill();
  ctx.fillStyle = statusColor;
  drawRoundedRectPath(101, 67, 53 * energyPercentage, 6, 2);
  ctx.fill();
  ctx.fillStyle = statusColor;
  ctx.fillText(status, 27, 81);

  ctx.fillStyle = "#b8ecff";
  const nearestLabel = nearestDetection
    ? `${nearestDetection.label.slice(0, 17)} ~${Math.round(nearestDistance / 10) * 10}m`
    : "NONE";
  ctx.fillText(`NEAREST: ${nearestLabel}`, 27, 93);

  if (sonarSystem.statusMessage) {
    ctx.fillStyle = sonarSystem.statusMessage.startsWith("INSUFFICIENT")
      ? "#ffca65"
      : sonarSystem.statusMessage.startsWith("DISCOVERED")
        ? "#8effd0"
        : "#83e6ff";
    ctx.font = 'bold 7px Consolas, "Courier New", monospace';
    ctx.fillText(sonarSystem.statusMessage.slice(0, 35), 27, 105);
  }
  ctx.restore();
}

function drawCurrentHUD() {
  const safe = currentSystem.safeZone !== null;
  const active = currentSystem.activeZone !== null;
  const stateLabel = active
    ? `FLOW ZONE ACTIVE // ${currentSystem.activeZone.id}`
    : safe
      ? `SAFE CURRENT ZONE // ${currentSystem.safeZone.id}`
      : "CURRENT FLOW // NORMAL";
  const direction = currentSystem.directionLabel;
  const intensity = Math.round(currentSystem.intensity * 100);
  const signalStatus = interferenceSystem.activeZone
    ? "SIGNAL INTERFERENCE"
    : interferenceSystem.intensity > 0.01
      ? "SIGNAL RECOVERING"
      : "SIGNAL STABLE";
  const interferenceLevel = Math.round(interferenceSystem.intensity * 100);

  ctx.save();
  ctx.fillStyle = "rgba(3, 14, 28, 0.94)";
  drawRoundedRectPath(250, 49, 430, 54, 4);
  ctx.fill();
  ctx.strokeStyle = interferenceSystem.activeZone
    ? "rgba(193, 148, 255, 0.78)"
    : active
      ? "rgba(69, 197, 255, 0.75)"
      : safe
        ? "rgba(121, 255, 198, 0.62)"
        : "rgba(139, 173, 193, 0.48)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.fillStyle = interferenceSystem.activeZone
    ? "#d9c0ff"
    : active
      ? "#8de4ff"
      : safe
        ? "#8effd0"
        : "#b8ecff";
  ctx.fillText(stateLabel, 260, 59);
  ctx.font = '8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#b8ecff";
  ctx.fillText(`CURRENT DIRECTION: ${direction}`, 260, 77);
  ctx.textAlign = "right";
  ctx.fillText(`CURRENT INTENSITY: ${intensity}%`, 670, 77);
  ctx.textAlign = "left";
  ctx.fillStyle = interferenceSystem.activeZone ? "#d9c0ff" : "#b8ecff";
  ctx.fillText(signalStatus, 260, 92);
  ctx.textAlign = "right";
  ctx.fillText(`INTERFERENCE LEVEL: ${interferenceLevel}%`, 670, 92);
  ctx.restore();
}

function getBossStageObjective() {
  if (bossChallenge.victory) return "OBJECTIVE: REACH THE EXIT GATE";
  if (bossChallenge.stage === 1) return "OBJECTIVE: SURVIVE THE ROTATING MECHANISMS";
  if (bossChallenge.stage === 2) return "OBJECTIVE: EVADE THE PRESSURE SHOCKWAVES";

  const lightRouted = puzzleState.safeCorridorActive;
  const powerRouted = powerSystem.circuitConnected;
  if (!lightRouted && !powerRouted) return "OBJECTIVE: ALIGN PRISMS + ROUTE POWER";
  if (!lightRouted) return "OBJECTIVE: ALIGN PRISMS AND ROUTE THE LIGHT";
  if (!powerRouted) return "OBJECTIVE: ACTIVATE ALL POWER NODES";
  return "OBJECTIVE: CORE STABILIZING";
}

function drawBossHUD() {
  if (!bossChallenge.active || gameState.currentLevel !== TOTAL_LEVELS) return;

  const statusColor = bossChallenge.victory
    ? "#8effd0"
    : bossChallenge.stage === 2
      ? "#ffca65"
      : bossChallenge.stage === 3
        ? "#a5ffca"
        : "#83e6ff";

  ctx.save();
  ctx.fillStyle = "rgba(3, 14, 28, 0.94)";
  drawRoundedRectPath(250, 109, 430, 48, 4);
  ctx.fill();
  ctx.strokeStyle = statusColor;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 9px Consolas, "Courier New", monospace';
  ctx.textBaseline = "middle";
  ctx.fillStyle = statusColor;
  ctx.textAlign = "left";
  ctx.fillText(
    bossChallenge.victory
      ? "TURBINE CORE // STABILIZED"
      : `TURBINE CORE // STAGE ${bossChallenge.stage} OF 3`,
    260,
    120
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "#e5f8ff";
  ctx.fillText(`STABILITY ${Math.round(bossChallenge.stability)}%`, 670, 120);
  ctx.fillStyle = "rgba(102, 144, 164, 0.45)";
  drawRoundedRectPath(260, 130, 410, 5, 2);
  ctx.fill();
  ctx.fillStyle = statusColor;
  drawRoundedRectPath(260, 130, 410 * bossChallenge.stability / 100, 5, 2);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.font = '8px Consolas, "Courier New", monospace';
  ctx.fillStyle = "#d5edf7";
  ctx.fillText(getBossStageObjective(), 260, 147);

  if (bossChallenge.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, bossChallenge.messageTimer * 2);
    ctx.fillStyle = "rgba(7, 24, 39, 0.94)";
    drawRoundedRectPath(302, 164, 346, 21, 4);
    ctx.fill();
    ctx.strokeStyle = statusColor;
    ctx.stroke();
    ctx.font = 'bold 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = statusColor;
    ctx.fillText(bossChallenge.message, CANVAS_WIDTH / 2, 175);
  }
  ctx.restore();
}

function configureCampaignLevel() {
  const level = LEVEL_CONFIGS[gameState.currentLevel - 1];
  torqueSystem.baseTorque = level.surgeBase;
  torqueSystem.peakTorque = level.surgePeak;
  torqueSystem.currentTorque = level.surgeBase;
  gameState.torque = level.surgeBase;

  for (const sentry of SENTRIES) {
    sentry.speed = sentry.baseSpeed * level.sentrySpeed;
    sentry.detectionRadius = level.detection;
  }
}

function advanceCampaignLevel() {
  if (gameState.currentLevel < TOTAL_LEVELS) {
    gameState.currentLevel += 1;
  } else {
    gameState.gameStatus = "campaignComplete";
    return;
  }

  configureCampaignLevel();
  resetPlayerStatus(true);
  player.x = START_PAD.x;
  player.y = START_PAD.y;
  gameState.gameStatus = "ready";
  queueCutscene("missionTransition", gameState.currentLevel);
  if (gameState.currentLevel === TOTAL_LEVELS) {
    queueCutscene("bossIntro", gameState.currentLevel);
  }
}

// 7. CONTINUOUS GAME LOOP
function draw() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawUnderwaterBackdrop();
  drawPipeNetwork();
  for (const platform of METAL_PLATFORMS) drawMetalPlatform(platform);
  drawStartingPad();
  for (const wall of CORRIDOR_WALLS) if (!wall.hidden) drawCorridorWall(wall);
  drawHydraulicGates();
  for (const chamber of PRESSURE_CHAMBERS) drawPressureChamber(chamber);
  for (const coil of ELECTRICAL_COILS) drawElectricalCoil(coil);
  for (const turbine of TURBINES) drawHydroTurbine(turbine);
  drawTurbineCoreBoss();
  drawPerimeterBulkheads();
  for (const panel of INDICATOR_PANELS) drawIndicatorPanel(panel);
  for (const light of WARNING_LIGHTS) drawWarningLight(light);
  drawTorqueEnvironmentalPulse();
  drawWaterParticles();
  drawDepthVignette();
  drawSpotlightSystem();
  drawPressureZones();
  drawCurrentZones();
  drawInterferenceZones();
  drawSafeCorridor();
  drawPowerCircuit();
  drawEmergencyGenerators();
  drawExitGate();
  drawEnergyEmitter();
  drawEnergyReceiver();
  drawPrisms();
  drawEnergyBeam();
  for (const sentry of SENTRIES) drawSentry(sentry);
  drawPlayer();
  drawSonarEffects();
  drawInterferenceEffects();
  drawEmergencyPowerEffects();
  drawPuzzleUI();
  drawAlertBanners();
  drawGateStatusBanner();
  drawPowerFeedback();
  drawHUD();
  drawPowerStatusIndicator();
  drawSonarHUD();
  drawCurrentHUD();
  drawBossHUD();
  drawMiniMap();
  drawMissionSummary();
  if (menuSystem.screen !== "gameplay") {
    drawMenuScreen();
  } else if (cutsceneSystem.active) {
    drawCutscene();
  } else if (
    gameState.gameStatus !== "levelComplete" &&
    gameState.gameStatus !== "campaignComplete"
  ) {
    drawStoryMessage();
  }
}
// Draw gate status banner and HUD integration
function drawGateStatusBanner() {
  if (gameState.gateStatusMessage) {
    drawStatusBanner(
      gameState.gateStatusMessage,
      84,
      "rgba(6, 46, 48, 0.92)",
      "#00ffc3",
      "#c8fff2"
    );
  }
}

// 7. CONTINUOUS GAME LOOP
let lastTimestamp = 0;

function gameLoop(timestamp = performance.now()) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }
  const rawDelta = (timestamp - lastTimestamp) / 1000;
  const deltaTime = Math.max(0, Math.min(rawDelta, 0.05));
  lastTimestamp = timestamp;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

loadEquipmentProgression();
requestAnimationFrame(gameLoop);
