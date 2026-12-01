// Una fila de la ficha técnica, p. ej. { etiqueta: "Plataformas", valores: ["Xbox 360", "PC"] }
export interface DatoFicha {
    etiqueta: string;
    valores: string[]; // Varios valores porque muchos campos traen listas (plataformas, fechas…)
}

// Lo que la página de un juego necesita mostrar
export interface DetalleJuego {
    titulo: string; // Título del artículo en Halopedia
    intro: string; // Introducción en texto plano (en inglés)
    portada: string | null; // URL de la portada, o null si no hay
    ficha: DatoFicha[]; // Ficha técnica; vacía si el artículo no tiene (p. ej. Halo Zero)
    url: string; // Enlace al artículo original (para dar crédito a Halopedia)
    secciones: SeccionIndice[]; // NUEVO: secciones del artículo (solo título; el texto se pide al abrirlas)
    indiceGaleria: string | null; // NUEVO: número de la sección "Gallery", o null si el artículo no tiene
}

// NUEVO: una imagen de la galería
export interface ImagenGaleria {
    miniatura: string; // URL pequeña (~186 px) para la cuadrícula
    miniaturaSrcSet: string; // Versiones 1.5x y 2x de la miniatura, para pantallas de alta densidad
    grande: string; // URL de ~800 px para el visor
    descripcion: string; // Texto debajo de la imagen (en inglés)
}

// NUEVO: las imágenes vienen agrupadas en la wiki ("Logos", "Concept art", "Screenshots"…)
export interface GrupoGaleria {
    titulo: string;
    imagenes: ImagenGaleria[];
}

// NUEVO: una entrada del índice del artículo, p. ej. { indice: "4", titulo: "Gameplay" }
export interface SeccionIndice {
    indice: string; // Número de sección que pide la API (section=4)
    titulo: string;
}

// NUEVO: el contenido de una sección convertido a "bloques" simples y seguros.
// En vez de insertar el HTML de Halopedia en la página, lo pasamos a datos
// y React dibuja cada bloque con sus propias etiquetas.
export type BloqueSeccion =
    | { tipo: "subtitulo"; texto: string }
    | { tipo: "parrafo"; texto: string }
    | { tipo: "lista"; items: string[] };

// Respuesta de action=parse con formatversion=2
export interface HalopediaParseResponse {
    error?: { code: string; info: string };
    parse?: {
        title: string;
        text?: string; // HTML de la sección pedida (cuando prop incluye "text")
        sections?: Array<{ toclevel: number; line: string; index: string }>; // NUEVO: índice (prop "sections")
    };
}