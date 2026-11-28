
"use client";

import { useEffect, useState } from "react";

import {
  Heart,
  Sparkles,
  Mail,
  Trophy,
  Target,
  ShieldCheck,
  RefreshCw,
  X,
} from "lucide-react";

import { obtenerSupabase } from "./AccesoPrivado";

const ID_LUCIA =
  "44e6b679-b20a-4024-a06a-a91dc4b349ca";

/* MENSAJES DIARIOS */

const comienzos = [
  "Buenos días, mi futura policía.",
  "Hoy tienes una nueva oportunidad para acercarte a tu sueño.",
  "Nunca olvides lo mucho que vales.",
  "Cada día estoy más orgullosa de ti.",
  "Confía en todo lo que estás construyendo.",
  "Hoy también creo en ti.",
  "No olvides por qué empezaste.",
  "Tu esfuerzo de hoy será tu recompensa de mañana.",
  "Admiro tu valentía y tu constancia.",
  "Qué bonito es verte luchar por tus sueños.",
  "Cada calle aprendida es una pequeña victoria.",
  "No necesitas hacerlo todo perfecto.",
  "Tienes dentro de ti todo lo necesario para conseguirlo.",
  "Tu futuro merece cada uno de tus esfuerzos.",
  "Estoy deseando verte cumplir tu sueño.",
  "Los días difíciles también forman parte del camino.",
  "Eres mucho más fuerte de lo que imaginas.",
  "No compares tu camino con el de nadie.",
  "Hoy toca seguir creyendo en ti.",
  "Tu ilusión merece llegar muy lejos.",
  "Admiro la persona en la que te estás convirtiendo.",
  "Permítete avanzar a tu propio ritmo.",
  "Algún día mirarás atrás con muchísimo orgullo.",
  "Lo estás haciendo mejor de lo que piensas.",
  "Nunca dejes que una duda sea más grande que tu ilusión.",
  "Cada esfuerzo cuenta, por pequeño que parezca.",
  "Tu constancia está construyendo algo precioso.",
  "Recuerda que descansar también es avanzar.",
  "Hoy quiero recordarte lo especial que eres.",
  "No hay examen que pueda medir todo lo que vales.",
  "Qué suerte poder acompañarte en este camino.",
  "Tienes motivos de sobra para confiar en ti.",
  "Sigue caminando hacia aquello que te hace ilusión.",
  "No tengas miedo de volver a intentarlo.",
  "Los pequeños pasos también llevan muy lejos.",
  "Estoy contigo en cada etapa de este sueño.",
  "Tu dedicación me inspira cada día.",
  "No olvides celebrar todo lo que ya has conseguido.",
  "Hoy puede ser un gran día para aprender.",
  "Tu sueño merece paciencia y cariño.",
  "Eres capaz de superar nuevos retos.",
  "Cada error te enseña algo importante.",
  "Me encanta verte crecer y superarte.",
  "Nunca pierdas esa ilusión que te hace única.",
  "Confía en tu preparación y en tus capacidades.",
  "Tu esfuerzo no pasa desapercibido.",
  "No necesitas correr para llegar lejos.",
  "Hoy es otro capítulo de tu historia.",
  "Estoy orgullosa de cada intento.",
  "Tu plaza es un sueño por el que merece la pena luchar.",
  "Sigue adelante, incluso cuando el camino sea difícil.",
  "No olvides cuidarte mientras persigues tus metas.",
  "Cada mañana trae una nueva posibilidad.",
  "Me emociona imaginarte con tu uniforme.",
  "Tu determinación es una de las cosas que más admiro de ti.",
  "Los nervios no borran todo lo que has aprendido.",
  "Hoy también puedes sorprenderte a ti misma.",
  "No tengas miedo de equivocarte mientras aprendes.",
  "Tu historia está llena de pequeños actos de valentía.",
  "Nunca dudes de lo orgullosa que estoy de ti.",
  "Estás construyendo el futuro que deseas.",
  "Aprender lleva tiempo, y eso está bien.",
  "Qué bonito será recordar todo este esfuerzo.",
  "Tienes derecho a tener días difíciles.",
  "No olvides disfrutar también del camino.",
  "Tu ilusión es una fuerza maravillosa.",
  "Cada página estudiada suma.",
  "Sigue siendo esa persona que lucha por lo que quiere.",
  "No importa cuántas veces necesites intentarlo.",
  "Hoy quiero que te regales un poquito de confianza.",
  "Tu sueño tiene nombre y merece una oportunidad.",
  "Me encanta compartir contigo esta etapa.",
  "Nunca olvides que eres maravillosa, con plaza o sin ella.",
];

