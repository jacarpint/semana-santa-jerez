import {
  CARRERA_OFICIAL,
  GRAPH_EDGES,
  GRAPH_NODES,
  getNode,
} from "@/lib/data/streets";
import { SERVICIOS_2026 } from "@/lib/data/servicios-2026";
import {
  ESTACIONAMIENTOS_PMR,
  PASOS_PEATONES,
  ZONAS_PMR,
} from "@/lib/data/accesibilidad";

/**
 * Plano esquemático del centro para imprimir y llevar en papel.
 *
 * Se dibuja con el mismo grafo peatonal y los mismos puntos municipales que el
 * mapa interactivo, sin teselas remotas: funciona sin conexión. Es una guía
 * orientativa, no un callejero oficial.
 */
const W = 1000;
const H = 720;

type Punto = { lat: number; lon: number };

export function PlanoImprimible() {
  // El encuadre lo marca el casco recorrido por los cortejos; los servicios
  // fuera de esa zona se omiten para que la hoja sea legible.
  const base: Punto[] = [...GRAPH_NODES, ...CARRERA_OFICIAL];
  const minLon = Math.min(...base.map((p) => p.lon));
  const maxLon = Math.max(...base.map((p) => p.lon));
  const minLat = Math.min(...base.map((p) => p.lat));
  const maxLat = Math.max(...base.map((p) => p.lat));
  const margenLon = (maxLon - minLon) * 0.08;
  const margenLat = (maxLat - minLat) * 0.08;
  const dentro = (p: Punto) =>
    p.lon >= minLon - margenLon &&
    p.lon <= maxLon + margenLon &&
    p.lat >= minLat - margenLat &&
    p.lat <= maxLat + margenLat;
  const servicios = SERVICIOS_2026.filter(dentro);
  const zonasPmr = ZONAS_PMR.filter(dentro);
  const pasos = PASOS_PEATONES.filter(dentro);
  const estacionamientos = ESTACIONAMIENTOS_PMR.filter(dentro);
  const x = (lon: number) => 40 + ((lon - minLon) / (maxLon - minLon)) * (W - 80);
  const y = (lat: number) => 40 + ((maxLat - lat) / (maxLat - minLat)) * (H - 80);
  const punto = (p: Punto) => `${x(p.lon).toFixed(1)},${y(p.lat).toFixed(1)}`;

  const etiquetas = [
    { punto: CARRERA_OFICIAL[CARRERA_OFICIAL.length - 1]!, texto: "Catedral" },
    { punto: CARRERA_OFICIAL[0]!, texto: "Plaza Aladro" },
    { punto: getNode("asuncion"), texto: "Plaza de la Asunción" },
    { punto: getNode("sanMarcosPlaza"), texto: "San Marcos" },
  ].map(({ punto: p, texto }) => ({ x: x(p.lon), y: y(p.lat), texto }));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Plano esquemático del centro de Jerez con la carrera oficial, servicios y pasos de peatones"
    >
      <rect width={W} height={H} fill="#ffffff" />
      {GRAPH_EDGES.map((edge) => {
        const a = getNode(edge.from);
        const b = getNode(edge.to);
        return (
          <line
            key={edge.id}
            x1={x(a.lon)}
            y1={y(a.lat)}
            x2={x(b.lon)}
            y2={y(b.lat)}
            stroke="#aab2bd"
            strokeWidth={2}
          />
        );
      })}
      <polyline
        points={CARRERA_OFICIAL.map(punto).join(" ")}
        fill="none"
        stroke="#e5c36a"
        strokeWidth={16}
        strokeOpacity={0.35}
        strokeLinejoin="round"
      />
      <polyline
        points={CARRERA_OFICIAL.map(punto).join(" ")}
        fill="none"
        stroke="#8a5b00"
        strokeWidth={5}
        strokeLinejoin="round"
        strokeDasharray="10 6"
      />
      {estacionamientos.map((p) => (
        <rect
          key={p.id}
          x={x(p.lon) - 5}
          y={y(p.lat) - 5}
          width={10}
          height={10}
          fill="#2563eb"
        />
      ))}
      {zonasPmr.map((p) => (
        <circle key={p.id} cx={x(p.lon)} cy={y(p.lat)} r={6} fill="#15803d" />
      ))}
      {pasos.map((p) => (
        <circle
          key={p.id}
          cx={x(p.lon)}
          cy={y(p.lat)}
          r={5}
          fill="#ffffff"
          stroke="#111827"
          strokeWidth={2}
        />
      ))}
      {servicios.filter((p) => !zonasPmr.some((z) => z.id === p.id)).map((p) => (
        <circle
          key={p.id}
          cx={x(p.lon)}
          cy={y(p.lat)}
          r={4}
          fill="#0891b2"
          fillOpacity={0.85}
        />
      ))}
      {etiquetas.map((e) => (
        <g key={e.texto}>
          <text
            x={e.x + 8}
            y={e.y - 8}
            fontSize={13}
            fontWeight={600}
            fill="#111827"
            stroke="#ffffff"
            strokeWidth={4}
            paintOrder="stroke"
          >
            {e.texto}
          </text>
        </g>
      ))}
      <text x={40} y={H - 12} fontSize={12} fill="#374151">
        Esquema orientativo · datos municipales 2026 aplicados a 2027 · www.carrera-oficial-jerez.es
      </text>
    </svg>
  );
}
