import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
} from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Users,
  UserPlus,
  Search,
  Edit3,
  Trash2,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Shield,
  CheckCircle2,
  XCircle,
  X,
  Loader2,
  Briefcase,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  CreditCard,
  Building2,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/employees")({
  component: EmployeeDirectory,
});

const MANDATORY_IMPORT_FIELDS = [
  { key: "first_name", label: "First Name" },
  { key: "last_name", label: "Last Name" },
  { key: "email", label: "Email Address" },
  { key: "cell_phone", label: "Phone Number" },
  { key: "national_id", label: "National ID / Passport" },
  { key: "designation", label: "Job Title / Designation" },
  { key: "department", label: "Department" },
  { key: "employment_type", label: "Employment Type (full_time, part_time, contract, casual)" },
];

function EmployeeDirectory() {
  const queryClient = useQueryClient();
  const { data: employeesResponse, isLoading, refetch } = useEmployees();
  const employees =
    employeesResponse?.results || (Array.isArray(employeesResponse) ? employeesResponse : []);

  const createEmployeeMutation = useCreateEmployee();
  const updateEmployeeMutation = useUpdateEmployee();
  const deleteEmployeeMutation = useDeleteEmployee();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "terminated">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"personal" | "job" | "status">("personal");

  // Import Staff Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [importResult, setImportResult] = useState<{
    created_count: number;
    updated_count: number;
    failed_count: number;
    errors: { row: number; name: string; error: string }[];
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states - Personal Info
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("Male");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [email, setEmail] = useState("");
  const [cellPhone, setCellPhone] = useState("");
  const [address, setAddress] = useState("");

  // Form states - Job Details
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [workLocation, setWorkLocation] = useState("");
  const [defaultDailyRate, setDefaultDailyRate] = useState("");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [dateJoining, setDateJoining] = useState("");

  // Form states - Status & Termination
  const [status, setStatus] = useState("active");
  const [isTerminated, setIsTerminated] = useState(false);
  const [dateLeaving, setDateLeaving] = useState("");
  const [recordReason, setRecordReason] = useState("New Hire");

  const openAddModal = () => {
    setEditingEmployee(null);
    setFirstName("");
    setLastName("");
    setGender("Male");
    setDateOfBirth("");
    setNationalId("");
    setEmail("");
    setCellPhone("");
    setAddress("");
    setDesignation("");
    setDepartment("");
    setWorkLocation("");
    setDefaultDailyRate("");
    setEmploymentType("full_time");
    setDateJoining(new Date().toISOString().split("T")[0]);
    setStatus("active");
    setIsTerminated(false);
    setDateLeaving("");
    setRecordReason("New Hire");
    setActiveTab("personal");
    setIsModalOpen(true);
  };

  const openEditModal = (emp: any) => {
    setEditingEmployee(emp);
    setFirstName(emp.first_name || "");
    setLastName(emp.last_name || "");
    setGender(emp.gender || "Male");
    setDateOfBirth(emp.date_of_birth || "");
    setNationalId(emp.national_id || "");
    setEmail(emp.email || emp.email_address || "");
    setCellPhone(emp.cell_phone || "");
    setAddress(emp.address || "");
    setDesignation(emp.designation || "");
    setDepartment(emp.department || "");
    setWorkLocation(emp.work_location || "");
    setDefaultDailyRate(emp.default_daily_rate != null ? String(emp.default_daily_rate) : "");
    setEmploymentType(emp.employment_type || "full_time");
    setDateJoining(emp.date_joining || "");
    setStatus(emp.status || "active");
    setIsTerminated(emp.is_terminated || false);
    setDateLeaving(emp.date_leaving || "");
    setRecordReason(emp.record_reason || "System Capture");
    setActiveTab("personal");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const missingFields: string[] = [];
    if (!firstName.trim()) missingFields.push("First Name");
    if (!lastName.trim()) missingFields.push("Last Name");
    if (!email.trim()) missingFields.push("Email Address");
    if (!cellPhone.trim()) missingFields.push("Phone Number");
    if (!nationalId.trim()) missingFields.push("National ID");
    if (!designation.trim()) missingFields.push("Designation");
    if (!department.trim()) missingFields.push("Department");

    if (missingFields.length > 0) {
      toast.error(`Please fill mandatory fields: ${missingFields.join(", ")}`);
      return;
    }

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      gender,
      date_of_birth: dateOfBirth || null,
      national_id: nationalId.trim(),
      email: email.trim(),
      cell_phone: cellPhone.trim(),
      address: address.trim() || null,
      designation: designation.trim(),
      department: department.trim(),
      work_location: workLocation.trim(),
      default_daily_rate: defaultDailyRate ? Number(defaultDailyRate) : null,
      employment_type: employmentType,
      date_joining: dateJoining || null,
      status,
      is_terminated: isTerminated,
      date_leaving: isTerminated ? dateLeaving || null : null,
      record_reason: recordReason || null,
    };

    try {
      if (editingEmployee) {
        await updateEmployeeMutation.mutateAsync({ id: editingEmployee.id, data: payload });
        toast.success("Employee record updated successfully");
      } else {
        await createEmployeeMutation.mutateAsync(payload);
        toast.success("Employee profile added successfully");
      }
      setIsModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
      await refetch();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save employee profile");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this employee?")) return;
    try {
      await deleteEmployeeMutation.mutateAsync(id);
      toast.success("Employee removed successfully");
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
      await refetch();
    } catch (err: any) {
      toast.error("Failed to delete employee");
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setIsDownloadingTemplate(true);
      const response = await api.get("/api/v1/hr/employees/import_template/", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "staff_import_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Staff import template downloaded");
    } catch (err) {
      toast.error("Failed to download template");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleBulkImport = async () => {
    if (!importFile) {
      toast.error("Please select an Excel or CSV file first");
      return;
    }

    const formData = new FormData();
    formData.append("file", importFile);

    try {
      setIsImporting(true);
      setImportResult(null);
      const { data } = await api.post("/api/v1/hr/employees/bulk_import/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImportResult(data);
      if (data.created_count > 0 || data.updated_count > 0) {
        toast.success(data.message || "Staff imported successfully");
        await queryClient.invalidateQueries({ queryKey: ["employees"] });
        await refetch();
      } else if (data.failed_count > 0) {
        toast.warning("Some rows failed validation. Review errors below.");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to import staff file");
    } finally {
      setIsImporting(false);
    }
  };

  const stats = useMemo(() => {
    const active = employees.filter((e: any) => !e.is_terminated && e.status === "active").length;
    const depts = new Set(employees.map((e: any) => e.department).filter(Boolean)).size;
    const fullTime = employees.filter((e: any) => e.employment_type === "full_time").length;
    return { total: employees.length, active, depts, fullTime };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp: any) => {
      const fullName =
        emp.full_name ||
        `${emp.first_name || ""} ${emp.last_name || ""}`.trim() ||
        emp.username ||
        "";
      const jobDesignation = emp.designation || "";
      const jobDepartment = emp.department || "";
      const empEmail = emp.email || emp.email_address || "";
      const q = search.toLowerCase();
      const matchesSearch =
        fullName.toLowerCase().includes(q) ||
        jobDesignation.toLowerCase().includes(q) ||
        jobDepartment.toLowerCase().includes(q) ||
        empEmail.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (statusFilter === "active") return !emp.is_terminated && emp.status === "active";
      if (statusFilter === "inactive") return !emp.is_terminated && emp.status !== "active";
      if (statusFilter === "terminated") return !!emp.is_terminated;
      return true;
    });
  }, [employees, search, statusFilter]);

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Human Resources · Directory
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Staff &amp; Compliance</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Employee Directory
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage staff profiles, job designations, departments, and bulk staff onboarding.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => {
                setImportFile(null);
                setImportResult(null);
                setIsImportModalOpen(true);
              }}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
            >
              <Upload className="size-3.5 text-indigo-600" />
              <span>Import Staff</span>
            </button>
            <button
              onClick={openAddModal}
              className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
            >
              <UserPlus className="size-4" />
              <span>Add Employee</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <Users className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.total}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Staff
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.active}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Active Staff
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Building2 className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.depts}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Departments
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <Briefcase className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.fullTime}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Full-Time
              </div>
            </div>
          </div>
        </div>

        {/* Search & Status Filter Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, designation, dept, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "inactive", label: "Inactive" },
              { id: "terminated", label: "Terminated" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Display */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="animate-spin size-8 text-indigo-600" />
            <span className="text-xs font-semibold">Loading staff records...</span>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center shadow-2xs">
            <Users className="size-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-black text-slate-800 mb-1">No employees found</h3>
            <p className="text-xs text-slate-400 font-medium max-w-sm mx-auto">
              Try adjusting your search criteria, add a new employee, or bulk import staff from Excel/CSV.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEmployees.map((emp: any) => {
              const displayName =
                emp.full_name ||
                `${emp.first_name || ""} ${emp.last_name || ""}`.trim() ||
                emp.username ||
                "Staff Member";
              const initials = displayName
                .split(" ")
                .slice(0, 2)
                .map((w: string) => w[0])
                .join("")
                .toUpperCase();

              return (
                <div
                  key={emp.id}
                  className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 hover:border-indigo-300 hover:shadow-md transition-all shadow-2xs flex flex-col justify-between group"
                >
                  <div>
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-11 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center text-xs font-black shrink-0">
                          {initials || "ST"}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                            {displayName}
                          </h3>
                          <p className="text-[11px] font-bold text-indigo-600 truncate">
                            {emp.designation || "No Designation"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border shrink-0",
                          emp.is_terminated
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : emp.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {emp.is_terminated ? "Terminated" : emp.status}
                      </span>
                    </div>

                    {/* Body Details */}
                    <div className="space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-2.5">
                        <Mail className="size-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{emp.email || emp.email_address || "No Email"}</span>
                      </div>
                      {emp.cell_phone && (
                        <div className="flex items-center gap-2.5">
                          <Phone className="size-3.5 text-slate-400 shrink-0" />
                          <span>{emp.cell_phone}</span>
                        </div>
                      )}
                      {emp.department && (
                        <div className="flex items-center gap-2.5">
                          <Briefcase className="size-3.5 text-slate-400 shrink-0" />
                          <span>
                            {emp.department} •{" "}
                            <span className="capitalize">
                              {(emp.employment_type || "full_time").replace("_", " ")}
                            </span>
                          </span>
                        </div>
                      )}
                      {emp.national_id && (
                        <div className="flex items-center gap-2.5">
                          <CreditCard className="size-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-[11px]">ID: {emp.national_id}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 mt-4">
                    <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                      <Calendar className="size-3" />
                      {emp.date_joining || "No start date"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(emp)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/80 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Edit3 className="size-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(emp.id)}
                        className="p-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/80 transition-colors cursor-pointer"
                        title="Delete employee"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {editingEmployee ? "Edit Employee Profile" : "Add New Employee"}
                </h2>
                <p className="text-[11px] text-slate-400 font-medium">
                  Fields marked with <span className="text-rose-500 font-bold">*</span> are mandatory
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-6 pt-3 pb-2 border-b border-slate-100 flex gap-2 bg-white">
              {[
                { id: "personal", label: "Personal Details" },
                { id: "job", label: "Job & Department" },
                { id: "status", label: "Status & Compliance" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    activeTab === tab.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {activeTab === "personal" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Jane"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Last Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g. Mwangi"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@company.com"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={cellPhone}
                      onChange={(e) => setCellPhone(e.target.value)}
                      placeholder="+2547XXXXXXXX"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      National ID / Passport <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      placeholder="e.g. 32456789"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Date of Birth</label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Address</label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="City / Physical Address"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              {activeTab === "job" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Designation / Job Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Cashier, Head Chef, Waiter"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Department <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Sales, Kitchen, Operations"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Employment Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={employmentType}
                      onChange={(e) => setEmploymentType(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    >
                      <option value="full_time">Full-Time</option>
                      <option value="part_time">Part-Time</option>
                      <option value="contract">Contract</option>
                      <option value="casual">Casual</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Date Joined</label>
                    <input
                      type="date"
                      value={dateJoining}
                      onChange={(e) => setDateJoining(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Place / Work Location (Site)</label>
                    <input
                      value={workLocation}
                      onChange={(e) => setWorkLocation(e.target.value)}
                      placeholder="e.g. Nakuru Site A, Main Warehouse"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  {employmentType === "casual" && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Default Daily Rate (KES)</label>
                      <input
                        type="number"
                        min="0"
                        value={defaultDailyRate}
                        onChange={(e) => setDefaultDailyRate(e.target.value)}
                        placeholder="e.g. 800"
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === "status" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Employment Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Record Reason</label>
                    <input
                      value={recordReason}
                      onChange={(e) => setRecordReason(e.target.value)}
                      placeholder="New Hire, Promotion, etc."
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <input
                      id="is_terminated"
                      type="checkbox"
                      checked={isTerminated}
                      onChange={(e) => setIsTerminated(e.target.checked)}
                      className="size-4 rounded accent-rose-600"
                    />
                    <label htmlFor="is_terminated" className="text-xs font-bold text-slate-700 cursor-pointer">
                      Mark employee as terminated / exited
                    </label>
                  </div>
                  {isTerminated && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Date Leaving</label>
                      <input
                        type="date"
                        value={dateLeaving}
                        onChange={(e) => setDateLeaving(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEmployeeMutation.isPending || updateEmployeeMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {createEmployeeMutation.isPending || updateEmployeeMutation.isPending
                    ? "Saving..."
                    : editingEmployee
                      ? "Save Changes"
                      : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Staff Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                  <FileSpreadsheet className="size-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">Import Staff (Excel / CSV)</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Bulk onboard employees with mandatory field validation
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Mandatory Fields Guide */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Shield className="size-3.5 text-indigo-600" />
                    Mandatory Columns Required in Spreadsheet
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    disabled={isDownloadingTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-indigo-600 shadow-2xs cursor-pointer"
                  >
                    {isDownloadingTemplate ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Download className="size-3.5" />
                    )}
                    <span>Download Excel Template</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {MANDATORY_IMPORT_FIELDS.map((f) => (
                    <div
                      key={f.key}
                      className="flex items-center gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70"
                    >
                      <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                      <code className="font-mono font-bold text-slate-800">{f.key}</code>
                      <span className="text-slate-400 truncate">— {f.label}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Optional columns: <code className="font-mono">gender</code>,{" "}
                  <code className="font-mono">date_joining</code>,{" "}
                  <code className="font-mono">date_of_birth</code>,{" "}
                  <code className="font-mono">address</code>,{" "}
                  <code className="font-mono">status</code>.
                </p>
              </div>

              {/* File Picker */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-indigo-50/30 transition-all cursor-pointer"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setImportFile(f);
                    setImportResult(null);
                  }}
                />
                <Upload className="size-8 text-indigo-500 mx-auto mb-2" />
                {importFile ? (
                  <div>
                    <p className="text-xs font-black text-slate-900">{importFile.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {(importFile.size / 1024).toFixed(1)} KB • Click to choose another file
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      Click to select an Excel (.xlsx / .xls) or CSV (.csv) file
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Each row will be linked to {employees ? "your active company" : "the tenant"}
                    </p>
                  </div>
                )}
              </div>

              {/* Import Results Summary */}
              {importResult && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                      <div className="text-lg font-black text-emerald-700 tabular-nums">
                        {importResult.created_count}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-emerald-600">Created</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                      <div className="text-lg font-black text-blue-700 tabular-nums">
                        {importResult.updated_count}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-blue-600">Updated</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-center">
                      <div className="text-lg font-black text-rose-700 tabular-nums">
                        {importResult.failed_count}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-rose-600">Failed</div>
                    </div>
                  </div>

                  {importResult.errors && importResult.errors.length > 0 && (
                    <div className="max-h-40 overflow-y-auto rounded-2xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5">
                      {importResult.errors.map((err, i) => (
                        <div key={i} className="flex items-start gap-2 text-[11px] text-rose-700">
                          <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
                          <span>
                            <strong>Row {err.row} ({err.name}):</strong> {err.error}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                disabled={!importFile || isImporting}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer disabled:opacity-50"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="size-3.5" />
                    <span>Upload &amp; Import Staff</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
