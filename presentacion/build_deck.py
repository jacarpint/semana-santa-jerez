"""Genera la presentación ejecutiva del proyecto Carrera Oficial (Semana Santa de Jerez)."""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "capturas"
OUT = ROOT / "presentacion" / "Carrera-Oficial-Jerez.pptx"

# --- Paleta -----------------------------------------------------------------
BG = RGBColor(0x0A, 0x06, 0x12)
PANEL = RGBColor(0x14, 0x0B, 0x22)
PANEL_2 = RGBColor(0x1C, 0x12, 0x30)
GOLD = RGBColor(0xD4, 0xAF, 0x37)
GOLD_SOFT = RGBColor(0xF0, 0xD2, 0x7A)
CREAM = RGBColor(0xF5, 0xEF, 0xE2)
MUTED = RGBColor(0xB6, 0xAB, 0x97)
PLUM = RGBColor(0x7B, 0x3F, 0xB0)
GREEN = RGBColor(0x8F, 0xBF, 0x6A)

FONT_DISPLAY = "Georgia"
FONT_BODY = "Arial"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
W = prs.slide_width
H = prs.slide_height
BLANK = prs.slide_layouts[6]


def rgb(hex_str):
    return RGBColor.from_string(hex_str)


def add_slide():
    slide = prs.slides.add_slide(BLANK)
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, H)
    bg.fill.solid()
    bg.fill.fore_color.rgb = BG
    bg.line.fill.background()
    bg.shadow.inherit = False
    # halo decorativo
    halo = slide.shapes.add_shape(MSO_SHAPE.OVAL, -Inches(2.2), -Inches(3.2), Inches(7), Inches(7))
    halo.fill.solid()
    halo.fill.fore_color.rgb = rgb("1B0F2B")
    halo.line.fill.background()
    halo.shadow.inherit = False
    return slide


def textbox(slide, x, y, w, h, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.TOP
    tf.paragraphs[0].alignment = align
    return box


def add_text(slide, x, y, w, h, runs, align=PP_ALIGN.LEFT, line_spacing=1.12):
    """runs: lista de dicts {text,size,bold,color,font,space_before,space_after} o str."""
    box = textbox(slide, x, y, w, h, align)
    tf = box.text_frame
    first = True
    for item in runs:
        if isinstance(item, str):
            item = {"text": item}
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = item.get("align", align)
        p.line_spacing = item.get("line_spacing", line_spacing)
        p.space_before = Pt(item.get("space_before", 0))
        p.space_after = Pt(item.get("space_after", 0))
        run = p.add_run()
        run.text = item["text"]
        run.font.size = Pt(item.get("size", 14))
        run.font.bold = item.get("bold", False)
        run.font.name = item.get("font", FONT_BODY)
        run.font.color.rgb = item.get("color", CREAM)
    return box


def add_kicker(slide, text, x=Inches(0.75), y=Inches(0.52)):
    add_text(slide, x, y, Inches(9), Inches(0.35), [{"text": text.upper(), "size": 11, "bold": True, "color": GOLD}])


def add_title(slide, title, subtitle=None, y=Inches(0.86), width=Inches(11.6)):
    size = 34 if len(title) < 54 else 30
    add_text(slide, Inches(0.75), y, width, Inches(0.85), [{"text": title, "size": size, "color": CREAM, "font": FONT_DISPLAY}])
    if subtitle:
        add_text(slide, Inches(0.75), y + Inches(0.78), width, Inches(0.5), [{"text": subtitle, "size": 14, "color": MUTED}])


def add_card(slide, x, y, w, h, title, body, accent=GOLD, body_size=11.5, title_size=15):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
    card.fill.solid()
    card.fill.fore_color.rgb = PANEL
    card.line.color.rgb = rgb("2A1B3F")
    card.line.width = Pt(0.75)
    card.shadow.inherit = False
    card.adjustments[0] = 0.08
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x + Inches(0.02), y + Inches(0.16), Inches(0.05), h - Inches(0.32))
    bar.fill.solid()
    bar.fill.fore_color.rgb = accent
    bar.line.fill.background()
    bar.shadow.inherit = False
    add_text(
        slide,
        x + Inches(0.22),
        y + Inches(0.16),
        w - Inches(0.42),
        h - Inches(0.3),
        [
            {"text": title, "size": title_size, "bold": True, "color": CREAM, "space_after": 6},
            {"text": body, "size": body_size, "color": MUTED, "line_spacing": 1.2},
        ],
    )


