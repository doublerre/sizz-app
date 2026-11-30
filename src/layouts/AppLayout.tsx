import { Outlet } from "react-router-dom";
import AppSidebar from "@/components/AppSidebar";
import "./AppLayout.css";

// El menú es el mismo de taquilla: lo arma AppSidebar según el rol
export default function AppLayout() {
  return (
    <div className="admin-layout">
      <nav className="admin-sidebar">
        <div className="admin-sidebar-header"><img src={scholarships ? scholarshipLogo : logo} alt="ZigZag" /></div>
        <h2 className="admin-sidebar-group">MENÚ PRINCIPAL</h2>
        {mainMenu.map((item) =>
          item.available && user?.role === "ADMIN" ? <NavLink end={item.to === "/app/"} className={({ isActive }) => `admin-sidebar-item ${isActive ? "active" : ""}`} key={item.label} to={item.to}>
            <span className="admin-sidebar-dot" style={{ backgroundColor: item.color }}></span>{item.label}
          </NavLink> : <span className="admin-sidebar-item admin-sidebar-item-disabled" key={item.label}><span className="admin-sidebar-dot" style={{ backgroundColor: item.color }} />{item.label}</span>)
        }
        <h2 className="admin-sidebar-group">ADMINISTRACIÓN</h2>
        {adminMenu.map((item) =>
          item.available && (item.label !== "Boletos" || user?.role === "ADMIN") ? <NavLink className={({ isActive }) => `admin-sidebar-item ${isActive ? "active" : ""}`} key={item.label} to={item.to}>
            <span className="admin-sidebar-dot" style={{ backgroundColor: item.color }}></span>{item.label}
          </NavLink> : <span className="admin-sidebar-item admin-sidebar-item-disabled" key={item.label}><span className="admin-sidebar-dot" style={{ backgroundColor: item.color }} />{item.label}</span>
        )}
        <div className="admin-sidebar-user">
          <div className="admin-sidebar-avatar">{initials}</div>
          <div><div className="admin-sidebar-user-email" title={email}>{email}</div><div>{roleLabel}</div></div>
        </div>
        <button type="button" className="admin-sidebar-logout" onClick={handleLogout}>Cerrar sesión</button>
      </nav>
      <AppSidebar />
      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}