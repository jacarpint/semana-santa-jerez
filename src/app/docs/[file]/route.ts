import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Sirve los documentos Markdown del directorio /docs para poder enlazarlos
 * desde la app (por ejemplo la guía de Google Photorealistic 3D Tiles).
 * Solo permite ficheros .md del directorio docs (sin traversal).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!/^[A-Za-z0-9._-]+\.md$/.test(file)) {
    return new NextResponse("Documento no encontrado", { status: 404 });
  }

  const docsDir = path.join(process.cwd(), "docs");
  const fullPath = path.join(docsDir, file);
  if (!fullPath.startsWith(docsDir)) {
    return new NextResponse("Documento no encontrado", { status: 404 });
  }

  try {
    const content = await readFile(fullPath, "utf8");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600",
      },
    });
  } catch {
    return new NextResponse("Documento no encontrado", { status: 404 });
  }
}