def add_stat(slide, x, y, w, value, label):
    add_text(slide, x, y, w, Inches(0.55), [{"text": value, "size": 30, "bold": True, "color": GOLD_SOFT, "font": FONT_DISPLAY}])
    add_text(slide, x, y + Inches(0.52), w, Inches(0.5), [{"text": label, "size": 10.5, "color": MUTED}])


def add_image_fit(slide, path, x, y, w, h, crop_ratio=None, border=True):
    """Inserta una imagen ajustada al recuadro (recortando si crop_ratio < 1)."""
    from PIL import Image

    with Image.open(path) as im:
        iw, ih = im.size
    if crop_ratio:
        ih = int(ih * crop_ratio)
    aspect = iw / ih
    target = w / h
    if aspect > target:
        draw_w = w
        draw_h = int(w / aspect)
        draw_x = x
        draw_y = y + (h - draw_h) // 2
    else:
        draw_h = h
        draw_w = int(h * aspect)
        draw_x = x + (w - draw_w) // 2
        draw_y = y
    pic = slide.shapes.add_picture(str(path), draw_x, draw_y, draw_w, draw_h)
    if crop_ratio:
        pic.crop_bottom = 1 - crop_ratio
    if border:
        frame = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
        frame.fill.background()
        frame.line.color.rgb = rgb("3A2752")
        frame.line.width = Pt(1)
        frame.shadow.inherit = False


# =============================================================================
# 1. Portada
# =============================================================================
s = add_slide()
add_text(s, Inches(0.85), Inches(1.05), Inches(8), Inches(0.4),
         [{"text": "PROPUESTA · SEMANA SANTA DE JEREZ 2027", "size": 12, "bold": True, "color": GOLD}])
add_text(s, Inches(0.85), Inches(1.55), Inches(9.2), Inches(2.4),
         [{"text": "Carrera Oficial", "size": 64, "color": CREAM, "font": FONT_DISPLAY},
          {"text": "La Semana Santa de Jerez, en tu mano.", "size": 26, "color": GOLD_SOFT, "font": FONT_DISPLAY,
           "space_before": 6}])
add_text(s, Inches(0.85), Inches(4.05), Inches(7.6), Inches(1.4),
         [{"text": "Guía ciudadana, seguimiento en vivo de cada cortejo, rutas que esquivan las calles cortadas "
                   "y una representación 3D de la semana sobre Google Photorealistic 3D Tiles.",
           "size": 15, "color": MUTED, "line_spacing": 1.25}])
for i, label in enumerate(["46 hermandades", "10 días", "3D fotorrealista", "PWA sin instalar"]):
    chip = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.85 + i * 2.55), Inches(5.55), Inches(2.35), Inches(0.42))
    chip.fill.solid()
    chip.fill.fore_color.rgb = PANEL_2
    chip.line.color.rgb = rgb("3A2752")
    chip.shadow.inherit = False
    add_text(s, Inches(0.85 + i * 2.55), Inches(5.62), Inches(2.35), Inches(0.3),
             [{"text": label, "size": 11, "color": CREAM, "align": PP_ALIGN.CENTER}])
add_text(s, Inches(0.85), Inches(6.65), Inches(11), Inches(0.4),
         [{"text": "Prototipo funcional · 20 de noviembre de 2026 · Datos de demostración",
           "size": 10.5, "color": rgb("7A6F5E")}])
add_image_fit(s, SHOTS / "02-mapa-en-vivo.png", Inches(9.4), Inches(1.4), Inches(3.2), Inches(3.95))

# =============================================================================
# 2. El reto
# =============================================================================
s = add_slide()
add_kicker(s, "El punto de partida")
add_title(s, "Jerez vive la Semana Santa, pero la información está dispersa",
          "Miles de personas se mueven cada día sin una herramienta única para saber qué pasa, por dónde van los cortejos y cómo llegar.")
add_stat(s, Inches(0.85), Inches(2.55), Inches(2.7), "46", "hermandades en carrera oficial")
add_stat(s, Inches(3.75), Inches(2.55), Inches(2.7), "≈7.168", "nazarenos en los cortejos")
add_stat(s, Inches(6.65), Inches(2.55), Inches(2.7), "345 h", "de cortejo acumuladas")
add_stat(s, Inches(9.55), Inches(2.55), Inches(2.7), "0", "apps ciudadanas de referencia")

