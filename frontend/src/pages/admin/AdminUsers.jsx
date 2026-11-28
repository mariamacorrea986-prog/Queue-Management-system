import { useEffect, useState } from 'react'
import client from '../../api/client'
import Button from '../../components/Button'
import Input from '../../components/Input'
import Modal from '../../components/Modal'

const EMPTY_FORM = {
  name: '',
  email: '',
  role: 'driver',
  password: '',
  student_id: '',
  is_active: true,
}

const ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'driver', label: 'Driver' },
  { value: 'operator', label: 'Operator' },
  { value: 'admin', label: 'Administrator' },
]

const ROLE_TABS = [
  { value: '', label: 'All Users' },
  { value: 'student', label: 'Students' },
  { value: 'driver', label: 'Drivers' },
  { value: 'operator', label: 'Operators' },
  { value: 'admin', label: 'Administrators' },
]

function getError(error) {
  const errors = error.response?.data?.errors
  if (errors) return Object.values(errors).flat().join(' ')
  return error.response?.data?.message || 'Something went wrong. Please try again.'
}

function Status({ active }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
      active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
    }`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function Panel({ children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {children}
    </section>
  )
}

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  })

  const [refresh, setRefresh] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Load users whenever the page, filters, or refresh counter changes.
  useEffect(() => {
    let cancelled = false

    async function loadUsers() {
      setLoading(true)
      setError('')

      try {
        const response = await client.get('/users', {
          params: {
            ...filters,
            page,
            per_page: 20,
          },
        })

        if (!cancelled) {
          setUsers(response.data?.data ?? [])
          setPagination(response.data?.meta ?? {
            current_page: 1,
            last_page: 1,
            total: 0,
          })
        }
      } catch (err) {
        if (!cancelled) setError(getError(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadUsers()

    return () => {
      cancelled = true
    }
  }, [filters, page, refresh])

  function applyFilters(event) {
    event.preventDefault()

    const nextFilters = {}

    if (search.trim()) nextFilters.q = search.trim()
    if (roleFilter) nextFilters.role = roleFilter
    if (statusFilter !== '') nextFilters.is_active = statusFilter

    setPage(1)
    setFilters(nextFilters)
    setSuccess('')
  }

  // Switch between separate user-role sections.
  function selectRole(role) {
    setRoleFilter(role)

    const nextFilters = {}

    if (search.trim()) nextFilters.q = search.trim()
    if (role) nextFilters.role = role
    if (statusFilter !== '') nextFilters.is_active = statusFilter

    setPage(1)
    setFilters(nextFilters)
    setSuccess('')
  }

  function openCreateModal() {
    setEditingUser(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setModalOpen(true)
  }

  function openEditModal(user) {
    setEditingUser(user)

    setForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'driver',
      password: '',
      student_id: user.student_id || '',
      is_active: Boolean(user.is_active),
    })

    setFormError('')
    setModalOpen(true)
  }

  function closeModal() {
    if (saving) return
    setModalOpen(false)
    setEditingUser(null)
    setFormError('')
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function submitForm(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setSuccess('')

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      is_active: form.is_active,
    }

    if (editingUser) {
      payload.role = form.role

      if (editingUser.role === 'student') {
        payload.student_id = form.student_id.trim() || null
      }

      if (form.password.trim()) {
        payload.password = form.password
      }
    } else {
      payload.role = form.role
      payload.password = form.password
    }

    try {
      if (editingUser) {
        await client.put(`/users/${editingUser.id}`, payload)
        setSuccess('User account updated successfully.')
      } else {
        await client.post('/users', payload)
        setSuccess('Staff account created successfully.')
      }

      setModalOpen(false)
      setEditingUser(null)
      setRefresh((value) => value + 1)
    } catch (err) {
      setFormError(getError(err))
    } finally {
      setSaving(false)
    }
  }

  const isStudent = editingUser?.role === 'student'

  const activeTab = roleFilter

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            Admin portal
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            User Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage student, driver, operator, and administrator accounts.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          + Create staff account
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total matching users</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {pagination.total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Current page</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {pagination.current_page || 1}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total pages</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {pagination.last_page || 1}
          </p>
        </div>
      </div>

      {/* Messages */}
      {success && (
        <div role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
          {success}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}

          <button
            type="button"
            onClick={() => setRefresh((value) => value + 1)}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Search and filters */}
      <Panel>
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          Find users
        </h2>

        <form onSubmit={applyFilters} className="grid grid-cols-1 gap-4 md:grid-cols-4">

          <Input
            label="Search"
            name="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email, or student ID"
          />

          <div>
            <label htmlFor="role-filter" className="mb-1 block text-sm font-medium text-slate-700">
              Account role
            </label>

            <select
              id="role-filter"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base"
            >
              <option value="">All roles</option>

              {ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="status-filter" className="mb-1 block text-sm font-medium text-slate-700">
              Account status
            </label>

            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base"
            >
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit" className="flex-1">
              Search
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSearch('')
                setRoleFilter('')
                setStatusFilter('')
                setFilters({})
                setPage(1)
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </Panel>

      {/* Separate user-role tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {ROLE_TABS.map((tab) => {
            const selected = activeTab === tab.value

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => selectRole(tab.value)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  selected
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Users table */}
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              {ROLE_TABS.find((tab) => tab.value === activeTab)?.label || 'All Users'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage accounts in this section.
            </p>
          </div>

          <span className="text-sm text-slate-500">
            {pagination.total} matching accounts
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500">
            Loading user accounts...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">

              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-3">ID</th>
                  <th className="px-3 py-3">User</th>
                  <th className="px-3 py-3">Student ID</th>
                  <th className="px-3 py-3">Role</th>
                  <th className="px-3 py-3">Consent</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-3 py-10 text-center text-slate-500">
                      No accounts found in this section.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-4">
                        <span className="rounded-lg bg-blue-50 px-3 py-1 font-bold text-blue-800">
                          {user.id}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-900">
                          {user.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {user.email}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        {user.student_id || '—'}
                      </td>

                      <td className="px-3 py-4 capitalize">
                        {user.role}
                      </td>

                      <td className="px-3 py-4">
                        <span className={user.has_consented ? 'text-green-700' : 'text-amber-700'}>
                          {user.has_consented ? 'Given' : 'Not given'}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <Status active={user.is_active} />
                      </td>

                      <td className="px-3 py-4">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openEditModal(user)}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-500">
            Page {pagination.current_page || 1} of {pagination.last_page || 1}
          </p>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>

            <Button
              size="sm"
              variant="secondary"
              disabled={page >= pagination.last_page || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Panel>

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        title={editingUser ? 'Edit user account' : 'Create staff account'}
        onClose={closeModal}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>

            <Button type="submit" form="user-account-form" loading={saving}>
              {editingUser ? 'Save changes' : 'Create account'}
            </Button>
          </>
        }
      >
        <form
          id="user-account-form"
          onSubmit={submitForm}
          className="space-y-4"
        >
          {formError && (
            <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <Input
            label="Full name"
            name="name"
            value={form.name}
            onChange={updateField}
            required
            maxLength={255}
          />

          <Input
            label="Email address"
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            required
          />

          {editingUser && isStudent && (
            <Input
              label="Student ID"
              name="student_id"
              value={form.student_id}
              onChange={updateField}
              maxLength={20}
              hint="Only student accounts have a student ID."
            />
          )}

          <div>
            <label htmlFor="account-role" className="mb-1 block text-sm font-medium text-slate-700">
              Account role
            </label>

            <select
              id="account-role"
              name="role"
              value={form.role}
              onChange={updateField}
              disabled={Boolean(editingUser && isStudent)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base disabled:bg-slate-100"
            >
              {(editingUser && isStudent
                ? ROLES.filter((role) => role.value === 'student')
                : ROLES.filter((role) => role.value !== 'student')
              ).map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>

            {editingUser && isStudent && (
              <p className="mt-1 text-xs text-slate-500">
                Student accounts cannot be changed into staff accounts.
              </p>
            )}
          </div>

          <Input
            label={editingUser ? 'New password (optional)' : 'Password'}
            name="password"
            type="password"
            value={form.password}
            onChange={updateField}
            required={!editingUser}
            minLength={8}
            autoComplete="new-password"
            hint={editingUser ? 'Leave blank to keep the current password.' : 'At least 8 characters.'}
          />

          {editingUser && (
            <label className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={updateField}
                className="h-4 w-4"
              />

              Account is active
            </label>
          )}
        </form>
      </Modal>

    </div>
  )
}