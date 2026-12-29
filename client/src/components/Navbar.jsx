import { useNavigate } from "react-router"
import { useAuthStore } from "../store/authStore"

export default function Navbar() {

    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login");
    }

  return (
    <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="font-semibold text-slate-900">QuietWallet</span>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{user?.name}</span>
            <button onClick={handleLogout} className="font-medium text-blue-600 hover:underline">
              Log out
            </button>
          </div>
        </div>
    </header>
  )
}
