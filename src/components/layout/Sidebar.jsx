import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../services/firebase";
import {
  LuLayoutDashboard,
  LuListTodo,
  LuDumbbell,
  LuWallet,
  LuLogOut,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuSparkles,
} from "react-icons/lu";

const navItems = [
  { to: "/", label: "Dashboard", icon: LuLayoutDashboard },
  { to: "/todo", label: "To-Do List", icon: LuListTodo },
  { to: "/fitness", label: "Fitness Tracker", icon: LuDumbbell },
  { to: "/finance", label: "Personal Finance", icon: LuWallet },
];

export default function Sidebar({ isOpen, onClose, collapsed, onToggleCollapse }) {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("");
  const [userPhoto, setUserPhoto] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const handleLogout = async () => {                           // ← والـ function دي جديدة
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout failed:", err);
      setLoggingOut(false);
    }
  };
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          setUserName(snap.data().name || user.email);
          setUserPhoto(snap.data().photo || null);
        } else {
          setUserName(user.email);
        }
      }
    });
    return () => unsub();
  }, []);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed top-0 left-0 bottom-0 bg-bg-sidebar/95 backdrop-blur-xl border-r border-border
          z-50 flex flex-col transition-all duration-300 ease-out
          ${collapsed ? "w-[76px]" : "w-[260px]"}
          ${isOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-border shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple flex items-center justify-center shrink-0 shadow-glow-primary">
                <LuSparkles size={16} className="text-white" />
              </div>
              <span className="text-[0.95rem] font-bold text-text-primary tracking-tight truncate">
                Life Twin
              </span>
            </div>
          )}
          {collapsed && (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple flex items-center justify-center mx-auto shadow-glow-primary">
              <LuSparkles size={16} className="text-white" />
            </div>
          )}
          {!collapsed && (
            <button
              onClick={onToggleCollapse}
              className="w-7 h-7 rounded-md flex items-center justify-center text-text-faint hover:text-text-primary hover:bg-bg-inset transition-colors duration-150 cursor-pointer shrink-0"
              title="Collapse sidebar"
            >
              <LuPanelLeftClose size={16} />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto sidebar-scroll space-y-1">
          {collapsed && (
            <button
              onClick={onToggleCollapse}
              className="w-full h-10 mb-2 rounded-lg flex items-center justify-center text-text-faint hover:text-text-primary hover:bg-bg-inset transition-colors duration-150 cursor-pointer"
              title="Expand sidebar"
            >
              <LuPanelLeftOpen size={17} />
            </button>
          )}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg text-[0.8125rem] font-semibold
                transition-all duration-150 h-10 ${collapsed ? "justify-center px-0" : "px-3"} ${
                  isActive
                    ? "bg-primary/12 text-primary-light"
                    : "text-text-muted hover:bg-bg-inset hover:text-text-primary"
                }`
              }
              onClick={onClose}
              title={item.label}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-primary" />
                  )}
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-border shrink-0">
          <div className={`flex items-center gap-2.5 mb-2 rounded-lg p-2 ${collapsed ? "justify-center" : ""}`}>
            {userPhoto ? (
              <img
                src={userPhoto}
                alt={userName}
                className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-border"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple flex items-center justify-center text-[0.7rem] font-bold text-white shrink-0">
                {userName ? userName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-text-primary truncate">
                  {userName || "Loading..."}
                </div>
                <div className="text-[0.65rem] text-success font-medium">Premium Member</div>
              </div>
            )}
          </div>
          <button
  className={`flex items-center gap-2.5 text-[0.8125rem] font-medium text-text-muted
    hover:text-danger hover:bg-danger/8 transition-colors duration-150 bg-transparent
    border-none cursor-pointer rounded-lg h-9 disabled:opacity-50 disabled:cursor-not-allowed ${collapsed ? "justify-center w-full" : "w-full px-2"}`}
  onClick={handleLogout}
  disabled={loggingOut}
  title="Logout"
>
  <LuLogOut size={16} className="shrink-0" />
  {!collapsed && <span>{loggingOut ? "Logging out..." : "Logout"}</span>}
</button>
        </div>
      </aside>
    </>
  );
}