import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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

function composeFullName(staff = {}) {
  return [staff.firstName, staff.lastName]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(" ");
}

function AdminStaff() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStaff, setEditingStaff] = useState(null);
  const [addingStaff, setAddingStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    staffId: null
  });
  const [staffList, setStaffList] = useState([]);
  const [editFormData, setEditFormData] = useState(null);
  const [newStaffData, setNewStaffData] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    birthdate: "",
    name: "",
    email: "",
    phone: "",
    role: "Order Manager",
    status: "active"
  });

  const loadStaff = useCallback(async (search = "") => {
    setLoading(true);
    setError("");

    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : "";
      const { response, data } = await requestJson(`/api/admin/staff.php${query}`, {
        headers: authHeaders()
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load staff accounts.");
      }

      setStaffList(
        (data.data?.staff || []).map((staff) => ({
          ...staff,
          firstName: staff.firstName || staff.first_name || "",
          lastName: staff.lastName || staff.last_name || "",
          gender: staff.gender || "",
          birthdate: staff.birthdate || "",
          name: staff.name || staff.fullName || composeFullName(staff)
        }))
      );
    } catch (err) {
      const messageText = err instanceof Error ? err.message : "Unable to load staff accounts.";
      setError(messageText);
      if (messageText.toLowerCase().includes("unauthorized")) {
        navigate("/", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    const timer = setTimeout(() => {
      loadStaff(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [loadStaff, navigate, searchQuery]);

  const handleEdit = (staff) => {
    setEditingStaff(staff.id);
    setEditFormData({ ...staff });
    setMessage("");
    setError("");
  };

  const handleCancelEdit = () => {
    setEditingStaff(null);
    setEditFormData(null);
  };

  const handleSaveEdit = async () => {
    if (!editFormData) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const { response, data } = await requestJson("/api/admin/staff.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          id: editFormData.id,
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          gender: editFormData.gender,
          birthdate: editFormData.birthdate,
          name: editFormData.name,
          email: editFormData.email,
          phone: editFormData.phone,
          role: editFormData.role,
          status: editFormData.status
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update staff account.");
      }

      setEditingStaff(null);
      setEditFormData(null);
      setMessage(data.message || "Staff account updated successfully.");
      await loadStaff(searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update staff account.");
    }
  };

  const resetNewStaffForm = () => {
    setNewStaffData({
      firstName: "",
      lastName: "",
      gender: "",
      birthdate: "",
      name: "",
      email: "",
      phone: "",
      role: "Order Manager",
      status: "active"
    });
  };

  const handleAddStaff = async () => {
    setError("");
    setMessage("");

    try {
      const { response, data } = await requestJson("/api/admin/staff.php", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          firstName: newStaffData.firstName,
          lastName: newStaffData.lastName,
          gender: newStaffData.gender,
          birthdate: newStaffData.birthdate,
          name: newStaffData.name,
          email: newStaffData.email,
          phone: newStaffData.phone,
          role: newStaffData.role,
          status: newStaffData.status
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create staff account.");
      }

      setAddingStaff(false);
      resetNewStaffForm();
      setMessage(data.message || "Staff account created successfully.");
      await loadStaff(searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create staff account.");
    }
  };

  const handleDeleteClick = (staffId) => {
    setDeleteDialog({ open: true, staffId });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.staffId) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const { response, data } = await requestJson("/api/admin/staff.php", {
        method: "DELETE",
        headers: authHeaders(),
        body: JSON.stringify({
          id: deleteDialog.staffId
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete staff account.");
      }

      setDeleteDialog({ open: false, staffId: null });
      setMessage(data.message || "Staff account deleted successfully.");
      await loadStaff(searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete staff account.");
    }
  };

  const filteredStaff = staffList.filter(
    (staff) =>
      String(staff.name || staff.fullName || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      String(staff.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(staff.role || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const updateStaffDraft = (setter, field, value) => {
    setter((prev) => {
      const next = { ...prev, [field]: value };
      return {
        ...next,
        name: composeFullName(next),
        fullName: composeFullName(next)
      };
    });
  };

  const renderIdentityFields = (formData, setter, focusRingClass) => (
    <>
      <div className="space-y-2">
        <Label>First Name *</Label>
        <Input
          value={formData.firstName}
          onChange={(e) => updateStaffDraft(setter, "firstName", e.target.value)}
          placeholder="First name"
        />
      </div>
      <div className="space-y-2">
        <Label>Last Name *</Label>
        <Input
          value={formData.lastName}
          onChange={(e) => updateStaffDraft(setter, "lastName", e.target.value)}
          placeholder="Last name"
        />
      </div>
      <div className="space-y-2">
        <Label>Gender</Label>
        <select
          value={formData.gender}
          onChange={(e) => updateStaffDraft(setter, "gender", e.target.value)}
          className={`w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 ${focusRingClass}`}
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
          onChange={(e) => updateStaffDraft(setter, "birthdate", e.target.value)}
        />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>Full Name Preview</Label>
        <Input value={formData.name} readOnly className="bg-muted/50" />
      </div>
    </>
  );

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-medium text-foreground mb-2">Manage Staff</h1>
            <p className="text-muted-foreground">View and manage all staff accounts</p>
          </div>
          <Button
            onClick={() => setAddingStaff(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New Staff
          </Button>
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

        <Card className="p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search staff by name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        {addingStaff && (
          <Card className="p-6 mb-6 border-purple-200 bg-purple-50/50">
            <h2 className="text-xl font-medium text-foreground mb-4">Add New Staff</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {renderIdentityFields(newStaffData, setNewStaffData, "focus:ring-purple-600")}
              <div className="space-y-2">
                <Label>Email Address *</Label>
                <Input
                  type="email"
                  value={newStaffData.email}
                  onChange={(e) => setNewStaffData({ ...newStaffData, email: e.target.value })}
                  placeholder="email@staff.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  value={newStaffData.phone}
                  onChange={(e) => setNewStaffData({ ...newStaffData, phone: e.target.value })}
                  placeholder="+63 912 345 6789"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <select
                  value={newStaffData.role}
                  onChange={(e) => setNewStaffData({ ...newStaffData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  <option value="Order Manager">Order Manager</option>
                  <option value="Kitchen Staff">Kitchen Staff</option>
                  <option value="Delivery Coordinator">Delivery Coordinator</option>
                  <option value="Customer Service">Customer Service</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <select
                  value={newStaffData.status}
                  onChange={(e) => setNewStaffData({ ...newStaffData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleAddStaff}
                disabled={!newStaffData.firstName || !newStaffData.lastName || !newStaffData.email}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                Add Staff
              </Button>
              <Button
                onClick={() => {
                  setAddingStaff(false);
                  setNewStaffData({
                    firstName: "",
                    lastName: "",
                    gender: "",
                    birthdate: "",
                    name: "",
                    email: "",
                    phone: "",
                    role: "Order Manager",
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
            <p className="text-muted-foreground">Loading staff accounts...</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredStaff.map((staff) => {
              const isEditing = editingStaff === staff.id;
              const currentData = isEditing && editFormData ? editFormData : staff;

              return (
                <Card className="p-6" key={staff.id}>
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {renderIdentityFields(currentData, setEditFormData, "focus:ring-primary")}
                        <div className="space-y-2">
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            value={currentData.email}
                            onChange={(e) =>
                              setEditFormData(
                                editFormData ? { ...editFormData, email: e.target.value } : null
                              )
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Phone Number</Label>
                          <Input
                            value={currentData.phone}
                            onChange={(e) =>
                              setEditFormData(
                                editFormData ? { ...editFormData, phone: e.target.value } : null
                              )
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Role</Label>
                          <select
                            value={currentData.role}
                            onChange={(e) =>
                              setEditFormData(
                                editFormData ? { ...editFormData, role: e.target.value } : null
                              )
                            }
                            className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="Order Manager">Order Manager</option>
                            <option value="Kitchen Staff">Kitchen Staff</option>
                            <option value="Delivery Coordinator">Delivery Coordinator</option>
                            <option value="Customer Service">Customer Service</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label>Status</Label>
                          <select
                            value={currentData.status}
                            onChange={(e) =>
                              setEditFormData(
                                editFormData ? { ...editFormData, status: e.target.value } : null
                              )
                            }
                            className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          onClick={handleSaveEdit}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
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
                          <h3 className="text-xl font-medium text-foreground">
                            {currentData.name || currentData.fullName}
                          </h3>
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
                            <span className="font-medium text-foreground">Email:</span>{" "}
                            {currentData.email}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Phone:</span>{" "}
                            {currentData.phone || "Not set"}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Gender:</span>{" "}
                            {currentData.gender || "Not set"}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Birthdate:</span>{" "}
                            {currentData.birthdate || "Not set"}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Role:</span>{" "}
                            {currentData.role}
                          </p>
                          <p className="text-muted-foreground">
                            <span className="font-medium text-foreground">Joined:</span>{" "}
                            {currentData.joinedDate || "Unknown"}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button onClick={() => handleEdit(staff)} variant="outline" size="sm">
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          onClick={() => handleDeleteClick(staff.id)}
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

        {!loading && filteredStaff.length === 0 && (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No staff found matching your search.</p>
          </Card>
        )}

        <AlertDialog
          open={deleteDialog.open}
          onOpenChange={(open) => setDeleteDialog({ open, staffId: null })}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Staff Account</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this staff account? This action cannot be undone and
                the staff member will lose access to the system.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Staff
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}

export default AdminStaff;
