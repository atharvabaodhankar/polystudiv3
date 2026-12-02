import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import atharvaImg from '../assets/Atharva.jpg';
import { FaGithub, FaInstagram, FaEnvelope, FaPaperPlane, FaTrophy, FaUsers, FaStar, FaRocket, FaArrowRight, FaGitAlt, FaLinux, FaReact, FaCloud, FaDocker, FaBrain, FaCode, FaLink, FaTimes, FaSearch } from 'react-icons/fa';
import { supabase } from '../supabaseClient';
import { gsap } from 'gsap';

const ContributorBadge = ({ tier, size = 'md' }) => {
  const badgeImages = {
    contributor: '/contributor_badge.png',
    bronze: '/bronze_badge.png',
    silver: '/silver_badge.png',
    gold: '/gold_badge.png',
    master: '/master_badge.png'
  };

  const imageSrc = badgeImages[tier] || badgeImages.contributor;

  return (
    <div className="relative flex items-center justify-center rounded-full overflow-hidden transition-all duration-300"
      style={{ 
        width: size === 'sm' ? '26px' : '54px',
        height: size === 'sm' ? '26px' : '54px'
      }}
    >
      <img 
        src={imageSrc} 
        alt={`${tier} Badge`} 
        className="w-full h-full object-cover rounded-full"
      />
    </div>
  );
};

