import './App.css'
import HaloArmas from './pages/HaloArmas'
import Navegacion from './components/Navegacion'
import 'bootstrap/dist/css/bootstrap.min.css';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import HaloNaves from './pages/HaloNaves';
import Home from './pages/Home'
import NoEncontrado from './pages/NoEncontrado';
import PaginaJuego from './pages/PaginaJuegos';
import PiePagina from './components/PiePagina';

function App() {
  return (
    <BrowserRouter>
      <Navegacion />

      <main className="contenido">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/HaloArmas" element={<HaloArmas />} />
          <Route path="/naves" element={<HaloNaves />} />
          <Route path='/juegos/:slug' element={<PaginaJuego />} />

          {/* "*" atrapa cualquier URL que no coincida con las rutas de arriba. Siempre debe ir al final */}
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>

      {/* Fuera de <Routes>: se muestra en todas las páginas */}
      <PiePagina />
    </BrowserRouter>
  )
}

export default App
