import type { HalopediaResponse } from "../types/Halo";
import type {
    BloqueSeccion,
    DatoFicha,
    DetalleJuego,
    GrupoGaleria,
    HalopediaParseResponse,
    ImagenGaleria,
    SeccionIndice,
} from "../types/Juego";

const BASE_URL = "https://www.halopedia.org/api.php";

// Etiquetas de la ficha de Halopedia (en inglés) → texto que mostramos (en español).
// Solo se muestran las que estén aquí; las demás (p. ej. "Rating(s)") se ignoran.
// El orden de este objeto es el orden en que aparecen en la página.
const ETIQUETAS: Record<string, string> = {
    "Release date(s)": "Lanzamiento",
    "Platform(s)": "Plataformas",
    "Developer(s)": "Desarrollador",
    "Primary developer": "Desarrollador", // Algunos juegos usan este nombre en vez de "Developer(s)"
    "Support developer(s)": "Desarrollo de apoyo",
    "Publisher(s)": "Distribuidora",
    "Genre(s)": "Género",
    "Mode(s)": "Modos de juego",
    "Engine": "Motor gráfico",
    "Writer(s)": "Guion",
    "Composer(s)": "Música",
};

// Caché en memoria: si vuelves a un juego que ya abriste, aparece al instante
const cache = new Map<string, Promise<DetalleJuego>>();

// Hace UNA petición a la API. <T> permite usarla con distintos tipos de respuesta.
async function pedirApi<T extends { error?: { info: string } }>(params: Record<string, string>): Promise<T> {
    const url = `${BASE_URL}?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;

    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error("No se pudo conectar con Halopedia");

    const datos: T = await respuesta.json();
    if (datos.error) throw new Error(`Halopedia respondió con un error: ${datos.error.info}`);
    return datos;
}

// Convierte el HTML de la ficha (tabla "infobox") en una lista de { etiqueta, valores }.
// DOMParser crea un documento aparte que NO ejecuta scripts ni se muestra en pantalla,
// así que es una forma segura de leer HTML externo.
function extraerFicha(html: string): DatoFicha[] {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const tabla = doc.querySelector("table.infobox");
    if (!tabla) return []; // Algunos artículos (p. ej. Halo Zero) no tienen ficha

    // Quitamos las referencias [1], [2]… (van dentro de <sup>) y estilos incrustados
    tabla.querySelectorAll("sup, style, script").forEach((nodo) => nodo.remove());
    // Convertimos saltos de línea y elementos de lista en "\n" para separar los valores
    tabla.querySelectorAll("br").forEach((br) => br.replaceWith(doc.createTextNode("\n")));
    tabla.querySelectorAll("li").forEach((li) => li.append(doc.createTextNode("\n")));

    // Usamos un Map para juntar etiquetas que se traducen igual ("Developer(s)" y "Primary developer")
    const datos = new Map<string, string[]>();

    tabla.querySelectorAll("tr").forEach((fila) => {
        // En cada fila: una celda con la etiqueta ("Platform(s):") y otra con el valor
        const original = fila.querySelector("td.infoboxlabel")?.textContent?.trim().replace(/:$/, "");
        const celda = fila.querySelector("td.infoboxcell");
        const etiqueta = original ? ETIQUETAS[original] : undefined;
        if (!etiqueta || !celda) return; // Fila sin etiqueta conocida → la saltamos

        const valores = (celda.textContent ?? "")
            .split("\n")
            .map((texto) => texto.replace(/\s+/g, " ").trim()) // Une espacios repetidos
            .filter(Boolean); // Quita líneas vacías

        if (valores.length) datos.set(etiqueta, [...(datos.get(etiqueta) ?? []), ...valores]);
    });

    // Ordenamos según el orden de ETIQUETAS (sin repetir las que se traducen igual)
    const orden = [...new Set(Object.values(ETIQUETAS))];
    return orden
        .filter((etiqueta) => datos.has(etiqueta))
        .map((etiqueta) => ({ etiqueta, valores: datos.get(etiqueta)! }));
}

async function cargarJuego(titulo: string): Promise<DetalleJuego> {
    // Las tres peticiones son independientes, así que las lanzamos AL MISMO TIEMPO
    const [resumen, seccion0, indice] = await Promise.all([
        // 1) Introducción en texto plano + portada
        pedirApi<HalopediaResponse>({
            action: "query",
            titles: titulo,
            redirects: "1",
            prop: "extracts|pageimages",
            exintro: "1",
            explaintext: "1",
            pithumbsize: "600",
        }),
        // 2) HTML de la sección 0 (la parte de arriba del artículo, donde está la ficha)
        pedirApi<HalopediaParseResponse>({
            action: "parse",
            page: titulo,
            redirects: "1",
            prop: "text",
            section: "0",
            disableeditsection: "1",
            formatversion: "2", // Con la versión 2, "text" llega como string directo
        }),
        // 3) NUEVO: índice de secciones (solo títulos, es una respuesta muy liviana)
        pedirApi<HalopediaParseResponse>({
            action: "parse",
            page: titulo,
            redirects: "1",
            prop: "sections",
            formatversion: "2",
        }),
    ]);

    const pagina = Object.values(resumen.query?.pages ?? {})[0];
    if (!pagina) throw new Error(`No se encontró "${titulo}" en Halopedia`);

    return {
        titulo: pagina.title,
        intro: pagina.extract?.trim() || "Sin descripción disponible.",
        portada: pagina.thumbnail?.source ?? null,
        ficha: extraerFicha(seccion0.parse?.text ?? ""),
        url: `https://www.halopedia.org/${encodeURIComponent(pagina.title.replace(/ /g, "_"))}`,
        secciones: filtrarSecciones(indice.parse?.sections ?? []),
        // NUEVO: buscamos la sección "Gallery" (nivel 1) para mostrarla aparte como galería de imágenes
        indiceGaleria:
            indice.parse?.sections?.find((s) => s.toclevel === 1 && s.line === "Gallery")?.index ?? null,
    };
}


