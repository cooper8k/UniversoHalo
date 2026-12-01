import { useParams } from "react-router-dom";
import { buscarJuego } from "../data/Juegos";
import { useJuego } from "../hooks/useJuego";
import NoEncontrado from "./NoEncontrado";
import styles from "./PaginaJuego.module.css";
import SeccionJuego from "../components/SeccionJuego";
import GaleriaJuego from "../components/GaleriaJuego";

// UNA sola página para TODOS los juegos: lee el :slug de la URL y muestra ese juego
export default function PaginaJuego() {
    const { slug } = useParams(); // Para /juegos/halo-3 → slug = "halo-3"
    const juego = buscarJuego(slug); // Busca el juego en src/data/juegos.ts

    // Los hooks deben llamarse SIEMPRE, antes de cualquier "return" (regla de React).
    // Si el juego no existe le pasamos undefined y el hook no hace nada.
    const { detalle, cargando, error } = useJuego(juego?.titulo);

    // Slug inexistente (p. ej. /juegos/halo-99) → página "en construcción"
    if (!juego) return <NoEncontrado />;

    return (
        <section className={styles.contenedor}>
            {error && <p className={styles.error}>Error: {error}</p>}

            {cargando && <p className={styles.cargando}>Cargando información de {juego.nombre}...</p>}

            {detalle && (
                <>
                    {/* CABECERA: portada a la izquierda, título e introducción a la derecha */}
                    <header className={styles.cabecera}>
                        {detalle.portada && (
                            <img
                                className={styles.portada}
                                src={detalle.portada}
                                alt={`Portada de ${juego.nombre}`}
                                decoding="async"
                            />
                        )}

                        <div className={styles.resumen}>
                            <span className={styles.grupo}>{juego.grupo}</span>
                            <h1 className={styles.titulo}>{juego.nombre}</h1>

                            {juego.nota && <p className={styles.nota}>{juego.nota}</p>}

                            {/* La intro viene en párrafos separados por "\n" */}
                            {detalle.intro.split("\n").filter(Boolean).map((parrafo, i) => (
                                <p key={i} className={styles.intro}>{parrafo}</p>
                            ))}
                        </div>
                    </header>

                    {/* FICHA TÉCNICA: solo si Halopedia la tiene */}
                    {detalle.ficha.length > 0 ? (
                        <section className={styles.ficha} aria-labelledby="titulo-ficha">
                            <h2 id="titulo-ficha" className={styles.subtitulo}>Ficha técnica</h2>

                            {/* <dl> = lista de definiciones: ideal para pares "etiqueta → valor" */}
                            <dl className={styles.datos}>
                                {detalle.ficha.map((dato) => (
                                    <div key={dato.etiqueta} className={styles.dato}>
                                        <dt>{dato.etiqueta}</dt>
                                        {dato.valores.map((valor, i) => (
                                            <dd key={i}>{valor}</dd>
                                        ))}
                                    </div>
                                ))}
                            </dl>
                        </section>




                    ) : (
                        <p className={styles.sinFicha}>Halopedia no tiene ficha técnica para este juego.</p>
                    )}


                    {/* NUEVO: secciones desplegables. Cada una carga su texto al abrirla. */}
                    {(detalle.secciones.length > 0 || detalle.indiceGaleria) && (
                        <section className={styles.secciones} aria-labelledby="titulo-secciones">
                            <h2 id="titulo-secciones" className={styles.subtitulo}>Más información</h2>

                            {detalle.secciones.map((seccion) => (
                                <SeccionJuego
                                    // La key incluye el juego: al cambiar de juego, React crea secciones
                                    // nuevas (cerradas y vacías) en vez de reutilizar las del juego anterior
                                    key={`${detalle.titulo}-${seccion.indice}`}
                                    tituloJuego={detalle.titulo}
                                    indice={seccion.indice}
                                    titulo={seccion.titulo}
                                    urlArticulo={detalle.url}
                                />
                            ))}

                            {/* NUEVO: la galería va al final, como una sección desplegable más */}
                            {detalle.indiceGaleria && (
                                <GaleriaJuego
                                    key={`${detalle.titulo}-galeria`}
                                    tituloJuego={detalle.titulo}
                                    indice={detalle.indiceGaleria}
                                />
                            )}
                        </section>
                    )}

                    {/* Crédito obligatorio: el contenido de Halopedia usa licencia CC BY-SA */}
                    <p className={styles.fuente}>
                        Contenido en inglés obtenido de{" "}
                        <a href={detalle.url} target="_blank" rel="noopener noreferrer">
                            Halopedia
                        </a>{" "}
                        (licencia CC BY-SA 4.0).
                    </p>
                </>
            )}
        </section>
    );
}