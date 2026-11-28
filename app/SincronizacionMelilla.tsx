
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
};

type Estado =
  | "cargando"
  | "sincronizado"
  | "guardando"
  | "error";

type ContextoSincronizacion = {
  datos: DatosMelilla;
  estado: Estado;
  mensaje: string;
  guardar: (datos: DatosMelilla) => Promise<boolean>;
  recargar: () => Promise<void>;
};

const Contexto = createContext<ContextoSincronizacion | null>(
  null
);

function datosVacios(): DatosMelilla {
  return {
    simulacros: [],
    calendario: [],
    repasos: {},
    excluidas: {},
  };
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

  const usuarioRef = useRef("");
  const versionRef = useRef<string | null>(null);
  const cargadoRef = useRef(false);
  const ocupadoRef = useRef(false);
  const generacionRef = useRef(0);

  const recargar = useCallback(async () => {
    if (ocupadoRef.current) return;

    ocupadoRef.current = true;

    const generacion = ++generacionRef.current;

    cargadoRef.current = false;

    setEstado("cargando");
    setMensaje("Cargando tu progreso personal...");

    try {
      const supabase = obtenerSupabase();

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        throw new Error(
          "No se ha podido verificar tu cuenta."
        );
      }

      if (generacion !== generacionRef.current) return;

      if (usuarioRef.current !== user.id) {
        setDatos(datosVacios());
        versionRef.current = null;
      }

      usuarioRef.current = user.id;

      const {
        data: autorizado,
        error: errorAcceso,
      } = await supabase.rpc("tiene_acceso", {
        plataforma: "callejero",
      });

      if (errorAcceso || autorizado !== true) {
        throw new Error(
          "Tu cuenta no tiene acceso autorizado."
        );
      }

      const { data, error } = await supabase
        .from("progreso_callejero")
        .select(
          "simulacros,calendario,repasos,calles_excluidas,updated_at"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (generacion !== generacionRef.current) return;

      if (data) {
        setDatos({
          simulacros: data.simulacros || [],
          calendario: data.calendario || [],
          repasos: data.repasos || {},
          excluidas: data.calles_excluidas || {},
        });

        versionRef.current = data.updated_at;
      } else {
        setDatos(datosVacios());
        versionRef.current = null;
      }

      cargadoRef.current = true;

      setEstado("sincronizado");
      setMensaje("Tu progreso está conectado a la nube.");
    } catch (error) {
      if (generacion !== generacionRef.current) return;

      cargadoRef.current = false;

      setEstado("error");

      setMensaje(
        error instanceof Error
          ? error.message
          : "No se ha podido cargar tu progreso."
      );
    } finally {
      ocupadoRef.current = false;
    }
  }, []);

  const guardar = useCallback(
    async (nuevosDatos: DatosMelilla): Promise<boolean> => {
      if (
        !cargadoRef.current ||
        !usuarioRef.current ||
        ocupadoRef.current
      ) {
        return false;
      }

      ocupadoRef.current = true;

      const usuarioId = usuarioRef.current;
      const generacion = generacionRef.current;

      setEstado("guardando");
      setMensaje("Guardando tu progreso...");

      try {
        const supabase = obtenerSupabase();

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (
          errorUsuario ||
          !user ||
          user.id !== usuarioId ||
          generacion !== generacionRef.current
        ) {
          throw new Error(
            "La sesión ha cambiado. Vuelve a iniciar sesión."
          );
        }

        const fecha = new Date().toISOString();

        const contenido = {
          simulacros: nuevosDatos.simulacros,
          calendario: nuevosDatos.calendario,
          repasos: nuevosDatos.repasos,
          calles_excluidas: nuevosDatos.excluidas,
          updated_at: fecha,
        };

        if (versionRef.current === null) {
          const { error } = await supabase
            .from("progreso_callejero")
            .insert({
              user_id: usuarioId,
              ...contenido,
            });

          if (error) {
            if (error.code === "23505") {
              throw new Error(
                "Existe progreso guardado en otro dispositivo. " +
                "Recarga los datos antes de continuar."
              );
            }

            throw error;
          }
        } else {
          const { data, error } = await supabase
            .from("progreso_callejero")
            .update(contenido)
            .eq("user_id", usuarioId)
            .eq("updated_at", versionRef.current)
            .select("updated_at")
            .maybeSingle();

          if (error) throw error;

          if (!data) {
            throw new Error(
              "Tu progreso ha cambiado en otro dispositivo. " +
              "No se han sobrescrito los datos. " +
              "Recarga antes de continuar."
            );
          }
        }

        if (generacion !== generacionRef.current) {
          return false;
        }

        versionRef.current = fecha;

        setDatos(nuevosDatos);

        setEstado("sincronizado");
        setMensaje("Progreso guardado en la nube.");

        window.dispatchEvent(
          new Event("melilla-datos-actualizados")
        );

        return true;
      } catch (error) {
        if (generacion !== generacionRef.current) {
          return false;
        }

        setEstado("error");

        setMensaje(
          error instanceof Error
            ? error.message
            : "No se ha podido guardar el progreso."
        );

        return false;
      } finally {
        ocupadoRef.current = false;
      }
    },
    []
  );

  useEffect(() => {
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
          generacionRef.current++;

          usuarioRef.current = "";
          versionRef.current = null;
          cargadoRef.current = false;

          setDatos(datosVacios());
          setEstado("error");
          setMensaje(
            "La sesión ha cambiado. Vuelve a iniciar sesión."
          );
        }
      }
    );

    void recargar();

    return () => {
      generacionRef.current++;
      cargadoRef.current = false;
      subscription.unsubscribe();
    };
  }, [recargar]);

  const azul = "#142b40";
  const dorado = "#b4955d";

  if (estado === "cargando") {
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
          <div style={{ fontSize: 45 }}>☁️</div>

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

  if (!cargadoRef.current) {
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
        <div style={{ fontSize: 40 }}>⚠️</div>

        <h2>No se ha podido cargar tu progreso</h2>

        <p>{mensaje}</p>

        <button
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
        style={{
          background:
            estado === "error"
              ? "#fff1f1"
              : "#f8f5ed",
          borderBottom:
            "1px solid " +
            (estado === "error"
              ? "#dc2626"
              : dorado),
          color:
            estado === "error"
              ? "#b91c1c"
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
              : estado === "error"
              ? "⚠️ "
              : "☁️ "}

            <strong>{mensaje}</strong>
          </div>

          <button
            onClick={() => void recargar()}
            disabled={estado === "guardando"}
            style={{
              background: "#ffffff",
              color: azul,
              border: "1px solid " + dorado,
              borderRadius: 7,
              padding: "6px 12px",
              fontSize: 11,
              fontWeight: 700,
              cursor:
                estado === "guardando"
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            Actualizar progreso
          </button>
        </div>
      </div>

      {children}
    </Contexto.Provider>
  );
}
