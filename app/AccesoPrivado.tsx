
"use client";

import {
  useEffect,
  useState,
  useCallback,
  type ReactNode,
  type FormEvent,
} from "react";

import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";

import {
  ShieldCheck,
  MapPinned,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserRound,
  Clock,
  Ban,
  CheckCircle2,
  LogOut,
  RefreshCw,
  ArrowLeft,
  Heart,
  KeyRound,
  AlertCircle,
} from "lucide-react";

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";
const gris = "#718096";

type Permisos = {
  user_id: string;
  is_admin: boolean;
  status:
    | "pending"
    | "approved"
    | "rejected"
    | "blocked";
  access_callejero: boolean;
  access_academia: boolean;
};

type Modo =
  | "login"
  | "registro"
  | "recuperar"
  | "nueva-password";

type Estado =
  | "cargando"
  | "sin-sesion"
  | "autorizado"
  | "pendiente"
  | "rechazado"
  | "bloqueado"
  | "sin-permiso"
  | "error";

let cliente: SupabaseClient | null = null;

export function obtenerSupabase() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "La conexión con Supabase no está configurada."
    );
  }

  if (!cliente) {
    cliente = createClient(url, key);
  }

  return cliente;
}

const campo = {
  width: "100%",
  padding: "14px 15px",
  border: "1px solid #d1d5db",
  borderRadius: 10,
  fontSize: 15,
  color: azul,
  background: "#ffffff",
  boxSizing: "border-box",
} as const;

const boton = {
  width: "100%",
  background: azul,
  color: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 10,
  padding: "14px 18px",
  fontSize: 15,
  fontWeight: 700,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 9,
} as const;

const botonSecundario = {
  ...boton,
  background: "#ffffff",
  color: azul,
};

function traducirError(mensaje: string) {
  const texto = mensaje.toLowerCase();

  if (
    texto.includes("invalid login credentials")
  ) {
    return "El correo electrónico o la contraseña no son correctos.";
  }

  if (
    texto.includes("email not confirmed")
  ) {
    return "Debes confirmar tu correo electrónico antes de iniciar sesión.";
  }

  if (
    texto.includes("already registered")
  ) {
    return "No se pudo completar el registro. Si ya tienes una cuenta, inicia sesión.";
  }

  if (
    texto.includes("rate limit") ||
    texto.includes("too many requests")
  ) {
    return "Has realizado demasiados intentos. Espera unos minutos.";
  }

  if (
    texto.includes("password")
  ) {
    return "Comprueba que la contraseña cumple los requisitos de seguridad.";
  }

  if (
    texto.includes("failed to fetch")
  ) {
    return "No se pudo conectar con Supabase. Comprueba tu conexión.";
  }

  return mensaje;
}