// =====================================================================
// NUEVO: SECCIONES DEL ARTÍCULO (Synopsis, Gameplay, Development…)
// =====================================================================

// Secciones que NO mostramos: son listas de enlaces, referencias o imágenes.
// "Appearances" se oculta porque es una lista gigante (en Halo Infinite tiene 820 elementos).
// Si quieres verla, bórrala de esta lista.
const SECCIONES_OCULTAS = [
    "Appearances",
    "Gallery",
    "Notes",
    "Sources",
    "See also",
    "Related links",
    "External links",
];

// Caché de secciones ya cargadas. La clave junta juego y sección: "Halo 3#4"
const cacheSecciones = new Map<string, Promise<BloqueSeccion[]>>();

// Deja solo las secciones principales (nivel 1) que nos interesan
function filtrarSecciones(
    secciones: NonNullable<NonNullable<HalopediaParseResponse["parse"]>["sections"]>
): SeccionIndice[] {
    return secciones
        // toclevel 1 = secciones principales (las subsecciones vienen dentro de ellas)
        // index numérico: los que empiezan con "T-" vienen de plantillas y la API no los entrega sueltos
        .filter((s) => s.toclevel === 1 && /^\d+$/.test(s.index))
        // Algunos títulos traen HTML (p. ej. "<i>Halo 3: ODST</i>"): lo quitamos
        .map((s) => ({ indice: s.index, titulo: s.line.replace(/<[^>]+>/g, "").trim() }))
        .filter((s) => !SECCIONES_OCULTAS.includes(s.titulo));
}

// Avisos internos de la wiki que no aportan al lector:
// "Main article: …", "For more information on …", "This section is a stub. You can help Halopedia…"
const AVISOS_WIKI = /^(main articles?:|for more information|see also:|this (section|article) (is a stub|needs|does not))/i;

// Limpia el texto de un elemento: une espacios y saltos de línea repetidos.
// Si es un aviso de la wiki, devuelve "" para que se descarte como si estuviera vacío.
function textoLimpio(elemento: Element): string {
    const texto = (elemento.textContent ?? "").replace(/\s+/g, " ").trim();
    return AVISOS_WIKI.test(texto) ? "" : texto;
}

