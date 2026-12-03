import { NextRequest, NextResponse } from "next/server";
import { exigirClave } from "../../../lib/kalServidor";

// KAL SECURITY: esta ruta ya no es un proxy abierto. Exige el código de acceso,
// solo acepta modelos permitidos, limita max_tokens y descarta cualquier otro
// parámetro que mande el cliente.
const MODELOS = (process.env.ALLOWED_MODELS || "claude-sonnet-4-5")
  .split(",").map((m) => m.trim()).filter(Boolean);
const MAX_TOKENS = 4000;
const MAX_CUERPO = 200_000; // bytes

export async function POST(req: NextRequest) {
  const bloqueo = exigirClave(req);
  if (bloqueo) return bloqueo;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: { message: "ANTHROPIC_API_KEY no configurada." } }, { status: 500 });
  }

  try {
    const texto = await req.text();
    if (texto.length > MAX_CUERPO) {
      return NextResponse.json({ error: { message: "Solicitud demasiado grande." } }, { status: 413 });
    }
    const body = JSON.parse(texto);
    const { useWebSearch, messages, model, max_tokens, system } = body ?? {};

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return NextResponse.json({ error: { message: "messages no válido." } }, { status: 400 });
    }
    const modelo = MODELOS.includes(model) ? model : MODELOS[0];
    const requestBody: Record<string, unknown> = {
      model: modelo,
      max_tokens: Math.min(Math.max(Number(max_tokens) || 1000, 1), MAX_TOKENS),
      messages,
    };
    if (typeof system === "string") requestBody.system = system.slice(0, 20_000);
    if (useWebSearch === true) {
      requestBody.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }];
    }

    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(requestBody),
    });

    const data = await resp.json();
    return NextResponse.json(data, { status: resp.ok ? 200 : resp.status });
  } catch {
    return NextResponse.json({ error: { message: "Solicitud no válida." } }, { status: 400 });
  }
}
