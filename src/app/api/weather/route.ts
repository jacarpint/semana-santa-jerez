import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";

export const revalidate = 900;

export async function GET() {
  const weather = await getWeather();
  return NextResponse.json(weather, {
    headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
  });
}
