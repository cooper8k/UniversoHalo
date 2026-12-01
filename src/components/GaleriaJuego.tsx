import { useEffect, useRef, useState } from "react";
import { fetchGaleria } from "../services/JuegosApi";
import type { GrupoGaleria, ImagenGaleria } from "../types/Juego";
import estilosSeccion from "./SeccionJuego.module.css"; // Reutilizamos el estilo del desplegable
import styles from "./GaleriaJuego.module.css";

interface GaleriaJuegoProps {
    tituloJuego: string; // Título del artículo en Halopedia
    indice: string; // Número de la sección "Gallery"
}

// Traducción de los grupos más comunes. Los que no estén aquí se muestran en inglés.
const TRADUCCION_GRUPOS: Record<string, string> = {
    "logos": "Logos",
    "cover art": "Portadas",
    "box art": "Portadas",
    "concept art": "Arte conceptual",
    "screenshots": "Capturas",
    "campaign screenshots": "Capturas de campaña",
    "promotional images": "Material promocional",
    "promotional material": "Material promocional",
    "promotional artwork": "Material promocional",
    "development images": "Imágenes de desarrollo",
    "multiplayer": "Multijugador",
    "key art": "Arte principal",
};

const traducirGrupo = (titulo: string) => TRADUCCION_GRUPOS[titulo.toLowerCase()] ?? titulo;

// Galería desplegable: miniaturas agrupadas + visor para ver cada imagen en grande.
// Igual que las secciones de texto, las imágenes se piden SOLO al abrirla por primera vez.
export default function GaleriaJuego({ tituloJuego, indice }: GaleriaJuegoProps) {
    const [grupos, setGrupos] = useState<GrupoGaleria[] | null>(null);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Posición de la imagen abierta en el visor (null = visor cerrado)
    const [abierta, setAbierta] = useState<number | null>(null);
    const dialogoRef = useRef<HTMLDialogElement>(null);

    // Todas las imágenes en una sola lista, para poder pasar de un grupo al siguiente con las flechas
    const todas: ImagenGaleria[] = grupos?.flatMap((grupo) => grupo.imagenes) ?? [];
    const actual = abierta !== null ? todas[abierta] : null;

    // <dialog> se abre y se cierra con métodos, no con props: lo sincronizamos con el estado "abierta"
    useEffect(() => {
        const dialogo = dialogoRef.current;
        if (!dialogo) return;
        if (abierta !== null && !dialogo.open) dialogo.showModal(); // showModal oscurece el fondo y atrapa el foco
        if (abierta === null && dialogo.open) dialogo.close();
    }, [abierta]);

    const alAbrirOCerrar = async (event: React.ToggleEvent<HTMLDetailsElement>) => {
        if (!event.currentTarget.open || grupos || cargando) return; // Solo la primera vez que se abre

        setCargando(true);
        setError(null);
        try {
            setGrupos(await fetchGaleria(tituloJuego, indice));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setCargando(false);
        }
    };

    // Avanza (+1) o retrocede (-1). El "% todas.length" hace que después de la última vuelva a la primera
    const mover = (paso: number) => {
        setAbierta((i) => (i === null ? null : (i + paso + todas.length) % todas.length));
    };

    const alPresionarTecla = (event: React.KeyboardEvent<HTMLDialogElement>) => {
        if (event.key === "ArrowRight") mover(1);
        if (event.key === "ArrowLeft") mover(-1);
        // Escape ya lo maneja el navegador: cierra el <dialog> y dispara onClose
    };

    return (
        <details className={estilosSeccion.seccion} onToggle={alAbrirOCerrar}>
            <summary className={estilosSeccion.cabecera}>
                Galería{grupos ? ` (${todas.length} imágenes)` : ""}
            </summary>

            <div className={estilosSeccion.contenido}>
                {cargando && <p className={estilosSeccion.mensaje}>Cargando imágenes…</p>}
                {error && <p className={estilosSeccion.error}>Error: {error}</p>}

                {/* La key usa la posición porque algunos juegos repiten el nombre de un grupo */}
                {grupos?.map((grupo, i) => (
                    <div key={i}>
                        <h3 className={estilosSeccion.subtitulo}>{traducirGrupo(grupo.titulo)}</h3>

                        <div className={styles.cuadricula}>
                            {grupo.imagenes.map((imagen) => (
                                // Botón (no un div con onClick) para que se pueda abrir con teclado
                                <button
                                    key={imagen.miniatura}
                                    type="button"
                                    className={styles.miniatura}
                                    onClick={() => setAbierta(todas.indexOf(imagen))}
                                    title={imagen.descripcion}
                                >
                                    <img
                                        src={imagen.miniatura}
                                        srcSet={imagen.miniaturaSrcSet || undefined}
                                        alt={imagen.descripcion}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* VISOR: <dialog> nativo. Con showModal() el navegador oscurece el fondo,
                cierra con Escape y no deja usar la página de atrás mientras está abierto. */}
            <dialog
                ref={dialogoRef}
                className={styles.visor}
                onClose={() => setAbierta(null)} // Se dispara al cerrar con Escape o con close()
                onKeyDown={alPresionarTecla}
                onClick={(event) => {
                    // Clic en el fondo oscuro (fuera del contenido) → cerrar
                    if (event.target === event.currentTarget) setAbierta(null);
                }}
                aria-label="Visor de imágenes"
            >
                {actual && (
                    <figure className={styles.contenidoVisor}>
                        <img className={styles.imagenGrande} src={actual.grande} alt={actual.descripcion} />
                        <figcaption className={styles.descripcion}>
                            {actual.descripcion}
                            <span className={styles.contador}>
                                {abierta! + 1} / {todas.length}
                            </span>
                        </figcaption>

                        <button type="button" className={`${styles.boton} ${styles.cerrar}`}
                            onClick={() => setAbierta(null)} aria-label="Cerrar">✕</button>
                        <button type="button" className={`${styles.boton} ${styles.anterior}`}
                            onClick={() => mover(-1)} aria-label="Imagen anterior">‹</button>
                        <button type="button" className={`${styles.boton} ${styles.siguiente}`}
                            onClick={() => mover(1)} aria-label="Imagen siguiente">›</button>
                    </figure>
                )}
            </dialog>
        </details>
    );
}
