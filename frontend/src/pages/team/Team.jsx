import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Trash2,
  FolderKanban,
  Mail,
  X,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
  searchUsers,
} from "../../services/teamService";

import { getProjects } from "../../services/projectService";

const getInitials = (name = "User") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const Team = () => {
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [form, setForm] = useState({
    projectId: "",
    userId: "",
  });

  const fetchTeamData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [teamData, projectData] = await Promise.all([
        getTeamMembers(),
        getProjects(),
      ]);

      setMembers(teamData);
      setProjects(projectData || []);
    } catch (error) {
      console.error("Team fetch error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load team members.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTeamData();
  }, [fetchTeamData]);

  const filteredMembers = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    if (!searchValue) return members;

    return members.filter((member) =>
      `${member.name || ""} ${member.email || ""}`
        .toLowerCase()
        .includes(searchValue),
    );
  }, [members, search]);

  const totalMemberships = members.reduce(
    (total, member) => total + member.projectsCount,
    0,
  );

  const handleUserSearch = async (value) => {
    setUserSearch(value);

    setSelectedUser(null);
    setForm((current) => ({
      ...current,
      userId: "",
    }));

    if (value.trim().length < 2) {
      setUserResults([]);
      return;
    }

    try {
      setSearchingUsers(true);

      const results = await searchUsers(value.trim());

      setUserResults(results);
    } catch (error) {
      console.error("User search error:", error);
      toast.error("Unable to search registered users.");
      setUserResults([]);
    } finally {
      setSearchingUsers(false);
    }
  };

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setUserSearch(user.name);
    setForm((current) => ({
      ...current,
      userId: user._id,
    }));
    setUserResults([]);
  };

  const handleAddMember = async (event) => {
    event.preventDefault();

    if (!form.projectId || !form.userId) {
      toast.error("Select a project and a registered user.");
      return;
    }

    try {
      setSaving(true);

      await addTeamMember(form.projectId, form.userId.trim());

      toast.success("Team member added successfully!");

      setShowAddModal(false);
      setForm({ projectId: "", userId: "" });
      setUserSearch("");
      setUserResults([]);
      setSelectedUser(null);

      await fetchTeamData(true);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to add team member.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (projectId, userId, name) => {
    const confirmed = window.confirm(`Remove ${name} from this project?`);

    if (!confirmed) return;

    const key = `${projectId}-${userId}`;

    try {
      setRemoving(key);

      await removeTeamMember(projectId, userId);

      toast.success("Member removed from project.");

      await fetchTeamData(true);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to remove team member.",
      );
    } finally {
      setRemoving("");
    }
  };

  return (
    <div className="team-page">
      <div className="team-page-header">
        <div>
          <h1>Team Members</h1>
          <p>Manage your team and see which projects everyone belongs to.</p>
        </div>

        <div className="team-header-actions">
          <button
            type="button"
            className="team-refresh-btn"
            onClick={() => fetchTeamData(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? "spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            className="team-add-btn"
            onClick={() => {
              setForm({ projectId: "", userId: "" });
              setUserSearch("");
              setUserResults([]);
              setSelectedUser(null);
              setShowAddModal(true);
            }}
          >
            <UserPlus size={16} />
            Add Member
          </button>
        </div>
      </div>

      <div className="team-stats">
        <div className="team-stat-card">
          <div className="team-stat-icon">
            <Users size={21} />
          </div>
          <div>
            <span>Unique Members</span>
            <strong>{members.length}</strong>
          </div>
        </div>

        <div className="team-stat-card">
          <div className="team-stat-icon projects">
            <FolderKanban size={21} />
          </div>
          <div>
            <span>Accessible Projects</span>
            <strong>{projects.length}</strong>
          </div>
        </div>

        <div className="team-stat-card">
          <div className="team-stat-icon memberships">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span>Total Memberships</span>
            <strong>{totalMemberships}</strong>
          </div>
        </div>
      </div>

      <div className="team-content">
        <div className="team-toolbar">
          <div>
            <h2>People in your projects</h2>
            <p>{filteredMembers.length} members found</p>
          </div>

          <div className="team-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search members..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="team-message">Loading team members...</div>
        ) : filteredMembers.length === 0 ? (
          <div className="team-empty">
            <div className="team-empty-icon">
              <Users size={28} />
            </div>
            <h3>No team members found</h3>
            <p>Add a member to one of your projects to see them here.</p>
          </div>
        ) : (
          <div className="team-members-grid">
            {filteredMembers.map((member) => (
              <div className="team-member-card" key={member._id}>
                <div className="team-member-top">
                  <div className="team-member-avatar">
                    {member.avatar ? (
                      <img src={member.avatar} alt={member.name} />
                    ) : (
                      getInitials(member.name)
                    )}
                  </div>

                  <span className="team-member-badge">
                    <span />
                    Project Member
                  </span>
                </div>

                <h3>{member.name || "Unknown User"}</h3>

                <p className="team-member-email">
                  <Mail size={14} />
                  {member.email || "No email available"}
                </p>

                <div className="team-member-projects">
                  <div className="team-member-projects-heading">
                    <span>Projects</span>
                    <strong>{member.projectsCount}</strong>
                  </div>

                  {member.projects.map((project) => {
                    const removeKey = `${project._id}-${member._id}`;

                    return (
                      <div className="team-member-project" key={project._id}>
                        <div>
                          <FolderKanban size={14} />
                          <span>{project.name}</span>
                        </div>

                        <button
                          type="button"
                          title="Remove from project"
                          disabled={removing === removeKey}
                          onClick={() =>
                            handleRemoveMember(
                              project._id,
                              member._id,
                              member.name,
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <div
          className="team-modal-overlay"
          onClick={() => {
            if (!saving) setShowAddModal(false);
          }}
        >
          <div
            className="team-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="team-modal-header">
              <div>
                <h2>Add Team Member</h2>
                <p>Add an existing user to a project.</p>
              </div>

              <button
                type="button"
                className="team-modal-close"
                disabled={saving}
                onClick={() => setShowAddModal(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleAddMember}>
              {/* Select Project */}
              <div className="team-form-group">
                <label htmlFor="team-project">Select Project</label>

                <select
                  id="team-project"
                  value={form.projectId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      projectId: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Choose a project</option>

                  {projects.map((project) => (
                    <option value={project._id} key={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search Registered Member */}
              <div className="team-form-group">
                <label htmlFor="team-user-search">
                  Search Registered Member
                </label>

                <div className="team-user-search-wrapper">
                  <div className="team-user-search-input">
                    <Search size={17} />

                    <input
                      id="team-user-search"
                      type="text"
                      placeholder="Type member name or email..."
                      value={userSearch}
                      onChange={(event) => handleUserSearch(event.target.value)}
                      autoComplete="off"
                    />

                    {searchingUsers && <RefreshCw size={16} className="spin" />}
                  </div>

                  {userResults.length > 0 && (
                    <div className="team-user-search-results">
                      {userResults.map((user) => (
                        <button
                          type="button"
                          key={user._id}
                          className="team-user-search-result"
                          onClick={() => handleSelectUser(user)}
                        >
                          <div className="team-user-search-avatar">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.name} />
                            ) : (
                              getInitials(user.name)
                            )}
                          </div>

                          <div className="team-user-search-details">
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                          </div>

                          <UserPlus size={17} />
                        </button>
                      ))}
                    </div>
                  )}

                  {userSearch.trim().length >= 2 &&
                    !searchingUsers &&
                    userResults.length === 0 &&
                    !selectedUser && (
                      <small className="team-search-empty">
                        No matching registered users found.
                      </small>
                    )}
                </div>

                {selectedUser && (
                  <div className="team-selected-user">
                    <span>
                      <ShieldCheck size={15} />
                      Selected: {selectedUser.name}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setUserSearch("");
                        setForm((current) => ({
                          ...current,
                          userId: "",
                        }));
                      }}
                    >
                      Change
                    </button>
                  </div>
                )}

                <small>
                  Search by the registered member's name or email address.
                </small>
              </div>

              {/* Actions */}
              <div className="team-modal-actions">
                <button
                  type="button"
                  className="team-cancel-btn"
                  disabled={saving}
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="team-submit-btn"
                  disabled={saving || projects.length === 0 || !form.userId}
                >
                  {saving ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Team;
