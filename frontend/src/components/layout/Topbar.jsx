import { useEffect, useState } from "react";
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  UserRound,
  LogOut,
  FolderKanban,
  ClipboardList,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getUnreadNotificationCount } from "../../services/notificationService";
import { getProjects } from "../../services/projectService";
import { getTasks } from "../../services/taskService";

export default function Topbar({ onMenuClick }) {
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchResults, setSearchResults] = useState({
    projects: [],
    tasks: [],
  });
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Fetch unread notification count
  useEffect(() => {
    let active = true;

    const fetchUnreadCount = async () => {
      try {
        const response = await getUnreadNotificationCount();

        if (active) {
          setUnreadCount(response.unreadCount || 0);
        }
      } catch (error) {
        console.error("Unable to fetch notification count:", error);
      }
    };

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Search projects and tasks
  useEffect(() => {
    const query = search.trim();

    if (query.length < 2) {
      setSearchResults({ projects: [], tasks: [] });
      setSearching(false);
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const [projectResult, taskResult] = await Promise.allSettled([
          getProjects(),
          getTasks({ search: query, pageSize: 5 }),
        ]);

        if (!active) return;

        let matchedProjects = [];

        if (projectResult.status === "fulfilled") {
          matchedProjects = (projectResult.value || [])
            .filter((project) => {
              const searchableText = `${project.name || ""} ${project.description || ""}`;

              return searchableText.toLowerCase().includes(query.toLowerCase());
            })
            .slice(0, 5);
        }

        let matchedTasks = [];

        if (taskResult.status === "fulfilled") {
          matchedTasks = taskResult.value.tasks || [];
        }

        setSearchResults({
          projects: matchedProjects,
          tasks: matchedTasks,
        });
      } catch (error) {
        console.error("Search failed:", error);
        if (active) {
          toast.error("Unable to search right now.");
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully.");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Logout failed. Please try again.");
    }
  };

  const clearSearch = () => {
    setSearch("");
    setSearchOpen(false);
    setSearchResults({ projects: [], tasks: [] });
  };

  const displayName = user?.name || "User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const hasResults =
    searchResults.projects.length > 0 || searchResults.tasks.length > 0;

  return (
    <header className="topbar">
      <button type="button" className="mobile-menu" onClick={onMenuClick}>
        <Menu size={22} />
      </button>

      <div className="topbar-search-wrapper">
        <div className="topbar-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search projects and tasks..."
            value={search}
            onFocus={() => setSearchOpen(true)}
            onChange={(event) => {
              setSearch(event.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                clearSearch();
              }
            }}
          />

          {search && (
            <button
              type="button"
              className="topbar-search-clear"
              onClick={clearSearch}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}

          {!search && <span className="search-shortcut">⌘ K</span>}
        </div>

        {searchOpen && search.trim().length >= 2 && (
          <div className="global-search-dropdown">
            {searching ? (
              <div className="global-search-message">
                <span className="search-loading-spinner" />
                Searching...
              </div>
            ) : hasResults ? (
              <>
                {searchResults.projects.length > 0 && (
                  <div className="global-search-section">
                    <p className="global-search-heading">
                      <FolderKanban size={15} />
                      Projects
                    </p>

                    {searchResults.projects.map((project) => (
                      <Link
                        key={project._id}
                        to={`/projects/${project._id}`}
                        className="global-search-result"
                        onClick={clearSearch}
                      >
                        <span className="global-search-result-icon project">
                          <FolderKanban size={16} />
                        </span>

                        <span className="global-search-result-details">
                          <strong>{project.name}</strong>
                          <small>{project.description || "Project"}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {searchResults.tasks.length > 0 && (
                  <div className="global-search-section">
                    <p className="global-search-heading">
                      <ClipboardList size={15} />
                      Tasks
                    </p>

                    {searchResults.tasks.map((task) => (
                      <Link
                        key={task._id}
                        to={`/tasks/${task._id}`}
                        className="global-search-result"
                        onClick={clearSearch}
                      >
                        <span className="global-search-result-icon task">
                          <ClipboardList size={16} />
                        </span>

                        <span className="global-search-result-details">
                          <strong>{task.title}</strong>
                          <small>{task.project?.name || "Task"}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="global-search-message">
                No projects or tasks found for "{search.trim()}".
              </div>
            )}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        <Link
          to="/notifications"
          className="topbar-icon notification-bell"
          aria-label={`Notifications, ${unreadCount} unread`}
          title={`${unreadCount} unread notifications`}
        >
          <Bell size={20} />

          {unreadCount > 0 && (
            <span className="notification-count-badge">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        <div className="topbar-profile-wrapper">
          <button
            type="button"
            className="topbar-profile"
            onClick={() => setProfileOpen(!profileOpen)}
          >
            <div className="profile-avatar">{initials || "U"}</div>

            <div className="profile-details">
              <strong>{displayName}</strong>
              <span>{user?.email || "TaskFlow Member"}</span>
            </div>

            <ChevronDown size={16} />
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <Link to="/settings" onClick={() => setProfileOpen(false)}>
                <UserRound size={16} />
                My Profile
              </Link>

              <button onClick={handleLogout}>
                <LogOut size={16} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
