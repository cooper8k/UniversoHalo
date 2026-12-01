import { useState } from "react";
import { useHaloArmas } from "../hooks/useHaloArmas";
import ResponsiveSelect from "../components/ResponsiveSelect";
import styles from "./HaloArmas.module.css"; // Puedes reutilizar el mismo CSS

const LIMITE_DESCRIPCION = 140;

export default function HaloNaves() {
    const {
        armasFiltradas: navesFiltradas,
        tiposDisponibles,
        faccion,
        setFaccion,
        filtroTipo,
        setFiltroTipo,
        cargando,
        error,
    } = useHaloArmas("Category:Ships");

    const [expandidas, setExpandidas] = useState<Record<number, boolean>>({});

    const toggleExpandir = (id: number) => {
        setExpandidas((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    return (
        <section className={styles.contenedor}>
            <h2>Flota y Naves de Halo</h2>

            <div className={styles.filtros}>
                <ResponsiveSelect
                    label="Facción"
                    value={faccion}
                    onChange={setFaccion}
                    options={[
                        { value: "Category:Ships", label: "Todas las Naves (General)" },
                        { value: "Category:UNSC_ships", label: "Naves UNSC" },
                        { value: "Category:Covenant_ships", label: "Naves Covenant" },
                        { value: "Category:Forerunner_ships", label: "Naves Forerunner" },
                        { value: "Category:Banished_ships", label: "Naves Desterrados" },
                    ]}
                />
                <ResponsiveSelect
                    label="Clase de nave"
                    value={filtroTipo}
                    onChange={setFiltroTipo}
                    options={tiposDisponibles.map((tipo) => ({ value: tipo, label: tipo }))}
                />
            </div>

            {error && <p className={styles.error}>Error: {error}</p>}

            {cargando ? (
                <p>Cargando flota espacial...</p>
            ) : (
                <div className={styles.grid}>
                    {navesFiltradas.map((nave) => {
                        const estaExpandida = Boolean(expandidas[nave.id]);
                        const esLarga = nave.descripcion.length > LIMITE_DESCRIPCION;
                        const textoMostrar =
                            estaExpandida || !esLarga
                                ? nave.descripcion
                                : `${nave.descripcion.slice(0, LIMITE_DESCRIPCION).trimEnd()}...`;

                        return (
                            <article key={nave.id} className={styles.tarjeta}>
                                {nave.imagen && (
                                    <img
                                        className={styles.imagen}
                                        src={nave.imagen}
                                        alt={nave.nombre}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                )}
                                <h3 className={styles.titulo}>{nave.nombre}</h3>
                                <p className={styles.clasificacion}>
                                    <strong>Clasificación:</strong> {nave.categorias.join(", ")}
                                </p>
                                <p className={styles.descripcion}>{textoMostrar}</p>

                                {esLarga && (
                                    <button
                                        type="button"
                                        className={styles.botonVerMas}
                                        aria-expanded={estaExpandida}
                                        onClick={() => toggleExpandir(nave.id)}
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
