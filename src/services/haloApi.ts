import type { ArmaHalo, HalopediaPage, HalopediaResponse } from "../types/Halo";

const BASE_URL = "https://www.halopedia.org/api.php";

const CATEGORIAS_IGNORADAS = ["Articles", "Pages", "Cleanup", "Stubs", "Images"];

// La API entrega como máximo 20 descripciones (extracts) por petición,
// así que pedimos los detalles en grupos de 20 páginas.
const TAMANO_GRUPO = 20;

// Tope de seguridad para no quedar en un bucle infinito si la API responde algo raro
const MAX_CONTINUACIONES = 10;

// CACHÉ EN MEMORIA: guarda la promesa de cada categoría ya pedida.
// - Si vuelves a una facción que ya viste, aparece al instante (no se vuelve a pedir).
// - En modo desarrollo, StrictMode ejecuta los efectos dos veces; con la caché
//   la segunda llamada reutiliza la misma promesa en vez de repetir todas las peticiones.
// Se borra al recargar la página (F5).
const cache = new Map<string, Promise<ArmaHalo[]>>();

// Hace UNA petición a la API y devuelve el JSON ya validado
async function pedirApi(params: Record<string, string>): Promise<HalopediaResponse> {
    const url = `${BASE_URL}?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;

    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error("No se pudo conectar con Halopedia");

    const datos: HalopediaResponse = await respuesta.json();
    // MediaWiki puede responder 200 OK pero con un error dentro del JSON
    if (datos.error) throw new Error(`Halopedia respondió con un error: ${datos.error.info}`);
    return datos;
}

// FASE 1: obtiene SOLO los IDs de las páginas de la categoría.
// Es una petición muy liviana y admite hasta 500 resultados de una vez.
async function obtenerIds(categoria: string): Promise<number[]> {
    const ids: number[] = [];
    let continuar: Record<string, string> | undefined = {};
    let vueltas = 0;

    while (continuar && vueltas < MAX_CONTINUACIONES) {
        const datos = await pedirApi({
            action: "query",
            list: "categorymembers",
            cmtitle: categoria,
            cmtype: "page",
            cmlimit: "500",
            ...continuar,
        });
        ids.push(...(datos.query?.categorymembers ?? []).map((m) => m.pageid));
        continuar = datos.continue; // Solo existe si la categoría tiene más de 500 páginas
        vueltas++;
    }
    return ids;
}

// FASE 2: obtiene descripción, imagen y categorías de un grupo de hasta 20 páginas
async function obtenerDetalles(ids: number[]): Promise<HalopediaPage[]> {
    const paginas = new Map<number, HalopediaPage>();
    let continuar: Record<string, string> | undefined = {};
    let vueltas = 0;

    // Normalmente basta UNA petición por grupo. El bucle queda por si la API
    // corta algo (por ejemplo, páginas con muchísimas categorías).
    while (continuar && vueltas < MAX_CONTINUACIONES) {
        const datos = await pedirApi({
            action: "query",
            pageids: ids.join("|"), // Pedimos estas páginas concretas por su ID
            prop: "categories|extracts|pageimages",
            exintro: "1",
            explaintext: "1",
            exlimit: "max",
            cllimit: "max",
            clshow: "!hidden", // Excluye categorías ocultas de mantenimiento de la wiki
            pilimit: "max",
            pithumbsize: "400",
            ...continuar,
        });

        // Si hubo continuación, mezclamos lo nuevo con lo anterior sin pisar datos con "undefined"
        for (const pagina of Object.values(datos.query?.pages ?? {})) {
            const previa = paginas.get(pagina.pageid);
            paginas.set(pagina.pageid, {
                pageid: pagina.pageid,
                title: pagina.title,
                extract: pagina.extract ?? previa?.extract,
                thumbnail: pagina.thumbnail ?? previa?.thumbnail,
                categories: [...(previa?.categories ?? []), ...(pagina.categories ?? [])],
            });
        }
        continuar = datos.continue;
        vueltas++;
    }
    return [...paginas.values()];
}

// Convierte una página cruda de la API al modelo que usa la app
function convertirPagina(item: HalopediaPage): ArmaHalo {
    return {
        id: item.pageid,
        nombre: item.title,
        descripcion: item.extract || "Sin descripción disponible.",
        imagen: item.thumbnail?.source || null,
        categorias: [
            // new Set elimina categorías repetidas
            ...new Set(
                (item.categories ?? [])
                    .map((cat) => cat.title.replace("Category:", ""))
                    .filter((n) => !CATEGORIAS_IGNORADAS.some((p) => n.includes(p)))
            ),
        ],
    };
}

async function fetchCategoria(categoria: string): Promise<ArmaHalo[]> {
    // 1) Una petición rápida para saber QUÉ páginas hay
    const ids = await obtenerIds(categoria);

    // 2) Partimos los IDs en grupos de 20
    const grupos: number[][] = [];
    for (let i = 0; i < ids.length; i += TAMANO_GRUPO) {
        grupos.push(ids.slice(i, i + TAMANO_GRUPO));
    }

    // 3) CLAVE DE LA VELOCIDAD: Promise.all lanza todos los grupos AL MISMO TIEMPO.
    //    Antes eran ~10 peticiones en fila (cada una esperaba a la anterior, ~4 s);
    //    ahora el tiempo total es el de la petición más lenta (~0,5 a 1 s).
    const resultados = await Promise.all(grupos.map(obtenerDetalles));

    return resultados.flat().map(convertirPagina);
}

// Acepta una o varias categorías separadas por "|"
export function fetchArmasPorFaccion(categorias: string): Promise<ArmaHalo[]> {
    // Si ya la pedimos antes, devolvemos la misma promesa (resultado instantáneo)
    const enCache = cache.get(categorias);
    if (enCache) return enCache;

    const promesa = (async () => {
        const lista = categorias.split("|");
        const resultados = await Promise.all(lista.map(fetchCategoria));

        const unicos = new Map<number, ArmaHalo>();
        resultados.flat().forEach((item) => unicos.set(item.id, item));

        return [...unicos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
    })();

    cache.set(categorias, promesa);
    // Si falla, la sacamos de la caché para que el próximo intento vuelva a pedirla
    promesa.catch(() => cache.delete(categorias));

    return promesa;
}