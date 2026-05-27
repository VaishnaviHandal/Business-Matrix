import { useState, useEffect } from "react";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Users, Building, Settings, LogOut, Briefcase, Wrench, BarChart3, FileText, Bell, Database, LayoutDashboard, Home, Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { businessAPI, jobAPI, serviceAPI } from "@/lib/api";
import { categoryAPI } from "@/lib/api";

const AdminPanel = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [approvedCount, setApprovedCount] = useState(0);
  const [vacancies, setVacancies] = useState<any[]>([]);
  const [approvedVacanciesCount, setApprovedVacanciesCount] = useState(0);
  const [pendingServices, setPendingServices] = useState<any[]>([]);
  const [approvedServicesCount, setApprovedServicesCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [categoryMessage, setCategoryMessage] = useState<string | null>(null);

  const loadBusinesses = async () => {
    try {
      const pending = await businessAPI.getAll({ status: 'pending' });
      const approved = await businessAPI.getAll({ status: 'approved' });
      setBusinesses(pending);
      setApprovedCount(approved.length);
    } catch (error) {
      console.error('Unable to load business approvals:', error);
      setBusinesses([]);
      setApprovedCount(0);
      toast.toast({
        variant: 'destructive',
        title: 'Unable to fetch business approvals',
        description: 'Check the backend connection and try again.',
      });
    }
  };

  const loadVacancies = async () => {
    try {
      const pendingVacancies = await jobAPI.getAll({ status: 'pending' });
      const approvedVacancies = await jobAPI.getAll({ status: 'approved' });
      setVacancies(pendingVacancies);
      setApprovedVacanciesCount(approvedVacancies.length);
    } catch (error) {
      console.error('Unable to load vacancy approvals:', error);
      setVacancies([]);
      setApprovedVacanciesCount(0);
      toast.toast({
        variant: 'destructive',
        title: 'Unable to fetch vacancies',
        description: 'Check the backend connection and try again.',
      });
    }
  };

  const loadServices = async () => {
    try {
      const pending = await serviceAPI.getAll({ status: 'pending' });
      const approved = await serviceAPI.getAll({ status: 'approved' });
      setPendingServices(pending);
      setApprovedServicesCount(approved.length);
    } catch (error) {
      console.error('Unable to load service approvals:', error);
      setPendingServices([]);
      setApprovedServicesCount(0);
      toast.toast({
        variant: 'destructive',
        title: 'Unable to fetch services',
        description: 'Check the backend connection and try again.',
      });
    }
  };

  useEffect(() => {
    // Check admin authentication
    if (localStorage.getItem("adminLoggedIn") !== "true") {
      navigate("/admin/login");
      return;
    }

    loadBusinesses();
    loadVacancies();
    loadServices();
    loadCategories();
  }, [navigate]);

  const loadCategories = async () => {
    try {
      const categories = await categoryAPI.getAll();
      setCategories(categories || []);
    } catch (error) {
      console.error('Unable to load categories:', error);
      setCategories([]);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      setCategoryMessage('Category name is required.');
      return;
    }
    try {
      await categoryAPI.create({
        name: newCategoryName.trim(),
        description: newCategoryDescription.trim(),
      });
      setNewCategoryName('');
      setNewCategoryDescription('');
      setCategoryMessage('Category added successfully.');
      // Notify other parts of the app (home/categories pages) to reload categories
      try { window.dispatchEvent(new CustomEvent('categoriesUpdated')); } catch (e) { /* ignore */ }
      await loadCategories();
    } catch (error: any) {
      console.error('Add category failed:', error);
      setCategoryMessage(error?.message || 'Unable to add category.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("adminEmail");
    navigate("/admin/login");
  };

  const approveBusiness = async (id: string) => {
    try {
      await businessAPI.approve(id);
      await loadBusinesses();
      toast.toast({
        title: "Business approved",
        description: "The business is now listed on the platform.",
      });
    } catch (error) {
      console.error('Business approval failed:', error);
      toast.toast({
        variant: 'destructive',
        title: 'Approval failed',
        description: 'Unable to approve the business. Please try again.',
      });
    }
  };

  const approveVacancy = async (id: string) => {
    try {
      await jobAPI.approve(id);
      await loadVacancies();
      toast.toast({
        title: "Vacancy approved",
        description: "The job vacancy is now visible to users.",
      });
    } catch (error) {
      console.error('Vacancy approval failed:', error);
      toast.toast({
        variant: 'destructive',
        title: 'Approval failed',
        description: 'Unable to approve the vacancy. Please try again.',
      });
    }
  };

  const rejectVacancy = async (id: string) => {
    try {
      await jobAPI.delete(id);
      await loadVacancies();
      toast.toast({
        title: "Vacancy rejected",
        description: "The job vacancy has been removed.",
      });
    } catch (error) {
      console.error('Vacancy rejection failed:', error);
      toast.toast({
        variant: 'destructive',
        title: 'Rejection failed',
        description: 'Unable to remove the vacancy. Please try again.',
      });
    }
  };

  const approveService = async (id: string) => {
    try {
      await serviceAPI.approve(id);
      await loadServices();
      toast.toast({
        title: "Service approved",
        description: "The service is now visible to users.",
      });
    } catch (error) {
      console.error('Service approval failed:', error);
      toast.toast({
        variant: 'destructive',
        title: 'Approval failed',
        description: 'Unable to approve the service. Please try again.',
      });
    }
  };

  const rejectService = async (id: string) => {
    try {
      await serviceAPI.reject(id);
      await loadServices();
      toast.toast({
        title: "Service rejected",
        description: "The service has been rejected.",
      });
    } catch (error) {
      console.error('Service rejection failed:', error);
      toast.toast({
        variant: 'destructive',
        title: 'Rejection failed',
        description: 'Unable to reject the service. Please try again.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static top-0 left-0 z-40 w-64 h-screen bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Admin Dashboard</h2>
          <Button variant="ghost" size="sm" className="lg:hidden p-0 h-8 w-8" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5 text-slate-500" />
          </Button>
        </div>
        
        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          <div className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Navigation</div>
          
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium">
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          
          <div className="mt-8 mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Management</div>
          
          <Link to="/admin/manage-users" className="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium">
            <Users className="h-4 w-4" />
            Manage Users
          </Link>
          
          <Link to="/admin/manage" className="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium">
            <Building className="h-4 w-4" />
            Manage Business
          </Link>
          
          <button
            onClick={() => {
              const el = document.getElementById('admin-category-management');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="w-full text-left flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium"
          >
            <Briefcase className="h-4 w-4" />
            Categories
          </button>
        </nav>
        
        <div className="p-4 border-t border-slate-200 mt-auto bg-slate-50/50">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 font-medium"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-3" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 h-screen overflow-y-auto">
        <header className="bg-white border-b border-slate-200 p-4 flex items-center lg:hidden sticky top-0 z-20">
          <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(true)} className="mr-4">
            <Menu className="h-5 w-5 text-slate-600" />
          </Button>
          <h1 className="text-xl font-bold text-slate-800">Admin Dashboard</h1>
        </header>

        <main className="container py-8 lg:py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 p-8 mb-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 hidden lg:block">Admin Dashboard</h1>
                <p className="mt-2 max-w-xl text-base text-slate-500">
                  Overview and quick actions for managing users, businesses, system settings, and security.
                </p>
              </div>
            </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Active Users</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {JSON.parse(localStorage.getItem("userLoggedIn") === "true" ? "1" : "0")}
              </p>
              <p className="mt-1 text-xs text-slate-500">Currently logged in</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Pending Approvals</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {businesses.length + vacancies.length + pendingServices.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Businesses, Jobs & Services</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Pending Services</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {pendingServices.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Business-added services</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Approved Businesses</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {approvedCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Active on platform</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Live Job Postings</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {approvedVacanciesCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Visible to users</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-700">Live Services</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {approvedServicesCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Visible to users</p>
            </div>
          </div>
        </div>

        <div id="admin-category-management" className="mt-10 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Manage Categories</h2>
              <p className="mt-1 text-sm text-slate-600">
                Add new categories for users to browse on the home page and category directory.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {categories.length} categories
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.8fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Category name</label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    placeholder="e.g. Healthcare"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Description (optional)</label>
                  <textarea
                    rows={3}
                    value={newCategoryDescription}
                    onChange={(e) => setNewCategoryDescription(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    placeholder="Short description for this category"
                  />
                </div>
                {categoryMessage && (
                  <p className="text-sm text-slate-700">{categoryMessage}</p>
                )}
                <div className="flex justify-end">
                  <Button onClick={handleAddCategory}>Add Category</Button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Existing categories</h3>
              <div className="space-y-3">
                {categories.map((category) => (
                  <div key={category.id} className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-900">{category.name}</p>
                        {category.description && <p className="text-sm text-slate-500">{category.description}</p>}
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                        {category.slug}
                      </span>
                    </div>
                  </div>
                ))}
                {categories.length === 0 && (
                  <p className="text-sm text-slate-500">No categories added yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div id="admin-business-approvals" className="mt-10 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Pending Business Approvals</h2>
              <p className="mt-1 text-sm text-slate-600">
                Approve new businesses before they appear on the marketplace.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              {businesses.length} pending
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {businesses.map((business) => (
              <div
                key={business.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-slate-900">{business.businessName}</p>
                  <p className="text-sm text-slate-600">{business.industry}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${business.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                      }`}
                  >
                    {business.status === "approved" ? "Approved" : "Pending"}
                  </span>
                  <Button
                    size="sm"
                    variant={business.status === "approved" ? "outline" : "secondary"}
                    onClick={() => approveBusiness(business.id)}
                    disabled={business.status === "approved"}
                  >
                    {business.status === "approved" ? "Approved" : "Approve"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div id="admin-vacancy-approvals" className="mt-10 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Pending Vacancy Approvals</h2>
              <p className="mt-1 text-sm text-slate-600">
                Review and approve job vacancies submitted by businesses.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              {vacancies.length} pending
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {vacancies.map((vacancy) => (
              <div
                key={vacancy.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-slate-900">{vacancy.title}</p>
                  <p className="text-sm text-slate-600">{vacancy.company} ({vacancy.businessEmail}) - {vacancy.location}</p>
                  <p className="text-xs text-slate-500">Salary: {vacancy.salary}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => approveVacancy(vacancy.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => rejectVacancy(vacancy.id)}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
            {vacancies.length === 0 && (
              <p className="text-center text-slate-500 py-4">No pending vacancies</p>
            )}
          </div>
        </div>

        <div id="admin-service-approvals" className="mt-10 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Pending Service Approvals</h2>
              <p className="mt-1 text-sm text-slate-600">
                Approve services submitted by businesses before they go live.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              {pendingServices.length} pending
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {pendingServices.map((service) => (
              <div
                key={service.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-slate-900">{service.name}</p>
                  <p className="text-sm text-slate-600">{service.category} · {service.priceType} · {service.price}</p>
                  <p className="text-sm text-slate-500 mt-1">Added by: {service.addedBy || 'Business owner'}</p>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2">{service.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => approveService(service.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => rejectService(service.id)}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
            {pendingServices.length === 0 && (
              <p className="text-center text-slate-500 py-4">No pending services</p>
            )}
          </div>
        </div>
        </main>
      </div>
    </div>
  );
};

export default AdminPanel;
