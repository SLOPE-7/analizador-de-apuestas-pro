import { timingSafeEqual, createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";

/** Compara en tiempo constante (hash previo para igualar longitudes). */
function igual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Devuelve una respuesta de error si la petición no trae el código válido; null si pasa. */
export function exigirClave(req: NextRequest): NextResponse | null {
  const esperada = process.env.APP_ACCESS_KEY || "";
  if (esperada.length < 12) {
    return NextResponse.json(
      { error: { message: "Servidor sin APP_ACCESS_KEY (mínimo 12 caracteres)." } },
      { status: 503 },
    );
  }
  const recibida = req.headers.get("x-kal-clave") || "";
  if (!recibida || !igual(recibida, esperada)) {
    return NextResponse.json({ error: { message: "No autorizado" } }, { status: 401 });
  }
  return null;
}
