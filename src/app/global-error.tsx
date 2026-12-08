"use client";

/**
 * Último recurso si falla el propio layout raíz. No puede depender de la hoja
 * de estilos de la app (puede no haberse cargado), así que usa estilos inline
 * mínimos y legibles.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0f0d18",
          color: "#faf5ec",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: "34rem" }}>
          <p style={{ color: "#e7c983", letterSpacing: "0.12em", fontSize: "0.75rem" }}>
            CARRERA OFICIAL
          </p>
          <h1 style={{ fontSize: "1.9rem", lineHeight: 1.15, margin: "0.5rem 0 0.75rem" }}>
            La aplicación no ha podido arrancar
          </h1>
          <p style={{ color: "rgba(250,245,236,0.8)", lineHeight: 1.6 }}>
            Es un fallo temporal. Reinténtalo en unos segundos. Si persiste, consulta el programa
            oficial de la Semana Santa de Jerez.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: "1.5rem" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                minHeight: "44px",
                padding: "0 1rem",
                borderRadius: "12px",
                border: "1px solid #9a6a22",
                background: "#7a5018",
                color: "#fffaf1",
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
            <a
              href="/"
              style={{
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 1rem",
                borderRadius: "12px",
                border: "1px solid rgba(250,245,236,0.3)",
                color: "#faf5ec",
                textDecoration: "none",
              }}
            >
              Volver al inicio
            </a>
          </div>
          {error.digest && (
            <p style={{ marginTop: "1rem", fontSize: "0.8rem", color: "rgba(250,245,236,0.6)" }}>
              Código de referencia: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
