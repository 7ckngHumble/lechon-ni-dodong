import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminLayout } from "../components/AdminLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Edit, Save, X, ShieldCheck, Lock, LogOut, Minus } from "lucide-react";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function composeFullName(data = {}) {
  return [data.firstName, data.lastName]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(" ");
}

function AdminProfile() {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    birthdate: "",
    fullName: "",
    username: "",
    avatarUrl: "",
    email: "",
    phone: "",
    userRole: "admin",
    roleLabel: "Administrator",
    accessLevel: "Full Access",
    joinedDate: "",
    lastLoginAt: ""
  });
  const [editData, setEditData] = useState({ ...profileData });
  const fileInputRef = useRef(null);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const formatJoinDate = (value) => {
    if (!value) {
      return "";
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric"
        });
  };

  const buildProfileState = useCallback((user = {}, profile = {}) => {
    const userRole = String(user.user_role || "admin").toLowerCase();

    const roleLabelMap = {
      admin: "Administrator",
      staff: "Staff Member",
      customer: "Customer"
    };

    const accessLevelMap = {
      admin: "Full Access",
      staff: "Limited Access",
      customer: "Standard Access"
    };

    return {
      firstName: profile.firstName || profile.first_name || "",
      lastName: profile.lastName || profile.last_name || "",
      gender: profile.gender || "",
      birthdate: profile.birthdate || "",
      fullName:
        profile.fullName ||
        user.full_name ||
        user.fullName ||
        composeFullName({
          firstName: profile.firstName || profile.first_name || "",
          lastName: profile.lastName || profile.last_name || ""
        }),
      username: user.username || "",
      avatarUrl: user.avatar_url || user.avatarUrl || "",
      email: user.email || "",
      phone: user.phone || "",
      userRole,
      roleLabel: roleLabelMap[userRole] || "Administrator",
      accessLevel: accessLevelMap[userRole] || "Full Access",
      joinedDate: user.created_at || "",
      lastLoginAt: user.last_login_at || ""
    };
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        navigate("/", { replace: true });
        return;
      }

      try {
        const { response, data } = await requestJson("/api/auth/me.php", {
          headers: authHeaders()
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load admin profile.");
        }

        const nextProfile = buildProfileState(data.data?.user || {}, data.data?.profile || {});

        setProfileData(nextProfile);
        setEditData(nextProfile);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load admin profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [buildProfileState, navigate]);

  const handleEdit = () => {
    setIsEditing(true);
    setEditData({ ...profileData });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({ ...profileData });
  };

  const handleSave = async () => {
    setError("");
    setMessage("");

    try {
      const { response, data } = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          firstName: editData.firstName,
          lastName: editData.lastName,
          gender: editData.gender,
          birthdate: editData.birthdate,
          fullName: editData.fullName,
          username: editData.username,
          email: editData.email,
          phone: editData.phone
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      const nextProfile = buildProfileState(data.data?.user || {}, data.data?.profile || {});

      setProfileData(nextProfile);
      setIsEditing(false);
      setMessage("Profile updated successfully.");

      const savedAuthUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...savedAuthUser,
          firstName: nextProfile.firstName,
          lastName: nextProfile.lastName,
          gender: nextProfile.gender,
          birthdate: nextProfile.birthdate,
          username: nextProfile.username,
          fullName: nextProfile.fullName,
          full_name: nextProfile.fullName,
          avatarUrl: nextProfile.avatarUrl,
          email: nextProfile.email,
          phone: nextProfile.phone,
          user_role: profileData.userRole
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update profile.");
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarSelected = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError("");
    setMessage("");
    setUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "profile");

      const uploadResult = await requestJson("/api/upload.php", {
        method: "POST",
        headers: authHeaders(),
        body: formData
      });

      if (!uploadResult.response.ok || !uploadResult.data.success) {
        throw new Error(uploadResult.data.message || "Unable to upload profile photo.");
      }

      const avatarUrl = uploadResult.data.data?.url || "";
      const saveResult = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          avatarUrl
        })
      });

      if (!saveResult.response.ok || !saveResult.data.success) {
        throw new Error(saveResult.data.message || "Unable to save profile photo.");
      }

      const nextProfile = buildProfileState(saveResult.data.data?.user || {}, saveResult.data.data?.profile || {});
      setProfileData(nextProfile);
      setEditData(nextProfile);
      setMessage("Profile photo updated successfully.");

      const savedAuthUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...savedAuthUser,
          avatarUrl: nextProfile.avatarUrl
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload profile photo.");
    } finally {
      setUploadingAvatar(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };

  const handleRemoveAvatar = async () => {
    setError("");
    setMessage("");
    setUploadingAvatar(true);

    try {
      const saveResult = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          avatarUrl: ""
        })
      });

      if (!saveResult.response.ok || !saveResult.data.success) {
        throw new Error(saveResult.data.message || "Unable to remove profile photo.");
      }

      const nextProfile = buildProfileState(saveResult.data.data?.user || {}, saveResult.data.data?.profile || {});
      setProfileData(nextProfile);
      setEditData(nextProfile);
      setMessage("Profile photo removed.");

      const savedAuthUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...savedAuthUser,
          avatarUrl: ""
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    try {
      const { response, data } = await requestJson("/api/profile-password.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          confirmPassword: passwordData.confirmPassword
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to change password.");
      }

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
      setMessage("Password updated successfully. Please log in again.");

      setTimeout(() => {
        localStorage.removeItem("userRole");
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
        navigate("/");
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change password.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("userRole");
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    navigate("/");
  };

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Admin Profile</h1>
          <p className="text-muted-foreground">Manage your administrator account settings</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        {message ? (
          <Card className="p-4 mb-6 border-green-200 bg-green-50">
            <p className="text-green-700">{message}</p>
          </Card>
        ) : null}

        <Card className="p-6 lg:p-8">
          {loading ? (
            <p className="text-muted-foreground">Loading admin profile...</p>
          ) : (
            <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-200">
              <div className="relative">
                {profileData.avatarUrl ? (
                  <img
                  src={profileData.avatarUrl}
                  alt={profileData.fullName || "Admin profile"}
                    className="w-24 h-24 rounded-full object-cover flex-shrink-0 border border-gray-200"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gradient-to-br from-gray-800 to-gray-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-12 h-12 text-white" />
                  </div>
                )}
                <button
                  onClick={profileData.avatarUrl ? handleRemoveAvatar : handleAvatarClick}
                  className={`absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors ${
                    profileData.avatarUrl
                      ? "bg-red-500 hover:bg-red-400"
                      : "bg-gray-900 hover:bg-gray-800"
                  }`}
                  aria-label={profileData.avatarUrl ? "Remove profile photo" : "Upload profile photo"}
                  disabled={uploadingAvatar}
                >
                  {profileData.avatarUrl ? (
                    <Minus className="h-4 w-4" />
                  ) : (
                    <Edit className="h-4 w-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarSelected}
                />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-medium text-foreground mb-1">
                  {isEditing ? editData.fullName : profileData.fullName || "Admin"}
                </h2>
                <p className="text-muted-foreground">{profileData.roleLabel}</p>
                <p className="text-sm text-muted-foreground mt-1">@{profileData.username || "admin"}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Member since{" "}
                  {profileData.joinedDate ? formatJoinDate(profileData.joinedDate) : "Unknown"}
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {uploadingAvatar
                    ? "Updating photo..."
                    : profileData.avatarUrl
                      ? "Tap the minus icon to remove the photo"
                      : "Tap the edit icon to upload a photo"}
                </p>
              </div>
              {!isEditing && (
                <Button onClick={handleEdit} variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
          )}

          {isEditing ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={editData.firstName}
                    onChange={(e) => {
                      const nextData = { ...editData, firstName: e.target.value };
                      setEditData({ ...nextData, fullName: composeFullName(nextData) });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={editData.lastName}
                    onChange={(e) => {
                      const nextData = { ...editData, lastName: e.target.value };
                      setEditData({ ...nextData, fullName: composeFullName(nextData) });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={editData.username}
                    onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                    placeholder="Choose a username"
                  />
                  <p className="text-xs text-muted-foreground">
                    3 to 30 characters. Use letters, numbers, dots, underscores, or hyphens only.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Input
                    id="gender"
                    value={editData.gender}
                    onChange={(e) => setEditData({ ...editData, gender: e.target.value })}
                    placeholder="Enter gender"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="birthdate">Birthdate</Label>
                  <Input
                    id="birthdate"
                    type="date"
                    value={editData.birthdate}
                    onChange={(e) => setEditData({ ...editData, birthdate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={editData.email}
                    onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={editData.phone}
                    onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input id="role" value={editData.roleLabel} disabled className="bg-gray-50" />
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button onClick={handleSave} className="bg-gray-900 hover:bg-gray-800 text-white">
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button onClick={handleCancel} variant="outline">
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">First Name</Label>
                  <p className="text-foreground font-medium">{profileData.firstName || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Last Name</Label>
                  <p className="text-foreground font-medium">{profileData.lastName || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Full Name</Label>
                  <p className="text-foreground font-medium">{profileData.fullName || "Admin"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Email Address</Label>
                  <p className="text-foreground font-medium">{profileData.email}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Phone Number</Label>
                  <p className="text-foreground font-medium">{profileData.phone || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Gender</Label>
                  <p className="text-foreground font-medium">{profileData.gender || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Birthdate</Label>
                  <p className="text-foreground font-medium">{profileData.birthdate || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground text-sm mb-2">Role</Label>
                  <p className="text-foreground font-medium">{profileData.roleLabel}</p>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:p-8 mt-6">
          <h2 className="text-xl font-medium text-foreground mb-6 flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Security Settings
          </h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                placeholder="Enter current password"
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Enter new password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                value={passwordData.confirmPassword}
                onChange={(e) =>
                  setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                }
                required
              />
            </div>
            <div className="pt-2">
              <Button type="submit" className="bg-gray-900 hover:bg-gray-800 text-white">
                <Lock className="w-4 h-4 mr-2" />
                Change Password
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 lg:p-8 mt-6">
          <h2 className="text-xl font-medium text-foreground mb-4">Account Information</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Account Type</span>
              <span className="text-sm font-medium text-foreground">{profileData.roleLabel}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Access Level</span>
              <span className="text-sm font-medium text-foreground">{profileData.accessLevel}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Last Login</span>
              <span className="text-sm font-medium text-foreground">
                {profileData.lastLoginAt
                  ? new Date(profileData.lastLoginAt).toLocaleString()
                  : "Not available"}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:p-8 mt-6">
          <Button onClick={handleLogout} className="bg-red-500 hover:bg-red-400 text-white">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </Card>
      </div>
    </AdminLayout>
  );
}

export default AdminProfile;
