
import { FormEvent, useState, useEffect } from "react";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link, useNavigate, useParams } from "react-router-dom";
import { serviceCategories } from "@/data/categories";
import { serviceAPI } from "@/lib/api";
import { Trash2 } from "lucide-react";

const priceTypes = ["Per Hour", "Per Day", "Per Month", "Fixed Price"];

const AddService = () => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [priceType, setPriceType] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [businessEmail, setBusinessEmail] = useState<string | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const email = localStorage.getItem("businessEmail")?.trim().toLowerCase();
    if (email) {
      setBusinessEmail(email);
      loadServices(email);
    }
  }, []);

  useEffect(() => {
    if (!id) return;

    const loadServiceForEdit = async () => {
      setLoading(true);
      setError("");

      try {
        const service = await serviceAPI.getById(id);
        setName(service.name || "");
        setCategory(service.category || "");
        setDescription(service.description || "");
        setAddress(service.address || "");
        setPrice(service.price || "");
        setPriceType(service.priceType || "");
        setContactNumber(service.contactNumber || "");
      } catch (err: any) {
        setError(err.message || "Failed to load service for editing.");
      } finally {
        setLoading(false);
      }
    };

    loadServiceForEdit();
  }, [id]);

  const loadServices = async (email: string) => {
    try {
      const data = await serviceAPI.getAll({ addedBy: email });
      setServices(data || []);
    } catch (err) {
      console.error("Failed to load services:", err);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const serviceData = {
        name,
        category,
        description,
        address,
        price,
        priceType,
        contactNumber,
        addedBy: businessEmail?.trim().toLowerCase() || "",
      };

      if (isEditing && id) {
        await serviceAPI.update(id, serviceData);
        setSuccess("Service updated successfully!");
        navigate('/dashboard/overview');
        return;
      }

      const response = await serviceAPI.create(serviceData);
      setSuccess("Service added successfully!");
      
      setName("");
      setCategory("");
      setDescription("");
      setAddress("");
      setPrice("");
      setPriceType("");
      setContactNumber("");

      if (businessEmail) {
        await loadServices(businessEmail);
      }
    } catch (err: any) {
      setError(err.message || "Failed to add service");
      console.error("Service submission error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!window.confirm("Are you sure you want to delete this service?")) return;
    
    try {
      await serviceAPI.delete(serviceId);
      setServices(services.filter(s => s.id !== serviceId));
      setSuccess("Service deleted successfully!");
    } catch (err: any) {
      setError(err.message || "Failed to delete service");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="container py-16">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">{isEditing ? "Edit Service" : "Add Service"}</h1>
            <p className="text-lg text-muted-foreground">
              {isEditing ? "Update the service details below." : "Add a new service listing with pricing, category, and contact details."}
            </p>
          </div>
          <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            ← Back to Business Dashboard
          </Link>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {success && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 mb-6">
            <p className="text-green-700">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="rounded-lg bg-card border border-border p-8 shadow-sm space-y-8 mb-12">
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-semibold">Service Information</h2>
              <p className="text-sm text-muted-foreground">Enter the service name, category, and a short description.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="service-name">Service Name</Label>
                <Input
                  id="service-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Example: Mehendi Teaching"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="service-category">Category</Label>
                <Select value={category} onValueChange={(value) => setCategory(value)}>
                  <SelectTrigger id="service-category" className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent side="bottom">
                    {serviceCategories.map((option) => (
                      <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="service-description">Service Description</Label>
              <Textarea
                id="service-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Small explanation about service"
                rows={4}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="service-address">Address</Label>
              <Textarea
                id="service-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter service address or location"
                rows={3}
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-semibold">Pricing Details</h2>
              <p className="text-sm text-muted-foreground">Specify the price and choose the pricing type.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="service-price">Price / Charges</Label>
                <Input
                  id="service-price"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Example: ₹500"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="service-price-type">Price Type</Label>
                <Select value={priceType} onValueChange={(value) => setPriceType(value)}>
                  <SelectTrigger id="service-price-type" className="w-full">
                    <SelectValue placeholder="Select price type" />
                  </SelectTrigger>
                  <SelectContent side="bottom">
                    {priceTypes.map((option) => (
                      <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-semibold">Contact Details</h2>
              <p className="text-sm text-muted-foreground">Provide the phone number customers can use to reach you.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact-number">Contact Number</Label>
              <Input
                id="contact-number"
                type="tel"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="Enter 10 digit number"
                maxLength={10}
                pattern="\d{10}"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="text-sm text-muted-foreground">All fields are required unless otherwise noted.</div>
            <div className="flex gap-3">
              <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Cancel</Link>
              <Button type="submit" disabled={loading}>
                {loading ? (isEditing ? "Updating..." : "Saving...") : (isEditing ? "Update Service" : "Save Service")}
              </Button>
            </div>
          </div>
        </form>

        {services.length > 0 && (
          <div className="rounded-lg bg-card border border-border p-8 shadow-sm">
            <h2 className="text-2xl font-semibold mb-6">Your Services</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold">Service Name</th>
                    <th className="text-left py-3 px-4 font-semibold">Category</th>
                    <th className="text-left py-3 px-4 font-semibold">Price</th>
                    <th className="text-left py-3 px-4 font-semibold">Contact</th>
                    <th className="text-left py-3 px-4 font-semibold">Address</th>
                    <th className="text-center py-3 px-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => {
                    const serviceId = service.id || service._id;
                    return (
                      <tr key={serviceId} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4">{service.name}</td>
                        <td className="py-3 px-4">{service.category}</td>
                        <td className="py-3 px-4">{service.price} ({service.priceType})</td>
                        <td className="py-3 px-4">{service.contactNumber}</td>
                        <td className="py-3 px-4 text-xs text-muted-foreground truncate max-w-xs">{service.address}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleDeleteService(serviceId)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                            title="Delete service"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
};

export default AddService;
