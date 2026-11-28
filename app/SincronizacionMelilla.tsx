
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

import { obtenerSupabase } from "./AccesoPrivado";

export type DatosMelilla = {
  simulacros: any[];
  calendario: any[];
  repasos: Record<string, any>;
  excluidas: Record<string, string>;
  revision?: string;
};

type Estado =
  | "cargando"
  | "sincronizado"
  | "guardando"
  | "error";

type FilaProgreso = {
  simulacros: any[];
  calendario: any[];
  repasos: Record<string, any>;
  calles_excluidas: Record<string, string>;
  updated_at: string;
};

type ContextoSincronizacion = {
  datos: DatosMelilla;
  estado: Estado;
  mensaje: string;
  guardar: (datos: DatosMelilla) => Promise<boolean>;
  recargar: () => Promise<void>;
};

const Contexto =
  createContext<ContextoSincronizacion | null>(null);

const azul = "#142b40";
const dorado = "#b4955d";
const rojo = "#c94b4b";

function datosVacios(): DatosMelilla {
  return {
    simulacros: [],
    calendario: [],
    repasos: {},
    excluidas: {},
    revision: "",
  };
}

function esObjeto(
  valor: unknown
): valor is Record<string, any> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function esFilaProgreso(
  valor: unknown
): valor is FilaProgreso {
  return (
    esObjeto(valor) &&
    Array.isArray(valor.simulacros) &&
    Array.isArray(valor.calendario) &&
    esObjeto(valor.repasos) &&
    esObjeto(valor.calles_excluidas) &&
    Object.values(valor.calles_excluidas).every(
      (fecha) => typeof fecha === "string"
    ) &&
    typeof valor.updated_at === "string" &&
    Number.isFinite(Date.parse(valor.updated_at))
  );
}

function obtenerVersion(valor: unknown): string {
  if (
    !esObjeto(valor) ||
    typeof valor.updated_at !== "string" ||
    !Number.isFinite(Date.parse(valor.updated_at))
  ) {
    throw new Error(
      "No se ha podido confirmar la versión guardada."
    );
  }

  return valor.updated_at;
}

function mensajeError(
  error: unknown,
  defecto: string
) {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return defecto;
}

export function useSincronizacionMelilla() {
  const contexto = useContext(Contexto);

  if (!contexto) {
    throw new Error(
      "La sincronización todavía no está disponible."
    );
  }

  return contexto;
}

