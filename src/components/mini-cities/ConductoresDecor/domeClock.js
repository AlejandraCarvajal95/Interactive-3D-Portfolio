// Reloj propio de la ciudad de App Conductores: solo avanza cuando la cámara
// está dentro del domo. Desde afuera todo queda quieto (el vidrio esmerilado
// hacía parpadear lo que se movía detrás) y al entrar empieza a moverse.
// Dome.jsx lo actualiza en cada cuadro; el auto, las piezas, la onda del pin y
// el pasto lo leen en vez del reloj general.
// day: cuánto se ve el cielo de día (0 afuera, 1 adentro, con transición).
// zones: si la cámara está dentro de cada domo (hay uno por proyecto).
// center: el grupo del domo donde está la cámara (para poner el sol encima).
// near: si cada domo está lo bastante cerca para dibujar su interior.
export const domeClock = { inside: false, time: 0, day: 0, zones: {}, near: {}, center: null }

// A más de esta distancia (del centro del domo) no se dibuja su interior.
export const DOME_NEAR = 60

// El mismo tiempo, como uniform para los shaders (el pasto que se mece).
export const domeTimeUniform = { value: 0 }

// Cuánto avanza este cuadro: el delta normal adentro, 0 afuera.
export const domeDelta = (delta) => (domeClock.inside ? delta : 0)
