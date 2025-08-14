import React, { useState, useEffect } from 'react'
import { assets } from '../assets/assets'
import { Star } from 'lucide-react'
import { SignIn } from '@clerk/clerk-react'

const Login = () => {
  const [animationComplete, setAnimationComplete] = useState(false)

  useEffect(() => {
    // Animation sequence - 3 seconds for the refined logo animation
    const timer = setTimeout(() => {
      setAnimationComplete(true)
    }, 3000)

    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-cyan-50">
      {/* Refined ORBIT Logo Animation Overlay */}
      <div 
        className={`fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-white via-cyan-50 to-teal-100 transition-all duration-800 ${
          animationComplete ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div className="relative">
          {/* Refined logo animation - centered scale and rotate with fade out */}
          <div 
            className="flex items-center gap-2 sm:gap-4"
            style={{
              animation: animationComplete ? 'none' : 'centeredOrbitAnimation 3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards'
            }}
          >
            <div className="relative">
              {/* Synchronized rotating logo with scaling */}
              <div
                style={{
                  animation: animationComplete ? 'none' : 'centeredLogoRotate 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                }}
              >
                <img src={assets.logo} alt="Logo" className="h-12 w-12 sm:h-16 sm:w-16 relative z-10" />
              </div>
              {/* Glowing backdrop effect - updated to teal-cyan-blue gradient */}
              <div className="absolute inset-0 bg-gradient-to-r from-teal-400 via-cyan-500 to-blue-500 rounded-full blur-xl animate-pulse"></div>
            </div>
            <span 
              className="text-3xl sm:text-5xl font-bold tracking-wide bg-gradient-to-r from-slate-800 via-teal-600 to-cyan-700 bg-clip-text text-transparent"
              style={{
                animation: animationComplete ? 'none' : 'centeredTextGlow 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
              }}
            >
              ORBIT
            </span>
          </div>
          
          {/* Enhanced pulsing rings synchronized with main animation - updated colors */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div 
              className="border-2 border-teal-300/30 rounded-full"
              style={{
                animation: animationComplete ? 'none' : 'centeredRingExpand 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                width: '6rem',
                height: '6rem'
              }}
            ></div>
            <div 
              className="absolute border border-cyan-200/40 rounded-full"
              style={{
                animation: animationComplete ? 'none' : 'centeredRingPulse 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                width: '4.5rem',
                height: '4.5rem'
              }}
            ></div>
            <div 
              className="absolute border border-blue-100/50 rounded-full"
              style={{
                animation: animationComplete ? 'none' : 'centeredOuterRing 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                width: '3rem',
                height: '3rem'
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Custom keyframe animations - centered with pop effect and fade out */}
      <style jsx>{`
        @keyframes centeredOrbitAnimation {
          0% {
            transform: scale(0.1);
            opacity: 0;
          }
          25% {
            transform: scale(0.8);
            opacity: 0.7;
          }
          50% {
            transform: scale(1.6);
            opacity: 1;
          }
          75% {
            transform: scale(1);
            opacity: 1;
          }
          90% {
            transform: scale(1);
            opacity: 0.8;
          }
          100% {
            transform: scale(1);
            opacity: 0;
          }
        }

        @keyframes centeredLogoRotate {
          0% {
            transform: rotate(0deg) scale(0.1);
          }
          25% {
            transform: rotate(90deg) scale(0.8);
          }
          50% {
            transform: rotate(180deg) scale(1.6);
          }
          75% {
            transform: rotate(270deg) scale(1);
          }
          90% {
            transform: rotate(360deg) scale(1);
          }
          100% {
            transform: rotate(360deg) scale(1);
          }
        }

        @keyframes centeredTextGlow {
          0% {
            opacity: 0;
            filter: blur(15px);
            transform: scale(0.1);
          }
          25% {
            opacity: 0.5;
            filter: blur(8px);
            transform: scale(0.8);
          }
          50% {
            opacity: 0.9;
            filter: blur(3px);
            transform: scale(1.6);
          }
          75% {
            opacity: 1;
            filter: blur(1px);
            transform: scale(1);
          }
          90% {
            opacity: 0.8;
            filter: blur(0px);
            transform: scale(1);
          }
          100% {
            opacity: 0;
            filter: blur(0px);
            transform: scale(1);
          }
        }

        @keyframes centeredRingExpand {
          0% {
            width: 1rem;
            height: 1rem;
            opacity: 1;
            transform: scale(0.1);
          }
          25% {
            width: 8rem;
            height: 8rem;
            opacity: 0.8;
            transform: scale(0.8);
          }
          50% {
            width: 20rem;
            height: 20rem;
            opacity: 0.6;
            transform: scale(1.6);
          }
          75% {
            width: 12rem;
            height: 12rem;
            opacity: 0.4;
            transform: scale(1);
          }
          90% {
            width: 12rem;
            height: 12rem;
            opacity: 0.2;
            transform: scale(1);
          }
          100% {
            width: 12rem;
            height: 12rem;
            opacity: 0;
            transform: scale(1);
          }
        }

        @keyframes centeredRingPulse {
          0% {
            width: 0.8rem;
            height: 0.8rem;
            opacity: 1;
            transform: scale(0.1);
          }
          25% {
            width: 6rem;
            height: 6rem;
            opacity: 0.7;
            transform: scale(0.8);
          }
          50% {
            width: 15rem;
            height: 15rem;
            opacity: 0.5;
            transform: scale(1.6);
          }
          75% {
            width: 9rem;
            height: 9rem;
            opacity: 0.3;
            transform: scale(1);
          }
          90% {
            width: 9rem;
            height: 9rem;
            opacity: 0.15;
            transform: scale(1);
          }
          100% {
            width: 9rem;
            height: 9rem;
            opacity: 0;
            transform: scale(1);
          }
        }

        @keyframes centeredOuterRing {
          0% {
            width: 0.5rem;
            height: 0.5rem;
            opacity: 0.8;
            transform: scale(0.1);
          }
          25% {
            width: 4rem;
            height: 4rem;
            opacity: 0.6;
            transform: scale(0.8);
          }
          50% {
            width: 10rem;
            height: 10rem;
            opacity: 0.4;
            transform: scale(1.6);
          }
          75% {
            width: 6rem;
            height: 6rem;
            opacity: 0.2;
            transform: scale(1);
          }
          90% {
            width: 6rem;
            height: 6rem;
            opacity: 0.1;
            transform: scale(1);
          }
          100% {
            width: 6rem;
            height: 6rem;
            opacity: 0;
            transform: scale(1);
          }
        }
      `}</style>

      {/* Clean background with subtle pattern - updated to cyan tones */}
      <div className="absolute inset-0 bg-gradient-to-br from-white via-slate-50 to-cyan-50"></div>
      
      {/* Subtle floating elements - updated to teal/cyan/blue colors */}
      <div className="absolute top-10 sm:top-20 left-10 sm:left-20 w-2 h-2 bg-teal-400/40 rounded-full animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-16 sm:right-32 w-1 h-1 bg-cyan-300/50 rounded-full animate-bounce"></div>
      <div className="absolute bottom-16 sm:bottom-32 left-20 sm:left-40 w-3 h-3 bg-blue-300/30 rounded-full animate-pulse"></div>
      <div className="absolute bottom-10 sm:bottom-20 right-10 sm:right-20 w-2 h-2 bg-teal-300/40 rounded-full animate-bounce"></div>
      
      {/* Subtle connection network overlay - updated colors */}
      <svg className="absolute top-5 sm:top-10 left-5 sm:left-10 w-16 h-16 sm:w-20 sm:h-20 opacity-15" viewBox="0 0 100 100">
        <circle cx="20" cy="30" r="2" fill="#14b8a6"/>
        <circle cx="40" cy="20" r="1.5" fill="#06b6d4"/>
        <circle cx="60" cy="40" r="2.5" fill="#3b82f6"/>
        <path d="M20 30 L40 20 L60 40 L40 50 L20 30" stroke="#14b8a6" strokeWidth="0.5" fill="none" opacity="0.4"/>
        <circle cx="40" cy="20" r="8" fill="none" stroke="#14b8a6" strokeWidth="0.5" opacity="0.2">
          <animate attributeName="r" values="8;16;8" dur="3s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.2;0.05;0.2" dur="3s" repeatCount="indefinite"/>
        </circle>
      </svg>

      {/* Left side: Clean branding */}
      <div 
        className={`flex-1 flex flex-col justify-between p-4 sm:p-6 md:p-10 lg:pl-40 relative transition-all duration-1000 delay-700 ${
          animationComplete 
            ? 'opacity-100 transform translate-x-0 translate-y-0' 
            : 'opacity-0 transform -translate-x-12 translate-y-8'
        }`}
      >
        {/* Clean logo design - updated with teal-cyan gradient */}
        <div className="flex items-center gap-2 sm:gap-3 bg-white/80 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-5 w-fit border border-teal-200/50 shadow-lg hover:shadow-teal-500/10 transition-all duration-300 hover:scale-105">
          <div className="relative">
            <img src={assets.logo} alt="Logo" className="h-8 w-8 sm:h-10 sm:w-10 relative z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-teal-400/20 via-cyan-400/20 to-blue-400/20 rounded-full blur-md"></div>
          </div>
          <span className="text-xl sm:text-2xl md:text-3xl font-bold tracking-wide bg-gradient-to-r from-slate-700 via-teal-600 to-cyan-700 bg-clip-text text-transparent">ORBIT</span>
        </div>

        {/* Content section with enhanced fade-in */}
        <div 
          className={`space-y-3 sm:space-y-4 md:space-y-5 transition-all duration-1200 delay-1200 ${
            animationComplete 
              ? 'opacity-100 transform translate-y-0' 
              : 'opacity-0 transform translate-y-12'
          }`}
        >
          {/* Status indicators with clean design - updated colors */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 mb-3 sm:mb-4 mt-4 sm:mt-6 lg:mt-8">
            <div className="flex items-center gap-2 bg-green-50/80 backdrop-blur-sm rounded-full px-4 sm:px-5 py-2.5 border border-green-200/50 shadow-sm">
              <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-green-700 text-xs sm:text-sm font-medium">Live Community</span>
            </div>
            <div className="flex items-center gap-2 bg-teal-50/80 backdrop-blur-sm rounded-full px-4 sm:px-5 py-2.5 border border-teal-200/50 shadow-sm">
              <div className="w-2.5 h-2.5 bg-teal-500 rounded-full animate-bounce"></div>
              <span className="text-teal-700 text-xs sm:text-sm font-medium">Real-time Sync</span>
            </div>
          </div>

          {/* Main heading with balanced typography - updated tagline and gradient */}
          <div className="space-y-3 sm:space-y-4">
            <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight space-y-1">
              <div className="text-slate-800">
                Forge connections that last
              </div>
              <div>
                <span className="text-slate-800">— </span>
                <span className="bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent">
                  unite with people who share
                </span>
              </div>
              <div>
                <span className="bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent">
                  your passions and stories
                </span>
              </div>
            </div>
            
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-slate-600 font-light leading-relaxed">
              Experience the future of connection on{' '}
              <span className="font-bold bg-gradient-to-r from-slate-800 via-teal-700 to-cyan-700 bg-clip-text text-transparent">
                ORBIT
              </span>
              .
            </p>
          </div>

          {/* Feature highlights with clean design and staggered animation - updated colors */}
          <div 
            className={`hidden md:flex gap-3 lg:gap-4 mt-4 lg:mt-5 flex-wrap transition-all duration-1000 delay-1500 ${
              animationComplete 
                ? 'opacity-100 transform translate-y-0' 
                : 'opacity-0 transform translate-y-8'
            }`}
          >
            <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-teal-100 flex items-center gap-2 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="w-2 h-2 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full animate-pulse"></div>
              <span className="text-slate-700 text-sm font-medium">Real-time messaging</span>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-cyan-100 flex items-center gap-2 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="w-2 h-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full animate-pulse"></div>
              <span className="text-slate-700 text-sm font-medium">Global community</span>
            </div>
          </div>
        </div>

        <span className="h-2 sm:h-3 md:h-4"></span>
      </div>

      {/* Right side: Clean login form with enhanced animation */}
      <div 
        className={`flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-10 relative transition-all duration-1000 delay-1000 ${
          animationComplete 
            ? 'opacity-100 transform translate-x-0 translate-y-0' 
            : 'opacity-0 transform translate-x-12 translate-y-8'
        }`}
      >
        {/* Clean glassmorphism background - updated to cyan tones */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-cyan-50/60 to-teal-50/80 backdrop-blur-sm lg:border-l border-teal-200/30"></div>
        
        {/* Login form container */}
        <div className="relative z-10 w-full max-w-sm sm:max-w-md">
          {/* Welcome text with enhanced animation */}
          <div 
            className={`text-center mb-4 sm:mb-6 transition-all duration-1200 delay-1400 ${
              animationComplete 
                ? 'opacity-100 transform translate-y-0' 
                : 'opacity-0 transform translate-y-6'
            }`}
          >
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mb-2">Welcome Back</h2>
            <p className="text-slate-600 text-sm sm:text-base">Sign in to continue your journey</p>
          </div>
          
          {/* Clerk SignIn with clean wrapper and enhanced animation - updated border color */}
          <div 
            className={`bg-white/90 backdrop-blur-sm rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-6 shadow-xl border border-teal-200/30 hover:shadow-2xl transition-all duration-1200 delay-1600 ${
              animationComplete 
                ? 'opacity-100 transform translate-y-0 scale-100' 
                : 'opacity-0 transform translate-y-8 scale-95'
            }`}
          >
            <SignIn />
          </div>
          
          {/* Clean decorative elements with staggered animation - updated colors */}
          <div 
            className={`flex justify-center mt-4 sm:mt-6 gap-2 transition-all duration-800 delay-1800 ${
              animationComplete 
                ? 'opacity-100 transform translate-y-0' 
                : 'opacity-0 transform translate-y-4'
            }`}
          >
            <div className="w-2 h-2 bg-teal-400/40 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-cyan-400/40 rounded-full animate-bounce" style={{animationDelay: '0.15s'}}></div>
            <div className="w-2 h-2 bg-blue-400/40 rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
          </div>
        </div>

        {/* Subtle corner decorations - updated colors */}
        <div className="absolute top-10 right-10 w-16 h-16 border border-teal-200/20 rounded-full animate-spin" style={{animationDuration: '20s'}}></div>
        <div className="absolute bottom-10 left-10 w-12 h-12 border border-cyan-200/20 rounded-full animate-spin" style={{animationDuration: '15s', animationDirection: 'reverse'}}></div>
      </div>
    </div>
  )
}

export default Login