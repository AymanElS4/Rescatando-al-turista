export const MODERN_ASSETS = {
  characters: {
    hero: '/assets/modern_tiles/characters/adam_front.png',
    alex: '/assets/modern_tiles/characters/alex_front.png',     // Tourist Mr. John
    amelia: '/assets/modern_tiles/characters/amelia_front.png', // Doña Rosa
    bob: '/assets/modern_tiles/characters/bob_front.png',       // Don Mateo
    heroBack: '/assets/modern_tiles/characters/adam_back.png',
    heroLeft: '/assets/modern_tiles/characters/adam_left.png',
    heroRight: '/assets/modern_tiles/characters/adam_right.png',
  },
  floors: {
    parquetWood: '/assets/modern_tiles/floors/tile_3_0.png',
    stonePavement: '/assets/modern_tiles/floors/tile_4_0.png',
    ceramicClean: '/assets/modern_tiles/floors/tile_9_0.png',
    warmPlanks: '/assets/modern_tiles/floors/tile_6_0.png',
  },
  props: {
    plant: '/assets/modern_tiles/props/plant.png',
    door: '/assets/modern_tiles/props/door.png',
    counter: '/assets/modern_tiles/props/counter.png',
    luggageBox: '/assets/modern_tiles/props/luggage_box.png',
  }
};

export const AIRPORT_ASSETS = {
  interiorSvg: '/assets/airport_interior.svg',
  exteriorSvg: '/assets/airport_exterior.svg'
};

export const GAME_HUD_ASSETS = {
  backButton: '/assets/nivel 1 fondo 1 pngs/botonretroceder.png',
  activityMenuButton: '/assets/nivel 1 fondo 1 pngs/botonmenunivel1.png',
  pauseButton: '/assets/nivel 1 fondo 1 pngs/botonpausa.png',
  activity1: '/assets/nivel 1 fondo 1 pngs/encabezadoactividad1.png',
  activity2: '/assets/nivel 1 fondo 1 pngs/encabezadoactividad2.png',
  activity3: '/assets/nivel 1 fondo 1 pngs/encabezadoactividad3.png',
  activity4: '/assets/nivel 1 fondo 1 pngs/encabezadoactividad4.png',
};

export const EXTERIOR_ASSETS = {
  doorsBg: '/assets/fueraareopuerto/clean/exterior_doors_bg.png',
  taxiBg: '/assets/fueraareopuerto/clean/exterior_taxi_bg.png',
  taxiCar: '/assets/fueraareopuerto/clean/taxi_car.png',
  continueBtn: '/assets/fueraareopuerto/clean/btn_continue.png',
  turistaPortrait: '/assets/fueraareopuerto/clean/turista_portrait.png',
  guiaPortrait: '/assets/fueraareopuerto/clean/guia_portrait.png',
};

export const LEVEL_TWO_ASSETS = {
  backgrounds: {
    reception: '/assets/nivel 2 fondos/recepcion_hotel_1366x768.png',
  },
  sprites: {
    guide: '/assets/characters/guia.png',
    tourist: '/assets/nivel 1 fondo 1 pngs/turista.png',
    receptionist: '/assets/nivel 1 fondo 1 pngs/recepcionistadelareopuerto.png',
    receptionistHotel: '/assets/nivel 2 fondos/recepcionista_hotel.png',
  },
  passports: {
    blue: '/assets/nivel 2 fondos/passport_blue_1366x768.png',
    yellow: '/assets/nivel 2 fondos/passport_yellow_1366x768.png',
    red: '/assets/nivel 2 fondos/passport_red_1366x768.png',
  },
  tourists: {
    leo: '/assets/characters/tourist_leo.png',
    emma: '/assets/characters/tourist_ema.png',
    daniel: '/assets/characters/tourist_daniel.png',
    sophie: '/assets/characters/tourist_sophie.png',
    mateo: '/assets/characters/tourist_mateo.png',
  },
};

/*
 * Niveles 3 a 6.
 * Las rutas de fondos, objetos y personajes nuevos son PROVISIONALES: apuntan a las carpetas donde
 * se colocarán los recursos visuales. Mientras el archivo no exista, las escenas dibujan un
 * marcador de posición (color + título) y el juego sigue funcionando.
 */
export const LEVEL_THREE_ASSETS = {
  backgrounds: {
    bedroom: '/assets/nivel 3 fondos/habitacion_hotel.png',
    livingRoom: '/assets/nivel 3 fondos/sala_hotel.png',
    transportStop: '/assets/nivel 3 fondos/parada_transporte.png',
    viewpoint: '/assets/nivel 3 fondos/mirador.png',
  },
  objects: {
    camera: '/assets/nivel 3 fondos/camara.png',
  },
  sprites: {
    receptionist: LEVEL_TWO_ASSETS.sprites.receptionistHotel,
  },
  tourists: {
    leo: '/assets/characters/tourist_leo.png',
    emma: '/assets/characters/tourist_ema.png',
    daniel: '/assets/characters/tourist_daniel.png',
    sophie: '/assets/characters/tourist_sophie.png',
    mateo: '/assets/characters/tourist_mateo.png',
  },
};

export const LEVEL_FOUR_ASSETS = {
  backgrounds: {
    lounge: '/assets/nivel 4 fondo/lounge_hotel.png',
  },
  objects: {
    souvenirPhoto: '/assets/nivel 4 fondo/foto_souvenirs.png',
  },
  tourists: {
    leo: '/assets/characters/tourist_leo.png',
    emma: '/assets/characters/tourist_ema.png',
    daniel: '/assets/characters/tourist_daniel.png',
    sophie: '/assets/characters/tourist_sophie.png',
    mateo: '/assets/characters/tourist_mateo.png',
  },
};

export const LEVEL_FIVE_ASSETS = {
  backgrounds: {
    mainSquare: '/assets/nivel 5 fondo/plaza_principal.png',
    tourismOffice: '/assets/nivel 5 fondo/oficina_turismo.png',
    exhibition: '/assets/nivel 5 fondo/exposicion.png',
  },
  objects: {
    brochure: '/assets/nivel 5 fondo/folleto.png',
  },
  sprites: {
    consultant: '/assets/nivel 5 fondo/consultora.png',
  },
  tourists: {
    leo: '/assets/characters/tourist_leo.png',
    emma: '/assets/characters/tourist_ema.png',
    daniel: '/assets/characters/tourist_daniel.png',
    sophie: '/assets/characters/tourist_sophie.png',
    mateo: '/assets/characters/tourist_mateo.png',
  },
};

export const LEVEL_SIX_ASSETS = {
  backgrounds: {
    trail: '/assets/nivel 6 fondo/sendero.png',
    restaurant: '/assets/nivel 6 fondo/restaurante.png',
    citadel: '/assets/nivel 6 fondo/ciudadela.png',
  },
  objects: {
    chullo: '/assets/nivel 6 fondo/chullo.png',
  },
  sprites: {
    waitress: '/assets/nivel 6 fondo/mesera.png',
  },
  tourists: {
    leo: '/assets/characters/tourist_leo.png',
    emma: '/assets/characters/tourist_ema.png',
    daniel: '/assets/characters/tourist_daniel.png',
    sophie: '/assets/characters/tourist_sophie.png',
    mateo: '/assets/characters/tourist_mateo.png',
  },
};
