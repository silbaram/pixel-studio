// Explicit browsing snapshot for all 238 connected effects: the first 175, then the 27 originals from "scifi-scanner" on, then the 36 from
// "status-stunned" on, which were connected between those two and reviewed last. tools/remaining-review/SHEETS-AND-KINDS.md says why each is where it is.
// A move has the kind and parts of the originals it plays. It starts at the caster and brings its own flight and hit,
// so it is recommended at launch only. Screen transitions cover the view from its corner and belong to no skill stage.
// A state of a character, a shield or a healing is "magic", as the force field, the root snare and the petrification are. It lasts until the
// game ends it, so no stage is recommended. Weather that falls in grains is "particles", as rain and blizzard are, any other sky "environment".
// Basis: upstream descriptions/tags plus semantic review, NOT frame-by-frame visual certification.
// Recommendations do not split timelines or isolate components. Empty recommendations remain visible in all-effects.
export const effectClassification = Object.freeze(Object.fromEntries(Object.entries({
 "fireball": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "flash": {
  "primaryKind": "cast",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": [
   "launch",
   "impact"
  ]
 },
 "embers": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": [
   "impact",
   "residual"
  ]
 },
 "smoke": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": [
   "impact",
   "residual"
  ]
 },
 "pixelfx-fireball": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-campfire": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-portal": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-arcane-orb": {
  "primaryKind": "magic",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-ball-lightning": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-small-explosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-plasma-explosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-smoke-bomb": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact",
   "residual"
  ]
 },
 "pixelfx-ice-ice-lance": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-ice-frost-nova": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-ice-ice-spikes": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-ice-ice-shatter": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-ice-frost-breath": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-ice-snowflake-burst": {
  "primaryKind": "particles",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact",
   "residual"
  ]
 },
 "pixelfx-lightning-zap-hit": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-lightning-lightning-strike": {
  "primaryKind": "impact",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-lightning-spark-arc": {
  "primaryKind": "environment",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-melee-sword-slash": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-double-slash": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-spin-slash": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-thrust": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-heavy-cleave": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-scythe-reap": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-hit-spark": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-crit-hit": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-parry": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-ground-slam": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-shield-block": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-blunt-hit": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-arcane-spell-charge": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-arcane-arcane-beam": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-arcane-mana-burst": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-holy-heal-aoe": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-sunburst": {
  "primaryKind": "magic",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-dark-explosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-shadow-void-orb": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-nature-earth-spike": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-nature-quake": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-nature-poison-cloud": {
  "primaryKind": "particles",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-water-water-orb": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-water-drip": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-projectiles-energy-disc": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-scifi-emp-blast": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-fire-brazier": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-fire-candle": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-fire-fire-breath": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-fire-fire-ring": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-fire-fire-tornado": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-fire-flame-pillar": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-fire-flamethrower": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-fire-meteor": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-fire-spirit-flame": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-fire-torch": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-explosions-barrel-explosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-explosions-dirt-explosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-explosions-firework-burst": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-explosions-grenade": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-explosions-implosion": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-water-bubbles": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-fountain": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-geyser": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-rain-splash": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-ripples": {
  "primaryKind": "environment",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-water-splash": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-water-water-jet": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-water-waterfall": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-wave-crash": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-water-whirlpool": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ice-blizzard-vortex": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ice-ice-crystal": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ice-icicle-fall": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-lightning-chain-lightning": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-lightning-plasma-ball": {
  "primaryKind": "environment",
  "components": [
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-lightning-storm-cloud": {
  "primaryKind": "environment",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-lightning-tesla-coil": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-energy-core": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-force-field": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-jetpack": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-scifi-laser-grid": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-teleporter-pad": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-tractor-beam": {
  "primaryKind": "beam",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-melee-claw-swipe": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-dagger-flurry": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-hammer-smash": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-spear-sweep": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-uppercut": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-melee-whip-crack": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-bullet-impact": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-heavy-landing": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-impacts-ricochet": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-projectiles-arrow": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-projectiles-bullet-tracer": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-projectiles-cannonball": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-projectiles-homing-missile": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-projectiles-laser-bolt": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-projectiles-magic-missile": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-projectiles-muzzle-pistol": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-projectiles-muzzle-shotgun": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-projectiles-muzzle-smg": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-projectiles-plasma-shot": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-projectiles-rocket": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "travel"
  ]
 },
 "pixelfx-spawn-coin-drop": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-spawn-egg-hatch": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-spawn-poof": {
  "primaryKind": "particles",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-spawn-spawn-portal": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-spawn-summon-rise": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-arcane-arcane-missiles": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-arcane-magic-circle-cast": {
  "primaryKind": "cast",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-arcane-rune-circle": {
  "primaryKind": "cast",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-arcane-star-fall": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-arcane-time-stop": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-feather-burst": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-holy-holy-pillar": {
  "primaryKind": "magic",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-smite": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-shadow-black-hole": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-eclipse": {
  "primaryKind": "magic",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-grasping-hands": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-hex-sigil": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-necro-skulls": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-shadow-flames": {
  "primaryKind": "particles",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-shadow-shadow-tendrils": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-soul-drain": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-acid-splash": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-nature-boulder": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-healing-bloom": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-leaf-storm": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-root-snare": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-spore-burst": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-thorns": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-tornado": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-nature-toxic-puddle": {
  "primaryKind": "particles",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-nature-vine-whip": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-blizzard": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-rain": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-achievement": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-coin-collect": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-combo-counter": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-confetti": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-crit-number": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-damage-number": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-exclamation": {
  "primaryKind": "ui",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-ui-health-bar-hit": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-heart-lost": {
  "primaryKind": "ui",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-ui-quest-complete": {
  "primaryKind": "ui",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-pickups-coin-spin": {
  "primaryKind": "pickup",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-pickups-collect-burst": {
  "primaryKind": "pickup",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-crystal-shard": {
  "primaryKind": "pickup",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-gem-spin": {
  "primaryKind": "pickup",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-heart-pickup": {
  "primaryKind": "pickup",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-key-glint": {
  "primaryKind": "pickup",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-loot-beam": {
  "primaryKind": "pickup",
  "components": [
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-potion": {
  "primaryKind": "pickup",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-power-star": {
  "primaryKind": "pickup",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-xp-orb": {
  "primaryKind": "pickup",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-bat": {
  "primaryKind": "character",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-critters-bird": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-butterfly": {
  "primaryKind": "character",
  "components": [
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-eyeball": {
  "primaryKind": "character",
  "components": [],
  "recommendedStages": []
 },
 "pixelfx-critters-fish-school": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-flying-skull": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-frog": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-ghost": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-jellyfish": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-slime": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-snake": {
  "primaryKind": "character",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-critters-wisp": {
  "primaryKind": "character",
  "components": [
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-explosions-cartoon-pow": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-scifi-hologram": {
  "primaryKind": "magic",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-impacts-impact-frame": {
  "primaryKind": "impact",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-projectiles-flare": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-ui-countdown": {
  "primaryKind": "ui",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-scifi-scanner": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-scifi-glitch": {
  "primaryKind": "magic",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-scifi-warp-out": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "launch",
   "residual"
  ]
 },
 "pixelfx-impacts-hit-flash": {
  "primaryKind": "impact",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-shadow-life-steal": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-transitions-burn-away": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-iris": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-star-iris": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-diamond-wipe": {
  "primaryKind": "ui",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-blinds": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-glitch-wipe": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-slash-wipe": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-shatter-wipe": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-transitions-pixel-dissolve": {
  "primaryKind": "ui",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-moves-dash-strike": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-sword-combo": {
  "primaryKind": "melee",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-ground-pound": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-arrow-shot": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-pistol-shots": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-rocket-launcher": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-earth-stomp": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-fireball-throw": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-lightning-call": {
  "primaryKind": "impact",
  "components": [
   "body"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-holy-smite": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-moves-meteor-call": {
  "primaryKind": "impact",
  "components": [
   "body",
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-transitions-crt-off": {
  "primaryKind": "ui",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-moves-ice-lance-throw": {
  "primaryKind": "projectile",
  "components": [
   "body",
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": [
   "launch"
  ]
 },
 "pixelfx-status-stunned": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-confused": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-sleep": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-charmed": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-haste": {
  "primaryKind": "magic",
  "components": [
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-slowed": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-rage": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-cursed": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-burning": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-poisoned": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-bleeding": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-status-frozen": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-lightning-electrified": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-halo": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-divine-shield": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-blessing": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-heal": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-holy-resurrection": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-shadow-curse": {
  "primaryKind": "magic",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": [
   "impact"
  ]
 },
 "pixelfx-arcane-blink-in": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-arcane-blink-out": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "launch",
   "residual"
  ]
 },
 "pixelfx-spawn-respawn-beam": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-spawn-disintegrate": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-spawn-soul-rise": {
  "primaryKind": "spawn",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": [
   "residual"
  ]
 },
 "pixelfx-ui-level-up": {
  "primaryKind": "ui",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-pickups-chest-open": {
  "primaryKind": "pickup",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-snow": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-falling-leaves": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-cherry-blossoms": {
  "primaryKind": "particles",
  "components": [
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-fireflies": {
  "primaryKind": "environment",
  "components": [
   "particle",
   "trail",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-clouds": {
  "primaryKind": "environment",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-fog": {
  "primaryKind": "environment",
  "components": [
   "body"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-god-rays": {
  "primaryKind": "environment",
  "components": [
   "body",
   "particle",
   "light"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-shooting-stars": {
  "primaryKind": "environment",
  "components": [
   "body",
   "particle",
   "trail"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-storm": {
  "primaryKind": "environment",
  "components": [
   "body",
   "particle"
  ],
  "recommendedStages": []
 },
 "pixelfx-weather-aurora": {
  "primaryKind": "environment",
  "components": [
   "body",
   "light"
  ],
  "recommendedStages": []
 }
}).map(([id,m])=>[id,Object.freeze({...m,components:Object.freeze(m.components),recommendedStages:Object.freeze(m.recommendedStages)})])));
