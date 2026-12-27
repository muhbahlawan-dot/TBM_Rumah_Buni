"use client";

import { useEffect, useState } from "react";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role_id: string;
  role_name: string;
  status: string;
  created_at: string;
}

interface RoleItem {
  id: string;
  name: string;
}

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [usersRes, rolesRes] = await Promise.all([
          fetch("/api/admin/users"),
          fetch("/api/admin/roles"),
        ]);
        const usersData = (await usersRes.json()) as {
          users?: UserItem[];
          error?: string;
        };
        const rolesData = (await rolesRes.json()) as {
          roles?: RoleItem[];
          error?: string;
        };

        if (cancelled) return;
        if (!usersRes.ok) {
          throw new Error(usersData.error || "Gagal memuat data pengguna.");
        }
        if (!rolesRes.ok) {
          throw new Error(rolesData.error || "Gagal memuat daftar role.");
        }

        setUsers(usersData.users || []);
        setRoles(rolesData.roles || []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!confirmDelete) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirmDelete(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDelete]);

  async function handleUpdateUser(
    id: string,
    patch: { role_id?: string; status?: string }
  ) {
    setBusyId(id);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { user?: UserItem; error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal memperbarui pengguna.");
        return;
      }
      if (data.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === id ? data.user! : u))
        );
      }
      setFeedback("Perubahan data pengguna tersimpan.");
    } catch {
      setError("Koneksi gagal saat memperbarui pengguna.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUser(user: UserItem) {
    setBusyId(user.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menghapus pengguna.");
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setFeedback(`Pengguna ${user.name} dihapus.`);
      setConfirmDelete(null);
    } catch {
      setError("Koneksi gagal saat menghapus pengguna.");
    } finally {
      setBusyId(null);
    }
  }

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role_name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Pengguna
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            Manajemen User
          </h1>
        </div>

        <div className="w-full sm:w-72">
          <label
            htmlFor="user-search"
            className="block text-xs font-semibold text-[var(--text-muted)]"
          >
            Cari nama, email, atau role
          </label>
          <input
            id="user-search"
            type="search"
            placeholder="Ketik kata kunci..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Memuat daftar pengguna dari database...
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          {search.trim()
            ? "Tidak ada pengguna yang cocok dengan kata kunci pencarian."
            : "Belum ada pengguna terdaftar."}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => {
            const isSelf = user.id === currentUserId;
            const isActive = user.status === "active";
            const isBusy = busyId === user.id;

            return (
              <article
                key={user.id}
                className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      {user.name}
                    </h2>
                    {isSelf && (
                      <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-text)]">
                        Akun Anda
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        isActive
                          ? "bg-[var(--bg-elevated)] text-[var(--accent-text)]"
                          : "bg-[#d94d38]/20 text-[var(--text-primary)]"
                      }`}
                    >
                      {isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-[var(--text-muted)]">
                    {user.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label
                      htmlFor={`role-select-${user.id}`}
                      className="sr-only"
                    >
                      Role untuk {user.name}
                    </label>
                    <select
                      id={`role-select-${user.id}`}
                      value={user.role_id}
                      disabled={isBusy || isSelf}
                      onChange={(e) =>
                        handleUpdateUser(user.id, { role_id: e.target.value })
                      }
                      className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-60"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy || isSelf}
                    onClick={() =>
                      handleUpdateUser(user.id, {
                        status: isActive ? "inactive" : "active",
                      })
                    }
                    className="min-h-[44px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    {isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || isSelf}
                    onClick={() => setConfirmDelete(user)}
                    className="min-h-[44px] rounded-full border border-[#d94d38]/60 bg-[#d94d38]/12 px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[#d94d38] disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="surface-card w-full max-w-md rounded-2xl p-6">
            <h2
              id="delete-user-title"
              className="text-lg font-extrabold text-[var(--text-primary)]"
            >
              Hapus Pengguna?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Akun <strong className="text-[var(--text-primary)]">{confirmDelete.name}</strong> ({confirmDelete.email}) akan dihapus permanen dari database.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2 text-sm font-bold text-[var(--text-primary)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={() => handleDeleteUser(confirmDelete)}
                className="min-h-[44px] rounded-full bg-[#d94d38] px-5 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {busyId === confirmDelete.id ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