// Elementos que saltamos por completo: tablas, imágenes, galerías, índices, cajas de navegación…
const SELECTOR_IGNORADOS =
    "table, figure, img, .thumb, .gallery, .toc, .navbox, .mw-references-wrap, .reflist, .noprint, .mw-empty-elt, sup, style, script";

// Convierte el HTML de una sección en bloques { subtitulo | parrafo | lista }.
// Igual que con la ficha, DOMParser no ejecuta nada: solo leemos el texto.
function convertirSeccion(html: string): BloqueSeccion[] {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll(SELECTOR_IGNORADOS).forEach((nodo) => nodo.remove());

    const bloques: BloqueSeccion[] = [];

    // Recorre los elementos en orden y decide qué bloque crear según la etiqueta
    const recorrer = (padre: Element) => {
        for (const el of Array.from(padre.children)) {
            const etiqueta = el.tagName.toLowerCase();

            // El <h2> es el título de la sección: ya lo mostramos nosotros.
            // (Las versiones nuevas de MediaWiki envuelven los títulos en <div class="mw-heading mw-heading2">)
            if (etiqueta === "h2" || el.classList.contains("mw-heading2")) continue;

            if (/^h[3-6]$/.test(etiqueta) || el.classList.contains("mw-heading")) {
                // Subtítulo: <h3>…<h6>, o su envoltorio <div class="mw-heading">
                const texto = textoLimpio(el);
                if (texto) bloques.push({ tipo: "subtitulo", texto });
            } else if (etiqueta === "p" || etiqueta === "blockquote") {
                const texto = textoLimpio(el);
                if (texto) bloques.push({ tipo: "parrafo", texto });
            } else if (etiqueta === "ul" || etiqueta === "ol") {
                // Todos los <li>, incluidos los anidados, como elementos de una sola lista
                const items = Array.from(el.querySelectorAll("li"))
                    .map((li) => {
                        // Quitamos las sublistas del clon para no repetir su texto en el elemento padre
                        const copia = li.cloneNode(true) as Element;
                        copia.querySelectorAll("ul, ol").forEach((sub) => sub.remove());
                        return textoLimpio(copia);
                    })
                    .filter(Boolean);
                if (items.length) bloques.push({ tipo: "lista", items });
            } else if (etiqueta === "dl") {
                // Listas de definición: <dt> funciona como subtítulo pequeño y <dd> como párrafo
                for (const item of Array.from(el.children)) {
                    const texto = textoLimpio(item);
                    if (!texto) continue;
                    bloques.push(
                        item.tagName.toLowerCase() === "dt"
                            ? { tipo: "subtitulo", texto }
                            : { tipo: "parrafo", texto }
                    );
                }
            } else {
                // Cualquier otro contenedor (div, section…): miramos lo que tiene dentro
                recorrer(el);
            }
        }
    };

    recorrer(doc.body);
    return bloques;
}

async function cargarSeccion(titulo: string, indice: string): Promise<BloqueSeccion[]> {
    const datos = await pedirApi<HalopediaParseResponse>({
        action: "parse",
        page: titulo,
        redirects: "1",
        prop: "text",
        section: indice,
        disableeditsection: "1",
        disabletoc: "1", // Sin índice de contenidos dentro de la sección
        formatversion: "2",
    });
    return convertirSeccion(datos.parse?.text ?? "");
}

// Se llama recién cuando el usuario abre una sección
export function fetchSeccion(titulo: string, indice: string): Promise<BloqueSeccion[]> {
    const clave = `${titulo}#${indice}`;
    const enCache = cacheSecciones.get(clave);
    if (enCache) return enCache;

    const promesa = cargarSeccion(titulo, indice);
    cacheSecciones.set(clave, promesa);
    promesa.catch(() => cacheSecciones.delete(clave));
    return promesa;
}

