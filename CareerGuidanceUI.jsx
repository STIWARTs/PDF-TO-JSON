import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, TrendingUp, Award, Briefcase, GraduationCap, DollarSign, Building2, Network } from 'lucide-react';

const CareerGuidanceUI = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareer, setSelectedCareer] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [selectedPersonalityTraits, setSelectedPersonalityTraits] = useState([]);
  const [salaryFilter, setSalaryFilter] = useState([0, 200000]);
  const [expandedSections, setExpandedSections] = useState({});

  // Sample data - replace with your JSON data
  const careerData = [
    {
      id: "agricultural-engineer",
      title: "Agricultural Engineer",
      description: "Professional applying agriculture and engineering principles to develop farming technologies",
      personality_traits: ["You like to build or assemble things", "You like to analyse/interpret information", "You like to lead", "You like to solve problems"],
      qualifications: { degrees: ["B.Tech in Agricultural Engineering", "M.Tech"], entrance_exams: ["JEE Main", "GATE"], duration_years: 4 },
      salary_range: { min: 16000, max: 60000 },
      work: { places: ["Private Offices", "Factory", "On-Field"], environment: "Mix of office and field work" },
      institutes: { government: 8, private: 12, distance_learning: 2 },
      career_progression: ["Trainee", "Assistant", "Senior", "Manager", "Head", "CEO"],
      skills: ["Technical design", "CAD", "Problem-solving"],
      relatedCareers: ["Mechanical Engineer", "Civil Engineer"]
    },
    {
      id: "data-scientist",
      title: "Data Scientist",
      description: "Extract insights from data using analytics and machine learning",
      personality_traits: ["You like to work with numbers", "You like to analyse data", "You like to solve problems", "You like technology"],
      qualifications: { degrees: ["B.Tech Computer Science", "M.Tech Data Science"], entrance_exams: ["JEE", "CAT"], duration_years: 4 },
      salary_range: { min: 50000, max: 150000 },
      work: { places: ["Tech Companies", "Office", "Remote"], environment: "Office-based with remote options" },
      institutes: { government: 6, private: 15, distance_learning: 3 },
      career_progression: ["Junior", "Senior", "Lead", "Manager", "Director"],
      skills: ["Python", "SQL", "ML", "Statistics"],
      relatedCareers: ["ML Engineer", "Business Analyst"]
    },
    {
      id: "civil-engineer",
      title: "Civil Engineer",
      description: "Design and build infrastructure like roads, bridges, and buildings",
      personality_traits: ["You like to build things", "You like to plan", "You like logistics", "You solve problems"],
      qualifications: { degrees: ["B.Tech Civil Engineering", "M.Tech"], entrance_exams: ["JEE", "GATE"], duration_years: 4 },
      salary_range: { min: 25000, max: 80000 },
      work: { places: ["Construction Sites", "Offices", "Design Studios"], environment: "Mix of office and field" },
      institutes: { government: 10, private: 18, distance_learning: 1 },
      career_progression: ["Trainee", "Junior", "Senior", "Project Mgr", "Chief"],
      skills: ["CAD", "Structural Analysis", "Project Mgmt"],
      relatedCareers: ["Architect", "Structural Engineer"]
    }
  ];

  // Filter careers
  const filteredCareers = useMemo(() => {
    return careerData.filter(career => {
      const matchesSearch = career.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           career.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSalary = career.salary_range.max >= salaryFilter[0] && 
                           career.salary_range.min <= salaryFilter[1];
      const matchesTraits = selectedPersonalityTraits.length === 0 ||
                           selectedPersonalityTraits.some(trait => 
                             career.personality_traits.some(ct => ct.toLowerCase().includes(trait.toLowerCase()))
                           );
      return matchesSearch && matchesSalary && matchesTraits;
    });
  }, [searchQuery, salaryFilter, selectedPersonalityTraits]);

  const allTraits = [...new Set(careerData.flatMap(c => c.personality_traits))];

  const toggleSection = (id) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // List View Component
  const ListView = () => (
    <div className="space-y-4">
      {filteredCareers.map(career => (
        <div
          key={career.id}
          onClick={() => setSelectedCareer(career)}
          className="bg-white border border-slate-200 rounded-lg p-5 hover:shadow-md transition-shadow cursor-pointer hover:border-blue-300"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900">{career.title}</h3>
              <p className="text-slate-600 text-sm mt-1">{career.description}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full">
                  <DollarSign size={14} />
                  ₹{(career.salary_range.min / 1000).toFixed(0)}K - ₹{(career.salary_range.max / 1000).toFixed(0)}K
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full">
                  <GraduationCap size={14} />
                  {career.qualifications.duration_years} years
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-full">
                  <Building2 size={14} />
                  {career.institutes.government + career.institutes.private} institutes
                </span>
              </div>
            </div>
            <div className="ml-4 text-blue-500">
              <ChevronDown size={20} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // Comparison Matrix View
  const ComparisonView = () => (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-slate-300">
            <th className="text-left py-3 px-4 font-semibold text-slate-900">Career</th>
            <th className="text-center py-3 px-4 font-semibold text-slate-900">Min Salary</th>
            <th className="text-center py-3 px-4 font-semibold text-slate-900">Max Salary</th>
            <th className="text-center py-3 px-4 font-semibold text-slate-900">Duration</th>
            <th className="text-center py-3 px-4 font-semibold text-slate-900">Institutes</th>
          </tr>
        </thead>
        <tbody>
          {filteredCareers.map(career => (
            <tr key={career.id} className="border-b border-slate-200 hover:bg-slate-50">
              <td className="py-4 px-4 font-medium text-slate-900">{career.title}</td>
              <td className="text-center py-4 px-4 text-slate-600">₹{(career.salary_range.min / 1000).toFixed(0)}K</td>
              <td className="text-center py-4 px-4 text-slate-600">₹{(career.salary_range.max / 1000).toFixed(0)}K</td>
              <td className="text-center py-4 px-4 text-slate-600">{career.qualifications.duration_years} yrs</td>
              <td className="text-center py-4 px-4 text-slate-600">{career.institutes.government + career.institutes.private}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // Career Progression Tree
  const ProgressionView = () => (
    <div className="space-y-6">
      {filteredCareers.map(career => (
        <div key={career.id} className="bg-white border border-slate-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">{career.title}</h3>
          <div className="flex items-center overflow-x-auto gap-2">
            {career.career_progression.map((level, idx) => (
              <React.Fragment key={level}>
                <div className="flex-shrink-0 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium text-center min-w-24">
                  {level}
                </div>
                {idx < career.career_progression.length - 1 && (
                  <div className="flex-shrink-0 text-blue-400">→</div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-gradient-to-br from-slate-50 to-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">Career Guidance Explorer</h1>
        <p className="text-slate-600">Discover careers that match your personality and goals</p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
        {/* Search Box */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search careers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Personality Traits Filter */}
        <div className="mb-6">
          <button
            onClick={() => toggleSection('traits')}
            className="flex items-center gap-2 font-semibold text-slate-900 mb-3 hover:text-blue-600"
          >
            <Award size={18} />
            Personality Traits
            <ChevronDown size={18} style={{ transform: expandedSections.traits ? 'rotate(180deg)' : 'none' }} />
          </button>
          {expandedSections.traits && (
            <div className="flex flex-wrap gap-2">
              {allTraits.map(trait => (
                <button
                  key={trait}
                  onClick={() => setSelectedPersonalityTraits(prev =>
                    prev.includes(trait) ? prev.filter(t => t !== trait) : [...prev, trait]
                  )}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    selectedPersonalityTraits.includes(trait)
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {trait}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Salary Filter */}
        <div>
          <button
            onClick={() => toggleSection('salary')}
            className="flex items-center gap-2 font-semibold text-slate-900 mb-3 hover:text-blue-600"
          >
            <DollarSign size={18} />
            Salary Range: ₹{(salaryFilter[0] / 1000).toFixed(0)}K - ₹{(salaryFilter[1] / 1000).toFixed(0)}K
            <ChevronDown size={18} style={{ transform: expandedSections.salary ? 'rotate(180deg)' : 'none' }} />
          </button>
          {expandedSections.salary && (
            <div className="pt-4 space-y-3">
              <input
                type="range"
                min="0"
                max="200000"
                value={salaryFilter[0]}
                onChange={(e) => setSalaryFilter([Number(e.target.value), salaryFilter[1]])}
                className="w-full"
              />
              <input
                type="range"
                min="0"
                max="200000"
                value={salaryFilter[1]}
                onChange={(e) => setSalaryFilter([salaryFilter[0], Number(e.target.value)])}
                className="w-full"
              />
            </div>
          )}
        </div>
      </div>

      {/* View Mode Toggle */}
      <div className="flex gap-3 mb-6">
        {[
          { mode: 'list', label: 'List View', icon: Briefcase },
          { mode: 'compare', label: 'Compare', icon: Network },
          { mode: 'progression', label: 'Career Path', icon: TrendingUp }
        ].map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              viewMode === mode
                ? 'bg-blue-500 text-white'
                : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-300'
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        {viewMode === 'list' && <ListView />}
        {viewMode === 'compare' && <ComparisonView />}
        {viewMode === 'progression' && <ProgressionView />}
      </div>

      {/* Results Count */}
      <div className="mt-6 text-sm text-slate-600">
        Showing {filteredCareers.length} of {careerData.length} careers
      </div>

      {/* Detail Modal */}
      {selectedCareer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setSelectedCareer(null)}>
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-3xl font-bold text-slate-900">{selectedCareer.title}</h2>
              <button onClick={() => setSelectedCareer(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-6">
              <p className="text-slate-600 text-lg">{selectedCareer.description}</p>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-green-700 font-medium">Salary Range</p>
                  <p className="text-xl font-bold text-green-900">₹{(selectedCareer.salary_range.min / 1000).toFixed(0)}K - {(selectedCareer.salary_range.max / 1000).toFixed(0)}K</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-700 font-medium">Duration</p>
                  <p className="text-xl font-bold text-blue-900">{selectedCareer.qualifications.duration_years} Years</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <p className="text-sm text-purple-700 font-medium">Institutes</p>
                  <p className="text-xl font-bold text-purple-900">{selectedCareer.institutes.government + selectedCareer.institutes.private}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Personality Traits</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCareer.personality_traits.map((trait, idx) => (
                    <span key={idx} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
                      ✓ {trait}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Career Progression</h3>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {selectedCareer.career_progression.map((level, idx) => (
                    <React.Fragment key={level}>
                      <div className="px-3 py-1 bg-blue-100 text-blue-900 rounded-full text-sm font-medium whitespace-nowrap">
                        {level}
                      </div>
                      {idx < selectedCareer.career_progression.length - 1 && <span className="text-blue-400">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCareer.skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Related Careers</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCareer.relatedCareers.map((related, idx) => (
                    <span key={idx} className="px-3 py-1 bg-pink-50 text-pink-700 rounded-full text-sm">
                      {related}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedCareer(null)}
              className="mt-8 w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerGuidanceUI;
