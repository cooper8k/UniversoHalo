import { useState } from "react";
import { fetchSeccion } from "../services/JuegosApi";
import type { BloqueSeccion } from "../types/Juego";
import styles from "./SeccionJuego.module.css";

interface SeccionJuegoProps {
    tituloJuego: string; // Título del artículo en Halopedia (p. ej. "Halo 3")
    indice: string; // Número de sección para la API (p. ej. "4")
    titulo: string; // Título visible de la sección (p. ej. "Gameplay")
    urlArticulo: string; // Para el enlace "ver en Halopedia" si la sección queda vacía
}

// Una sección desplegable. Usa <details>/<summary>, que el navegador ya sabe abrir y cerrar
// (funciona con teclado y lectores de pantalla sin código extra).
// El texto se pide a la API SOLO la primera vez que el usuario la abre.
export default function SeccionJuego({ tituloJuego, indice, titulo, urlArticulo }: SeccionJuegoProps) {
    const [bloques, setBloques] = useState<BloqueSeccion[] | null>(null); // null = todavía no se cargó
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // onToggle se dispara cada vez que se abre o se cierra el <details>
    const alAbrirOCerrar = async (event: React.ToggleEvent<HTMLDetailsElement>) => {
        const abierto = event.currentTarget.open;
        if (!abierto || bloques || cargando) return; // Solo cargamos al abrir, y una sola vez

        setCargando(true);
        setError(null);
        try {
            setBloques(await fetchSeccion(tituloJuego, indice));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    };

    return (
        <details className={styles.seccion} onToggle={alAbrirOCerrar}>
            <summary className={styles.cabecera}>{titulo}</summary>

            <div className={styles.contenido}>
                {cargando && <p className={styles.mensaje}>Cargando…</p>}
                {error && <p className={styles.error}>Error: {error}</p>}

                {/* Sección que solo tenía tablas o imágenes: no quedó texto para mostrar */}
                {bloques?.length === 0 && (
                    <p className={styles.mensaje}>
                        Esta sección solo contiene tablas o imágenes.{" "}
                        <a href={urlArticulo} target="_blank" rel="noopener noreferrer">
                            Verla en Halopedia
                        </a>
                    </p>
                )}

                {/* Cada bloque se dibuja con su etiqueta. Usamos el índice como key porque
                    la lista nunca cambia de orden una vez cargada. */}
                {bloques?.map((bloque, i) => {
                    if (bloque.tipo === "subtitulo") {
                        return <h3 key={i} className={styles.subtitulo}>{bloque.texto}</h3>;
                    }
                    if (bloque.tipo === "parrafo") {
                        return <p key={i} className={styles.parrafo}>{bloque.texto}</p>;
                    }
                    return (
                        <ul key={i} className={styles.lista}>
                            {bloque.items.map((item, j) => (
                                <li key={j}>{item}</li>
                            ))}
                        </ul>
                    );
                })}
            </div>
        </details>
    );
}