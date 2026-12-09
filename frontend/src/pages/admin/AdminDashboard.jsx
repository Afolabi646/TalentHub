import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  UserCheck,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Search,
  Trash2,
  Check,
  XCircle,
  Ban,
  RefreshCw,
  Eye,
  User,
  Mail,
  Calendar,
  ChevronRight,
  AlertCircle,
  Clock,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [opportunities, setOpportunities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeSection, setActiveSection] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState("ALL");

  const [selectedUser, setSelectedUser] = useState(null);

  const token = localStorage.getItem("accessToken");

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Users", icon: Users },
    { name: "Opportunities", icon: BriefcaseBusiness },
    { name: "Employer Approvals", icon: UserCheck },
    { name: "Settings", icon: Settings },
  ];

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeSection === "Opportunities") {
      fetchOpportunities();
    }
  }, [activeSection]);

  async function fetchUsers() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/users/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load users.");
      }

      const data = await response.json();

      setUsers(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchOpportunities() {
    try {
      setOpportunitiesLoading(true);

      const response = await fetch(`${API_URL}/opportunities/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load opportunities.");
      }

      const data = await response.json();

      setOpportunities(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setOpportunitiesLoading(false);
    }
  }

  async function updateEmployerApproval(userId, approved) {
    const action = approved ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this employer?`)) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/admin/employers/${userId}/approval/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: approved ? "APPROVED" : "REJECTED",
          }),
        },
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || `Unable to ${action} employer.`);
      }

      await fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  }

  async function updateUserStatus(userId, isActive) {
    const action = isActive ? "reactivate" : "suspend";

    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}/status/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_active: isActive,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || `Unable to ${action} account.`);
      }

      await fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  }

  async function deleteUser(userId) {
    if (!window.confirm("Are you sure you want to delete this user?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}/delete/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Unable to delete user.");
      }

      setSelectedUser(null);
      await fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  }

  function handleNavigation(section) {
    setActiveSection(section);
    setSidebarOpen(false);
    setError("");
  }

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    window.location.href = "/auth";
  }

  const applicants = users.filter((user) => user.role === "APPLICANT");

  const employers = users.filter((user) => user.role === "EMPLOYER");

  const pendingEmployers = employers.filter(
    (user) => !user.is_employer_approved,
  );

  const filteredUsers = users.filter((user) => {
    const name =
      `${user.first_name || ""} ${user.last_name || ""}`.toLowerCase();
    const email = (user.email || "").toLowerCase();

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      email.includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === "ALL" || user.role === roleFilter;

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && user.is_active) ||
      (statusFilter === "SUSPENDED" && !user.is_active);

    const matchesApproval =
      approvalFilter === "ALL" ||
      (approvalFilter === "APPROVED" && user.is_employer_approved) ||
      (approvalFilter === "PENDING" && !user.is_employer_approved);

    return matchesSearch && matchesRole && matchesStatus && matchesApproval;
  });

  const approvalUsers = filteredUsers.filter(
    (user) => user.role === "EMPLOYER" && !user.is_employer_approved,
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-2">
              <ShieldCheck size={22} />
            </div>

            <div>
              <h1 className="text-xl font-bold">TalentHub</h1>
              <p className="text-xs text-slate-400">Admin Panel</p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main Menu
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.name;

            return (
              <button
                key={item.name}
                onClick={() => handleNavigation(item.name)}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Employer Approvals" &&
                  pendingEmployers.length > 0 && (
                    <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                      {pendingEmployers.length}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={24} />
            </button>

            <div>
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                {activeSection}
              </h2>
              <p className="hidden text-sm text-slate-500 sm:block">
                Manage your TalentHub platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                Administrator
              </p>
              <p className="text-xs text-slate-500">System Admin</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              A
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={20} />
              {error}
              <button
                onClick={() => setError("")}
                className="ml-auto font-semibold"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === "Overview" && (
            <Overview
              users={users}
              applicants={applicants}
              employers={employers}
              pendingEmployers={pendingEmployers}
              loading={loading}
              onRefresh={fetchUsers}
              onNavigate={handleNavigation}
            />
          )}

          {activeSection === "Users" && (
            <UserManagement
              users={filteredUsers}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              approvalFilter={approvalFilter}
              setApprovalFilter={setApprovalFilter}
              onRefresh={fetchUsers}
              onView={setSelectedUser}
              onApproval={updateEmployerApproval}
              onStatus={updateUserStatus}
              onDelete={deleteUser}
            />
          )}

          {activeSection === "Employer Approvals" && (
            <EmployerApprovals
              users={approvalUsers}
              loading={loading}
              onRefresh={fetchUsers}
              onApproval={updateEmployerApproval}
              onView={setSelectedUser}
            />
          )}

          {activeSection === "Opportunities" && (
            <OpportunitiesSection
              opportunities={opportunities}
              loading={opportunitiesLoading}
              onRefresh={fetchOpportunities}
            />
          )}

          {activeSection === "Settings" && <SettingsSection token={token} />}
        </main>
      </div>

      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onApproval={updateEmployerApproval}
          onStatus={updateUserStatus}
          onDelete={deleteUser}
        />
      )}
    </div>
  );
}

