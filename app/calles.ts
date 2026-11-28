
export type Calle = {
  nombre: string;
  trazados: [number, number][][];
};

export async function cargarCalles(): Promise<Calle[]> {
  const query = `
    [out:json][timeout:60];
    way["highway"]["name"]
    (35.265,-2.975,35.320,-2.925);
    out geom;
  `;

  const response = await fetch(
    "https://overpass-api.de/api/interpreter",
    {
      method: "POST",
      body: new URLSearchParams({ data: query }),
    }
  );

  if (!response.ok) {
    throw new Error("No se pudieron cargar las calles.");
  }

  const data = await response.json();

  const calles = new Map<string, Calle>();

  for (const element of data.elements) {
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

  return Array.from(calles.values()).sort(
    (a, b) => a.nombre.localeCompare(b.nombre, "es")
  );
}

export function normalizarNombre(nombre: string) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,'’]/g, "")
    .replace(/^(calle|avenida|av|plaza|paseo|c\/)\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}
