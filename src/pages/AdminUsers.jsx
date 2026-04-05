import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Plus, Edit, Trash2, Save, X, Search } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "../components/ui/alert-dialog";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function composeAddress(user = {}) {
  return [
    user.houseStreet,
    user.barangay,
    user.cityMunicipality,
    user.province,
    user.postalCode
  ]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(", ");
}

function composeFullName(user = {}) {
  return [user.firstName, user.lastName]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(" ");
}

function AdminUsers() {
  const normalizeCustomer = (user) => ({
    id: user.id ?? user.userId ?? user.customerId ?? 0,
    firstName: user.firstName ?? user.first_name ?? "",
    lastName: user.lastName ?? user.last_name ?? "",
    gender: user.gender ?? "",
    birthdate: user.birthdate ?? user.birth_date ?? "",
    name: user.fullName ?? user.name ?? composeFullName(user),
    fullName: user.fullName ?? user.name ?? composeFullName(user),
    email: user.email ?? "",
    phone: user.phone ?? "",
    houseStreet: user.houseStreet ?? user.house_street ?? "",
    barangay: user.barangay ?? "",
    cityMunicipality: user.cityMunicipality ?? user.city_municipality ?? "",
    province: user.province ?? "",
    postalCode: user.postalCode ?? user.postal_code ?? "",
    address: user.address ?? user.addressLine ?? composeAddress(user),
    joinedDate: user.joinedDate ?? user.createdAt ?? "",
    status: user.status ?? "active",
    role: user.role ?? "customer",
    username: user.username ?? "",
    emailVerifiedAt: user.emailVerifiedAt ?? null
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [addingUser, setAddingUser] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    userId: null
  });
  const [users, setUsers] = useState([]);
  const [editFormData, setEditFormData] = useState(null);
  const [newUserData, setNewUserData] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    birthdate: "",
    name: "",
    email: "",
    phone: "",
    houseStreet: "",
    barangay: "",
    cityMunicipality: "",
    province: "",
    postalCode: "",
    address: "",
    status: "active"
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { response, data } = await requestJson("/api/admin/users.php", {
        headers: authHeaders()
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load users.");
      }

      setUsers((data.data?.users || []).map(normalizeCustomer));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleEdit = (user) => {
    const normalized = normalizeCustomer(user);
    setError("");
    setEditingUser(normalized.id);
    setEditFormData(normalized);
  };

  const handleCancelEdit = () => {
    setError("");
    setEditingUser(null);
    setEditFormData(null);
  };

  const handleSaveEdit = async () => {
    if (!editFormData) {
      return;
    }

    const customerId = Number(editFormData.id ?? editingUser ?? 0);

    if (customerId <= 0) {
      setError("Customer id is required.");
      return;
    }

    try {
      const { response, data } = await requestJson("/api/admin/users.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          id: customerId,
          customerId,
          userId: customerId,
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          gender: editFormData.gender,
          birthdate: editFormData.birthdate,
          fullName: editFormData.name,
          email: editFormData.email,
          phone: editFormData.phone,
          houseStreet: editFormData.houseStreet,
          barangay: editFormData.barangay,
          cityMunicipality: editFormData.cityMunicipality,
          province: editFormData.province,
          postalCode: editFormData.postalCode,
          status: editFormData.status
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update user.");
      }

      setError("");
      setEditingUser(null);
      setEditFormData(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update user.");
    }
  };

  const handleAddUser = async () => {
    try {
      const { response, data } = await requestJson("/api/admin/users.php", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          firstName: newUserData.firstName,
          lastName: newUserData.lastName,
          gender: newUserData.gender,
          birthdate: newUserData.birthdate,
          fullName: newUserData.name,
          email: newUserData.email,
          phone: newUserData.phone,
          houseStreet: newUserData.houseStreet,
          barangay: newUserData.barangay,
          cityMunicipality: newUserData.cityMunicipality,
          province: newUserData.province,
          postalCode: newUserData.postalCode,
          status: newUserData.status
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create user.");
      }

      setAddingUser(false);
      setNewUserData({
        firstName: "",
        lastName: "",
        gender: "",
        birthdate: "",
        name: "",
        email: "",
        phone: "",
        houseStreet: "",
        barangay: "",
        cityMunicipality: "",
        province: "",
        postalCode: "",
        address: "",
        status: "active"
      });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create user.");
    }
  };

  const handleDeleteClick = (userId) => {
    setError("");
    setDeleteDialog({ open: true, userId });
  };

  const handleDeleteConfirm = async () => {
    try {
      const { response, data } = await requestJson("/api/admin/users.php", {
        method: "DELETE",
        headers: authHeaders(),
        body: JSON.stringify({
          id: deleteDialog.userId,
          customerId: deleteDialog.userId,
          userId: deleteDialog.userId
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete user.");
      }

      setError("");
      setDeleteDialog({ open: false, userId: null });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete user.");
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const updateUserDraft = (setter, field, value) => {
    setter((prev) => {
      const next = { ...prev, [field]: value };
      return {
        ...next,
        name: composeFullName(next),
        fullName: composeFullName(next),
        address: composeAddress(next)
      };
    });
  };

  const renderIdentityFields = (formData, setter) => (
    <>
      <div className="space-y-2">
        <Label>First Name *</Label>
        <Input
          value={formData.firstName}
          onChange={(e) => updateUserDraft(setter, "firstName", e.target.value)}
          placeholder="First name"
        />
      </div>
      <div className="space-y-2">
        <Label>Last Name *</Label>
        <Input
          value={formData.lastName}
          onChange={(e) => updateUserDraft(setter, "lastName", e.target.value)}
          placeholder="Last name"
        />
      </div>
      <div className="space-y-2">
        <Label>Gender</Label>
        <select
          value={formData.gender}
          onChange={(e) => updateUserDraft(setter, "gender", e.target.value)}
          className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="">Select gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
          <option value="prefer_not_to_say">Prefer not to say</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label>Birthdate</Label>
        <Input
          type="date"
          value={formData.birthdate}
          onChange={(e) => updateUserDraft(setter, "birthdate", e.target.value)}
        />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>Full Name Preview</Label>
        <Input value={formData.name} readOnly className="bg-muted/50" placeholder="Full name preview" />
      </div>
    </>
  );

  const renderAddressFields = (formData, setter) => (
    <>
      <div className="space-y-2">
        <Label>House No. / Street</Label>
        <Input
          value={formData.houseStreet}
          onChange={(e) => updateUserDraft(setter, "houseStreet", e.target.value)}
          placeholder="Purok / Street / House No."
        />
      </div>
      <div className="space-y-2">
        <Label>Barangay</Label>
        <Input
          value={formData.barangay}
          onChange={(e) => updateUserDraft(setter, "barangay", e.target.value)}
          placeholder="Barangay"
        />
      </div>
      <div className="space-y-2">
        <Label>City / Municipality</Label>
        <Input
          value={formData.cityMunicipality}
          onChange={(e) => updateUserDraft(setter, "cityMunicipality", e.target.value)}
          placeholder="City or Municipality"
        />
      </div>
      <div className="space-y-2">
        <Label>Province</Label>
        <Input
          value={formData.province}
          onChange={(e) => updateUserDraft(setter, "province", e.target.value)}
          placeholder="Province"
        />
      </div>
      <div className="space-y-2">
        <Label>Postal Code</Label>
        <Input
          value={formData.postalCode}
          onChange={(e) => updateUserDraft(setter, "postalCode", e.target.value)}
          placeholder="Postal Code"
        />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>Address Preview</Label>
        <Input value={formData.address} readOnly className="bg-muted/50" placeholder="Address preview" />
      </div>
    </>
  );

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-medium text-foreground mb-2">Manage Users</h1>
            <p className="text-muted-foreground">View and manage all customer accounts</p>
          </div>
          <Button onClick={() => setAddingUser(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Add New User
          </Button>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <Card className="p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        {addingUser && (
          <Card className="p-6 mb-6 border-blue-200 bg-blue-50/50">
            <h2 className="text-xl font-medium text-foreground mb-4">Add New User</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {renderIdentityFields(newUserData, setNewUserData)}
              <div className="space-y-2">
                <Label>Email Address *</Label>
                <Input
                  type="email"
                  value={newUserData.email}
                  onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                  placeholder="email@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  value={newUserData.phone}
                  onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
                  placeholder="+63 912 345 6789"
                />
              </div>
              {renderAddressFields(newUserData, setNewUserData)}
              <div className="space-y-2">
                <Label>Status</Label>
                <select
                  value={newUserData.status}
                  onChange={(e) => setNewUserData({ ...newUserData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={handleAddUser}
                disabled={!newUserData.firstName || !newUserData.lastName || !newUserData.email}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                Add User
              </Button>
                <Button
                  onClick={() => {
                    setError("");
                    setAddingUser(false);
                    setNewUserData({
                      firstName: "",
                      lastName: "",
                      gender: "",
                      birthdate: "",
                      name: "",
                      email: "",
                      phone: "",
                      houseStreet: "",
                      barangay: "",
                      cityMunicipality: "",
                      province: "",
                      postalCode: "",
                      address: "",
                      status: "active"
                    });
                  }}
                  variant="outline"
                >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </Card>
        )}

        {loading ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">Loading users...</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredUsers.map((user) => {
              const normalizedUser = normalizeCustomer(user);
              const isEditing = editingUser === normalizedUser.id;
              const currentData = isEditing && editFormData ? editFormData : normalizedUser;

              return (
                <Card key={user.id} className="p-6">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {renderIdentityFields(currentData, setEditFormData)}
                        <div className="space-y-2">
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            value={currentData.email}
                            onChange={(e) =>
                              setEditFormData(editFormData ? { ...editFormData, email: e.target.value } : null)
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Phone Number</Label>
                          <Input
                            value={currentData.phone}
                            onChange={(e) =>
                              setEditFormData(editFormData ? { ...editFormData, phone: e.target.value } : null)
                            }
                          />
                        </div>
                        {renderAddressFields(currentData, setEditFormData)}
                        <div className="space-y-2">
                          <Label>Status</Label>
                          <select
                            value={currentData.status}
                            onChange={(e) =>
                              setEditFormData(editFormData ? { ...editFormData, status: e.target.value } : null)
                            }
                            className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button onClick={handleSaveEdit} className="bg-blue-600 hover:bg-blue-700 text-white">
                          <Save className="w-4 h-4 mr-2" />
                          Save Changes
                        </Button>
                        <Button onClick={handleCancelEdit} variant="outline">
                          <X className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-medium text-foreground">{currentData.name}</h3>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              currentData.status === "active"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {currentData.status === "active" ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Email:</span> {currentData.email}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Phone:</span> {currentData.phone}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Gender:</span> {currentData.gender || "-"}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Birthdate:</span> {currentData.birthdate || "-"}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Address:</span> {currentData.address}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Joined:</span> {currentData.joinedDate}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button onClick={() => handleEdit(user)} variant="outline" size="sm">
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          onClick={() => handleDeleteClick(user.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {!loading && filteredUsers.length === 0 && (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No users found matching your search.</p>
          </Card>
        )}

        <AlertDialog
          open={deleteDialog.open}
          onOpenChange={(open) => setDeleteDialog({ open, userId: null })}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete User Account</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this user account? This action cannot be undone and
                all user data will be permanently removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete User
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
export default AdminUsers;
