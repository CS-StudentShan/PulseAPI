
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Dashboard from "./pages/Dashboard";
import Monitors from "./pages/Monitors";

function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col md:flex-row min-h-screen bg-[#080d17] text-white">

        <Sidebar />

        <Routes>
          <Route path="/" element={<Dashboard />} />

          <Route
            path="/monitors"
            element={<Monitors />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>

      </div>
    </BrowserRouter>
  );
}

export default App;
