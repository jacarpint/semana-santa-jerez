/**
 * Documento OpenAPI 3.1 de la API pública.
 *
 * No documenta los endpoints de administración ni de push: requieren sesión o
 * secreto y no forman parte del contrato público.
 *
 * El documento se contrasta con los contratos zod de `./contracts.ts` y con la
 * realidad de cada `route.ts` (tests en `src/lib/__tests__/openapi.test.ts`).
 * Si la ruta cambia de forma, hay que cambiar aquí y en el contrato: no vale
 * documentar el modelo interno "ideal".
 */

export function crearOpenApi(base: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Carrera Oficial · Semana Santa de Jerez",
      version: "0.1.0",
      summary: "Datos abiertos de la Semana Santa de Jerez de la Frontera.",
      description:
        "API de lectura de hermandades, recorridos, cortes, posiciones simuladas, rutas peatonales, meteo y avisos. Los datos parten del programa oficial de 2026 aplicado al calendario de 2027; no hay SLA y conviene atribuir la fuente.",
      license: { name: "Uso ciudadano con atribución", url: `${base}/docs/DATOS.md` },
    },
    servers: [{ url: base, description: "Producción" }],
    tags: [
      { name: "estado", description: "Salud y versión del dataset" },
      { name: "cofradias", description: "Hermandades, horarios y fichas" },
      { name: "vivo", description: "Mapa, posiciones y cortes" },
      { name: "rutas", description: "Planificador peatonal" },
      { name: "apoyo", description: "Meteo, configuración, calendario y avisos" },
    ],
    security: [{}, { TokenApi: [] }],
    paths: {
      "/api/estado": {
        get: {
          tags: ["estado"],
          operationId: "getEstado",
          summary: "Estado del dataset",
          responses: {
            "200": {
              description: "Fuente activa y versión publicada.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/Estado" } },
              },
            },
          },
        },
      },
      "/api/cofradias": {
        get: {
          tags: ["cofradias"],
          operationId: "getCofradias",
          summary: "Listado o detalle de hermandades",
          parameters: [
            {
              name: "id",
              in: "query",
              required: false,
              description: "Slug o id de la cofradía. Si falta, se devuelve el listado.",
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": {
              description:
                "Listado ligero (sin `id`) o ficha completa envuelta en `cofradia` (con `id`).",
              content: {
                "application/json": {
                  schema: {
                    oneOf: [
                      { $ref: "#/components/schemas/ListadoCofradias" },
                      { $ref: "#/components/schemas/CofradiaDetalle" },
                    ],
                  },
                },
              },
            },
            "404": { description: "Cofradía no encontrada." },
            "500": { description: "La respuesta no cumple el contrato (`respuesta_invalida`)." },
          },
        },
      },
      "/api/mapa": {
        get: {
          tags: ["vivo"],
          operationId: "getMapa",
          summary: "Datos del mapa por día",
          description:
            "Recorridos completos del día, puntos recomendados y agenda semanal. Se publica un `ETag`: si el cliente repite la petición con `If-None-Match` y nada ha cambiado, la API responde 304 sin cuerpo.",
          parameters: [
            { $ref: "#/components/parameters/Day" },
            { $ref: "#/components/parameters/IfNoneMatch" },
          ],
          responses: {
            "200": {
              description: "Cofradías del día, puntos y agenda semanal.",
              headers: {
                ETag: {
                  description:
                    "Huella del documento. Envíala en `If-None-Match` para revalidar.",
                  schema: { type: "string" },
                },
                "Cache-Control": {
                  description: "Directivas de caché aplicadas por la ruta.",
                  schema: { type: "string" },
                },
              },
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/MapaDia" } },
              },
            },
            "304": {
              description:
                "Sin cambios: el `If-None-Match` coincide con el ETag actual. La respuesta no lleva cuerpo.",
            },
          },
        },
      },
      "/api/horarios": {
        get: {
          tags: ["vivo"],
          operationId: "getHorarios",
          summary: "Horarios de paso por puntos",
          description:
            "Próximos cortejos por Aladro, Asunción, Catedral, Arenal o Calle Larga. Cada paso indica si la hora procede de un control oficial o de una estimación.",
          parameters: [
            {
              name: "punto",
              in: "query",
              required: false,
              description: "aladro | asuncion | catedral | arenal | larga",
              schema: { type: "string", default: "catedral" },
            },
            { $ref: "#/components/parameters/Day" },
            { $ref: "#/components/parameters/Time" },
          ],
          responses: {
            "200": {
              description: "Horarios ordenados por proximidad al momento pedido.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      source: { type: "string" },
                      version: { type: "string" },
                      punto: { type: "object" },
                      dia: { type: "string" },
                      total: { type: "integer" },
                      pasos: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            "400": { description: "Día desconocido." },
            "404": { description: "Punto desconocido." },
          },
        },
      },
      "/api/positions": {
        get: {
          tags: ["vivo"],
          operationId: "getPositions",
          summary: "Posiciones simuladas",
          parameters: [
            { $ref: "#/components/parameters/Day" },
            { $ref: "#/components/parameters/Time" },
            { $ref: "#/components/parameters/At" },
          ],
          responses: {
            "200": {
              description: "Estado de cada cortejo en el instante pedido.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/Posiciones" } },
              },
            },
            "500": { description: "La respuesta no cumple el contrato (`respuesta_invalida`)." },
          },
        },
      },
      "/api/closures": {
        get: {
          tags: ["vivo"],
          operationId: "getClosures",
          summary: "Cortes de calle activos",
          parameters: [
            { $ref: "#/components/parameters/Day" },
            { $ref: "#/components/parameters/Time" },
            { $ref: "#/components/parameters/At" },
          ],
          responses: {
            "200": {
              description:
                "Cortes fijos y tramos ocupados por los cortejos, con el margen aplicado.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/Cortes" } },
              },
            },
            "500": { description: "La respuesta no cumple el contrato (`respuesta_invalida`)." },
          },
        },
      },
      "/api/rutas": {
        post: {
          tags: ["rutas"],
          operationId: "postRuta",
          summary: "Planificador peatonal sin cortes",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PeticionRuta" },
              },
            },
          },
          responses: {
            "200": {
              description: "Ruta calculada con proveedor, pasos y cortes.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/RutaPlan" } },
              },
            },
            "400": { description: "Coordenadas o modo inválidos." },
            "429": { description: "Demasiadas peticiones; reintenta más tarde." },
          },
        },
      },
      "/api/weather": {
        get: {
          tags: ["apoyo"],
          operationId: "getWeather",
          summary: "Meteorología de Jerez",
          responses: {
            "200": {
              description: "Tiempo actual y pronóstico.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/Weather" } },
              },
            },
          },
        },
      },
      "/api/configuracion": {
        get: {
          tags: ["apoyo"],
          operationId: "getConfiguracion",
          summary: "Configuración pública",
          responses: {
            "200": {
              description: "Margen de cortes vigente.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { margenCorteMin: { type: "integer", minimum: 0, maximum: 60 } },
                  },
                },
              },
            },
          },
        },
      },
      "/api/calendario": {
        get: {
          tags: ["apoyo"],
          operationId: "getCalendario",
          summary: "Calendario iCalendar",
          parameters: [
            {
              name: "cofradia",
              in: "query",
              schema: { type: "string" },
              description: "Slug de una cofradía.",
            },
            {
              name: "dia",
              in: "query",
              schema: { type: "string" },
              description: "Día de la Semana Santa.",
            },
            {
              name: "cofradias",
              in: "query",
              schema: { type: "string" },
              description: "Slugs separados por comas.",
            },
            {
              name: "semana",
              in: "query",
              schema: { type: "string", enum: ["1"] },
              description: "Semana completa.",
            },
          ],
          responses: {
            "200": {
              description: "Evento o calendario .ics.",
              content: { "text/calendar": { schema: { type: "string" } } },
            },
            "404": { description: "Cofradía no encontrada." },
          },
        },
      },
      "/api/notificaciones": {
        post: {
          tags: ["apoyo"],
          operationId: "postNotificaciones",
          summary: "Avisos in-app",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["favoritos"],
                  properties: {
                    favoritos: {
                      type: "array",
                      maxItems: 46,
                      items: { type: "string", maxLength: 80 },
                      description: "Slugs o ids de las cofradías guardadas en «Mi plan».",
                    },
                    when: { type: "string", format: "date-time" },
                    day: {
                      type: "string",
                      description: "En simulación, día de la Semana Santa.",
                    },
                    time: {
                      type: "string",
                      pattern: "^([01]\\d|2[0-3]):[0-5]\\d$",
                      description: "En simulación, hora de pared en Europe/Madrid (HH:MM).",
                    },
                    mode: {
                      type: "string",
                      enum: ["real", "simulado"],
                      description: "Si es simulado, day+time mandan sobre when.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Avisos ordenados por prioridad y hora (máximo 12).",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/Notificaciones" } },
              },
            },
            "413": { description: "Cuerpo demasiado grande." },
            "429": { description: "Demasiadas peticiones seguidas." },
            "500": { description: "La respuesta no cumple el contrato (`respuesta_invalida`)." },
          },
        },
      },
      "/api/openapi": {
        get: {
          tags: ["estado"],
          operationId: "getOpenApi",
          summary: "Este documento",
          responses: {
            "200": {
              description: "Documento OpenAPI 3.1.",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
      "/api/reportes": {
        get: {
          tags: ["apoyo"],
          operationId: "getReportes",
          summary: "Avisos ciudadanos aprobados",
          responses: {
            "200": {
              description: "Avisos aprobados en las últimas 6 horas.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      total: { type: "integer" },
                      ventanaHoras: { type: "integer" },
                      reportes: {
                        type: "array",
                        items: { $ref: "#/components/schemas/Reporte" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ["apoyo"],
          operationId: "postReporte",
          summary: "Enviar un aviso ciudadano",
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/PeticionReporte" } },
            },
          },
          responses: {
            "201": {
              description: "Aviso creado y pendiente de moderación.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      reporte: { $ref: "#/components/schemas/Reporte" },
                      mensaje: { type: "string" },
                    },
                  },
                },
              },
            },
            "400": { description: "Datos inválidos." },
            "429": { description: "Demasiados avisos seguidos." },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        TokenApi: {
          type: "http",
          scheme: "bearer",
          description:
            "Token opcional para medios y hostelería. Sin token la API funciona con 120 peticiones/min por IP; con token se aplica su límite propio y se registra el uso. Se solicita al Consejo/equipo del proyecto.",
        },
      },
      parameters: {
        Day: {
          name: "day",
          in: "query",
          required: false,
          description: "Día de la Semana Santa.",
          schema: { $ref: "#/components/schemas/DayId" },
        },
        Time: {
          name: "time",
          in: "query",
          required: false,
          description: "Hora local de Jerez (HH:MM).",
          schema: { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
        },
        At: {
          name: "at",
          in: "query",
          required: false,
          description: "Instante ISO 8601; alternativa a day+time.",
          schema: { type: "string", format: "date-time" },
        },
        IfNoneMatch: {
          name: "If-None-Match",
          in: "header",
          required: false,
          description:
            "ETag devuelto por una petición anterior. Si no hay cambios, la respuesta es 304.",
          schema: { type: "string" },
        },
      },
      schemas: {
        DayId: {
          type: "string",
          enum: [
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
          ],
        },
        LatLng: {
          type: "object",
          required: ["lat", "lon"],
          properties: {
            lat: { type: "number", minimum: -90, maximum: 90 },
            lon: { type: "number", minimum: -180, maximum: 180 },
          },
        },
        Estado: {
          type: "object",
          required: ["source", "cofradias", "pasos"],
          properties: {
            source: { type: "string", enum: ["demo", "published"] },
            version: { type: ["integer", "null"] },
            publishedAt: { type: ["string", "null"], format: "date-time" },
            cofradias: { type: "integer" },
            pasos: { type: "integer" },
            aviso: { type: "string" },
          },
        },
        Colores: {
          type: "object",
          required: ["tunica", "capirote", "acento"],
          properties: {
            tunica: { type: "string" },
            capirote: { type: "string" },
            acento: { type: "string" },
          },
        },
        Horario: {
          type: "object",
          required: [
            "salida",
            "salidaUltimoPaso",
            "carreraInicio",
            "estacion",
            "carreraFin",
            "recogidaCruz",
            "recogida",
          ],
          properties: {
            salida: { type: "string" },
            salidaUltimoPaso: { type: "string" },
            carreraInicio: { type: "string" },
            carreraAsuncion: { type: "string" },
            estacion: { type: "string" },
            carreraFin: { type: "string" },
            recogidaCruz: { type: "string" },
            recogida: { type: "string" },
            estimado: { type: "boolean" },
          },
        },
        Paso: {
          type: "object",
          required: ["id", "nombre", "tipo", "autor", "año", "descripcion"],
          properties: {
            id: { type: "string" },
            nombre: { type: "string" },
            tipo: { type: "string", enum: ["cristo", "virgen", "misterio", "palio"] },
            autor: { type: "string" },
            año: { type: "integer" },
            descripcion: { type: "string" },
          },
        },
        /** Recorte de `Paso` que viaja en el listado. */
        PasoListado: {
          type: "object",
          required: ["id", "nombre", "tipo"],
          properties: {
            id: { type: "string" },
            nombre: { type: "string" },
            tipo: { type: "string", enum: ["cristo", "virgen", "misterio", "palio"] },
          },
        },
        HitoRecorrido: {
          type: "object",
          required: ["nombre", "minuto", "lat", "lon"],
          properties: {
            nombre: { type: "string" },
            minuto: { type: "integer" },
            lat: { type: "number" },
            lon: { type: "number" },
          },
        },
        Recorrido: {
          type: "object",
          required: ["hitos", "nombresCalles", "callesOficiales", "duracionTotalMin"],
          properties: {
            hitos: { type: "array", items: { $ref: "#/components/schemas/HitoRecorrido" } },
            nombresCalles: { type: "array", items: { type: "string" } },
            callesOficiales: { type: "array", items: { type: "string" } },
            duracionTotalMin: { type: "integer" },
          },
        },
        ControlHorario: {
          type: "object",
          required: [
            "id",
            "nombre",
            "tipo",
            "horaCabeza",
            "horaCola",
            "minutoCabeza",
            "minutoCola",
          ],
          properties: {
            id: { type: "string" },
            nombre: { type: "string" },
            tipo: {
              type: "string",
              enum: ["salida", "carrera", "estacion", "recogida"],
            },
            horaCabeza: { type: "string" },
            horaCola: { type: ["string", "null"] },
            minutoCabeza: { type: "integer" },
            minutoCola: { type: ["integer", "null"] },
            lat: { type: "number" },
            lon: { type: "number" },
          },
        },
        Cofradia: {
          type: "object",
          required: [
            "id",
            "slug",
            "nombre",
            "nombreCorto",
            "dia",
            "templo",
            "temploId",
            "colores",
            "hermanos",
            "nazarenos",
            "pasos",
            "horario",
            "recorrido",
            "controles",
            "historia",
            "curiosidades",
            "puntosRecomendados",
            "emblema",
          ],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            nombre: { type: "string" },
            nombreCorto: { type: "string" },
            dia: { $ref: "#/components/schemas/DayId" },
            templo: { type: "string" },
            temploId: { type: "string" },
            colores: { $ref: "#/components/schemas/Colores" },
            hermanos: { type: "integer" },
            nazarenos: { type: "integer" },
            tiempoPasoMin: { type: "integer" },
            pasos: { type: "array", items: { $ref: "#/components/schemas/Paso" } },
            horario: { $ref: "#/components/schemas/Horario" },
            recorrido: { $ref: "#/components/schemas/Recorrido" },
            controles: {
              type: "array",
              items: { $ref: "#/components/schemas/ControlHorario" },
            },
            historia: { type: "string" },
            curiosidades: { type: "array", items: { type: "string" } },
            puntosRecomendados: { type: "array", items: { type: "string" } },
            emblema: { type: "string" },
          },
        },
        /** Elemento del listado: proyección ligera de `Cofradia`. */
        CofradiaListado: {
          type: "object",
          required: [
            "id",
            "slug",
            "nombre",
            "nombreCorto",
            "dia",
            "templo",
            "colores",
            "emblema",
            "hermanos",
            "nazarenos",
            "pasos",
            "horario",
            "duracionMin",
          ],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            nombre: { type: "string" },
            nombreCorto: { type: "string" },
            dia: { $ref: "#/components/schemas/DayId" },
            templo: { type: "string" },
            colores: { $ref: "#/components/schemas/Colores" },
            emblema: { type: "string" },
            hermanos: { type: "integer" },
            nazarenos: { type: "integer" },
            pasos: { type: "array", items: { $ref: "#/components/schemas/PasoListado" } },
            horario: { $ref: "#/components/schemas/Horario" },
            duracionMin: { type: "integer" },
          },
        },
        HoraDePaso: {
          type: "object",
          required: ["nombre", "hora", "minuto"],
          properties: {
            nombre: { type: "string" },
            hora: { type: "string" },
            minuto: { type: "integer" },
          },
        },
        CofradiaDetalle: {
          type: "object",
          required: ["source", "version", "cofradia"],
          properties: {
            source: { type: "string", enum: ["demo", "published"] },
            version: { type: ["integer", "null"] },
            cofradia: {
              allOf: [
                { $ref: "#/components/schemas/Cofradia" },
                {
                  type: "object",
                  required: ["horasDePaso"],
                  properties: {
                    horasDePaso: {
                      type: "array",
                      items: { $ref: "#/components/schemas/HoraDePaso" },
                    },
                  },
                },
              ],
            },
          },
        },
        ListadoCofradias: {
          type: "object",
          required: ["source", "version", "aviso", "total", "cofradias"],
          properties: {
            source: { type: "string", enum: ["demo", "published"] },
            version: { type: ["integer", "null"] },
            aviso: { type: "string" },
            total: { type: "integer" },
            cofradias: {
              type: "array",
              items: { $ref: "#/components/schemas/CofradiaListado" },
            },
          },
        },
        Punto: {
          type: "object",
          required: ["id", "nombre", "tipo", "descripcion", "lat", "lon"],
          properties: {
            id: { type: "string" },
            nombre: { type: "string" },
            tipo: {
              type: "string",
              enum: ["plaza", "templo", "mirador", "servicio", "barrio", "gastronomia"],
            },
            descripcion: { type: "string" },
            icono: { type: "string" },
            lat: { type: "number" },
            lon: { type: "number" },
          },
        },
        PuntoRecomendado: {
          type: "object",
          required: ["id", "pointId", "cofradias", "porque", "consejo", "aforo"],
          properties: {
            id: { type: "string" },
            pointId: { type: "string" },
            cofradias: { type: "array", items: { type: "string" } },
            porque: { type: "string" },
            consejo: { type: "string" },
            aforo: { type: "string", enum: ["alto", "medio", "bajo"] },
          },
        },
        PuntoMapa: {
          type: "object",
          required: ["punto", "recomendado"],
          properties: {
            punto: { $ref: "#/components/schemas/Punto" },
            recomendado: { $ref: "#/components/schemas/PuntoRecomendado" },
          },
        },
        CofradiaAgenda: {
          type: "object",
          required: [
            "id",
            "slug",
            "nombreCorto",
            "dia",
            "templo",
            "colores",
            "emblema",
            "horario",
            "controles",
          ],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            nombreCorto: { type: "string" },
            dia: { $ref: "#/components/schemas/DayId" },
            templo: { type: "string" },
            colores: {
              type: "object",
              required: ["tunica", "acento"],
              properties: {
                tunica: { type: "string" },
                acento: { type: "string" },
              },
            },
            emblema: { type: "string" },
            horario: { $ref: "#/components/schemas/Horario" },
            controles: {
              type: "array",
              items: {
                type: "object",
                required: ["nombre", "minutoCabeza"],
                properties: {
                  nombre: { type: "string" },
                  minutoCabeza: { type: "integer" },
                },
              },
            },
          },
        },
        MapaDia: {
          type: "object",
          required: ["day", "fecha", "source", "version", "cofradias", "puntos", "agenda"],
          properties: {
            day: { $ref: "#/components/schemas/DayId" },
            fecha: { type: "string", format: "date" },
            source: { type: "string", enum: ["demo", "published"] },
            version: { type: ["integer", "null"] },
            cofradias: {
              type: "array",
              description:
                "Cofradías del día. En la madrugada incluye las del Jueves que siguen en la calle.",
              items: { $ref: "#/components/schemas/Cofradia" },
            },
            puntos: { type: "array", items: { $ref: "#/components/schemas/PuntoMapa" } },
            agenda: { type: "array", items: { $ref: "#/components/schemas/CofradiaAgenda" } },
          },
        },
        VentanaCofradia: {
          type: "object",
          required: ["salida", "salidaUltimoPaso", "estacion", "recogidaCruz", "recogida"],
          properties: {
            salida: { type: "string", format: "date-time" },
            salidaUltimoPaso: { type: "string", format: "date-time" },
            estacion: { type: "string", format: "date-time" },
            recogidaCruz: { type: "string", format: "date-time" },
            recogida: { type: "string", format: "date-time" },
          },
        },
        PosicionCofradia: {
          type: "object",
          description:
            "Objeto plano de `/api/positions`; no incluye la ficha completa de la cofradía.",
          required: [
            "id",
            "slug",
            "nombre",
            "dia",
            "estado",
            "posicion",
            "cola",
            "progreso",
            "hitoSiguiente",
            "minutosParaSalida",
            "minutosParaRecogida",
            "horario",
            "ventana",
          ],
          properties: {
            id: { type: "string" },
            slug: { type: "string" },
            nombre: { type: "string", description: "Nombre corto de la cofradía." },
            dia: { $ref: "#/components/schemas/DayId" },
            estado: {
              type: "string",
              enum: ["antes", "en-la-calle", "en-carrera", "volviendo", "recogida"],
            },
            posicion: {
              anyOf: [{ $ref: "#/components/schemas/LatLng" }, { type: "null" }],
            },
            cola: {
              anyOf: [{ $ref: "#/components/schemas/LatLng" }, { type: "null" }],
            },
            progreso: { type: "number", minimum: 0, maximum: 1 },
            hitoSiguiente: { type: ["string", "null"] },
            minutosParaSalida: { type: "integer" },
            minutosParaRecogida: { type: "integer" },
            horario: { $ref: "#/components/schemas/Horario" },
            ventana: { $ref: "#/components/schemas/VentanaCofradia" },
          },
        },
        Posiciones: {
          type: "object",
          required: [
            "source",
            "mode",
            "version",
            "generatedAt",
            "at",
            "dia",
            "hora",
            "resumen",
            "cofradias",
          ],
          properties: {
            source: { type: "string", examples: ["simulated"] },
            mode: { type: "string", examples: ["demo"] },
            version: { type: ["integer", "null"] },
            generatedAt: { type: "string", format: "date-time" },
            at: { type: "string", format: "date-time" },
            dia: { $ref: "#/components/schemas/DayId" },
            hora: { type: "string" },
            resumen: {
              type: "object",
              required: ["total", "enLaCalle", "enCarrera"],
              properties: {
                total: { type: "integer" },
                enLaCalle: { type: "integer" },
                enCarrera: { type: "integer" },
              },
            },
            cofradias: {
              type: "array",
              items: { $ref: "#/components/schemas/PosicionCofradia" },
            },
          },
        },
        Corte: {
          type: "object",
          required: [
            "id",
            "calle",
            "edgeIds",
            "inicio",
            "fin",
            "motivo",
            "cofradiaIds",
            "hasta",
          ],
          properties: {
            id: { type: "string" },
            calle: { type: "string" },
            edgeIds: { type: "array", items: { type: "string" } },
            geometria: {
              type: "array",
              items: { $ref: "#/components/schemas/LatLng" },
            },
            inicio: { type: "string" },
            fin: { type: "string" },
            motivo: { type: "string" },
            cofradiaIds: { type: "array", items: { type: "string" } },
            fijo: { type: "boolean" },
            hasta: { type: ["string", "null"] },
            cofradiaNombre: { type: "string" },
            tramos: {
              type: "array",
              items: {
                type: "array",
                items: { $ref: "#/components/schemas/LatLng" },
              },
            },
          },
        },
        Cortes: {
          type: "object",
          required: ["source", "at", "dia", "hora", "total", "cortes"],
          properties: {
            source: { type: "string", examples: ["simulated"] },
            at: { type: "string", format: "date-time" },
            dia: { $ref: "#/components/schemas/DayId" },
            hora: { type: "string" },
            total: { type: "integer" },
            margenCorteMin: {
              type: "integer",
              minimum: 0,
              maximum: 60,
              description: "Margen aplicado a los tramos dinámicos. Opcional para clientes antiguos.",
            },
            cortes: { type: "array", items: { $ref: "#/components/schemas/Corte" } },
          },
        },
        PeticionRuta: {
          type: "object",
          required: ["from", "to"],
          properties: {
            from: { $ref: "#/components/schemas/LatLng" },
            to: { $ref: "#/components/schemas/LatLng" },
            when: { type: "string", format: "date-time" },
            day: { type: "string", description: "En simulación, día de la Semana Santa." },
            time: {
              type: "string",
              pattern: "^([01]\\d|2[0-3]):[0-5]\\d$",
              description: "En simulación, hora de pared en Europe/Madrid (HH:MM).",
            },
            mode: {
              type: "string",
              enum: ["real", "simulado"],
              description: "Si es simulado, day+time mandan sobre when.",
            },
            modo: { type: "string", enum: ["peatonal", "silla-ruedas"] },
          },
        },
        RutaPlan: {
          type: "object",
          properties: {
            from: { $ref: "#/components/schemas/LatLng" },
            to: { $ref: "#/components/schemas/LatLng" },
            puntos: { type: "array", items: { $ref: "#/components/schemas/LatLng" } },
            distanciaM: { type: "integer" },
            minutos: { type: "integer" },
            calles: { type: "array", items: { type: "string" } },
            cortesEvitados: { type: "integer" },
            cruzaCortes: { type: "boolean" },
            avisos: { type: "array", items: { type: "string" } },
            proveedor: { type: "string", enum: ["ors", "valhalla", "local"] },
            pasos: { type: "array", items: { type: "object" } },
            cortes: { type: "array", items: { $ref: "#/components/schemas/Corte" } },
            cerca: { type: "array", items: { type: "object" } },
            margenCorteMin: { type: "integer" },
          },
        },
        Weather: {
          type: "object",
          properties: {
            temperatura: { type: "number" },
            sensacion: { type: "number" },
            descripcion: { type: "string" },
            viento: { type: "number" },
            humedad: { type: "number" },
            lluviaProb: { type: "number" },
            actualizado: { type: "string" },
            horas: { type: "array", items: { type: "object" } },
            dias: { type: "array", items: { type: "object" } },
          },
        },
        Notificacion: {
          type: "object",
          required: ["id", "tipo", "titulo", "cuerpo", "prioridad", "fecha"],
          properties: {
            id: { type: "string" },
            tipo: {
              type: "string",
              enum: ["salida", "carrera", "estacion", "recogida", "lluvia", "corte", "retraso"],
            },
            titulo: { type: "string" },
            cuerpo: { type: "string" },
            prioridad: { type: "string", enum: ["alta", "media", "baja"] },
            fecha: { type: "string", format: "date-time" },
            cofradiaSlug: { type: "string" },
            href: { type: "string" },
          },
        },
        Notificaciones: {
          type: "array",
          description: "Avisos ordenados por prioridad y hora; el motor recorta a 12.",
          maxItems: 12,
          items: { $ref: "#/components/schemas/Notificacion" },
        },
        Reporte: {
          type: "object",
          properties: {
            id: { type: "string" },
            tipo: { type: "string", enum: ["corte", "incidencia", "aglomeracion", "paso"] },
            descripcion: { type: "string" },
            lat: { type: ["number", "null"] },
            lon: { type: ["number", "null"] },
            puntoId: { type: ["string", "null"] },
            cofradiaSlug: { type: ["string", "null"] },
            estado: { type: "string", enum: ["pendiente", "aprobado", "rechazado"] },
            creadoEn: { type: "string", format: "date-time" },
            moderadoPor: { type: ["string", "null"] },
            moderadoEn: { type: ["string", "null"], format: "date-time" },
          },
        },
        PeticionReporte: {
          type: "object",
          required: ["tipo", "descripcion"],
          properties: {
            tipo: { type: "string", enum: ["corte", "incidencia", "aglomeracion", "paso"] },
            descripcion: { type: "string", minLength: 10, maxLength: 240 },
            puntoId: { type: "string" },
            lat: { type: "number", minimum: -90, maximum: 90 },
            lon: { type: "number", minimum: -180, maximum: 180 },
          },
        },
      },
    },
  } as const;
}
