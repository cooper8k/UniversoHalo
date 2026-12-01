import styles from './Home.module.css'; // CSS Module: los estilos ya no se filtran a otras páginas

export default function Home() {
    return (
        <section className={styles.contenedor}>
            {/* Un solo título principal (h1) */}
            <h1 className={styles.titulo}>
                Explora el universo de <span className={styles.destacado}>Halo</span> desde una nueva perspectiva
            </h1>
            {/* Texto normal va en <p>, no en <h2>: los h2 son para subtítulos */}
            <p className={styles.texto}>
                Universo Halo es un proyecto en <span className={styles.destacado}>DESARROLLO</span> por fans para descubrir armas, naves y facciones
                de una forma más visual y atractiva. Reúne información basada en recursos de Halopedia
                y la presenta mediante fichas con imágenes, descripciones y clasificaciones fáciles de
                explorar.
            </p>
            <p className={styles.texto}>
                Filtra el contenido por facción o tipo y encuentra nuevos detalles del universo de Halo
                a tu propio ritmo. La idea es ofrecer una manera diferente de acercarse a esta
                información: más clara, dinámica y cómoda de recorrer.
            </p>

            {/* Aviso legal: es texto pequeño, no un encabezado */}
            <p className={styles.aviso}>
                Proyecto fan no oficial, sin afiliación con Microsoft ni Halopedia.
            </p>
        </section>
    );
}