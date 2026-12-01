import styles from "./PiePagina.module.css";

// Enlaces que exigen las licencias / reglas de uso
const REGLAS_MICROSOFT = "https://www.xbox.com/en-US/developers/rules";
const HALOPEDIA = "https://www.halopedia.org/";
const LICENCIA_CC = "https://creativecommons.org/licenses/by-sa/4.0/";

// Pie de página con los avisos legales. Se muestra en TODAS las páginas (está en App.tsx, fuera de <Routes>)
export default function PiePagina() {
    return (
        <footer className={styles.pie}>
            <div className={styles.contenido}>
                {/* 1) Aviso de proyecto fan (en español, para los visitantes) */}
                <p className={styles.destacado}>
                    Universo Halo es un proyecto de fans gratuito y sin fines de lucro. No es un producto
                    oficial ni está afiliado a Microsoft, Halo Studios ni Halopedia.
                </p>

                {/* 2) Crédito a Halopedia: su licencia CC BY-SA exige citar la fuente y la licencia */}
                <p>
                    Textos e imágenes obtenidos de{" "}
                    <a href={HALOPEDIA} target="_blank" rel="noopener noreferrer">Halopedia</a>. Los textos
                    se usan bajo la licencia{" "}
                    <a href={LICENCIA_CC} target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.
                </p>

                {/* 3) Aviso OBLIGATORIO de las "Game Content Usage Rules" de Microsoft.
                    Las reglas piden este texto (en inglés) y un enlace a las reglas, en un lugar fácil de ver. */}
                <p className={styles.legal} lang="en">
                    Halo © Microsoft Corporation. Universo Halo was created under Microsoft's{" "}
                    <a href={REGLAS_MICROSOFT} target="_blank" rel="noopener noreferrer">
                        "Game Content Usage Rules"
                    </a>{" "}
                    using assets from Halo, and it is not endorsed by or affiliated with Microsoft.
                </p>
            </div>
        </footer>
    );
}
