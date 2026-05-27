import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Utensils, Briefcase, Heart, Wrench, Home, ShoppingBag, Laptop, Palette, Scale, Plane, Scissors, Camera, Music, Dumbbell, Building, Truck, Zap, Coffee, BookOpen, Gamepad2, Shield, Hammer, MoreHorizontal, Factory } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { categoryAPI } from "@/lib/api";

const iconMap: Record<string, any> = {
  restaurants: Utensils,
  "home services": Wrench,
  "business services": Briefcase,
  healthcare: Heart,
  education: Home,
  "real estate": Home,
  automotive: Truck,
  shopping: ShoppingBag,
  "it & software": Laptop,
  "creative arts": Palette,
  legal: Scale,
  travel: Plane,
  "beauty & spa": Scissors,
  photography: Camera,
  "fitness & gym": Dumbbell,
  "hotels & lodging": Building,
  transportation: Truck,
  electronics: Zap,
  "food delivery": Coffee,
  "books & stationery": BookOpen,
  entertainment: Gamepad2,
  "security services": Shield,
  construction: Hammer,
  "event planning": Music,
  technology: Laptop,
  retail: ShoppingBag,
  finance: Briefcase,
  manufacturing: Factory,
  hospitality: Building,
  "professional services": Briefcase,
  other: MoreHorizontal,
};

const Categories = () => {
  const [categories, setCategories] = useState<Array<{ name: string; description?: string; businessCount?: number }>>([]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await categoryAPI.getAll();
        setCategories(data || []);
      } catch (error) {
        console.error("Failed to load categories:", error);
      }
    };

    loadCategories();
    const onUpdate = () => { loadCategories(); };
    window.addEventListener('categoriesUpdated', onUpdate as EventListener);
    return () => {
      window.removeEventListener('categoriesUpdated', onUpdate as EventListener);
    };
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-20 bg-background">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <span className="text-xs font-semibold tracking-widest text-accent uppercase">Browse Categories</span>
            <h1 className="mt-3 text-3xl font-bold text-foreground md:text-4xl">
              Explore Business Categories
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Discover businesses across various categories. Find exactly what you're looking for in our comprehensive directory.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {categories.length > 0 ? categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -5 }}
                className="group"
              >
                <Link
                  to={`/category/${encodeURIComponent(category.name)}`}
                  className="block h-full"
                >
                  <div className="h-full rounded-xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:border-accent/50">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 mb-4 transition-transform group-hover:scale-110">
                      {React.createElement(iconMap[category.name.toLowerCase()] || Briefcase, {
                        className: "h-6 w-6 text-slate-700",
                      })}
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-accent transition-colors">
                      {category.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {(category.businessCount ?? 0)} business{category.businessCount === 1 ? '' : 'es'}
                    </p>
                  </div>
                </Link>
              </motion.div>
            )) : (
              <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                No categories are available yet.
              </div>
            )}
          </motion.div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default Categories;