function Overview({
  users,
  applicants,
  employers,
  pendingEmployers,
  loading,
  onRefresh,
  onNavigate,
}) {
  const activeUsers = users.filter((user) => user.is_active).length;
  const suspendedUsers = users.length - activeUsers;

  const stats = [
    {
      title: "Total Users",
      value: users.length,
      icon: Users,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Applicants",
      value: applicants.length,
      icon: User,
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Employers",
      value: employers.length,
      icon: BriefcaseBusiness,
      color: "bg-green-100 text-green-700",
    },
    {
      title: "Pending Approvals",
      value: pendingEmployers.length,
      icon: Clock,
      color: "bg-amber-100 text-amber-700",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">
            Dashboard Overview
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Here's what's happening on TalentHub.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} loading={loading} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-bold text-slate-900">Account Summary</h3>

          <div className="mt-6 space-y-5">
            <SummaryRow label="Active Accounts" value={activeUsers} />
            <SummaryRow label="Suspended Accounts" value={suspendedUsers} />
            <SummaryRow label="Applicants" value={applicants.length} />
            <SummaryRow label="Employers" value={employers.length} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">
              Employer Approvals
            </h3>

            <button
              onClick={() => onNavigate("Employer Approvals")}
              className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ChevronRight size={16} />
            </button>
          </div>

          <div className="mt-6">
            {pendingEmployers.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                There are no pending employer approvals.
              </p>
            ) : (
              <div className="space-y-4">
                {pendingEmployers.slice(0, 4).map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="truncate text-sm text-slate-500">
                        {user.email}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, loading }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="font-bold text-slate-900">{value}</span>
    </div>
  );
}

function UserManagement({
  users,
  loading,
  searchTerm,
  setSearchTerm,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  approvalFilter,
  setApprovalFilter,
  onRefresh,
  onView,
  onApproval,
  onStatus,
  onDelete,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">User Management</h3>
          <p className="mt-1 text-sm text-slate-500">
            View and manage all registered users.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Roles</option>
            <option value="APPLICANT">Applicants</option>
            <option value="EMPLOYER">Employers</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Approval Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      <UserTable
        users={users}
        loading={loading}
        onView={onView}
        onApproval={onApproval}
        onStatus={onStatus}
        onDelete={onDelete}
      />
    </div>
  );
}

function UserTable({ users, loading, onView, onApproval, onStatus, onDelete }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
        Loading users...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Users className="mx-auto mb-3 text-slate-300" size={35} />
        <p className="font-semibold text-slate-700">No users found</p>
        <p className="mt-1 text-sm text-slate-500">
          Try changing your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-4">User</th>
              <th className="px-5 py-4">Role</th>
              <th className="px-5 py-4">Account Status</th>
              <th className="px-5 py-4">Employer Approval</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">
                    {user.first_name} {user.last_name}
                  </p>
                  <p className="text-sm text-slate-500">{user.email}</p>
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {user.role}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <StatusBadge active={user.is_active} />
                </td>

                <td className="px-5 py-4">
                  {user.role === "EMPLOYER" ? (
                    <ApprovalBadge approved={user.is_employer_approved} />
                  ) : (
                    <span className="text-sm text-slate-400">
                      Not applicable
                    </span>
                  )}
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <ActionButton
                      title="View Details"
                      onClick={() => onView(user)}
                    >
                      <Eye size={16} />
                    </ActionButton>

                    {user.role === "EMPLOYER" && !user.is_employer_approved && (
                      <ActionButton
                        title="Approve Employer"
                        color="green"
                        onClick={() => onApproval(user.id, true)}
                      >
                        <Check size={16} />
                      </ActionButton>
                    )}

                    {user.is_active ? (
                      <ActionButton
                        title="Suspend Account"
                        color="amber"
                        onClick={() => onStatus(user.id, false)}
                      >
                        <Ban size={16} />
                      </ActionButton>
                    ) : (
                      <ActionButton
                        title="Reactivate Account"
                        color="green"
                        onClick={() => onStatus(user.id, true)}
                      >
                        <RefreshCw size={16} />
                      </ActionButton>
                    )}

                    <ActionButton
                      title="Delete User"
                      color="red"
                      onClick={() => onDelete(user.id)}
                    >
                      <Trash2 size={16} />
                    </ActionButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmployerApprovals({ users, loading, onRefresh, onApproval, onView }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">
            Employer Approvals
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Review employers before they can post opportunities.
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          Loading employer requests...
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <UserCheck className="mx-auto mb-3 text-slate-300" size={36} />
          <p className="font-semibold text-slate-700">No pending approvals</p>
          <p className="mt-1 text-sm text-slate-500">
            All employer requests have been reviewed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {users.map((user) => (
            <div
              key={user.id}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900">
                    {user.first_name} {user.last_name}
                  </h4>
                  <p className="mt-1 text-sm text-slate-500">{user.email}</p>
                </div>

                <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  Pending
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => onView(user)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye size={16} /> View Details
                </button>

                <button
                  onClick={() => onApproval(user.id, true)}
                  className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  <Check size={16} /> Approve
                </button>

                <button
                  onClick={() => onApproval(user.id, false)}
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle size={16} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OpportunitiesSection({ opportunities, loading, onRefresh }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Opportunities</h3>
          <p className="mt-1 text-sm text-slate-500">
            View opportunities currently listed on TalentHub.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          Loading opportunities...
        </div>
      ) : opportunities.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <BriefcaseBusiness
            className="mx-auto mb-3 text-slate-300"
            size={36}
          />
          <p className="font-semibold text-slate-700">No opportunities found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Opportunity</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Employer</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {opportunities.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {item.title || "Untitled opportunity"}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.category || "—"}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.location || "—"}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.organization || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsSection({ token }) {
  const [settings, setSettings] = useState({
    website_name: "TalentHub",
    support_email: "",
    require_manual_employer_approval: true,
    allow_employer_posting: true,
    allow_registrations: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/settings/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load platform settings.");
      }

      setSettings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setSuccess("");
  }

  async function saveSettings(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/settings/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || JSON.stringify(data) || "Unable to save settings.",
        );
      }

      setSettings(data);
      setSuccess("Platform settings saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
        Loading platform settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-slate-900">Platform Settings</h3>
        <p className="mt-1 text-sm text-slate-500">
          Configure how TalentHub operates.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <form onSubmit={saveSettings} className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <Settings className="text-blue-600" size={24} />
            <div>
              <h4 className="font-bold text-slate-900">General Information</h4>
              <p className="text-sm text-slate-500">
                Manage your platform identity and contact details.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Website Name
              </label>
              <input
                type="text"
                name="website_name"
                value={settings.website_name}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="TalentHub"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Support Email
              </label>
              <input
                type="email"
                name="support_email"
                value={settings.support_email}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="support@example.com"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h4 className="font-bold text-slate-900">
            Registration and Employer Controls
          </h4>
          <p className="mt-1 text-sm text-slate-500">
            Control who can join and what employers can do.
          </p>

          <div className="mt-4">
            <SettingToggle
              name="require_manual_employer_approval"
              checked={settings.require_manual_employer_approval}
              onChange={handleChange}
              title="Manual Employer Approval"
              description="Require administrators to approve new employer accounts before they can post opportunities. When disabled, new employers are automatically approved."
            />

            <SettingToggle
              name="allow_employer_posting"
              checked={settings.allow_employer_posting}
              onChange={handleChange}
              title="Allow Employer Posting"
              description="Allow approved employers to create and reactivate opportunities. Turning this off does not remove existing opportunities."
            />

            <SettingToggle
              name="allow_registrations"
              checked={settings.allow_registrations}
              onChange={handleChange}
              title="Allow New Registrations"
              description="Allow new applicants and employers to create accounts. Existing users can still log in."
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving Settings..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}

function SettingToggle({ name, checked, onChange, title, description }) {
  return (
    <div className="flex items-start justify-between gap-5 border-b border-slate-100 py-5 last:border-0">
      <div>
        <h4 className="font-semibold text-slate-800">{title}</h4>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>

      <label className="relative mt-1 inline-flex shrink-0 cursor-pointer items-center">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />
        <div className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-blue-600 peer-focus:ring-4 peer-focus:ring-blue-100 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5" />
      </label>
    </div>
  );
}

function UserDetailsModal({ user, onClose, onApproval, onStatus, onDelete }) {
  const profile =
    user.applicant_profile || user.employer_profile || user.profile || {};

  const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();

  const profileFields = Object.entries(profile).filter(
    ([key, value]) =>
      value !== null &&
      value !== undefined &&
      value !== "" &&
      typeof value !== "object" &&
      key !== "id" &&
      key !== "user",
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">User Details</h3>
            <p className="mt-1 text-sm text-slate-500">
              Account information and profile details
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={21} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
              {(user.first_name || user.email || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <h4 className="text-lg font-bold text-slate-900">
                {fullName || "Name not provided"}
              </h4>
              <p className="text-sm text-slate-500">{user.role}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem
              icon={User}
              label="First Name"
              value={user.first_name}
            />
            <DetailItem icon={User} label="Last Name" value={user.last_name} />
            <DetailItem icon={Mail} label="Email Address" value={user.email} />
            <DetailItem
              icon={Calendar}
              label="Date Joined"
              value={
                user.date_joined
                  ? new Date(user.date_joined).toLocaleDateString()
                  : "Not available"
              }
            />
            <DetailItem icon={User} label="Role" value={user.role} />
          </div>

          <div className="rounded-xl bg-slate-50 p-5">
            <h4 className="mb-4 font-bold text-slate-900">Account Status</h4>

            <div className="flex flex-wrap gap-3">
              <StatusBadge active={user.is_active} />

              {user.role === "EMPLOYER" && (
                <ApprovalBadge approved={user.is_employer_approved} />
              )}
            </div>
          </div>

          <div>
            <h4 className="mb-4 font-bold text-slate-900">
              Additional Profile Information
            </h4>

            {profileFields.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {profileFields.map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      {key.replaceAll("_", " ")}
                    </p>
                    <p className="mt-2 break-words text-sm text-slate-700">
                      {String(value)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                Additional profile information is not included in the user data
                returned by the current API response.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 p-6">
          <button
            onClick={() => onDelete(user.id)}
            className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 size={16} /> Delete User
          </button>

          <div className="flex flex-wrap gap-2">
            {user.role === "EMPLOYER" && !user.is_employer_approved && (
              <button
                onClick={() => onApproval(user.id, true)}
                className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
              >
                Approve Employer
              </button>
            )}

            <button
              onClick={() => onStatus(user.id, !user.is_active)}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                user.is_active
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                  : "bg-green-100 text-green-800 hover:bg-green-200"
              }`}
            >
              {user.is_active ? "Suspend Account" : "Reactivate Account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
      <Icon size={18} className="mt-0.5 text-slate-400" />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-medium text-slate-800">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}
    >
      {active ? "Active" : "Suspended"}
    </span>
  );
}

function ApprovalBadge({ approved }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        approved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
      }`}
    >
      {approved ? "Approved" : "Pending"}
    </span>
  );
}

function ActionButton({ children, title, onClick, color = "blue" }) {
  const colors = {
    blue: "text-blue-600 hover:bg-blue-50",
    green: "text-green-600 hover:bg-green-50",
    amber: "text-amber-600 hover:bg-amber-50",
    red: "text-red-600 hover:bg-red-50",
  };

  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${colors[color]}`}
    >
      {children}
    </button>
  );
}
