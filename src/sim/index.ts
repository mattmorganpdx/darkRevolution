// What the rest of the game uses of the sim.
export { createSim, joinPlayer, leavePlayer, returnToBeacon } from './create';
export { step } from './step';
export { elfOf, fighterOf, isAlive, playerOf } from './fighter';
export { attackOf, attackStep } from './attack-clock';
export { hurtBox, strikeBoxes, type WorldBox } from './boxes';
