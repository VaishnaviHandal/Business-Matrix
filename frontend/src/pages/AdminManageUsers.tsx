import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { businessAPI, jobAPI, serviceAPI, userAPI } from "@/lib/api";
import { User, Mail, Phone, Trash2, CalendarDays, Building, Briefcase, MapPin, Tag, DollarSign, ClipboardList, Globe } from "lucide-react";

const getImageUrl = (path?: string) => {
  if (!path) return undefined;
  if (path.startsWith("/uploads")) {
    const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";
    return `${base}${path}`;
  }
  return path;
};

const AdminManageUsers = () => {
  const navigate = useNavigate();
  const [selectedSection, setSelectedSection] = useState<'users' | 'businesses' | 'jobs' | 'services'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const [allUsers, allBusinesses, allJobs, allServices] = await Promise.all([
          userAPI.getAll(),
          businessAPI.getAll(),
          jobAPI.getAll(),
          serviceAPI.getAll(),
        ]);

        setUsers(allUsers || []);
        setBusinesses(allBusinesses || []);
        setJobs(allJobs || []);
        setServices(allServices || []);
      } catch (err) {
        console.error("Failed to load admin data:", err);
        setError("Unable to load admin data. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Delete this user? This action cannot be undone.")) return;
    setBusyItemId(userId);

    try {
      await userAPI.delete(userId);
      setUsers((prev) => prev.filter((user) => user.id !== userId));
    } catch (err) {
      console.error("Failed to delete user:", err);
      setError("Unable to delete the user. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteBusiness = async (businessId: string) => {
    if (!window.confirm("Delete this business? This action cannot be undone.")) return;
    setBusyItemId(businessId);

    try {
      await businessAPI.delete(businessId);
      setBusinesses((prev) => prev.filter((business) => (business.id || business._id) !== businessId));
    } catch (err) {
      console.error("Failed to delete business:", err);
      setError("Unable to delete the business. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!window.confirm("Delete this job posting? This action cannot be undone.")) return;
    setBusyItemId(jobId);

    try {
      await jobAPI.delete(jobId);
      setJobs((prev) => prev.filter((job) => (job.id || job._id) !== jobId));
    } catch (err) {
      console.error("Failed to delete job:", err);
      setError("Unable to delete the job posting. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!window.confirm("Delete this service? This action cannot be undone.")) return;
    setBusyItemId(serviceId);

    try {
      await serviceAPI.delete(serviceId);
      setServices((prev) => prev.filter((service) => (service.id || service._id) !== serviceId));
    } catch (err) {
      console.error("Failed to delete service:", err);
      setError("Unable to delete the service. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  const renderUsers = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      {users.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-500">No users found.</p>
        </div>
      ) : (
        users.map((user) => {
          const imagePath = user.profileImage?.path || user.profileImage?.url || user.profileImage || "";
          const profileImageUrl = getImageUrl(imagePath);

          return (
            <Card key={user.id} className="group overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 overflow-hidden rounded-3xl bg-slate-100">
                    {profileImageUrl ? (
                      <img
                        src={profileImageUrl}
                        alt={user.name || "User image"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-blue-600">
                        <User className="h-7 w-7" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-xl font-semibold text-slate-900 truncate">{user.name || "Anonymous User"}</h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant="outline">Registered</Badge>
                      <span className="text-xs text-slate-500">{user.email || "No email"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="break-all">{user.email || "No email"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{user.phone || "No phone"}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays className="h-4 w-4" />
                  Registered user
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busyItemId === user.id}
                  onClick={() => handleDeleteUser(user.id)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {busyItemId === user.id ? "Deleting…" : "Delete"}
                </Button>
              </CardFooter>
            </Card>
          );
        })
      )}
    </div>
  );

  const renderBusinesses = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      {businesses.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-500">No businesses found.</p>
        </div>
      ) : (
        businesses.map((business) => {
          const businessImageUrl = getImageUrl(business.image || business.imageUrl || "");

          return (
            <Card key={business.id || business._id} className="group overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-20 overflow-hidden rounded-3xl bg-slate-100">
                    {businessImageUrl ? (
                      <img
                        src={businessImageUrl}
                        alt={business.businessName || business.fullName || "Business image"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-500">
                        <Building className="h-7 w-7" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">{business.businessName || business.fullName || "Business"}</h2>
                        <p className="text-sm text-slate-500 mt-1">{business.industry || business.businessType || "Business Category"}</p>
                      </div>
                      <Badge variant={business.status === 'approved' ? 'secondary' : 'outline'}>
                        {business.status || 'pending'}
                      </Badge>
                    </div>
                    <p className="text-slate-600 text-sm line-clamp-3 mt-3">{business.description || "No description available."}</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-slate-600">
                  {business.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <span>{business.phone}</span>
                    </div>
                  )}
                  {(business.city || business.state) && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>{[business.city, business.state].filter(Boolean).join(', ')}</span>
                    </div>
                  )}
                  {business.website && (
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-slate-400" />
                      <a href={business.website} target="_blank" rel="noreferrer" className="text-slate-700 hover:text-blue-600 truncate block">{business.website}</a>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
                <span className="text-xs text-slate-500">Added by {business.addedBy || 'unknown'}</span>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busyItemId === (business.id || business._id)}
                  onClick={() => handleDeleteBusiness(business.id || business._id)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {busyItemId === (business.id || business._id) ? "Deleting…" : "Delete"}
                </Button>
              </CardFooter>
            </Card>
          );
        })
      )}
    </div>
  );

  const renderJobs = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      {jobs.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-500">No jobs found.</p>
        </div>
      ) : (
        jobs.map((job) => (
          <Card key={job.id || job._id} className="group overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">{job.title || "Untitled Job"}</h2>
                  <p className="text-sm text-slate-500 mt-1">{job.company || "Unknown company"}</p>
                </div>
                <Badge variant={job.status === 'approved' ? 'secondary' : 'outline'}>
                  {job.status || 'pending'}
                </Badge>
              </div>

              <p className="text-slate-600 text-sm line-clamp-3">{job.description || "No description provided."}</p>
              <div className="space-y-2 text-sm text-slate-600">
                {job.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{job.location}</span>
                  </div>
                )}
                {job.requirements && (
                  <div className="flex items-start gap-2">
                    <ClipboardList className="h-4 w-4 text-slate-400 mt-0.5" />
                    <span>{job.requirements}</span>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
              <span className="text-xs text-slate-500">Posted by {job.addedBy || 'unknown'}</span>
              <Button
                variant="destructive"
                size="sm"
                disabled={busyItemId === (job.id || job._id)}
                onClick={() => handleDeleteJob(job.id || job._id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {busyItemId === (job.id || job._id) ? "Deleting…" : "Delete"}
              </Button>
            </CardFooter>
          </Card>
        ))
      )}
    </div>
  );

  const renderServices = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      {services.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-500">No services found.</p>
        </div>
      ) : (
        services.map((service) => (
          <Card key={service.id || service._id} className="group overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">{service.name || "Service"}</h2>
                  <p className="text-sm text-slate-500 mt-1">{service.category || "Category"}</p>
                </div>
                <Badge variant={service.status === 'approved' ? 'secondary' : 'outline'}>
                  {service.status || 'pending'}
                </Badge>
              </div>

              <p className="text-slate-600 text-sm line-clamp-3">{service.description || "No description provided."}</p>
              <div className="space-y-2 text-sm text-slate-600">
                {service.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{service.address}</span>
                  </div>
                )}
                {service.price && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-slate-400" />
                    <span>{service.price}{service.priceType ? ` / ${service.priceType}` : ''}</span>
                  </div>
                )}
                {service.contactNumber && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{service.contactNumber}</span>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
              <span className="text-xs text-slate-500">Added by {service.addedBy || 'unknown'}</span>
              <Button
                variant="destructive"
                size="sm"
                disabled={busyItemId === (service.id || service._id)}
                onClick={() => handleDeleteService(service.id || service._id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {busyItemId === (service.id || service._id) ? "Deleting…" : "Delete"}
              </Button>
            </CardFooter>
          </Card>
        ))
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <section className="container py-16">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-bold">Manage Users</h1>
            <p className="text-lg text-muted-foreground mt-2">
              Review users and the business, job, and service content they created.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => navigate("/admin/panel")}>Back to Admin Panel</Button>
          </div>
        </div>

        {loading && (
          <div className="rounded-3xl bg-white p-10 shadow-lg ring-1 ring-slate-200">
            <p className="text-slate-600">Loading admin content…</p>
          </div>
        )}

        {error && (
          <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 mb-8">
            <p className="text-rose-700">{error}</p>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900">Manage Sections</h2>
              <p className="text-sm text-slate-500 mt-1">View users, businesses, jobs, and services.</p>
            </div>
            <div className="space-y-3">
              <Button
                variant={selectedSection === 'users' ? 'secondary' : 'outline'}
                className="w-full justify-start text-left"
                onClick={() => setSelectedSection('users')}
              >
                <User className="mr-2 h-4 w-4" />
                All Users
              </Button>
              <Button
                variant={selectedSection === 'businesses' ? 'secondary' : 'outline'}
                className="w-full justify-start text-left"
                onClick={() => setSelectedSection('businesses')}
              >
                <Building className="mr-2 h-4 w-4" />
                All Businesses
              </Button>
              <Button
                variant={selectedSection === 'jobs' ? 'secondary' : 'outline'}
                className="w-full justify-start text-left"
                onClick={() => setSelectedSection('jobs')}
              >
                <Briefcase className="mr-2 h-4 w-4" />
                All Jobs
              </Button>
              <Button
                variant={selectedSection === 'services' ? 'secondary' : 'outline'}
                className="w-full justify-start text-left"
                onClick={() => setSelectedSection('services')}
              >
                <Tag className="mr-2 h-4 w-4" />
                All Services
              </Button>
            </div>
          </aside>

          <main className="space-y-12">
            <div className="mb-6 flex items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                {selectedSection === 'users' ? <User className="h-6 w-6" /> : selectedSection === 'businesses' ? <Building className="h-6 w-6" /> : selectedSection === 'jobs' ? <Briefcase className="h-6 w-6" /> : <Tag className="h-6 w-6" />}
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-900 capitalize">{selectedSection.replace('-', ' ')}</h2>
                <p className="text-slate-500">
                  {selectedSection === 'users' && `Showing ${users.length} registered users.`}
                  {selectedSection === 'businesses' && `Showing ${businesses.length} business listings.`}
                  {selectedSection === 'jobs' && `Showing ${jobs.length} job postings.`}
                  {selectedSection === 'services' && `Showing ${services.length} service listings.`}
                </p>
              </div>
            </div>

            {selectedSection === 'users' && renderUsers()}
            {selectedSection === 'businesses' && renderBusinesses()}
            {selectedSection === 'jobs' && renderJobs()}
            {selectedSection === 'services' && renderServices()}
          </main>
        </div>
      </section>
    </div>
  );
};

export default AdminManageUsers;
