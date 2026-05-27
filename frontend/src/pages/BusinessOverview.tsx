import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { businessAPI, jobAPI, serviceAPI, applicationAPI } from "@/lib/api";
import { getRequirementCount } from "@/lib/utils";
import { Briefcase, ClipboardList, Wrench, Tag, MapPin, Users, Trash2, Edit } from "lucide-react";

const BusinessOverview = () => {
  const getImageUrl = (path?: string) => {
    if (!path) return undefined;
    if (path.startsWith('/uploads')) {
      const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
      return `${base}${path}`;
    }
    return path;
  };

  const [businesses, setBusinesses] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [businessEmail, setBusinessEmail] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'businesses' | 'jobs' | 'services' | 'applications'>('businesses');
  const navigate = useNavigate();

  const categories = [
    { id: 'businesses', label: 'Business', icon: Briefcase },
    { id: 'jobs', label: 'Jobs', icon: ClipboardList },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'applications', label: 'Applications', icon: Users },
  ];

  const [coupons, setCoupons] = useState<any[]>([
    {
      id: "coupon-1",
      title: "Summer Sale 20% Off",
      business: "Sparkle Home Services",
      discount: "20%",
      validUntil: "30 Jun 2026",
      code: "SUMMER20",
      image: "https://images.unsplash.com/photo-1609269585253-05a526f8e052?w=400&h=300&fit=crop",
    },
    {
      id: "coupon-2",
      title: "Startup Boost",
      business: "Digital Growth Studio",
      discount: "15%",
      validUntil: "15 Jul 2026",
      code: "BOOST15",
      image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop",
    },
    {
      id: "coupon-3",
      title: "Legal First Consult",
      business: "LawCare Advisors",
      discount: "10%",
      validUntil: "31 Aug 2026",
      code: "LAW10",
      image: "https://images.unsplash.com/photo-1589829545856-d3d2c2a5a1be?w=400&h=300&fit=crop",
    },
  ]);

  const [editingCoupon, setEditingCoupon] = useState<any>(null);
  const [couponForm, setCouponForm] = useState({ title: "", business: "", discount: "", validUntil: "", code: "", image: "" });

  useEffect(() => {
    const rawEmail = localStorage.getItem("businessEmail");
    const normalizedEmail = rawEmail?.trim().toLowerCase() || "";
    if (!normalizedEmail) {
      setError("Please log in to view your business overview.");
      setLoading(false);
      return;
    }

    setBusinessEmail(normalizedEmail);

    const loadOverview = async () => {
      setLoading(true);
      setError("");

      const [businessResult, jobResult, serviceResult, applicationResult] = await Promise.allSettled([
        businessAPI.getAll({ addedBy: normalizedEmail }),
        jobAPI.getAll({ addedBy: normalizedEmail }),
        serviceAPI.getAll({ addedBy: normalizedEmail }),
        applicationAPI.getAll({ addedBy: normalizedEmail }),
      ]);

      const normalizeAddedBy = (value: any) => String(value || "").trim().toLowerCase();
      const ownedBusinesses = businessResult.status === "fulfilled"
        ? (businessResult.value || []).filter((item: any) => normalizeAddedBy(item.addedBy) === normalizedEmail)
        : [];
      const ownedJobs = jobResult.status === "fulfilled"
        ? (jobResult.value || []).filter((item: any) => normalizeAddedBy(item.addedBy) === normalizedEmail)
        : [];
      const ownedServices = serviceResult.status === "fulfilled"
        ? (serviceResult.value || []).filter((item: any) => normalizeAddedBy(item.addedBy) === normalizedEmail)
        : [];
      const fetchedApplications = applicationResult.status === "fulfilled"
        ? (applicationResult.value || [])
        : [];
      const ownedJobIds = new Set(ownedJobs.map((job: any) => String(job.id || job._id)));
      const ownedApplications = fetchedApplications.filter((app: any) => ownedJobIds.has(String(app.jobId)));

      if (businessResult.status === "fulfilled") {
        setBusinesses(ownedBusinesses);
      } else {
        console.error("Failed to load businesses:", businessResult.reason);
        setBusinesses([]);
      }

      if (jobResult.status === "fulfilled") {
        setJobs(ownedJobs);
      } else {
        console.error("Failed to load jobs:", jobResult.reason);
        setJobs([]);
      }

      if (serviceResult.status === "fulfilled") {
        setServices(ownedServices);
      } else {
        console.error("Failed to load services:", serviceResult.reason);
        setServices([]);
      }

      if (applicationResult.status === "fulfilled") {
        setApplications(ownedApplications);
      } else {
        console.error("Failed to load applications:", applicationResult.reason);
        setApplications([]);
      }

      if (
        businessResult.status === "rejected" &&
        jobResult.status === "rejected" &&
        serviceResult.status === "rejected"
      ) {
        setError("Unable to load your business overview. Please try again.");
      }

      setLoading(false);
    };

    loadOverview();
  }, []);

  const handleDeleteBusiness = async (businessId: string) => {
    const confirmed = window.confirm("Delete this business? This action cannot be undone.");
    if (!confirmed) return;

    try {
      await businessAPI.delete(businessId);
      setBusinesses((prev) => prev.filter((business) => (business.id || business._id) !== businessId));
    } catch (err) {
      console.error("Failed to delete business:", err);
      setError("Unable to delete the business. Please try again.");
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    const confirmed = window.confirm("Delete this job posting? This action cannot be undone.");
    if (!confirmed) return;

    try {
      await jobAPI.delete(jobId);
      setJobs((prev) => prev.filter((job) => (job.id || job._id) !== jobId));
    } catch (err) {
      console.error("Failed to delete job:", err);
      setError("Unable to delete the job posting. Please try again.");
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    const confirmed = window.confirm("Delete this service? This action cannot be undone.");
    if (!confirmed) return;

    try {
      await serviceAPI.delete(serviceId);
      setServices((prev) => prev.filter((service) => (service.id || service._id) !== serviceId));
    } catch (err) {
      console.error("Failed to delete service:", err);
      setError("Unable to delete the service. Please try again.");
    }
  };

  const handleDeleteCoupon = (couponId: string) => {
    const confirmed = window.confirm("Delete this coupon? This action cannot be undone.");
    if (!confirmed) return;
    setCoupons((prev) => prev.filter((coupon) => coupon.id !== couponId));
  };

  const handleEditBusiness = (business: any) => {
    navigate(`/edit-business/${business.id || business._id}`);
  };

  const handleEditJob = (job: any) => {
    navigate(`/edit-job/${job.id || job._id}`);
  };

  const handleEditService = (serviceId: string) => {
    navigate(`/edit-service/${serviceId}`);
  };

  const handleEditCoupon = (couponId: string) => {
    const coupon = coupons.find(c => c.id === couponId);
    if (coupon) {
      setEditingCoupon(coupon);
      setCouponForm({
        title: coupon.title,
        business: coupon.business,
        discount: coupon.discount,
        validUntil: coupon.validUntil,
        code: coupon.code,
        image: coupon.image,
      });
    }
  };

  const handleSaveCoupon = () => {
    if (editingCoupon) {
      setCoupons(prev => prev.map(c =>
        c.id === editingCoupon.id
          ? { ...c, ...couponForm }
          : c
      ));
      setEditingCoupon(null);
      setCouponForm({ title: "", business: "", discount: "", validUntil: "", code: "", image: "" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="container py-16">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-bold">Business Overview</h1>
            <p className="text-lg text-muted-foreground mt-2">
              See your business listings, jobs, services, and coupons in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              ← Back to Dashboard
            </Link>
            <Button variant="secondary" asChild>
              <Link to="/add-job">Post a Job</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link to="/add-service">Add Service</Link>
            </Button>
          </div>
        </div>

        {loading && (
          <div className="rounded-3xl bg-white p-10 shadow-lg ring-1 ring-slate-200">
            <p className="text-slate-600">Loading your overview…</p>
          </div>
        )}

        {error && (
          <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 mb-8">
            <p className="text-rose-700">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-10">
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500">My Businesses</p>
                    <p className="text-4xl font-bold text-slate-900 mt-4">{businesses.length}</p>
                  </div>
                  <Briefcase className="h-10 w-10 text-indigo-600" />
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Jobs Posted</p>
                    <p className="text-4xl font-bold text-slate-900 mt-4">{jobs.length}</p>
                  </div>
                  <ClipboardList className="h-10 w-10 text-emerald-600" />
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Services</p>
                    <p className="text-4xl font-bold text-slate-900 mt-4">{services.length}</p>
                  </div>
                  <Wrench className="h-10 w-10 text-purple-600" />
                </div>
              </div>
              
            </div>

            <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
              <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-sm uppercase tracking-[0.2em] text-slate-500">View</h2>
                <div className="mt-6 space-y-2">
                  {categories.map((category) => {
                    const Icon = category.icon;
                    const isActive = selectedCategory === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setSelectedCategory(category.id as any)}
                        className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 ${isActive ? 'border-indigo-500 bg-indigo-50 text-slate-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                      >
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-medium">{category.label}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>
              <div className="space-y-8">
                <section className={selectedCategory === 'businesses' ? 'rounded-3xl border border-slate-200 bg-white p-6 shadow-sm' : 'hidden'}>
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <div>
                    <h2 className="text-2xl font-bold text-slate-900">Your Businesses</h2>
                    <p className="text-sm text-slate-500 mt-1">All businesses you have added with this account.</p>
                  </div>
                </div>
                {businesses.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
                    No businesses found yet.
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {businesses.map((business) => (
                      <Card key={business.id || business._id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300">
                        <CardContent className="p-0">
                          <div className="relative h-40 overflow-hidden bg-indigo-50">
                            <img
                              src={business.image || business.logo || "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&fit=crop"}
                              alt={business.businessName || "Business"}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="p-6">
                            <div className="mb-3 flex items-center gap-3">
                              <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-600">
                                <Briefcase className="h-5 w-5" />
                              </div>
                              <div>
                                <CardTitle className="text-lg">{business.businessName || "Business"}</CardTitle>
                                <p className="text-sm text-slate-500">{business.industry || business.businessType || "No category"}</p>
                              </div>
                            </div>
                            <p className="text-sm text-slate-600 line-clamp-3 mb-4">{business.description || "No description provided."}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                              {business.city && <span>{business.city}</span>}
                              {business.state && <span>{business.state}</span>}
                              {business.phone && <span>{business.phone}</span>}
                            </div>
                            <div className="mt-4 flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2"
                                onClick={() => handleEditBusiness(business)}
                              >
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleDeleteBusiness(business.id || business._id)}
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </section>

              <section className={selectedCategory === 'jobs' ? 'rounded-3xl border border-slate-200 bg-white p-6 shadow-sm' : 'hidden'}>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Your Job Postings</h2>
                    <p className="text-sm text-slate-500 mt-1">Job vacancies added by your business.</p>
                  </div>
                </div>
                {jobs.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
                    No jobs posted yet.
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {jobs.map((job) => {
                      const requirementCount = getRequirementCount(job.requirements);
                      const requirementsPreview = job.requirements ? String(job.requirements).trim() : "";

                      return (
                        <Card key={job.id || job._id} className="border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300">
                          <CardContent className="p-6">
                            <div className="mb-4 flex items-center gap-3">
                              <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
                                <ClipboardList className="h-5 w-5" />
                              </div>
                              <div>
                                <CardTitle className="text-lg">{job.title || "Job"}</CardTitle>
                                <p className="text-sm text-slate-500">{job.company || "Company"}</p>
                              </div>
                            </div>
                            <p className="text-sm text-slate-600 line-clamp-3 mb-4">{job.description || "No description available."}</p>
                            <div className="space-y-2 text-sm text-slate-500 mb-3">
                              <div className="flex items-center justify-between">
                                <span>{job.location || "Location not set"}</span>
                                <Badge variant={job.status === "approved" ? "secondary" : "outline"}>{job.status || "pending"}</Badge>
                              </div>
                              <div className="flex items-center justify-between">
                              <span className="font-medium">Requirements</span>
                              <span>{requirementCount}</span>
                            </div>
                            {requirementsPreview ? (
                              <p className="text-slate-500 line-clamp-2">{requirementsPreview}</p>
                            ) : null}
                          </div>
                          <div className="mt-4 flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2"
                                onClick={() => handleEditJob(job)}
                              >
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleDeleteJob(job.id || job._id)}
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className={selectedCategory === 'services' ? 'rounded-3xl border border-slate-200 bg-white p-6 shadow-sm' : 'hidden'}>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Your Services</h2>
                    <p className="text-sm text-slate-500 mt-1">Service items associated with your business.</p>
                  </div>
                </div>
                {services.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
                    No services found yet.
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {services.map((service) => (
                      <Card key={service.id || service._id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300">
                        <CardContent className="p-0">
                          {service.image ? (
                            <div className="relative h-44 overflow-hidden bg-purple-50">
                              <img
                                src={service.image}
                                alt={service.name || "Service"}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : null}
                          <div className="p-6">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <CardTitle className="text-lg">{service.name || "Service"}</CardTitle>
                                <p className="text-sm text-slate-500 mt-1 line-clamp-2">{service.description || "No description available."}</p>
                              </div>
                              <Badge variant="secondary" className="whitespace-nowrap">
                                {service.category || "General"}
                              </Badge>
                            </div>

                            <div className="mt-5 space-y-3 text-sm text-slate-600">
                              {service.address ? (
                                <div className="flex items-center justify-between gap-4">
                                  <span className="font-medium text-slate-500">Location</span>
                                  <span className="text-right text-slate-900 line-clamp-2">{service.address}</span>
                                </div>
                              ) : null}
                              {service.contactNumber ? (
                                <div className="flex items-center justify-between gap-4">
                                  <span className="font-medium text-slate-500">Contact</span>
                                  <span className="text-right text-slate-900">{service.contactNumber}</span>
                                </div>
                              ) : null}
                              <div className="flex items-center justify-between gap-4">
                                <span className="font-medium text-slate-500">Price</span>
                                <span className="text-right font-semibold text-slate-900">
                                  {service.price || "N/A"}
                                  {service.priceType ? ` / ${service.priceType}` : ""}
                                </span>
                              </div>
                            </div>

                            <div className="mt-6 flex flex-wrap justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2"
                                onClick={() => handleEditService(service.id || service._id)}
                              >
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleDeleteService(service.id || service._id)}
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </section>
              <section className={selectedCategory === 'applications' ? 'rounded-3xl border border-slate-200 bg-white p-6 shadow-sm' : 'hidden'}>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Applications</h2>
                    <p className="text-sm text-slate-500 mt-1">Applicants for your job postings.</p>
                  </div>
                </div>
                {applications.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
                    No applications yet.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {Object.entries(applications.reduce((acc: any, app: any) => {
                      const key = app.jobTitle || app.jobId || 'Other';
                      acc[key] = acc[key] || [];
                      acc[key].push(app);
                      return acc;
                    }, {})).map(([jobKey, apps]: any) => (
                      <div key={jobKey} className="rounded-2xl border border-slate-200 bg-white p-4">
                        <h3 className="text-lg font-semibold text-slate-900">{jobKey}</h3>
                        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {apps.map((app: any) => {
                            const imgPath = app.profileImage?.path || app.profileImage?.url || '';
                            const imgUrl = getImageUrl(imgPath);
                            return (
                              <Card key={app.id} className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="p-4">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 overflow-hidden rounded-md bg-slate-100">
                                      {imgUrl ? (
                                        <img src={imgUrl} alt={app.name || 'Applicant'} className="h-full w-full object-cover" />
                                      ) : (
                                        <div className="flex h-full w-full items-center justify-center text-slate-500">{app.name?.[0] || 'A'}</div>
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <h4 className="font-medium text-slate-900 truncate">{app.name || 'Applicant'}</h4>
                                        <span className="text-xs text-slate-500">{new Date(app.createdAt).toLocaleDateString()}</span>
                                      </div>
                                      <p className="text-sm text-slate-500">{app.email || 'No email'}</p>
                                      <p className="text-sm text-slate-500">{app.phone || 'No phone'}</p>
                                    </div>
                                  </div>

                                  {app.skills ? (
                                    <p className="mt-3 text-sm text-slate-600 line-clamp-3">Skills: {app.skills}</p>
                                  ) : null}
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
        )}
      </section>
    </div>
  );
};

export default BusinessOverview;
