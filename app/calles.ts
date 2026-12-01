
export type Calle = {
  nombre: string;
  trazados: [number, number][][];
};

export async function cargarCalles(): Promise<Calle[]> {
  const response = await fetch(
    "/callejero-melilla.json"
  );

  if (!response.ok) {
    throw new Error(
      "No se pudo cargar el callejero."
    );
  }

  const datos: Calle[] = await response.json();

  if (!Array.isArray(datos) || !datos.length) {
    throw new Error(
      "El callejero no contiene datos."
    );
  }

  return datos.filter(
    (calle) =>
      calle.nombre &&
      !/^\d+$/.test(calle.nombre.trim()) &&
      calle.trazados?.length > 0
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
      /^(calle|avenida|avda|av|plaza|paseo|c\/)\s*/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

const equivalenciasDiciembre: [string, string, string][] = [
  ["2.2", "Calle General Weyler", "Calle General Weiler"],
  ["4.2", "Calle Mariscal Sherlock", "Calle Mariscal Scherlock"],
  ["8.5", "Calle Poeta José Cadalso", "Calle Poeta Jose Cadarso"]
];

for (const [barrioId, nombre, alternativa] of equivalenciasDiciembre) {
  const calles = callesDistritos[barrioId] || [];

  for (const calle of calles) {
    if (calle.nombre === nombre) {
      calle.nombresMapa = Array.from(
        new Set([
          ...calle.nombresMapa,
          alternativa
        ])
      );
    }
  }
}
