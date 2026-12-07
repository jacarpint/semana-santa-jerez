import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";

export const revalidate = 300;

export async function GET() {
  const weather = await getWeather();
  return NextResponse.json(weather, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
