/**
 * Valida el dataset de cofradías: la semilla compilada y, si existe, el
 * snapshot publicado que sirve la app en producción.
 *
 * Comprueba que las horas oficiales se han interpretado bien, que la cabeza y
 * la cola del cortejo son coherentes, que el trazado no contiene saltos y que
 * las coordenadas caen dentro del término de Jerez.
 *
 * Uso:
 *   node scripts/datos/validate.mjs
 *   EXIGIR_PUBLICADO=1 node scripts/datos/validate.mjs   # falla si no hay latest.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TS = path.join(ROOT, "src", "lib", "data", "cofradias.ts");
const JSON_SRC = path.join(ROOT, "scripts", "data", "cofradias-2026.json");
const PUBLICADO =
  process.env.CARRERA_DATA_FILE ??
  path.join(ROOT, "public", "data", "temporada", "2027", "latest.json");
const ANIO_ESPERADO = Number(process.env.SEASON_YEAR ?? 2027);

/** Caja amplia del término municipal; un punto fuera casi seguro es un error. */
const JEREZ = { latMin: 36.5, latMax: 36.9, lonMin: -6.3, lonMax: -5.9 };
const DIAS = new Set([
  "sabado-pasion",
  "domingo-ramos",
  "lunes-santo",
  "martes-santo",
  "miercoles-santo",
  "jueves-santo",
  "madrugada",
  "viernes-santo",
  "sabado-santo",
  "domingo-resurreccion",
]);

