
"use client";

import { useRef, useState } from "react";
import type { ReactNode, ChangeEvent } from "react";

import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Database,
  ClipboardList,
  CalendarDays,
  MapPin,
  CheckCircle2,
  Heart,
  ChartNoAxesCombined,
  Cloud,
  Laptop,
} from "lucide-react";

import {
  useSincronizacionMelilla,
  type DatosMelilla,
} from "./SincronizacionMelilla";

import {
  obtenerSimulacros,
  obtenerObjetivos,
  obtenerRepasos,
  obtenerCallesExcluidas,
} from "./gestionDatos";

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#c94b4b";

const panel = {
  background: "#ffffff",
  color: azul,
  border: "1px solid #b4955d",
  borderRadius: 16,
  padding: 22,
};

function esObjeto(
  valor: unknown
): valor is Record<string, any> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function fechaValida(valor: unknown) {
  return (
    typeof valor === "string" &&
    Number.isFinite(Date.parse(valor))
  );
}

function enteroValido(valor: unknown) {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 0
  );
}

function validarDatos(
  valor: unknown
): DatosMelilla {
  if (!esObjeto(valor)) {
    throw new Error("Formato de copia no válido.");
  }

  const simulacros = valor.simulacros;
  const calendario = valor.calendario;
  const repasos = valor.repasos;
  const excluidas = valor.excluidas;

  if (
    !Array.isArray(simulacros) ||
    !Array.isArray(calendario) ||
    !esObjeto(repasos) ||
    !esObjeto(excluidas)
  ) {
    throw new Error(
      "La copia no contiene todos los apartados necesarios."
    );
  }

  const idsSimulacros = new Set<string>();

  for (const examen of simulacros) {
    if (
      !esObjeto(examen) ||
      typeof examen.id !== "string" ||
      !examen.id ||
      idsSimulacros.has(examen.id) ||
      !fechaValida(examen.fecha) ||
      !enteroValido(examen.total) ||
      examen.total === 0 ||
      !enteroValido(examen.aciertos) ||
      !enteroValido(examen.fallos) ||
      !enteroValido(examen.blancas) ||
      examen.aciertos +
        examen.fallos +
        examen.blancas !== examen.total ||
      typeof examen.nota !== "number" ||
      !Number.isFinite(examen.nota) ||
      examen.nota < 0 ||
      examen.nota > 10 ||
      typeof examen.tiempoEmpleado !== "number" ||
      !Number.isFinite(examen.tiempoEmpleado) ||
      examen.tiempoEmpleado < 0 ||
      !Array.isArray(examen.preguntas) ||
      examen.preguntas.length !== examen.total
    ) {
      throw new Error(
        "La copia contiene un simulacro no válido."
      );
    }

    idsSimulacros.add(examen.id);

    for (const pregunta of examen.preguntas) {
      if (
        !esObjeto(pregunta) ||
        typeof pregunta.calle !== "string" ||
        !pregunta.calle.trim() ||
        typeof pregunta.respuesta !== "string" ||
        typeof pregunta.correcta !== "boolean"
      ) {
        throw new Error(
          "La copia contiene una pregunta no válida."
        );
      }
    }
  }

  const idsObjetivos = new Set<string>();

  for (const objetivo of calendario) {
    if (
      !esObjeto(objetivo) ||
      typeof objetivo.id !== "string" ||
      !objetivo.id ||
      idsObjetivos.has(objetivo.id) ||
      typeof objetivo.fecha !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(objetivo.fecha) ||
      !fechaValida(objetivo.fecha) ||
      typeof objetivo.texto !== "string" ||
      !objetivo.texto.trim() ||
      typeof objetivo.completado !== "boolean"
    ) {
      throw new Error(
        "La copia contiene un objetivo no válido."
      );
    }

    idsObjetivos.add(objetivo.id);
  }

  for (const [calle, repaso] of Object.entries(repasos)) {
    if (
      !calle.trim() ||
      !esObjeto(repaso) ||
      !enteroValido(repaso.aciertos) ||
      repaso.aciertos > 3 ||
      !fechaValida(repaso.fecha) ||
      !fechaValida(repaso.ultimoError)
    ) {
      throw new Error(
        "La copia contiene un registro de repaso no válido."
      );
    }
  }

  for (const [calle, fecha] of Object.entries(excluidas)) {
    if (!calle.trim() || !fechaValida(fecha)) {
      throw new Error(
        "La copia contiene una exclusión no válida."
      );
    }
  }

  return {
    simulacros,
    calendario,
    repasos,
    excluidas: excluidas as Record<string, string>,
  };
}

