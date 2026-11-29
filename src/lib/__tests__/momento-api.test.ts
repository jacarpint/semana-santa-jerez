import { describe, expect, it } from "vitest";
import { resolverMomento } from "../api/momento";

describe("momento de una petición", () => {
  it("interpreta day+time en la zona de Jerez en simulación", () => {
    expect(
      resolverMomento({ mode: "simulado", day: "sabado-santo", time: "21:10" }).toISOString(),
    ).toBe("2027-03-27T20:10:00.000Z");
  });

  it("usa el instante ISO en directo", () => {
    const iso = "2027-03-27T20:10:00.000Z";
    expect(resolverMomento({ mode: "real", when: iso }).toISOString()).toBe(iso);
  });

  it("ignora un día u hora inválidos y cae al instante ISO", () => {
    const iso = "2027-03-27T20:10:00.000Z";
    expect(
      resolverMomento({
        mode: "simulado",
        day: "no-existe",
        time: "99:99",
        when: iso,
      }).toISOString(),
    ).toBe(iso);
  });
});
