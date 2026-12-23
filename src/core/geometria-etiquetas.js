// ====================================================================
// GEOMETRÍA DE ETIQUETAS — posiciones de las horas y siglas que cuelgan de la barra de progreso (sin DOM)
// ====================================================================
// Cada marca de la barra es una "T" con flecha: sale hacia su lado y termina en el medio de su etiqueta.
// La etiqueta queda a la izquierda del conector; si no entra, se espeja a la derecha.
export const ANCHO_CONECTOR = 27;        // de la marca al final de la línea diagonal (vista diaria; coincide con el path de las marcas de index.html)
export const SEPARACION_ETIQUETA = 2;    // del final de la línea a la etiqueta
export const MARGEN_HORAS = 12;          // separación mínima entre horas del mismo lado antes de reubicar la entrada
const ANCHO_DIAGONAL = 16;        // de la marca al borde de la etiqueta de la vista semanal (línea diagonal más separación)
const MEDIO_ANCHO_MARCA = 3;

/**
 * Posición de una etiqueta de ancho `w` colgada de una marca ubicada en `x` (px desde el borde izquierdo de la pista).
 * `left` es donde va la etiqueta; `desde`/`hasta` es el tramo horizontal que ocupa el conector con su etiqueta
 * (más `margen / 2` a cada lado de la etiqueta), para detectar choques con otras marcas del mismo lado.
 * Con `forzarEspejado` la etiqueta va a la derecha aunque a la izquierda entre (cuando a su izquierda hay otra hora que no se puede mover).
 * @param {number} x
 * @param {number} w
 * @param {number} [margen]
 * @param {boolean} [forzarEspejado]
 */
export function geometriaConector(x, w, margen = 0, forzarEspejado = false) {
    const espejado = forzarEspejado || x - ANCHO_CONECTOR - SEPARACION_ETIQUETA - w < 0;
    const left = espejado ? x + ANCHO_CONECTOR + SEPARACION_ETIQUETA : x - ANCHO_CONECTOR - SEPARACION_ETIQUETA - w;
    return {
        espejado,
        left,
        desde: espejado ? x - MEDIO_ANCHO_MARCA : left - margen / 2,
        hasta: espejado ? left + w + margen / 2 : x + MEDIO_ANCHO_MARCA
    };
}

/**
 * Vista semanal: la línea sale de la marca a 45° (hacia abajo/arriba y a la izquierda) y la etiqueta (sigla y, debajo, tiempo neto o tipo de día), derecha, queda
 * con su borde pegado al final de la línea. Si a la izquierda no hay lugar, todo se espeja a la derecha.
 * `left` es el borde izquierdo de la etiqueta; `desde`/`hasta` es el tramo de pista que ocupa (más `margen / 2` a cada lado), para detectar choques con otras del mismo lado.
 * @param {number} x
 * @param {number} w ancho de la etiqueta (el de su línea más larga)
 * @param {number} [margen]
 * @param {boolean} [forzarEspejado] a la derecha aunque a la izquierda entre
 */
export function geometriaDiagonal(x, w, margen = 0, forzarEspejado = false) {
    const espejado = forzarEspejado || x - ANCHO_DIAGONAL - w < 0;
    const left = espejado ? x + ANCHO_DIAGONAL : x - ANCHO_DIAGONAL - w;
    return {
        espejado,
        left,
        desde: espejado ? x - MEDIO_ANCHO_MARCA : left - margen / 2,
        hasta: espejado ? left + w + margen / 2 : x + MEDIO_ANCHO_MARCA
    };
}

/**
 * Vista semanal: elige para cada etiqueta lado (arriba/abajo) y dirección (a la izquierda de su marca o espejada a la derecha) de modo que se vean todas las que se pueda.
 * Prueba todas las combinaciones (son pocos días) y se queda con la que muestra más etiquetas, valorando más las de mayor prioridad; a igual cantidad,
 * la que respeta más el lado preferido y la dirección normal (a la izquierda). Una etiqueta no se espeja si se sale de la pista por la derecha
 * ni va a la izquierda si se sale por la izquierda. Las que no entran de ninguna forma quedan sin lado (`null`: solo el punto).
 * @template {{ x: number, w: number, preferido: 'arriba' | 'abajo', prioridad?: number }} T
 * @param {T[]} items
 * @param {number} ancho ancho de la pista
 * @param {number} [margen] separación mínima entre etiquetas del mismo lado
 * @returns {Map<T, { lado: 'arriba' | 'abajo' | null, left: number, espejado: boolean }>}
 */
