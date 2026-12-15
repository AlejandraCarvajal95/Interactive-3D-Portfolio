// Reloj compartido de los shaders GLSL: un solo valor, en segundos, que
// ShaderClock actualiza en cada cuadro. Los materiales lo reciben como uniform
// (`uTime`) por referencia, así no hay que repartir el valor a cada material.
// Con WebGPU no hace falta: TSL ya trae su propio nodo `time`.
let seconds = 0

export const setShaderTime = (value) => {
  seconds = value
}

export const timeUniform = {
  get value() {
    return seconds
  },
}
