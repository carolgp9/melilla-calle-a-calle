
"use client";

import { useEffect, useState } from "react";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import {
  ShieldCheck,
  Users,
  UserRound,
  Clock,
  Ban,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Lock,
  MapPinned,
  BookOpen,
  Save,
  Mail,
  Heart,
} from "lucide-react";

type Estado =
  | "pending"
  | "approved"
  | "rejected"
  | "blocked";

type Usuario = {
  user_id: string;
  email: string;
  nombre: string;
  is_admin: boolean;
  status: Estado;
  access_callejero: boolean;
  access_academia: boolean;
  created_at: string;
};

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";
const gris = "#718096";

const panel = {
  background: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 16,
  padding: 22,
  color: azul,
};

const boton = {
  background: azul,
  color: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 9,
  padding: "11px 16px",
  fontWeight: 700,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
} as const;

let cliente: SupabaseClient | null = null;

function obtenerCliente() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "La conexión con Supabase todavía no está configurada."
    );
  }

  if (!cliente) {
    cliente = createClient(url, key);
  }

  return cliente;
}

function textoEstado(estado: Estado) {
  switch (estado) {
    case "pending":
      return "Pendiente";
    case "approved":
      return "Autorizado";
    case "rejected":
      return "Rechazado";
    case "blocked":
      return "Bloqueado";
  }
}

function colorEstado(estado: Estado) {
  switch (estado) {
    case "pending":
      return dorado;
    case "approved":
      return verde;
    case "rejected":
      return rojo;
    case "blocked":
      return gris;
  }
}

