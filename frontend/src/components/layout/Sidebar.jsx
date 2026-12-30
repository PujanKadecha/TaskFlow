import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Bell,
  Settings,
  ChartNoAxesCombined,
  CircleHelp,
  Zap,
  X,
  KanbanSquare,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Projects", path: "/projects", icon: FolderKanban },
  { label: "My Tasks", path: "/tasks", icon: CheckSquare },
  {
    label: "Kanban Board",
    path: "/kanban",
    icon: KanbanSquare,
  },
  { label: "Team", path: "/team", icon: Users },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Activity", path: "/activity", icon: ChartNoAxesCombined },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Zap size={21} fill="white" />
          </div>
          <span>TaskFlow</span>
          <button className="sidebar-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="sidebar-navigation">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <NavLink to="/settings" onClick={onClose} className="sidebar-link">
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <div className="upgrade-card">
            <div className="upgrade-icon">
              <Zap size={17} />
            </div>
            <strong>Stay productive</strong>
            <p>Keep your team moving forward with TaskFlow.</p>
          </div>

          <div className="sidebar-help">
            <CircleHelp size={17} />
            <span>Help & Support</span>
          </div>
        </div>
      </aside>
    </>
  );
}
