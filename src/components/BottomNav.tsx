import { Link, useLocation } from "react-router-dom";
import { Icons } from "./icon";

const navItems = [
  { to: "/", label: "Home", Icon: Icons.Home },
  { to: "/menu", label: "Menu", Icon: Icons.Menu },
  { to: "/order", label: "Pesan", Icon: Icons.Order },
  { to: "/booking", label: "Booking", Icon: Icons.Booking },
];

export default function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center h-16 px-2">
        {navItems.map((item) => {
          const active = location.pathname === item.to;
          const { Icon } = item;

          return (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 flex-1 py-1.5 rounded-lg transition-colors ${
                active ? "text-coffee-600" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <span
                className={`transition-transform duration-200 ${
                  active ? "scale-110" : "scale-100"
                }`}
              >
                <Icon className="w-[22px] h-[22px]" />
              </span>
              <span
                className={`text-[10px] leading-none ${
                  active ? "font-bold" : "font-medium"
                }`}
              >
                {item.label}
              </span>
              {/* Indikator aktif */}
              <span
                className={`w-1 h-1 rounded-full transition-all ${
                  active ? "bg-coffee-600 opacity-100" : "opacity-0"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}