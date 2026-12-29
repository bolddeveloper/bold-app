import { http } from "../core/http_client.js";

export const adminApi = {
    dashboard: () => http.request("/api/v2/administration/dashboard/"),
    saveDashboard: widgets => http.request("/api/v2/administration/dashboard/", { method: "PUT", body: { widgets } }),
    employees: params => http.list("administration/employees", params),
    employee: id => http.request(`/api/v2/administration/employees/${id}/`),
    createEmployee: body => http.request("/api/v2/administration/employees/", { method: "POST", body }),
    updateEmployee: (id, body) => http.request(`/api/v2/administration/employees/${id}/`, { method: "PATCH", body }),
    resendInvitation: id => http.request(`/api/v2/administration/employees/${id}/resend-invitation/`, { method: "POST", body: {} }),
    assignPosition: (id, position, reason) => http.request(`/api/v2/administration/employees/${id}/assign-position/`, { method: "POST", body: { position, reason } }),
    releasePosition: (id, assignment, reason, targetAssignment) => http.request(`/api/v2/administration/employees/${id}/release-position/`, { method: "POST", body: { assignment, reason, ...(targetAssignment ? {target_assignment: targetAssignment} : {}) } }),
    sessions: (id, { page = 1, pageSize = 8, dateFrom = "", dateTo = "" } = {}) => {
        const query = new URLSearchParams({ employee: id, page: String(page), page_size: String(pageSize) });
        if (dateFrom) query.set("date_from", dateFrom);
        if (dateTo) query.set("date_to", dateTo);
        return http.request(`/api/v2/administration/sessions/?${query}`);
    },
    revokeSessions: (id, reason) => http.request(`/api/v2/administration/employees/${id}/revoke-sessions/`, { method: "POST", body: { reason } }),
    resetMfa: (id, reason) => http.request(`/api/v2/administration/employees/${id}/reset-mfa/`, { method: "POST", body: { reason } }),
    sendPasswordReset: (id, reason) => http.request(`/api/v2/administration/employees/${id}/send-password-reset/`, { method: "POST", body: { reason } }),
    setTemporaryPassword: (id, body) => http.request(`/api/v2/administration/employees/${id}/set-temporary-password/`, { method: "POST", body }),
    deactivateAccount: (id, reason) => http.request(`/api/v2/administration/employees/${id}/deactivate-account/`, { method: "POST", body: { reason } }),
    reactivateAccount: (id, reason) => http.request(`/api/v2/administration/employees/${id}/reactivate-account/`, { method: "POST", body: { reason } }),
    handoverPreview: (id, assignment) => http.request(`/api/v2/administration/employees/${id}/position-handover/preview/?assignment=${encodeURIComponent(assignment)}`, {cache:"no-store"}),
    handoverPosition: (id, body) => http.request(`/api/v2/administration/employees/${id}/position-handover/`, {method:"POST", body}),
    offboardingPreview: id => http.request(`/api/v2/administration/employees/${id}/offboarding-preview/`),
    offboard: (id, body) => http.request(`/api/v2/administration/employees/${id}/offboard/`, { method: "POST", body }),
    auditEvents: (page = 1) => http.request(`/api/v2/administration/audit-events/?page=${page}`),
    organization: () => http.request("/api/v2/administration/organization/"),
    createUnit: body => http.request("/api/v2/administration/units/", { method: "POST", body }),
    updateUnit: (id, body) => http.request(`/api/v2/administration/units/${id}/`, { method: "PATCH", body }),
    deleteUnit: (id, reason) => http.request(`/api/v2/administration/units/${id}/`, { method: "DELETE", body: { reason } }),
    createRole: body => http.request("/api/v2/administration/roles/", { method: "POST", body }),
    updateRole: (id, body) => http.request(`/api/v2/administration/roles/${id}/`, { method: "PATCH", body }),
    setRoleModuleAccess: (id, body) => http.request(`/api/v2/administration/roles/${id}/module-access/`, { method: "POST", body }),
    deleteRole: (id, reason) => http.request(`/api/v2/administration/roles/${id}/`, { method: "DELETE", body: { reason } }),
    deleteRoleLevel: body => http.request("/api/v2/administration/roles/delete-level/", { method: "POST", body }),
    createPosition: body => http.request("/api/v2/administration/positions/", { method: "POST", body }),
    updatePosition: (id, body) => http.request(`/api/v2/administration/positions/${id}/`, { method: "PATCH", body }),
    createOrganizationOption: body => http.request("/api/v2/administration/organization-options/", { method: "POST", body }),
    updateOrganizationOption: (id, body) => http.request(`/api/v2/administration/organization-options/${id}/`, { method: "PATCH", body }),
    deleteOrganizationOption: id => http.request(`/api/v2/administration/organization-options/${id}/`, { method: "DELETE" }),
    offboardingCases: () => http.list("administration/offboarding-cases"),
};
