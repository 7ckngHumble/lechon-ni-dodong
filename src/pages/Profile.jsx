import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, MapPin, LogOut, Pencil, Save, X, Home, Minus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { requestJson } from "../lib/api";

function normalizeText(value) {
  const normalized = String(value ?? "").trim();
  if (
    normalized === "" ||
    normalized.toLowerCase() === "n/a" ||
    normalized.toLowerCase() === "null" ||
    normalized.toLowerCase() === "undefined"
  ) {
    return "";
  }

  return normalized;
}

function composeAddress(data = {}) {
  return [
    data.houseStreet,
    data.barangay,
    data.cityMunicipality,
    data.province,
    data.postalCode
  ]
    .map((value) => normalizeText(value))
    .filter(Boolean)
    .join(", ");
}

function composeFullName(data = {}) {
  return [data.firstName, data.lastName]
    .map((value) => normalizeText(value))
    .filter(Boolean)
    .join(" ");
}

function Profile() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const initialUserData = {
    firstName: "",
    lastName: "",
    gender: "",
    birthdate: "",
    fullName: "",
    avatarUrl: "",
    email: "",
    phone: "",
    houseStreet: "",
    barangay: "",
    cityMunicipality: "",
    province: "",
    postalCode: "",
    address: "",
    memberSince: ""
  };
  const [userData, setUserData] = useState(initialUserData);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState(initialUserData);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const clearSession = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("userRole");
  };

  const mapProfileData = (user = {}, profile = {}) => {
    const next = {
      firstName: normalizeText(profile.firstName || profile.first_name),
      lastName: normalizeText(profile.lastName || profile.last_name),
      gender: normalizeText(profile.gender),
      birthdate: normalizeText(profile.birthdate || profile.birth_date),
      avatarUrl: normalizeText(user.avatar_url || user.avatarUrl),
      email: normalizeText(user.email),
      phone: normalizeText(user.phone),
      houseStreet: normalizeText(profile.houseStreet || profile.house_street),
      barangay: normalizeText(profile.barangay),
      cityMunicipality: normalizeText(profile.cityMunicipality || profile.city_municipality),
      province: normalizeText(profile.province),
      postalCode: normalizeText(profile.postalCode || profile.postal_code),
      memberSince: normalizeText(profile.member_since)
    };

    return {
      ...next,
      fullName: normalizeText(profile.fullName || user.full_name || user.fullName) || composeFullName(next),
      address: normalizeText(profile.address) || composeAddress(next)
    };
  };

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
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    const loadProfile = async () => {
      try {
        const { response, data } = await requestJson("/api/auth/me.php", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load profile.");
        }

        const nextUserData = mapProfileData(data.data?.user || {}, data.data?.profile || {});

        setUserData(nextUserData);
        setEditedData(nextUserData);
        localStorage.setItem(
          "authUser",
          JSON.stringify({
            id: data.data?.user?.user_id || data.data?.user?.id,
            role: data.data?.user?.user_role || data.data?.user?.role,
            username: data.data?.user?.username || "",
            fullName: nextUserData.fullName,
            full_name: nextUserData.fullName,
            avatarUrl: nextUserData.avatarUrl,
            firstName: nextUserData.firstName,
            lastName: nextUserData.lastName,
            gender: nextUserData.gender,
            birthdate: nextUserData.birthdate,
            email: nextUserData.email,
            phone: nextUserData.phone,
            address: nextUserData.address,
            houseStreet: nextUserData.houseStreet,
            barangay: nextUserData.barangay,
            cityMunicipality: nextUserData.cityMunicipality,
            province: nextUserData.province,
            postalCode: nextUserData.postalCode,
            memberSince: nextUserData.memberSince
          })
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load profile.";
        if (message.toLowerCase().includes("unauthorized")) {
          clearSession();
          navigate("/", { replace: true });
          return;
        }

        setLoadError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditedData(userData);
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
          phone: editedData.phone,
          houseStreet: editedData.houseStreet,
          barangay: editedData.barangay,
          cityMunicipality: editedData.cityMunicipality,
          province: editedData.province,
          postalCode: editedData.postalCode
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      const fresh = await requestJson("/api/auth/me.php", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!fresh.response.ok || !fresh.data.success) {
        throw new Error(fresh.data.message || "Unable to reload profile.");
      }

      const nextUserData = mapProfileData(fresh.data.data?.user || {}, fresh.data.data?.profile || {});

      setUserData(nextUserData);
      setEditedData(nextUserData);
      setIsEditing(false);

      const cachedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...cachedUser,
          fullName: nextUserData.fullName,
          full_name: nextUserData.fullName,
          avatarUrl: nextUserData.avatarUrl,
          firstName: nextUserData.firstName,
          lastName: nextUserData.lastName,
          gender: nextUserData.gender,
          birthdate: nextUserData.birthdate,
          email: nextUserData.email,
          phone: nextUserData.phone,
          address: nextUserData.address,
          houseStreet: nextUserData.houseStreet,
          barangay: nextUserData.barangay,
          cityMunicipality: nextUserData.cityMunicipality,
          province: nextUserData.province,
          postalCode: nextUserData.postalCode,
          memberSince: nextUserData.memberSince
        })
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to update profile.");
    }
  };

  const handleCancel = () => {
    setEditedData(userData);
    setIsEditing(false);
  };

  const handleInputChange = (field, value) => {
    setEditedData((prev) => {
      const next = { ...prev, [field]: value };
      return {
        ...next,
        fullName: composeFullName(next),
        address: composeAddress(next)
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

      const nextUserData = mapProfileData(saveResult.data.data?.user || {}, saveResult.data.data?.profile || {});
      setUserData(nextUserData);
      setEditedData(nextUserData);

      const cachedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          ...cachedUser,
          avatarUrl: nextUserData.avatarUrl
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

      const nextUserData = mapProfileData(saveResult.data.data?.user || {}, saveResult.data.data?.profile || {});
      setUserData(nextUserData);
      setEditedData(nextUserData);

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

  const renderAddressInput = (field, label, icon = null, placeholder = "") => (
    <div>
      <Label htmlFor={field} className="flex items-center gap-2 mb-2">
        {icon}
        {label}
      </Label>
      <Input
        id={field}
        type="text"
        value={isEditing ? editedData[field] : userData[field]}
        onChange={(e) => handleInputChange(field, e.target.value)}
        readOnly={!isEditing}
        placeholder={placeholder}
        className={isEditing ? "border-primary/20" : "bg-muted/50"}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">My Profile</h1>
          <p className="text-muted-foreground">Manage your account information</p>
        </div>

        <div className="max-w-2xl mx-auto space-y-6">
          {loadError ? (
            <Card className="p-6 border-red-200 bg-red-50">
              <p className="text-red-700">{loadError}</p>
            </Card>
          ) : null}

          {isLoading ? (
            <Card className="p-6">
              <p className="text-muted-foreground">Loading your profile...</p>
            </Card>
          ) : null}

          <Card className="p-6">
            <div className="flex flex-col items-center">
              <div className="relative">
                {userData.avatarUrl ? (
                  <img
                    src={userData.avatarUrl}
                    alt={userData.fullName || "Profile"}
                    className="w-24 h-24 rounded-full object-cover mb-2 border border-primary/10"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                    <span className="text-3xl font-medium text-primary">{getInitials(userData.fullName)}</span>
                  </div>
                )}
                <button
                  onClick={userData.avatarUrl ? handleRemoveAvatar : handleAvatarClick}
                  className={`absolute bottom-0 left-1/2 flex h-8 w-8 -translate-x-1/2 translate-y-2 items-center justify-center rounded-full text-white transition-colors ${
                    userData.avatarUrl
                      ? "bg-red-500 hover:bg-red-400"
                      : "bg-primary hover:bg-primary/90"
                  }`}
                  aria-label={userData.avatarUrl ? "Remove profile photo" : "Upload profile photo"}
                  disabled={uploadingAvatar}
                >
                  {userData.avatarUrl ? <Minus className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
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
                  : userData.avatarUrl
                    ? "Tap the minus icon to remove the photo"
                    : "Tap the pencil icon to upload a photo"}
              </p>
              <h2 className="text-xl font-medium text-foreground mt-4">
                {userData.fullName || "Your Profile"}
              </h2>
              <p className="text-sm text-muted-foreground">{userData.email || "No email yet"}</p>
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
                    className="border-gray-300 text-gray-600 hover:bg-gray-50"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button onClick={handleSave} size="sm" className="bg-primary hover:bg-primary/90 text-white">
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="firstName" className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-primary" />
                  First Name
                </Label>
                <Input
                  id="firstName"
                  type="text"
                  value={isEditing ? editedData.firstName : userData.firstName}
                  onChange={(e) => handleInputChange("firstName", e.target.value)}
                  readOnly={!isEditing}
                  placeholder="First name"
                  className={isEditing ? "border-primary/20" : "bg-muted/50"}
                />
              </div>

              <div>
                <Label htmlFor="lastName" className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-primary" />
                  Last Name
                </Label>
                <Input
                  id="lastName"
                  type="text"
                  value={isEditing ? editedData.lastName : userData.lastName}
                  onChange={(e) => handleInputChange("lastName", e.target.value)}
                  readOnly={!isEditing}
                  placeholder="Last name"
                  className={isEditing ? "border-primary/20" : "bg-muted/50"}
                />
              </div>

              <div>
                <Label className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-primary" />
                  Full Name Preview
                </Label>
                <Input value={isEditing ? editedData.fullName : userData.fullName} readOnly className="bg-muted/50" />
              </div>

              <div>
                <Label htmlFor="email" className="flex items-center gap-2 mb-2">
                  <Mail className="w-4 h-4 text-primary" />
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={isEditing ? editedData.email : userData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  readOnly={!isEditing}
                  className={isEditing ? "border-primary/20" : "bg-muted/50"}
                />
              </div>

              <div>
                <Label htmlFor="phone" className="flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-primary" />
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={isEditing ? editedData.phone : userData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  readOnly={!isEditing}
                  className={isEditing ? "border-primary/20" : "bg-muted/50"}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gender" className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-primary" />
                    Gender
                  </Label>
                  {isEditing ? (
                    <select
                      id="gender"
                      value={editedData.gender}
                      onChange={(e) => handleInputChange("gender", e.target.value)}
                      className="w-full h-10 px-3 border border-primary/20 rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  ) : (
                    <Input value={userData.gender} readOnly className="bg-muted/50" placeholder="Not set" />
                  )}
                </div>

                <div>
                  <Label htmlFor="birthdate" className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-primary" />
                    Birthdate
                  </Label>
                  <Input
                    id="birthdate"
                    type="date"
                    value={isEditing ? editedData.birthdate : userData.birthdate}
                    onChange={(e) => handleInputChange("birthdate", e.target.value)}
                    readOnly={!isEditing}
                    className={isEditing ? "border-primary/20" : "bg-muted/50"}
                  />
                </div>
              </div>

              <div className="border-t pt-5">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-4 h-4 text-primary" />
                  <h3 className="text-lg font-medium text-foreground">Address Details</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderAddressInput("houseStreet", "House No. / Street", <Home className="w-4 h-4 text-primary" />, "Purok / Street / House No.")}
                  {renderAddressInput("barangay", "Barangay", <MapPin className="w-4 h-4 text-primary" />, "Barangay")}
                  {renderAddressInput("cityMunicipality", "City / Municipality", <MapPin className="w-4 h-4 text-primary" />, "City or Municipality")}
                  {renderAddressInput("province", "Province", <MapPin className="w-4 h-4 text-primary" />, "Province")}
                  {renderAddressInput("postalCode", "Postal Code", <MapPin className="w-4 h-4 text-primary" />, "Postal Code")}
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  Full Address Preview
                </Label>
                <Input value={isEditing ? editedData.address : userData.address} readOnly className="bg-muted/50" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Account Details</h2>
            <div className="flex items-center justify-between py-3 border-b">
              <div>
                <p className="text-sm text-muted-foreground">Member Since</p>
                <p className="font-medium text-foreground">{userData.memberSince}</p>
              </div>
            </div>
            <div className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm text-muted-foreground">Account Status</p>
                <p className="font-medium text-green-600">Active</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground mb-1">Logout</h3>
                <p className="text-sm text-muted-foreground">Sign out of your account</p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Profile;
