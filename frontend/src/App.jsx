import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import Upload from "./pages/Upload.jsx";
import Chat from "./pages/Chat.jsx";
import Graph from "./pages/Graph.jsx";

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pb-12 pt-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/graph" element={<Graph />} />
        </Routes>
      </main>
    </div>
  );
}
