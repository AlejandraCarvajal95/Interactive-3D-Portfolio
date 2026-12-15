// Medidas compartidas de la escena. Si algo se ve desproporcionado, se corrige
// cambiando un número aquí.

// Carretera
export const ROAD_WIDTH = 2.4
export const ROAD_LENGTH = 128
export const ROAD_THICKNESS = 0.1
export const ROAD_Y = 0.02
// La carretera empieza detrás de la cámara para que no se vea su inicio.
export const ROAD_START_Z = 9.6
export const TILE_SIZE = 0.4

// Agua
export const WATER_SIZE = 500
export const WATER_Y = -0.15

// Mini-ciudades: las medidas de index2.html (plataforma de radio 10) se reducen
// a esta escala. Son lo bastante grandes para entrar y caminar entre los
// edificios.
export const CITY_SCALE = 0.8
export const CITY_RADIUS = CITY_SCALE * 10 // radio de la plataforma
// App Conductores es la ciudad grande: hay espacio para caminar entre las figuras.
export const CONDUCTORES_RADIUS = 12.5
export const CITY_PLATFORM_TOP = 0.3 // alto de la plataforma, sin escalar
// Superficie de la carretera. La ciudad se baja para que su plataforma quede a
// esta misma altura y se pueda caminar de una a otra sin escalón.
export const ROAD_TOP = ROAD_Y + ROAD_THICKNESS / 2
export const CITY_Y = ROAD_TOP - CITY_PLATFORM_TOP * CITY_SCALE

// Camino de entrada: sale del borde de la carretera hasta la plataforma de la
// ciudad, a la altura de la carretera.
export const WALKWAY_LENGTH = 4 // del borde de la carretera al de la plataforma
export const WALKWAY_HALF_WIDTH = 1.4
// Las mini-ciudades quedan más lejos, con un camino delgado.
export const CITY_WALKWAY_LENGTH = 9
export const CITY_WALKWAY_HALF_WIDTH = 0.7

// Estaciones: cada proyecto tiene una mini-ciudad a un lado de la carretera,
// unida a ella por su camino, y un panel de cristal en la entrada.
// Panel: la ficha de cada ciudad. Queda junto a la entrada del camino, del
// lado de quien viene por la carretera, girado casi de cara a la carretera
// (FRAME_TURN, en radianes, desde 0 = mirando hacia quien viene).
export const FRAME_X = ROAD_WIDTH / 2 + 2.6
export const FRAME_Y = 2.6
export const FRAME_WIDTH = 5
export const FRAME_HEIGHT = 4
export const FRAME_DEPTH = 0.25
export const FRAME_TURN = Math.PI / 2 - 0.3
export const FRAME_GAP = 1.8 // espacio entre el camino y el panel (con menos, la cámara roza el panel al girar hacia el camino)
// Distancia, a lo largo de la carretera, del centro de la ciudad (y de su
// camino) al centro del panel.
export const FRAME_Z_OFFSET =
  WALKWAY_HALF_WIDTH + FRAME_GAP + (FRAME_WIDTH / 2) * Math.sin(FRAME_TURN)

// Enfoque al hacer clic en un panel: la cámara se pone frente a él para leerlo
// y, con otro clic o al moverse, vuelve sola a donde estaba el visitante.
// La distancia se calcula para que el panel quepa en la pantalla; este margen
// deja un poco de aire alrededor (1 = el panel toca los bordes).
export const FOCUS_MARGIN = 1.12
export const FOCUS_SMOOTHING = 3 // más alto = llega más rápido

// Título 3D del portafolio, flotando sobre el inicio de la carretera.
export const TITLE_TEXT = 'Interactive 3D Portfolio'
export const TITLE_POSITION = [0, 9.5, -18]
export const TITLE_SIZE = 1.05
export const TITLE_HALF_WIDTH = 9 // zona que ocupa, para que nada se le cruce

// Navegación: el visitante es un cuerpo físico (cápsula) que se mueve a lo
// largo de la carretera. Los límites son paredes invisibles.
export const NAV_START_Z = 0
export const NAV_MAX_Z = 6 // límite de atrás (el inicio de la ruta)
export const NAV_MIN_Z = -96 // límite del final de la ruta
export const NAV_SPEED = 8 // unidades por segundo con W/S o las flechas
export const NAV_STRAFE_SPEED = 2 // A/D o flechas laterales
export const NAV_ACCEL = 6 // qué tan rápido alcanza la velocidad pedida
export const WHEEL_GAIN = 0.06 // velocidad que suma cada unidad de la rueda o del touchpad
export const WHEEL_MAX_SPEED = 10
export const WHEEL_DECAY = 3.5 // qué tan rápido se frena el impulso de la rueda
export const JUMP_IMPULSE = 2.5

// Cámara: sigue al cuerpo con suavizado (lerp). La mirada se gira con Q/E,
// las flechas laterales o arrastrando con el clic presionado.
export const WALKER_RADIUS = 0.4
export const WALKER_HALF_HEIGHT = 0.4 // mitad de la parte recta de la cápsula
export const EYE_HEIGHT = 3.5 // altura de la cámara sobre el agua, en reposo
export const NAV_SMOOTHING = 5 // más alto = la cámara sigue más rápido
export const LOOK_START_PITCH = -0.07 // inclinación inicial (radianes, un poco hacia abajo)
export const LOOK_MAX_PITCH = 0.9 // cuánto se puede mirar hacia arriba o abajo (radianes)
export const TURN_SPEED = 1.8 // giro con teclas, en radianes por segundo
export const DRAG_SENSITIVITY = 0.004 // giro por cada píxel arrastrado
export const LOOK_SMOOTHING = 12 // más alto = la vista sigue el giro más rápido

// Estación: zona a lo largo de la carretera donde "llegas" a un proyecto.
export const STATION_Z_OFFSET = 2 // centro de la zona, respecto al centro de la ciudad

// Navegación: margen antes de las paredes donde el visitante se detiene solo
// (así no empuja contra la pared y no rebota).
export const NAV_EDGE_MARGIN = 0.3
export const NAV_MAX_DELTA = 0.1 // tope del tiempo entre fotogramas, en segundos

// Cielo y sol visible (estética sunset). El sol es un disco con franjas, lejos
// en el horizonte y con su parte baja escondida bajo el agua.
export const SKY_RADIUS = 800
export const SUN_DISC_Z = -220
export const SUN_DISC_RADIUS = 40
// Altura del centro del disco sobre el agua. Con 0.45 del radio, su parte de
// abajo (la de las franjas) queda en parte tapada por el agua.
export const SUN_DISC_Y = SUN_DISC_RADIUS * 0.45
