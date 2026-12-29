import { Navigate, Route, Routes } from "react-router";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
// import Navbar from "./components/Navbar"
import Transactions from "./pages/Transactions";
import AppLayout from "./components/AppLayout";


export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login/>}/>
      <Route path="/register" element={<Register/>}/>

      <Route
      element={
        <ProtectedRoute>
            <AppLayout/>
        </ProtectedRoute>
      }
      >
        <Route path="/transactions" element={<Transactions/>}/>
      </Route>
      
      <Route path="*" element={<Navigate to="/transactions" replace/>}/>
    </Routes>
  );
}
