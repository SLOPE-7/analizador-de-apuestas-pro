// KAL SECURITY: código de acceso para las rutas /api que gastan claves de pago.
// El código lo valida el servidor (APP_ACCESS_KEY); aquí solo se recuerda en el
// dispositivo para no pedirlo en cada análisis.
const LLAVE = "kal-clave-acceso";

function leer(): string {
  try { return localStorage.getItem(LLAVE) || ""; } catch { return ""; }
}

export async function fetchProtegido(url: string, init: RequestInit = {}): Promise<Response> {
  for (let intento = 0; intento < 2; intento++) {
    let clave = leer();
    if (!clave) {
      clave = (typeof window !== "undefined" && window.prompt("Código de acceso KAL:")) || "";
      if (!clave) break;
      try { localStorage.setItem(LLAVE, clave); } catch { /* sin almacenamiento */ }
    }
    const headers = new Headers(init.headers);
    headers.set("x-kal-clave", clave);
    const resp = await fetch(url, { ...init, headers });
    if (resp.status !== 401) return resp;
    try { localStorage.removeItem(LLAVE); } catch { /* nada */ }
  }
  return new Response(JSON.stringify({ error: { message: "Código de acceso requerido" } }), {
    status: 401, headers: { "content-type": "application/json" },
  });
}
