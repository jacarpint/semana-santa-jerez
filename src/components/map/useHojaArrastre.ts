"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { HojaSnap } from "@/lib/map-view/store";
import {
  conResistencia,
  resolverSnap,
  type AlturasHoja,
} from "@/lib/map-view/hoja";

/** Altura de la cabecera fija de la app en móvil (`h-[4.25rem]`). */
const ALTO_CABECERA = 68;
const SELECTOR_NAV = 'nav[aria-label="Navegación inferior"]';

interface Opciones {
  snap: HojaSnap;
  onSnap: (snap: HojaSnap) => void;
  deshabilitado?: boolean;
}

interface Arrastre {
  pointerId: number;
  y0: number;
  altura0: number;
  ultimoY: number;
  ultimoT: number;
  velocidad: number;
  movido: boolean;
}

/**
 * Arrastre de la hoja inferior.
 *
 * La altura se aplica directamente al nodo (sin estado de React) para que la
 * hoja siga al dedo y el mapa no se vuelva a encuadrar en cada fotograma. Al
 * soltar se decide el nivel con `resolverSnap` y se deja que la transición CSS
 * haga el resto.
 *
 * Los refs son callbacks: la hoja no existe hasta que llegan los datos del
 * día, y así se mide y se coloca en cuanto se monta.
 */