const hhmm = (value) => {
  if (!value || typeof value !== "string") return null;
  const [h, m] = value.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
const ajustar = (value, salida) => {
  const v = hhmm(value);
  if (v == null || salida == null) return null;
  return v < salida ? v + 1440 : v;
};
const same = (a, b) => hhmm(a) === hhmm(b);
const ctrl = (c, grupo, rol) => {
  const found = (c.controles ?? []).find((x) => x.grupo === grupo && x.rol === rol);
  if (!found || found.hora == null || found.hora === "--") return null;
  return found.hora;
};
const dist = (a, b) => {
  const R = 6371008.8;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const enJerez = (p) =>
  Number.isFinite(p?.lat) &&
  Number.isFinite(p?.lon) &&
  p.lat >= JEREZ.latMin &&
  p.lat <= JEREZ.latMax &&
  p.lon >= JEREZ.lonMin &&
  p.lon <= JEREZ.lonMax;

/**
 * Reglas comunes. `fuente` solo se pasa para la semilla: permite contrastar
 * cada horario con los controles del programa oficial 2026.
 */
function validar(cofradias, { fuente = null } = {}) {
  const errors = [];
  const warnings = [];
  const slugs = new Set();

  for (const [i, c] of cofradias.entries()) {
    const nombre = c.nombreCorto ?? c.slug ?? "(sin nombre)";

    if (!c.slug || typeof c.slug !== "string") {
      errors.push(`${nombre}: sin slug`);
    } else if (slugs.has(c.slug)) {
      errors.push(`${nombre}: slug duplicado (${c.slug})`);
    } else {
      slugs.add(c.slug);
    }
    if (!DIAS.has(c.dia)) errors.push(`${nombre}: día desconocido (${c.dia})`);

    if (!c.horario) {
      errors.push(`${nombre}: sin horario`);
      continue;
    }
    const salida = hhmm(c.horario.salida);
    if (salida == null) errors.push(`${nombre}: salida inválida`);

    for (const campo of [
      "salidaUltimoPaso",
      "carreraInicio",
      "estacion",
      "carreraFin",
      "recogidaCruz",
      "recogida",
    ]) {
      if (hhmm(c.horario[campo]) == null) {
        errors.push(`${nombre}: horario.${campo} inválido (${c.horario[campo]})`);
      }
    }

    if (salida != null) {
      const salidaUltimo = ajustar(c.horario.salidaUltimoPaso, salida);
      const carreraInicio = ajustar(c.horario.carreraInicio, salida);
      const estacion = ajustar(c.horario.estacion, salida);
      const carreraFin = ajustar(c.horario.carreraFin, salida);
      const recogidaCruzMin = ajustar(c.horario.recogidaCruz, salida);
      const recogidaMin = ajustar(c.horario.recogida, salida);

      if (salidaUltimo != null && salidaUltimo < salida) {
        errors.push(`${nombre}: el último paso sale antes que la cruz`);
      }
      if (salidaUltimo != null && c.tiempoPasoMin && salidaUltimo !== salida + c.tiempoPasoMin) {
        errors.push(
          `${nombre}: salidaUltimoPaso no coincide con salida + tiempoPaso (${c.tiempoPasoMin} min)`,
        );
      }
      if (carreraInicio != null && carreraInicio < salida) {
        errors.push(`${nombre}: carreraInicio antes de la salida`);
      }
      if (estacion != null && carreraInicio != null && estacion < carreraInicio) {
        errors.push(`${nombre}: estación antes de entrar en carrera`);
      }
      if (carreraFin != null && estacion != null && carreraFin < estacion) {
        errors.push(`${nombre}: salida de carrera antes de la estación`);
      }
      if (recogidaCruzMin != null && carreraFin != null && recogidaCruzMin < carreraFin) {
        errors.push(`${nombre}: recogida de la cruz antes de salir de carrera`);
      }
      if (recogidaMin != null && recogidaCruzMin != null && recogidaMin < recogidaCruzMin) {
        errors.push(`${nombre}: recogida del último paso antes que la de la cruz`);
      }

      if (fuente) {
        const src = fuente[i];
        if (!src) {
          errors.push(`${nombre}: no aparece en el programa fuente`);
        } else {
          const aladro = ctrl(src, "aladro", "cruz");
          if (aladro && !same(c.horario.carreraInicio, aladro)) {
            errors.push(`${nombre}: carreraInicio ${c.horario.carreraInicio} ≠ aladro-cruz ${aladro}`);
          }
          const fueraCatedral = ctrl(src, "fueraCatedral", "cruz");
          if (fueraCatedral && !same(c.horario.carreraFin, fueraCatedral)) {
            errors.push(
              `${nombre}: carreraFin ${c.horario.carreraFin} ≠ fueraCatedral-cruz ${fueraCatedral}`,
            );
          }
          const catedral = ctrl(src, "catedral", "cruz");
          if (catedral && !same(c.horario.estacion, catedral)) {
            errors.push(`${nombre}: estacion ${c.horario.estacion} ≠ catedral-cruz ${catedral}`);
          }
          const entrada = ctrl(src, "entrada", "ult");
          if (entrada && !same(c.horario.recogida, entrada)) {
            errors.push(`${nombre}: recogida ${c.horario.recogida} ≠ entrada-ult ${entrada}`);
          }
          const entradaCruz = ctrl(src, "entrada", "cruz");
          if (entradaCruz && !same(c.horario.recogidaCruz, entradaCruz)) {
            errors.push(`${nombre}: recogidaCruz ${c.horario.recogidaCruz} ≠ entrada-cruz ${entradaCruz}`);
          }
          if (src.controles?.[0]?.rol === "salida" && !same(c.horario.salida, src.controles[0].hora)) {
            errors.push(`${nombre}: salida ${c.horario.salida} ≠ ${src.controles[0].hora}`);
          }
        }
      }
    }

    if (!Array.isArray(c.controles) || c.controles.length < 2) {
      errors.push(`${nombre}: controles insuficientes`);
    } else {
      for (const control of c.controles) {
        const cabeza = control.minutoCabeza ?? hhmm(control.horaCabeza);
        const cola = control.minutoCola ?? hhmm(control.horaCola);
        if (cabeza == null) errors.push(`${nombre}: control ${control.id} sin hora de cabeza`);
        if (cola != null && cabeza != null && cola < cabeza) {
          errors.push(`${nombre}: control ${control.id} con cola antes que cabeza`);
        }
      }
      if (!c.controles.some((x) => x.id === "salida")) {
        errors.push(`${nombre}: falta el control de salida`);
      }
      if (!c.controles.some((x) => x.id === "entrada")) {
        errors.push(`${nombre}: falta el control de entrada`);
      }
    }

    if (!Array.isArray(c.recorrido?.callesOficiales) || c.recorrido.callesOficiales.length === 0) {
      errors.push(`${nombre}: sin calles oficiales`);
    }
    const hitos = c.recorrido?.hitos ?? [];
    if (hitos.length < 10) {
      errors.push(`${nombre}: trazado demasiado corto (${hitos.length} hitos)`);
    }

    let fuera = 0;
    for (let j = 0; j < hitos.length; j++) {
      if (!enJerez(hitos[j])) fuera++;
      if (j === 0) continue;
      if (hitos[j].minuto < hitos[j - 1].minuto) {
        errors.push(`${nombre}: hitos con minutos no monótonos en ${j}`);
        break;
      }
      const d = dist(hitos[j - 1], hitos[j]);
      if (d > 500) {
        warnings.push(`${nombre}: salto de ${Math.round(d)} m entre hitos ${j - 1} y ${j}`);
      }
    }
    if (fuera > 0) {
      warnings.push(`${nombre}: ${fuera} hito(s) fuera del término de Jerez`);
    }

    const ultimo = hitos[hitos.length - 1]?.minuto ?? 0;
    const duracion = c.recorrido?.duracionTotalMin ?? 0;
    if (Math.abs(ultimo - duracion) > 1) {
      errors.push(
        `${nombre}: el último hito (${ultimo}) no coincide con duracionTotalMin (${duracion})`,
      );
    }

    const distancia = hitos.slice(1).reduce((acc, h, j) => acc + dist(hitos[j], h), 0);
    if (duracion > 0) {
      const velocidad = distancia / duracion;
      if (velocidad < 2 || velocidad > 40) {
        warnings.push(
          `${nombre}: velocidad media ${velocidad.toFixed(1)} m/min (${Math.round(distancia)} m / ${duracion} min)`,
        );
      }
    }

    if (c.horario.estimado) {
      warnings.push(`${nombre}: carrera oficial estimada (faltan controles de entrada o salida)`);
    }
  }

  return { errors: [...new Set(errors)], warnings };
}

function cargarSemilla() {
  const source = fs.readFileSync(TS, "utf8");
  const match = source.match(/export const COFRADIAS: Cofradia\[\] = (\[[\s\S]*\]);/);
  if (!match) throw new Error(`No se pudo leer COFRADIAS desde ${TS}`);
  return JSON.parse(match[1]);
}

function validarPublicado() {
  if (!fs.existsSync(PUBLICADO)) {
    if (process.env.EXIGIR_PUBLICADO === "1") {
      return { errors: [`No existe el snapshot publicado: ${PUBLICADO}`], warnings: [], resumen: null };
    }
    return { errors: [], warnings: [], resumen: null };
  }

  try {
    const datos = JSON.parse(fs.readFileSync(PUBLICADO, "utf8"));
    const errors = [];
    if (datos.year !== ANIO_ESPERADO) {
      errors.push(`year ${datos.year} ≠ ${ANIO_ESPERADO} esperado`);
    }
    if (!Array.isArray(datos.cofradias) || datos.cofradias.length === 0) {
      errors.push("no contiene cofradías");
      return { errors, warnings: [], resumen: null };
    }
    const resultado = validar(datos.cofradias);
    return {
      errors: [...new Set([...errors, ...resultado.errors])],
      warnings: resultado.warnings,
      resumen: {
        version: datos.version ?? null,
        year: datos.year ?? null,
        cofradias: datos.cofradias.length,
      },
    };
  } catch (error) {
    return { errors: [`No se pudo leer ${PUBLICADO}: ${error.message}`], warnings: [], resumen: null };
  }
}

const semilla = cargarSemilla();
const fuente = JSON.parse(fs.readFileSync(JSON_SRC, "utf8"));
const resultadoSemilla = validar(semilla, { fuente });

if (semilla.length !== fuente.length) {
  resultadoSemilla.errors.unshift(
    `La semilla tiene ${semilla.length} fichas y el origen ${fuente.length}`,
  );
}

const resultadoPublicado = validarPublicado();

console.log(
  `Semilla: ${semilla.length} cofradías · ${resultadoSemilla.errors.length} errores · ${resultadoSemilla.warnings.length} avisos`,
);
for (const error of resultadoSemilla.errors) console.error("  ✗", error);
for (const warning of resultadoSemilla.warnings.slice(0, 20)) console.log("  ·", warning);
if (resultadoSemilla.warnings.length > 20) {
  console.log(`  … y ${resultadoSemilla.warnings.length - 20} avisos más`);
}

if (resultadoPublicado.resumen) {
  const { version, year, cofradias } = resultadoPublicado.resumen;
  console.log(
    `Publicado: v${version ?? "?"} · ${year ?? "?"} · ${cofradias} cofradías · ${resultadoPublicado.errors.length} errores · ${resultadoPublicado.warnings.length} avisos`,
  );
  for (const error of resultadoPublicado.errors) console.error("  ✗", error);
  for (const warning of resultadoPublicado.warnings.slice(0, 20)) console.log("  ·", warning);
  if (resultadoPublicado.warnings.length > 20) {
    console.log(`  … y ${resultadoPublicado.warnings.length - 20} avisos más`);
  }
} else if (resultadoPublicado.errors.length === 0) {
  console.log("Publicado: no hay latest.json (se omite)");
} else {
  for (const error of resultadoPublicado.errors) console.error("  ✗", error);
}

if (resultadoSemilla.errors.length > 0 || resultadoPublicado.errors.length > 0) {
  process.exit(1);
}
