import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout/Layout";
import { Dashboard } from "./components/Dashboard/Dashboard";
import { Flags } from "./components/Flags/Flags";
import { Properties } from "./components/Properties/Properties";
import { Tenants } from "./components/Tenants/Tenants";
import { Vendors } from "./components/Vendors/Vendors";
import { Dispatches } from "./components/Dispatches/Dispatches";
import { Slips } from "./components/Slips/Slips";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="properties" element={<Properties />} />
          <Route path="tenants" element={<Tenants />} />
          <Route path="flags" element={<Flags />} />
          <Route path="vendors" element={<Vendors />} />
          <Route path="dispatches" element={<Dispatches />} />
          <Route path="slips" element={<Slips />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;