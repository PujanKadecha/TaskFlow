import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  ClipboardList,
  MessageSquare,
  CheckCircle2,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../../services/notificationService";

const formatDate = (date) => {
  if (!date) return "Recently";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getNotificationIcon = (type) => {
  switch (type) {
    case "task_assigned":
      return UserPlus;
    case "task_comment":
      return MessageSquare;
    case "task_completed":
      return CheckCircle2;
    default:
      return Bell;
  }
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [processingId, setProcessingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getNotifications();

      setNotifications(response.notifications || []);
    } catch (error) {
      console.error("Notification fetch error:", error);

      toast.error(
        error.response?.data?.message || "Unable to load notifications.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications],
  );

  const readCount = notifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.isRead);
    }

    if (filter === "read") {
      return notifications.filter((item) => item.isRead);
    }

    return notifications;
  }, [notifications, filter]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      setProcessingId(notificationId);

      await markNotificationAsRead(notificationId);

      setNotifications((current) =>
        current.map((item) =>
          item._id === notificationId ? { ...item, isRead: true } : item,
        ),
      );

      toast.success("Notification marked as read.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update notification.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setMarkingAll(true);

      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to mark all notifications as read.",
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?",
    );

    if (!confirmed) return;

    try {
      setProcessingId(notificationId);

      await deleteNotification(notificationId);

      setNotifications((current) =>
        current.filter((item) => item._id !== notificationId),
      );

      toast.success("Notification deleted.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to delete notification.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your team's latest activities.</p>
        </div>

        <div className="notifications-header-actions">
          <button
            type="button"
            className="notifications-action-btn"
            onClick={() => fetchNotifications(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? "spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            className="notifications-action-btn"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || markingAll}
          >
            <CheckCheck size={15} />
            {markingAll ? "Updating..." : "Mark all as read"}
          </button>
        </div>
      </div>

      <div className="notifications-stats">
        <div className="notifications-stat-card">
          <div className="notifications-stat-icon">
            <Bell size={20} />
          </div>
          <div>
            <span>Total Notifications</span>
            <strong>{notifications.length}</strong>
          </div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon unread">
            <ClipboardList size={20} />
          </div>
          <div>
            <span>Unread</span>
            <strong>{unreadCount}</strong>
          </div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon read">
            <Check size={20} />
          </div>
          <div>
            <span>Read</span>
            <strong>{readCount}</strong>
          </div>
        </div>
      </div>

      <div className="notifications-content">
        <div className="notifications-toolbar">
          <h2>All Notifications</h2>

          <div className="notifications-filter">
            <button
              type="button"
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              All
            </button>

            <button
              type="button"
              className={filter === "unread" ? "active" : ""}
              onClick={() => setFilter("unread")}
            >
              Unread
            </button>

            <button
              type="button"
              className={filter === "read" ? "active" : ""}
              onClick={() => setFilter("read")}
            >
              Read
            </button>
          </div>
        </div>

        {loading ? (
          <div className="notifications-message">Loading notifications...</div>
        ) : filteredNotifications.length === 0 ? (
          <div className="notifications-empty">
            <div className="notifications-empty-icon">
              <Bell size={27} />
            </div>

            <h3>
              {filter === "unread"
                ? "No unread notifications"
                : filter === "read"
                  ? "No read notifications"
                  : "You're all caught up!"}
            </h3>

            <p>
              {filter === "all"
                ? "New updates from your team will appear here."
                : "There are no notifications in this category."}
            </p>
          </div>
        ) : (
          <div className="notifications-list">
            {filteredNotifications.map((notification) => {
              const NotificationIcon = getNotificationIcon(notification.type);

              const isProcessing = processingId === notification._id;

              return (
                <div
                  className={`notification-item ${
                    notification.isRead ? "" : "unread"
                  }`}
                  key={notification._id}
                >
                  <div className="notification-type-icon">
                    <NotificationIcon size={19} />
                  </div>

                  <div className="notification-main">
                    <p className="notification-message">
                      {notification.message}
                    </p>

                    <div className="notification-meta">
                      <span>
                        From: {notification.sender?.name || "TaskFlow"}
                      </span>

                      <span>•</span>

                      <span>{formatDate(notification.createdAt)}</span>

                      {notification.project?.name && (
                        <>
                          <span>•</span>
                          <span className="notification-project">
                            {notification.project.name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {!notification.isRead && (
                    <span className="notification-unread-dot" title="Unread" />
                  )}

                  <div className="notification-actions">
                    {!notification.isRead && (
                      <button
                        type="button"
                        className="notification-icon-btn"
                        title="Mark as read"
                        disabled={isProcessing}
                        onClick={() => handleMarkAsRead(notification._id)}
                      >
                        <Check size={15} />
                      </button>
                    )}

                    <button
                      type="button"
                      className="notification-icon-btn delete"
                      title="Delete notification"
                      disabled={isProcessing}
                      onClick={() => handleDelete(notification._id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