export default function AccesoPrivado({
  children,
}: {
  children: ReactNode;
}) {
  const [modo, setModo] =
    useState<Modo>("login");

  const [estado, setEstado] =
    useState<Estado>("cargando");

  const [usuario, setUsuario] =
    useState<User | null>(null);

  const [permisos, setPermisos] =
    useState<Permisos | null>(null);

  const [nombre, setNombre] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [confirmarPassword, setConfirmarPassword] =
    useState("");

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [ocupado, setOcupado] =
    useState(false);

  const [error, setError] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  const [acepta, setAcepta] =
    useState(false);

  const comprobarAcceso = useCallback(
    async () => {
      try {
        const supabase = obtenerSupabase();

        const {
          data: { session },
          error: errorSesion,
        } = await supabase.auth.getSession();

        if (errorSesion) {
          throw errorSesion;
        }

        if (!session) {
          setUsuario(null);
          setPermisos(null);
          setEstado("sin-sesion");
          return;
        }

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (errorUsuario || !user) {
          setUsuario(null);
          setPermisos(null);
          setEstado("sin-sesion");
          return;
        }

        setUsuario(user);

        const {
          data,
          error: errorPermisos,
        } = await supabase
          .from("access_permissions")
          .select(
            "user_id,is_admin,status,access_callejero,access_academia"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (errorPermisos) {
          throw errorPermisos;
        }

        if (!data) {
          setPermisos(null);
          setEstado("pendiente");
          return;
        }

        const permiso = data as Permisos;

        setPermisos(permiso);

        if (permiso.status === "pending") {
          setEstado("pendiente");
          return;
        }

        if (permiso.status === "rejected") {
          setEstado("rechazado");
          return;
        }

        if (permiso.status === "blocked") {
          setEstado("bloqueado");
          return;
        }

        if (
          permiso.status !== "approved" ||
          !permiso.access_callejero
        ) {
          setEstado("sin-permiso");
          return;
        }

        const {
          data: acceso,
          error: errorAcceso,
        } = await supabase.rpc(
          "tiene_acceso",
          {
            plataforma: "callejero",
          }
        );

        if (errorAcceso) {
          throw errorAcceso;
        }

        if (acceso !== true) {
          setEstado("sin-permiso");
          return;
        }

        setError("");
        setEstado("autorizado");
      } catch {
        setPermisos(null);
        setEstado("error");

        setError(
          "No se ha podido comprobar tu autorización. Vuelve a intentarlo."
        );
      }
    },
    []
  );

  useEffect(() => {
    let cancelar:
      | (() => void)
      | undefined;

    let temporizador:
      | ReturnType<typeof setTimeout>
      | undefined;

    let activo = true;

    try {
      const supabase = obtenerSupabase();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(
        (evento, session) => {
          if (!activo) return;

          if (evento === "PASSWORD_RECOVERY") {
            setModo("nueva-password");
            setPassword("");
            setConfirmarPassword("");
            setUsuario(session?.user || null);
            setEstado("sin-sesion");
            return;
          }

          if (evento === "SIGNED_OUT") {
            setUsuario(null);
            setPermisos(null);
            setEstado("sin-sesion");
            setModo("login");
            return;
          }

          if (
            evento === "SIGNED_IN" ||
            evento === "INITIAL_SESSION" ||
            evento === "TOKEN_REFRESHED"
          ) {
            clearTimeout(temporizador);

            temporizador = setTimeout(() => {
              if (activo) {
                void comprobarAcceso();
              }
            }, 0);
          }
        }
      );

      cancelar = () =>
        subscription.unsubscribe();
    } catch {
      setEstado("error");

      setError(
        "La conexión con Supabase no está disponible."
      );
    }

    return () => {
      activo = false;
      clearTimeout(temporizador);
      cancelar?.();
    };
  }, [comprobarAcceso]);

  useEffect(() => {
    if (modo === "nueva-password") {
      return;
    }

    if (
      estado !== "autorizado" &&
      estado !== "pendiente" &&
      estado !== "sin-permiso" &&
      estado !== "bloqueado" &&
      estado !== "rechazado"
    ) {
      return;
    }

    const intervalo = window.setInterval(
      () => {
        void comprobarAcceso();
      },
      30000
    );

    function alVolver() {
      if (
        document.visibilityState === "visible"
      ) {
        void comprobarAcceso();
      }
    }

    document.addEventListener(
      "visibilitychange",
      alVolver
    );

    return () => {
      window.clearInterval(intervalo);

      document.removeEventListener(
        "visibilitychange",
        alVolver
      );
    };
  }, [
    estado,
    modo,
    comprobarAcceso,
  ]);

  function cambiarModo(nuevoModo: Modo) {
    setModo(nuevoModo);
    setError("");
    setMensaje("");
    setPassword("");
    setConfirmarPassword("");
    setMostrarPassword(false);
  }

  async function iniciarSesion(
    e: FormEvent
  ) {
    e.preventDefault();

    if (ocupado) return;

    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const supabase = obtenerSupabase();

      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        throw error;
      }

      setPassword("");

      await comprobarAcceso();
    } catch (e) {
      setError(
        traducirError(
          e instanceof Error
            ? e.message
            : "No se pudo iniciar sesión."
        )
      );
    } finally {
      setOcupado(false);
    }
  }

  async function registrarse(
    e: FormEvent
  ) {
    e.preventDefault();

    if (ocupado) return;

    setError("");
    setMensaje("");

    if (nombre.trim().length < 2) {
      setError(
        "Introduce tu nombre completo."
      );
      return;
    }

    if (password.length < 8) {
      setError(
        "La contraseña debe tener al menos 8 caracteres."
      );
      return;
    }

    if (password !== confirmarPassword) {
      setError(
        "Las contraseñas no coinciden."
      );
      return;
    }

    if (!acepta) {
      setError(
        "Debes aceptar que el acceso está sujeto a autorización."
      );
      return;
    }

    setOcupado(true);

    try {
      const supabase = obtenerSupabase();

      const {
        data,
        error,
      } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            nombre: nombre.trim(),
          },
          emailRedirectTo:
            window.location.origin,
        },
      });

      if (error) {
        throw error;
      }

      setPassword("");
      setConfirmarPassword("");
      setAcepta(false);

      if (data.session) {
        await comprobarAcceso();
      } else {
        setModo("login");

        setMensaje(
          "Si el registro se ha completado, recibirás un correo de confirmación. Después deberás esperar la autorización de la administradora."
        );
      }
    } catch (e) {
      setError(
        traducirError(
          e instanceof Error
            ? e.message
            : "No se pudo completar el registro."
        )
      );
    } finally {
      setOcupado(false);
    }
  }

  async function recuperarPassword(
    e: FormEvent
  ) {
    e.preventDefault();

    if (ocupado) return;

    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const supabase = obtenerSupabase();

      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              window.location.origin,
          }
        );

      if (error) {
        throw error;
      }

      setMensaje(
        "Si existe una cuenta asociada a este correo, recibirás un enlace para restablecer tu contraseña."
      );
    } catch (e) {
      setError(
        traducirError(
          e instanceof Error
            ? e.message
            : "No se pudo solicitar la recuperación."
        )
      );
    } finally {
      setOcupado(false);
    }
  }

  async function guardarPassword(
    e: FormEvent
  ) {
    e.preventDefault();

    if (ocupado) return;

    setError("");
    setMensaje("");

    if (password.length < 8) {
      setError(
        "La contraseña debe tener al menos 8 caracteres."
      );
      return;
    }

    if (password !== confirmarPassword) {
      setError(
        "Las contraseñas no coinciden."
      );
      return;
    }

    setOcupado(true);

    try {
      const supabase = obtenerSupabase();

      const { error } =
        await supabase.auth.updateUser({
          password,
        });

      if (error) {
        throw error;
      }

      setPassword("");
      setConfirmarPassword("");

      await supabase.auth.signOut();

      setModo("login");
      setEstado("sin-sesion");

      setMensaje(
        "Tu contraseña se ha actualizado. Ya puedes iniciar sesión."
      );
    } catch (e) {
      setError(
        traducirError(
          e instanceof Error
            ? e.message
            : "No se pudo actualizar la contraseña."
        )
      );
    } finally {
      setOcupado(false);
    }
  }

  async function cerrarSesion() {
    setOcupado(true);
    setError("");

    try {
      const supabase = obtenerSupabase();

      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setUsuario(null);
      setPermisos(null);
      setEstado("sin-sesion");
      setModo("login");
      setPassword("");
      setConfirmarPassword("");
      setMensaje("");
    } catch {
      setError(
        "No se pudo cerrar la sesión. Inténtalo de nuevo."
      );
    } finally {
      setOcupado(false);
    }
  }

  const nombreUsuario =
    usuario?.user_metadata?.nombre ||
    usuario?.user_metadata?.full_name ||
    usuario?.email ||
    "Usuario";

  if (
    estado === "autorizado" &&
    modo !== "nueva-password" &&
    usuario &&
    permisos
  ) {
    return (
      <>
<div className="campusBar">
<style>{`
.campusBar{background:#142b40;color:white;padding:6px clamp(10px,2vw,24px);font:500 13px/1.35 system-ui}
.campusInner{display:flex;align-items:center;gap:12px;max-width:1220px;margin:auto;flex-wrap:wrap}
.campusInner>b{font-size:16px;letter-spacing:-.3px;margin-right:auto;color:white}
.campusInner details{position:relative;z-index:1250}
.campusInner summary{list-style:none;padding:8px 12px;border:1px solid #ffffff50;background:#ffffff14;border-radius:9px;color:white;font:600 13px/1.3 system-ui;cursor:pointer}
.campusInner summary::-webkit-details-marker{display:none}
.campusMenu{position:absolute;right:0;top:calc(100% + 6px);display:grid;gap:6px;background:white;color:#1b344d;border:1px solid #dee5ee;padding:10px;border-radius:12px;box-shadow:0 10px 28px #12274126;width:min(270px,90vw);box-sizing:border-box}
.campusMenu small{overflow-wrap:anywhere;padding:4px;font-size:12px;color:#425368}
.campusMenu :is(a,button){display:block;font:600 13px/1.3 system-ui;text-decoration:none;text-align:left;width:100%;padding:11px 10px;box-sizing:border-box;color:#203a58;background:#edf4fc;cursor:pointer;border:none;border-radius:8px}
.campusMenu :is(a,button):hover{background:#dcecff}
.campusMenu button:last-child.logout{color:#94384b;background:#fff3f4}
.campusMenu div:empty,#liveSlot:empty{display:none}
#liveSlot>div{display:flex;gap:10px;align-items:center;color:#e3f2ff;font-size:12px;flex-wrap:wrap}
#liveSlot button{background:#ffffff14;color:white;font:600 12px system-ui;border:0;border-radius:8px;cursor:pointer;padding:9px}
@media(max-width:680px){.campusInner{gap:4px}.campusInner>b{font-size:14px}#liveSlot{order:3;flex:1 0 100%}#liveSlot>div{justify-content:space-between;gap:3px}#liveSlot button{padding:7px 9px}}
`}</style>
<div className="campusInner"><b>Melilla, calle a calle</b><div id="liveSlot"/><details onToggle={e=>{const el=e.currentTarget;if(!el.open)return;const close=(ev:Event)=>{if(!el.contains(ev.target as Node)){el.open=false;document.removeEventListener("pointerdown",close)}};document.addEventListener("pointerdown",close);el.addEventListener("toggle",()=>document.removeEventListener("pointerdown",close),{once:true})}} onKeyDown={e=>{if(e.key==="Escape")e.currentTarget.open=false}} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
<summary>⚙ Ajustes ▾</summary><div className="campusMenu" onClick={e=>{if((e.target as Element).closest("button,a"))e.currentTarget.closest("details")?.removeAttribute("open")}}>
<small>{nombreUsuario} · {permisos.is_admin?"Administradora":"Usuario"}</small>
<div id="streetAdmin"/>
<ViewChoice id={usuario.id}/><button className="logout" onClick={cerrarSesion} disabled={ocupado}>Cerrar sesión</button>
</div></details></div>{error&&<p role="alert">{error}</p>}</div>

        <div key={usuario.id}>
          {children}
        </div>
      </>
    );
  }

  const tituloModo = {
    login: "Bienvenida",
    registro: "Solicitar acceso",
    recuperar: "Recuperar contraseña",
    "nueva-password": "Nueva contraseña",
  };

  const descripcionModo = {
    login:
      "Accede a tu espacio personal de estudio.",
    registro:
      "Crea tu cuenta y espera la autorización de la administradora.",
    recuperar:
      "Te enviaremos un enlace a tu correo electrónico.",
    "nueva-password":
      "Elige una nueva contraseña para tu cuenta.",
  };

  const estadosRestringidos = {
    pendiente: {
      icono: Clock,
      titulo: "Solicitud pendiente",
      descripcion:
        "Tu cuenta está registrada. Debes esperar a que la administradora autorice tu acceso.",
      color: dorado,
    },
    rechazado: {
      icono: Ban,
      titulo: "Solicitud no autorizada",
      descripcion:
        "Tu solicitud no ha sido aceptada. Contacta con la administradora si necesitas más información.",
      color: rojo,
    },
    bloqueado: {
      icono: Lock,
      titulo: "Cuenta bloqueada",
      descripcion:
        "Tu acceso ha sido suspendido. Contacta con la administradora.",
      color: rojo,
    },
    "sin-permiso": {
      icono: ShieldCheck,
      titulo: "Acceso restringido",
      descripcion:
        "Tu cuenta no tiene permiso para entrar en Melilla, calle a calle.",
      color: dorado,
    },
  };

  const estadoRestringido =
    estado === "pendiente" ||
    estado === "rechazado" ||
    estado === "bloqueado" ||
    estado === "sin-permiso"
      ? estadosRestringidos[estado]
      : null;

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(145deg,#142b40,#203e58,#142b40)",
        padding: "35px 18px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
        }}
      >
        <header
          style={{
            textAlign: "center",
            color: "#ffffff",
            marginBottom: 28,
          }}
        >
          <ShieldCheck
            size={28}
            color="#c6a46c"
          />

          <div
            style={{
              fontSize: 11,
              letterSpacing: 3,
              marginTop: 12,
              color: "#e5c997",
            }}
          >
            PREPARACIÓN POLICÍA LOCAL
          </div>

          <MapPinned
            size={58}
            color="#c6a46c"
            style={{ marginTop: 22 }}
          />

          <h1
            style={{
              color: "#e5c997",
              fontSize: 33,
              marginBottom: 10,
            }}
          >
            Melilla, calle a calle
          </h1>

          <p
            style={{
              color: "#ffffff",
              fontSize: 15,
            }}
          >
            Cada calle, un paso más hacia tu plaza.
          </p>
        </header>

        <section
          style={{
            background: "#ffffff",
            color: azul,
            border:
              "1px solid " + dorado,
            borderRadius: 20,
            padding: "28px 24px",
            boxShadow:
              "0 15px 40px rgba(0,0,0,0.2)",
          }}
        >
          {estado === "cargando" ? (
            <div
              style={{
                textAlign: "center",
                padding: "30px 0",
              }}
            >
              <RefreshCw
                size={40}
                color={dorado}
              />

              <h2>Comprobando acceso</h2>

              <p style={{ color: gris }}>
                Verificando tu sesión y tus permisos...
              </p>
            </div>
          ) : estado === "error" &&
            modo !== "nueva-password" ? (
            <div
              style={{
                textAlign: "center",
              }}
            >
              <AlertCircle
                size={45}
                color={rojo}
              />

              <h2>Error de conexión</h2>

              <p>{error}</p>

              <button
                style={boton}
                onClick={() =>
                  void comprobarAcceso()
                }
              >
                <RefreshCw size={18} />
                Volver a intentar
              </button>

              <button
                style={{
                  ...botonSecundario,
                  marginTop: 12,
                }}
                onClick={cerrarSesion}
              >
                <LogOut size={18} />
                Cerrar sesión
              </button>
            </div>
          ) : estadoRestringido &&
            modo !== "nueva-password" ? (
            <div
              style={{
                textAlign: "center",
              }}
            >
              <estadoRestringido.icono
                size={55}
                color={estadoRestringido.color}
              />

              <h2>
                {estadoRestringido.titulo}
              </h2>

              <p
                style={{
                  color: gris,
                  lineHeight: 1.7,
                }}
              >
                {estadoRestringido.descripcion}
              </p>

              <div
                style={{
                  background: "#fcf7ed",
                  border:
                    "1px solid " + dorado,
                  borderRadius: 12,
                  padding: 15,
                  margin: "20px 0",
                  overflowWrap: "anywhere",
                }}
              >
                <UserRound
                  size={25}
                  color={dorado}
                />

                <p>
                  <strong>
                    {nombreUsuario}
                  </strong>
                </p>

                <small>
                  {usuario?.email}
                </small>
              </div>

              {estado === "pendiente" && (
                <p
                  style={{
                    fontSize: 13,
                    color: gris,
                  }}
                >
                  Comprobaremos automáticamente
                  tu autorización cada 30 segundos.
                </p>
              )}

              <button
                style={boton}
                onClick={() =>
                  void comprobarAcceso()
                }
              >
                <RefreshCw size={18} />

                Comprobar autorización
              </button>

              <button
                disabled={ocupado}
                style={{
                  ...botonSecundario,
                  marginTop: 12,
                }}
                onClick={cerrarSesion}
              >
                <LogOut size={18} />

                Cerrar sesión
              </button>

              {error && (
                <p
                  role="alert"
                  style={{ color: rojo }}
                >
                  {error}
                </p>
              )}
            </div>
          ) : (
            <>
              <div
                style={{
                  textAlign: "center",
                  marginBottom: 25,
                }}
              >
                {modo === "registro" ? (
                  <UserRound
                    size={38}
                    color={dorado}
                  />
                ) : modo === "recuperar" ||
                  modo === "nueva-password" ? (
                  <KeyRound
                    size={38}
                    color={dorado}
                  />
                ) : (
                  <Lock
                    size={38}
                    color={dorado}
                  />
                )}

                <h2>
                  {tituloModo[modo]}
                </h2>

                <p
                  style={{
                    color: gris,
                    fontSize: 14,
                    lineHeight: 1.6,
                  }}
                >
                  {descripcionModo[modo]}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    background: "#fff1f1",
                    color: rojo,
                    border: "1px solid #e8b5b5",
                    borderRadius: 10,
                    padding: 13,
                    fontSize: 13,
                    marginBottom: 18,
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
                    borderRadius: 10,
                    padding: 13,
                    fontSize: 13,
                    marginBottom: 18,
                    lineHeight: 1.6,
                  }}
                >
                  <CheckCircle2 size={20} />

                  <p>{mensaje}</p>
                </div>
              )}

              <form
                onSubmit={
                  modo === "registro"
                    ? registrarse
                    : modo === "recuperar"
                    ? recuperarPassword
                    : modo === "nueva-password"
                    ? guardarPassword
                    : iniciarSesion
                }
                style={{
                  display: "grid",
                  gap: 17,
                }}
              >
                {modo === "registro" && (
                  <label>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <UserRound
                        size={16}
                        color={dorado}
                      />

                      Nombre completo
                    </div>

                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) =>
                        setNombre(e.target.value)
                      }
                      placeholder="Tu nombre y apellidos"
                      autoComplete="name"
                      required
                      maxLength={100}
                      style={campo}
                    />
                  </label>
                )}

                {modo !== "nueva-password" && (
                  <label>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <Mail
                        size={16}
                        color={dorado}
                      />

                      Correo electrónico
                    </div>

                    <input
                      type="email"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      placeholder="Introduce tu correo"
                      autoComplete="email"
                      required
                      style={campo}
                    />
                  </label>
                )}

                {modo !== "recuperar" && (
                  <label>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <Lock
                        size={16}
                        color={dorado}
                      />

                      {modo === "nueva-password"
                        ? "Nueva contraseña"
                        : "Contraseña"}
                    </div>

                    <div
                      style={{
                        position: "relative",
                      }}
                    >
                      <input
                        type={
                          mostrarPassword
                            ? "text"
                            : "password"
                        }
                        value={password}
                        onChange={(e) =>
                          setPassword(
                            e.target.value
                          )
                        }
                        placeholder={
                          modo === "login"
                            ? "Introduce tu contraseña"
                            : "Mínimo 8 caracteres"
                        }
                        autoComplete={
                          modo === "login"
                            ? "current-password"
                            : "new-password"
                        }
                        required
                        style={{
                          ...campo,
                          paddingRight: 48,
                        }}
                      />

                      <button
                        type="button"
                        aria-label={
                          mostrarPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                        onClick={() =>
                          setMostrarPassword(
                            !mostrarPassword
                          )
                        }
                        style={{
                          position: "absolute",
                          right: 12,
                          top: "50%",
                          transform:
                            "translateY(-50%)",
                          background:
                            "transparent",
                          border: 0,
                          cursor: "pointer",
                          color: gris,
                          padding: 0,
                        }}
                      >
                        {mostrarPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>
                  </label>
                )}

                {(modo === "registro" ||
                  modo === "nueva-password") && (
                  <label>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 8,
                      }}
                    >
                      Confirmar contraseña
                    </div>

                    <input
                      type={
                        mostrarPassword
                          ? "text"
                          : "password"
                      }
                      value={confirmarPassword}
                      onChange={(e) =>
                        setConfirmarPassword(
                          e.target.value
                        )
                      }
                      placeholder="Repite la contraseña"
                      autoComplete="new-password"
                      required
                      style={campo}
                    />
                  </label>
                )}

                {modo === "registro" && (
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      fontSize: 12,
                      lineHeight: 1.6,
                      background: "#fcf7ed",
                      padding: 12,
                      borderRadius: 10,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={acepta}
                      onChange={(e) =>
                        setAcepta(
                          e.target.checked
                        )
                      }
                      required
                      style={{
                        accentColor: dorado,
                        width: 18,
                        height: 18,
                        flexShrink: 0,
                      }}
                    />

                    Entiendo que esta plataforma
                    es privada y que mi acceso
                    deberá ser autorizado por
                    la administradora.
                  </label>
                )}

                <button
                  type="submit"
                  disabled={ocupado}
                  style={{
                    ...boton,
                    opacity:
                      ocupado ? 0.6 : 1,
                  }}
                >
                  {ocupado ? (
                    <>
                      <RefreshCw size={18} />
                      Procesando...
                    </>
                  ) : modo === "registro" ? (
                    <>
                      <UserRound size={18} />
                      Solicitar acceso
                    </>
                  ) : modo === "recuperar" ? (
                    <>
                      <Mail size={18} />
                      Enviar enlace
                    </>
                  ) : modo === "nueva-password" ? (
                    <>
                      <KeyRound size={18} />
                      Guardar contraseña
                    </>
                  ) : (
                    <>
                      <Lock size={18} />
                      Iniciar sesión
                    </>
                  )}
                </button>
              </form>

              {modo === "login" ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      cambiarModo("recuperar")
                    }
                    style={{
                      background:
                        "transparent",
                      border: 0,
                      color: "#98753e",
                      cursor: "pointer",
                      width: "100%",
                      marginTop: 18,
                      fontSize: 13,
                      textAlign: "center",
                    }}
                  >
                    ¿Has olvidado tu contraseña?
                  </button>

                  <hr
                    style={{
                      border: 0,
                      borderTop:
                        "1px solid #e5e7eb",
                      margin: "24px 0",
                    }}
                  />

                  <p
                    style={{
                      textAlign: "center",
                      color: gris,
                      fontSize: 13,
                    }}
                  >
                    ¿Todavía no tienes cuenta?
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      cambiarModo("registro")
                    }
                    style={botonSecundario}
                  >
                    <UserRound size={18} />

                    Solicitar acceso
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      modo === "nueva-password"
                    ) {
                      void cerrarSesion();
                    } else {
                      cambiarModo("login");
                    }
                  }}
                  style={{
                    ...botonSecundario,
                    marginTop: 20,
                  }}
                >
                  <ArrowLeft size={18} />

                  Volver al inicio de sesión
                </button>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 7,
                  fontSize: 11,
                  color: gris,
                  marginTop: 25,
                  textAlign: "center",
                }}
              >
                <ShieldCheck
                  size={17}
                  color={dorado}
                />

                Plataforma privada.
                Acceso sujeto a autorización.
              </div>
            </>
          )}
        </section>

        <footer
          style={{
            color: "#e5c997",
            textAlign: "center",
            marginTop: 28,
          }}
        >
          <Heart
            size={23}
            color="#c6a46c"
          />

          <p style={{ fontSize: 13 }}>
            Creado con amor para Lucía.
          </p>

          <p
            style={{
              fontFamily: "cursive",
              fontSize: 24,
              color: "#c6a46c",
            }}
          >
            Carol Glez.
          </p>

          <small
            style={{
              fontSize: 11,
              opacity: 0.8,
            }}
          >
            Melilla, calle a calle · 2026
          </small>
        </footer>
      </div>
    </main>
  );
}

