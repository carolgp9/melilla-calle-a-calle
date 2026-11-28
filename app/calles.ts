
export type Calle = {
  nombre: string;
  trazados: [number, number][][];
};

const CACHE = "melilla-calles-v2";

const servidores = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

export async function cargarCalles(): Promise<Calle[]> {
  try {
    const guardadas = localStorage.getItem(CACHE);

    if (guardadas) {
      const datos = JSON.parse(guardadas);

      if (Array.isArray(datos) && datos.length > 0) {
        return datos;
      }
    }
  } catch {
    // Continuar sin caché.
  }

  const query = `
    [out:json][timeout:30];
    area["boundary"="administrative"]["ISO3166-2"="ES-ML"]->.melilla;
    way["highway"]["name"](area.melilla);
    out geom;
  `;

  for (const servidor of servidores) {
    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      40000
    );

    try {
      const response = await fetch(
        servidor + "?data=" + encodeURIComponent(query),
        {
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        throw new Error("Servidor no disponible");
      }

      const data = await response.json();

      const calles = new Map<string, Calle>();

      for (const element of data.elements || []) {
        const nombre = element.tags?.name;

        if (!nombre || !element.geometry?.length) {
          continue;
        }

        const puntos: [number, number][] =
          element.geometry.map(
            (p: { lat: number; lon: number }) => [
              p.lat,
              p.lon,
            ]
          );

        if (!calles.has(nombre)) {
          calles.set(nombre, {
            nombre,
            trazados: [],
          });
        }

        calles.get(nombre)!.trazados.push(puntos);
      }

      const resultado = Array.from(
        calles.values()
      ).sort(
        (a, b) =>
          a.nombre.localeCompare(b.nombre, "es")
      );

      if (!resultado.length) {
        throw new Error("No se encontraron calles");
      }

      try {
        localStorage.setItem(
          CACHE,
          JSON.stringify(resultado)
        );
      } catch {
        // El juego puede funcionar sin caché.
      }

      return resultado;

    } catch (error) {
      console.warn(
        "Error cargando calles:",
        servidor,
        error
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(
    "No se pudo descargar el callejero de Melilla."
  );
}

export function normalizarNombre(nombre: string) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,'’]/g, "")
    .trim()
    .replace(
      /^(calle|avenida|avda|av|plaza|paseo|c\/)\s+/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}
