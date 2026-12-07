/**
 * Contenido de los popups del mapa, como componentes React.
 *
 * Antes se construían con plantillas de texto y un `escaparHtml` casero en
 * `LiveMap`. Aquí React escapa el contenido y el marcado se puede testear.
 * Las clases `carrera-popup__*` viven en `BaseMap` para mantener el aspecto.
 */

const cadena = (props: Record<string, unknown>, clave: string): string => {
  const valor = props[clave];
  return typeof valor === "string" ? valor : "";
};

export type ContenidoPopup =
  | { tipo: "punto"; props: Record<string, unknown> }
  | { tipo: "basico"; props: Record<string, unknown> }
  | { tipo: "corte"; props: Record<string, unknown> }
  | { tipo: "paso"; props: Record<string, unknown> };

export function MapPopupContent({ contenido }: { contenido: ContenidoPopup }) {
  const { props } = contenido;

  if (contenido.tipo === "paso") {
    const slug = cadena(props, "slug");
    return (
      <div className="carrera-popup">
        <p className="carrera-popup__eyebrow">Paso del cortejo</p>
        <h3 className="carrera-popup__title">{cadena(props, "nombre")}</h3>
        <p className="carrera-popup__text">{cadena(props, "cofradia")}</p>
        {slug && (
          <p className="carrera-popup__meta">
            <a className="carrera-popup__link" href={`/cofradias/${slug}`}>
              Ver ficha de la cofradía
            </a>
          </p>
        )}
      </div>
    );
  }

  if (contenido.tipo === "punto") {
    const aforo = cadena(props, "aforo");
    const etiquetaAforo =
      aforo === "alto" ? "Aforo alto" : aforo === "medio" ? "Aforo medio" : "Aforo bajo";
    return (
      <div className="carrera-popup">
        <p className="carrera-popup__eyebrow">Punto recomendado</p>
        <h3 className="carrera-popup__title">{cadena(props, "nombre")}</h3>
        <p className="carrera-popup__text">
          <strong className="carrera-popup__strong">Por qué. </strong>
          {cadena(props, "porque")}
        </p>
        <p className="carrera-popup__text">
          <strong className="carrera-popup__strong">Consejo. </strong>
          {cadena(props, "consejo")}
        </p>
        <p className="carrera-popup__meta">
          <span className="carrera-popup__chip">{etiquetaAforo}</span>
        </p>
      </div>
    );
  }

  if (contenido.tipo === "corte") {
    return (
      <div className="carrera-popup">
        <p className="carrera-popup__eyebrow">
          {props.fijo === true ? "Corte fijo" : "Paso de cofradía"}
        </p>
        <h3 className="carrera-popup__title">{cadena(props, "calle")}</h3>
        <p className="carrera-popup__text">{cadena(props, "motivo")}</p>
        <p className="carrera-popup__meta">
          <span className="carrera-popup__chip">
            Reapertura ≈ {cadena(props, "hasta")}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="carrera-popup">
      <p className="carrera-popup__eyebrow">Punto de interés</p>
      <h3 className="carrera-popup__title">{cadena(props, "nombre")}</h3>
      <p className="carrera-popup__text">{cadena(props, "descripcion")}</p>
    </div>
  );
}
