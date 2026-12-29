/** Every minigame, in the order the Play panel lists them (trips go in their own tab). */
import { LightChase } from './lightChase.js';
import { BubblePop } from './bubblePop.js';
import { GlassClean } from './glassClean.js';
import { HoopTraining } from './hoops.js';
import { ShellMemory } from './shellMemory.js';
import { CatchFood } from './catchFood.js';
import { SharkEscape } from './sharkEscape.js';
import { SwimTower } from './swimTower.js';
import { CurrentRush } from './currentRush.js';
import { TreasureDive } from './treasureDive.js';
import { FishSays } from './fishSays.js';
import { FeedingFrenzy } from './feedingFrenzy.js';
import { FishRace } from './race.js';
import { ReefMatch } from './reefMatch.js';
import { Fishing } from './fishing.js';
import { Wreck } from './wreck.js';
import { CoralGarden } from './coral.js';
import { KelpMaze } from './kelp.js';
import { VISIT_GAMES } from './visit.js';

export const ALL_GAMES = [LightChase, BubblePop, FishRace, ReefMatch, GlassClean, HoopTraining, ShellMemory, CatchFood, FishSays, SharkEscape, FeedingFrenzy, SwimTower, CurrentRush, TreasureDive,
  Fishing, Wreck, CoralGarden, KelpMaze, ...VISIT_GAMES];
