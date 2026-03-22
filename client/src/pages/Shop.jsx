import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { products } from '../data/mockData';
import ProductCard from '../components/ui/ProductCard';
import clsx from 'clsx';

const Shop = () => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const defaultCat = queryParams.get('category') || 'All';
  
  const [filters, setFilters] = useState({
    category: defaultCat,
    priceRange: 10000,
    size: 'All',
    inStockOnly: false,
    minRating: 0
  });

  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    if (queryParams.get('category')) {
      setFilters(prev => ({ ...prev, category: queryParams.get('category') }));
    }
    window.scrollTo(0, 0);
  }, [location.search]);

  const toggleCategory = (cat) => {
    setFilters(prev => ({ ...prev, category: prev.category === cat ? 'All' : cat }));
  };

  const filteredProducts = useMemo(() => {
    let result = products;

    if (filters.category !== 'All') {
      result = result.filter(p => p.category === filters.category);
    }
    
    if (filters.inStockOnly) {
      result = result.filter(p => p.inStock);
    }

    if (filters.minRating > 0) {
      result = result.filter(p => p.rating >= filters.minRating);
    }

    result = result.filter(p => p.price['50ml'] <= filters.priceRange);

    if (filters.size !== 'All') {
      result = result.filter(p => Object.keys(p.price).includes(filters.size));
    }

    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price['50ml'] - b.price['50ml']);
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price['50ml'] - a.price['50ml']);
    } else if (sortBy === 'bestselling') {
      result.sort((a, b) => (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0));
    } else if (sortBy === 'top-rated') {
      result.sort((a, b) => b.rating - a.rating);
    } else {
      // newest
      result.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    }

    return result;
  }, [filters, sortBy]);

  return (
    <div className="bg-black text-cream min-h-screen">
      {/* Page Header */}
      <div className="bg-black-light py-16 px-4 border-b border-white/5 text-center">
        <h1 className="text-4xl md:text-5xl font-heading text-gold mb-4 uppercase tracking-wider">
          {filters.category === 'All' ? 'Complete Collection' : `${filters.category} Collection`}
        </h1>
        <p className="max-w-xl mx-auto text-cream/70 text-sm">
          Discover our full range of masterfully crafted perfumes. Each scent tells a unique story, formulated with the rarest ingredients.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12 flex flex-col md:flex-row gap-8">
        
        {/* Mobile Filter Toggle */}
        <div className="md:hidden flex justify-between items-center bg-black-light p-4 border border-white/10">
          <button onClick={() => setIsFilterOpen(true)} className="flex items-center gap-2 uppercase tracking-widest text-sm font-medium hover:text-gold transition-colors">
            <SlidersHorizontal size={18} /> Filters
          </button>
          <div className="text-sm text-cream/60">{filteredProducts.length} Results</div>
        </div>

        {/* Sidebar Filters */}
        <aside className={clsx(
          "fixed inset-y-0 left-0 z-50 w-80 bg-black-light p-6 border-r border-white/10 transform transition-transform duration-300 overflow-y-auto md:relative md:z-0 md:w-64 md:translate-x-0 md:bg-transparent md:p-0 md:border-r-0",
          isFilterOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="flex justify-between items-center md:hidden mb-8">
            <h2 className="font-heading tracking-widest text-gold text-xl uppercase">Filters</h2>
            <button onClick={() => setIsFilterOpen(false)}><X className="text-cream" /></button>
          </div>

          <div className="space-y-10">
            {/* Categories */}
            <div>
              <h3 className="uppercase tracking-widest text-xs font-semibold mb-4 text-cream/80 border-b border-white/10 pb-2">Category</h3>
              <ul className="space-y-3">
                {['Light/Everyday', 'Heavy/Evening', 'Fresh/Green', 'Rosy/Jasmine'].map(cat => (
                  <li key={cat}>
                    <button 
                      onClick={() => toggleCategory(cat)}
                      className={clsx(
                        "text-sm tracking-wide transition-colors flex items-center gap-2",
                        filters.category === cat ? "text-gold" : "text-cream/60 hover:text-cream"
                      )}
                    >
                      <span className={clsx("w-3 h-3 border rounded-full inline-block", filters.category === cat ? "border-gold bg-gold" : "border-white/20")}></span>
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="uppercase tracking-widest text-xs font-semibold mb-4 text-cream/80 border-b border-white/10 pb-2">Max Price</h3>
              <div className="flex items-center gap-4 text-sm text-cream/60 mb-2">
                <span>₹1000</span>
                <span>₹{filters.priceRange}</span>
              </div>
              <input 
                type="range" 
                min="1000" max="10000" step="500"
                value={filters.priceRange}
                onChange={(e) => setFilters(prev => ({ ...prev, priceRange: parseInt(e.target.value) }))}
                className="w-full accent-gold bg-white/10 h-1 rounded-none appearance-none cursor-pointer"
              />
            </div>

            {/* Size Filter */}
            <div>
              <h3 className="uppercase tracking-widest text-xs font-semibold mb-4 text-cream/80 border-b border-white/10 pb-2">Size</h3>
              <div className="flex flex-wrap gap-2">
                {['All', '30ml', '50ml', '100ml'].map(size => (
                  <button 
                    key={size}
                    onClick={() => setFilters(prev => ({ ...prev, size }))}
                    className={clsx(
                      "px-3 py-1 text-xs border transition-colors uppercase tracking-widest",
                      filters.size === size ? "border-gold text-gold" : "border-white/20 text-cream/60 hover:border-cream/80"
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Ratings & Stock */}
            <div>
              <h3 className="uppercase tracking-widest text-xs font-semibold mb-4 text-cream/80 border-b border-white/10 pb-2">Other</h3>
              <label className="flex items-center gap-3 text-sm text-cream/60 mb-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={filters.inStockOnly}
                  onChange={(e) => setFilters(prev => ({ ...prev, inStockOnly: e.target.checked }))}
                  className="accent-gold w-4 h-4 cursor-pointer"
                />
                In Stock Only
              </label>
              <label className="flex items-center gap-3 text-sm text-cream/60 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={filters.minRating === 4.5}
                  onChange={(e) => setFilters(prev => ({ ...prev, minRating: e.target.checked ? 4.5 : 0 }))}
                  className="accent-gold w-4 h-4 cursor-pointer"
                />
                Highly Rated (4.5+)
              </label>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1">
          {/* Top Bar */}
          <div className="hidden md:flex justify-between items-center mb-8 pb-4 border-b border-white/5">
            <span className="text-sm text-cream/60 tracking-wider">Showing {filteredProducts.length} items</span>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-widest text-cream/50">Sort By</span>
              <div className="relative">
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent border-none text-sm font-medium tracking-wide uppercase focus:ring-0 cursor-pointer text-gold appearance-none pr-6"
                >
                  <option value="newest" className="bg-black text-cream">Newest</option>
                  <option value="bestselling" className="bg-black text-cream">Best Selling</option>
                  <option value="price-low" className="bg-black text-cream">Price: Low to High</option>
                  <option value="price-high" className="bg-black text-cream">Price: High to Low</option>
                  <option value="top-rated" className="bg-black text-cream">Top Rated</option>
                </select>
                <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 text-gold p-0 m-0 pointer-events-none" size={16} />
              </div>
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-12">
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              
              {/* Load More Mock */}
              <div className="mt-16 text-center border-t border-white/5 pt-12">
                <p className="text-cream/50 text-sm mb-6 uppercase tracking-widest">You've viewed {filteredProducts.length} of {filteredProducts.length} products</p>
                <div className="w-64 h-[2px] bg-white/10 mx-auto relative mb-8">
                  <div className="absolute left-0 top-0 h-full bg-gold w-full"></div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-20 px-4">
              <h3 className="text-2xl font-heading text-cream mb-4">No Products Found</h3>
              <p className="text-cream/50 mb-8">Try adjusting your filters to discover more masterfully crafted scents.</p>
              <button 
                onClick={() => setFilters({category: 'All', priceRange: 10000, size: 'All', inStockOnly: false, minRating: 0})}
                className="btn-secondary"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Shop;