function formatoFecha(fecha: string) {
  return new Date(fecha).toLocaleString(
    "es-ES",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function TarjetaUsuario({
  usuario,
  ocupado,
  guardar,
}: {
  usuario: Usuario;
  ocupado: boolean;
  guardar: (
    id: string,
    estado: Estado,
    callejero: boolean,
    academia: boolean
  ) => Promise<void>;
}) {
  const [callejero, setCallejero] =
    useState(usuario.access_callejero);

  const [academia, setAcademia] =
    useState(usuario.access_academia);

  useEffect(() => {
    setCallejero(usuario.access_callejero);
    setAcademia(usuario.access_academia);
  }, [
    usuario.access_callejero,
    usuario.access_academia,
    usuario.status,
  ]);

  const nombre =
    usuario.nombre ||
    usuario.email ||
    "Usuario registrado";

  const color = colorEstado(usuario.status);

  const cambios =
    callejero !== usuario.access_callejero ||
    academia !== usuario.access_academia;

  async function autorizar() {
    if (!callejero && !academia) {
      window.alert(
        "Selecciona al menos una plataforma."
      );

      return;
    }

    const confirmar = window.confirm(
      "¿Quieres autorizar el acceso de " +
        nombre +
        " a las plataformas seleccionadas?"
    );

    if (!confirmar) return;

    await guardar(
      usuario.user_id,
      "approved",
      callejero,
      academia
    );
  }

  async function cambiarEstado(
    estado: Estado
  ) {
    const mensajes = {
      pending:
        "¿Quieres devolver esta cuenta al estado pendiente?",
      approved:
        "¿Quieres autorizar esta cuenta?",
      rejected:
        "¿Quieres rechazar esta solicitud?",
      blocked:
        "¿Quieres bloquear esta cuenta? Perderá el acceso a ambas plataformas, pero conservará sus datos.",
    };

    if (!window.confirm(mensajes[estado])) {
      return;
    }

    await guardar(
      usuario.user_id,
      estado,
      false,
      false
    );
  }

  return (
    <article
      style={{
        ...panel,
        borderLeft: "5px solid " + color,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 15,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            minWidth: 0,
          }}
        >
          <div
            style={{
              background: "#fcf7ed",
              borderRadius: "50%",
              width: 52,
              height: 52,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {usuario.is_admin ? (
              <ShieldCheck
                size={30}
                color={dorado}
              />
            ) : (
              <UserRound
                size={30}
                color={azul}
              />
            )}
          </div>

          <div
            style={{
              overflowWrap: "anywhere",
              minWidth: 0,
            }}
          >
            <h3 style={{ margin: "0 0 6px" }}>
              {nombre}
            </h3>

            <div
              style={{
                fontSize: 13,
                color: gris,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Mail size={14} />
              {usuario.email}
            </div>

            <p
              style={{
                fontSize: 12,
                color: gris,
                marginBottom: 0,
              }}
            >
              Registro:{" "}
              {formatoFecha(usuario.created_at)}
            </p>
          </div>
        </div>

        <span
          style={{
            border: "1px solid " + color,
            color,
            padding: "7px 12px",
            borderRadius: 20,
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          {usuario.is_admin
            ? "Administradora"
            : textoEstado(usuario.status)}
        </span>
      </div>

      <hr
        style={{
          border: 0,
          borderTop: "1px solid #e5e7eb",
          margin: "20px 0",
        }}
      />

      <h4>Permisos de acceso</h4>

      <div
        style={{
          display: "grid",
          gap: 12,
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 14,
            background: "#f8f9fa",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            cursor: usuario.is_admin
              ? "default"
              : "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={callejero}
            disabled={
              usuario.is_admin || ocupado
            }
            onChange={(e) =>
              setCallejero(e.target.checked)
            }
            style={{
              width: 19,
              height: 19,
              accentColor: verde,
            }}
          />

          <MapPinned
            size={22}
            color={dorado}
          />

          <div>
            <strong>
              Melilla, calle a calle
            </strong>

            <div
              style={{
                fontSize: 12,
                color: gris,
                marginTop: 4,
              }}
            >
              Plataforma de callejero
            </div>
          </div>
        </label>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 14,
            background: "#f8f9fa",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            cursor: usuario.is_admin
              ? "default"
              : "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={academia}
            disabled={
              usuario.is_admin || ocupado
            }
            onChange={(e) =>
              setAcademia(e.target.checked)
            }
            style={{
              width: 19,
              height: 19,
              accentColor: verde,
            }}
          />

          <BookOpen
            size={22}
            color={dorado}
          />

          <div>
            <strong>
              El rincón de Lucía
            </strong>

            <div
              style={{
                fontSize: 12,
                color: gris,
                marginTop: 4,
              }}
            >
              Plataforma de test y estudio
            </div>
          </div>
        </label>
      </div>

      {usuario.is_admin ? (
        <div
          style={{
            background: "#fcf7ed",
            padding: 15,
            borderRadius: 10,
            marginTop: 18,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
          }}
        >
          <Lock
            size={20}
            color={dorado}
          />

          Cuenta de administración protegida.
          No puede bloquearse ni modificarse
          desde este panel.
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 20,
          }}
        >
          {usuario.status === "pending" && (
            <>
              <button
                disabled={
                  ocupado ||
                  (!callejero && !academia)
                }
                onClick={autorizar}
                style={{
                  ...boton,
                  background: verde,
                  borderColor: verde,
                  opacity:
                    ocupado ||
                    (!callejero && !academia)
                      ? 0.5
                      : 1,
                }}
              >
                <CheckCircle2 size={18} />
                Aceptar solicitud
              </button>

              <button
                disabled={ocupado}
                onClick={() =>
                  cambiarEstado("rejected")
                }
                style={{
                  ...boton,
                  background: "#fff1f1",
                  color: rojo,
                  borderColor: rojo,
                }}
              >
                <XCircle size={18} />
                Rechazar solicitud
              </button>
            </>
          )}

          {usuario.status === "approved" && (
            <>
              <button
                disabled={ocupado || !cambios}
                onClick={async () => {
                  if (
                    !window.confirm(
                      "¿Guardar los nuevos permisos de acceso?"
                    )
                  ) {
                    return;
                  }

                  await guardar(
                    usuario.user_id,
                    "approved",
                    callejero,
                    academia
                  );
                }}
                style={{
                  ...boton,
                  opacity:
                    ocupado || !cambios
                      ? 0.5
                      : 1,
                }}
              >
                <Save size={18} />
                Guardar permisos
              </button>

              <button
                disabled={ocupado}
                onClick={() =>
                  cambiarEstado("blocked")
                }
                style={{
                  ...boton,
                  background: "#fff1f1",
                  color: rojo,
                  borderColor: rojo,
                }}
              >
                <Ban size={18} />
                Bloquear usuario
              </button>
            </>
          )}

          {(usuario.status === "blocked" ||
            usuario.status === "rejected") && (
            <>
              <button
                disabled={
                  ocupado ||
                  (!callejero && !academia)
                }
                onClick={autorizar}
                style={{
                  ...boton,
                  background: verde,
                  borderColor: verde,
                  opacity:
                    ocupado ||
                    (!callejero && !academia)
                      ? 0.5
                      : 1,
                }}
              >
                <ShieldCheck size={18} />
                Autorizar usuario
              </button>

              <button
                disabled={ocupado}
                onClick={() =>
                  cambiarEstado("pending")
                }
                style={{
                  ...boton,
                  background: "#fcf7ed",
                  color: azul,
                }}
              >
                <Clock size={18} />
                Dejar pendiente
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

export default function Administracion() {
  const [usuarios, setUsuarios] =
    useState<Usuario[]>([]);

  const [autorizada, setAutorizada] =
    useState(false);

  const [cargando, setCargando] =
    useState(true);

  const [ocupado, setOcupado] =
    useState(false);

  const [busqueda, setBusqueda] =
    useState("");

  const [filtro, setFiltro] =
    useState("todos");

  const [error, setError] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  async function cargarUsuarios() {
    setCargando(true);
    setError("");

    try {
      const supabase = obtenerCliente();

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        setAutorizada(false);
        setUsuarios([]);

        setError(
          "Debes iniciar sesión con tu cuenta de administradora."
        );

        return false;
      }

      const {
        data: permiso,
        error: errorPermiso,
      } = await supabase.rpc(
        "es_administrador"
      );

      if (errorPermiso || permiso !== true) {
        setAutorizada(false);
        setUsuarios([]);

        setError(
          "No tienes autorización para acceder al panel de administración."
        );

        return false;
      }

      const {
        data,
        error: errorLista,
      } = await supabase.rpc(
        "listar_usuarios"
      );

      if (errorLista) {
        throw errorLista;
      }

      setUsuarios(
        Array.isArray(data)
          ? (data as Usuario[])
          : []
      );

      setAutorizada(true);

      return true;
    } catch (e) {
      setAutorizada(false);
      setUsuarios([]);

      setError(
        e instanceof Error
          ? e.message
          : "No se pudo cargar el panel de administración."
      );

      return false;
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargarUsuarios();

    let cancelar:
      | (() => void)
      | undefined;

    try {
      const supabase = obtenerCliente();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(
        (evento) => {
          if (evento === "SIGNED_OUT") {
            setAutorizada(false);
            setUsuarios([]);
            setMensaje("");
            setError(
              "La sesión se ha cerrado."
            );
          }
        }
      );

      cancelar = () =>
        subscription.unsubscribe();
    } catch {
      // La conexión se configurará después.
    }

    return () => {
      cancelar?.();
    };
  }, []);

  async function guardarUsuario(
    id: string,
    estado: Estado,
    callejero: boolean,
    academia: boolean
  ) {
    if (ocupado || !autorizada) return;

    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const supabase = obtenerCliente();

      const { error: errorGestion } =
        await supabase.rpc(
          "gestionar_usuario",
          {
            usuario: id,
            nuevo_estado: estado,
            permiso_callejero: callejero,
            permiso_academia: academia,
          }
        );

      if (errorGestion) {
        throw errorGestion;
      }

      const actualizado =
        await cargarUsuarios();

      if (actualizado) {
        setMensaje(
          "Los permisos del usuario se han actualizado correctamente."
        );
      }
    } catch {
      setError(
        "No se pudieron modificar los permisos. Comprueba tu sesión y vuelve a intentarlo."
      );
    } finally {
      setOcupado(false);
    }
  }

  const pendientes = usuarios.filter(
    (u) => u.status === "pending"
  ).length;

  const aprobados = usuarios.filter(
    (u) => u.status === "approved"
  ).length;

  const bloqueados = usuarios.filter(
    (u) => u.status === "blocked"
  ).length;

  const rechazados = usuarios.filter(
    (u) => u.status === "rejected"
  ).length;

  const visibles = usuarios.filter(
    (usuario) => {
      const coincideEstado =
        filtro === "todos" ||
        usuario.status === filtro;

      const texto = (
        usuario.nombre +
        " " +
        usuario.email
      ).toLowerCase();

      return (
        coincideEstado &&
        texto.includes(
          busqueda.trim().toLowerCase()
        )
      );
    }
  );

  if (cargando) {
    return (
      <div
        style={{
          ...panel,
          textAlign: "center",
          padding: 40,
        }}
      >
        <ShieldCheck
          size={45}
          color={dorado}
        />

        <h3>
          Comprobando autorización...
        </h3>

        <p>
          Cargando el panel privado.
        </p>
      </div>
    );
  }

  if (!autorizada) {
    return (
      <div
        style={{
          ...panel,
          textAlign: "center",
          padding: 35,
        }}
      >
        <Lock
          size={45}
          color={dorado}
        />

        <h2>Administración privada</h2>

        <p style={{ color: rojo }}>
          {error ||
            "Acceso reservado a la administración."}
        </p>

        <button
          style={boton}
          onClick={() =>
            void cargarUsuarios()
          }
        >
          <RefreshCw size={18} />
          Volver a comprobar
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gap: 22,
      }}
    >
      <div
        style={{
          background: azul,
          color: "#ffffff",
          border: "1px solid " + dorado,
          borderRadius: 18,
          padding: 30,
          textAlign: "center",
        }}
      >
        <ShieldCheck
          size={48}
          color="#e5c997"
        />

        <h2 style={{ color: "#e5c997" }}>
          Administración privada
        </h2>

        <p>
          Control y gestión de usuarios
        </p>

        <small style={{ color: "#e5c997" }}>
          Melilla, calle a calle
          {" · "}
          El rincón de Lucía
        </small>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            background: "#fff1f1",
            color: rojo,
            border: "1px solid #e8b5b5",
            borderRadius: 12,
            padding: 15,
          }}
        >
          {error}
        </div>
      )}

      {mensaje && (
        <div
          role="status"
          style={{
            background: "#e5f5eb",
            color: verde,
            border: "1px solid #a9d8b7",
            borderRadius: 12,
            padding: 15,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2 size={22} />
          {mensaje}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(130px, 1fr))",
          gap: 12,
        }}
      >
        {[
          {
            titulo: "Usuarios registrados",
            valor: usuarios.length,
            icono: Users,
            color: azul,
          },
          {
            titulo: "Pendientes",
            valor: pendientes,
            icono: Clock,
            color: dorado,
          },
          {
            titulo: "Autorizados",
            valor: aprobados,
            icono: ShieldCheck,
            color: verde,
          },
          {
            titulo: "Bloqueados",
            valor: bloqueados,
            icono: Ban,
            color: rojo,
          },
          {
            titulo: "Rechazados",
            valor: rechazados,
            icono: XCircle,
            color: gris,
          },
        ].map((dato) => {
          const Icono = dato.icono;

          return (
            <div
              key={dato.titulo}
              style={{
                ...panel,
                textAlign: "center",
                padding: 18,
              }}
            >
              <Icono
                size={26}
                color={dato.color}
              />

              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: dato.color,
                  margin: "10px 0",
                }}
              >
                {dato.valor}
              </div>

              <small>{dato.titulo}</small>
            </div>
          );
        })}
      </div>

      {pendientes > 0 && (
        <div
          style={{
            background: "#fcf7ed",
            border: "1px solid " + dorado,
            borderRadius: 14,
            padding: 20,
          }}
        >
          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Clock color={dorado} />

            Solicitudes pendientes
          </h3>

          <p>
            Tienes {pendientes}{" "}
            {pendientes === 1
              ? "solicitud pendiente"
              : "solicitudes pendientes"}{" "}
            de autorización.
          </p>

          <button
            style={boton}
            onClick={() =>
              setFiltro("pending")
            }
          >
            Revisar solicitudes
          </button>
        </div>
      )}

      <div style={panel}>
        <h3>Gestionar usuarios</h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            border: "1px solid #d1d5db",
            borderRadius: 10,
            padding: "0 12px",
            gap: 10,
          }}
        >
          <Search
            size={20}
            color={gris}
          />

          <input
            type="search"
            value={busqueda}
            onChange={(e) =>
              setBusqueda(e.target.value)
            }
            placeholder="Buscar por nombre o correo..."
            aria-label="Buscar usuarios"
            style={{
              border: 0,
              outline: "none",
              width: "100%",
              padding: "15px 0",
              fontSize: 15,
              background: "transparent",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 18,
          }}
        >
          {[
            {
              id: "todos",
              texto: "Todos",
              total: usuarios.length,
            },
            {
              id: "pending",
              texto: "Pendientes",
              total: pendientes,
            },
            {
              id: "approved",
              texto: "Autorizados",
              total: aprobados,
            },
            {
              id: "blocked",
              texto: "Bloqueados",
              total: bloqueados,
            },
            {
              id: "rejected",
              texto: "Rechazados",
              total: rechazados,
            },
          ].map((opcion) => (
            <button
              key={opcion.id}
              onClick={() =>
                setFiltro(opcion.id)
              }
              aria-pressed={
                filtro === opcion.id
              }
              style={{
                ...boton,
                background:
                  filtro === opcion.id
                    ? azul
                    : "#fcf7ed",
                color:
                  filtro === opcion.id
                    ? "#ffffff"
                    : azul,
                fontSize: 12,
              }}
            >
              {opcion.texto}
              {" ("}
              {opcion.total}
              {")"}
            </button>
          ))}
        </div>

        <button
          disabled={ocupado}
          onClick={() => {
            setMensaje("");
            void cargarUsuarios();
          }}
          style={{
            ...boton,
            marginTop: 18,
            background: "#ffffff",
            color: azul,
          }}
        >
          <RefreshCw size={17} />
          Actualizar usuarios
        </button>
      </div>

      {visibles.length === 0 ? (
        <div
          style={{
            ...panel,
            textAlign: "center",
            padding: 30,
          }}
        >
          <Users
            size={35}
            color={dorado}
          />

          <h3>
            No hay usuarios en este apartado
          </h3>

          <p style={{ color: gris }}>
            Prueba otro filtro o modifica
            tu búsqueda.
          </p>
        </div>
      ) : (
        visibles.map((usuario) => (
          <TarjetaUsuario
            key={usuario.user_id}
            usuario={usuario}
            ocupado={ocupado}
            guardar={guardarUsuario}
          />
        ))
      )}

      <div style={panel}>
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <ShieldCheck color={dorado} />
          Seguridad y permisos
        </h3>

        <p>
          <strong>Autorizar:</strong>{" "}
          permite acceder a las plataformas
          seleccionadas.
        </p>

        <p>
          <strong>Rechazar:</strong>{" "}
          deniega una solicitud de acceso.
        </p>

        <p>
          <strong>Bloquear:</strong>{" "}
          retira los permisos sin eliminar
          los datos del usuario.
        </p>

        <p>
          <strong>Recuperar acceso:</strong>{" "}
          selecciona las plataformas y vuelve
          a autorizar la cuenta.
        </p>

        <p>
          <strong>Guardar permisos:</strong>{" "}
          modifica las plataformas disponibles
          para un usuario autorizado.
        </p>

        <small style={{ color: gris }}>
          Las operaciones administrativas
          se comprueban en Supabase.
          La protección completa de las
          plataformas requiere terminar
          su integración.
        </small>
      </div>

      <div
        style={{
          ...panel,
          background: "#fcf7ed",
        }}
      >
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Mail color={dorado} />
          Notificaciones por correo
        </h3>

        <p>
          Las nuevas solicitudes aparecerán
          en este panel.
        </p>

        <small style={{ color: gris }}>
          El envío automático de correos
          electrónicos está pendiente de
          configuración.
        </small>
      </div>

      <div
        style={{
          background: azul,
          color: "#e5c997",
          padding: 28,
          borderRadius: 16,
          textAlign: "center",
        }}
      >
        <Heart
          size={28}
          color="#e5c997"
        />

        <h3>
          Dos plataformas, un mismo sueño.
        </h3>

        <p>
          Un espacio de estudio personal,
          organizado y protegido.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 23,
            marginBottom: 0,
          }}
        >
          Carol Glez.
        </p>
      </div>
    </div>
  );
}
