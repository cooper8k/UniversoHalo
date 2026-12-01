import { Fragment, useEffect, useRef, useState } from 'react';
import Nav from 'react-bootstrap/Nav';
import { Link, useLocation } from 'react-router-dom';
import './Navegacion.css';
import { JUEGOS } from '../data/Juegos';
interface SubRuta {
    path: string;
    label: string;
    grupo?: string;
}


interface RutaItem {
    id: string;
    label: string;
    path?: string;
    submenu?: SubRuta[];
}

const RUTAS: RutaItem[] = [
    {
        id: 'inicio',
        label: 'Inicio',
        path: '/',
    },
    {
        id: 'explora',
        label: 'Explora',
        // Explora vuelve a tener sus enlaces originales (sin grupos)
        submenu: [
            { path: '/HaloArmas', label: 'Armas' },
            { path: '/naves', label: 'Naves' },
            { path: '/vehiculos', label: 'Vehículos' },
            { path: '/facciones', label: 'Facciones' },
        ],
    },
    {
        id: 'juegos',
        label: 'Juegos',
        // El submenú de Juegos se genera desde src/data/Juegos.ts (los 14 juegos, con grupos)
        submenu: JUEGOS.map((juego) => ({
            path: `/juegos/${juego.slug}`,
            label: juego.nombre,
            grupo: juego.grupo,
        })),
    },
];

