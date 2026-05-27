import { useState, useEffect, ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { businessAPI, jobAPI, serviceAPI } from "@/lib/api";
import { getRequirementCount } from "@/lib/utils";
import {
  Search,
  MapPin,
  Star,
  Phone,
  Mail,
  Globe,
  Clock,
  TrendingUp,
  Users,
  Building2,
  Home,
  Settings,
  Heart,
  History,
  Filter,
  Grid3X3,
  List,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  ClipboardList,
  XCircle,
  Briefcase,
  Wrench,
  Tag
} from "lucide-react";

const UserDashboard = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [userProfileOpen, setUserProfileOpen] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [isEditProfile, setIsEditProfile] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({ name: '', email: '', phone: '', bio: '' });
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [selectedBusinessContact, setSelectedBusinessContact] = useState<any>(null);
  const [contactEntityType, setContactEntityType] = useState<'business' | 'service' | null>(null);
  const [showPhoneNumber, setShowPhoneNumber] = useState(false);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [selectedJobToApply, setSelectedJobToApply] = useState<any>(null);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [jobApplicationForm, setJobApplicationForm] = useState<{
    profileImage: string;
    profileImageFile: File | null;
    name: string;
    email: string;
    phone: string;
    qualification: string;
    birthDate: string;
    skills: string;
    experience: string;
    currentLocation: string;
  }>( {
    profileImage: "",
    profileImageFile: null,
    name: "",
    email: "",
    phone: "",
    qualification: "",
    birthDate: "",
    skills: "",
    experience: "",
    currentLocation: "",
  });
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const { toast } = useToast();

  const handleOpenContactDialog = (business: any, type: 'business' | 'service') => {
    setSelectedBusinessContact(business);
    setContactEntityType(type);
    setShowPhoneNumber(false);
    setContactDialogOpen(true);
  };

  const getSelectedContactPhone = () => {
    return selectedBusinessContact?.phone || selectedBusinessContact?.contactNumber || '';
  };

  const getSanitizedPhoneForWhatsApp = (phone?: string) => {
    if (!phone) return '';
    return phone.replace(/[^0-9]/g, '');
  };

  const getBusinessWebsiteUrl = (website?: string) => {
    if (!website) return undefined;
    const trimmed = website.trim();
    if (!trimmed) return undefined;
    return /^(https?:\/\/)/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleVisitBusiness = (website?: string) => {
    const url = getBusinessWebsiteUrl(website);
    if (!url) {
      toast({
        title: "Website not available",
        description: "Business owner has not provided a website link.",
        variant: "destructive",
      });
      return;
    }
    window.open(url, "_blank");
  };

  const handleOpenApplyDialog = (job: any) => {
    setSelectedJobToApply(job);
    setApplicationSubmitted(false);
    setJobApplicationForm({
      profileImage: profilePhoto || currentUser?.profileImage || "",
      profileImageFile: null,
      name: currentUser?.name || "",
      email: currentUser?.email || "",
      phone: currentUser?.phone || "",
      qualification: currentUser?.qualification || "",
      birthDate: currentUser?.birthDate || "",
      skills: currentUser?.skills || "",
      experience: currentUser?.experience || "",
      currentLocation: currentUser?.location || "",
    });
    setApplyDialogOpen(true);
  };

  const handleToggleSaveJob = (job: any) => {
    const jobId = job?.id?.toString();
    if (!jobId) return;

    setSavedJobIds((prev) => {
      const isSaved = prev.includes(jobId);
      const next = isSaved ? prev.filter((id) => id !== jobId) : [...prev, jobId];

      toast({
        title: isSaved ? "Removed from saved jobs" : "Job saved",
        description: isSaved ? "This job has been removed from your saved list." : "This job is now saved and visible under Saved Jobs.",
      });

      return next;
    });
  };

  const handleApplicationChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setJobApplicationForm({
      ...jobApplicationForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleApplicationImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setJobApplicationForm(prev => ({ ...prev, profileImageFile: null, profileImage: "" }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setJobApplicationForm(prev => ({
        ...prev,
        profileImage: reader.result as string,
        profileImageFile: file,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitApplication = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedJobToApply) {
      toast({
        title: 'Job selection missing',
        description: 'Please select a job before submitting your application.',
        variant: 'destructive',
      });
      return;
    }

    const formData = new FormData();
    formData.append('jobId', selectedJobToApply.id || selectedJobToApply._id || '');
    formData.append('jobTitle', selectedJobToApply.title || '');
    formData.append('name', jobApplicationForm.name);
    formData.append('email', jobApplicationForm.email);
    formData.append('phone', jobApplicationForm.phone);
    formData.append('qualification', jobApplicationForm.qualification);
    formData.append('birthDate', jobApplicationForm.birthDate);
    formData.append('skills', jobApplicationForm.skills);
    formData.append('experience', jobApplicationForm.experience);
    formData.append('currentLocation', jobApplicationForm.currentLocation);

    if (jobApplicationForm.profileImageFile) {
      formData.append('profileImage', jobApplicationForm.profileImageFile);
    }

    if (currentUser?.id) {
      formData.append('applicantId', currentUser.id);
    }

    try {
      await jobAPI.apply(formData);
      setApplicationSubmitted(true);
      toast({
        title: 'Application sent',
        description: 'Your job application was saved successfully.',
      });
    } catch (error) {
      toast({
        title: 'Submission failed',
        description: 'Unable to save your application. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("userLoggedIn");
    localStorage.removeItem("user");
    navigate("/");
  };

  useEffect(() => {
    if (localStorage.getItem("userLoggedIn") !== "true") {
      navigate("/login-user");
      return;
    }

    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        let profileImageUrl = null;
        if (parsedUser.profileImage && parsedUser.profileImage.filename) {
          profileImageUrl = `http://localhost:4000/api/${parsedUser.profileImage.filename}`;
        } else if (parsedUser.profileImage && typeof parsedUser.profileImage === 'string') {
          profileImageUrl = parsedUser.profileImage;
        }
        setProfilePhoto(profileImageUrl || null);
      } catch {
        setProfilePhoto(null);
      }
    } else {
      setProfilePhoto(null);
    }
  }, [navigate]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const approvedBusinesses = await businessAPI.getAll({ status: 'approved' });
        setBusinesses(approvedBusinesses);
      } catch (error) {
        console.error('Failed to load approved businesses:', error);
        const approvedBusinesses = JSON.parse(localStorage.getItem("approvedBusinesses") || "[]");
        setBusinesses(approvedBusinesses);
      }

      try {
        const approvedServices = await serviceAPI.getAll({ status: 'approved' });
        setServices(approvedServices);
      } catch (error) {
        console.error('Failed to load approved services:', error);
        const fallbackServices = JSON.parse(localStorage.getItem("approvedServices") || "[]");
        setServices(fallbackServices);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const approvedJobs = await jobAPI.getAll({ status: 'approved', search: searchTerm || undefined });
        const formattedJobs = approvedJobs.map((v: any) => ({
          id: v.id,
          title: v.title,
          company: v.company,
          location: v.location,
          requirements: v.requirements || '',
          type: "Full-time",
          salary: v.salary,
          description: v.description,
          posted: v.submittedAt ? new Date(v.submittedAt).toLocaleDateString() : "Recently",
        }));
        setJobs(formattedJobs);
      } catch (error) {
        console.error('Failed to load approved jobs:', error);
        const approvedVacancies = JSON.parse(localStorage.getItem("approvedVacancies") || "[]");
        const formattedJobs = approvedVacancies.map((v: any) => ({
          id: v.id,
          title: v.title,
          company: v.company,
          location: v.location,
          requirements: v.requirements || '',
          type: "Full-time",
          salary: v.salary,
          description: v.description,
          posted: "Recently",
        }));
        setJobs(formattedJobs);
      }
    };

    fetchJobs();
  }, [searchTerm]);

  useEffect(() => {
    const saved = localStorage.getItem("savedJobs");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSavedJobIds(parsed.map((id: any) => id.toString()));
        }
      } catch {
        // Ignore invalid saved jobs data
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("savedJobs", JSON.stringify(savedJobIds));
  }, [savedJobIds]);

  const categories = [
    { id: "all", name: "All Businesses", icon: Building2 },
    { id: "jobs", name: "Jobs", icon: Briefcase },
    { id: "services", name: "Services", icon: Wrench },
  ];

  const filteredBusinesses = businesses.filter(business => {
    const matchesSearch = business.businessName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      business.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      business.industry?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const filteredJobs = jobs.filter(job => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = job.title.toLowerCase().includes(term) ||
      job.company.toLowerCase().includes(term) ||
      job.description.toLowerCase().includes(term) ||
      (job.requirements || '').toLowerCase().includes(term);
    return matchesSearch;
  });

  const filteredServices = services.filter(service => {
    const term = searchTerm.toLowerCase();
    const name = service.name?.toString().toLowerCase() || "";
    const provider = (service.addedBy || service.provider || "").toString().toLowerCase();
    const description = service.description?.toString().toLowerCase() || "";

    return (
      name.includes(term) ||
      provider.includes(term) ||
      description.includes(term)
    );
  });

  const savedJobs = filteredJobs.filter((job) => savedJobIds.includes(job.id?.toString()));
  const savedJobsCount = savedJobIds.length;
  const jobsToDisplay = selectedCategory === 'savedJobs' ? savedJobs : filteredJobs;

  // Derived state for stats
  const totalBusinessesCount = businesses.length;
  const totalJobsCount = jobs.length;
  const totalServicesCount = services.length;
  const categoriesCount = new Set(businesses.map(b => b.industry || b.category).filter(Boolean)).size || 0;
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const newThisWeekCount = businesses.filter(b => b.createdAt && new Date(b.createdAt) >= oneWeekAgo).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                BusinessMatrix
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search businesses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64 bg-slate-50 border-slate-200 focus:border-blue-500"
              />
            </div>

            <Button variant="ghost" size="sm" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditProfile(false);
                  setUserProfileOpen(true);
                }}
                className="p-1"
              >
                <Avatar className="h-10 w-10 border border-slate-200 bg-slate-100">
                  <AvatarImage src={profilePhoto || undefined} alt="User profile" />
                  <AvatarFallback delayMs={600}>
                    <User className="h-4 w-4 text-slate-700" />
                  </AvatarFallback>
                </Avatar>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:sticky top-16 left-0 z-30 w-64 h-[calc(100vh-4rem)] bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out flex flex-col`}>
          <nav className="p-4 space-y-2 flex-1">
            {categories.map((category) => {
              const IconComponent = category.icon;
              return (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setSelectedCategory(category.id)}
                >
                  <IconComponent className="h-4 w-4 mr-3" />
                  {category.name}
                </Button>
              );
            })}
          </nav>
          
          <div className="p-4 border-t border-slate-200 mt-auto">
            <Button 
              variant="ghost" 
              className="w-full justify-start text-slate-700 hover:bg-slate-100 mb-2"
              onClick={() => {
                setEditProfileForm({
                  name: currentUser?.name || '',
                  email: currentUser?.email || '',
                  phone: currentUser?.phone || '',
                  bio: currentUser?.bio || '',
                });
                setIsEditProfile(false);
                setUserProfileOpen(true);
              }}
            >
              <User className="h-4 w-4 mr-3" />
              Profile
            </Button>
            <Button 
              variant="ghost" 
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-3" />
              Logout
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm font-medium">Total Businesses</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{totalBusinessesCount}</p>
                  </div>
                  <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center">
                    <Building2 className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm font-medium">Total Jobs</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{totalJobsCount}</p>
                  </div>
                  <div className="h-10 w-10 rounded-full bg-purple-50 flex items-center justify-center">
                    <Grid3X3 className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm font-medium">Total Services</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{totalServicesCount}</p>
                  </div>
                  <div className="h-10 w-10 rounded-full bg-green-50 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedCategory('savedJobs')}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm font-medium">Saved Jobs</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{savedJobsCount}</p>
                  </div>
                  <div className="h-10 w-10 rounded-full bg-orange-50 flex items-center justify-center">
                    <Heart className="h-5 w-5 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">
                {selectedCategory === "all" ? "All Businesses" :
                  selectedCategory === "jobs" ? "Job Opportunities" :
                    selectedCategory === "savedJobs" ? "Saved Jobs" :
                      "Available Services"}
              </h2>
              <p className="text-slate-600">
                {selectedCategory === "all" ? "Discover amazing businesses in your area" :
                  selectedCategory === "jobs" ? "Find your next career opportunity" :
                    selectedCategory === "savedJobs" ? "Browse the jobs you saved for later" :
                      "Browse professional services and solutions"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative md:hidden">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-40"
                />
              </div>

              {selectedCategory === "all" && (
                <>
                  <Button
                    variant={viewMode === "grid" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>

                  <Button
                    variant={viewMode === "list" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </>
              )}

              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
          </div>

          {/* Content Grid */}
          {selectedCategory === "all" && (
            <>
              <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
                {filteredBusinesses.map((business) => (
                  <Card key={business.id} className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200 overflow-hidden">
                  <div className="relative">
                    <div className="aspect-video bg-slate-100 overflow-hidden">
                      <img
                        src={business.image || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop"}
                        alt={business.businessName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    
                    <Badge className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-slate-800">
                      {business.industry}
                    </Badge>
                  </div>

                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-1">{business.businessName}</CardTitle>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="text-sm font-medium">4.5</span>
                            <span className="text-sm text-slate-500">(New)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                      {business.description}
                    </p>

                    <div className="space-y-1 text-xs text-slate-500 mb-4">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate">{business.address}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3" />
                        <span>{business.phone}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700" onClick={() => handleOpenContactDialog(business, 'business')}>
                        <Mail className="h-3 w-3 mr-1" />
                        Contact
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => handleVisitBusiness(business.website)}>
                        <Globe className="h-3 w-3 mr-1" />
                        Visit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            </>
          )}

          {(selectedCategory === "jobs" || selectedCategory === "savedJobs") && (
            <>
              {jobsToDisplay.length > 0 ? (
                <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {jobsToDisplay.map((job) => {
                  const requirementCount = getRequirementCount(job.requirements);
                  const requirementsPreview = job.requirements ? String(job.requirements).trim() : "";
                  const isSaved = savedJobIds.includes(job.id?.toString());

                  return (
                    <Card key={job.id} className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-1">{job.title}</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{job.company}</Badge>
                            <Badge className={
                              job.type === "Full-time" ? "bg-green-100 text-green-800" :
                                "bg-blue-100 text-blue-800"
                            }>
                              {job.type}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0">
                      <p className="text-sm text-slate-600 mb-4">
                        {job.description}
                      </p>

                      <div className="space-y-2 text-xs text-slate-500 mb-4">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Location:</span>
                          <span>{job.location}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Salary:</span>
                          <span>{job.salary}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Requirements:</span>
                          <span>{requirementsPreview ? (
                          <p className="text-slate-500 line-clamp-2">{requirementsPreview}</p>
                        ) : null}</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Posted:</span>
                          <span>{job.posted}</span>
                        </div>
                      </div>

                        <div className="flex gap-2">
                        <Button size="sm" className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700" onClick={() => handleOpenApplyDialog(job)}>
                          <Mail className="h-3 w-3 mr-1" />
                          Apply
                        </Button>
                        <Button size="sm" variant={isSaved ? "secondary" : "outline"} className="flex-1" onClick={() => handleToggleSaveJob(job)}>
                          <Heart className="h-3 w-3 mr-1" />
                          {isSaved ? "Saved" : "Save"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
              {selectedCategory === "savedJobs" ? "No saved jobs yet. Click Save on a job to add it here." : "No jobs found."}
            </div>
          )}

            <Dialog open={applyDialogOpen} onOpenChange={(open) => {
              setApplyDialogOpen(open);
              if (!open) {
                setSelectedJobToApply(null);
                setApplicationSubmitted(false);
              }
            }}>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{applicationSubmitted ? "Application Sent" : `Apply for ${selectedJobToApply?.title || 'Job'}`}</DialogTitle>
                </DialogHeader>

                {applicationSubmitted ? (
                  <DialogDescription className="space-y-4 text-sm text-slate-600">
                    <div className="flex flex-col items-center gap-3 text-center">
                      {jobApplicationForm.profileImage ? (
                        <img src={jobApplicationForm.profileImage} alt={jobApplicationForm.name} className="h-24 w-24 rounded-full object-cover" />
                      ) : (
                        <div className="h-24 w-24 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                          <span>No image</span>
                        </div>
                      )}
                      <div>
                        <p className="text-lg font-semibold">{jobApplicationForm.name}</p>
                        <p className="text-slate-500">Application submitted successfully.</p>
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <p className="font-semibold">Job:</p>
                      <p>{selectedJobToApply?.title}</p>
                      <p className="mt-3 font-semibold">Applied details:</p>
                      <p>Name: {jobApplicationForm.name}</p>
                      <p>Email: {jobApplicationForm.email}</p>
                      <p>Phone: {jobApplicationForm.phone}</p>
                      <p>Qualification: {jobApplicationForm.qualification}</p>
                      <p>Birth Date: {jobApplicationForm.birthDate}</p>
                      <p>Skills: {jobApplicationForm.skills}</p>
                      <p>Experience: {jobApplicationForm.experience}</p>
                      <p>Current Location: {jobApplicationForm.currentLocation}</p>
                    </div>
                  </DialogDescription>
                ) : (
                  <form onSubmit={handleSubmitApplication} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="job-profile-image" className="block text-sm font-medium text-slate-700 mb-2">Profile image</label>
                        <input
                          id="job-profile-image"
                          type="file"
                          accept="image/*"
                          name="profileImage"
                          onChange={handleApplicationImageChange}
                          className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                        />
                        {jobApplicationForm.profileImage ? (
                          <img
                            src={jobApplicationForm.profileImage}
                            alt={jobApplicationForm.name || "Profile preview"}
                            className="mt-3 h-24 w-24 rounded-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Name</label>
                        <Input
                          name="name"
                          value={jobApplicationForm.name}
                          onChange={handleApplicationChange}
                          placeholder="Full name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                        <Input
                          type="email"
                          name="email"
                          value={jobApplicationForm.email}
                          onChange={handleApplicationChange}
                          placeholder="Email address"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Phone No</label>
                        <Input
                          name="phone"
                          value={jobApplicationForm.phone}
                          onChange={handleApplicationChange}
                          placeholder="Phone number"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Qualification</label>
                        <Input
                          name="qualification"
                          value={jobApplicationForm.qualification}
                          onChange={handleApplicationChange}
                          placeholder="Your qualification"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Birth Date</label>
                        <Input
                          type="date"
                          name="birthDate"
                          value={jobApplicationForm.birthDate}
                          onChange={handleApplicationChange}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Skills</label>
                        <textarea
                          name="skills"
                          value={jobApplicationForm.skills}
                          onChange={handleApplicationChange}
                          className="min-h-[100px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                          placeholder="Your skills"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Experience</label>
                        <textarea
                          name="experience"
                          value={jobApplicationForm.experience}
                          onChange={handleApplicationChange}
                          className="min-h-[100px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                          placeholder="Your past experience"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Current Location / City</label>
                        <Input
                          name="currentLocation"
                          value={jobApplicationForm.currentLocation}
                          onChange={handleApplicationChange}
                          placeholder="Current city"
                        />
                      </div>
                    </div>
                    <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <Button type="button" variant="outline" onClick={() => setApplyDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                        Apply now
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
            </>
          )}

          {selectedCategory === "services" && (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((service) => (
                <Card key={service.id} className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-slate-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-1">{service.name || "Service"}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{service.addedBy || service.provider || "Local Provider"}</Badge>
                          {service.category ? (
                            <Badge className="bg-purple-100 text-purple-800">
                              {service.category}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    <p className="text-sm text-slate-600 mb-4">
                      {service.description || "No description available."}
                    </p>

                    <div className="space-y-2 text-xs text-slate-500 mb-4">
                      {service.price ? (
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Price:</span>
                          <span>{service.priceType ? `${service.price} / ${service.priceType}` : service.price}</span>
                        </div>
                      ) : null}

                      {service.address ? (
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Location:</span>
                          <span>{service.address}</span>
                        </div>
                      ) : null}

                      {service.contactNumber ? (
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Contact:</span>
                          <span>{service.contactNumber}</span>
                        </div>
                      ) : null}

                      {service.rating ? (
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Rating:</span>
                          <div className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                            <span>{service.rating}</span>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700" onClick={() => handleOpenContactDialog(service, 'service')}>
                        <Mail className="h-3 w-3 mr-1" />
                        Contact
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => handleVisitBusiness(service.website)}>
                        <Globe className="h-3 w-3 mr-1" />
                        Learn More
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>

      <Dialog open={contactDialogOpen} onOpenChange={(open) => {
        setContactDialogOpen(open);
        if (!open) {
          setShowPhoneNumber(false);
          setSelectedBusinessContact(null);
          setContactEntityType(null);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Contact {selectedBusinessContact?.businessName || selectedBusinessContact?.name || selectedBusinessContact?.serviceName || 'Business'}</DialogTitle>
          </DialogHeader>
          <DialogDescription className="space-y-3 text-sm text-slate-600">
            {selectedBusinessContact ? (
              <>
                <p>Select one of the actions below to connect with this business/provider.</p>
                {showPhoneNumber ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-lg font-semibold text-slate-900">
                    {getSelectedContactPhone() || 'Phone number not available'}
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Press "Call Now" to display the contact number, or "WhatsApp Chat" to open WhatsApp with a message.
                  </p>
                )}
              </>
            ) : (
              <p>No business selected yet.</p>
            )}
          </DialogDescription>
          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" className="flex-1" onClick={() => setShowPhoneNumber(true)}>
              Call Now
            </Button>
            <Button
              asChild
              className="flex-1"
            >
              <a
                href={getSelectedContactPhone() ?
                  `https://wa.me/${getSanitizedPhoneForWhatsApp(getSelectedContactPhone())}?text=${encodeURIComponent(`Hello, I saw your business ${selectedBusinessContact?.businessName || selectedBusinessContact?.name || selectedBusinessContact?.serviceName} on BusinessMatrix and would like to learn more.`)}`
                  : '#'}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp Chat
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Profile Popup */}
      {userProfileOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] flex flex-col">
            {/* Popup Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 shrink-0">
              <h2 className="text-xl font-semibold text-slate-800">
                {isEditProfile ? "Edit Profile" : "User Profile"}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUserProfileOpen(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            {/* Content Area */}
            <div className="p-6 overflow-y-auto">
              {!isEditProfile ? (
                <>
                  <div className="flex flex-col items-center mb-6">
                    <Avatar className="h-24 w-24 border-4 border-slate-100 shadow-md mb-4">
                      <AvatarImage src={profilePhoto || undefined} alt="User profile" />
                      <AvatarFallback delayMs={600}>
                        <User className="h-10 w-10 text-slate-700" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                      <h3 className="text-2xl font-semibold text-slate-800 mb-1">{currentUser?.name || ''}</h3>
                      <p className="text-slate-600">{currentUser?.email || ''}</p>
                      {currentUser?.phone ? (
                        <p className="text-slate-500 text-sm mt-1">{currentUser.phone}</p>
                      ) : null}
                      <p className="text-slate-600 text-sm mt-4 italic">
                        "{currentUser?.bio || ''}"
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-center gap-3 border-t border-slate-100 pt-6">
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => {
                        setEditProfileForm({
                          name: currentUser?.name || '',
                          email: currentUser?.email || '',
                          phone: currentUser?.phone || '',
                          bio: currentUser?.bio || '',
                        });
                        setIsEditProfile(true);
                      }}
                    >
                      Edit Profile
                    </Button>
                    <Button variant="destructive" className="w-full" onClick={handleLogout}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col items-center mb-4">
                    <Avatar className="h-20 w-20 border-4 border-slate-100 shadow-sm mb-3">
                      <AvatarImage src={profilePhoto || undefined} alt="User profile" />
                      <AvatarFallback>
                        <User className="h-8 w-8 text-slate-700" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        id="profile-upload"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              setProfilePhoto(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <label 
                        htmlFor="profile-upload" 
                        className="cursor-pointer text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Change Profile Photo
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                    <Input 
                      value={editProfileForm.name}
                      onChange={(e) => setEditProfileForm({...editProfileForm, name: e.target.value})}
                      placeholder="Enter your name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <Input 
                      type="email"
                      value={editProfileForm.email}
                      onChange={(e) => setEditProfileForm({...editProfileForm, email: e.target.value})}
                      placeholder="Enter your email"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone No</label>
                    <Input 
                      value={editProfileForm.phone}
                      onChange={(e) => setEditProfileForm({...editProfileForm, phone: e.target.value})}
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
                    <textarea 
                      className="w-full min-h-[100px] rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                      value={editProfileForm.bio}
                      onChange={(e) => setEditProfileForm({...editProfileForm, bio: e.target.value})}
                      placeholder="Tell us about yourself"
                    />
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setIsEditProfile(false)}>Cancel</Button>
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => {
                        const updatedUser = { ...currentUser, ...editProfileForm, profileImage: profilePhoto };
                        setCurrentUser(updatedUser);
                        localStorage.setItem("user", JSON.stringify(updatedUser));
                        setIsEditProfile(false);
                      }}
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
