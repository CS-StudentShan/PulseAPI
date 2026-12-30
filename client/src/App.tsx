
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Dashboard from "./pages/Dashboard";
import Monitors from "./pages/Monitors";
import Incidents from "./pages/Incidents";
import Analytics from "./pages/Analytics";

function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col md:flex-row min-h-screen bg-[#080d17] text-white">

        <Sidebar />

        <Routes>
          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/monitors"
            element={<Monitors />}
          />

          <Route
            path="/incidents"
            element={
              <main className="flex-1 min-w-0 p-5 md:p-8">
                <Incidents />
              </main>
            }
          />

          <Route
            path="/analytics"
            element={
              <main className="flex-1 min-w-0 p-5 md:p-8">
                <Analytics />
              </main>
            }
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
