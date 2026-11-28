
export const CLAVES = {
  simulacros: "melilla-simulacros",
  calendario: "melilla-calendario",
  repasos: "melilla-repaso-errores",
  excluidas: "melilla-calles-excluidas",
} as const;

type Pregunta = {
  calle: string;
  respuesta: string;
  correcta: boolean;
};

type Simulacro = {
  id: string;
  fecha: string;
  total: number;
  aciertos: number;
  fallos: number;
  blancas: number;
  nota: number;
  tiempoEmpleado: number;
  preguntas: Pregunta[];
};

type Objetivo = {
  id: string;
  fecha: string;
  texto: string;
  completado: boolean;
};

type Repaso = {
  aciertos: number;
  fecha: string;
  ultimoError: string;
};

type Repasos = Record<string, Repaso>;

type CallesExcluidas = Record<string, string>;

type CopiaSeguridad = {
  aplicacion: string;
  version: number;
  fecha: string;
  datos: {
    simulacros: Simulacro[];
    calendario: Objetivo[];
    repasos: Repasos;
    excluidas: CallesExcluidas;
  };
};

function leer<T>(clave: string, defecto: T): T {
  if (typeof window === "undefined") {
    return defecto;
  }

  const contenido = localStorage.getItem(clave);

  return contenido
    ? JSON.parse(contenido)
    : defecto;
}

function guardar<T>(clave: string, datos: T) {
  localStorage.setItem(
    clave,
    JSON.stringify(datos)
  );
}

function notificarCambios() {
  window.dispatchEvent(
    new Event("melilla-datos-actualizados")
  );
}

// RECUPERAR DATOS

export function obtenerSimulacros(): Simulacro[] {
  return leer<Simulacro[]>(
    CLAVES.simulacros,
    []
  );
}

export function obtenerObjetivos(): Objetivo[] {
  return leer<Objetivo[]>(
    CLAVES.calendario,
    []
  );
}

export function obtenerRepasos(): Repasos {
  return leer<Repasos>(
    CLAVES.repasos,
    {}
  );
}

export function obtenerCallesExcluidas(): CallesExcluidas {
  return leer<CallesExcluidas>(
    CLAVES.excluidas,
    {}
  );
}

// CALCULAR LOS ÚLTIMOS ERRORES

function obtenerUltimosErrores(
  simulacros: Simulacro[]
) {
  const errores = new Map<string, string>();

  for (const simulacro of simulacros) {
    for (const pregunta of simulacro.preguntas || []) {
      if (!pregunta.correcta && pregunta.calle) {
        const anterior = errores.get(
          pregunta.calle
        );

        if (
          !anterior ||
          new Date(simulacro.fecha).getTime() >
            new Date(anterior).getTime()
        ) {
          errores.set(
            pregunta.calle,
            simulacro.fecha
          );
        }
      }
    }
  }

  return errores;
}

// REVISAR LOS REPASOS DESPUÉS DE ELIMINAR UN EXAMEN

function sincronizarRepasos(
  simulacros: Simulacro[]
) {
  const errores = obtenerUltimosErrores(
    simulacros
  );

  const repasos = obtenerRepasos();

  const excluidas = obtenerCallesExcluidas();

  for (const calle of Object.keys(repasos)) {
    const ultimoError = errores.get(calle);

    if (!ultimoError) {
      delete repasos[calle];
      continue;
    }

    if (
      repasos[calle].ultimoError !== ultimoError
    ) {
      if (
        new Date(repasos[calle].ultimoError).getTime() >
        new Date(ultimoError).getTime()
      ) {
        repasos[calle].ultimoError = ultimoError;
      } else {
        delete repasos[calle];
      }
    }
  }

  for (const calle of Object.keys(excluidas)) {
    if (!errores.has(calle)) {
      delete excluidas[calle];
    }
  }

  guardar(CLAVES.repasos, repasos);

  guardar(CLAVES.excluidas, excluidas);
}

