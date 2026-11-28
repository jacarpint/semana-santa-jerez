/**
 * Guía breve para visitantes internacionales.
 *
 * No traduce toda la app: ofrece lo esencial para entender la Semana Santa y
 * enlaza a las herramientas detalladas, que siguen en español.
 */

export type LocaleVisitante = "en" | "fr";

export interface EnlaceGuia {
  href: string;
  label: string;
}

export interface BloqueGuia {
  titulo: string;
  texto: string;
}

export interface GuiaVisitante {
  lang: string;
  eyebrow: string;
  titulo: string;
  intro: string;
  fechas: string;
  bloques: BloqueGuia[];
  etiqueta: string;
  enlaces: EnlaceGuia[];
  aviso: string;
  cambiar: string;
}

export const GUIAS_VISITANTE: Record<LocaleVisitante, GuiaVisitante> = {
  en: {
    lang: "en",
    eyebrow: "Visitor guide · Holy Week in Jerez",
    titulo: "Holy Week in Jerez, in brief",
    intro:
      "Jerez de la Frontera celebrates Holy Week with 46 brotherhoods, 79 floats and a route that turns the city centre into a river of candles. This short guide helps you understand what is happening and how to move around. Detailed schedules, the live map and the route planner are in Spanish, with simple names and symbols.",
    fechas: "Holy Week 2027: 20–28 March · Palm Sunday to Easter Sunday",
    bloques: [
      {
        titulo: "The carrera oficial",
        texto:
          "Most brotherhoods enter the official route at Plaza Aladro, pass the Asunción and finish at the Cathedral. It is closed to traffic all day; cross only at the marked pedestrian crossings.",
      },
      {
        titulo: "Saetas and silence",
        texto:
          "A saeta is a short, improvised religious song, often sung from a balcony. When one starts, the street goes quiet. Stop talking, lower your phone and let it finish.",
      },
      {
        titulo: "The madrugada",
        texto:
          "From Thursday night to Friday morning, the city changes rhythm. Crowds thin out, the oldest brotherhoods return home and the atmosphere becomes intimate. Plan your trip back in advance.",
      },
      {
        titulo: "Etiquette",
        texto:
          "Do not touch the floats or cross between nazarenos. Keep the pavement clear, follow the stewards and avoid flash photography in the dark. Children should hold hands in crowds.",
      },
      {
        titulo: "Getting around",
        texto:
          "Walking is the fastest way through the centre. Park outside the official route and use the route planner; it avoids active closures and has a wheelchair profile.",
      },
      {
        titulo: "Weather and accessibility",
        texto:
          "Spring in Jerez can be warm by day and cold at night. Check the hourly forecast and the rain risk. Accessible viewing areas, adapted parking, toilets and crossings are listed in the accessibility guide.",
      },
    ],
    etiqueta: "Useful links (mostly in Spanish)",
    enlaces: [
      { href: "/mapa", label: "Live map" },
      { href: "/cofradias", label: "Brotherhoods and schedules" },
      { href: "/rutas", label: "Route planner without closures" },
      { href: "/accesible", label: "Accessible Holy Week" },
      { href: "/guia", label: "Practical guide (ES)" },
      { href: "/programa", label: "Programme of the week" },
    ],
    aviso:
      "Schedules are based on the official 2026 programme applied to the 2027 calendar. Always check the official programme and local announcements on the day.",
    cambiar: "Leer en español",
  },
  fr: {
    lang: "fr",
    eyebrow: "Guide visiteur · Semaine Sainte à Jerez",
    titulo: "La Semaine Sainte à Jerez, en bref",
    intro:
      "Jerez de la Frontera célèbre la Semaine Sainte avec 46 confréries, 79 chars et un parcours qui transforme le centre-ville en un fleuve de cierges. Ce guide court vous aide à comprendre ce qui se passe et à vous déplacer. Les horaires détaillés, la carte en direct et le planificateur d’itinéraires sont en espagnol, avec des noms et des symboles simples.",
    fechas: "Semaine Sainte 2027 : 20–28 mars · des Rameaux à Pâques",
    bloques: [
      {
        titulo: "La carrera oficial",
        texto:
          "La plupart des confréries entrent dans le parcours officiel à Plaza Aladro, passent par l’Asunción et terminent à la cathédrale. Le parcours est fermé toute la journée : traversez uniquement aux passages piétons indiqués.",
      },
      {
        titulo: "Saetas et silence",
        texto:
          "Une saeta est un chant religieux improvisé, souvent chanté depuis un balcon. Quand elle commence, la rue se tait. Arrêtez de parler, baissez votre téléphone et laissez-la finir.",
      },
      {
        titulo: "La madrugada",
        texto:
          "De la nuit du jeudi au vendredi, la ville change de rythme. La foule se disperse, les confréries les plus anciennes rentrent et l’ambiance devient intime. Prévoyez votre retour à l’avance.",
      },
      {
        titulo: "Savoir-vivre",
        texto:
          "Ne touchez pas les chars et ne coupez pas entre les nazaréens. Laissez le trottoir libre, suivez les organisateurs et évitez le flash dans l’obscurité. Tenez les enfants par la main dans la foule.",
      },
      {
        titulo: "Se déplacer",
        texto:
          "Marcher est le moyen le plus rapide dans le centre. Garez-vous en dehors du parcours officiel et utilisez le planificateur : il évite les fermetures actives et propose un profil fauteuil roulant.",
      },
      {
        titulo: "Météo et accessibilité",
        texto:
          "Au printemps, les journées peuvent être chaudes et les nuits froides. Consultez les prévisions horaires et le risque de pluie. Les zones accessibles, parkings adaptés, toilettes et passages sont dans le guide d’accessibilité.",
      },
    ],
    etiqueta: "Liens utiles (surtout en espagnol)",
    enlaces: [
      { href: "/mapa", label: "Carte en direct" },
      { href: "/cofradias", label: "Confréries et horaires" },
      { href: "/rutas", label: "Itinéraires sans fermetures" },
      { href: "/accesible", label: "Semaine Sainte accessible" },
      { href: "/guia", label: "Guide pratique (ES)" },
      { href: "/programa", label: "Programme de la semaine" },
    ],
    aviso:
      "Les horaires sont basés sur le programme officiel 2026 appliqué au calendrier 2027. Vérifiez toujours le programme officiel et les annonces locales le jour même.",
    cambiar: "Leer en español",
  },
};
