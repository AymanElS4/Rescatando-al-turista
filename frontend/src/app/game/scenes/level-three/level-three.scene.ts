import { GameApiService } from '../../../services/game-api.service';
import { GameService } from '../../../services/game.service';
import { PlayerService } from '../../../services/player.service';
import { QuestService } from '../../../services/quest.service';
import { LevelHubScene } from '../shared/level-hub.scene';
import { LEVEL_3_SCENE_CONFIG } from './level-three.config';

/** Nivel 3: toda la lógica vive en `LevelHubScene`; aquí solo se aporta su configuración. */
export class LevelThreeScene extends LevelHubScene {
  constructor(
    questService: QuestService,
    gameService: GameService,
    gameApi?: GameApiService,
    playerService?: PlayerService,
  ) {
    super(LEVEL_3_SCENE_CONFIG, questService, gameService, gameApi, playerService);
  }
}