function cantidadDatos(datos: DatosMelilla) {
  return (
    datos.simulacros.length +
    datos.calendario.length +
    Object.keys(datos.repasos).length +
    Object.keys(datos.excluidas).length
  );
}

function descargarArchivo(
  datos: DatosMelilla,
  prefijo = "melilla-copia-seguridad"
) {
  const copia = {
    aplicacion: "Melilla, calle a calle",
    version: 2,
    fecha: new Date().toISOString(),
    datos: {
      simulacros: datos.simulacros,
      calendario: datos.calendario,
      repasos: datos.repasos,
      excluidas: datos.excluidas,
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
    prefijo +
    "-" +
    new Date().toISOString().slice(0, 10) +
    ".json";

  document.body.appendChild(enlace);

  enlace.click();
  enlace.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function Opcion({
  icono,
  titulo,
  descripcion,
  textoBoton,
  accion,
  peligro = false,
  deshabilitado = false,
}: {
  icono: ReactNode;
  titulo: string;
  descripcion: string;
  textoBoton: string;
  accion: () => void;
  peligro?: boolean;
  deshabilitado?: boolean;
}) {
  return (
    <div
      style={{
        border: peligro
          ? "1px solid #e8b5b5"
          : "1px solid #e5e7eb",
        background: peligro
          ? "#fff7f7"
          : "#f8f9fa",
        borderRadius: 13,
        padding: 18,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 16,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: peligro
            ? "#fbe4e4"
            : "#f0e8d9",
          color: peligro ? rojo : dorado,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icono}
      </div>

      <div
        style={{
          flex: "1 1 200px",
          minWidth: 0,
        }}
      >
        <h3
          style={{
            margin: "0 0 7px",
            fontSize: 16,
            color: peligro ? rojo : azul,
          }}
        >
          {titulo}
        </h3>

        <p
          style={{
            fontSize: 13,
            color: "#718096",
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          {descripcion}
        </p>
      </div>

      <button
        type="button"
        onClick={accion}
        disabled={deshabilitado}
        style={{
          background: peligro ? rojo : azul,
          color: "#ffffff",
          border: "none",
          borderRadius: 9,
          padding: "12px 17px",
          fontWeight: 700,
          cursor: deshabilitado
            ? "not-allowed"
            : "pointer",
          opacity: deshabilitado ? 0.5 : 1,
        }}
      >
        {textoBoton}
      </button>
    </div>
  );
}

function Dato({
  icono,
  titulo,
  valor,
}: {
  icono: ReactNode;
  titulo: string;
  valor: number;
}) {
  return (
    <div
      style={{
        background: "#f8f9fa",
        border: "1px solid #e5e7eb",
        borderRadius: 13,
        padding: 18,
        textAlign: "center",
      }}
    >
      <div style={{ color: dorado }}>
        {icono}
      </div>

      <div
        style={{
          fontSize: 29,
          fontWeight: 800,
          color: azul,
          margin: "10px 0 5px",
        }}
      >
        {valor}
      </div>

      <small style={{ color: "#718096" }}>
        {titulo}
      </small>
    </div>
  );
}

export default function ConfiguracionMelilla() {
  const {
    datos,
    guardar,
    estado,
    mensaje: mensajeNube,
  } = useSincronizacionMelilla();

  const archivoRef =
    useRef<HTMLInputElement>(null);

  const ocupadoRef = useRef(false);

  const [mensaje, setMensaje] =
    useState("");

  const [error, setError] =
    useState("");

  const [ocupado, setOcupado] =
    useState(false);

  const bloqueado =
    ocupado ||
    estado !== "sincronizado";

  const resumen = {
    simulacros: datos.simulacros.length,

    objetivos: datos.calendario.length,

    completados: datos.calendario.filter(
      (objetivo) => objetivo.completado
    ).length,

    repasos: Object.keys(datos.repasos).length,

    excluidas: Object.keys(datos.excluidas).length,
  };

  const totalDatos = cantidadDatos(datos);

  function limpiarMensajes() {
    setMensaje("");
    setError("");
  }

  async function guardarCambios(
    nuevosDatos: DatosMelilla,
    mensajeExito: string
  ) {
    if (
      ocupadoRef.current ||
      estado !== "sincronizado"
    ) {
      return false;
    }

    ocupadoRef.current = true;

    setOcupado(true);
    limpiarMensajes();

    try {
      const correcto = await guardar(
        nuevosDatos
      );

      if (!correcto) {
        setError(
          "No se ha podido confirmar el cambio en la nube. " +
          "Actualiza tu progreso antes de volver a intentarlo."
        );

        return false;
      }

      setMensaje(mensajeExito);

      return true;
    } catch {
      setError(
        "No se ha podido completar la operación."
      );

      return false;
    } finally {
      ocupadoRef.current = false;
      setOcupado(false);
    }
  }

  function descargarCopia() {
    if (bloqueado) return;

    limpiarMensajes();

    try {
      descargarArchivo(datos);

      setMensaje(
        "Se ha iniciado la descarga de tu copia de seguridad. " +
        "Comprueba la carpeta de descargas."
      );
    } catch {
      setError(
        "No se ha podido crear la copia de seguridad."
      );
    }
  }

  async function importarCopia(
    evento: ChangeEvent<HTMLInputElement>
  ) {
    const archivo =
      evento.target.files?.[0];

    evento.target.value = "";

    if (
      !archivo ||
      bloqueado ||
      ocupadoRef.current
    ) {
      return;
    }

    limpiarMensajes();

    try {
      if (archivo.size > 20 * 1024 * 1024) {
        throw new Error(
          "El archivo supera el límite de 20 MB."
        );
      }

      const contenido = JSON.parse(
        await archivo.text()
      );

      if (
        !esObjeto(contenido) ||
        contenido.aplicacion !==
          "Melilla, calle a calle" ||
        contenido.version !== 2
      ) {
        throw new Error(
          "Esta copia no corresponde al formato nuevo. " +
          "Conserva el archivo original para recuperarlo posteriormente."
        );
      }

      const restaurados = validarDatos(
        contenido.datos
      );

      const confirmar = window.confirm(
        "¿Quieres restaurar esta copia de seguridad?\n\n" +
        "Simulacros: " +
        restaurados.simulacros.length +
        "\nObjetivos: " +
        restaurados.calendario.length +
        "\nRegistros de repaso: " +
        Object.keys(restaurados.repasos).length +
        "\n\nComprueba que la copia pertenece a tu cuenta. " +
        "Los datos actuales serán sustituidos."
      );

      if (!confirmar) return;

      if (
        window.prompt(
          "Escribe RESTAURAR para confirmar."
        ) !== "RESTAURAR"
      ) {
        return;
      }

      if (totalDatos > 0) {
        descargarArchivo(
          datos,
          "melilla-copia-antes-de-restaurar"
        );
      }

      await guardarCambios(
        {
          ...datos,
          ...restaurados,
        },
        "Tu copia de seguridad se ha restaurado correctamente en tu cuenta personal."
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se ha podido restaurar la copia."
      );
    }
  }

  function leerDatosAntiguos(): DatosMelilla {
    return validarDatos({
      simulacros: obtenerSimulacros(),
      calendario: obtenerObjetivos(),
      repasos: obtenerRepasos(),
      excluidas: obtenerCallesExcluidas(),
    });
  }

  function descargarDatosAntiguos() {
    limpiarMensajes();

    try {
      const antiguos = leerDatosAntiguos();

      if (!cantidadDatos(antiguos)) {
        setMensaje(
          "No se han encontrado datos antiguos en este navegador."
        );

        return;
      }

      descargarArchivo(
        antiguos,
        "melilla-datos-antiguos"
      );

      setMensaje(
        "Se ha iniciado la descarga de tus datos antiguos. " +
        "No se ha eliminado ni modificado ningún dato."
      );
    } catch {
      setError(
        "No se han podido preparar los datos antiguos. " +
        "No borres los datos del navegador."
      );
    }
  }

  async function recuperarDatosAntiguos() {
    if (bloqueado) return;

    limpiarMensajes();

    try {
      if (totalDatos > 0) {
        setError(
          "Tu cuenta ya contiene datos en la nube. " +
          "Para evitar sobrescribirlos, no se permite " +
          "la importación directa de los datos antiguos. " +
          "Puedes descargarlos como copia de seguridad."
        );

        return;
      }

      const antiguos = leerDatosAntiguos();

      if (!cantidadDatos(antiguos)) {
        setMensaje(
          "No se han encontrado datos antiguos en este navegador."
        );

        return;
      }

      const confirmar = window.confirm(
        "Se han encontrado datos antiguos en este navegador:\n\n" +
        "Simulacros: " +
        antiguos.simulacros.length +
        "\nObjetivos: " +
        antiguos.calendario.length +
        "\nRegistros de repaso: " +
        Object.keys(antiguos.repasos).length +
        "\n\nEstos datos no estaban asociados a una cuenta. " +
        "Continúa únicamente si sabes que te pertenecen.\n\n" +
        "¿Quieres importarlos a tu cuenta actual?"
      );

      if (!confirmar) return;

      if (
        window.prompt(
          "Escribe MIS DATOS para confirmar que los datos antiguos te pertenecen."
        ) !== "MIS DATOS"
      ) {
        return;
      }

      descargarArchivo(
        antiguos,
        "melilla-copia-antes-de-migrar"
      );

      await guardarCambios(
        {
          ...datos,
          ...antiguos,
        },
        "Tus datos antiguos se han importado a tu cuenta. " +
        "Los originales del navegador se han conservado."
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se han podido recuperar los datos antiguos."
      );
    }
  }

  async function reiniciarRepasos() {
    if (bloqueado) return;

    const confirmar = window.confirm(
      "¿Quieres reiniciar todos tus repasos?\n\n" +
      "Las calles falladas volverán a estar pendientes. " +
      "Tus simulacros, notas y objetivos se conservarán."
    );

    if (!confirmar) return;

    await guardarCambios(
      {
        ...datos,
        repasos: {},
        excluidas: {},
      },
      "Tus repasos se han reiniciado correctamente."
    );
  }

  async function reiniciarProgreso() {
    if (bloqueado) return;

    const confirmar = window.confirm(
      "¿Quieres reiniciar tu progreso?\n\n" +
      "Se eliminarán tus simulacros, notas, " +
      "estadísticas y repasos de tu cuenta personal.\n\n" +
      "Tus objetivos del calendario se conservarán."
    );

    if (!confirmar) return;

    if (
      window.prompt(
        "Escribe REINICIAR para confirmar."
      ) !== "REINICIAR"
    ) {
      return;
    }

    try {
      descargarArchivo(
        datos,
        "melilla-copia-antes-de-reiniciar"
      );

      await guardarCambios(
        {
          ...datos,
          simulacros: [],
          repasos: {},
          excluidas: {},
        },
        "Tu progreso se ha reiniciado. " +
        "Los objetivos del calendario se han conservado."
      );
    } catch {
      setError(
        "No se ha podido preparar la copia previa. " +
        "No se ha iniciado el reinicio."
      );
    }
  }

  async function restablecerPlataforma() {
    if (bloqueado || !totalDatos) return;

    const confirmar = window.confirm(
      "ATENCIÓN\n\n" +
      "Vas a eliminar todos los datos de estudio " +
      "de tu cuenta personal.\n\n" +
      "Se eliminarán los simulacros, objetivos, " +
      "estadísticas, repasos y exclusiones.\n\n" +
      "Tu cuenta, los mapas y las actividades " +
      "de la plataforma se conservarán."
    );

    if (!confirmar) return;

    if (
      window.prompt(
        "Escribe BORRAR TODO para confirmar."
      ) !== "BORRAR TODO"
    ) {
      return;
    }

    try {
      descargarArchivo(
        datos,
        "melilla-copia-antes-de-borrar"
      );

      await guardarCambios(
        {
          ...datos,
          simulacros: [],
          calendario: [],
          repasos: {},
          excluidas: {},
        },
        "Los datos de estudio de tu cuenta se han eliminado. " +
        "Puedes comenzar desde cero."
      );
    } catch {
      setError(
        "No se ha podido preparar la copia previa. " +
        "No se ha iniciado la eliminación."
      );
    }
  }

  return (
    <div
      style={{
        display: "grid",
        gap: 22,
      }}
    >
      <div>
        <h2>Mi configuración</h2>

        <p>
          Gestiona tus datos, protege tus avances
          y personaliza tu experiencia de estudio.
        </p>
      </div>

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 16,
          border: "1px solid " + dorado,
          padding: 30,
          textAlign: "center",
        }}
      >
        <Settings
          size={45}
          color="#e5c997"
        />

        <h2 style={{ color: "#e5c997" }}>
          Tu espacio, tus datos
        </h2>

        <p>
          Tú decides cómo gestionar
          tu progreso y tus resultados.
        </p>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: 17,
          borderRadius: 12,
          background:
            estado === "error"
              ? "#fff1f1"
              : "#fcf7ed",
          border: "1px solid " + dorado,
          color:
            estado === "error"
              ? rojo
              : azul,
        }}
      >
        <Cloud size={28} />

        <div>
          <strong>
            {estado === "sincronizado"
              ? "Cuenta personal sincronizada"
              : "Estado de la sincronización"}
          </strong>

          <p
            style={{
              fontSize: 13,
              margin: "6px 0 0",
            }}
          >
            {estado === "sincronizado"
              ? "Tus datos están conectados a tu cuenta personal."
              : mensajeNube}
          </p>
        </div>
      </div>

      {mensaje && (
        <div
          role="status"
          style={{
            background: "#edf9f0",
            border: "1px solid #a9d8b7",
            borderRadius: 12,
            color: verde,
            padding: 16,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2
            size={24}
            style={{ flexShrink: 0 }}
          />

          {mensaje}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            background: "#fff1f1",
            border: "1px solid #e8b5b5",
            borderRadius: 12,
            color: rojo,
            padding: 16,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <AlertTriangle
            size={24}
            style={{ flexShrink: 0 }}
          />

          {error}
        </div>
      )}

      {ocupado && (
        <p style={{ color: dorado }}>
          Guardando cambios en tu cuenta...
        </p>
      )}

      <div style={panel}>
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Database color={dorado} />
          Mis datos guardados
        </h2>

        <p style={{ color: "#718096" }}>
          Resumen de la información de tu cuenta
          personal de Melilla, calle a calle.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(125px, 1fr))",
            gap: 12,
          }}
        >
          <Dato
            icono={<ClipboardList size={26} />}
            titulo="Simulacros"
            valor={resumen.simulacros}
          />

          <Dato
            icono={<CalendarDays size={26} />}
            titulo="Objetivos"
            valor={resumen.objetivos}
          />

          <Dato
            icono={<CheckCircle2 size={26} />}
            titulo="Objetivos completados"
            valor={resumen.completados}
          />

          <Dato
            icono={<MapPin size={26} />}
            titulo="Calles con repaso registrado"
            valor={resumen.repasos}
          />

          <Dato
            icono={<MapPin size={26} />}
            titulo="Exclusiones registradas"
            valor={resumen.excluidas}
          />
        </div>
      </div>

      <div style={panel}>
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <ShieldCheck color={dorado} />
          Copias de seguridad
        </h2>

        <p
          style={{
            color: "#718096",
            lineHeight: 1.6,
          }}
        >
          Aunque tus datos estén guardados en la nube,
          puedes descargar una copia personal para
          conservarla en tu ordenador.
        </p>

        <div
          style={{
            display: "grid",
            gap: 14,
          }}
        >
          <Opcion
            icono={<Download size={25} />}
            titulo="Descargar copia de seguridad"
            descripcion="Guarda tus simulacros, objetivos, repasos y exclusiones en un archivo JSON."
            textoBoton="Descargar"
            accion={descargarCopia}
            deshabilitado={bloqueado}
          />

          <Opcion
            icono={<Upload size={25} />}
            titulo="Restaurar copia de seguridad"
            descripcion="Recupera una copia del nuevo formato. Los datos actuales serán sustituidos después de confirmar."
            textoBoton="Seleccionar archivo"
            accion={() =>
              archivoRef.current?.click()
            }
            deshabilitado={bloqueado}
          />

          <input
            ref={archivoRef}
            type="file"
            accept=".json,application/json"
            onChange={importarCopia}
            style={{ display: "none" }}
          />
        </div>

        <div
          style={{
            marginTop: 18,
            background: "#fcf7ed",
            border: "1px solid #e6d6b7",
            borderRadius: 10,
            padding: 15,
            fontSize: 13,
            color: azul,
            lineHeight: 1.6,
          }}
        >
          <strong>Consejo:</strong>{" "}
          guarda una copia de seguridad
          periódicamente y consérvala en un
          lugar privado y seguro.

          Comprueba que el archivo se ha descargado
          correctamente antes de eliminar información.
        </div>
      </div>

      <div style={panel}>
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Laptop color={dorado} />
          Recuperar mis datos anteriores
        </h2>

        <p
          style={{
            color: "#718096",
            lineHeight: 1.7,
          }}
        >
          Si utilizabas la plataforma antes de activar
          las cuentas personales, es posible que tus
          datos sigan guardados en este navegador.
        </p>

        <div
          style={{
            display: "grid",
            gap: 14,
          }}
        >
          <Opcion
            icono={<Download size={25} />}
            titulo="Descargar datos antiguos"
            descripcion="Conserva una copia de los datos anteriores que todavía existan en este navegador."
            textoBoton="Descargar datos"
            accion={descargarDatosAntiguos}
            deshabilitado={ocupado}
          />

          <Opcion
            icono={<Cloud size={25} />}
            titulo="Importar datos antiguos a mi cuenta"
            descripcion="Recupera tus avances anteriores si tu cuenta en la nube todavía está vacía."
            textoBoton="Recuperar datos"
            accion={() =>
              void recuperarDatosAntiguos()
            }
            deshabilitado={
              bloqueado ||
              totalDatos > 0
            }
          />
        </div>

        <div
          style={{
            background: "#fcf7ed",
            border: "1px solid #e6d6b7",
            borderRadius: 10,
            padding: 15,
            marginTop: 18,
            fontSize: 13,
            lineHeight: 1.7,
          }}
        >
          <strong>Importante:</strong>{" "}
          los datos antiguos no estaban asociados
          a ninguna cuenta.

          Importa únicamente los datos que te
          pertenezcan.

          Los originales no se eliminarán del navegador.
          Si compartes el ordenador, recuerda que
          esos datos antiguos podrían seguir siendo
          accesibles desde ese dispositivo.
        </div>
      </div>

      <div style={panel}>
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <RotateCcw color={dorado} />
          Gestionar mi aprendizaje
        </h2>

        <div
          style={{
            display: "grid",
            gap: 14,
          }}
        >
          <Opcion
            icono={<RotateCcw size={25} />}
            titulo="Reiniciar repasos"
            descripcion="Las calles falladas volverán a estar pendientes. Se conservarán tus simulacros, notas y objetivos."
            textoBoton="Reiniciar repasos"
            accion={() =>
              void reiniciarRepasos()
            }
            deshabilitado={bloqueado}
          />

          <Opcion
            icono={
              <ChartNoAxesCombined size={25} />
            }
            titulo="Reiniciar progreso"
            descripcion="Elimina tus simulacros, calificaciones, historial y repasos. Conserva los objetivos de tu calendario."
            textoBoton="Reiniciar progreso"
            peligro
            accion={() =>
              void reiniciarProgreso()
            }
            deshabilitado={bloqueado}
          />
        </div>
      </div>

      <div
        style={{
          ...panel,
          border: "1px solid " + rojo,
        }}
      >
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: rojo,
          }}
        >
          <AlertTriangle color={rojo} />
          Zona de seguridad
        </h2>

        <p
          style={{
            color: "#718096",
            lineHeight: 1.7,
          }}
        >
          Estas acciones eliminan información
          de tu cuenta personal y afectan a
          todos tus dispositivos.

          Descarga y comprueba una copia de
          seguridad antes de continuar.
        </p>

        <Opcion
          icono={<Trash2 size={25} />}
          titulo="Restablecer plataforma"
          descripcion="Elimina tus simulacros, objetivos, estadísticas, repasos y exclusiones. Tu cuenta, los mapas, los juegos y el diseño permanecerán intactos."
          textoBoton="Borrar todos los datos"
          peligro
          accion={() =>
            void restablecerPlataforma()
          }
          deshabilitado={
            bloqueado ||
            totalDatos === 0
          }
        />

        <div
          style={{
            background: "#fff1f1",
            color: rojo,
            borderRadius: 10,
            padding: 15,
            marginTop: 18,
            fontSize: 13,
            lineHeight: 1.6,
          }}
        >
          <strong>Protección adicional:</strong>{" "}
          para eliminar todos los datos tendrás
          que confirmar la operación y escribir
          BORRAR TODO.

          También se iniciará la descarga de
          una copia previa a la eliminación.
        </div>
      </div>

      <div style={panel}>
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <ShieldCheck color={dorado} />
          Privacidad y almacenamiento
        </h2>

        <p
          style={{
            lineHeight: 1.7,
            color: "#718096",
          }}
        >
          Los nuevos datos de estudio se guardan
          en la base de datos de tu cuenta personal
          cuando se confirma la sincronización.
        </p>

        <p
          style={{
            lineHeight: 1.7,
            color: "#718096",
          }}
        >
          Puedes acceder desde diferentes dispositivos
          utilizando la misma cuenta.

          Si utilizas varios dispositivos, actualiza
          tu progreso antes de realizar nuevos cambios.
        </p>

        <div
          style={{
            background: "#fcf7ed",
            borderRadius: 10,
            padding: 15,
            color: azul,
            fontSize: 13,
            lineHeight: 1.7,
          }}
        >
          <strong>Tu cuenta personal</strong>

          <p>
            Acceso autorizado, progreso individual
            y almacenamiento online.
          </p>

          Las acciones de esta sección afectan
          únicamente a los datos de estudio de
          Melilla, calle a calle de tu cuenta.

          No eliminan tu cuenta ni los resultados
          de El rincón de Lucía.
        </div>
      </div>

      <div
        style={{
          background: azul,
          border: "1px solid " + dorado,
          color: "#e5c997",
          borderRadius: 16,
          padding: 28,
          textAlign: "center",
        }}
      >
        <Heart
          size={30}
          color="#e5c997"
        />

        <h3>
          Siempre a tu lado, en cada paso.
        </h3>

        <p style={{ lineHeight: 1.7 }}>
          No importa cuántas veces tengas
          que empezar de nuevo.

          Lo importante es que nunca
          dejes de avanzar.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 24,
            marginBottom: 0,
          }}
        >
          Carol Glez.
        </p>
      </div>
    </div>
  );
}