function Navegacion() {
    const location = useLocation();
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);

    // Referencia al <nav> para saber si un toque/clic fue dentro o fuera del menú
    const navRef = useRef<HTMLElement>(null);

    // Detecta qué pestaña principal está activa (incluso si estás dentro de una subruta)
    const activeIndex = Math.max(
        0,
        RUTAS.findIndex((r) => {
            if (r.path) return r.path === location.pathname;
            if (r.submenu) return r.submenu.some((sub) => sub.path === location.pathname);
            return false;
        })
    );

    const currentIndex = hoverIndex !== null ? hoverIndex : activeIndex;

    // NUEVO: mientras haya un submenú abierto, lo cerramos si se toca fuera o se pulsa Escape
    useEffect(() => {
        if (!openDropdown) return; // Si no hay nada abierto, no hace falta escuchar nada

        const cerrarSiEsFuera = (event: PointerEvent) => {
            if (event.target instanceof Node && !navRef.current?.contains(event.target)) {
                setOpenDropdown(null);
            }
        };
        const cerrarConEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpenDropdown(null);
        };

        document.addEventListener('pointerdown', cerrarSiEsFuera);
        document.addEventListener('keydown', cerrarConEscape);
        // Limpieza: quita los listeners cuando el submenú se cierra o el componente se desmonta
        return () => {
            document.removeEventListener('pointerdown', cerrarSiEsFuera);
            document.removeEventListener('keydown', cerrarConEscape);
        };
    }, [openDropdown]);

    // CAMBIO: usamos eventos "pointer" en vez de "mouse" para saber QUÉ lo provocó.
    // En celular, un toque también dispara "enter"/"leave"; si reaccionáramos a eso,
    // el submenú se abriría con el "enter" y el "click" lo volvería a cerrar al instante.
    // Por eso el hover solo funciona con mouse; en pantallas táctiles manda el click.
    const handlePointerEnter = (
        event: React.PointerEvent,
        index: number,
        id: string,
        hasSubmenu: boolean
    ) => {
        if (event.pointerType !== 'mouse') return;
        setHoverIndex(index);
        setOpenDropdown(hasSubmenu ? id : null);
    };

    const handlePointerLeave = (event: React.PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        setHoverIndex(null);
        setOpenDropdown(null);
    };

    return (
        <>
            {/* CAMBIO: el velo es decorativo, por eso lleva aria-hidden.
                Antes ENVOLVÍA todo el menú y lo escondía de los lectores de pantalla.
                Ahora es un div vacío, hermano del menú. */}
            <div className="barra-velo" aria-hidden="true" />

            {/* CAMBIO: <nav> en lugar de <div> para que el navegador sepa que es la navegación principal */}
            <nav className="barra-contenedor" aria-label="Navegación principal" ref={navRef}>
                {/* LOGO PROPIO: ícono SVG + texto con la fuente Orbitron.
                    Reemplaza al logo oficial de Halo (las reglas de Microsoft no permiten usarlo). */}
                <Link to="/" className="marca" aria-label="Universo Halo, ir al inicio">
                    {/* Ícono: un planeta con su anillo orbital. aria-hidden porque es decorativo */}
                    <svg className="marca-icono" viewBox="0 0 40 40" aria-hidden="true">
                        <defs>
                            <linearGradient id="marca-degradado" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#7dd3fc" />
                                <stop offset="100%" stopColor="#2563eb" />
                            </linearGradient>
                        </defs>
                        {/* Mitad trasera del anillo (queda detrás del planeta) */}
                        <path
                            d="M3 24 A17 6 -20 0 1 37 16"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="2"
                            strokeLinecap="round"
                            opacity="0.45"
                        />
                        {/* Planeta */}
                        <circle cx="20" cy="20" r="9" fill="url(#marca-degradado)" />
                        {/* Mitad delantera del anillo (pasa por delante del planeta) */}
                        <path
                            d="M37 16 A17 6 -20 0 1 3 24"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                        />
                    </svg>

                    {/* Texto: "UNIVERSO" en blanco y "HALO" en celeste con brillo */}
                    <span className="marca-texto">
                        <span className="marca-universo">Universo</span>
                        <span className="marca-halo">Halo</span>
                    </span>
                </Link>

                <Nav className="barra" onPointerLeave={handlePointerLeave}>
                    {/* Píldora luminosa controlada 100% desde Navegacion.css */}
                    <span className="indicador" data-index={currentIndex} />

                    {RUTAS.map((ruta, index) => {
                        const hasSubmenu = Boolean(ruta.submenu?.length);
                        const isOpen = openDropdown === ruta.id;

                        return (
                            <Nav.Item
                                key={ruta.id}
                                className={`nav-item-contenedor ${isOpen ? 'abierto' : ''}`}
                                onPointerEnter={(e: React.PointerEvent) =>
                                    handlePointerEnter(e, index, ruta.id, hasSubmenu)
                                }
                            >
                                {ruta.path ? (
                                    <Nav.Link
                                        as={Link}
                                        to={ruta.path}
                                        className={currentIndex === index ? 'activo' : ''}
                                        onClick={() => setOpenDropdown(null)}
                                    >
                                        {ruta.label}
                                    </Nav.Link>
                                ) : (
                                    <button
                                        type="button"
                                        className={`nav-link boton-submenu ${currentIndex === index ? 'activo' : ''}`}
                                        onClick={() => setOpenDropdown(isOpen ? null : ruta.id)}
                                        aria-expanded={isOpen}
                                    >
                                        {ruta.label} <span className="flecha" aria-hidden="true">▾</span>
                                    </button>
                                )}

                                {/* Submenú desplegable */}
                                {hasSubmenu && isOpen && (
                                    <div className="submenu-flotante">
                                        {/* NUEVO: contenedor con scroll. Va DENTRO del flotante para no
                                            recortar el "puente invisible" (::before) que mantiene el hover */}
                                        <div className="submenu-lista">
                                            {ruta.submenu!.map((sub, i, lista) => {
                                                // Mostramos el título del grupo solo cuando cambia respecto al anterior
                                                const empiezaGrupo = sub.grupo && sub.grupo !== lista[i - 1]?.grupo;

                                                // Fragment agrupa varios elementos sin agregar un <div> extra; lleva la key
                                                return (
                                                    <Fragment key={sub.path}>
                                                        {empiezaGrupo && (
                                                            <span className="submenu-grupo">{sub.grupo}</span>
                                                        )}
                                                        <Link
                                                            to={sub.path}
                                                            className={`submenu-item ${location.pathname === sub.path ? 'sub-activo' : ''
                                                                }`}
                                                            onClick={() => {
                                                                setOpenDropdown(null);
                                                                setHoverIndex(null);
                                                            }}
                                                        >
                                                            {sub.label}
                                                        </Link>
                                                    </Fragment>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </Nav.Item>
                        );
                    })}
                </Nav>
            </nav>
        </>
    );
}

export default Navegacion;