import * as Phaser from 'phaser';
import { EXTERIOR_ASSETS, GAME_HUD_ASSETS, LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { queueTopDownAvatarLayers } from '../../utils/avatar-renderer';
import { hubAssetEntries } from './shared/level-hub.assets';
import { hubConfigForScene } from './shared/level-hub.registry';

export interface LoadingSceneData {
  targetScene?: string;
}

export class LoadingScene extends Phaser.Scene {
  private targetScene = 'AirportScene';

  constructor() {
    super({ key: 'LoadingScene' });
  }

  init(data?: LoadingSceneData): void {
    this.targetScene = data?.targetScene || 'AirportScene';
  }

  preload(): void {
    const base = '/assets/PANTALLAS DE CARGA';
    if (!this.textures.exists('ld_fondo_1')) {
      this.load.image('ld_fondo_1', `${base}/FONDO 1.png`);
    }
    if (!this.textures.exists('ld_loading_txt')) {
      this.load.image('ld_loading_txt', `${base}/Loading.png`);
    }
    if (!this.textures.exists('ld_bar_25')) {
      this.load.image('ld_bar_25', `${base}/Barra de carga 25%25.png`);
    }
    if (!this.textures.exists('ld_bar_80')) {
      this.load.image('ld_bar_80', `${base}/Barra de carga 80%25.png`);
    }
    if (!this.textures.exists('ld_bar_100')) {
      this.load.image('ld_bar_100', `${base}/Barra de carga 100%25.png`);
    }
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.image(width / 2, height / 2, 'ld_fondo_1').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.78, 'ld_loading_txt').setDisplaySize(220, 34);

    const bar = this.add.image(width / 2, height * 0.87, 'ld_bar_25').setDisplaySize(540, 36);

    const queued = this.queueTargetAssets();
    if (queued === 0) {
      bar.setTexture('ld_bar_100');
      this.scene.start(this.targetScene);
      return;
    }

    const onProgress = (value: number) => {
      if (value >= 0.95) {
        bar.setTexture('ld_bar_100');
      } else if (value >= 0.5) {
        bar.setTexture('ld_bar_80');
      } else {
        bar.setTexture('ld_bar_25');
      }
    };

    this.load.on('progress', onProgress);
    this.load.once('complete', () => {
      this.load.off('progress', onProgress);
      bar.setTexture('ld_bar_100');
      this.time.delayedCall(75, () => {
        this.scene.start(this.targetScene);
      });
    });

    this.load.start();
  }

  private queueTargetAssets(): number {
    const basePath = '/assets/nivel 1 fondo 1 pngs';
    const characterPath = '/assets/characters';
    const levelOneAssets: Array<[string, string]> = [
      ['fondo_aeropuerto', `${basePath}/fondoaeropuerto.png`],
      ['btn_retroceder', GAME_HUD_ASSETS.backButton],
      ['btn_menu_nivel1', GAME_HUD_ASSETS.activityMenuButton],
      ['btn_pausa', GAME_HUD_ASSETS.pauseButton],
      ['act_1', GAME_HUD_ASSETS.activity1],
      ['act_2', GAME_HUD_ASSETS.activity2],
      ['act_3', GAME_HUD_ASSETS.activity3],
      ['act_4', `${basePath}/encabezadoactividad4.png`],
      ['letrero_superior', `${basePath}/letrero superior aeropuerto.png`],
      ['letrero_vuelos', `${basePath}/letrerodevuelos.png`],
      ['lugar_maletas', `${basePath}/lugardemaletas.png`],
      ['maceta_planta', `${basePath}/macetaconplanta1.png`],
      ['parador', `${basePath}/parador.png`],
      ['pilar_aeropuerto', `${basePath}/pilarareopuerto1.png`],
      ['sillas_1', `${basePath}/sillasareopuerto1.png`],
      ['sillas_2', `${basePath}/sillaareopuerto2.png`],
      ['ventana_1', `${basePath}/ventaja de aereopuerto.png`],
      ['ventana_2', `${basePath}/ventanaareopuerto2.png`],
      ['hero_guia', `${characterPath}/guia.png`],
      ['npc_turista', `${basePath}/turista.png`],
      ['npc_recepcionista', `${basePath}/recepcionistadelareopuerto.png`],
      ['bag_blue_cross', `${basePath}/maletaazulconuntriangulorojocirucloamarillo.png`],
      ['bag_red_square', `${basePath}/maletaroja.png`],
      ['bag_green_triangle', `${basePath}/maletaverde.png`],
      ['bag_yellow_star', `${basePath}/maletaamarilla.png`],
      ['exterior_doors_bg', EXTERIOR_ASSETS.doorsBg],
      ['exterior_taxi_bg', EXTERIOR_ASSETS.taxiBg],
      ['taxi_car', EXTERIOR_ASSETS.taxiCar],
      ['btn_continue', EXTERIOR_ASSETS.continueBtn],
    ];
    const levelTwoAssets: Array<[string, string]> = [
      ['l2_reception_bg', LEVEL_TWO_ASSETS.backgrounds.reception],
      ['l2_guide', LEVEL_TWO_ASSETS.sprites.guide],
      ['l2_tourist', LEVEL_TWO_ASSETS.sprites.tourist],
      ['l2_receptionist', LEVEL_TWO_ASSETS.sprites.receptionistHotel],
      ['l2_t_leo', LEVEL_TWO_ASSETS.tourists.leo],
      ['l2_t_emma', LEVEL_TWO_ASSETS.tourists.emma],
      ['l2_t_daniel', LEVEL_TWO_ASSETS.tourists.daniel],
      ['l2_t_sophie', LEVEL_TWO_ASSETS.tourists.sophie],
      ['l2_t_mateo', LEVEL_TWO_ASSETS.tourists.mateo],
      ['btn_retroceder', GAME_HUD_ASSETS.backButton],
      ['btn_menu_nivel1', GAME_HUD_ASSETS.activityMenuButton],
      ['btn_pausa', GAME_HUD_ASSETS.pauseButton],
      ['act_1', GAME_HUD_ASSETS.activity1],
      ['act_2', GAME_HUD_ASSETS.activity2],
      ['act_3', GAME_HUD_ASSETS.activity3],
      ['act_4', GAME_HUD_ASSETS.activity4],
    ];
    // Niveles 3-6: la lista de recursos sale de la configuración de la escena hub.
    const hubConfig = hubConfigForScene(this.targetScene);
    const assets = this.targetScene === 'AirportScene'
      ? levelOneAssets
      : this.targetScene === 'LevelTwoScene'
        ? levelTwoAssets
        : hubConfig
          ? hubAssetEntries(hubConfig)
          : [];

    let count = 0;
    for (const [key, url] of assets) {
      if (!this.textures.exists(key)) {
        this.load.image(key, url);
        count++;
      }
    }
    if (this.targetScene === 'AirportScene' || this.targetScene === 'LevelTwoScene' || hubConfig) {
      count += queueTopDownAvatarLayers(this);
    }
    return count;
  }
}