const finales = [
  "Sigue adelante, que yo seguiré creyendo en ti.",
  "Estoy deseando abrazarte el día que consigas tu plaza.",
  "Recuerda que no tienes que recorrer este camino sola.",
  "Pase lo que pase, siempre tendrás mi cariño y mi apoyo.",
  "Un sueño, una meta, una plaza. Y muchísimo amor en el camino.",
];

const mensajesDiarios = Array.from(
  { length: 365 },
  (_, indice) => {
    const comienzo =
      comienzos[indice % comienzos.length];

    const final =
      finales[
        Math.floor(indice / comienzos.length) %
          finales.length
      ];

    return `${comienzo} ${final}`;
  }
);

/* RINCON DE MENSAJES PERSONALES */

const mensajesEspeciales = [
  "Algún día recorrerás estas calles con el uniforme por el que tanto estás luchando. Espero estar ahí para verte sonreír y recordar todo lo que has conseguido.",

  "He creado este pequeño rincón pensando en ti, para que incluso cuando no esté a tu lado puedas sentir que te acompaño.",

  "No necesitas conseguir una plaza para que esté orgullosa de ti. Ya lo estoy por la persona que eres y por la valentía con la que persigues tus sueños.",

  "Si algún día olvidas de lo que eres capaz, vuelve aquí. Yo te lo recordaré todas las veces que haga falta.",

  "Ojalá pudiera quitarte todos los nervios, todas las dudas y todos los miedos. Mientras tanto, quiero regalarte mi confianza en ti.",

  "Cuando estés cansada, recuerda que puedes descansar sin renunciar a tus sueños. Mañana será otra oportunidad.",

  "No quiero que una mala nota te haga olvidar todas las cosas maravillosas que hay en ti.",

  "Detrás de cada calle que aprendes hay un futuro que estás construyendo. Y yo quiero estar ahí para verlo.",

  "Me hace muchísima ilusión imaginarte el día que recibas esa noticia que tanto deseas.",

  "Si pudiera regalarte algo para esta oposición, sería la capacidad de verte con los mismos ojos con los que yo te veo.",

  "Nunca olvides que tu valor no depende de un examen, de una nota ni de una plaza.",

  "En los días buenos celebraré contigo. En los difíciles, tendrás todo mi apoyo.",

  "Cada vez que abras esta página, quiero que recuerdes que alguien la hizo pensando en ti y en tu felicidad.",

  "No importa si hoy has aprendido diez calles o solamente una. Todo aprendizaje merece ser celebrado.",

  "Estoy orgullosa de tu esfuerzo, de tu ilusión y de todas esas veces que decides seguir intentándolo.",

  "Qué bonito será verte cumplir aquello que hoy parece tan lejano.",

  "No permitas que un mal día te haga olvidar todos los buenos que están por llegar.",

  "Quiero que disfrutes de este camino sin olvidar lo importante que es cuidarte.",

  "Tu sueño es tuyo, pero acompañarte mientras lo persigues es un regalo para mí.",

  "Cuando necesites fuerzas, recuerda que tienes a alguien que cree profundamente en ti.",

  "Si hoy las cosas no salen como esperabas, mañana puedes volver a intentarlo. Yo seguiré estando orgullosa de ti.",

  "Eres mucho más que una opositora. Eres una persona maravillosa que merece ser feliz durante el camino.",

  "No hay calle, mapa ni examen que pueda cambiar todo lo que significas para mí.",

  "Estoy deseando que llegue ese día en el que puedas decir: lo conseguí.",

  "Ojalá esta página consiga sacarte una sonrisa incluso en tus días más complicados.",

  "Cada pequeño detalle de este rincón está hecho con la ilusión de ayudarte a conseguir tu sueño.",

  "No tengas prisa. Las cosas importantes también necesitan tiempo.",

  "Recuerda que puedes tener miedo y seguir siendo valiente.",

  "Admiro tus ganas de superarte, pero también quiero que sepas que no tienes que ser perfecta.",

  "Sigue luchando por lo que te hace feliz. Yo seguiré celebrando cada uno de tus pasos.",

  "Mi futura policía, nunca olvides que te quiero muchísimo.",
];

