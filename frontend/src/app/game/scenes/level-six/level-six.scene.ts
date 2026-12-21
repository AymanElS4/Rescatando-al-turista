import { GameApiService } from '../../../services/game-api.service';
import { GameService } from '../../../services/game.service';
import { PlayerService } from '../../../services/player.service';
import { QuestService } from '../../../services/quest.service';
import { LevelHubScene } from '../shared/level-hub.scene';
import { LEVEL_6_SCENE_CONFIG } from './level-six.config';

/** Nivel 6: toda la lógica vive en `LevelHubScene`; aquí solo se aporta su configuración. */
export class LevelSixScene extends LevelHubScene {
  constructor(
    questService: QuestService,
    gameService: GameService,
    gameApi?: GameApiService,
    playerService?: PlayerService,
  ) {
    super(LEVEL_6_SCENE_CONFIG, questService, gameService, gameApi, playerService);
  }
}
