// Switches in the address, for development and for the browser scripts. They work in the built game too.
//   ?stage=ID         which stage
//   ?seed=N           the same luck every time
//   ?difficulty=ID    squire or knight
//   ?players=2        with a second player
//   ?revolution=N     that pass through the game
//   ?gifts=LIST       weapons that hold gifts from the start: sword:toll,spear:toll
//   ?hands=A,B        weapons in the Hit hand and the Big hand from the start: spear,twinhead
//   ?class=ID         what the first player is; warden,ranger for two
//   ?all              as if every stage were finished and offered
//                     (with any of these and ?start, how far one has come is not saved)
//   ?start            straight into the stage, past the menus
//   ?debug            hit boxes and hurt boxes
//   ?scene=ID         a named state from src/testing/scenes, held still
//   ?live             lets a scene go on
//   ?probe            window.darkRevolution gives a copy of the game's state, for scripts

export interface Flags {
  stage: string | null;
  seed: number | null;
  difficulty: string | null;
  players: 1 | 2;
  revolution: number | null;
  gifts: string;
  hands: string | null;
  classes: string[];
  all: boolean;
  start: boolean;
  debug: boolean;
  scene: string | null;
  live: boolean;
  probe: boolean;
}

export function readFlags(search: string): Flags {
  const query = new URLSearchParams(search);
  const on = (name: string) => query.has(name) && query.get(name) !== '0';
  const number = (name: string) => (query.get(name) && Number.isInteger(Number(query.get(name))) ? Number(query.get(name)) : null);
  return {
    stage: query.get('stage'),
    seed: number('seed'),
    difficulty: query.get('difficulty'),
    players: query.get('players') === '2' ? 2 : 1,
    revolution: number('revolution'),
    gifts: query.get('gifts') ?? '',
    hands: query.get('hands'),
    classes: query.get('class')?.split(',') ?? [],
    all: on('all'),
    start: on('start'),
    debug: on('debug'),
    scene: query.get('scene'),
    live: on('live'),
    probe: on('probe'),
  };
}