pains = [
    ("Información fragmentada", "Programas en papel, redes sociales y webs de hermandades: cada fuente con su formato y sus horarios."),
    ("Calles cortadas sin aviso", "El ciudadano no sabe qué calle está cortada ahora ni cuál será la mejor ruta a pie."),
    ("Sin seguimiento en vivo", "Salvo retransmisiones puntuales, no hay forma de saber dónde va cada cortejo minuto a minuto."),
    ("Sin experiencia inmersiva", "La riqueza visual de la Semana Santa no se puede explorar ni compartir en 3D."),
]
for i, (t, b) in enumerate(pains):
    add_card(s, Inches(0.85 + (i % 2) * 6.0), Inches(3.65 + (i // 2) * 1.55), Inches(5.65), Inches(1.35), t, b)

# =============================================================================
# 3. La solución
# =============================================================================
s = add_slide()
add_kicker(s, "La solución")
add_title(s, "Seis módulos, una sola app para llevar en el bolsillo")
add_text(s, Inches(0.85), Inches(1.82), Inches(11.5), Inches(0.5),
         [{"text": "Web progresiva, sin registro, que funciona en el móvil y muestra siempre lo que está pasando en la calle.",
           "size": 13.5, "color": MUTED}])

modules = [
    ("En vivo", "Posición de cada cortejo calculada con sus horarios y tiempos de paso; lista para GPS real.", GOLD),
    ("Rutas", "Planificador a pie que esquiva cortes fijos y dinámicos, con modo silla de ruedas.", GOLD),
    ("3D", "Nazarenos y pasos sobre Jerez con Cesium + Google Photorealistic 3D Tiles.", PLUM),
    ("Hermandades", "Fichas completas: titulares, horarios, recorridos, historia y curiosidades.", GOLD),
    ("Guía", "Cómo llegar, dónde colocarte, glosario cofrade, clima y accesibilidad.", GOLD),
    ("Mi plan", "Guarda tus hermandades y consulta tu semana con cuenta atrás. Sin cuentas.", PLUM),
]
for i, (title, body, accent) in enumerate(modules):
    add_card(s, Inches(0.85 + (i % 3) * 4.0), Inches(2.55 + (i // 3) * 1.95), Inches(3.75), Inches(1.72),
             title, body, accent, body_size=11)

add_text(s, Inches(0.85), Inches(6.55), Inches(11.5), Inches(0.5),
         [{"text": "Diferenciador: un motor de simulación propio que convierte horarios en posiciones y cortes en rutas seguras.",
           "size": 12.5, "bold": True, "color": GOLD_SOFT}])

# =============================================================================
# 4. Demo · Inicio
# =============================================================================
s = add_slide()
add_kicker(s, "Demostración · inicio")
add_title(s, "La portada responde a una pregunta: ¿qué está pasando ahora?")
add_image_fit(s, SHOTS / "01-inicio.png", Inches(0.75), Inches(1.95), Inches(6.3), Inches(4.7), crop_ratio=0.42)
bullets = [
    "Cuenta atrás al Domingo de Ramos calculada con el calendario litúrgico real.",
    "Panel «Ahora en la calle»: cofradías en marcha, progreso y próximo hito.",
    "Clima de Jerez en tiempo real (Open-Meteo) con aviso de lluvia por hora.",
    "Calendario de la semana con número de cofradías y nazarenos por día.",
]
add_text(s, Inches(7.35), Inches(2.0), Inches(5.2), Inches(3.6),
         [{"text": "· " + b, "size": 13, "color": CREAM, "space_after": 10, "line_spacing": 1.2} for b in bullets])
add_text(s, Inches(7.35), Inches(5.65), Inches(5.2), Inches(1.0),
         [{"text": "Arranca en modo simulación sobre la Semana Santa 2027 y permite volver a la hora real "
                   "en un toque: siempre se entiende que los datos son de demostración.",
           "size": 10.5, "color": MUTED, "line_spacing": 1.2}])

# =============================================================================
# 5. Demo · Mapa en vivo
# =============================================================================
s = add_slide()
add_kicker(s, "Demostración · seguimiento en vivo")
add_title(s, "Cada cortejo, su posición y su próxima calle")
add_image_fit(s, SHOTS / "02-mapa-en-vivo.png", Inches(0.75), Inches(1.95), Inches(7.3), Inches(4.9))
add_text(s, Inches(8.35), Inches(1.95), Inches(4.2), Inches(4.9), [
    {"text": "Cómo funciona hoy", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 8},
    {"text": "1. El itinerario se define como hitos con minuto de paso (salida, carrera oficial, recogida).",
     "size": 11.5, "color": CREAM, "space_after": 6},
    {"text": "2. El motor interpola la cabeza y la cola del cortejo según la hora; deriva el estado "
             "(antes, en la calle, en carrera, volviendo).",
     "size": 11.5, "color": CREAM, "space_after": 6},
    {"text": "3. El cortejo proyecta un radio de 130 m que genera los cortes de calle dinámicos.",
     "size": 11.5, "color": CREAM, "space_after": 10},
    {"text": "Siguiente paso: conectar el GPS real", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 8},
    {"text": "La interfaz de proveedor de posiciones ya está aislada: mañana se sustituye la simulación "
             "por un WebSocket de los pasos, sin tocar la UI.",
     "size": 11.5, "color": MUTED},
])

# =============================================================================
# 6. Demo · Rutas
# =============================================================================
s = add_slide()
add_kicker(s, "Demostración · rutas sin cortes")
add_title(s, "Muévete por el centro como si conocieras cada corte")
add_image_fit(s, SHOTS / "03-rutas-sin-cortes.png", Inches(0.75), Inches(1.95), Inches(7.0), Inches(4.9), crop_ratio=0.59)
add_text(s, Inches(8.1), Inches(1.95), Inches(4.4), Inches(4.9), [
    {"text": "Grafo peatonal de demostración", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "45 nodos y 58 aristas con nombres de calles reales de Jerez; ampliable a OpenStreetMap.",
     "size": 11.5, "color": MUTED, "space_after": 10},
    {"text": "Dijkstra con dos tipos de corte", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "· Fijos: carrera oficial y obras, por franja horaria.",
     "size": 11.5, "color": CREAM, "space_after": 4},
    {"text": "· Dinámicos: calculados por la posición del cortejo en cada momento.",
     "size": 11.5, "color": CREAM, "space_after": 10},
    {"text": "Accesibilidad y transparencia", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Modo silla de ruedas que evita escalones, avisos de tramos no accesibles y recálculo al cambiar la hora.",
     "size": 11.5, "color": MUTED},
])

# =============================================================================
# 7. Demo · 3D
# =============================================================================
s = add_slide()
add_kicker(s, "Demostración · experiencia 3D")
add_title(s, "Jerez, noche de cirios: la semana en tres dimensiones")
add_image_fit(s, SHOTS / "04-experiencia-3d.png", Inches(0.75), Inches(1.95), Inches(7.4), Inches(4.9))
add_text(s, Inches(8.45), Inches(1.95), Inches(4.1), Inches(4.9), [
    {"text": "Google Photorealistic 3D Tiles", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Con clave de Map Tiles API se carga el Jerez real. Sin clave, una escena estilizada: "
             "la app nunca se rompe.",
     "size": 11.5, "color": MUTED, "space_after": 10},
    {"text": "Modelos procedurales por hermandad", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Nazarenos con los colores de su cofradía, número proporcional a sus hermanos, pasos y palios. "
             "Preparado para glTF reales.",
     "size": 11.5, "color": MUTED, "space_after": 10},
    {"text": "Rendimiento cuidado", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Primitivas agrupadas, actualización a 2,2 Hz, topes por dispositivo y cámara cinematográfica.",
     "size": 11.5, "color": MUTED},
])

# =============================================================================
# 8. Demo · Hermandades, guía y plan
# =============================================================================
s = add_slide()
add_kicker(s, "Demostración · contenido")
add_title(s, "Todo lo que el cofrade y el visitante necesitan saber")
add_image_fit(s, SHOTS / "05-ficha-cofradia.png", Inches(0.75), Inches(1.9), Inches(4.0), Inches(4.45), crop_ratio=0.75)
add_image_fit(s, SHOTS / "06-hermandades.png", Inches(4.9), Inches(1.9), Inches(4.0), Inches(4.45), crop_ratio=0.75)
add_text(s, Inches(9.15), Inches(1.9), Inches(3.4), Inches(4.7), [
    {"text": "Ficha de hermandad", "size": 14, "bold": True, "color": GOLD_SOFT, "space_after": 4},
    {"text": "Horario con salto de medianoche, recorrido con hora de paso por cada plaza y visual de los pasos.",
     "size": 11, "color": MUTED, "space_after": 10},
    {"text": "Guía práctica", "size": 14, "bold": True, "color": GOLD_SOFT, "space_after": 4},
    {"text": "Cómo llegar, aparcamientos, puntos recomendados con aforo, glosario y clima.",
     "size": 11, "color": MUTED, "space_after": 10},
    {"text": "Mi plan", "size": 14, "bold": True, "color": GOLD_SOFT, "space_after": 4},
    {"text": "Favoritos en localStorage, semana ordenada y exportación. Sin registro.",
     "size": 11, "color": MUTED},
])

# =============================================================================
# 9. Arquitectura
# =============================================================================
s = add_slide()
add_kicker(s, "Bajo el capó")
add_title(s, "Arquitectura lista para datos oficiales y GPS real")
add_text(s, Inches(0.85), Inches(2.05), Inches(5.6), Inches(2.6), [
    {"text": "Stack del prototipo", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 8},
    {"text": "Next.js 16 · React 19 · TypeScript · Tailwind CSS 4", "size": 12, "color": CREAM, "space_after": 4},
    {"text": "MapLibre GL · Cesium 1.147 · Google 3D Tiles (opcional)", "size": 12, "color": CREAM, "space_after": 4},
    {"text": "Programa oficial 2026 · OSM + Valhalla · Open-Meteo · PWA", "size": 12, "color": CREAM, "space_after": 4},
    {"text": "Vitest: 30 pruebas del calendario, el simulador y las rutas", "size": 12, "color": CREAM},
])
add_text(s, Inches(0.85), Inches(4.55), Inches(5.6), Inches(2.2), [
    {"text": "Backend propuesto (Fase 2)", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 8},
    {"text": "API REST + WebSocket de posiciones · PostgreSQL + Redis", "size": 12, "color": CREAM, "space_after": 4},
    {"text": "Panel del Consejo para publicar horarios y avisos", "size": 12, "color": CREAM, "space_after": 4},
    {"text": "Notificaciones push y observabilidad", "size": 12, "color": CREAM},
])
add_card(s, Inches(6.8), Inches(2.05), Inches(5.7), Inches(2.0), "Capa de dominio pura",
         "Simulador, grafo de calles, cortes y planificador viven en TypeScript sin dependencias de UI: "
         "se pueden reutilizar en una app nativa o en el backend.", GOLD)
add_card(s, Inches(6.8), Inches(4.15), Inches(5.7), Inches(2.4), "APIs públicas ya disponibles",
         "GET /api/positions · /api/closures · /api/cofradias · /api/weather. "
         "Contrato documentado en docs/API-POSICIONES.md para medios, hostelería y terceros.", PLUM)

# =============================================================================
# 10. Propuestas de valor añadido
# =============================================================================
s = add_slide()
add_kicker(s, "Hoja de ruta de producto")
add_title(s, "Doce propuestas para un servicio de ciudad")
ideas = [
    ("Avisos push por cofradía", "Cuando sale tu hermandad, cuando entra en carrera y cuando se recoge.", "Must"),
    ("Pasaporte cofrade", "Sella cada paso visto y comparte tu Semana Santa.", "Should"),
    ("Incidencias ciudadanas", "Reportes de aglomeraciones, cortes o incidencias con moderación.", "Must"),
    ("Aforo en tiempo real", "Estimación de ocupación por plaza y avisos de «mejor ahora».", "Should"),
    ("Rutas temáticas", "Barrios, saetas, gastronomía y fotografía.", "Could"),
    ("Realidad aumentada", "Apuntar al paso con el móvil y ver su ficha en AR.", "Could"),
    ("Modo accesible", "Rutas sin escalones, baños y espacios para sillas de ruedas.", "Must"),
    ("Multi-idioma", "ES/EN/FR para el visitante internacional.", "Should"),
    ("Panel del Consejo", "Publicación de datos oficiales con validación y versionado.", "Must"),
    ("API pública", "Datos abiertos para medios, hostelería y desarrolladores.", "Should"),
    ("Sección infantil", "Juego de pistas y explicación de la semana para familias.", "Could"),
    ("Comunidad y patrocinios", "Sostenibilidad con comercio local y sellos en bares.", "Should"),
]
for i, (title, body, prio) in enumerate(ideas):
    col = i % 2
    row = i // 2
    x = Inches(0.85 + col * 6.05)
    y = Inches(1.8 + row * 0.83)
    color = {"Must": GOLD, "Should": PLUM, "Could": rgb("5A6B7A")}[prio]
    add_card(s, x, y, Inches(5.65), Inches(0.72), title, body, color, body_size=9.5, title_size=11.5)

# =============================================================================
# 11. Roadmap
# =============================================================================
s = add_slide()
add_kicker(s, "Plan de ejecución")
add_title(s, "Camino a la Semana Santa de 2027")
fases = [
    ("Fase 0 · Hecha", "Prototipo funcional con datos de demostración, 3D y PWA.", "Hoy", GREEN),
    ("Fase 1 · Dic 2026–Ene 2027", "Datos oficiales del Consejo, validación automática y piloto con 2–3 hermandades.", "6–8 semanas", GOLD),
    ("Fase 2 · Feb 2027", "GPS real en los pasos, backend, panel de hermandades y push.", "8–10 semanas", PLUM),
    ("Fase 3 · Marzo 2027", "Lanzamiento público, prensa, hostelería y 3D con modelos glTF.", "4 semanas", GOLD),
]
for i, (title, body, when, color) in enumerate(fases):
    x = Inches(0.85 + i * 3.05)
    add_card(s, x, Inches(2.1), Inches(2.85), Inches(1.75), title, body, color, body_size=10.5, title_size=12)
    add_text(s, x, Inches(4.0), Inches(2.85), Inches(0.35), [{"text": when, "size": 10, "bold": True, "color": color}])
add_text(s, Inches(0.85), Inches(4.65), Inches(11.6), Inches(1.6), [
    {"text": "Dependencias críticas", "size": 14, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Acuerdo de datos con el Consejo Local de Hermandades · dispositivo GPS en los pasos · clave y presupuesto "
             "de Google Map Tiles · equipo mínimo: 1 full-stack, 1 diseñador UI/UX a tiempo parcial y 1 enlace con las hermandades.",
     "size": 11, "color": MUTED, "line_spacing": 1.2},
])

# =============================================================================
# 12. Cierre
# =============================================================================
s = add_slide()
add_kicker(s, "Siguiente paso")
add_title(s, "Una app hecha por y para Jerez")
add_text(s, Inches(0.85), Inches(1.9), Inches(7.2), Inches(3.8), [
    {"text": "Pruébala", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "npm install && npm run dev → http://localhost:3000", "size": 12.5, "color": CREAM, "space_after": 12},
    {"text": "Añade tu clave de Google (opcional)", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Sigue docs/GOOGLE-3D-TILES.md y pega la clave en .env.local. La app ya funciona sin ella.", "size": 12.5, "color": CREAM, "space_after": 12},
    {"text": "Decide el piloto", "size": 15, "bold": True, "color": GOLD_SOFT, "space_after": 6},
    {"text": "Dos hermandades y una zona del centro bastan para validar horarios y rutas con datos reales.", "size": 12.5, "color": CREAM},
])
add_card(s, Inches(8.45), Inches(1.9), Inches(4.1), Inches(2.3), "Indicadores de éxito",
         "Descargas/uso en la semana · rutas planificadas · avisos abiertos · tiempo medio de consulta · "
         "satisfacción de hermandades y hostelería.", GOLD, body_size=10.5)
add_card(s, Inches(8.45), Inches(4.45), Inches(4.1), Inches(1.75), "Riesgos y mitigación",
         "Datos no oficiales → validación y versionado. Dependencia de Google → fallback propio. "
         "Sobrecarga en días grandes → caché y estáticos.", PLUM, body_size=10.5)
add_text(s, Inches(0.85), Inches(6.45), Inches(11.6), Inches(0.5),
         [{"text": "Carrera Oficial · Prototipo de demostración · Datos no oficiales · Jerez de la Frontera",
           "size": 10, "color": rgb("7A6F5E")}])

prs.save(OUT)
print(f"Guardado: {OUT} ({len(prs.slides)} diapositivas)")
