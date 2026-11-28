
export type CalleDistrito = {
  nombre: string;
  nombresMapa: string[];
};

export const callesDistritos: Record<
  string,
  CalleDistrito[]
> = {
  "1.2": [
    {
      nombre: "Avenida Cándido Lobera",
      nombresMapa: [
        "Calle Cándido Lobera",
      ],
    },
    {
      nombre: "Avenida General Macías",
      nombresMapa: [
        "Avenida General Macías",
        "Avenida del General Macias",
      ],
    },
    {
      nombre: "Calle Alfonso XII",
      nombresMapa: [
        "Calle Alfonso XII",
      ],
    },
    {
      nombre: "Calle Calderón de la Barca",
      nombresMapa: [
        "Calle Calderón de la Barca",
      ],
    },
    {
      nombre: "Calle Doctor José Romano Díaz",
      nombresMapa: [
        "Calle Doctor José Romano Díaz",
      ],
    },
    {
      nombre: "Calle Duque de Ahumada",
      nombresMapa: [
        "Calle Duque de Ahumada",
      ],
    },
    {
      nombre: "Calle Duque de Almodóvar",
      nombresMapa: [
        "Calle Duque de Almodóvar",
      ],
    },
    {
      nombre: "Calle Francisco de Miranda",
      nombresMapa: [
        "Calle Francisco de Miranda",
      ],
    },
    {
      nombre: "Calle Ingeniero Juan Caballero y Arigorri",
      nombresMapa: [
        "Calle I. Juan Caballero y Arigorri",
      ],
    },
    {
      nombre: "Calle Pablo Vallescá",
      nombresMapa: [
        "Calle Pablo Vallescá",
        "Calle Pablo Vallesca",
      ],
    },
    {
      nombre: "Calle Santiago",
      nombresMapa: [
        "Calle Santiago",
      ],
    },
    {
      nombre: "Carretera de la Alcazaba",
      nombresMapa: [
        "Carretera de la Alcazaba",
      ],
    },
    {
      nombre: "Plaza del Ingeniero Miguel Perea",
      nombresMapa: [
        "Plaza del Ingeniero Miguel Perea",
      ],
    },
    {
      nombre: "Plaza de Yamin Benarroch",
      nombresMapa: [
        "Plaza de Yamin Benarroch",
      ],
    },
  ],

  "1.3": [],
  "2.1": [],
  "2.2": [],
  "2.3": [],
  "3": [],
  "4.1": [],
  "4.2": [],
  "4.3": [],
  "5.1": [],
  "5.2": [],
  "5.3": [],
  "5.5": [],
  "6.1": [],
  "6.2": [],
  "7.1": [],
  "7.2": [],
  "8.1": [],
  "8.2": [],
  "8.3": [],
  "8.4": [],
  "8.5": [],
  "8.6": [],
  "8.7": [],
  "8.8": [],
};

export function obtenerCallesDistrito(
  barrioId: string
): CalleDistrito[] {
  return [
    ...(callesDistritos[barrioId] || []),
  ].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es")
  );
}

export function contarCallesDistrito(
  barrioId: string
): number {
  return obtenerCallesDistrito(
    barrioId
  ).length;
}

export function distritoDisponible(
  barrioId: string
): boolean {
  return contarCallesDistrito(
    barrioId
  ) > 0;
}

export function obtenerTotalCalles(): number {
  return new Set(
    Object.values(callesDistritos)
      .flat()
      .map((calle) => calle.nombre)
  ).size;
}

export function respuestaExacta(
  respuesta: string,
  nombre: string
): boolean {
  return (
    respuesta.trim().normalize("NFC") ===
    nombre.trim().normalize("NFC")
  );
}
