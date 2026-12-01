import { useState } from "react";
import { useHaloArmas } from "../hooks/useHaloArmas";
import ResponsiveSelect from "../components/ResponsiveSelect";
import styles from "./HaloArmas.module.css";

const LIMITE_DESCRIPCION = 140;

export default function HaloArmas() {
    const {
        armasFiltradas,
        tiposDisponibles,
        faccion,
        setFaccion,
        filtroTipo,
        setFiltroTipo,
        cargando,
        error,
    } = useHaloArmas();

    const [expandidas, setExpandidas] = useState<Record<number, boolean>>({});

    const toggleExpandir = (id: number) => {
        setExpandidas((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    return (
        <section className={styles.contenedor}>
            <h2>Arsenal de Halo</h2>

            <div className={styles.filtros}>
                <ResponsiveSelect
                    label="Facción"
                    value={faccion}
                    onChange={setFaccion}
                    options={[
                        { value: "Category:UNSC_infantry_weapons", label: "Armas UNSC" },
                        { value: "Category:Covenant_infantry_weapons", label: "Armas Covenant" },
                        { value: "Category:Forerunner_weapons", label: "Armas Forerunner" },
                        { value: "Category:Jiralhanae_weapons", label: "Armas Jiralhanae" },
                    ]}
                />
                <ResponsiveSelect
                    label="Tipo de arma"
                    value={filtroTipo}
                    onChange={setFiltroTipo}
                    options={tiposDisponibles.map((tipo) => ({ value: tipo, label: tipo }))}
                />
            </div>


            {error && <p className={styles.error}>Error: {error}</p>}

            {cargando ? (
                <p>Cargando armamento...</p>
            ) : (
                <div className={styles.grid}>
                    {armasFiltradas.map((arma) => {
                        const estaExpandida = Boolean(expandidas[arma.id]);
                        const esLarga = arma.descripcion.length > LIMITE_DESCRIPCION;
                        const textoMostrar =
                            estaExpandida || !esLarga
                                ? arma.descripcion
                                : `${arma.descripcion.slice(0, LIMITE_DESCRIPCION).trimEnd()}...`;

                        return (
                            <article key={arma.id} className={styles.tarjeta}>
                                {arma.imagen && (
                                    <img
                                        className={styles.imagen}
                                        src={arma.imagen}
                                        alt={arma.nombre}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                )}
                                <h3 className={styles.titulo}>{arma.nombre}</h3>
                                <p className={styles.clasificacion}>
                                    <strong>Clasificación:</strong> {arma.categorias.join(", ")}
                                </p>
                                <p className={styles.descripcion}>{textoMostrar}</p>

                                {esLarga && (
                                    <button
                                        type="button"
                                        className={styles.botonVerMas}
                                        onClick={() => toggleExpandir(arma.id)}
                                    >
                                        {estaExpandida ? "Ver menos" : "Ver más"}
                                    </button>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}