import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity as ActivityIcon,
  RefreshCw,
  Search,
  FolderKanban,
  UserRound,
  Clock3,
} from "lucide-react";
import toast from "react-hot-toast";

import { getProjects } from "../../services/projectService";
import { getProjectActivities } from "../../services/activityService";

const formatDate = (date) => {
  if (!date) return "Unknown date";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Activity = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const fetchActivities = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const projects = await getProjects();

      const results = await Promise.allSettled(
        projects.map(async (project) => {
          const response = await getProjectActivities(project._id);

          return (response.activities || []).map((item) => ({
            ...item,
            projectName: project.name,
            projectId: project._id,
          }));
        }),
      );

      const allActivities = results
        .filter((result) => result.status === "fulfilled")
        .flatMap((result) => result.value);

      allActivities.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      setActivities(allActivities);

      if (results.some((result) => result.status === "rejected")) {
        toast.error("Some project activities could not be loaded.");
      }
    } catch (error) {
      console.error("Activity fetch error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load activities.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const filteredActivities = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return activities;

    return activities.filter((item) => {
      const searchableText = [
        item.description,
        item.action,
        item.projectName,
        item.actor?.name,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(value);
    });
  }, [activities, search]);

  return (
    <div className="activity-page">
      <div className="activity-page-header">
        <div>
          <h1>Activity Feed</h1>
          <p>Follow the latest updates and actions across your projects.</p>
        </div>

        <button
          type="button"
          className="activity-refresh-btn"
          onClick={() => fetchActivities(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="activity-summary-card">
        <div className="activity-summary-icon">
          <ActivityIcon size={23} />
        </div>

        <div>
          <span>Total Activities</span>
          <strong>{activities.length}</strong>
        </div>
      </div>

      <div className="activity-content">
        <div className="activity-toolbar">
          <div>
            <h2>Recent Activity</h2>
            <p>{filteredActivities.length} activities found</p>
          </div>

          <div className="activity-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search activities..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="activity-message">Loading activities...</div>
        ) : filteredActivities.length === 0 ? (
          <div className="activity-empty">
            <div className="activity-empty-icon">
              <ActivityIcon size={28} />
            </div>

            <h3>No activities found</h3>

            <p>Project updates and task actions will appear here.</p>
          </div>
        ) : (
          <div className="activity-timeline">
            {filteredActivities.map((item) => (
              <div className="activity-timeline-item" key={item._id}>
                <div className="activity-timeline-icon">
                  <FolderKanban size={17} />
                </div>

                <div className="activity-item-content">
                  <div className="activity-item-top">
                    <strong>{item.actor?.name || "A team member"}</strong>

                    <span className="activity-item-date">
                      <Clock3 size={13} />
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <p>{item.description || item.action || "Project activity"}</p>

                  <div className="activity-item-project">
                    <FolderKanban size={13} />
                    {item.projectName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Activity;