export default function SincronizacionMelilla({
  children,
}: {
  children: ReactNode;
}) {
  const [datos, setDatos] =
    useState<DatosMelilla>(datosVacios);

  const [estado, setEstado] =
    useState<Estado>("cargando");

  const [mensaje, setMensaje] = useState(
    "Conectando con tu espacio personal..."
  );

  const [cargado, setCargado] =
    useState(false);

  const datosRef =
    useRef<DatosMelilla>(datosVacios());

  const usuarioRef = useRef("");

  const versionRef =
    useRef<string | null>(null);

  const cargadoRef = useRef(false);

  const ocupadoRef = useRef(false);

  const generacionRef = useRef(0);

  const necesitaRecargarRef = useRef(false);

  const montadoRef = useRef(false);

  const estadoRef =
    useRef<Estado>("cargando");

  const cambiarEstado = useCallback(
    (nuevoEstado: Estado, texto: string) => {
      estadoRef.current = nuevoEstado;

      if (montadoRef.current) {
        setEstado(nuevoEstado);
        setMensaje(texto);
      }
    },
    []
  );

  const actualizarDatos = useCallback(
    (nuevosDatos: DatosMelilla) => {
      datosRef.current = nuevosDatos;

      if (montadoRef.current) {
        setDatos(nuevosDatos);
      }
    },
    []
  );

  const limpiarSesion = useCallback(() => {
    generacionRef.current++;

    usuarioRef.current = "";
    versionRef.current = null;

    cargadoRef.current = false;
    ocupadoRef.current = false;
    necesitaRecargarRef.current = false;

    actualizarDatos(datosVacios());

    if (montadoRef.current) {
      setCargado(false);
    }
  }, [actualizarDatos]);

  const recargar = useCallback(async () => {
    if (
      ocupadoRef.current ||
      !montadoRef.current
    ) {
      return;
    }

    ocupadoRef.current = true;

    const generacion =
      ++generacionRef.current;

    cambiarEstado(
      "cargando",
      "Cargando tu progreso personal..."
    );

    function sigueActivo() {
      return (
        montadoRef.current &&
        generacion === generacionRef.current
      );
    }

    try {
      const supabase = obtenerSupabase();

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (!sigueActivo()) return;

      if (errorUsuario || !user) {
        throw new Error(
          "No se ha podido verificar tu cuenta. " +
          "Comprueba tu conexión."
        );
      }

      if (
        usuarioRef.current &&
        usuarioRef.current !== user.id
      ) {
        actualizarDatos(datosVacios());

        cargadoRef.current = false;
        versionRef.current = null;

        setCargado(false);
      }

      usuarioRef.current = user.id;

      const {
        data: autorizado,
        error: errorAcceso,
      } = await supabase.rpc(
        "tiene_acceso",
        {
          plataforma: "callejero",
        }
      );

      if (!sigueActivo()) return;

      if (errorAcceso) {
        throw errorAcceso;
      }

      if (autorizado !== true) {
        limpiarSesion();

        cambiarEstado(
          "error",
          "Tu cuenta no tiene acceso autorizado."
        );

        return;
      }

      const resultado = await supabase
        .from("progreso_callejero")
        .select("simulacros,calendario,repasos,calles_excluidas,updated_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!sigueActivo()) return;

      if (resultado.error) {
        throw resultado.error;
      }

      const fila: unknown = resultado.data;

      if (fila !== null) {
        if (!esFilaProgreso(fila)) {
          throw new Error(
            "Los datos guardados tienen un formato inesperado. " +
            "No se modificarán."
          );
        }

        versionRef.current = fila.updated_at;

        actualizarDatos({
          simulacros: fila.simulacros,
          calendario: fila.calendario,
          repasos: fila.repasos,
          excluidas: fila.calles_excluidas,
          revision: fila.updated_at,
        });
      } else {
        versionRef.current = null;

        actualizarDatos(datosVacios());
      }

      cargadoRef.current = true;
      necesitaRecargarRef.current = false;

      setCargado(true);

      cambiarEstado(
        "sincronizado",
        "Tu progreso está conectado a la nube."
      );
    } catch (error) {
      if (!sigueActivo()) return;

      necesitaRecargarRef.current = true;

      cambiarEstado(
        "error",
        mensajeError(
          error,
          "No se ha podido cargar tu progreso."
        )
      );
    } finally {
      if (
        generacion === generacionRef.current
      ) {
        ocupadoRef.current = false;
      }
    }
  }, [
    actualizarDatos,
    cambiarEstado,
    limpiarSesion,
  ]);

  const guardar = useCallback(
    async (
      nuevosDatos: DatosMelilla
    ): Promise<boolean> => {
      if (
        !montadoRef.current ||
        !cargadoRef.current ||
        !usuarioRef.current ||
        ocupadoRef.current
      ) {
        return false;
      }

      if (necesitaRecargarRef.current) {
        cambiarEstado(
          "error",
          "Actualiza tu progreso antes de volver a guardar."
        );

        return false;
      }

      if (
        nuevosDatos.revision !==
        datosRef.current.revision
      ) {
        necesitaRecargarRef.current = true;

        cambiarEstado(
          "error",
          "Los datos han cambiado desde que comenzaste esta operación. " +
          "Actualiza tu progreso antes de continuar."
        );

        return false;
      }

      ocupadoRef.current = true;

      const usuarioId =
        usuarioRef.current;

      const generacion =
        generacionRef.current;

      const versionAnterior =
        versionRef.current;

      cambiarEstado(
        "guardando",
        "Guardando tu progreso..."
      );

      function sigueActivo() {
        return (
          montadoRef.current &&
          generacion === generacionRef.current &&
          usuarioId === usuarioRef.current
        );
      }

      try {
        const supabase = obtenerSupabase();

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (!sigueActivo()) return false;

        if (
          errorUsuario ||
          !user ||
          user.id !== usuarioId
        ) {
          throw new Error(
            "No se ha podido verificar tu sesión."
          );
        }

        const {
          data: autorizado,
          error: errorAcceso,
        } = await supabase.rpc(
          "tiene_acceso",
          {
            plataforma: "callejero",
          }
        );

        if (!sigueActivo()) return false;

        if (errorAcceso) {
          throw errorAcceso;
        }

        if (autorizado !== true) {
          limpiarSesion();

          cambiarEstado(
            "error",
            "Tu cuenta ya no tiene acceso autorizado."
          );

          return false;
        }

        const anterior = versionAnterior
          ? Date.parse(versionAnterior)
          : 0;

        const fecha = new Date(
          Math.max(
            Date.now(),
            Number.isFinite(anterior)
              ? anterior + 1
              : 0
          )
        ).toISOString();

        const contenido = {
          simulacros: nuevosDatos.simulacros,
          calendario: nuevosDatos.calendario,
          repasos: nuevosDatos.repasos,
          calles_excluidas: nuevosDatos.excluidas,
          updated_at: fecha,
        };

        let nuevaVersion: string;

        if (versionAnterior === null) {
          const resultado = await supabase
            .from("progreso_callejero")
            .insert({
              user_id: usuarioId,
              ...contenido,
            })
            .select("updated_at")
            .single();

          if (!sigueActivo()) return false;

          if (resultado.error) {
            if (resultado.error.code === "23505") {
              throw new Error(
                "Existe progreso guardado en otro dispositivo. " +
                "Actualiza tus datos antes de continuar."
              );
            }

            throw resultado.error;
          }

          nuevaVersion = obtenerVersion(
            resultado.data
          );
        } else {
          const resultado = await supabase
            .from("progreso_callejero")
            .update(contenido)
            .eq("user_id", usuarioId)
            .eq("updated_at", versionAnterior)
            .select("updated_at")
            .maybeSingle();

          if (!sigueActivo()) return false;

          if (resultado.error) {
            throw resultado.error;
          }

          if (resultado.data === null) {
            throw new Error(
              "Tu progreso ha cambiado en otro dispositivo. " +
              "No se han sobrescrito los datos. " +
              "Actualiza tu progreso antes de continuar."
            );
          }

          nuevaVersion = obtenerVersion(
            resultado.data
          );
        }

        if (!sigueActivo()) return false;

        versionRef.current = nuevaVersion;

        actualizarDatos({
          ...nuevosDatos,
          revision: nuevaVersion,
        });

        necesitaRecargarRef.current = false;

        cambiarEstado(
          "sincronizado",
          "Progreso guardado en la nube."
        );

        window.dispatchEvent(
          new Event("melilla-datos-actualizados")
        );

        return true;
      } catch (error) {
        if (!sigueActivo()) return false;

        necesitaRecargarRef.current = true;

        cambiarEstado(
          "error",
          mensajeError(
            error,
            "No se ha podido confirmar el guardado. " +
            "Comprueba tu conexión y actualiza tu progreso."
          )
        );

        return false;
      } finally {
        if (
          generacion === generacionRef.current
        ) {
          ocupadoRef.current = false;
        }
      }
    },
    [
      actualizarDatos,
      cambiarEstado,
      limpiarSesion,
    ]
  );

  useEffect(() => {
    montadoRef.current = true;

    const supabase = obtenerSupabase();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, session) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            session &&
            usuarioRef.current &&
            session.user.id !== usuarioRef.current
          )
        ) {
          limpiarSesion();

          cambiarEstado(
            "error",
            "La sesión ha cambiado. Vuelve a iniciar sesión."
          );
        }
      }
    );

    void recargar();

    return () => {
      montadoRef.current = false;

      generacionRef.current++;

      ocupadoRef.current = false;
      cargadoRef.current = false;

      subscription.unsubscribe();
    };
  }, [
    recargar,
    limpiarSesion,
    cambiarEstado,
  ]);

  useEffect(() => {
    function sinConexion() {
      if (estadoRef.current === "guardando") {
        return;
      }

      necesitaRecargarRef.current = true;

      cambiarEstado(
        "error",
        "Sin conexión a Internet. " +
        "Tus datos cargados siguen disponibles, " +
        "pero no se pueden guardar cambios."
      );
    }

    function conConexion() {
      if (estadoRef.current === "guardando") {
        return;
      }

      necesitaRecargarRef.current = true;

      cambiarEstado(
        "error",
        "Conexión recuperada. Pulsa Actualizar progreso."
      );
    }

    window.addEventListener(
      "offline",
      sinConexion
    );

    window.addEventListener(
      "online",
      conConexion
    );

    return () => {
      window.removeEventListener(
        "offline",
        sinConexion
      );

      window.removeEventListener(
        "online",
        conConexion
      );
    };
  }, [cambiarEstado]);

  if (!cargado && estado === "cargando") {
    return (
      <div
        style={{
          minHeight: "65vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: 25,
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid " + dorado,
            borderRadius: 20,
            padding: 35,
            textAlign: "center",
            color: azul,
            maxWidth: 450,
          }}
        >
          <div style={{ fontSize: 45 }}>
            ☁️
          </div>

          <h2>Tu espacio personal</h2>

          <p>{mensaje}</p>

          <p
            style={{
              color: "#718096",
              fontSize: 13,
            }}
          >
            Preparando tus datos de estudio.
          </p>
        </div>
      </div>
    );
  }

  if (!cargado) {
    return (
      <div
        style={{
          padding: 30,
          maxWidth: 600,
          margin: "30px auto",
          textAlign: "center",
          color: azul,
          background: "#ffffff",
          border: "1px solid " + dorado,
          borderRadius: 15,
        }}
      >
        <div style={{ fontSize: 40 }}>
          ⚠️
        </div>

        <h2>
          No se ha podido cargar tu progreso
        </h2>

        <p>{mensaje}</p>

        <p
          style={{
            color: "#718096",
            fontSize: 13,
          }}
        >
          Comprueba tu conexión antes
          de volver a intentarlo.
        </p>

        <button
          type="button"
          onClick={() => void recargar()}
          style={{
            background: azul,
            color: "#ffffff",
            padding: "12px 20px",
            border: "1px solid " + dorado,
            borderRadius: 10,
            cursor: "pointer",
          }}
        >
          Volver a intentar
        </button>
      </div>
    );
  }

  const ocupado =
    estado === "guardando" ||
    estado === "cargando";

  return (
    <Contexto.Provider
      value={{
        datos,
        estado,
        mensaje,
        guardar,
        recargar,
      }}
    >
      <div
        role="status"
        style={{
          background:
            estado === "error"
              ? "#fff1f1"
              : "#f8f5ed",

          borderBottom:
            "1px solid " +
            (
              estado === "error"
                ? rojo
                : dorado
            ),

          color:
            estado === "error"
              ? rojo
              : azul,

          padding: "10px 20px",
          fontSize: 12,
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            {estado === "guardando"
              ? "⏳ "
              : estado === "cargando"
              ? "⏳ "
              : estado === "error"
              ? "⚠️ "
              : "☁️ "}

            <strong>{mensaje}</strong>
          </div>

          <button
            type="button"
            onClick={() => void recargar()}
            disabled={ocupado}
            style={{
              background: "#ffffff",
              color: azul,
              border: "1px solid " + dorado,
              borderRadius: 7,
              padding: "6px 12px",
              fontSize: 11,
              fontWeight: 700,
              opacity: ocupado ? 0.5 : 1,
              cursor: ocupado
                ? "not-allowed"
                : "pointer",
            }}
          >
            {estado === "cargando"
              ? "Actualizando..."
              : estado === "guardando"
              ? "Guardando..."
              : "Actualizar progreso"}
          </button>
        </div>
      </div>

      {children}
    </Contexto.Provider>
  );
}
