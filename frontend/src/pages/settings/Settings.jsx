import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from "../../services/userService";

const Settings = () => {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    avatar: "",
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);

        const user = await getMyProfile();

        setProfile({
          name: user.name || "",
          email: user.email || "",
          avatar: user.avatar || "",
        });
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Unable to load your profile.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    if (profile.name.trim().length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }

    try {
      setSavingProfile(true);

      const updatedUser = await updateMyProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        avatar: profile.avatar.trim(),
      });

      setProfile({
        name: updatedUser.name || "",
        email: updatedUser.email || "",
        avatar: updatedUser.avatar || "",
      });

      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update your profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    if (!passwords.currentPassword || !passwords.newPassword) {
      toast.error("Please fill in all password fields.");
      return;
    }

    if (passwords.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      await changeMyPassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      toast.success("Password changed. Please log in again.");

      // Backend invalidates the current session after password change.
      window.location.href = "/login";
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to change your password.",
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  if (loading) {
    return (
      <div className="settings-loading">
        <RefreshCw size={22} className="spin" />
        <span>Loading account settings...</span>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <h1>Account Settings</h1>
          <p>Manage your profile and account security.</p>
        </div>
      </div>

      {/* Profile Settings */}
      <section className="settings-card">
        <div className="settings-card-header">
          <div className="settings-section-icon">
            <UserRound size={20} />
          </div>

          <div>
            <h2>Profile Information</h2>
            <p>Update your personal account details.</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile}>
          <div className="settings-profile-preview">
            <div className="settings-profile-avatar">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.name} />
              ) : (
                profile.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()
              )}
            </div>

            <div>
              <strong>{profile.name}</strong>
              <span>{profile.email}</span>
            </div>
          </div>

          <div className="settings-form-grid">
            <div className="settings-field">
              <label htmlFor="settings-name">Full Name</label>

              <input
                id="settings-name"
                name="name"
                type="text"
                value={profile.name}
                onChange={handleProfileChange}
                placeholder="Enter your full name"
                required
                minLength={2}
              />
            </div>

            <div className="settings-field">
              <label htmlFor="settings-email">Email Address</label>

              <input
                id="settings-email"
                name="email"
                type="email"
                value={profile.email}
                onChange={handleProfileChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="settings-field settings-full-width">
              <label htmlFor="settings-avatar">Avatar URL</label>

              <input
                id="settings-avatar"
                name="avatar"
                type="url"
                value={profile.avatar}
                onChange={handleProfileChange}
                placeholder="https://example.com/avatar.png"
              />

              <small>Optional. Add a publicly accessible image URL.</small>
            </div>
          </div>

          <div className="settings-form-actions">
            <button
              type="submit"
              className="settings-save-btn"
              disabled={savingProfile}
            >
              <Save size={16} />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Password Settings */}
      <section className="settings-card">
        <div className="settings-card-header">
          <div className="settings-section-icon security">
            <LockKeyhole size={20} />
          </div>

          <div>
            <h2>Change Password</h2>
            <p>Update your password to keep your account secure.</p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange}>
          {[
            {
              id: "currentPassword",
              label: "Current Password",
              key: "current",
            },
            {
              id: "newPassword",
              label: "New Password",
              key: "new",
            },
            {
              id: "confirmPassword",
              label: "Confirm New Password",
              key: "confirm",
            },
          ].map((field) => (
            <div className="settings-field" key={field.id}>
              <label htmlFor={field.id}>{field.label}</label>

              <div className="settings-password-input">
                <input
                  id={field.id}
                  type={showPasswords[field.key] ? "text" : "password"}
                  value={passwords[field.id]}
                  onChange={(event) =>
                    setPasswords((current) => ({
                      ...current,
                      [field.id]: event.target.value,
                    }))
                  }
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  autoComplete="new-password"
                  required
                  minLength={field.id === "newPassword" ? 8 : undefined}
                />

                <button
                  type="button"
                  onClick={() => togglePasswordVisibility(field.key)}
                  aria-label={
                    showPasswords[field.key] ? "Hide password" : "Show password"
                  }
                >
                  {showPasswords[field.key] ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>
          ))}

          <div className="settings-security-note">
            <ShieldCheck size={17} />
            Your password must contain at least 8 characters.
          </div>

          <div className="settings-form-actions">
            <button
              type="submit"
              className="settings-save-btn"
              disabled={changingPassword}
            >
              <LockKeyhole size={16} />
              {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default Settings;