// ELIMINAR UN SIMULACRO

export function eliminarSimulacro(
  id: string
): boolean {
  const simulacros = obtenerSimulacros();

  const existe = simulacros.some(
    (simulacro) => simulacro.id === id
  );

  if (!existe) {
    return false;
  }

  const confirmar = window.confirm(
    "¿Quieres eliminar este simulacro?\n\n" +
    "Desaparecerá del calendario, del historial " +
    "y de las estadísticas de evolución.\n\n" +
    "Esta acción no se puede deshacer."
  );

  if (!confirmar) {
    return false;
  }

  const actualizados = simulacros.filter(
    (simulacro) => simulacro.id !== id
  );

  guardar(
    CLAVES.simulacros,
    actualizados
  );

  sincronizarRepasos(actualizados);

  notificarCambios();

  return true;
}

// EDITAR UN OBJETIVO

export function editarObjetivo(
  id: string,
  texto: string,
  fecha?: string
): boolean {
  const nuevoTexto = texto.trim();

  if (!nuevoTexto) {
    return false;
  }

  const objetivos = obtenerObjetivos();

  if (
    !objetivos.some(
      (objetivo) => objetivo.id === id
    )
  ) {
    return false;
  }

  const actualizados = objetivos.map(
    (objetivo) =>
      objetivo.id === id
        ? {
            ...objetivo,
            texto: nuevoTexto,
            fecha: fecha || objetivo.fecha,
          }
        : objetivo
  );

  guardar(
    CLAVES.calendario,
    actualizados
  );

  notificarCambios();

  return true;
}

// ELIMINAR UN OBJETIVO

export function eliminarObjetivo(
  id: string
): boolean {
  const objetivos = obtenerObjetivos();

  if (
    !objetivos.some(
      (objetivo) => objetivo.id === id
    )
  ) {
    return false;
  }

  const confirmar = window.confirm(
    "¿Quieres eliminar este objetivo de estudio?"
  );

  if (!confirmar) {
    return false;
  }

  guardar(
    CLAVES.calendario,
    objetivos.filter(
      (objetivo) => objetivo.id !== id
    )
  );

  notificarCambios();

  return true;
}

// RETIRAR UNA CALLE DEL REPASO

export function eliminarCalleRepaso(
  calle: string
): boolean {
  const confirmar = window.confirm(
    "¿Quieres retirar esta calle del repaso?\n\n" +
    calle +
    "\n\nSi vuelves a fallarla en un simulacro, " +
    "aparecerá nuevamente."
  );

  if (!confirmar) {
    return false;
  }

  const excluidas = obtenerCallesExcluidas();

  excluidas[calle] =
    new Date().toISOString();

  const repasos = obtenerRepasos();

  delete repasos[calle];

  guardar(
    CLAVES.excluidas,
    excluidas
  );

  guardar(
    CLAVES.repasos,
    repasos
  );

  notificarCambios();

  return true;
}

// COMPROBAR SI UNA CALLE ESTÁ EXCLUIDA

export function calleEstaExcluida(
  calle: string,
  ultimoError: string
): boolean {
  const excluidas = obtenerCallesExcluidas();

  const fechaExclusion = excluidas[calle];

  if (!fechaExclusion) {
    return false;
  }

  return (
    new Date(ultimoError).getTime() <=
    new Date(fechaExclusion).getTime()
  );
}

// REINICIAR EL APRENDIZAJE DE UNA CALLE

export function reiniciarCalle(
  calle: string
): boolean {
  const confirmar = window.confirm(
    "¿Quieres reiniciar el aprendizaje de esta calle?\n\n" +
    calle +
    "\n\nTendrás que volver a conseguir tres " +
    "aciertos consecutivos."
  );

  if (!confirmar) {
    return false;
  }

  const repasos = obtenerRepasos();

  const excluidas = obtenerCallesExcluidas();

  delete repasos[calle];

  delete excluidas[calle];

  guardar(
    CLAVES.repasos,
    repasos
  );

  guardar(
    CLAVES.excluidas,
    excluidas
  );

  notificarCambios();

  return true;
}

