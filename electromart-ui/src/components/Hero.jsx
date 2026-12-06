import { Link } from "react-router-dom";
import {
    ShoppingBag,
    Tag,
    CheckCircle2,
    ShieldCheck,
    RefreshCcw,
    Truck
} from "lucide-react";

const Hero = () => {
    return (
        <section className="relative w-full overflow-hidden bg-[#041E42] pt-12 pb-16 lg:pt-20 lg:pb-24">

            {/* Background Decorative Glows */}
            <div className="absolute right-[-10%] top-1/2 h-[600px] w-[600px] -translate-y-1/2 rounded-full bg-[#FF9F0A]/15 blur-[120px] pointer-events-none lg:w-[800px] lg:h-[800px]"></div>
            <div className="absolute right-[20%] top-[10%] h-[400px] w-[400px] rounded-full bg-amber-500/15 blur-[100px] pointer-events-none"></div>

            {/* Dot Grid Pattern */}
            <div className="absolute right-10 top-20 hidden lg:block pointer-events-none opacity-20">
                <svg width="80" height="160" viewBox="0 0 80 160" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <pattern id="dots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                            <circle fill="#ffffff" cx="2" cy="2" r="2"></circle>
                        </pattern>
                    </defs>
                    <rect x="0" y="0" width="100%" height="100%" fill="url(#dots)"></rect>
                </svg>
            </div>

            <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6">
                <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">

                    {/* =========================
              LEFT COLUMN: CONTENT
          ========================== */}
                    <div className="flex flex-col items-start max-w-2xl">

                        {/* Badge */}
                        <div className="mb-6 inline-flex items-center rounded-full bg-[#FF9F0A] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#041E42] sm:text-sm">
                            Welcome to ElectroMart
                        </div>

                        {/* Headline */}
                        <h1 className="mb-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[64px]">
                            YOUR ONE-STOP <br />
                            <span className="bg-gradient-to-r from-[#FF9F0A] to-[#FBBF24] bg-clip-text text-transparent">
                                ELECTRONICS
                            </span> STORE
                        </h1>

                        {/* Sub-headline */}
                        <p className="mb-8 max-w-xl text-base text-slate-300 sm:text-lg">
                            Everything Electronics, All in One Place. <br />
                            Discover the latest technology at the best prices. <br />
                            Top brands, great deals and fast delivery.
                        </p>

                        {/* Buttons */}
                        <div className="mb-12 flex flex-wrap items-center gap-4">
                            <Link to="/" className="flex items-center gap-2 rounded-lg bg-[#FF9F0A] px-8 py-3.5 text-sm font-semibold text-[#041E42] transition-all hover:bg-[#F59E0B] hover:shadow-lg hover:shadow-amber-500/30">
                                <ShoppingBag size={18} />
                                Shop Now
                            </Link>

                            <Link to="/deals" className="flex items-center gap-2 rounded-lg bg-white/5 px-8 py-3.5 text-sm font-semibold text-white outline outline-1 outline-[#FF9F0A] transition-all hover:bg-[#FF9F0A]/15 hover:shadow-lg hover:shadow-amber-500/20">
                                <Tag size={18} />
                                Explore Deals
                            </Link>
                        </div>

                        {/* Trust Badges */}
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-white/10 pt-8">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 size={18} className="text-[#FF9F0A]" />
                                <span className="text-xs font-medium text-slate-300 sm:text-sm">100% Original Products</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <ShieldCheck size={18} className="text-[#FF9F0A]" />
                                <span className="text-xs font-medium text-slate-300 sm:text-sm">Secure Payments</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <RefreshCcw size={18} className="text-[#FF9F0A]" />
                                <span className="text-xs font-medium text-slate-300 sm:text-sm">Easy Returns</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Truck size={18} className="text-[#FF9F0A]" />
                                <span className="text-xs font-medium text-slate-300 sm:text-sm">Fast Delivery</span>
                            </div>
                        </div>
                    </div>

                    {/* =========================
              RIGHT COLUMN: IMAGE SECTION
          ========================== */}
                    <div className="relative flex items-center justify-center lg:justify-end mt-8 lg:mt-0">

                        {/* Glowing Neon Ring Background */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] max-w-[650px] max-h-[650px] pointer-events-none">
                            <svg viewBox="0 0 100 100" className="w-full h-full animate-[spin_25s_linear_infinite]">
                                <defs>
                                    <linearGradient id="heroRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#0A2E5C" />
                                        <stop offset="50%" stopColor="#FF9F0A" />
                                        <stop offset="100%" stopColor="#FBBF24" />
                                    </linearGradient>
                                </defs>
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="46"
                                    fill="none"
                                    stroke="url(#heroRingGradient)"
                                    strokeWidth="0.8"
                                    className="opacity-80 drop-shadow-[0_0_20px_rgba(255,159,10,0.6)]"
                                />
                            </svg>
                        </div>

                        {/* Product Image Wrapper */}
                        {/* IMPORTANT: Place your transparent PNG containing the laptop, phone, watch, and headphones inside the src below */}
                        <div className="relative z-20 w-full max-w-[500px] lg:max-w-[700px] transform transition-transform duration-700 hover:scale-105">
                            <img
                                src="/product3.png"
                                alt="Latest Electronics Collection including Laptops, Mobile Phones, Smartwatches and Headphones"
                                className="w-full h-auto object-contain drop-shadow-[0_25px_25px_rgba(0,0,0,0.5)]"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;