/* MENSAJES SEGUN RESULTADOS */

const mensajesAprobado = [
  "¡Lo estás consiguiendo! Estoy muy orgullosa de ti y de todo tu esfuerzo.",

  "Otra pequeña victoria que te acerca a tu sueño. Disfrútala, te la has ganado.",

  "Mira todo lo que eres capaz de conseguir cuando confías en ti.",

  "¡Enhorabuena, futura policía! Sigue construyendo ese futuro tan bonito.",

  "Cada buena nota es una prueba de todo lo que estás aprendiendo.",
];

const mensajesSuspenso = [
  "Una mala nota no define todo lo que vales. Confío en ti y en tu capacidad para seguir aprendiendo.",

  "Hoy no ha salido como querías, pero eso no borra todo tu esfuerzo.",

  "Los errores también forman parte del aprendizaje. Date tiempo y vuelve a intentarlo cuando estés preparada.",

  "No tienes que demostrarme nada. Estoy orgullosa de ti igualmente.",

  "Un resultado no decide tu futuro. Sigue cuidándote y confiando en ti.",
];

const mensajesPerfecto = [
  "¡Un diez! Qué orgullosa estoy de ti, mi futura policía.",

  "¡Todas las calles correctas! Disfruta de este momento, porque te lo has ganado.",

  "¡Lo has clavado! Qué bonito es ver cómo tu esfuerzo se convierte en resultados.",
];

const mensajesObjetivo = [
  "¡Objetivo cumplido! Otro pequeño paso hacia tu gran sueño.",

  "Hoy puedes sentirte orgullosa de haber cumplido lo que te propusiste.",

  "Cada objetivo conseguido suma. Sigue así, futura policía.",

  "¡Una pequeña victoria más! No olvides celebrarla.",

  "Tu constancia está dando sus frutos. Estoy muy orgullosa de ti.",
];

/* COMPROBAR SI ES LA CUENTA DE LUCIA */

function useEsLucia() {
  const [esLucia, setEsLucia] = useState(false);

  useEffect(() => {
    let activo = true;
    let version = 0;

    const supabase = obtenerSupabase();

    async function comprobarUsuario() {
      const comprobacion = ++version;

      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (
          activo &&
          comprobacion === version
        ) {
          setEsLucia(
            !error && user?.id === ID_LUCIA
          );
        }
      } catch {
        if (
          activo &&
          comprobacion === version
        ) {
          setEsLucia(false);
        }
      }
    }

    void comprobarUsuario();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento) => {
        if (evento === "SIGNED_OUT") {
          version++;
          setEsLucia(false);
        } else {
          window.setTimeout(() => {
            if (activo) {
              void comprobarUsuario();
            }
          }, 0);
        }
      }
    );

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  return esLucia;
}

/* ELEGIR MENSAJE DEL DIA */

function obtenerIndiceDiario() {
  const hoy = new Date();

  const fecha = Date.UTC(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate()
  );

  const referencia = Date.UTC(2026, 0, 1);

  const dias = Math.floor(
    (fecha - referencia) / 86400000
  );

  return (
    (dias % mensajesDiarios.length) +
    mensajesDiarios.length
  ) % mensajesDiarios.length;
}

function obtenerMensajeAleatorio(
  mensajes: string[]
) {
  return mensajes[
    Math.floor(Math.random() * mensajes.length)
  ];
}

/* FIRMA PERSONAL */

function FirmaCarol() {
  return (
    <div
      style={{
        marginTop: 16,
        color: "#e5c997",
        textAlign: "right",
        fontFamily: "cursive",
        fontSize: 21,
      }}
    >
      Con todo mi amor,
      <br />
      Carol Glez. ♡
    </div>
  );
}

/* MENSAJE DIARIO EN LA PORTADA */