// REINICIAR TODOS LOS REPASOS

export function reiniciarRepasos(): boolean {
  const confirmar = window.confirm(
    "¿Quieres reiniciar todos los repasos?\n\n" +
    "Las calles falladas volverán a estar pendientes.\n\n" +
    "Tus simulacros y objetivos se conservarán."
  );

  if (!confirmar) {
    return false;
  }

  localStorage.removeItem(
    CLAVES.repasos
  );

  localStorage.removeItem(
    CLAVES.excluidas
  );

  notificarCambios();

  return true;
}

// REINICIAR LOS RESULTADOS DE APRENDIZAJE

export function reiniciarProgreso(): boolean {
  const confirmar = window.confirm(
    "¿Quieres reiniciar todo tu progreso de aprendizaje?\n\n" +
    "Se eliminarán los simulacros, las notas, " +
    "el historial y los repasos.\n\n" +
    "Tus objetivos del calendario se conservarán."
  );

  if (!confirmar) {
    return false;
  }

  const segundaConfirmacion = window.prompt(
    "Para confirmar, escribe REINICIAR"
  );

  if (segundaConfirmacion !== "REINICIAR") {
    return false;
  }

  localStorage.removeItem(
    CLAVES.simulacros
  );

  localStorage.removeItem(
    CLAVES.repasos
  );

  localStorage.removeItem(
    CLAVES.excluidas
  );

  notificarCambios();

  return true;
}

// RESTABLECER TODA LA PLATAFORMA

export function restablecerPlataforma(): boolean {
  const confirmar = window.confirm(
    "¿Quieres borrar todos los datos de estudio?\n\n" +
    "Se eliminarán los simulacros, las notas, " +
    "los repasos, los objetivos y las estadísticas.\n\n" +
    "Los mapas, juegos y el diseño permanecerán intactos.\n\n" +
    "Te recomendamos realizar una copia de seguridad antes."
  );

  if (!confirmar) {
    return false;
  }

  const segundaConfirmacion = window.prompt(
    "Para confirmar, escribe BORRAR TODO"
  );

  if (segundaConfirmacion !== "BORRAR TODO") {
    return false;
  }

  for (const clave of Object.values(CLAVES)) {
    localStorage.removeItem(clave);
  }

  notificarCambios();

  return true;
}

// CREAR UNA COPIA DE SEGURIDAD

export function descargarCopiaSeguridad() {
  const copia: CopiaSeguridad = {
    aplicacion: "Melilla, calle a calle",
    version: 1,
    fecha: new Date().toISOString(),
    datos: {
      simulacros: obtenerSimulacros(),
      calendario: obtenerObjetivos(),
      repasos: obtenerRepasos(),
      excluidas: obtenerCallesExcluidas(),
    },
  };

  const archivo = new Blob(
    [JSON.stringify(copia, null, 2)],
    {
      type: "application/json",
    }
  );

  const url = URL.createObjectURL(archivo);

  const enlace = document.createElement("a");

  enlace.href = url;

  enlace.download =
    "melilla-copia-seguridad-" +
    new Date().toISOString().slice(0, 10) +
    ".json";

  document.body.appendChild(enlace);

  enlace.click();

  enlace.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}

// VALIDAR UNA COPIA DE SEGURIDAD

function esObjeto(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    valor !== null &&
    typeof valor === "object" &&
    !Array.isArray(valor)
  );
}

function fechaValida(valor: unknown): boolean {
  return (
    typeof valor === "string" &&
    Number.isFinite(
      new Date(valor).getTime()
    )
  );
}

function numeroValido(valor: unknown): boolean {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor) &&
    valor >= 0
  );
}

