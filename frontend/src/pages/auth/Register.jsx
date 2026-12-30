import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Zap, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.name.trim().length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }

    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      toast.success("Account created! Please sign in.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration">
        <div className="auth-decoration-brand">
          <span>
            <Zap size={21} fill="white" />
          </span>
          TaskFlow
        </div>

        <div className="auth-hero">
          <div className="auth-hero-tag">GET STARTED TODAY</div>
          <h1>Bring your team's best work together.</h1>
          <p>
            Organize your projects, collaborate with your team, and turn your
            plans into progress.
          </p>

          <div className="auth-feature-card">
            <div className="auth-feature-icon">✓</div>
            <div>
              <strong>A better way to work together</strong>
              <span>Stay organized and focused on what matters.</span>
            </div>
          </div>
        </div>

        <div className="auth-decoration-footer">
          Your productivity journey starts here.
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-mobile-brand">
          <Zap size={21} /> TaskFlow
        </div>

        <div className="auth-form-container">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">CREATE YOUR ACCOUNT</span>
            <h2>Get started with TaskFlow</h2>
            <p>Fill in your details to create your workspace account.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              minLength={2}
              required
            />

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />

            <label htmlFor="password">Password</label>
            <div className="password-input">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>

        <p className="auth-copyright">© 2026 TaskFlow. All rights reserved.</p>
      </div>
    </div>
  );
}