export function ubicarEtiquetasSemana(items, ancho, margen = 0) {
    const opciones = items.map(it => {
        const izq = geometriaDiagonal(it.x, it.w, margen, false);
        const der = geometriaDiagonal(it.x, it.w, margen, true);
        const direcciones = [];
        if (!izq.espejado) direcciones.push({ g: izq, costo: 0 });
        if (der.left + it.w <= ancho) direcciones.push({ g: der, costo: izq.espejado ? 0 : 1 });
        const otro = it.preferido === 'arriba' ? 'abajo' : 'arriba';
        const valor = 1000 + 100 * (it.prioridad ?? 2);
        const lista = [];
        [it.preferido, otro].forEach((lado, i) => direcciones.forEach(d =>
            lista.push({ lado, g: d.g, puntos: valor - 2 * i - d.costo })));
        return lista.sort((a, b) => b.puntos - a.puntos);
    });
    const maximo = opciones.map(l => l[0]?.puntos ?? 0);
    const restante = maximo.map((_, i) => maximo.slice(i).reduce((s, v) => s + v, 0));
    /** @type {Record<'arriba' | 'abajo', { desde: number, hasta: number }[]>} */
    const ocupado = { arriba: [], abajo: [] };
    /** @type {any[]} */
    const actual = [];
    /** @type {{ puntos: number, eleccion: any[] }} */
    let mejor = { puntos: -1, eleccion: [] };
    const buscar = (i, puntos) => {
        if (puntos + (restante[i] ?? 0) <= mejor.puntos) return;
        if (i === items.length) { mejor = { puntos, eleccion: [...actual] }; return; }
        for (const op of opciones[i]) {
            const { desde, hasta } = op.g;
            if (!ocupado[op.lado].every(o => hasta <= o.desde || desde >= o.hasta)) continue;
            ocupado[op.lado].push(op.g); actual.push(op);
            buscar(i + 1, puntos + op.puntos);
            ocupado[op.lado].pop(); actual.pop();
        }
        actual.push(null);
        buscar(i + 1, puntos);
        actual.pop();
    };
    buscar(0, 0);
    const resultado = new Map();
    items.forEach((it, i) => {
        const op = mejor.eleccion[i];
        const sinLugar = geometriaDiagonal(it.x, it.w, margen);
        resultado.set(it, op ? { lado: op.lado, left: op.g.left, espejado: op.g.espejado } : { lado: null, left: sinLugar.left, espejado: sinLugar.espejado });
    });
    return resultado;
}

/**
 * La hora de entrada pasa arriba de la barra si la de salida la pisa o queda pegada, salvo que arriba esté la etiqueta del buffer en ese mismo tramo.
 * Sin ancho medido (pista oculta, todo vale 0) no se decide nada: devuelve `false`.
 * @param {{ ancho: number, entradaLeft: number, entradaAncho: number, salidaLeft: number, bufferLeft?: number | null }} p
 */
export function entradaDebeSubir({ ancho, entradaLeft, entradaAncho, salidaLeft, bufferLeft = null }) {
    if (!(ancho > 0)) return false;
    const finEntrada = entradaLeft + entradaAncho + MARGEN_HORAS;
    const salidaChoca = salidaLeft < finEntrada;
    const arribaOcupado = bufferLeft !== null && bufferLeft < finEntrada;
    return salidaChoca && !arribaOcupado;
}

/**
 * La hora de salida pasa a la derecha de su conector cuando la pisa la de entrada y la entrada no puede subir porque arriba está la etiqueta del buffer en ese mismo
 * tramo (es el caso de `entradaDebeSubir` que no tiene salida: sin esto las dos horas quedaban pegadas o encimadas, p. ej. con muchas horas corridas y tiempo extra).
 * @param {{ ancho: number, entradaLeft: number, entradaAncho: number, salidaLeft: number, bufferLeft?: number | null }} p
 */
export function salidaDebeEspejarse({ ancho, entradaLeft, entradaAncho, salidaLeft, bufferLeft = null }) {
    if (!(ancho > 0)) return false;
    const finEntrada = entradaLeft + entradaAncho + MARGEN_HORAS;
    return salidaLeft < finEntrada && bufferLeft !== null && bufferLeft < finEntrada;
}

// ====================================================================
// DESCRIPCIÓN DEL HITO ENFOCADO — texto que se despliega junto a la hora mientras el ciclo del número grande muestra esa fase
// ====================================================================
export const SEPARACION_DESCRIPCION = 6;           // de la descripción a la hora
export const MARGEN_DESCRIPCION_DERECHA = 0;       // lo que puede sobresalir una descripción desplegada a la derecha del final de la pista (la píldora ya suma ~7 px más y la tarjeta tiene ~8 px de aire a ese lado)

/**
 * Lugar libre (px) para la descripción de un hito: desde el borde de su etiqueta hasta el primer obstáculo en la dirección en que se despliega.
 * Hacia la izquierda `borde` es el borde izquierdo de la etiqueta y `limite` lo que hay a su izquierda (0 o el final de la hora de entrada);
 * hacia la derecha `borde` es el borde derecho y `limite` lo que hay a su derecha (otra etiqueta o el final de la pista).
 * @param {'izquierda' | 'derecha'} direccion
 * @param {number} borde
 * @param {number} limite
 */
export function holguraDescripcion(direccion, borde, limite) {
    return direccion === 'izquierda' ? borde - limite : limite - borde;
}

/**
 * Qué versión de la descripción entra en `holgura`: la larga, la abreviada o ninguna (queda solo la hora resaltada; el número grande ya dice qué es).
 * Sin versión abreviada, pasar `Infinity` en `anchoCorta`.
 * @param {number} holgura
 * @param {number} anchoLarga
 * @param {number} [anchoCorta]
 * @returns {'larga' | 'corta' | 'ninguna'}
 */
export function nivelDescripcion(holgura, anchoLarga, anchoCorta = Infinity) {
    if (holgura >= anchoLarga + SEPARACION_DESCRIPCION) return 'larga';
    if (holgura >= anchoCorta + SEPARACION_DESCRIPCION) return 'corta';
    return 'ninguna';
}

/**
 * Lugar libre (px) para desplegar la descripción hacia la derecha de una etiqueta que no se mueve (borde izquierdo `left`, ancho `w`) en una pista de ancho `ancho`.
 * La etiqueta cuelga a la izquierda de su conector, así que a la derecha de la hora siempre queda más lugar que en cualquier otra posición de la misma marca
 * (la descripción cruza el conector); es también lo único posible en el registro cerrado, donde la hora no tiene conector.
 * @param {number} left
 * @param {number} w
 * @param {number} ancho
 */
export function holguraHaciaDerecha(left, w, ancho) {
    return holguraDescripcion('derecha', left + w, ancho + MARGEN_DESCRIPCION_DERECHA);
}
