// Modelo que usará la app (lo que muestran las tarjetas)
export interface ArmaHalo {
    id: number;
    nombre: string;
    descripcion: string;
    imagen: string | null; // URL de la imagen, o null si el artículo no tiene
    categorias: string[]; // Etiquetas descriptivas, p. ej. "UNSC", "Assault rifles"
}

// Tipos internos para la respuesta cruda de la API de MediaWiki (Halopedia)
export interface HalopediaPage {
    pageid: number;
    title: string;
    extract?: string; // Opcional: la API solo manda 20 descripciones por petición
    categories?: Array<{ ns: number; title: string }>; // Categorías a las que pertenece la página
    thumbnail?: {
        source: string; // URL de la imagen
        width: number; // Ancho de la imagen
        height: number; // Alto de la imagen (antes decía "heigth")
    };
}

export interface HalopediaResponse {
    // Si existe, faltan datos: hay que repetir la petición agregando estos parámetros
    continue?: Record<string, string>;
    // MediaWiki puede responder 200 OK pero con un error dentro del JSON
    error?: { code: string; info: string };
    query?: {
        pages?: Record<string, HalopediaPage>; // Respuesta de la fase 2 (detalles)
        categorymembers?: HalopediaMiembro[]; // NUEVO: respuesta de la fase 1 (lista de IDs)
    };
}

// cada elemento que devuelve list= categoriaymembers (fase 1: solo ids y títulos)
export interface HalopediaMiembro {
    pageid: number,
    ns: number,
    title: string
}