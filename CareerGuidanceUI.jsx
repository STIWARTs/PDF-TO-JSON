import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, TrendingUp, Award, Briefcase, GraduationCap, DollarSign, Building2, Network, X } from 'lucide-react';
import careerDataRaw from './careers_data.json';

const CareerGuidanceUI = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareer, setSelectedCareer] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [selectedPersonalityTraits, setSelectedPersonalityTraits] = useState([]);
  const [salaryFilter, setSalaryFilter] = useState([0, 300000]);
  const [expandedSections, setExpandedSections] = useState({});

  const careerData = careerDataRaw.careers || [];

  const filteredCareers = useMemo(() => {
    return careerData.filter(career => {
      const matchesSearch = career.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           career.description?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const minSalary = career.salary_range?.min || 0;
      const maxSalary = career.salary_range?.max || 9999999;
      
      const matchesSalary = maxSalary >= salaryFilter[0] && minSalary <= salaryFilter[1];
      
      const matchesTraits = selectedPersonalityTraits.length === 0 ||
                           selectedPersonalityTraits.some(trait => 
                             career.personality_traits?.some(ct => ct.toLowerCase().includes(trait.toLowerCase()))
                           );
      
      return matchesSearch && matchesSalary && matchesTraits;
    });
  }, [searchQuery, salaryFilter, selectedPersonalityTraits, careerData]);

  const allTraits = [...new Set(careerData.flatMap(c => c.personality_traits || []))].filter(Boolean);

  const toggleSection = (id) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const ListView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {filteredCareers.map(career => (
        <div
          key={career.id || career.title}
          onClick={() => setSelectedCareer(career)}
          className="glass-card rounded-2xl p-6 cursor-pointer group"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-accent transition-colors">
                {career.title}
              </h3>
              <p className="text-slate-400 text-sm line-clamp-3 mb-6">
                {career.description}
              </p>
              <div className="flex flex-wrap gap-3">
                {career.salary_range?.min && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 text-green-400 text-xs font-semibold rounded-full border border-green-500/20">
                    <DollarSign size={14} />
                    ₹{(career.salary_range.min / 1000).toFixed(0)}K+
                  </span>
                )}
                {career.education?.degrees && career.education.degrees.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent/10 text-accent text-xs font-semibold rounded-full border border-accent/20">
                    <GraduationCap size={14} />
                    {career.education.degrees.length} Degrees
                  </span>
                )}
                {career.institutes && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary text-xs font-semibold rounded-full border border-secondary/20">
                    <Building2 size={14} />
                    {(career.institutes.government?.length || 0) + (career.institutes.private?.length || 0)} Institutes
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const ComparisonView = () => (
    <div className="overflow-x-auto glass-panel rounded-2xl">
      <table className="w-full text-sm text-left">
        <thead className="bg-white/5 text-slate-300 uppercase font-semibold text-xs tracking-wider">
          <tr>
            <th className="py-4 px-6 rounded-tl-2xl">Career</th>
            <th className="py-4 px-6 text-center">Min Salary</th>
            <th className="py-4 px-6 text-center">Max Salary</th>
            <th className="py-4 px-6 text-center">Education</th>
            <th className="py-4 px-6 text-center rounded-tr-2xl">Institutes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {filteredCareers.map(career => (
            <tr key={career.id || career.title} className="hover:bg-white/5 transition-colors">
              <td className="py-4 px-6 font-medium text-white">{career.title}</td>
              <td className="py-4 px-6 text-center text-slate-400">
                {career.salary_range?.min ? `₹${(career.salary_range.min / 1000).toFixed(0)}K` : '-'}
              </td>
              <td className="py-4 px-6 text-center text-slate-400">
                {career.salary_range?.max ? `₹${(career.salary_range.max / 1000).toFixed(0)}K` : '-'}
              </td>
              <td className="py-4 px-6 text-center text-slate-400">
                {career.education?.degrees ? career.education.degrees[0] : '-'}
              </td>
              <td className="py-4 px-6 text-center text-slate-400">
                {(career.institutes?.government?.length || 0) + (career.institutes?.private?.length || 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const ProgressionView = () => (
    <div className="space-y-6">
      {filteredCareers.map(career => (
        <div key={career.id || career.title} className="glass-panel rounded-2xl p-6">
          <h3 className="text-xl font-bold text-white mb-6">{career.title}</h3>
          <div className="flex flex-wrap items-center gap-3">
            {career.career_progression && career.career_progression.length > 0 ? (
              career.career_progression.map((level, idx) => (
                <React.Fragment key={idx}>
                  <div className="bg-gradient-to-r from-accent/20 to-accent/5 border border-accent/20 text-accent px-4 py-2 rounded-xl text-sm font-semibold shadow-lg backdrop-blur-md">
                    {level}
                  </div>
                  {idx < career.career_progression.length - 1 && (
                    <div className="text-slate-500 flex-shrink-0">
                      <TrendingUp size={20} className="rotate-90 md:rotate-0" />
                    </div>
                  )}
                </React.Fragment>
              ))
            ) : (
              <span className="text-slate-500 italic">No progression data available</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen p-6 md:p-12 relative overflow-hidden">
      {/* Decorative background gradients */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-accent/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/20 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-7xl mx-auto relative z-10">
        <header className="mb-12 text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4 text-gradient">
            Career Guidance Explorer
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Discover paths tailored to your personality, explore salary trends, and build your future.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Filters */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <Search size={20} className="text-accent" /> Filters
              </h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Search</label>
                  <input
                    type="text"
                    placeholder="Search careers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div>
                  <button
                    onClick={() => toggleSection('traits')}
                    className="flex items-center justify-between w-full text-left font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Award size={18} className="text-secondary" /> Personality
                    </span>
                    <ChevronDown size={18} className={`transition-transform duration-300 ${expandedSections.traits ? 'rotate-180' : ''}`} />
                  </button>
                  {expandedSections.traits && (
                    <div className="mt-4 flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                      {allTraits.map((trait, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedPersonalityTraits(prev =>
                            prev.includes(trait) ? prev.filter(t => t !== trait) : [...prev, trait]
                          )}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 border ${
                            selectedPersonalityTraits.includes(trait)
                              ? 'bg-secondary text-white border-secondary shadow-[0_0_15px_rgba(139,92,246,0.4)]'
                              : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {trait}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    onClick={() => toggleSection('salary')}
                    className="flex items-center justify-between w-full text-left font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <DollarSign size={18} className="text-green-400" /> Salary Range
                    </span>
                    <ChevronDown size={18} className={`transition-transform duration-300 ${expandedSections.salary ? 'rotate-180' : ''}`} />
                  </button>
                  {expandedSections.salary && (
                    <div className="mt-6 space-y-6">
                      <div className="flex justify-between text-xs font-semibold text-slate-400">
                        <span>₹{(salaryFilter[0] / 1000).toFixed(0)}K</span>
                        <span>₹{(salaryFilter[1] / 1000).toFixed(0)}K</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="300000"
                        step="5000"
                        value={salaryFilter[0]}
                        onChange={(e) => setSalaryFilter([Number(e.target.value), Math.max(Number(e.target.value), salaryFilter[1])])}
                        className="w-full accent-green-400"
                      />
                      <input
                        type="range"
                        min="0"
                        max="300000"
                        step="5000"
                        value={salaryFilter[1]}
                        onChange={(e) => setSalaryFilter([Math.min(Number(e.target.value), salaryFilter[0]), Number(e.target.value)])}
                        className="w-full accent-green-400"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            <div className="flex items-center justify-between glass-panel rounded-2xl p-2 px-4">
              <div className="text-sm font-semibold text-slate-400">
                <span className="text-white">{filteredCareers.length}</span> Results
              </div>
              <div className="flex gap-2">
                {[
                  { mode: 'list', icon: Briefcase, tooltip: 'Grid View' },
                  { mode: 'compare', icon: Network, tooltip: 'Table View' },
                  { mode: 'progression', icon: TrendingUp, tooltip: 'Pathways View' }
                ].map(({ mode, icon: Icon, tooltip }) => (
                  <button
                    key={mode}
                    title={tooltip}
                    onClick={() => setViewMode(mode)}
                    className={`p-2.5 rounded-xl transition-all duration-300 ${
                      viewMode === mode
                        ? 'bg-accent text-white shadow-[0_0_20px_rgba(14,165,233,0.4)]'
                        : 'text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            </div>

            {viewMode === 'list' && <ListView />}
            {viewMode === 'compare' && <ComparisonView />}
            {viewMode === 'progression' && <ProgressionView />}
          </div>
        </div>

        {/* Detail Modal */}
        {selectedCareer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-md bg-[#0b0f19]/80 transition-opacity" onClick={() => setSelectedCareer(null)}>
            <div className="glass-panel rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl border border-white/20 p-8 md:p-10" onClick={(e) => e.stopPropagation()}>
              
              <div className="flex justify-between items-start mb-8 border-b border-white/10 pb-6">
                <div>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-3">
                    {selectedCareer.title}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                     {selectedCareer.salary_range?.min && (
                        <span className="px-3 py-1 bg-green-500/20 text-green-400 text-sm font-semibold rounded-full border border-green-500/30">
                           ₹{(selectedCareer.salary_range.min / 1000).toFixed(0)}K - ₹{(selectedCareer.salary_range.max / 1000).toFixed(0)}K
                        </span>
                     )}
                  </div>
                </div>
                <button onClick={() => setSelectedCareer(null)} className="p-2 bg-white/5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-10">
                <section>
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Briefcase className="text-accent"/> About the Role</h3>
                  <p className="text-slate-300 leading-relaxed text-lg">{selectedCareer.description}</p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <section className="bg-white/5 rounded-2xl p-6 border border-white/5">
                     <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Award className="text-secondary"/> Personality Fit</h3>
                     <ul className="space-y-2">
                       {selectedCareer.personality_traits?.map((trait, idx) => (
                         <li key={idx} className="flex items-start gap-2 text-slate-300">
                           <span className="text-secondary font-bold mt-0.5">✓</span>
                           {trait}
                         </li>
                       ))}
                     </ul>
                   </section>

                   <section className="bg-white/5 rounded-2xl p-6 border border-white/5">
                     <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><GraduationCap className="text-accent"/> Education Pathway</h3>
                     <ul className="space-y-3">
                        {selectedCareer.education?.pathways?.map((path, idx) => (
                          <li key={idx} className="flex gap-3 text-slate-300 items-start">
                             <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold shrink-0">{idx + 1}</div>
                             <span className="leading-snug">{path}</span>
                          </li>
                        ))}
                     </ul>
                     
                     {selectedCareer.education?.entrance_exams?.length > 0 && (
                        <div className="mt-4">
                           <h4 className="text-sm font-semibold text-slate-400 mb-2">Key Entrance Exams:</h4>
                           <div className="flex flex-wrap gap-2">
                              {selectedCareer.education.entrance_exams.map((exam, idx) => (
                                 <span key={idx} className="px-2.5 py-1 bg-white/10 text-white text-xs font-medium rounded-md">{exam}</span>
                              ))}
                           </div>
                        </div>
                     )}
                   </section>
                </div>

                <section>
                  <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><TrendingUp className="text-green-400"/> Career Trajectory</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedCareer.career_progression?.map((level, idx) => (
                      <React.Fragment key={idx}>
                        <div className="px-5 py-3 bg-gradient-to-r from-white/5 to-white/10 border border-white/10 text-white rounded-xl text-sm font-semibold shadow-lg">
                          {level}
                        </div>
                        {idx < selectedCareer.career_progression.length - 1 && (
                          <div className="text-accent"><TrendingUp size={20} className="rotate-90 md:rotate-0" /></div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </section>

                <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div>
                      <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Building2 className="text-purple-400"/> Work Environment</h3>
                      <p className="text-slate-300 mb-4">{selectedCareer.work_environment?.description}</p>
                      <div className="flex flex-wrap gap-2">
                         {selectedCareer.work_environment?.places?.map((place, idx) => (
                            <span key={idx} className="px-3 py-1.5 bg-purple-500/10 text-purple-300 text-xs font-medium border border-purple-500/20 rounded-full">{place}</span>
                         ))}
                      </div>
                   </div>
                   
                   {selectedCareer.scholarships?.length > 0 && (
                      <div>
                         <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Award className="text-yellow-400"/> Scholarships</h3>
                         <ul className="space-y-2 list-disc list-inside text-slate-300 text-sm">
                            {selectedCareer.scholarships.map((schol, idx) => (
                               <li key={idx} className="truncate">{schol}</li>
                            ))}
                         </ul>
                      </div>
                   )}
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CareerGuidanceUI;
