import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { User, Lock } from "lucide-react";
import { requestJson } from "../lib/api";
import logoImage from "../assets/589708e1c77a63b45d95b54bc0b0c219fd848f71.png";

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    password: ""
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verified = params.get("verified");
    const registered = params.get("registered");

    if (verified === "1") {
      setMessage("Email verified successfully. You can now log in.");
    } else if (verified === "already") {
      setMessage("Your email has already been verified. You can log in now.");
    } else if (registered === "1") {
      setMessage("Your account was created. Please check your email to verify it first.");
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { response, data: payload } = await requestJson("/api/auth/login.php", {
        method: "POST",
        body: JSON.stringify({
          username: formData.username,
          password: formData.password
        })
      });

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Login failed.");
      }

      const { token, redirectPath, user } = payload.data || {};
      if (token) {
        localStorage.setItem("authToken", token);
      }
      if (user?.role) {
        localStorage.setItem("userRole", user.role);
      }

      let authUser = user || null;
      if (token && user?.role) {
        try {
          const meResponse = await requestJson("/api/auth/me.php", {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          if (meResponse.response.ok && meResponse.data.success) {
            const currentUser = meResponse.data.data?.user || {};
            const profile = meResponse.data.data?.profile || {};
            authUser = {
              id: currentUser.user_id || currentUser.id || user.id,
              role: currentUser.user_role || currentUser.role || user.role,
              username: currentUser.username || user.username,
              fullName: currentUser.full_name || currentUser.fullName || user.fullName,
              avatarUrl: currentUser.avatar_url || currentUser.avatarUrl || user.avatarUrl || "",
              firstName: profile.firstName || "",
              lastName: profile.lastName || "",
              gender: profile.gender || "",
              birthdate: profile.birthdate || "",
              email: currentUser.email || user.email,
              phone: currentUser.phone || user.phone,
              address: profile.address || user.address || "",
              memberSince: profile.member_since || user.memberSince || ""
            };
          }
        } catch {
          authUser = {
            ...user,
            avatarUrl: user.avatarUrl || "",
            address: user.address || "",
            memberSince: user.memberSince || ""
          };
        }
      }

      if (authUser) {
        localStorage.setItem("authUser", JSON.stringify(authUser));
      }

      navigate(redirectPath || "/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="p-8 shadow-xl">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <img src={logoImage} alt="Lechon Ni Dodong" className="w-24 h-24 object-contain" />
              </div>
            </div>
            <h1 className="text-3xl font-medium text-foreground mb-2">Lechon Ni Dodong</h1>
            <p className="text-muted-foreground">Sign in to your account</p>
          </div>

          {message ? (
            <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {message}
            </div>
          ) : null}

          {error ? (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-foreground">
                Username or Email
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Enter your username or email"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="pl-10 h-12 border-gray-300 focus:border-primary focus:ring-primary/20"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-foreground">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="pl-10 h-12 border-gray-300 focus:border-primary focus:ring-primary/20"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white text-base font-medium"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <button
                onClick={() => navigate("/register")}
                className="text-primary hover:underline font-medium"
              >
                Create one now
              </button>
            </p>
          </div>
        </Card>

      </div>
    </div>
  );
}
export default Login;
