// What the rest of the game uses of the sim.
export { createSim, joinPlayer, leavePlayer, returnToBeacon } from './create';
export { step } from './step';
export { arrive } from './arrive';
export { dustPiles, isPile, raiseAllPiles, willRise } from './systems/piles';
export { resultsOf, type Results } from './results';
export { holdsRoad, pointsOn } from './systems/encounters';
export { coldBeaconBy } from './beacons';
export { elfOf, fighterOf, isAlive, playerOf } from './fighter';
export { attackOf, attackStep } from './attack-clock';
export { hurtBox, strikeBoxes, type WorldBox } from './boxes';
