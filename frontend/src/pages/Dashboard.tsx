import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { businessAPI, jobAPI, serviceAPI, applicationAPI } from "@/lib/api";
import {
  Phone,
  Mail,
  Globe,
  MapPin,
  Building2,
  Edit,
  X,
  Upload
} from "lucide-react";

export default function BusinessMatrixDashboard() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobError, setJobError] = useState("");
  const [businessName, setBusinessName] = useState("Business");
  const [profileAvatar, setProfileAvatar] = useState("");
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

  const resolveAvatarUrl = (image: any) => {
    if (!image) return null;
    if (typeof image === 'string') {
      const normalized = image.startsWith('/') ? image.slice(1) : image;
      if (normalized.startsWith('uploads/')) {
        return `${apiBase}/${normalized}`;
      }
      return image;
    }
    if (image.filename) {
      return `${apiBase}/${image.filename}`;
    }
    if (image.path) {
      const normalized = image.path.startsWith('/') ? image.path.slice(1) : image.path;
      return `${apiBase}/${normalized}`;
    }
    return null;
  };

  const [profileData, setProfileData] = useState({
    fullName: "",
    businessEmail: "",
    phone: "",
    website: "",
    description: "",
    address: "",
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isPaidPlan, setIsPaidPlan] = useState(false);
  const [trialExpired, setTrialExpired] = useState(false);
  const [trialExpiryText, setTrialExpiryText] = useState("");

  const pendingJobsCount = jobs.filter((job) => job.status !== "approved").length;
  const approvedJobsCount = jobs.filter((job) => job.status === "approved").length;
  const serviceCount = services.length;
  const businessCount = businesses.length;
  const applicationCount = applications.length;

  const stats = [
    {
      title: 'My Businesses',
      value: businessCount.toString(),
      icon: '🏢',
      bg: 'bg-blue-100',
    },
    {
      title: 'Jobs Posted',
      value: jobs.length.toString(),
      icon: '📝',
      bg: 'bg-indigo-100',
    },
    {
      title: 'Services',
      value: serviceCount.toString(),
      icon: '👜',
      bg: 'bg-purple-100',
    },
    {
      title: 'Applications',
      value: applicationCount.toString(),
      icon: '👥',
      bg: 'bg-sky-100',
    },
  ];

  const menuItems = [
    { label: 'Overview', href: '/dashboard/overview', icon: '🏠' },
    { label: 'Leads', href: '/leads', icon: '📈' },
    { label: 'Profile', action: 'openProfile', icon: '👤' },
    { label: 'Packages', href: '/dashboard/packages', icon: '💼' },
  ];

  const businessActions = [
    { label: 'Add Business', href: '/add-business' },
    { label: 'Add Job', href: '/add-job' },
    { label: 'Add Service', href: '/add-service' },
  ];

  useEffect(() => {
    const loggedIn = localStorage.getItem("businessLoggedIn");
    const rawEmail = localStorage.getItem("businessEmail");
    const email = rawEmail?.trim().toLowerCase();
    const name = localStorage.getItem("businessName");
    const businessUser = localStorage.getItem("businessUser");

    const avatarFromStorage = businessUser 
      ? resolveAvatarUrl(JSON.parse(businessUser).avatar || JSON.parse(businessUser).profileImage)
      : null;

    if (name) {
      setBusinessName(name);
    }
    if (avatarFromStorage) {
      setProfileAvatar(avatarFromStorage);
    }

    if (!loggedIn || loggedIn !== "true") {
      navigate("/business-login");
      return;
    }

    const storedPlan = localStorage.getItem('businessPlan');
    const storedPlanAt = localStorage.getItem('businessPlanSelectedAt');
    const paidPlan = localStorage.getItem('businessPlanPaid') === 'true';
    if (storedPlan) {
      setSelectedPlan(storedPlan);
    }
    setIsPaidPlan(paidPlan);

    if (storedPlan === 'starter' && !paidPlan && storedPlanAt) {
      const selectedAt = parseInt(storedPlanAt, 10);
      if (!Number.isNaN(selectedAt)) {
        const trialLengthMs = 90 * 24 * 60 * 60 * 1000;
        const expiryDate = new Date(selectedAt + trialLengthMs);
        setTrialExpiryText(expiryDate.toLocaleDateString());
        setTrialExpired(Date.now() >= selectedAt + trialLengthMs);
      }
    } else if (paidPlan) {
      setTrialExpired(false);
      setTrialExpiryText('Paid plan active');
    }

    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

    const loadProfileAndJobs = async () => {
      if (!email) {
        setLoadingJobs(false);
        return;
      }

      // Load profile from database
      try {
        const profileResponse = await fetch(`${apiBase}/business-profile/${email}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          setProfileData({
            fullName: profileData.fullName || name || "",
            businessEmail: profileData.businessEmail || email || "",
            phone: profileData.phone || "",
            website: profileData.website || "",
            description: profileData.description || "",
            address: profileData.address || "",
          });
        } else {
          // If profile not found, use defaults with email
          setProfileData({
            fullName: name || "",
            businessEmail: email || "",
            phone: "",
            website: "",
            description: "",
            address: "",
          });
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
        setProfileData({
          fullName: name || "",
          businessEmail: email || "",
          phone: "",
          website: "",
          description: "",
          address: "",
        });
      }

      // Load business owner resources
      try {
        const [jobData, serviceData, businessData, applicationData] = await Promise.all([
          jobAPI.getAll({ addedBy: email }),
          serviceAPI.getAll({ addedBy: email }),
          businessAPI.getAll({ addedBy: email }),
          applicationAPI.getAll({ addedBy: email }),
        ]);

        const normalizeAddedBy = (value: any) => String(value || "").trim().toLowerCase();
        const ownedBusinesses = (businessData || []).filter((item: any) => normalizeAddedBy(item.addedBy) === email);
        const ownedJobs = (jobData || []).filter((item: any) => normalizeAddedBy(item.addedBy) === email);
        const ownedServices = (serviceData || []).filter((item: any) => normalizeAddedBy(item.addedBy) === email);
        const fetchedApplications = applicationData || [];
        const ownedJobIds = new Set(ownedJobs.map((job: any) => String(job.id || job._id)));
        const ownedApplications = fetchedApplications.filter((app: any) => ownedJobIds.has(String(app.jobId)));

        setJobs(ownedJobs);
        setServices(ownedServices);
        setBusinesses(ownedBusinesses);
        setApplications(ownedApplications);
      } catch (error) {
        console.error("Failed to load business dashboard data:", error);
        setJobError("Unable to load dashboard data right now.");
      } finally {
        setLoadingJobs(false);
      }
    };

    loadProfileAndJobs();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("businessToken");
    localStorage.removeItem("businessUser");
    localStorage.removeItem("businessLoggedIn");
    localStorage.removeItem("businessEmail");
    localStorage.removeItem("businessName");
    navigate("/business-login");
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] flex font-sans">
      {/* Sidebar */}
      <aside className="w-[260px] bg-white border-r border-gray-200 flex flex-col justify-between">
        <div>
          {/* Logo */}
          <div className="h-20 flex items-center px-6 border-b border-gray-100">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white text-lg font-bold shadow-md">
              B
            </div>
            <h1 className="ml-3 text-2xl font-bold text-indigo-600">
              BusinessMatrix
            </h1>
          </div>

          {/* Main Menu */}
          <div className="px-4 py-6">
            <nav className="space-y-2">
              {menuItems.map((item, index) => (
                item.action === 'openProfile' ? (
                  <button
                    key={index}
                    onClick={() => setProfileModalOpen(true)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span className="text-lg">{item.icon}</span>
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={index}
                    to={item.href}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span className="text-lg">{item.icon}</span>
                    {item.label}
                  </Link>
                )
              ))}
            </nav>

            {/* Business Actions */}
            <div className="mt-10">
              <h2 className="text-xs uppercase tracking-widest text-gray-400 font-semibold px-3 mb-4">
                Business Actions
              </h2>

              <div className="space-y-2">
                {businessActions.map((action, index) => (
                  <Link
                    key={index}
                    to={action.href}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span className="text-lg">
                      {action.label === 'Add Business' && '🏢'}
                      {action.label === 'Add Job' && '➕'}
                      {action.label === 'Add Service' && '👜'}
                    </span>
                    {action.label}
                  </Link>
                ))}
                <div className="pt-3">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 font-semibold transition-all duration-200"
                  >
                    ↩ Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Top Navbar */}
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
            <p className="text-sm text-gray-500 mt-1">
              Welcome back to your business dashboard
            </p>
          </div>

          <div className="flex items-center gap-5">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="w-[280px] bg-[#f5f7fb] border border-gray-200 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
            </div>

            {/* Removed Add Business button and notification icon per request */}

            {/* Profile */}
            <button
              onClick={() => setProfileModalOpen(true)}
              className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md hover:shadow-lg transition-shadow"
              aria-label="View profile"
            >
              {profileAvatar ? (
                <img src={profileAvatar} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span>{businessName.charAt(0).toUpperCase()}</span>
              )}
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-8 space-y-8 overflow-auto">
          {trialExpired && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-900 shadow-sm">
              <h3 className="text-lg font-semibold">Your free plan has ended.</h3>
              <p className="mt-2 text-sm text-amber-900/90">
                Your Starter plan trial expired on {trialExpiryText}. Please choose a paid plan to continue using your dashboard features.
              </p>
              <button
                onClick={() => navigate('/dashboard/packages')}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition"
              >
                Choose a plan
              </button>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {stats.map((card, index) => (
              <div
                key={index}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-gray-500 text-sm font-medium">
                      {card.title}
                    </h3>
                    <p className="text-5xl font-bold mt-4 text-gray-800">
                      {card.value}
                    </p>
                  </div>

                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${card.bg}`}
                  >
                    {card.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Section */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Recent Vacancies */}


            {/* Business Overview removed per request */}
          </div>

          {/* Additional Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">
                Revenue Analytics
              </h4>

              <div className="h-40 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl text-gray-400">
                Analytics Chart Here
              </div>
            </div>

            {/* New Applications removed per request */}

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">
                Quick Review
              </h4>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                    {profileAvatar ? (
                      <img src={profileAvatar} alt="Business logo" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-500 font-bold">
                        {(profileData.fullName || businessName).charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Business</p>
                    <p className="text-lg font-semibold text-slate-900">{profileData.fullName || businessName}</p>
                  </div>
                </div>

                <div className="grid gap-3 text-sm text-slate-700">
                  <div>
                    <p className="font-semibold text-slate-900">Email</p>
                    <p>{profileData.businessEmail || 'Not available'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Phone</p>
                    <p>{profileData.phone || 'Not available'}</p>
                  </div>
                  {profileData.website && (
                    <div>
                      <p className="font-semibold text-slate-900">Website</p>
                      <p>{profileData.website}</p>
                    </div>
                  )}
                  {profileData.address && (
                    <div>
                      <p className="font-semibold text-slate-900">Address</p>
                      <p>{profileData.address}</p>
                    </div>
                  )}
                  {profileData.description && (
                    <div>
                      <p className="font-semibold text-slate-900">Description</p>
                      <p className="line-clamp-3 text-slate-600">{profileData.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            {!isEditMode ? (
              <>
                {/* Profile Info Card */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-slate-800">Business Profile</h2>
                    <button
                      onClick={() => setProfileModalOpen(false)}
                      aria-label="Close profile modal"
                      className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                    >
                      <X className="h-5 w-5 text-slate-500" />
                    </button>
                  </div>

                  <div className="flex flex-col items-center gap-6 text-center">
                    <div className="w-28 h-28 rounded-full overflow-hidden bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center border-4 border-slate-100 shadow-xl">
                      {profileAvatar ? (
                        <img src={profileAvatar} alt="Business owner profile" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl font-bold text-white">
                          {(profileData.fullName || businessName).charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-semibold text-slate-800">
                        {profileData.fullName || businessName}
                      </h3>
                      <p className="text-sm text-slate-500">{profileData.businessEmail}</p>
                      {profileData.phone && (
                        <p className="text-sm text-slate-500">{profileData.phone}</p>
                      )}
                    </div>

                    {profileData.description && (
                      <div className="max-w-md px-4">
                        <p className="text-sm text-slate-600">{profileData.description}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row justify-center items-center gap-3 mt-6">
                    <Button
                      onClick={() => setIsEditMode(true)}
                      className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleLogout}
                      className="border-red-500 text-red-600 hover:bg-red-50"
                    >
                      Logout
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Edit Form */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-slate-800">Edit Business Profile</h2>
                    <button
                      onClick={() => setProfileModalOpen(false)}
                      className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                      aria-label="Close"
                    >
                      <X className="h-5 w-5 text-slate-500" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Full Name
                      </label>
                      <Input
                        value={profileData.fullName}
                        onChange={(e) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
                        placeholder="Enter full name"
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Email
                      </label>
                      <Input
                        type="email"
                        value={profileData.businessEmail}
                        onChange={(e) => setProfileData(prev => ({ ...prev, businessEmail: e.target.value }))}
                        placeholder="Enter email"
                      />
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Phone
                      </label>
                      <Input
                        value={profileData.phone}
                        onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="Enter phone number"
                      />
                    </div>

                    {/* Avatar Upload */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Business Logo
                      </label>
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                          {profileAvatar ? (
                            <img src={profileAvatar} alt="Business logo" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-lg font-bold text-white">
                              {(profileData.fullName || businessName).charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          aria-label="Upload business logo"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                setProfileAvatar(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-6">
                    <Button
                      variant="outline"
                      onClick={() => setIsEditMode(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={async () => {
                        try {
                          const email = localStorage.getItem("businessEmail");
                          if (!email) {
                            console.error("No business email found");
                            return;
                          }

                          const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
                          const response = await fetch(`${apiBase}/business-profile/${email}`, {
                            method: 'PUT',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              fullName: profileData.fullName,
                              businessEmail: profileData.businessEmail,
                              phone: profileData.phone,
                            }),
                          });

                          if (!response.ok) {
                            const error = await response.json();
                            console.error('Failed to save profile:', error);
                            return;
                          }

                          const updatedProfile = await response.json();
                          const normalizedEmail = updatedProfile.businessEmail?.trim().toLowerCase() || "";
                          setProfileData({
                            fullName: updatedProfile.fullName,
                            businessEmail: normalizedEmail,
                            phone: updatedProfile.phone,
                            website: updatedProfile.website,
                            description: updatedProfile.description,
                            address: updatedProfile.address,
                          });

                          setBusinessName(updatedProfile.fullName);
                          localStorage.setItem('businessEmail', normalizedEmail);
                          localStorage.setItem('businessName', updatedProfile.fullName);
                          const storedBusinessUser = localStorage.getItem('businessUser');
                          if (storedBusinessUser) {
                            try {
                              const parsedUser = JSON.parse(storedBusinessUser);
                              parsedUser.businessEmail = updatedProfile.businessEmail;
                              parsedUser.businessName = updatedProfile.fullName;
                              parsedUser.fullName = updatedProfile.fullName;
                              localStorage.setItem('businessUser', JSON.stringify(parsedUser));
                            } catch (parseError) {
                              console.warn('Unable to persist updated business user locally', parseError);
                            }
                          }

                          setIsEditMode(false);
                          setProfileModalOpen(false);
                        } catch (error) {
                          console.error('Error saving profile:', error);
                        }
                      }}
                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
