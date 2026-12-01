import { Link, useLocation } from "react-router-dom";
import styles from './Home.module.css'; // Home.module.css sí tiene las clases contenedor, titulo y texto

// Se muestra cuando la URL no coincide con ninguna ruta (secciones aún no creadas o URLs mal escritas)
export default function NoEncontrado() {
    const { pathname } = useLocation(); // URL que intentó abrir el usuario

    return (
        <section className={styles.contenedor}>
            <h1 className={styles.titulo}>Sección en construcción</h1>
            <p className={styles.texto}>
                La página <code>{pathname}</code> todavía no existe o está en desarrollo.
            </p>

            <p className={styles.texto}>
                {/* "to" es el destino y el texto va entre la apertura y el cierre. */}
                <Link to="/">Volver al inicio</Link>
            </p>
        </section>
    );
}