function ViewChoice({id}:{id:string}){
 const [view,setView]=useState("compact");
 const [note,setNote]=useState("En este dispositivo");
 const key="vista-v1:"+id;
 function apply(v:string){
 if(v==="normal"||v==="large")document.documentElement.dataset.view=v;
 else delete document.documentElement.dataset.view;
 setView(v);
 }
 useEffect(()=>{
 function read(){try{apply(localStorage.getItem(key)||"compact")}catch{apply("compact")}}
 read();window.addEventListener("storage",read);
 return ()=>{window.removeEventListener("storage",read);delete document.documentElement.dataset.view}
 },[key]);
 function choose(v:string){apply(v);try{localStorage.setItem(key,v);setNote("Guardada en este dispositivo")}catch{setNote("Solo en esta sesión")}}
 return <fieldset className="viewPick"><style>{`
.viewPick{display:block;min-width:0;margin:6px 0 10px;padding:0;border:0;text-align:left;color:inherit;font:600 13px/1.35 system-ui}
.viewPick legend{padding:0 0 6px;font-size:13px;font-weight:650}
.viewPick .sizes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;background:#d9e5ee80;border-radius:10px;padding:3px}
.viewPick .sizes label{position:relative;display:grid;justify-items:center;align-content:center;gap:3px;cursor:pointer;min-height:52px;padding:3px 0;font:600 11px/1.25 system-ui;margin:0;color:inherit;border:1px solid transparent;border-radius:8px}
.viewPick .sizes input[type=radio]{position:absolute;width:100%;height:100%;inset:0;opacity:0;margin:0;cursor:pointer}
.viewPick .sizes label:has(:checked){background:var(--view-accent,#17394f);color:white!important}
.viewPick .sizes label:has(:focus-visible){outline:3px solid #e59629;outline-offset:1px}
.viewPick em{font:650 13px/1.15 system-ui;color:inherit}
.viewPick label:nth-child(2) em{font-size:16px}
.viewPick label:last-child em{font-size:19px}
.viewPick output{display:block;font:400 11px/1.4 system-ui;margin-top:5px;color:inherit}
.campusMenu{max-height:76dvh;overflow:auto}
html[data-view="normal"]{--view-copy:15px;--view-label:14px;--view-heading:18px;--view-pad:13px;--view-gap:10px;--view-hit:41px;--view-big:17px}
html[data-view="large"]{--view-copy:17px;--view-label:16px;--view-heading:21px;--view-pad:17px;--view-gap:14px;--view-hit:46px;--view-big:19px}
html[data-view] body :is(main,.main,#home,#app) :is(.panel,.card,.studyDesk,article,.tile,.module-card,.studyTile,.module,.stat,.studyPlan,.practiceSetup,.stats>div):not(.leaflet-container *){padding:var(--view-pad)!important;min-width:0;overflow-wrap:anywhere}
html[data-view] body :is(main,.main,#home,#app) :is(.cards,.modules,.setupFields,.grid,.tileGrid,.dailyRow,.stats,.examconfig){gap:var(--view-gap)!important}
html[data-view] body :is(main,.main,#home,#app) details:not(.actions details,.leaflet-container *){padding:calc(var(--view-pad) - 4px) var(--view-pad)!important}
html[data-view] body :is(main,.main,#home,#app) :is(p,label,summary,.topic,.tileLabel,.muted,.stamp,.studyDesk,.line,.info,.studyRow,.field,.nav):not(.leaflet-container *, .viewPick *){font-size:var(--view-copy)!important;line-height:1.45!important;overflow-wrap:anywhere}
html[data-view] body :is(main,.main,#home,#app) :is(h3,.module-card h3,.module h2,.tile b,.test h3,.card h2,.studyPlan h2,.practiceSetup h2):not(.leaflet-container *){font-size:var(--view-heading)!important;line-height:1.3!important;overflow-wrap:anywhere}
html[data-view] body :is(main,.main,#home,#app) small:not(.leaflet-container *){font-size:var(--view-label)!important;line-height:1.35}
html[data-view] body :is(main,.main,#home,#app) :is(button,select,input[type="number"],input[type="search"],input[type="date"]):not(.leaflet-container *,.monthGrid *,#days *,.icon-button,.tile,.module-card,.studyTile,.option,.answer,.viewPick *,[aria-label*="zoom" i]){min-height:var(--view-hit)!important;font-size:var(--view-label)!important;line-height:1.3!important;white-space:normal;max-width:100%}
html[data-view] body :is(main,.main,#home,#app) select{height:auto!important;min-width:0}
html[data-view="large"] body :is(.option,.answer){font-size:19px;line-height:1.45}
html[data-view] .shell aside .nav,html[data-view] body>nav button{font-size:var(--view-label)!important;min-height:var(--view-hit)!important}
html[data-view] body .shell aside{overflow-y:auto}
html[data-view] body .modules .module-card{display:flex;flex-direction:column;text-align:center}
html[data-view] body .module-group .modules{grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr))}
html[data-view] body #list .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,165px),1fr))}
html[data-view] body .setupFields .field{min-width:0}
html[data-view] body .studyDesk .deskgrid{grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr))}
@media(max-width:850px){html[data-view] body .shell .cards .test{grid-template-columns:minmax(0,1fr) auto;gap:5px 8px}html[data-view] .shell .cards .test .pdf{display:none}html[data-view] .shell .cards .test>h3,html[data-view] .shell .cards .test>p{grid-column:1}html[data-view] .shell .cards .test>.stamp{grid-area:3/1/4/3}html[data-view] .shell .cards .test>.actions{grid-area:1/2/3/3}}
@media(max-width:600px){html[data-view]{--view-pad:11px;--view-gap:7px}html[data-view] body :is(.stats,.dailyRow,.setupFields,.examconfig){grid-template-columns:minmax(0,1fr)!important}html[data-view] body .stats>div{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}html[data-view] body>nav button{font-size:13px!important;flex-direction:column}html[data-view] body .shell .cards .test>.actions{flex-wrap:wrap}html[data-view] body :is(.line,.studyRow){flex-wrap:wrap}}
@media(pointer:coarse){html[data-view] body :is(main,.main,#app) select{min-height:44px!important;font-size:max(16px,var(--view-copy))!important}}
`}</style><legend>Vista</legend><div className="sizes">{["compact","normal","large"].map((v,i)=><label key={v}><input type="radio" name="studyView" checked={view===v} onChange={()=>choose(v)}/><em aria-hidden="true">Aa</em>{["Compacta","Normal","Ampliada"][i]}</label>)}</div><output aria-live="polite">{note}</output></fieldset>
}