function validarCopia(
  copia: unknown
): copia is CopiaSeguridad {
  if (!esObjeto(copia)) {
    return false;
  }

  if (
    copia.aplicacion !== "Melilla, calle a calle" ||
    copia.version !== 1 ||
    !fechaValida(copia.fecha) ||
    !esObjeto(copia.datos)
  ) {
    return false;
  }

  const datos = copia.datos;

  if (
    !Array.isArray(datos.simulacros) ||
    !Array.isArray(datos.calendario) ||
    !esObjeto(datos.repasos) ||
    !esObjeto(datos.excluidas)
  ) {
    return false;
  }

  const simulacrosValidos =
    datos.simulacros.every(
      (s) =>
        esObjeto(s) &&
        typeof s.id === "string" &&
        fechaValida(s.fecha) &&
        numeroValido(s.total) &&
        numeroValido(s.aciertos) &&
        numeroValido(s.fallos) &&
        numeroValido(s.blancas) &&
        typeof s.nota === "number" &&
        Number.isFinite(s.nota) &&
        s.nota >= 0 &&
        s.nota <= 10 &&
        numeroValido(s.tiempoEmpleado) &&
        Array.isArray(s.preguntas) &&
        s.preguntas.every(
          (p) =>
            esObjeto(p) &&
            typeof p.calle === "string" &&
            typeof p.respuesta === "string" &&
            typeof p.correcta === "boolean"
        )
    );

  const objetivosValidos =
    datos.calendario.every(
      (o) =>
        esObjeto(o) &&
        typeof o.id === "string" &&
        typeof o.fecha === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(o.fecha) &&
        typeof o.texto === "string" &&
        typeof o.completado === "boolean"
    );

  const repasosValidos =
    Object.values(datos.repasos).every(
      (r) =>
        esObjeto(r) &&
        numeroValido(r.aciertos) &&
        fechaValida(r.fecha) &&
        fechaValida(r.ultimoError)
    );

  const exclusionesValidas =
    Object.values(datos.excluidas).every(
      fechaValida
    );

  return (
    simulacrosValidos &&
    objetivosValidos &&
    repasosValidos &&
    exclusionesValidas
  );
}

// RESTAURAR UNA COPIA DE SEGURIDAD

export async function restaurarCopiaSeguridad(
  archivo: File
): Promise<boolean> {
  try {
    const contenido = await archivo.text();

    const copia: unknown = JSON.parse(contenido);

    if (!validarCopia(copia)) {
      window.alert(
        "Este archivo no es una copia de seguridad válida."
      );

      return false;
    }

    const confirmar = window.confirm(
      "¿Quieres restaurar esta copia de seguridad?\n\n" +
      "Los datos actuales serán sustituidos " +
      "por los de la copia.\n\n" +
      "Simulacros: " +
      copia.datos.simulacros.length +
      "\nObjetivos: " +
      copia.datos.calendario.length
    );

    if (!confirmar) {
      return false;
    }

    const anteriores = Object.values(CLAVES).map(
      (clave) => ({
        clave,
        valor: localStorage.getItem(clave),
      })
    );

    try {
      guardar(
        CLAVES.simulacros,
        copia.datos.simulacros
      );

      guardar(
        CLAVES.calendario,
        copia.datos.calendario
      );

      guardar(
        CLAVES.repasos,
        copia.datos.repasos
      );

      guardar(
        CLAVES.excluidas,
        copia.datos.excluidas
      );
    } catch (error) {
      for (const anterior of anteriores) {
        if (anterior.valor === null) {
          localStorage.removeItem(
            anterior.clave
          );
        } else {
          localStorage.setItem(
            anterior.clave,
            anterior.valor
          );
        }
      }

      throw error;
    }

    notificarCambios();

    window.alert(
      "¡Copia de seguridad restaurada correctamente!"
    );

    return true;
  } catch {
    window.alert(
      "No se ha podido restaurar la copia de seguridad."
    );

    return false;
  }
}
