import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Briefcase, Heart, Wrench, Home, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { categoryAPI } from "@/lib/api";

const iconMap: Record<string, any> = {
  restaurants: Briefcase,
  "home services": Wrench,
  "business services": Briefcase,
  healthcare: Heart,
  education: Home,
  "real estate": Home,
  automotive: ShoppingBag,
  shopping: ShoppingBag,
  technology: Briefcase,
};

const CategoriesSection = () => {
  const [categories, setCategories] = useState<Array<{ name: string; businessCount?: number }>>([]);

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
    <section id="categories" className="py-20 bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <span className="text-xs font-semibold tracking-widest text-accent uppercase">Browse Categories</span>
          <h2 className="mt-3 text-3xl font-bold text-foreground md:text-4xl">
            Explore Business Categories
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Find the right business across dozens of industries and services
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-6">
          {categories.length > 0 ? categories.map((cat, i) => (
            <motion.div
              key={cat.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                to={`/category/${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-center gap-3 rounded-2xl border border-border/50 bg-card p-6 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1 block"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 transition-transform duration-300 group-hover:scale-110">
                  {React.createElement(iconMap[cat.name.toLowerCase()] || Briefcase, {
                    className: "h-6 w-6 text-slate-700",
                  })}
                </div>
                <div className="text-center">
                  <div className="text-sm font-semibold text-foreground">{cat.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {cat.businessCount ?? 0} business{cat.businessCount === 1 ? '' : 'es'}
                  </div>
                </div>
              </Link>
            </motion.div>
          )) : (
            <div className="col-span-full rounded-2xl border border-border/50 bg-card p-8 text-center text-muted-foreground">
              No categories are available yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;
