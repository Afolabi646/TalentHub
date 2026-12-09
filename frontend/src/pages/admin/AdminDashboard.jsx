import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  UserCheck,
  Settings,
  ShieldCheck,
  Menu,
  Trash2,
  Ban,
  CheckCircle,
} from "lucide-react";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingEmployer, setUpdatingEmployer] = useState(null);
  const [updatingAccount, setUpdatingAccount] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState("ALL");

  useEffect(() => {
    async function fetchUsers() {
      let accessToken = localStorage.getItem("accessToken");
      let refreshToken = localStorage.getItem("refreshToken");

      try {
        if (!accessToken) {
          throw new Error("Please log in again.");
        }

        let response = await fetch("http://127.0.0.1:8000/api/admin/users/", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (response.status === 401 && refreshToken) {
          const refreshResponse = await fetch(
            "http://127.0.0.1:8000/api/token/refresh/",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                refresh: refreshToken,
              }),
            },
          );

          if (!refreshResponse.ok) {
            throw new Error("Your session has expired. Please log in again.");
          }

          const tokenData = await refreshResponse.json();

          accessToken = tokenData.access;
          localStorage.setItem("accessToken", accessToken);

          if (tokenData.refresh) {
            refreshToken = tokenData.refresh;
            localStorage.setItem("refreshToken", refreshToken);
          }

          response = await fetch("http://127.0.0.1:8000/api/admin/users/", {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });
        }

        if (!response.ok) {
          throw new Error(
            response.status === 403
              ? "You do not have administrator permission."
              : "Could not load platform users.",
          );
        }

        const data = await response.json();
        setUsers(data.results || data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, []);

  const applicants = users.filter((user) => user.role === "APPLICANT");

  const employers = users.filter((user) => user.role === "EMPLOYER");

  const pendingEmployers = employers.filter(
    (user) => user.employer_approval_status === "PENDING",
  );

  const filteredUsers = users.filter((user) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      `${user.first_name} ${user.last_name}`.toLowerCase().includes(search) ||
      user.email.toLowerCase().includes(search);

    const matchesRole = roleFilter === "ALL" || user.role === roleFilter;

    const matchesAccount =
      accountFilter === "ALL" ||
      (accountFilter === "ACTIVE" && user.is_active) ||
      (accountFilter === "SUSPENDED" && !user.is_active);

    const matchesApproval =
      approvalFilter === "ALL" ||
      (user.role === "EMPLOYER" &&
        (user.employer_approval_status || "PENDING") === approvalFilter);

    return matchesSearch && matchesRole && matchesAccount && matchesApproval;
  });

  async function updateEmployerStatus(userId, newStatus) {
    const token = localStorage.getItem("accessToken");

    setUpdatingEmployer(userId);
    setError("");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/admin/employers/${userId}/approval/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update employer status.");
      }

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user.id === userId ? data.employer : user,
        ),
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setUpdatingEmployer(null);
    }
  }

  async function updateAccountStatus(userId, isActive) {
    const token = localStorage.getItem("accessToken");

    setUpdatingAccount(userId);
    setError("");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/admin/users/${userId}/status/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            is_active: isActive,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update account status.");
      }

      setUsers((previousUsers) =>
        previousUsers.map((user) => (user.id === userId ? data.user : user)),
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setUpdatingAccount(null);
    }
  }

  async function deleteUser(userId) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this user account? This action cannot be undone.",
    );

    if (!confirmed) {
      return;
    }

    const token = localStorage.getItem("accessToken");

    setDeletingUser(userId);
    setError("");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/admin/users/${userId}/delete/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete user account.");
      }

      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.id !== userId),
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setDeletingUser(null);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-slate-950 text-white md:block">
        <div className="border-b border-slate-800 px-6 py-6">
          <h1 className="text-xl font-bold">
            Talent<span className="text-blue-400">Hub</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400">Platform Administration</p>
        </div>

        <nav className="space-y-2 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium">
            <LayoutDashboard size={18} />
            Overview
          </div>

          <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300">
            <Users size={18} />
            Users
          </div>

          <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300">
            <BriefcaseBusiness size={18} />
            Opportunities
          </div>

          <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300">
            <UserCheck size={18} />
            Employer Approvals
          </div>

          <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300">
            <Settings size={18} />
            Settings
          </div>
        </nav>

        <div className="mt-8 border-t border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-blue-400" />

            <div>
              <p className="text-sm font-semibold">Administrator</p>
              <p className="text-xs text-slate-400">Secure access</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 md:px-8">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Admin Overview</h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your TalentHub platform.
            </p>
          </div>

          <button className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden">
            <Menu size={20} />
          </button>
        </header>

        <div className="space-y-8 p-5 md:p-8">
          {/* Statistics */}
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Users"
              value={users.length}
              icon={<Users size={22} />}
            />

            <StatCard
              title="Applicants"
              value={applicants.length}
              icon={<UserCheck size={22} />}
            />

            <StatCard
              title="Employers"
              value={employers.length}
              icon={<BriefcaseBusiness size={22} />}
            />

            <StatCard
              title="Pending Approvals"
              value={pendingEmployers.length}
              icon={<ShieldCheck size={22} />}
            />
          </section>

          {/* Users table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-5">
              <h3 className="font-bold text-slate-800">User Management</h3>

              <p className="mt-1 text-sm text-slate-500">
                View, suspend, reactivate, and delete platform accounts.
              </p>
            </div>

            {/* Search and Filters */}
            <div className="grid gap-4 border-b border-slate-200 p-6 md:grid-cols-2 xl:grid-cols-4">
              {/* Search */}
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />

              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="ALL">All Roles</option>
                <option value="APPLICANT">Applicants</option>
                <option value="EMPLOYER">Employers</option>
              </select>

              {/* Account Status Filter */}
              <select
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="ALL">All Account Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>

              {/* Employer Approval Filter */}
              <select
                value={approvalFilter}
                onChange={(e) => setApprovalFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="ALL">All Approval Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            {error && (
              <p className="border-b border-red-100 bg-red-50 p-4 text-sm text-red-600">
                {error}
              </p>
            )}

            {loading ? (
              <p className="p-6 text-sm text-slate-500">Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No users match your search or filters.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
                  <colgroup>
                    <col className="w-[17%]" />
                    <col className="w-[25%]" />
                    <col className="w-[12%]" />
                    <col className="w-[17%]" />
                    <col className="w-[29%]" />
                  </colgroup>

                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Name</th>
                      <th className="px-6 py-4 font-semibold">Email</th>
                      <th className="px-6 py-4 font-semibold">Role</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td className="px-6 py-4 font-medium text-slate-800">
                          {user.first_name} {user.last_name}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {user.email}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {user.role}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-col items-start gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                user.is_active
                                  ? "bg-green-100 text-green-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {user.is_active ? "Active" : "Suspended"}
                            </span>

                            {user.role === "EMPLOYER" && (
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  user.employer_approval_status === "APPROVED"
                                    ? "bg-blue-100 text-blue-700"
                                    : user.employer_approval_status ===
                                        "REJECTED"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {user.employer_approval_status || "PENDING"}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            {user.role === "EMPLOYER" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateEmployerStatus(user.id, "APPROVED")
                                  }
                                  disabled={updatingEmployer === user.id}
                                  className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  Approve
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    updateEmployerStatus(user.id, "REJECTED")
                                  }
                                  disabled={updatingEmployer === user.id}
                                  className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {!user.is_staff && (
                              <>
                                {user.is_active ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAccountStatus(user.id, false)
                                    }
                                    disabled={updatingAccount === user.id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                                  >
                                    <Ban size={14} />
                                    Suspend
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAccountStatus(user.id, true)
                                    }
                                    disabled={updatingAccount === user.id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-green-100 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-200 disabled:opacity-50"
                                  >
                                    <CheckCircle size={14} />
                                    Reactivate
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => deleteUser(user.id)}
                                  disabled={deletingUser === user.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300 disabled:opacity-50"
                                >
                                  <Trash2 size={14} />
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-700">{icon}</div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-800">{value}</p>
    </div>
  );
}
