import { describe, expect, it } from "vitest";
import { getCofradia } from "../data/cofradias";
import {
  escaparICS,
  eventoDeCofradia,
  generarICS,
  plegarLinea,
  sumarDia,
} from "../calendar";

const encoder = new TextEncoder();

function desplegar(ics: string): string {
  return ics
    .split("\r\n")
    .reduce((lineas: string[], linea) => {
      if (linea.startsWith(" ") && lineas.length > 0) {
        lineas[lineas.length - 1] += linea.slice(1);
      } else {
        lineas.push(linea);
      }
      return lineas;
    }, [])
    .join("\r\n");
}

describe("iCalendar", () => {
  it("escapa los caracteres reservados de RFC 5545", () => {
    expect(escaparICS("Las Angustias, Jerez; 2027\\n")).toBe(
      "Las Angustias\\, Jerez\\; 2027\\\\n",
    );
    expect(escaparICS("primera\nsegunda")).toBe("primera\\nsegunda");
  });

  it("pliega líneas largas sin pasar de 75 octetos y sin romper acentos", () => {
    const original = `DESCRIPTION:${"ñ".repeat(120)}`;
    const plegada = plegarLinea(original);
    const lineas = plegada.split("\r\n");

    for (const linea of lineas) {
      expect(encoder.encode(linea).length).toBeLessThanOrEqual(75);
    }
    expect(desplegar(plegada)).toBe(original);
  });

  it("suma un día sin depender de la zona horaria", () => {
    expect(sumarDia("2027-03-21")).toBe("2027-03-22");
    expect(sumarDia("2027-03-31")).toBe("2027-04-01");
    expect(sumarDia("2028-02-28")).toBe("2028-02-29");
  });

  it("construye el evento de una cofradía con el recogida después de medianoche", () => {
    const cofradia = getCofradia("las-angustias")!;
    const evento = eventoDeCofradia(cofradia, "https://example.test");

    expect(evento.fecha).toBe("2027-03-21");
    expect(evento.horaInicio).toBe("18:50");
    expect(evento.fechaFin).toBe("2027-03-22");
    expect(evento.horaFin).toBe("00:35");
    expect(evento.titulo).toContain("Las Angustias");
    expect(evento.descripcion).toContain("Salida de la cruz de guía: 18:50");
    expect(evento.descripcion).toContain("Estación de penitencia: 22:20");
    expect(evento.url).toBe("https://example.test/cofradias/las-angustias");
  });

  it("genera un calendario válido con VTIMEZONE, alarma y CRLF", () => {
    const cofradia = getCofradia("las-angustias")!;
    const ics = generarICS([eventoDeCofradia(cofradia)], {
      ahora: new Date("2026-11-21T10:00:00Z"),
      nombre: "Semana Santa de Jerez",
    });

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("BEGIN:VTIMEZONE");
    expect(ics).toContain("TZID:Europe/Madrid");
    expect(ics).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT6H");
    expect(ics).toContain("X-PUBLISHED-TTL:PT6H");
    expect(ics).toContain("DTSTART;TZID=Europe/Madrid:20270321T185000");
    expect(ics).toContain("DTEND;TZID=Europe/Madrid:20270322T003500");
    expect(ics).toContain("SUMMARY:Las Angustias · Domingo de Ramos");
    expect(ics).toContain("DTSTAMP:20261121T100000Z");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-PT45M");
    // Todas las líneas físicas respetan el límite y no hay saltos sueltos.
    for (const linea of ics.split("\r\n")) {
      expect(encoder.encode(linea).length).toBeLessThanOrEqual(75);
    }
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("ordena varios eventos por fecha y hora", () => {
    const base = eventoDeCofradia(getCofradia("las-angustias")!);
    const temprano = { ...base, uid: "temprano@test", horaInicio: "10:00" };
    const tarde = { ...base, uid: "tarde@test", horaInicio: "22:00" };
    const ics = generarICS([tarde, temprano]);

    expect(ics.indexOf("temprano@test")).toBeLessThan(ics.indexOf("tarde@test"));
  });
});
