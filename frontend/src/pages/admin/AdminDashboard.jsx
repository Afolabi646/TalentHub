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

function getEmployerApprovalStatus(user) {
  return (
    user.employer_approval_status ||
    (user.is_employer_approved ? "APPROVED" : "PENDING")
  );
}

export default function AdminDashboard() {
  const token = localStorage.getItem("accessToken");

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

  const [opportunityPage, setOpportunityPage] = useState(1);
  const [opportunityCount, setOpportunityCount] = useState(0);
  const [opportunityNext, setOpportunityNext] = useState(null);
  const [opportunityPrevious, setOpportunityPrevious] = useState(null);

  const [settings, setSettings] = useState({
    website_name: "TalentHub",
    support_email: "",
    require_manual_employer_approval: true,
    allow_employer_posting: true,
    allow_registrations: true,
  });

  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");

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
      fetchOpportunities(`${API_URL}/opportunities/?page=${opportunityPage}`);
    }

    if (activeSection === "Settings") {
      fetchSettings();
    }
  }, [activeSection, opportunityPage]);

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
      const userList = Array.isArray(data) ? data : data.results || [];

      setUsers(userList);

      setSelectedUser((previous) => {
        if (!previous) return null;

        return userList.find((user) => user.id === previous.id) || null;
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchOpportunities(url) {
    try {
      setOpportunitiesLoading(true);
      setError("");

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load opportunities.");
      }

      const data = await response.json();

      if (Array.isArray(data)) {
        setOpportunities(data);
        setOpportunityCount(data.length);
        setOpportunityNext(null);
        setOpportunityPrevious(null);
      } else {
        setOpportunities(data.results || []);
        setOpportunityCount(data.count || 0);
        setOpportunityNext(data.next || null);
        setOpportunityPrevious(data.previous || null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOpportunitiesLoading(false);
    }
  }

  async function fetchSettings() {
    try {
      setSettingsLoading(true);
      setSettingsMessage("");

      const response = await fetch(`${API_URL}/admin/settings/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load platform settings.");
      }

      const data = await response.json();

      setSettings({
        website_name: data.website_name || "TalentHub",
        support_email: data.support_email || "",
        require_manual_employer_approval: data.require_manual_employer_approval,
        allow_employer_posting: data.allow_employer_posting,
        allow_registrations: data.allow_registrations,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSettingsLoading(false);
    }
  }

  async function saveSettings() {
    try {
      setSettingsSaving(true);
      setSettingsMessage("");
      setError("");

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
        throw new Error(data.detail || "Unable to save settings.");
      }

      setSettings({
        website_name: data.website_name || "TalentHub",
        support_email: data.support_email || "",
        require_manual_employer_approval: data.require_manual_employer_approval,
        allow_employer_posting: data.allow_employer_posting,
        allow_registrations: data.allow_registrations,
      });

      let message = "Platform settings saved successfully.";

      if (data.deactivated_opportunities !== undefined) {
        message += ` ${data.deactivated_opportunities} opportunities were temporarily deactivated.`;
      }

      if (data.reactivated_opportunities !== undefined) {
        message += ` ${data.reactivated_opportunities} previously active opportunities were restored.`;
      }

      setSettingsMessage(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSettingsSaving(false);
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

    if (section === "Opportunities") {
      setOpportunityPage(1);
    }
  }

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    window.location.href = "/auth";
  }

  function goToOpportunityPage(url) {
    if (!url) return;

    const parsedUrl = new URL(url, window.location.origin);
    const page = Number(parsedUrl.searchParams.get("page") || 1);

    setOpportunityPage(page);
  }

  const applicants = users.filter((user) => user.role === "APPLICANT");

  const employers = users.filter((user) => user.role === "EMPLOYER");

  const pendingEmployers = employers.filter(
    (user) => getEmployerApprovalStatus(user) === "PENDING",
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

    const approvalStatus = getEmployerApprovalStatus(user);

    const matchesApproval =
      approvalFilter === "ALL" ||
      (user.role === "EMPLOYER" && approvalStatus === approvalFilter);

    return matchesSearch && matchesRole && matchesStatus && matchesApproval;
  });

  const approvalUsers = filteredUsers.filter(
    (user) =>
      user.role === "EMPLOYER" && getEmployerApprovalStatus(user) === "PENDING",
  );

  const totalOpportunityPages = Math.ceil(opportunityCount / 6);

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
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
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
                type="button"
                key={item.name}
                onClick={() => handleNavigation(item.name)}
                aria-current={active ? "page" : undefined}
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
            type="button"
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
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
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
              <span>{error}</span>

              <button
                type="button"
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
              onView={setSelectedUser}
              onApprove={(id) => updateEmployerApproval(id, true)}
              onReject={(id) => updateEmployerApproval(id, false)}
              onStatusChange={updateUserStatus}
              onDelete={deleteUser}
              onRefresh={fetchUsers}
            />
          )}

          {activeSection === "Employer Approvals" && (
            <EmployerApprovals
              users={approvalUsers}
              loading={loading}
              onApprove={(id) => updateEmployerApproval(id, true)}
              onReject={(id) => updateEmployerApproval(id, false)}
              onView={setSelectedUser}
              onRefresh={fetchUsers}
            />
          )}

          {activeSection === "Opportunities" && (
            <OpportunitiesSection
              opportunities={opportunities}
              loading={opportunitiesLoading}
              count={opportunityCount}
              page={opportunityPage}
              totalPages={totalOpportunityPages}
              hasNext={Boolean(opportunityNext)}
              hasPrevious={Boolean(opportunityPrevious)}
              onNext={() => goToOpportunityPage(opportunityNext)}
              onPrevious={() => goToOpportunityPage(opportunityPrevious)}
              onRefresh={() =>
                fetchOpportunities(
                  `${API_URL}/opportunities/?page=${opportunityPage}`,
                )
              }
            />
          )}

          {activeSection === "Settings" && (
            <SettingsSection
              settings={settings}
              setSettings={setSettings}
              loading={settingsLoading}
              saving={settingsSaving}
              message={settingsMessage}
              onSave={saveSettings}
            />
          )}
        </main>
      </div>

      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onApprove={(id) => updateEmployerApproval(id, true)}
          onReject={(id) => updateEmployerApproval(id, false)}
          onStatusChange={updateUserStatus}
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
  const suspendedUsers = users.filter((user) => !user.is_active).length;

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
          <h3 className="text-xl font-bold text-slate-900">
            Platform Overview
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Here's what's happening on your platform.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-5 text-lg font-bold text-slate-900">
            Account Summary
          </h3>

          <div className="space-y-5">
            <SummaryItem
              label="Active Accounts"
              value={activeUsers}
              color="bg-green-500"
              total={users.length}
            />

            <SummaryItem
              label="Suspended Accounts"
              value={suspendedUsers}
              color="bg-red-500"
              total={users.length}
            />

            <SummaryItem
              label="Applicants"
              value={applicants.length}
              color="bg-purple-500"
              total={users.length}
            />

            <SummaryItem
              label="Employers"
              value={employers.length}
              color="bg-blue-500"
              total={users.length}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Pending Employer Approvals
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Employers waiting for review.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("Employer Approvals")}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all
            </button>
          </div>

          {pendingEmployers.length === 0 ? (
            <EmptyState message="There are no pending employer approvals." />
          ) : (
            <div className="space-y-3">
              {pendingEmployers.slice(0, 5).map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {user.first_name} {user.last_name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>

                  <ApprovalBadge
                    approved={user.is_employer_approved}
                    status={getEmployerApprovalStatus(user)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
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
  onView,
  onApprove,
  onReject,
  onStatusChange,
  onDelete,
  onRefresh,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">User Management</h3>
          <p className="mt-1 text-sm text-slate-500">
            View and manage all platform accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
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
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      <UserTable
        users={users}
        loading={loading}
        onView={onView}
        onApprove={onApprove}
        onReject={onReject}
        onStatusChange={onStatusChange}
        onDelete={onDelete}
      />
    </div>
  );
}

function UserTable({
  users,
  loading,
  onView,
  onApprove,
  onReject,
  onStatusChange,
  onDelete,
}) {
  if (loading) {
    return <LoadingState />;
  }

  if (users.length === 0) {
    return <EmptyState message="No users match your search or filters." />;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-4 font-semibold">User</th>
              <th className="px-5 py-4 font-semibold">Role</th>
              <th className="px-5 py-4 font-semibold">Account Status</th>
              <th className="px-5 py-4 font-semibold">Approval</th>
              <th className="px-5 py-4 font-semibold">Joined</th>
              <th className="px-5 py-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                      {(user.first_name || user.email || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div>
                      <p className="font-semibold text-slate-800">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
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
                    <ApprovalBadge
                      approved={user.is_employer_approved}
                      status={getEmployerApprovalStatus(user)}
                    />
                  ) : (
                    <span className="text-xs text-slate-400">
                      Not applicable
                    </span>
                  )}
                </td>

                <td className="px-5 py-4 text-slate-500">
                  {user.date_joined
                    ? new Date(user.date_joined).toLocaleDateString()
                    : "—"}
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <ActionButton
                      title="View details"
                      onClick={() => onView(user)}
                      color="blue"
                    >
                      <Eye size={16} />
                    </ActionButton>

                    {user.role === "EMPLOYER" &&
                      getEmployerApprovalStatus(user) === "PENDING" && (
                        <>
                          <ActionButton
                            title="Approve employer"
                            onClick={() => onApprove(user.id)}
                            color="green"
                          >
                            <Check size={16} />
                          </ActionButton>

                          <ActionButton
                            title="Reject employer"
                            onClick={() => onReject(user.id)}
                            color="red"
                          >
                            <XCircle size={16} />
                          </ActionButton>
                        </>
                      )}

                    {user.is_active ? (
                      <ActionButton
                        title="Suspend account"
                        onClick={() => onStatusChange(user.id, false)}
                        color="amber"
                      >
                        <Ban size={16} />
                      </ActionButton>
                    ) : (
                      <ActionButton
                        title="Reactivate account"
                        onClick={() => onStatusChange(user.id, true)}
                        color="green"
                      >
                        <RefreshCw size={16} />
                      </ActionButton>
                    )}

                    <ActionButton
                      title="Delete user"
                      onClick={() => onDelete(user.id)}
                      color="red"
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

function EmployerApprovals({
  users,
  loading,
  onApprove,
  onReject,
  onView,
  onRefresh,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Employer Approvals
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Review employers waiting for platform approval.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : users.length === 0 ? (
        <EmptyState message="There are no employers waiting for approval." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Employer</th>
                  <th className="px-5 py-4 font-semibold">Date Joined</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {user.date_joined
                        ? new Date(user.date_joined).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <ApprovalBadge
                        approved={user.is_employer_approved}
                        status={getEmployerApprovalStatus(user)}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <ActionButton
                          title="View details"
                          onClick={() => onView(user)}
                          color="blue"
                        >
                          <Eye size={16} />
                        </ActionButton>

                        <ActionButton
                          title="Approve employer"
                          onClick={() => onApprove(user.id)}
                          color="green"
                        >
                          <Check size={16} />
                        </ActionButton>

                        <ActionButton
                          title="Reject employer"
                          onClick={() => onReject(user.id)}
                          color="red"
                        >
                          <XCircle size={16} />
                        </ActionButton>
                      </div>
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

function OpportunitiesSection({
  opportunities,
  loading,
  count,
  page,
  totalPages,
  hasNext,
  hasPrevious,
  onNext,
  onPrevious,
  onRefresh,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Opportunities</h3>
          <p className="mt-1 text-sm text-slate-500">
            View opportunities published on TalentHub.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Total opportunities</p>
          <p className="text-2xl font-bold text-slate-900">{count}</p>
        </div>

        <p className="text-sm text-slate-500">
          Page {page} of {Math.max(totalPages, 1)}
        </p>
      </div>

      {loading ? (
        <LoadingState />
      ) : opportunities.length === 0 ? (
        <EmptyState message="No opportunities found." />
      ) : (
        <>
          <div className="space-y-4">
            {opportunities.map((opportunity) => (
              <div
                key={opportunity.id}
                className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="min-w-0">
                    <h4 className="text-base font-bold text-slate-900">
                      {opportunity.title}
                    </h4>

                    <p className="mt-1 text-sm text-slate-600">
                      {opportunity.organization}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {opportunity.category}
                      </span>

                      {opportunity.location && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                          {opportunity.location}
                        </span>
                      )}

                      {opportunity.is_active !== undefined && (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            opportunity.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {opportunity.is_active ? "Active" : "Inactive"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-sm text-slate-500 sm:text-right">
                    <p className="font-medium text-slate-700">Deadline</p>
                    <p>
                      {opportunity.deadline
                        ? new Date(opportunity.deadline).toLocaleDateString()
                        : "Not specified"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing {opportunities.length} opportunities on this page out of{" "}
              {count} total.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPrevious}
                disabled={!hasPrevious || loading}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm font-semibold text-slate-700">
                {page} / {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext || loading}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SettingsSection({
  settings,
  setSettings,
  loading,
  saving,
  message,
  onSave,
}) {
  function updateSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-900">Platform Settings</h3>
        <p className="mt-1 text-sm text-slate-500">
          Manage the general settings and permissions for TalentHub.
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h4 className="mb-4 font-bold text-slate-900">General Information</h4>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Website Name
              </label>

              <input
                type="text"
                value={settings.website_name}
                onChange={(e) => updateSetting("website_name", e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Support Email
              </label>

              <input
                type="email"
                value={settings.support_email}
                onChange={(e) => updateSetting("support_email", e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6">
          <h4 className="mb-4 font-bold text-slate-900">
            Platform Permissions
          </h4>

          <div className="space-y-5">
            <SettingToggle
              title="Require Manual Employer Approval"
              description="Employers must be approved by an administrator before they can post opportunities."
              checked={settings.require_manual_employer_approval}
              onChange={(value) =>
                updateSetting("require_manual_employer_approval", value)
              }
            />

            <SettingToggle
              title="Allow Employer Posting"
              description="When disabled, active opportunities are temporarily deactivated. Turning it back on restores only opportunities that were active before the restriction."
              checked={settings.allow_employer_posting}
              onChange={(value) =>
                updateSetting("allow_employer_posting", value)
              }
            />

            <SettingToggle
              title="Allow Registrations"
              description="Allow new users to create accounts on TalentHub."
              checked={settings.allow_registrations}
              onChange={(value) => updateSetting("allow_registrations", value)}
            />
          </div>
        </div>

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingToggle({ title, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-5">
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-blue-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function UserDetailsModal({
  user,
  onClose,
  onApprove,
  onReject,
  onStatusChange,
  onDelete,
}) {
  const profile =
    user.applicant_profile || user.employer_profile || user.profile || {};

  const profileFields = [
    { label: "Bio", value: profile.bio },
    { label: "Skills", value: profile.skills },
    { label: "Experience", value: profile.experience },
    { label: "Portfolio", value: profile.portfolio_url },
  ].filter((field) => field.value);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">User Details</h3>
            <p className="text-sm text-slate-500">
              Account information and profile.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
              {(user.first_name || user.email || "U").charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <h4 className="text-xl font-bold text-slate-900">
                {user.first_name} {user.last_name}
              </h4>

              <p className="break-all text-sm text-slate-500">{user.email}</p>

              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge active={user.is_active} />

                {user.role === "EMPLOYER" ? (
                  <ApprovalBadge
                    approved={user.is_employer_approved}
                    status={getEmployerApprovalStatus(user)}
                  />
                ) : (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                    Not applicable
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-2">
            <DetailItem
              icon={<User size={17} />}
              label="Role"
              value={user.role}
            />

            <DetailItem
              icon={<Mail size={17} />}
              label="Email"
              value={user.email}
            />

            <DetailItem
              icon={<Calendar size={17} />}
              label="Date Joined"
              value={
                user.date_joined
                  ? new Date(user.date_joined).toLocaleDateString()
                  : "Not available"
              }
            />

            <DetailItem
              icon={<ShieldCheck size={17} />}
              label="Staff Account"
              value={user.is_staff ? "Yes" : "No"}
            />
          </div>

          <div>
            <h4 className="mb-3 font-bold text-slate-900">
              Profile Information
            </h4>

            {profileFields.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                No additional profile information available.
              </p>
            ) : (
              <div className="space-y-3">
                {profileFields.map((field) => (
                  <div
                    key={field.label}
                    className="rounded-lg border border-slate-100 p-4"
                  >
                    <p className="mb-1 text-xs font-semibold uppercase text-slate-400">
                      {field.label}
                    </p>
                    <p className="break-words text-sm text-slate-700">
                      {field.value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
            {user.role === "EMPLOYER" &&
              getEmployerApprovalStatus(user) === "PENDING" && (
                <>
                  <button
                    type="button"
                    onClick={() => onApprove(user.id)}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    Approve
                  </button>

                  <button
                    type="button"
                    onClick={() => onReject(user.id)}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </>
              )}

            {!user.is_superuser && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(user.id, !user.is_active)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {user.is_active ? "Suspend Account" : "Reactivate Account"}
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(user.id)}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Delete User
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-slate-400">{icon}</div>

      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="break-words text-sm font-semibold text-slate-800">
          {value || "Not available"}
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

function ApprovalBadge({ approved, status }) {
  const approvalStatus = status || (approved ? "APPROVED" : "PENDING");

  const styles = {
    APPROVED: "bg-green-100 text-green-700",
    PENDING: "bg-amber-100 text-amber-700",
    REJECTED: "bg-red-100 text-red-700",
  };

  const labels = {
    APPROVED: "Approved",
    PENDING: "Pending",
    REJECTED: "Rejected",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[approvalStatus] || styles.PENDING
      }`}
    >
      {labels[approvalStatus] || "Pending"}
    </span>
  );
}

function ActionButton({ children, title, onClick, color = "blue" }) {
  const colors = {
    blue: "text-blue-600 hover:bg-blue-50",
    green: "text-green-600 hover:bg-green-50",
    red: "text-red-600 hover:bg-red-50",
    amber: "text-amber-600 hover:bg-amber-50",
  };

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${colors[color]}`}
    >
      {children}
    </button>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function SummaryItem({ label, value, color, total }) {
  const percentage = total > 0 ? Math.min((value / total) * 100, 100) : 0;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-slate-600">{label}</span>
        <span className="text-sm font-semibold text-slate-800">{value}</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <AlertCircle size={22} />
      </div>

      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading...
      </div>
    </div>
  );
}
