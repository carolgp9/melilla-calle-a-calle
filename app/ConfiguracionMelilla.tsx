
"use client";

import { useEffect, useRef, useState } from "react";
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
} from "lucide-react";

import {
  obtenerSimulacros,
  obtenerObjetivos,
  obtenerRepasos,
  obtenerCallesExcluidas,
  descargarCopiaSeguridad,
  restaurarCopiaSeguridad,
  reiniciarRepasos,
  reiniciarProgreso,
  restablecerPlataforma,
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

type Resumen = {
  simulacros: number;
  objetivos: number;
  completados: number;
  repasos: number;
  excluidas: number;
};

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
  const archivoRef =
    useRef<HTMLInputElement>(null);

  const [resumen, setResumen] =
    useState<Resumen>({
      simulacros: 0,
      objetivos: 0,
      completados: 0,
      repasos: 0,
      excluidas: 0,
    });

  const [mensaje, setMensaje] =
    useState("");

  const [error, setError] =
    useState("");

  const [ocupado, setOcupado] =
    useState(false);

  const [cargando, setCargando] =
    useState(true);

  function actualizarResumen() {
    try {
      const simulacros =
        obtenerSimulacros();

      const objetivos =
        obtenerObjetivos();

      const repasos =
        obtenerRepasos();

      const excluidas =
        obtenerCallesExcluidas();

      setResumen({
        simulacros: simulacros.length,
        objetivos: objetivos.length,
        completados: objetivos.filter(
          (objetivo) => objetivo.completado
        ).length,
        repasos: Object.keys(repasos).length,
        excluidas: Object.keys(excluidas).length,
      });
    } catch {
      setError(
        "No se han podido consultar los datos guardados."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    actualizarResumen();

    window.addEventListener(
      "melilla-datos-actualizados",
      actualizarResumen
    );

    window.addEventListener(
      "storage",
      actualizarResumen
    );

    return () => {
      window.removeEventListener(
        "melilla-datos-actualizados",
        actualizarResumen
      );

      window.removeEventListener(
        "storage",
        actualizarResumen
      );
    };
  }, []);

  function ejecutarAccion(
    accion: () => boolean,
    mensajeExito: string
  ) {
    setMensaje("");
    setError("");

    try {
      const resultado = accion();

      if (resultado) {
        actualizarResumen();
        setMensaje(mensajeExito);
      }
    } catch {
      setError(
        "No se ha podido completar la operación. Revisa los datos antes de volver a intentarlo."
      );
    }
  }

  function descargarCopia() {
    setMensaje("");
    setError("");

    try {
      descargarCopiaSeguridad();

      setMensaje(
        "Se ha iniciado la descarga de tu copia de seguridad. Comprueba la carpeta de descargas."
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

    if (!archivo) return;

    setMensaje("");
    setError("");
    setOcupado(true);

    try {
      const restaurado =
        await restaurarCopiaSeguridad(
          archivo
        );

      if (restaurado) {
        actualizarResumen();

        setMensaje(
          "Tus datos de estudio se han restaurado correctamente."
        );
      }
    } catch {
      setError(
        "No se ha podido restaurar la copia de seguridad."
      );
    } finally {
      setOcupado(false);

      if (archivoRef.current) {
        archivoRef.current.value = "";
      }
    }
  }

  const totalDatos =
    resumen.simulacros +
    resumen.objetivos +
    resumen.repasos +
    resumen.excluidas;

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
          Resumen de la información almacenada
          en este navegador.
        </p>

        {cargando ? (
          <p>Consultando tus datos...</p>
        ) : (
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
        )}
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
          Guarda tus avances antes de cambiar
          de dispositivo, borrar datos o
          restablecer la plataforma.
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
            descripcion="Guarda tus simulacros, objetivos, repasos y resultados en un archivo JSON."
            textoBoton="Descargar"
            accion={descargarCopia}
            deshabilitado={ocupado || cargando}
          />

          <Opcion
            icono={<Upload size={25} />}
            titulo="Restaurar copia de seguridad"
            descripcion="Recupera una copia anterior. Los datos actuales serán sustituidos por los de la copia."
            textoBoton={
              ocupado
                ? "Restaurando..."
                : "Seleccionar archivo"
            }
            accion={() =>
              archivoRef.current?.click()
            }
            deshabilitado={ocupado || cargando}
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
              ejecutarAccion(
                reiniciarRepasos,
                "Los repasos se han reiniciado correctamente."
              )
            }
            deshabilitado={ocupado || cargando}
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
              ejecutarAccion(
                reiniciarProgreso,
                "Tu progreso se ha reiniciado. Los objetivos del calendario se han conservado."
              )
            }
            deshabilitado={ocupado || cargando}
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
          de forma permanente. Te recomendamos
          descargar una copia de seguridad
          antes de continuar.
        </p>

        <Opcion
          icono={<Trash2 size={25} />}
          titulo="Restablecer plataforma"
          descripcion="Elimina todos tus simulacros, objetivos, estadísticas, repasos y exclusiones. Los mapas, juegos y el diseño permanecerán intactos."
          textoBoton="Borrar todos los datos"
          peligro
          accion={() =>
            ejecutarAccion(
              restablecerPlataforma,
              "Todos los datos de estudio se han eliminado. Puedes comenzar desde cero."
            )
          }
          deshabilitado={
            ocupado ||
            cargando ||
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
          Actualmente tus datos de estudio
          se guardan en este navegador.
          Si cambias de ordenador o eliminas
          los datos del navegador, podrías
          perder tu progreso.
        </p>

        <p
          style={{
            lineHeight: 1.7,
            color: "#718096",
          }}
        >
          Utiliza las copias de seguridad
          para conservar tus resultados
          y recuperarlos cuando lo necesites.
        </p>

        <div
          style={{
            background: "#fcf7ed",
            borderRadius: 10,
            padding: 15,
            color: azul,
            fontSize: 13,
          }}
        >
          Próximamente: cuenta personal,
          acceso autorizado y sincronización
          de tus avances entre dispositivos.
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