export function useHojaArrastre({ snap, onSnap, deshabilitado = false }: Opciones) {
  const hojaNodoRef = useRef<HTMLElement | null>(null);
  const asaNodoRef = useRef<HTMLElement | null>(null);
  const arrastreRef = useRef<Arrastre | null>(null);
  const snapRef = useRef(snap);
  const clicTrasArrastreRef = useRef(false);
  const timeoutClicRef = useRef<number | null>(null);
  const [asaMontada, setAsaMontada] = useState<HTMLElement | null>(null);
  snapRef.current = snap;

  const medir = useCallback((): AlturasHoja => {
    const alto = window.innerHeight;
    const nav = document.querySelector(SELECTOR_NAV)?.getBoundingClientRect().height ?? 56;
    const peek = Math.max(64, Math.round(asaNodoRef.current?.getBoundingClientRect().height ?? 76));
    const media = Math.round(alto * 0.46);
    const completa = Math.max(media, Math.round(alto - ALTO_CABECERA - nav));
    return { peek, media, completa };
  }, []);

  const aplicarAltura = useCallback((altura: number | null, conTransicion: boolean) => {
    const el = hojaNodoRef.current;
    if (!el) return;
    el.style.transition = conTransicion ? "" : "none";
    el.style.height = altura === null ? "" : `${Math.round(altura)}px`;
  }, []);

  const colocar = useCallback(() => {
    aplicarAltura(medir()[snapRef.current], true);
  }, [aplicarAltura, medir]);

  const recordarClic = (bloquear: boolean) => {
    clicTrasArrastreRef.current = bloquear;
    if (timeoutClicRef.current !== null) window.clearTimeout(timeoutClicRef.current);
    // Si el navegador no llega a emitir el clic (el puntero terminó fuera del
    // tirador), el bloqueo caduca solo y no se come una pulsación posterior.
    timeoutClicRef.current = window.setTimeout(() => {
      clicTrasArrastreRef.current = false;
      timeoutClicRef.current = null;
    }, 400);
  };

  const hojaRef = useCallback(
    (nodo: HTMLElement | null) => {
      hojaNodoRef.current = nodo;
      if (nodo && !deshabilitado) colocar();
    },
    [colocar, deshabilitado],
  );

  const asaRef = useCallback(
    (nodo: HTMLElement | null) => {
      asaNodoRef.current = nodo;
      setAsaMontada(nodo);
      if (nodo && !deshabilitado) colocar();
    },
    [colocar, deshabilitado],
  );

  useEffect(
    () => () => {
      if (timeoutClicRef.current !== null) window.clearTimeout(timeoutClicRef.current);
    },
    [],
  );

  // Altura del nivel actual. Se recalcula al cambiar de snap o de viewport.
  useEffect(() => {
    if (deshabilitado) {
      aplicarAltura(null, true);
      return;
    }
    colocar();
  }, [snap, deshabilitado, colocar, aplicarAltura]);

  useEffect(() => {
    if (deshabilitado || !asaMontada) return;
    const actualizar = () => colocar();
    window.addEventListener("resize", actualizar);
    const observador = new ResizeObserver(actualizar);
    observador.observe(asaMontada);
    // Las fuentes y los textos pueden cambiar la altura del resumen después
    // del primer pintado; el observer no siempre lo detecta en el arranque.
    let raf = window.requestAnimationFrame(() => {
      raf = window.requestAnimationFrame(actualizar);
    });
    document.fonts?.ready.then(actualizar).catch(() => {});
    return () => {
      window.removeEventListener("resize", actualizar);
      observador.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [deshabilitado, asaMontada, colocar]);

  const alBajar = (evento: ReactPointerEvent<HTMLElement>) => {
    if (deshabilitado) return;
    if (evento.pointerType === "mouse" && evento.button !== 0) return;
    const el = hojaNodoRef.current;
    if (!el) return;
    const ahora = performance.now();
    clicTrasArrastreRef.current = false;
    arrastreRef.current = {
      pointerId: evento.pointerId,
      y0: evento.clientY,
      altura0: el.getBoundingClientRect().height,
      ultimoY: evento.clientY,
      ultimoT: ahora,
      velocidad: 0,
      movido: false,
    };
    el.style.transition = "none";
    // Capturamos en el nodo pulsado, no en el contenedor: si se captura en el
    // contenedor, el clic posterior se redirige allí y el botón del resumen no
    // recibe su `onClick`.
    const objetivo = evento.target as Element | null;
    objetivo?.setPointerCapture?.(evento.pointerId);
  };

  const alMover = (evento: ReactPointerEvent<HTMLElement>) => {
    const arrastre = arrastreRef.current;
    if (!arrastre || arrastre.pointerId !== evento.pointerId) return;
    const ahora = performance.now();
    const transcurrido = ahora - arrastre.ultimoT;
    if (transcurrido > 0) {
      arrastre.velocidad = (evento.clientY - arrastre.ultimoY) / transcurrido;
    }
    arrastre.ultimoY = evento.clientY;
    arrastre.ultimoT = ahora;

    const delta = evento.clientY - arrastre.y0;
    if (Math.abs(delta) > 6) arrastre.movido = true;

    const alturas = medir();
    const bruta = arrastre.altura0 - delta;
    const conTopes = conResistencia(
      bruta,
      alturas.peek * 0.75,
      alturas.completa + 24,
    );
    aplicarAltura(conTopes, false);
  };

  const alSoltar = (evento: ReactPointerEvent<HTMLElement>) => {
    const arrastre = arrastreRef.current;
    if (!arrastre || arrastre.pointerId !== evento.pointerId) return;
    arrastreRef.current = null;
    const alturas = medir();
    const altura =
      hojaNodoRef.current?.getBoundingClientRect().height ?? alturas[snapRef.current];
    const destino = arrastre.movido
      ? resolverSnap({
          actual: snapRef.current,
          altura,
          velocidad: arrastre.velocidad,
          alturas,
        })
      : snapRef.current;

    aplicarAltura(alturas[destino], true);
    if (destino !== snapRef.current) onSnap(destino);
    recordarClic(arrastre.movido);
  };

  const alCancelar = () => {
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    arrastreRef.current = null;
    colocar();
    recordarClic(arrastre.movido);
  };

  /**
   * Un clic después de un arrastre no debe abrir ni cerrar la hoja. El
   * consumidor lo llama al principio de su `onClick`.
   */
  const consumirClic = useCallback(() => {
    const habiaArrastre = clicTrasArrastreRef.current;
    clicTrasArrastreRef.current = false;
    if (timeoutClicRef.current !== null) {
      window.clearTimeout(timeoutClicRef.current);
      timeoutClicRef.current = null;
    }
    return habiaArrastre;
  }, []);

  return {
    hojaRef,
    /** Nodo actual de la hoja, para mediciones desde la página. */
    hojaNodo: hojaNodoRef,
    asaRef,
    manejadores: {
      onPointerDown: alBajar,
      onPointerMove: alMover,
      onPointerUp: alSoltar,
      onPointerCancel: alCancelar,
      onLostPointerCapture: alCancelar,
    },
    consumirClic,
  };
}
