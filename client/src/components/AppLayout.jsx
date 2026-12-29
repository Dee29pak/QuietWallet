import { NavLink, Outlet, useNavigate } from "react-router"
import { ArrowLeftRight, LayoutDashboard, LogOut, PiggyBank, Target } from "lucide-react"
import { useAuthStore } from "../store/authStore"
import Logo from "./Logo"
import ThemeToggle from "./ThemeToggle"

const NAV_ITEMS = [
    {label: "Dashboard", icon: LayoutDashboard},
    {label: "Transactions", icon: ArrowLeftRight, to: "/transactions"},
    {label: "Budgets", icon: PiggyBank},
    {label: "Goals", icon: Target},
];

const itemBase = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium";

function NavItem({label, icon: Icon, to}) {
     // Pages that don't exist yet are shown as disabled items
     if(!to) {
        return (
            <div aria-label="true" className={`${itemBase} cursor-not-allowed text-muted-foreground/60`}>
                <Icon size={18}/>
                {label}
                <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold">Soon</span>
            </div>
        )
     }

     return (
        <NavLink
        to={to}
        className={({isActive}) => 
            `${itemBase} transition-colors ${
                isActive
                ? "bg-primary-soft text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`
        }
        >
            <Icon size={18}/>
            {label}
        </NavLink>
     )
}

export default function AppLayout() {

    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate(); 

    function handleLogout() {
        logout();
        navigate("/login");
    }

  return (
    <div className="min-h-screen md:flex">
        {/* Sidebar: visible from tablet size upwards */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-8 border-r border-border bg-card p-4 md:flex">
            <div className="px-2 pt-2">
                <Logo />
            </div>

            <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                    <NavItem key={item.label} {...item}/>
                ))}
            </nav>

            <div className="mt-auto space-y-3 rounded-2xl bg-muted p-3">
                <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                        {user?.name?.[0]?.toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user?.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                    >
                        <LogOut size={16}/>
                    </button>

                    <ThemeToggle/>
                </div>
            </div>
        </aside>

        <div className="min-w-0 flex-1">
            {/* Top bar: phones only */}
            <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
                <Logo />
                <div className="flex items-center gap-2">
                    <ThemeToggle />
                    <button
                    onClick={handleLogout}
                    aria-label="Log out"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
                    >
                        <LogOut size={18}/>
                    </button>
                </div>
            </header>

            <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
                <Outlet/>
            </div>
        </div>
    </div>
  )
}
