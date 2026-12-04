import * as Phaser from 'phaser';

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
      this.time.delayedCall(200, () => {
        this.scene.start(this.targetScene);
      });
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
      this.time.delayedCall(150, () => {
        this.scene.start(this.targetScene);
      });
    });

    this.load.start();
  }

  private queueTargetAssets(): number {
    if (this.targetScene !== 'AirportScene') {
      return 0;
    }

    const basePath = '/assets/nivel 1 fondo 1 pngs';
    const assets: Array<[string, string]> = [
      ['fondo_aeropuerto', `${basePath}/fondoaeropuerto.png`],
      ['btn_retroceder', `${basePath}/botonretroceder.png`],
      ['btn_menu_nivel1', `${basePath}/botonmenunivel1.png`],
      ['btn_pausa', `${basePath}/botonpausa.png`],
      ['act_1', `${basePath}/encabezadoactividad1.png`],
      ['act_2', `${basePath}/encabezadoactividad2.png`],
      ['act_3', `${basePath}/encabezadoactividad3.png`],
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
      ['hero_guia', `${basePath}/guia.png`],
      ['npc_turista', `${basePath}/turista.png`],
      ['npc_recepcionista', `${basePath}/recepcionistadelareopuerto+.png`],
      ['bag_blue_cross', `${basePath}/maletaazulconuntriangulorojocirucloamarillo+.png`],
      ['bag_red_square', `${basePath}/maletaroja.png`],
      ['bag_green_triangle', `${basePath}/maletaverde.png`],
      ['bag_yellow_star', `${basePath}/maletaamarilla.png`],
      ['exterior_doors_bg', '/assets/fueraareopuerto/clean/exterior_doors_bg.png'],
      ['exterior_taxi_bg', '/assets/fueraareopuerto/clean/exterior_taxi_bg.png'],
      ['taxi_car', '/assets/fueraareopuerto/clean/taxi_car.png'],
      ['btn_continue', '/assets/fueraareopuerto/clean/btn_continue.png'],
    ];

    let count = 0;
    for (const [key, url] of assets) {
      if (!this.textures.exists(key)) {
        this.load.image(key, url);
        count++;
      }
    }
    return count;
  }
}