// =====================================================================
// NUEVO: GALERÍA DE IMÁGENES (sección "Gallery" del artículo)
// =====================================================================

// Ancho de la imagen grande del visor. 800 px se ve nítido y pesa poco (los originales pesan ~1 MB)
const ANCHO_GRANDE = 800;

const cacheGalerias = new Map<string, Promise<GrupoGaleria[]>>();

// Las miniaturas de la wiki tienen esta forma:
//   https://halo.wiki.gallery/images/thumb/3/37/Logo.jpg/186px-Logo.jpg
// Cambiando "186px" por otro número, el servidor entrega la imagen en ese ancho.
function urlGrande(miniatura: string, anchoOriginal: number): string {
    const base = miniatura.replace(/\/\d+px-[^/]+$/, ""); // → .../thumb/3/37/Logo.jpg
    const nombre = base.split("/").pop() ?? "";

    // Si la imagen original es más chica que 800 px, no se puede agrandar: usamos el original
    // (que está en la misma ruta, pero sin "/thumb")
    if (!anchoOriginal || anchoOriginal <= ANCHO_GRANDE) return base.replace("/thumb/", "/");
    return `${base}/${ANCHO_GRANDE}px-${nombre}`;
}

// Convierte el HTML de la galería en grupos de imágenes
function convertirGaleria(html: string): GrupoGaleria[] {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("sup, style, script").forEach((nodo) => nodo.remove());

    const grupos: GrupoGaleria[] = [];

    // querySelectorAll devuelve los elementos EN ORDEN, así sabemos a qué subtítulo pertenece cada imagen
    doc.querySelectorAll("h3, h4, .gallerybox").forEach((el) => {
        if (el.matches("h3, h4")) {
            // Un subtítulo abre un grupo nuevo
            grupos.push({ titulo: textoLimpio(el), imagenes: [] });
            return;
        }

        const img = el.querySelector("img");
        const miniatura = img?.getAttribute("src");
        if (!img || !miniatura) return;

        // Si hay imágenes antes del primer subtítulo, las ponemos en un grupo genérico
        if (grupos.length === 0) grupos.push({ titulo: "Imágenes", imagenes: [] });

        const imagen: ImagenGaleria = {
            miniatura,
            miniaturaSrcSet: img.getAttribute("srcset") ?? "",
            grande: urlGrande(miniatura, Number(img.getAttribute("data-file-width"))),
            // Descripción: el texto debajo de la imagen o, si no hay, su texto alternativo
            descripcion:
                (el.querySelector(".gallerytext")?.textContent ?? "").replace(/\s+/g, " ").trim() ||
                img.getAttribute("alt") ||
                "",
        };
        grupos[grupos.length - 1].imagenes.push(imagen);
    });

    return grupos.filter((grupo) => grupo.imagenes.length > 0); // Quita subtítulos sin imágenes
}

async function cargarGaleria(titulo: string, indice: string): Promise<GrupoGaleria[]> {
    const datos = await pedirApi<HalopediaParseResponse>({
        action: "parse",
        page: titulo,
        redirects: "1",
        prop: "text",
        section: indice,
        disableeditsection: "1",
        disabletoc: "1",
        formatversion: "2",
    });
    return convertirGaleria(datos.parse?.text ?? "");
}

// Se llama recién cuando el usuario abre la galería
export function fetchGaleria(titulo: string, indice: string): Promise<GrupoGaleria[]> {
    const clave = `${titulo}#${indice}`;
    const enCache = cacheGalerias.get(clave);
    if (enCache) return enCache;

    const promesa = cargarGaleria(titulo, indice);
    cacheGalerias.set(clave, promesa);
    promesa.catch(() => cacheGalerias.delete(clave));
    return promesa;
}

export function fetchJuego(titulo: string): Promise<DetalleJuego> {
    const enCache = cache.get(titulo);
    if (enCache) return enCache;

    const promesa = cargarJuego(titulo);
    cache.set(titulo, promesa);
    // Si falla, la sacamos de la caché para poder reintentar
    promesa.catch(() => cache.delete(titulo));
    return promesa;
}