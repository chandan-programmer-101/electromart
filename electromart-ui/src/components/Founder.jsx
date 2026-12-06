const Team = () => {
  return (
    <section className="py-16 lg:py-24 bg-transparent relative z-10">
      <div className="mx-auto max-w-[1400px] px-4 text-center sm:px-6">
        
        {/* Section Header */}
        <div className="mb-16">
          <div className="mb-4 inline-flex items-center rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold tracking-wide text-[#D97706] sm:text-sm">
            Our Leadership
          </div>
          <h2 className="text-3xl font-bold text-[#041E42] sm:text-4xl">
            Meet Our Team
          </h2>
        </div>

        {/* Team Members Container */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-16 sm:gap-32 lg:gap-48">
          
          {/* Member 1: Jeetu */}
          <div className="flex flex-col items-center group">
            {/* Gradient Border Wrapper */}
            <div className="mb-6 rounded-full p-1 bg-gradient-to-tr from-[#041E42] to-[#FF9F0A] transition-all duration-300 group-hover:-translate-y-2 group-hover:shadow-[0_8px_30px_rgba(255,159,10,0.25)]">
              <div className="h-44 w-44 overflow-hidden rounded-full border-4 border-white bg-slate-100 sm:h-56 sm:w-56">
                <img 
                  src="/product3.png" 
                  alt="Chandan Pandit" 
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
            </div>
            <h3 className="mb-1 text-2xl font-bold text-[#041E42]">
              Chandan Pandit
            </h3>
            {/* Gradient Role Text */}
            <p className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#041E42] to-[#FF9F0A]">
              Founder & Marketing Head
            </p>
          </div>

          {/* Member 2: Nisha */}
          <div className="flex flex-col items-center group">
            {/* Gradient Border Wrapper */}
            <div className="mb-6 rounded-full p-1 bg-gradient-to-tr from-[#FF9F0A] to-[#041E42] transition-all duration-300 group-hover:-translate-y-2 group-hover:shadow-[0_8px_30px_rgba(4,30,66,0.25)]">
              <div className="h-44 w-44 overflow-hidden rounded-full border-4 border-white bg-slate-100 sm:h-56 sm:w-56">
                <img 
                  src="/logo.png" 
                  alt="Nisha Pal" 
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
            </div>
            <h3 className="mb-1 text-2xl font-bold text-[#041E42]">
              Nisha Pal
            </h3>
            {/* Gradient Role Text */}
            <p className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#041E42] to-[#FF9F0A]">
              Founder & Designer
            </p>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Team;