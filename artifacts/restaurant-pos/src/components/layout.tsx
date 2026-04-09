import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Store, MenuSquare, Package, BarChart3, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("auth") === "true");

  const login = () => {
    localStorage.setItem("auth", "true");
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.removeItem("auth");
    setIsAuthenticated(false);
  };

  return { isAuthenticated, login, logout };
}

const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/pos", label: "POS Billing", icon: Store },
  { path: "/menu", label: "Menu", icon: MenuSquare },
  { path: "/inventory", label: "Inventory", icon: Package },
  { path: "/reports", label: "Reports", icon: BarChart3 },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="p-4 border-b border-sidebar-border">
          <h1 className="text-2xl font-bold text-primary tracking-tight">RestaurantOS</h1>
          <p className="text-xs text-sidebar-foreground/70">Pune • Admin Panel</p>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {NAV_ITEMS.map((item) => (
            <Link key={item.path} href={item.path}>
              <div
                className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${
                  location.startsWith(item.path)
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <item.icon size={20} />
                <span className="font-medium">{item.label}</span>
              </div>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <Button variant="outline" className="w-full justify-start text-sidebar-foreground bg-sidebar border-sidebar-border hover:bg-sidebar-accent" onClick={handleLogout}>
            <LogOut size={16} className="mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 md:pb-0 relative">
        <header className="md:hidden flex items-center justify-between p-4 bg-sidebar text-sidebar-foreground border-b border-sidebar-border sticky top-0 z-10">
           <h1 className="text-xl font-bold text-primary tracking-tight">RestaurantOS</h1>
           <Button variant="ghost" size="icon" onClick={handleLogout} className="text-sidebar-foreground">
             <LogOut size={20} />
           </Button>
        </header>
        
        <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-background">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-sidebar border-t border-sidebar-border flex justify-around p-2 z-10 safe-area-bottom">
        {NAV_ITEMS.map((item) => {
           const isActive = location.startsWith(item.path);
           return (
             <Link key={item.path} href={item.path}>
                <div className={`flex flex-col items-center p-2 rounded-lg ${isActive ? "text-primary" : "text-sidebar-foreground/70"}`}>
                  <item.icon size={24} className="mb-1" />
                  <span className="text-[10px] font-medium leading-none">{item.label}</span>
                </div>
             </Link>
           );
        })}
      </nav>
    </div>
  );
}
