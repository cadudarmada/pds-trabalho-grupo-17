import { BrowserRouter, Routes, Route } from "react-router-dom";

import Cadastro from "./pages/Cadastro";
import HistoricoLeitura from "./pages/HistoricoLeitura";
import Leitores from "./pages/Leitores";
import Login from "./pages/Login";
import MinhaBiblioteca from "./pages/MinhaBiblioteca";
import PerfilPublico from "./pages/PerfilPublico";
import PesquisaLivros from "./pages/PesquisaLivros";
import Cabecalho from "./components/Cabecalho";

function App() {
  return (
    <BrowserRouter>
      <Cabecalho />

      <Routes>
        <Route path="/" element={<PesquisaLivros />} />
        <Route path="/leitores" element={<Leitores />} />
        <Route path="/perfis/:usuarioId" element={<PerfilPublico />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/login" element={<Login />} />
        <Route path="/biblioteca" element={<MinhaBiblioteca />} />
        <Route path="/historico" element={<HistoricoLeitura />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