export function MensajeDiarioLucia() {
  const esLucia = useEsLucia();

  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    function actualizarMensaje() {
      setMensaje(
        mensajesDiarios[obtenerIndiceDiario()]
      );
    }

    actualizarMensaje();

    const intervalo = window.setInterval(
      actualizarMensaje,
      60000
    );

    return () => {
      window.clearInterval(intervalo);
    };
  }, []);

  if (!esLucia || !mensaje) return null;

  return (
    <section
      style={{
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(135deg, #142b40, #294c68)",
        color: "#ffffff",
        border: "1px solid #c6a46c",
        borderRadius: 20,
        padding: "24px 26px",
        marginBottom: 24,
        boxShadow:
          "0 8px 24px rgba(20,43,64,0.12)",
      }}
    >
      <Heart
        size={140}
        aria-hidden="true"
        style={{
          position: "absolute",
          right: -25,
          top: -25,
          opacity: 0.045,
          color: "#ffffff",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          color: "#e5c997",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1.8,
          marginBottom: 15,
        }}
      >
        <Heart size={20} />

        UN MENSAJE PARA TI, LUCÍA
      </div>

      <p
        style={{
          fontSize: "clamp(17px, 2.2vw, 21px)",
          fontStyle: "italic",
          lineHeight: 1.7,
          margin: 0,
          color: "#ffffff",
        }}
      >
        «{mensaje}»
      </p>

      <FirmaCarol />

      <div
        style={{
          fontSize: 11,
          color: "#e5c997",
          opacity: 0.85,
          marginTop: 12,
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Sparkles size={14} />

        Cada día, un mensaje nuevo para ti.
      </div>
    </section>
  );
}

/* RINCON SECRETO */

export function RinconSecretoLucia() {
  const esLucia = useEsLucia();

  const [abierto, setAbierto] = useState(false);

  const [indice, setIndice] = useState(-1);

  function abrirMensaje() {
    setIndice(
      Math.floor(
        Math.random() * mensajesEspeciales.length
      )
    );

    setAbierto(true);
  }

  function siguienteMensaje() {
    setIndice((anterior) => {
      const desplazamiento =
        1 +
        Math.floor(
          Math.random() *
            (mensajesEspeciales.length - 1)
        );

      return (
        (anterior + desplazamiento) %
        mensajesEspeciales.length
      );
    });
  }

  if (!esLucia) return null;

  return (
    <section
      style={{
        background:
          "linear-gradient(145deg, #142b40, #294c68)",
        border: "1px solid #c6a46c",
        borderRadius: 22,
        color: "#ffffff",
        padding: 28,
        textAlign: "center",
        marginTop: 28,
        boxShadow:
          "0 8px 25px rgba(20,43,64,0.12)",
      }}
    >
      <div
        style={{
          width: 65,
          height: 65,
          margin: "0 auto 15px",
          borderRadius: "50%",
          background: "rgba(229,201,151,0.12)",
          border: "1px solid #c6a46c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Mail size={31} color="#e5c997" />
      </div>

      <div
        style={{
          color: "#e5c997",
          fontSize: 11,
          letterSpacing: 2,
          fontWeight: 700,
        }}
      >
        NUESTRO PEQUEÑO RINCÓN
      </div>

      <h2
        style={{
          color: "#ffffff",
          fontSize: 24,
          margin: "12px 0",
        }}
      >
        Para ti, mi futura policía
      </h2>

      {!abierto ? (
        <>
          <p
            style={{
              color: "#e5c997",
              lineHeight: 1.7,
              maxWidth: 550,
              margin: "0 auto 22px",
            }}
          >
            Para esos días en los que necesites
            fuerzas, una sonrisa o recordar
            lo mucho que creo en ti.
          </p>

          <button
            onClick={abrirMensaje}
            style={{
              background: "#e5c997",
              color: "#142b40",
              border: 0,
              borderRadius: 12,
              padding: "13px 22px",
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              gap: 9,
              cursor: "pointer",
            }}
          >
            <Heart size={19} />

            Abrir mi mensaje
          </button>
        </>
      ) : (
        <>
          <div
            aria-live="polite"
            style={{
              position: "relative",
              background:
                "rgba(255,255,255,0.07)",
              border:
                "1px solid rgba(229,201,151,0.3)",
              borderRadius: 16,
              padding: 24,
              maxWidth: 700,
              margin: "20px auto",
            }}
          >
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar mensaje"
              style={{
                position: "absolute",
                right: 9,
                top: 9,
                border: 0,
                background: "transparent",
                color: "#e5c997",
                cursor: "pointer",
                padding: 5,
              }}
            >
              <X size={19} />
            </button>

            <Heart
              size={24}
              color="#e5c997"
            />

            <p
              style={{
                fontSize: 19,
                lineHeight: 1.8,
                fontStyle: "italic",
                color: "#ffffff",
              }}
            >
              «{mensajesEspeciales[indice]}»
            </p>

            <FirmaCarol />
          </div>

          <button
            onClick={siguienteMensaje}
            style={{
              background: "#e5c997",
              color: "#142b40",
              border: 0,
              borderRadius: 12,
              padding: "12px 20px",
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={17} />

            Leer otro mensaje
          </button>
        </>
      )}

      <p
        style={{
          color: "#e5c997",
          fontSize: 11,
          marginTop: 20,
          marginBottom: 0,
        }}
      >
        Hecho especialmente para ti. ♡
      </p>
    </section>
  );
}

/* MOTIVACION DESPUES DEL SIMULACRO */

export function MotivacionResultado({
  nota,
}: {
  nota: number;
}) {
  const esLucia = useEsLucia();

  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    if (!Number.isFinite(nota)) {
      setMensaje("");
      return;
    }

    if (nota >= 10) {
      setMensaje(
        obtenerMensajeAleatorio(
          mensajesPerfecto
        )
      );
    } else if (nota >= 5) {
      setMensaje(
        obtenerMensajeAleatorio(
          mensajesAprobado
        )
      );
    } else {
      setMensaje(
        obtenerMensajeAleatorio(
          mensajesSuspenso
        )
      );
    }
  }, [nota]);

  if (!esLucia || !mensaje) return null;

  const Icon = nota >= 5 ? Trophy : Heart;

  return (
    <section
      style={{
        background:
          "linear-gradient(135deg, #142b40, #294c68)",
        border: "1px solid #c6a46c",
        borderRadius: 18,
        padding: 25,
        margin: "22px 0",
        textAlign: "center",
        color: "#ffffff",
      }}
    >
      <Icon
        size={35}
        color="#e5c997"
      />

      <h3
        style={{
          color: "#e5c997",
          margin: "12px 0",
        }}
      >
        {nota >= 10
          ? "¡Eres increíble!"
          : nota >= 5
          ? "¡Sigue así, futura policía!"
          : "Siempre creo en ti"}
      </h3>

      <p
        style={{
          fontSize: 17,
          lineHeight: 1.7,
          fontStyle: "italic",
          color: "#ffffff",
        }}
      >
        «{mensaje}»
      </p>

      <FirmaCarol />
    </section>
  );
}

/* MOTIVACION AL COMPLETAR OBJETIVOS */

export function MotivacionObjetivo({
  completado,
}: {
  completado: boolean;
}) {
  const esLucia = useEsLucia();

  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    if (completado) {
      setMensaje(
        obtenerMensajeAleatorio(
          mensajesObjetivo
        )
      );
    } else {
      setMensaje("");
    }
  }, [completado]);

  if (
    !esLucia ||
    !completado ||
    !mensaje
  ) {
    return null;
  }

  return (
    <section
      aria-live="polite"
      style={{
        background: "#142b40",
        border: "1px solid #c6a46c",
        borderRadius: 16,
        padding: 22,
        margin: "18px 0",
        color: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          color: "#e5c997",
        }}
      >
        <Target size={26} />

        <strong>¡Objetivo conseguido!</strong>

        <ShieldCheck size={20} />
      </div>

      <p
        style={{
          color: "#ffffff",
          fontStyle: "italic",
          lineHeight: 1.7,
        }}
      >
        «{mensaje}»
      </p>

      <FirmaCarol />
    </section>
  );
}

/* COMPONENTE PRINCIPAL */

export default function MotivacionLucia() {
  return (
    <>
      <MensajeDiarioLucia />

      <RinconSecretoLucia />
    </>
  );
}
