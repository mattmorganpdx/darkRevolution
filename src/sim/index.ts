// What the rest of the game uses of the sim.
export { createSim, equip, joinPlayer, leavePlayer, returnToBeacon } from './create';
export { besideFallen, spellOf } from './spells';
export { usesBoth } from './systems/combo';
export { step } from './step';
export { arrive } from './arrive';
export { isComing } from './actions/enter';
export { dustPiles, isPile, raiseAllPiles, willRise } from './systems/piles';
export { hangingOf, hidingOf, holdsRoad, pointsOn } from './systems/encounters';
export { encounterNow, isWon, SIDES, sideOf } from './systems/sides';
export { coldBeaconAhead, coldBeaconBy, rackBy, racksOf, type RackPlace } from './beacons';
export { elfOf, fighterOf, isAlive, playerOf } from './fighter';
export { attackOf, attackStep, doneAt } from './attack-clock';
export { hurtBox, hurtBoxes, partBox, strikeBoxes, type WorldBox } from './boxes';
export { layPatch, livesNow, sizeNow } from './patches';
export { throwMissile } from './missiles';
export { rocksOf } from './rocks';
export { runsUntil } from './actions/attack';
export { temper, temperCost } from './temper';
