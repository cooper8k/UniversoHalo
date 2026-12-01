// LISTA ÚNICA DE JUEGOS
// De aquí salen: el submenú "Juegos" de la barra, las rutas /juegos/:slug y la página de cada juego.
// Para agregar un juego nuevo basta con agregar UNA línea en este arreglo.

// Grupos en los que se ordenan los juegos (el orden de este arreglo es el orden del menú)
export const GRUPOS = ["Saga principal", "Halo Wars", "Spin-offs", "Hecho por fans"] as const;

// Tipo derivado del arreglo: solo acepta uno de esos 4 textos (si escribes mal un grupo, TypeScript avisa)
export type GrupoJuego = (typeof GRUPOS)[number];

export interface Juego {
    slug: string; // Parte final de la URL: /juegos/<slug>
    titulo: string; // Título EXACTO del artículo en Halopedia (se usa para pedir los datos)
    nombre: string; // Texto que se muestra en el menú y en la página
    grupo: GrupoJuego;
    nota?: string; // Opcional: aviso que se muestra en la página del juego
}

// Ordenados por fecha de lanzamiento dentro de cada grupo
export const JUEGOS: Juego[] = [
    { slug: "halo-ce", titulo: "Halo: Combat Evolved", nombre: "Halo: Combat Evolved", grupo: "Saga principal" },
    { slug: "halo-2", titulo: "Halo 2", nombre: "Halo 2", grupo: "Saga principal" },
    { slug: "halo-3", titulo: "Halo 3", nombre: "Halo 3", grupo: "Saga principal" },
    { slug: "halo-3-odst", titulo: "Halo 3: ODST", nombre: "Halo 3: ODST", grupo: "Saga principal" },
    { slug: "halo-reach", titulo: "Halo: Reach", nombre: "Halo: Reach", grupo: "Saga principal" },
    { slug: "halo-4", titulo: "Halo 4", nombre: "Halo 4", grupo: "Saga principal" },
    { slug: "halo-5", titulo: "Halo 5: Guardians", nombre: "Halo 5: Guardians", grupo: "Saga principal" },
    { slug: "halo-infinite", titulo: "Halo Infinite", nombre: "Halo Infinite", grupo: "Saga principal" },
    { slug: "halo-campaign-evolved", titulo: "Halo: Campaign Evolved", nombre: "Halo: Campaign Evolved", grupo: "Saga principal" },

    { slug: "halo-wars", titulo: "Halo Wars", nombre: "Halo Wars", grupo: "Halo Wars" },
    { slug: "halo-wars-2", titulo: "Halo Wars 2", nombre: "Halo Wars 2", grupo: "Halo Wars" },

    { slug: "halo-spartan-assault", titulo: "Halo: Spartan Assault", nombre: "Halo: Spartan Assault", grupo: "Spin-offs" },
    { slug: "halo-spartan-strike", titulo: "Halo: Spartan Strike", nombre: "Halo: Spartan Strike", grupo: "Spin-offs" },

    {
        slug: "halo-zero",
        titulo: "Halo Zero",
        nombre: "Halo Zero",
        grupo: "Hecho por fans",
        nota: "Juego creado por fans. No es oficial ni forma parte del canon de Halo.",
    },
];

// Busca un juego por su slug. Devuelve undefined si no existe (para mostrar la página 404)
export function buscarJuego(slug: string | undefined): Juego | undefined {
    return JUEGOS.find((juego) => juego.slug === slug);
}