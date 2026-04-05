import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { User, Mail, Phone, Pencil, Save, X, Briefcase, Calendar, LogOut, Minus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StaffLayout } from "../components/StaffLayout";
import { requestJson } from "../lib/api";

function composeFullName(data = {}) {
  return [data.firstName, data.lastName]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(" ");
}

function StaffProfile() {
  const navigate = useNavigate();
  const initialStaffData = {
    firstName: "",
    lastName: "",
    gender: "",
    birthdate: "",
    fullName: "",
    avatarUrl: "",
    username: "",
    email: "",
    phone: "",
    role: "",
    employeeId: "",
    joinedDate: ""
  };
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [staffData, setStaffData] = useState(initialStaffData);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState(initialStaffData);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const getInitials = (name) => {
    if (!name) {
      return "?";
    }

    const names = name
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (names.length >= 2) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }

    return name.substring(0, 2).toUpperCase();
  };

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const cachedUser = localStorage.getItem("authUser");

    if (!token && !cachedUser) {
      navigate("/", { replace: true });
      return;
    }

    const loadProfile = async () => {
      try {
        if (token) {
          const { response, data } = await requestJson("/api/auth/me.php", {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load staff profile.");
          }

          const user = data.data?.user || {};
          const profile = data.data?.profile || {};

          const nextStaffData = {
            firstName: profile.firstName || profile.first_name || "",
            lastName: profile.lastName || profile.last_name || "",
            gender: profile.gender || "",
            birthdate: profile.birthdate || "",
            fullName: profile.fullName || user.full_name || user.fullName || composeFullName(profile),
            avatarUrl: user.avatar_url || user.avatarUrl || "",
            username: user.username || "",
            email: user.email || "",
            phone: user.phone || "",
            role: profile.role_title || user.user_role || "",
            employeeId: profile.employee_id || "",
            joinedDate: profile.joined_date || ""
          };

          setStaffData(nextStaffData);
          setEditedData(nextStaffData);
          localStorage.setItem(
            "authUser",
            JSON.stringify({
              id: user.user_id || user.id,
              role: user.user_role || user.role,
              username: nextStaffData.username,
              fullName: nextStaffData.fullName,
              avatarUrl: nextStaffData.avatarUrl,
              firstName: nextStaffData.firstName,
              lastName: nextStaffData.lastName,
              gender: nextStaffData.gender,
              birthdate: nextStaffData.birthdate,
              email: nextStaffData.email,
              phone: nextStaffData.phone
            })
          );
        } else if (cachedUser) {
          const parsed = JSON.parse(cachedUser);
          const nextStaffData = {
            firstName: parsed.firstName || "",
            lastName: parsed.lastName || "",
            gender: parsed.gender || "",
            birthdate: parsed.birthdate || "",
            fullName: parsed.fullName || parsed.full_name || composeFullName(parsed),
            avatarUrl: parsed.avatarUrl || "",
            username: parsed.username || "",
            email: parsed.email || "",
            phone: parsed.phone || "",
            role: "",
            employeeId: "",
            joinedDate: ""
          };

          setStaffData(nextStaffData);
          setEditedData(nextStaffData);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load staff profile.";
        if (message.toLowerCase().includes("unauthorized") && cachedUser) {
          const parsed = JSON.parse(cachedUser);
          const nextStaffData = {
            firstName: parsed.firstName || "",
            lastName: parsed.lastName || "",
            gender: parsed.gender || "",
            birthdate: parsed.birthdate || "",
            fullName: parsed.fullName || parsed.full_name || composeFullName(parsed),
            avatarUrl: parsed.avatarUrl || "",
            username: parsed.username || "",
            email: parsed.email || "",
            phone: parsed.phone || "",
            role: "",
            employeeId: "",
            joinedDate: ""
          };

          setStaffData(nextStaffData);
          setEditedData(nextStaffData);
          setLoadError("");
          return;
        }

        setLoadError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const handleEdit = () => {
    setIsEditing(true);
    setEditedData(staffData);
  };
  const handleSave = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setLoadError("You are not logged in.");
      return;
    }

    try {
      const { response, data } = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: editedData.firstName,
          lastName: editedData.lastName,
          gender: editedData.gender,
          birthdate: editedData.birthdate,
          fullName: editedData.fullName,
          email: editedData.email,
          phone: editedData.phone
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      const nextStaffData = { ...staffData, ...editedData };
      setStaffData(nextStaffData);
      setEditedData(nextStaffData);
      setIsEditing(false);

      const cachedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...cachedUser,
          fullName: nextStaffData.fullName,
          full_name: nextStaffData.fullName,
          avatarUrl: nextStaffData.avatarUrl,
          firstName: nextStaffData.firstName,
          lastName: nextStaffData.lastName,
          gender: nextStaffData.gender,
          birthdate: nextStaffData.birthdate,
          email: nextStaffData.email,
          phone: nextStaffData.phone
        })
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to update staff profile.");
    }
  };
  const handleCancel = () => {
    setEditedData(staffData);
    setIsEditing(false);
  };
  const handleInputChange = (field, value) => {
    setEditedData((prev) => {
      const next = { ...prev, [field]: value };
      return {
        ...next,
        fullName: composeFullName(next)
      };
    });
  };
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };
  const handleAvatarSelected = async (event) => {
    const file = event.target.files?.[0];
    const token = localStorage.getItem("authToken");

    if (!file || !token) {
      return;
    }

    setLoadError("");
    setUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "profile");

      const uploadResult = await requestJson("/api/upload.php", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      if (!uploadResult.response.ok || !uploadResult.data.success) {
        throw new Error(uploadResult.data.message || "Unable to upload profile photo.");
      }

      const avatarUrl = uploadResult.data.data?.url || "";
      const saveResult = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          avatarUrl
        })
      });

      if (!saveResult.response.ok || !saveResult.data.success) {
        throw new Error(saveResult.data.message || "Unable to save profile photo.");
      }

      const user = saveResult.data.data?.user || {};
      const profile = saveResult.data.data?.profile || {};
      const nextStaffData = {
        firstName: profile.firstName || profile.first_name || "",
        lastName: profile.lastName || profile.last_name || "",
        gender: profile.gender || "",
        birthdate: profile.birthdate || "",
        fullName: profile.fullName || user.full_name || user.fullName || composeFullName(profile),
        avatarUrl: user.avatar_url || user.avatarUrl || "",
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        role: profile.role_title || user.user_role || "",
        employeeId: profile.employee_id || "",
        joinedDate: profile.joined_date || ""
      };

      setStaffData(nextStaffData);
      setEditedData(nextStaffData);

      const cachedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...cachedUser,
          avatarUrl: nextStaffData.avatarUrl
        })
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to upload profile photo.");
    } finally {
      setUploadingAvatar(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };
  const handleRemoveAvatar = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      return;
    }

    setLoadError("");
    setUploadingAvatar(true);

    try {
      const saveResult = await requestJson("/api/profile.php", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          avatarUrl: ""
        })
      });

      if (!saveResult.response.ok || !saveResult.data.success) {
        throw new Error(saveResult.data.message || "Unable to remove profile photo.");
      }

      const user = saveResult.data.data?.user || {};
      const profile = saveResult.data.data?.profile || {};
      const nextStaffData = {
        firstName: profile.firstName || profile.first_name || "",
        lastName: profile.lastName || profile.last_name || "",
        gender: profile.gender || "",
        birthdate: profile.birthdate || "",
        fullName: profile.fullName || user.full_name || user.fullName || composeFullName(profile),
        avatarUrl: "",
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        role: profile.role_title || user.user_role || "",
        employeeId: profile.employee_id || "",
        joinedDate: profile.joined_date || ""
      };

      setStaffData(nextStaffData);
      setEditedData(nextStaffData);

      const cachedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...cachedUser,
          avatarUrl: ""
        })
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to remove profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };
  const handleLogout = () => {
    localStorage.removeItem("userRole");
    navigate("/");
  };
  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Staff Profile</h1>
          <p className="text-muted-foreground">Manage your staff account information</p>
        </div>

        <div className="max-w-2xl mx-auto space-y-6">
          {loadError ? (
            <Card className="p-6 border-red-200 bg-red-50">
              <p className="text-red-700">{loadError}</p>
            </Card>
          ) : null}

          {isLoading ? (
            <Card className="p-6">
              <p className="text-muted-foreground">Loading staff profile...</p>
            </Card>
          ) : null}

          <Card className="p-6">
            <div className="flex flex-col items-center">
              <div className="relative">
              {staffData.avatarUrl ? (
                <img
                  src={staffData.avatarUrl}
                  alt={staffData.fullName || "Staff profile"}
                  className="w-24 h-24 rounded-full object-cover mb-2 border border-primary/10"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                  <span className="text-3xl font-medium text-primary">
                    {getInitials(staffData.fullName)}
                  </span>
                </div>
              )}
                <button
                  onClick={staffData.avatarUrl ? handleRemoveAvatar : handleAvatarClick}
                  className={`absolute bottom-0 left-1/2 flex h-8 w-8 -translate-x-1/2 translate-y-2 items-center justify-center rounded-full text-white transition-colors ${
                    staffData.avatarUrl
                      ? "bg-red-500 hover:bg-red-400"
                      : "bg-primary hover:bg-primary/90"
                  }`}
                  aria-label={staffData.avatarUrl ? "Remove profile photo" : "Upload profile photo"}
                  disabled={uploadingAvatar}
                >
                  {staffData.avatarUrl ? (
                    <Minus className="h-4 w-4" />
                  ) : (
                    <Pencil className="h-4 w-4" />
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
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {uploadingAvatar
                  ? "Updating photo..."
                  : staffData.avatarUrl
                    ? "Tap the minus icon to remove the photo"
                    : "Tap the pencil icon to upload a photo"}
              </p>
              <h2 className="text-xl font-medium text-foreground mt-4">
                {staffData.fullName || "Staff Profile"}
              </h2>
              <p className="text-sm text-muted-foreground">{staffData.role || "Staff"}</p>
              {staffData.employeeId ? (
                <div className="mt-2 px-3 py-1 bg-primary/10 rounded-full">
                  <p className="text-xs font-medium text-primary">{staffData.employeeId}</p>
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-medium text-foreground">Personal Information</h2>
              {!isEditing ? (
                <Button
                  onClick={handleEdit}
                  variant="outline"
                  size="sm"
                  className="border-primary/20 text-primary hover:bg-primary/5"
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    size="sm"
                    className="border-gray-300"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-white"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-4 h-4" />
                    First Name
                  </Label>
                  {isEditing ? (
                    <Input
                      id="firstName"
                      value={editedData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      className="border-primary/20"
                    />
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName" className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-4 h-4" />
                    Last Name
                  </Label>
                  {isEditing ? (
                    <Input
                      id="lastName"
                      value={editedData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      className="border-primary/20"
                    />
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.lastName}</p>
                  )}
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="fullName" className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-4 h-4" />
                    Full Name Preview
                  </Label>
                  <p className="text-foreground font-medium pl-6">{isEditing ? editedData.fullName : staffData.fullName}</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-4 h-4" />
                    Email Address
                  </Label>
                  {isEditing ? (
                    <Input
                      id="email"
                      type="email"
                      value={editedData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className="border-primary/20"
                    />
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4" />
                    Phone Number
                  </Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      type="tel"
                      value={editedData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      className="border-primary/20"
                    />
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.phone}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender" className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-4 h-4" />
                    Gender
                  </Label>
                  {isEditing ? (
                    <select
                      id="gender"
                      value={editedData.gender}
                      onChange={(e) => handleInputChange("gender", e.target.value)}
                      className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.gender || "Not set"}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birthdate" className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    Birthdate
                  </Label>
                  {isEditing ? (
                    <Input
                      id="birthdate"
                      type="date"
                      value={editedData.birthdate}
                      onChange={(e) => handleInputChange("birthdate", e.target.value)}
                      className="border-primary/20"
                    />
                  ) : (
                    <p className="text-foreground font-medium pl-6">{staffData.birthdate || "Not set"}</p>
                  )}
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-4 h-4" />
                    Username
                  </Label>
                  <p className="text-foreground font-medium pl-6">{staffData.username}</p>
                  <p className="text-xs text-muted-foreground pl-6">Username cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-muted-foreground">
                    <Briefcase className="w-4 h-4" />
                    Role
                  </Label>
                  <p className="text-foreground font-medium pl-6">{staffData.role}</p>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    Joined Date
                  </Label>
                  <p className="text-foreground font-medium pl-6">{staffData.joinedDate}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Account Actions</h2>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full border-red-200 text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </Card>
        </div>
      </div>
    </StaffLayout>
  );
}
export default StaffProfile;