const Home = ({ navLogoRef }) => {
  if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }
  const location = useLocation();
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [preloaderVisible, setPreloaderVisible] = useState(true);
  const [contributors, setContributors] = useState([]);
  const [topContributors, setTopContributors] = useState([]);
  const [totalContributions, setTotalContributions] = useState(0);
  const [showAllContributors, setShowAllContributors] = useState(false);
  const [selectedContributor, setSelectedContributor] = useState(null);
  const [contributorProfile, setContributorProfile] = useState(null);
  const [contributorMaterials, setContributorMaterials] = useState([]);
  const [contributorLoading, setContributorLoading] = useState(false);
  const [contributorSearchQuery, setContributorSearchQuery] = useState('');
  const preloaderRef = useRef();
  const logoRef = useRef();
  const ringRef = useRef();
  const textRef = useRef();

  const handleContributorClick = async (name) => {
    setSelectedContributor(name);
    setContributorLoading(true);
    setContributorSearchQuery('');
    setContributorProfile(null);
    setContributorMaterials([]);

    const runClientFallback = async () => {
      try {
        const { data: userProfile } = await supabase
          .from('users')
          .select('full_name, branch, year, role, created_at')
          .ilike('full_name', name.trim())
          .maybeSingle();

        const { data: userMaterials } = await supabase
          .from('materials')
          .select('title, class_code, subject_code, type, file_url, created_at')
          .eq('uploader', name)
          .order('created_at', { ascending: false });

        setContributorProfile(userProfile || {
          full_name: name,
          branch: 'Not Specified',
          year: 'Not Specified',
          role: 'Contributor',
          created_at: null
        });
        setContributorMaterials(userMaterials || []);
      } catch (err) {
        console.error('[Contributor Fallback] Error:', err);
      } finally {
        setContributorLoading(false);
      }
    };

    try {
      const API_URL = import.meta.env.VITE_API_URL;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(`${API_URL}/api/contributor/${encodeURIComponent(name)}`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error('API failed');
      const payload = await res.json();

      if (payload && payload.success && payload.data) {
        setContributorProfile(payload.data.profile);
        setContributorMaterials(payload.data.materials);
      } else {
        await runClientFallback();
      }
    } catch (error) {
      console.warn('API call failed. Falling back to Supabase client.', error);
      await runClientFallback();
    } finally {
      setContributorLoading(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedContributor(null);
      }
    };
    if (selectedContributor) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedContributor]);

  useEffect(() => {
    if (preloaderVisible) {
      window.scrollTo(0, 0); // Always scroll to top before animation
      // Logo fade/scale in
      gsap.fromTo(
        logoRef.current,
        { scale: 0.7, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }
      );
      // Text reveal
      gsap.fromTo(
        textRef.current,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, delay: 0.4, ease: 'power2.out' }
      );
      // After delay, animate logo to navbar
      setTimeout(() => {
        if (logoRef.current && navLogoRef?.current) {
          // Hide navbar logo for the transition
          navLogoRef.current.style.opacity = '0';
          // Set transform origin to top left for pixel-perfect match
          logoRef.current.style.transformOrigin = 'top left';
          const preRect = logoRef.current.getBoundingClientRect();
          const navRect = navLogoRef.current.getBoundingClientRect();
          // Account for scroll offset and fixed navbar
          const dx = navRect.left - preRect.left;
          const dy = navRect.top - preRect.top + window.scrollY;
          const scale = navRect.width / preRect.width;
          // Hide text before transition
          gsap.to(textRef.current, { opacity: 0, duration: 0.3 });
          // Animate logo to navbar
          gsap.to(logoRef.current, {
            x: dx,
            y: dy,
            scale: scale,
            duration: 0.9,
            ease: 'power4.inOut',
            onStart: () => {
              // Start fading in navbar logo just before the preloader logo arrives
              gsap.to(navLogoRef.current, { opacity: 1, duration: 0.3, delay: 0.7, ease: 'power2.inOut' });
            },
            onComplete: () => {
              setPreloaderVisible(false);
              // Reset logo transform for future loads
              gsap.set(logoRef.current, { clearProps: 'all' });
            },
          });
          // Fade out preloader background
          gsap.to(preloaderRef.current, { opacity: 0, duration: 0.7, delay: 0.5, pointerEvents: 'none' });
        } else {
          // fallback: just hide preloader
          setPreloaderVisible(false);
        }
      }, 1700);
    }
  }, [preloaderVisible, navLogoRef]);

  useEffect(() => {
    if (location.state && location.state.scrollTo) {
      const el = document.getElementById(location.state.scrollTo);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth' });
        }, 100); // wait for DOM
      }
    }
  }, [location]);

  // Fetch contributors data
  useEffect(() => {
    const fetchContributors = async () => {
      const runClientFallback = async () => {
        try {
          const { data: materials } = await supabase
            .from('materials')
            .select('uploader, type')
            .not('uploader', 'is', null);

          if (materials) {
            const contributorCounts = {};
            materials.forEach(material => {
              if (material.uploader) {
                contributorCounts[material.uploader] = (contributorCounts[material.uploader] || 0) + 1;
              }
            });

            const contributorsArray = Object.entries(contributorCounts).map(([name, count]) => ({
              name,
              contributions: count,
              type: count >= 15 ? 'master' : count >= 10 ? 'gold' : count >= 5 ? 'silver' : count >= 3 ? 'bronze' : 'contributor'
            })).sort((a, b) => b.contributions - a.contributions);

            setContributors(contributorsArray);
            setTopContributors(contributorsArray.slice(0, 5));
            setTotalContributions(materials.length);
          }
        } catch (err) {
          console.error('[Leaderboard] Fallback failed:', err);
        }
      };

      try {
        const API_URL = import.meta.env.VITE_API_URL;
        
        // Fetch with a 2-second timeout controller
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const res = await fetch(`${API_URL}/api/leaderboard`, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!res.ok) throw new Error('Failed to fetch leaderboard data');
        const payload = await res.json();
        
        if (payload && payload.success && payload.data) {
          const contributorsArray = payload.data;
          setContributors(contributorsArray);
          setTopContributors(contributorsArray.slice(0, 5));
          const total = contributorsArray.reduce((acc, curr) => acc + curr.contributions, 0);
          setTotalContributions(total);
        } else {
          await runClientFallback();
        }
      } catch (error) {
        console.warn('Backend fetch failed or timed out. Falling back to Supabase client.', error);
        await runClientFallback();
      }
    };

    fetchContributors();
  }, []);

  const contactLoadedAt = useRef(Date.now());

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactLoading(true);
    setContactSuccess('');
    setContactError('');
    const form = e.target;
    const name = form.name.value.trim();
    const rollno = form.rollno.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();
    const website = form.website?.value || '';
    const elapsedMs = Date.now() - contactLoadedAt.current;

    try {
      const API_URL = import.meta.env.VITE_API_URL;
      const res = await fetch(`${API_URL}/api/submit-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, rollno, email, message, website, elapsedMs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(data.error || 'Failed to send message. Please try again.');
      } else {
        setContactSuccess('Message sent successfully!');
        form.reset();
        contactLoadedAt.current = Date.now();
      }
    } catch {
      setContactError('Network error. Please try again later.');
    }
    setContactLoading(false);
  };

  return (
    <>
      {/* Sleek Modern Preloader */}
      {preloaderVisible && (
        <div ref={preloaderRef} className="fixed inset-0 z-[9999] flex items-center justify-center bg-gradient-to-br from-[#f8f6ff] via-[#9102C0] to-[#342F76]">
          <div className="flex flex-col items-center justify-center relative w-fit">
            {/* Logo - centered, will animate to navbar */}
            <img
              ref={logoRef}
              src="/polystudiv3-round.png"
              alt="PolyStudi Logo"
              className="w-20 h-20 md:w-24 md:h-24 relative z-10 shadow-xl bg-white rounded-full p-2"
              style={{ boxShadow: '0 4px 32px #9102C055' }}
            />
            {/* Animated Text - more visible, shadow, stronger gradient */}
            <h1
              ref={textRef}
              className="mt-8 text-3xl md:text-4xl sora-font font-extrabold bg-gradient-to-r from-[#fff] via-[#9102C0] to-[#342F76] bg-clip-text text-transparent tracking-tight text-center drop-shadow-[0_2px_8px_rgba(52,47,118,0.25)]"
              style={{ WebkitBackgroundClip: 'text', backgroundClip: 'text', textShadow: '0 2px 8px #342F7655, 0 1px 0 #fff' }}
            >
              Welcome to PolyStudi
            </h1>
          </div>
        </div>
      )}
      {/* Hero Section */}
      <section id="hero" className="h-[90vh] min-h-[500px] bg-cover bg-center relative flex items-center justify-start overflow-hidden" style={{ backgroundImage: `url('/home.png')` }}>
        {/* Animated gradient shapes */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-gradient-to-br from-[#9102C0]/40 via-[#f3e8ff]/60 to-[#342F76]/30 rounded-full blur-3xl z-0 animate-pulse-slow" />
        <div className="absolute top-1/2 right-0 w-80 h-80 bg-gradient-to-tr from-[#342F76]/30 via-[#9102C0]/20 to-[#f3e8ff]/40 rounded-full blur-2xl z-0 animate-pulse-slow" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-40 bg-gradient-to-t from-[#9102C0]/30 to-transparent rounded-full blur-2xl z-0" />
        <div className="relative z-20 flex flex-col items-start justify-center text-left w-full max-w-3xl px-4 sm:px-8 md:px-16 lg:px-24 py-8">
          <h1 className="text-5xl md:text-7xl sora-font font-extrabold text-white drop-shadow-lg mb-4 animate-fade-in text-left leading-tight tracking-tight">PolyStudi</h1>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-start gap-4 mb-4 animate-fade-in delay-100 w-full">
            <span className="text-xl md:text-2xl font-bold text-white/90">For Students</span>
            <span className="hidden md:block w-8 h-1 bg-white/60 rounded-full" />
            <span className="text-xl md:text-2xl font-bold text-white/90">By Students</span>
          </div>
          <p className="text-base sm:text-lg md:text-xl text-white font-poppins mb-8 max-w-xl animate-fade-in delay-200 leading-relaxed">
            Polystudi is more than just a website, it's a movement. We're passionate about empowering polytechnic students to achieve their academic dreams. So, what are you waiting for? Join the Polystudi fam, crank up your learning curve, and watch your potential explode!
          </p>
          <a href="#courses" className="inline-block mt-2 px-8 sm:px-10 py-3 sm:py-4 rounded-full bg-white text-[#9102C0] font-bold text-base sm:text-lg shadow-lg hover:bg-[#9102C0] hover:text-white transition-all duration-200 border-2 border-white animate-float">
            Get Started
          </a>
        </div>
      </section>
      {/* Courses Section */}
      <section id="courses" className="py-24 bg-[#f8f6ff] relative overflow-hidden">
        {/* Decorative blurred gradient shapes */}
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <h1 className="text-4xl md:text-5xl font-baumans text-[#9102C0] mb-2 pb-5 font-bold">Courses</h1>
          <p className="text-[#342F76] text-lg mb-2 font-poppins">Select your Course and semester for further guidance and study materials for that specific Course and Semester.</p>
          <p className="text-[#9102C0] text-base mb-10 font-baumans italic">Empowering Polytechnic Students, One Click at a Time.</p>

          {/* Featured Skills Hub Banner */}
          <div className="relative bg-gradient-to-b from-white/95 to-[#fcf8ff]/95 border border-[#9102C0]/10 rounded-[20px] p-8 md:p-10 shadow-[0_20px_60px_rgba(145,2,192,0.08)] mb-12 overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-10 group backdrop-blur-md">
            {/* Soft decorative background dotted pattern */}
            <div 
              className="absolute inset-0 opacity-[0.07] pointer-events-none" 
              style={{ 
                backgroundImage: 'radial-gradient(#9102C0 1.2px, transparent 1.2px)', 
                backgroundSize: '24px 24px' 
              }}
            ></div>
            {/* Soft decorative ambient glow circles */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#9102C0]/5 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#342F76]/5 rounded-full blur-3xl"></div>
            
            {/* Left Column: Content */}
            <div className="relative z-10 text-left flex-1 max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold tracking-wider bg-[#f3e8ff] text-[#9102C0] border border-[#e8d5ff] uppercase mb-4 font-poppins gap-1.5">
                <FaRocket className="w-3 h-3 text-[#9102C0]" /> Beyond Academic Syllabus
              </span>
              <h2 className="text-3xl md:text-5xl font-extrabold font-baumans text-[#342F76] mb-3 leading-tight tracking-tight">
                Tech Skills Hub
              </h2>
              <p className="text-[#342F76]/70 font-poppins text-sm md:text-base leading-relaxed mb-6">
                Master modern technologies beyond college curriculum. Learn Web Development, Linux, Git, Cloud, Blockchain & AI.
              </p>
              
              {/* Chips */}
              <div className="flex flex-wrap gap-2.5 mb-6">
                <span className="bg-[#f0fdfa] border border-[#ccfbf1] rounded-full px-3 py-1 text-xs text-[#0f766e] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#e6fffa] hover:border-[#a7f3d0] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaGitAlt className="w-3.5 h-3.5 text-[#0d9488] transition-transform duration-300 group-hover:scale-110" /> Git
                </span>
                <span className="bg-[#eff6ff] border border-[#dbeafe] rounded-full px-3 py-1 text-xs text-[#1d4ed8] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#e0f2fe] hover:border-[#bfdbfe] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaLinux className="w-3.5 h-3.5 text-[#2563eb] transition-transform duration-300 group-hover:scale-110" /> Linux
                </span>
                <span className="bg-[#ecfdf5] border border-[#d1fae5] rounded-full px-3 py-1 text-xs text-[#065f46] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#d1fae5] hover:border-[#a7f3d0] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaReact className="w-3.5 h-3.5 text-[#059669] transition-transform duration-300 group-hover:scale-110" /> React
                </span>
                <span className="bg-[#fff7ed] border border-[#ffedd5] rounded-full px-3 py-1 text-xs text-[#c2410c] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#ffedd5] hover:border-[#fed7aa] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaLink className="w-3.5 h-3.5 text-[#ea580c] transition-transform duration-300 group-hover:scale-110" /> Blockchain
                </span>
                <span className="bg-[#f0f9ff] border border-[#e0f2fe] rounded-full px-3 py-1 text-xs text-[#0369a1] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#e0f2fe] hover:border-[#bae6fd] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaCloud className="w-3.5 h-3.5 text-[#0284c7] transition-transform duration-300 group-hover:scale-110" /> Cloud
                </span>
                <span className="bg-[#f0f4ff] border border-[#e0e7ff] rounded-full px-3 py-1 text-xs text-[#3730a3] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#e0e7ff] hover:border-[#c7d2fe] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaDocker className="w-3.5 h-3.5 text-[#4f46e5] transition-transform duration-300 group-hover:scale-110" /> Docker
                </span>
                <span className="bg-[#fdf2f8] border border-[#fce7f3] rounded-full px-3 py-1 text-xs text-[#9d174d] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#fce7f3] hover:border-[#fbcfe8] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaBrain className="w-3.5 h-3.5 text-[#db2777] transition-transform duration-300 group-hover:scale-110" /> AI
                </span>
                <span className="bg-[#faf5ff] border border-[#f3e8ff] rounded-full px-3 py-1 text-xs text-[#581c87] font-semibold font-poppins flex items-center gap-1.5 hover:bg-[#f3e8ff] hover:border-[#e9d5ff] hover:scale-105 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer">
                  <FaCode className="w-3.5 h-3.5 text-[#7e22ce] transition-transform duration-300 group-hover:scale-110" /> DSA
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 mb-6">
                <a 
                  href="/class/SKILLS" 
                  className="w-full sm:w-auto text-center px-6 py-3 rounded-xl bg-[#9102C0] text-white font-extrabold text-sm shadow-[0_4px_14px_rgba(145,2,192,0.25)] hover:bg-[#a11bd0] hover:shadow-[0_8px_24px_rgba(145,2,192,0.4)] hover:-translate-y-0.5 hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-2 group animate-glow-pulse"
                >
                  Enter Skills Hub <FaArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <a 
                  href="https://roadtochain.tech" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto text-center px-6 py-3 rounded-xl bg-white border-2 border-[#9102C0] text-[#9102C0] font-extrabold text-sm hover:bg-[#9102C0] hover:text-white transition duration-200 flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(145,2,192,0.05)] hover:-translate-y-0.5 hover:scale-[1.02] group"
                >
                  Road to Chain <FaArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
              </div>

              {/* Featured Creator Project Callout */}
              <div className="p-5 rounded-[16px] bg-gradient-to-br from-[#fbfaff] via-[#f7f3ff] to-[#f1eaff] border border-[#d8b4fe]/40 shadow-[0_8px_30px_rgba(145,2,192,0.06)] flex items-start gap-4 hover:border-[#9102C0]/40 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(145,2,192,0.12)] transition-all duration-300">
                <div className="flex-shrink-0 w-10 h-10 rounded-xl overflow-hidden bg-white shadow-sm flex items-center justify-center border border-purple-100">
                  <img src="https://roadtochain.tech/_next/image?url=%2Flogo.png%3Fv%3D4&w=64&q=75" alt="RoadToChain Logo" className="w-8 h-8 object-contain" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider bg-[#9102C0] text-white uppercase font-poppins">
                      Featured
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider bg-[#f3e8ff] text-[#9102C0] border border-[#e8d5ff] uppercase font-poppins">
                      By Founder
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-[#342F76] font-baumans">
                    <a 
                      href="https://roadtochain.tech" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="hover:text-[#9102C0] transition flex items-center gap-1.5 group/link"
                    >
                      Road to Chain: Zero to Hero Web3 <FaArrowRight className="w-3 h-3 text-[#9102C0] transition-transform group-hover/link:translate-x-0.5" />
                    </a>
                  </h4>
                  <p className="text-xs text-[#342F76]/80 mt-1 font-poppins leading-relaxed">
                    A completely free, highly practical blockchain engineering course built entirely by me. No superficial definitions, just real system deep-dives.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: 3D Illustration */}
            <div className="relative z-10 shrink-0 w-full lg:w-[350px] flex items-center justify-center">
              <img 
                src="/skills_banner_3d.png" 
                alt="Tech Skills Illustration" 
                className="w-72 h-72 md:w-80 md:h-80 lg:w-[350px] lg:h-[350px] object-contain drop-shadow-[0_20px_40px_rgba(145,2,192,0.15)] transform group-hover:scale-105 transition-all duration-500"
              />
            </div>
          </div>

          {/* Computer Technology (CM) always visible */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6 mb-8">
            {Array.from({ length: 6 }, (_, i) => ({
              code: `CM${i + 1}K`,
              label: `CM ${i + 1} K`,
              icon: <svg className="w-7 h-7 text-[#9102C0]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>,
            })).map((sem) => (
              <a
                key={sem.code}
                href={`/class/${sem.code}`}
                className="group relative bg-white/80 border border-[#ede9fe] rounded-xl shadow-sm p-6 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-104 hover:border-[#9102C0] focus:outline-none focus:ring-2 focus:ring-[#9102C0]/30"
                style={{ minHeight: 160 }}
              >
                <div className="mb-1">{sem.icon}</div>
                <span className="font-baumans text-lg text-[#9102C0]">{sem.label}</span>
                <span className="mt-1 text-[#342F76] text-xs font-poppins">Semester</span>
                <span className="mt-3 inline-block px-4 py-1 rounded-full bg-[#9102C0] text-white font-bold text-xs shadow-sm transition-all duration-150 hover:bg-[#342F76]">Explore</span>
              </a>
            ))}
          </div>
          {/* Show more courses button */}
          {!showAllCourses && (
            <button
              className="mx-auto block px-7 py-2 rounded-full bg-[#342F76] text-white font-bold text-base shadow-sm hover:bg-[#9102C0] hover:text-white transition-all duration-200 border border-[#9102C0]"
              onClick={() => setShowAllCourses(true)}
            >
              Show More Courses
            </button>
          )}
          {/* EJ classes, shown when showAllCourses is true */}
          {showAllCourses && (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6">
              {Array.from({ length: 5 }, (_, i) => ({
                code: `EJ${i + 1}K`,
                label: `EJ ${i + 1} K`,
                icon: <svg className="w-7 h-7 text-[#342F76]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" /></svg>,
              })).map((sem) => (
                <a
                  key={sem.code}
                  href={`/class/${sem.code}`}
                  className="group relative bg-white/80 border border-[#ede9fe] rounded-xl shadow-sm p-6 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-104 hover:border-[#342F76] focus:outline-none focus:ring-2 focus:ring-[#342F76]/30"
                  style={{ minHeight: 160 }}
                >
                  <div className="mb-1">{sem.icon}</div>
                  <span className="font-baumans text-lg text-[#342F76]">{sem.label}</span>
                  <span className="mt-1 text-[#9102C0] text-xs font-poppins">Semester</span>
                  <span className="mt-3 inline-block px-4 py-1 rounded-full bg-[#342F76] text-white font-bold text-xs shadow-sm transition-all duration-150 hover:bg-[#9102C0]">Explore</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Student Contributors Leaderboard Section */}
      <section id="leaderboard" className="py-24 bg-[#f8f6ff] relative overflow-hidden border-t border-b border-[#ede9fe]">
        <div className="absolute -right-32 top-24 w-96 h-96 bg-gradient-to-br from-[#9102C0]/5 to-[#342F76]/0 rounded-full blur-3xl z-0" />
        <div className="absolute -left-32 bottom-24 w-96 h-96 bg-gradient-to-br from-[#342F76]/5 to-[#9102C0]/0 rounded-full blur-3xl z-0" />
        
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-baumans text-[#9102C0] mb-2 font-bold flex items-center gap-3">
                <img src="/polystudiv3-round.png" className="w-10 h-10 object-contain shadow-sm rounded-full" alt="PolyStudi" />
                Contributors Leaderboard
              </h2>
              <p className="text-[#342F76] text-lg font-poppins max-w-xl">
                Honoring the top contributors who shared study materials to help their peers succeed.
              </p>
            </div>
            <div className="mt-4 md:mt-0 bg-[#f8f6ff] border border-[#ede9fe] rounded-2xl px-6 py-4 flex items-center gap-4 self-start md:self-auto">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#9102C0] flex items-center justify-center">
                <FaUsers className="text-xl" />
              </div>
              <div>
                <div className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Total Materials Shared</div>
                <div className="text-2xl font-bold text-[#342F76] font-baumans">{totalContributions} files</div>
              </div>
            </div>
          </div>

          {contributors.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 border border-dashed rounded-2xl text-gray-400 font-medium font-poppins">
              No contributions recorded yet. Be the first to upload study notes!
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {(showAllContributors ? contributors : topContributors).map((c, index) => {
                  const points = c.contributions * 10;
                  const tier = c.contributions >= 15 ? 'master' : c.contributions >= 10 ? 'gold' : c.contributions >= 5 ? 'silver' : c.contributions >= 3 ? 'bronze' : 'contributor';
                  const badgeLabel = tier === 'master' ? 'Master Scholar' : tier === 'gold' ? 'Gold Scholar' : tier === 'silver' ? 'Silver Scholar' : tier === 'bronze' ? 'Bronze Scholar' : 'Contributor';
                  const badgeBg = tier === 'master' ? 'bg-purple-100 text-purple-700 border-purple-200' : tier === 'gold' ? 'bg-amber-50 text-amber-700 border-amber-200' : tier === 'silver' ? 'bg-slate-100 text-slate-700 border-slate-200' : tier === 'bronze' ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200';
                  
                  return (
                    <div 
                      key={c.name} 
                      className="bg-[#fcfaff] border border-[#ede9fe] rounded-2xl p-5 flex items-center justify-between shadow-sm hover:shadow-md hover:border-[#9102C0]/30 transition duration-200 group cursor-pointer"
                      onClick={() => handleContributorClick(c.name)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-[#342F76] text-white text-[10px] font-bold flex items-center justify-center z-10 shadow-sm font-poppins">
                            {index + 1}
                          </span>
                          <ContributorBadge tier={tier} size="md" />
                        </div>
                        <div>
                          <div className="font-bold text-[#342F76] text-lg font-poppins flex items-center gap-2">
                            {c.name}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${badgeBg}`}>
                              {badgeLabel}
                            </span>
                            <span className="text-xs text-gray-400 font-semibold font-poppins">{c.contributions} files</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-bold text-[#9102C0] font-baumans">{points} pts</div>
                        <div className="text-xs text-gray-400 font-poppins">Earned</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {contributors.length > 5 && (
                <button
                  onClick={() => setShowAllContributors(!showAllContributors)}
                  className="mx-auto block px-8 py-2.5 rounded-full border border-[#9102C0] text-[#9102C0] bg-white font-bold text-base hover:bg-[#9102C0] hover:text-white transition duration-200 cursor-pointer shadow-sm"
                >
                  {showAllContributors ? 'Show Top 5' : 'Show All Contributors'}
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* About Us Section */}
      <section id="aboutus" className="bg-[#f8f6ff] py-24 relative overflow-x-hidden">
        {/* Decorative blurred gradient shapes */}
        <div className="absolute -left-32 top-24 w-96 h-96 bg-gradient-to-br from-[#9102C0]/10 to-[#342F76]/0 rounded-full blur-3xl z-0" />
        <div className="absolute right-0 top-1/3 w-80 h-80 bg-gradient-to-tr from-[#342F76]/10 via-[#9102C0]/10 to-[#f3e8ff]/20 rounded-full blur-2xl z-0 animate-pulse-slow" />
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <h1 className="text-4xl md:text-5xl font-baumans text-[#9102C0] mb-2 pb-2 font-bold text-left">About Us</h1>
          <h2 className="text-xl md:text-2xl font-baumans text-[#342F76] mb-4 font-semibold tracking-wide text-left">Meet the Creator</h2>
          <p className="text-[#9102C0] text-lg mb-10 font-baumans italic max-w-2xl text-left">PolyStudi was created to make learning more accessible through technology, collaboration, and high-quality educational resources.</p>
          <div className="flex justify-center">
            <div className="relative bg-white/80 backdrop-blur-2xl border-2 border-transparent rounded-3xl shadow-2xl p-10 text-center overflow-hidden w-full max-w-md group transition-all duration-300 hover:shadow-[0_8px_40px_-8px_#9102C0]">
              {/* Animated gradient border */}
              <div className="absolute inset-0 rounded-3xl pointer-events-none z-0 border-2 border-transparent group-hover:border-[#9102C0] group-hover:shadow-[0_0_32px_0_#9102C0] transition-all duration-300" style={{ boxShadow: '0 0 0 4px #f3e8ff44, 0 0 32px 0 #9102C0' }} />
              <div className="relative z-10 flex flex-col items-center">
                <div className="inline-block h-[120px] w-[120px] mb-6 rounded-full border-4 border-[#9102C0]/30 shadow-lg overflow-hidden bg-gradient-to-br from-[#9102C0]/10 to-[#f3e8ff]/30">
                  <img className="w-full h-full object-cover" src="https://avatars.githubusercontent.com/u/108174720?v=4" alt="Atharva Baodhankar" />
                </div>
                <h3 className="text-2xl font-bold leading-tight font-baumans text-[#342F76] mb-1">Atharva Baodhankar</h3>
                <h4 className="text-base text-[#9102C0] font-poppins mb-2 font-semibold">Software Engineer | Platform Engineering • Blockchain • System Design</h4>
                <p className="text-[#342F76] text-sm font-poppins mb-4 leading-relaxed">I build scalable software, cloud platforms, and Web3 applications with a focus on system design, performance, and developer experience. Always learning, always building.</p>
                <div className="flex justify-center gap-4 mt-2 mb-6">
                  <a href="https://github.com/atharvabaodhankar" className="w-10 h-10 flex items-center justify-center rounded-full bg-[#f3e8ff] text-[#9102C0] hover:bg-[#9102C0] hover:text-white transition-all" aria-label="GitHub"><FaGithub className="text-2xl" /></a>
                  <a href="https://www.instagram.com/atharvabaodhankar/" className="w-10 h-10 flex items-center justify-center rounded-full bg-[#f3e8ff] text-[#9102C0] hover:bg-[#9102C0] hover:text-white transition-all" aria-label="Instagram"><FaInstagram className="text-2xl" /></a>
                  <a href="mailto:baodhankaratharva@gmail.com" className="w-10 h-10 flex items-center justify-center rounded-full bg-[#f3e8ff] text-[#9102C0] hover:bg-[#9102C0] hover:text-white transition-all" aria-label="Email"><FaEnvelope className="text-2xl" /></a>
                </div>
                <a href="https://atharvabaodhankar.me" target="_blank" rel="noopener noreferrer" className="inline-block px-8 py-3 rounded-full bg-gradient-to-r from-[#9102C0] via-[#E040FB] to-[#9102C0] text-white font-bold hover:scale-105 transition-all duration-200  shadow-lg">View Portfolio</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Contact Us Section */}
      <section id="contact" className="py-24 bg-[#f8f6ff]">
        <div className="max-w-5xl mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-baumans text-[#9102C0] mb-4 pb-5 font-bold">Contact Us</h1>
          <p className="text-[#342F76] text-lg mb-10 font-poppins">
            Remember, no question is too big or too small. We're here to support you on your Poly journey, so don't be shy - reach out and let's chat!
          </p>
          <div className="flex justify-center">
            <form className="relative bg-[#fcfaff] border border-[#e0cafd] rounded-xl shadow-sm p-8 flex flex-col gap-6 w-full max-w-md" onSubmit={handleContactSubmit}>
              {/* Honeypot field for bot protection */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input type="text" name="website" id="contact-website" tabIndex={-1} autoComplete="off" />
              </div>
              <div className="relative">
                <input required className="peer w-full border border-[#e0cafd] rounded-lg px-4 pt-6 pb-2 font-poppins bg-transparent text-[#342F76] focus:outline-none focus:border-[#9102C0] focus:ring-1 focus:ring-[#9102C0]/20 transition" placeholder=" " type="text" name="name" id="contact-name" />
                <label htmlFor="contact-name" className="absolute left-4 top-2 text-[#9102C0] text-sm font-semibold pointer-events-none transition-all peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#342F76]/60 peer-focus:top-2 peer-focus:text-[#9102C0] peer-focus:text-sm">Name</label>
              </div>
              <div className="relative">
                <input required className="peer w-full border border-[#e0cafd] rounded-lg px-4 pt-6 pb-2 font-poppins bg-transparent text-[#342F76] focus:outline-none focus:border-[#9102C0] focus:ring-1 focus:ring-[#9102C0]/20 transition" placeholder=" " type="text" name="rollno" id="contact-rollno" />
                <label htmlFor="contact-rollno" className="absolute left-4 top-2 text-[#9102C0] text-sm font-semibold pointer-events-none transition-all peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#342F76]/60 peer-focus:top-2 peer-focus:text-[#9102C0] peer-focus:text-sm">Roll Number</label>
              </div>
              <div className="relative">
                <input required className="peer w-full border border-[#e0cafd] rounded-lg px-4 pt-6 pb-2 font-poppins bg-transparent text-[#342F76] focus:outline-none focus:border-[#9102C0] focus:ring-1 focus:ring-[#9102C0]/20 transition" placeholder=" " type="email" name="email" id="contact-email" />
                <label htmlFor="contact-email" className="absolute left-4 top-2 text-[#9102C0] text-sm font-semibold pointer-events-none transition-all peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#342F76]/60 peer-focus:top-2 peer-focus:text-[#9102C0] peer-focus:text-sm">Email</label>
              </div>
              <div className="relative">
                <textarea required className="peer w-full border border-[#e0cafd] rounded-lg px-4 pt-6 pb-2 font-poppins bg-transparent text-[#342F76] focus:outline-none focus:border-[#9102C0] focus:ring-1 focus:ring-[#9102C0]/20 transition resize-none min-h-[120px]" placeholder=" " name="message" id="contact-message" rows={4}></textarea>
                <label htmlFor="contact-message" className="absolute left-4 top-2 text-[#9102C0] text-sm font-semibold pointer-events-none transition-all peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#342F76]/60 peer-focus:top-2 peer-focus:text-[#9102C0] peer-focus:text-sm">Message</label>
              </div>
              <button type="submit" className="inline-block px-8 py-3 rounded-full bg-gradient-to-r from-[#9102C0] via-[#E040FB] to-[#9102C0] text-white font-bold hover:scale-105 transition-all duration-200  shadow-lg" disabled={contactLoading}>
                {contactLoading ? 'Sending...' : 'Send Message'}
              </button>
              {contactSuccess && <div className="text-green-600 text-center font-semibold mt-2">{contactSuccess}</div>}
              {contactError && <div className="text-red-600 text-center font-semibold mt-2">{contactError}</div>}
            </form>
          </div>
        </div>
      </section>

      {/* Contributor Profile & Uploads Modal */}
      {selectedContributor && (
        <div 
          className="fixed inset-0 bg-[#342F76]/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-opacity duration-300"
          onClick={() => setSelectedContributor(null)}
        >
          <div 
            className="bg-white border border-[#ede9fe] rounded-3xl shadow-[0_20px_50px_rgba(52,47,118,0.12)] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden transform transition-all duration-300 scale-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-[#ede9fe] flex justify-between items-center bg-gradient-to-r from-white to-[#faf9ff]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#f3e8ff] border border-[#e8d5ff] flex items-center justify-center font-baumans font-bold text-xl text-[#9102C0]">
                  {selectedContributor.charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <h3 className="text-xl font-bold text-[#342F76] font-poppins">{selectedContributor}</h3>
                  <p className="text-xs text-gray-400 font-poppins font-medium">Contributor Profile</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedContributor(null)}
                className="w-10 h-10 rounded-full border border-gray-100 bg-white shadow-sm flex items-center justify-center text-gray-400 hover:text-[#9102C0] hover:border-[#9102C0]/20 hover:bg-[#fbfaff] transition duration-200"
              >
                <FaTimes className="text-base" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              {contributorLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center py-16 gap-3">
                  <div className="w-10 h-10 border-4 border-[#9102C0]/10 border-t-[#9102C0] rounded-full animate-spin"></div>
                  <p className="text-sm text-gray-400 font-medium font-poppins">Loading contributor history...</p>
                </div>
              ) : (
                <>
                  {/* Profile Metadata Spec Sheet */}
                  <div className="grid grid-cols-2 gap-4 p-5 rounded-2xl bg-[#faf9ff] border border-[#ede9fe] text-left">
                    <div>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider font-poppins">Department & Branch</span>
                      <span className="text-sm font-semibold text-[#342F76] font-poppins break-words">
                        {contributorProfile?.branch || 'Not Specified'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider font-poppins">Academic Year</span>
                      <span className="text-sm font-semibold text-[#342F76] font-poppins">
                        {contributorProfile?.year || 'Not Specified'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider font-poppins">Platform Role</span>
                      <span className="text-sm font-semibold text-[#342F76] font-poppins capitalize">
                        {contributorProfile?.role || 'Contributor'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider font-poppins">Scholar Rank</span>
                      <span className="text-sm font-semibold text-[#9102C0] font-poppins">
                        {contributorMaterials.length >= 15 ? 'Master Scholar' : 
                         contributorMaterials.length >= 10 ? 'Gold Scholar' : 
                         contributorMaterials.length >= 5 ? 'Silver Scholar' : 
                         contributorMaterials.length >= 3 ? 'Bronze Scholar' : 'Contributor'}
                      </span>
                    </div>
                  </div>

                  {/* Contributions Section */}
                  <div className="flex-1 flex flex-col gap-4 min-h-[300px]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h4 className="font-baumans font-bold text-lg text-[#342F76] text-left">
                        Shared Materials ({contributorMaterials.length} files)
                      </h4>
                      {/* Search Bar */}
                      <div className="relative flex-1 max-w-xs">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <FaSearch className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="text"
                          placeholder="Search files..."
                          value={contributorSearchQuery}
                          onChange={(e) => setContributorSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-1.5 text-xs font-poppins bg-white border border-[#ede9fe] rounded-xl text-[#342F76] focus:outline-none focus:border-[#9102C0] focus:ring-1 focus:ring-[#9102C0]/20 transition"
                        />
                      </div>
                    </div>

                    {/* Files List Table */}
                    <div className="flex-1 border border-[#ede9fe] rounded-2xl overflow-hidden bg-white flex flex-col">
                      {contributorMaterials.filter(m => 
                        m.title.toLowerCase().includes(contributorSearchQuery.toLowerCase()) ||
                        (m.subject_code && m.subject_code.toLowerCase().includes(contributorSearchQuery.toLowerCase())) ||
                        (m.class_code && m.class_code.toLowerCase().includes(contributorSearchQuery.toLowerCase()))
                      ).length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400 font-medium font-poppins text-sm gap-2">
                          <p>No materials matching search criteria.</p>
                          <p className="text-xs text-gray-300">Try a different keyword or category.</p>
                        </div>
                      ) : (
                        <div className="overflow-y-auto max-h-[320px]">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#fcfaff] border-b border-[#ede9fe] text-[10px] font-bold uppercase tracking-wider text-gray-400 font-poppins">
                                <th className="py-3 px-4">File Info</th>
                                <th className="py-3 px-4">Class</th>
                                <th className="py-3 px-4">Type</th>
                                <th className="py-3 px-4 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {contributorMaterials.filter(m => 
                                m.title.toLowerCase().includes(contributorSearchQuery.toLowerCase()) ||
                                (m.subject_code && m.subject_code.toLowerCase().includes(contributorSearchQuery.toLowerCase())) ||
                                (m.class_code && m.class_code.toLowerCase().includes(contributorSearchQuery.toLowerCase()))
                              ).map((m) => (
                                <tr key={m.file_url + m.title} className="border-b border-[#ede9fe] hover:bg-[#faf9ff] transition duration-150">
                                  <td className="py-3 px-4 font-poppins text-xs font-semibold text-[#342F76] text-left">
                                    <div className="max-w-[220px] truncate" title={m.title}>
                                      {m.title}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 font-poppins text-xs text-gray-400 uppercase text-left">
                                    {m.class_code}
                                  </td>
                                  <td className="py-3 px-4 font-poppins text-[10px] text-left">
                                    <span className="px-2 py-0.5 rounded font-bold bg-[#f3e8ff] text-[#9102C0] uppercase">
                                      {m.type}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <a
                                      href={m.file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-xs font-bold text-[#9102C0] hover:text-[#342F76] transition-colors font-poppins"
                                    >
                                      View File
                                    </a>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#fcfaff] border-t border-[#ede9fe] text-center text-[10px] font-medium text-gray-400 font-poppins">
              Reward tiers: 3 files = Bronze | 5 files = Silver | 10 files = Gold | 15 files = Master Scholar.
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Home; 