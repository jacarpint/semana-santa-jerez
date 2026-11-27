import { permanentRedirect } from "next/navigation";

/**
 * La experiencia 3D vive ahora dentro del mapa en vivo (`/mapa`), con los
 * edificios reales de OpenFreeMap en lugar del caserío procedural. Esta ruta
 * se mantiene como enlace histórico para no romper los QR y los enlaces ya
 * publicados con `?cofradia=`.
 */

export default async function ThreeDPage({
  searchParams,
}: {
  searchParams: Promise<{ cofradia?: string }>;
}) {
  const { cofradia } = await searchParams;
  const destino = new URLSearchParams({ vista: "3d" });
  if (cofradia) destino.set("cofradia", cofradia);
  permanentRedirect(`/mapa?${destino.toString()}`);
}
