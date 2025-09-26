import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User, Menu, X, Search, Heart, Shield, Clock, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { Input } from "@/components/ui/input";

function Brand() {
  return (
    <Link to="/" className="inline-flex items-center gap-3 font-extrabold text-xl tracking-tight">
      <Logo width={48} height={48} variant="minimal" showText={true} />
    </Link>
  );
}

function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const linkBase = "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500";
  const activeClass = "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md";

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-lg border-b border-slate-200/50 shadow-lg" role="banner">
      <div className="container flex h-20 items-center justify-between px-6">
        {/* Brand */}
        <Brand />

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 lg:flex" role="navigation" aria-label="Main navigation">
          <NavLink to="/" className={({ isActive }) => cn(
            linkBase,
            isActive
              ? `${activeClass} focus:ring-blue-300`
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 focus:ring-slate-300"
          )} aria-current="page">
            Home
          </NavLink>
          {isAuthenticated && user?.role === 'patient' && (
            <NavLink to="/patient-dashboard" className={({ isActive }) => cn(
              linkBase,
              isActive
                ? `${activeClass} focus:ring-blue-300`
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 focus:ring-slate-300"
            )} aria-current="page">
              My Dashboard
            </NavLink>
          )}
          {isAuthenticated && user?.role === 'provider' && (
            <NavLink to="/provider-dashboard" className={({ isActive }) => cn(
              linkBase,
              isActive
                ? `${activeClass} focus:ring-blue-300`
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 focus:ring-slate-300"
            )} aria-current="page">
              Clinic Dashboard
            </NavLink>
          )}
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          {/* Search Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="hidden md:flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            <Search className="h-4 w-4" />
            <span className="text-sm">Search</span>
          </Button>

          {/* Auth Section */}
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-3 px-4 py-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all duration-200">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-sm">
                    <span className="text-white font-semibold text-sm">
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </span>
                  </div>
                  <div className="text-left hidden sm:block">
                    <div className="font-medium text-sm">{user?.firstName} {user?.lastName}</div>
                    <div className="text-xs text-slate-500 capitalize">{user?.role}</div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="px-3 py-2 border-b border-slate-100">
                  <div className="font-medium text-sm">{user?.firstName} {user?.lastName}</div>
                  <div className="text-xs text-slate-500 capitalize">{user?.role}</div>
                </div>
                <DropdownMenuItem onClick={() => navigate(user?.role === 'patient' ? '/patient-dashboard' : '/provider-dashboard')} className="cursor-pointer">
                  <User className="h-4 w-4 mr-3" />
                  <div>
                    <div className="font-medium">My Dashboard</div>
                    <div className="text-xs text-slate-500">View your dashboard</div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:text-red-600">
                  <LogOut className="h-4 w-4 mr-3" />
                  <div>
                    <div className="font-medium">Sign Out</div>
                    <div className="text-xs text-slate-500">End your session</div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm" className="hidden sm:flex">
                <Link to="/auth">Sign In</Link>
              </Button>
              <Button asChild size="sm" className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md">
                <Link to="/auth">Create Account</Link>
              </Button>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMobileMenu}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      {isSearchOpen && (
        <div className="border-t bg-white/95 backdrop-blur-sm">
          <div className="container px-6 py-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search appointments, messages, protocols..."
                  className="pl-10 border-slate-200 focus:border-blue-300 focus:ring-blue-200"
                />
              </div>
              <Button variant="outline" size="sm" onClick={() => setIsSearchOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t bg-white/95 backdrop-blur-sm">
          <div className="container px-6 py-4 space-y-3">
            <NavLink
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) => cn(
                "block px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                isActive
                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              )}
            >
              Home
            </NavLink>
            {isAuthenticated && user?.role === 'patient' && (
              <NavLink
                to="/patient-dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) => cn(
                  "block px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                )}
              >
                My Dashboard
              </NavLink>
            )}
            {isAuthenticated && user?.role === 'provider' && (
              <NavLink
                to="/provider-dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) => cn(
                  "block px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                )}
              >
                Clinic Dashboard
              </NavLink>
            )}
            <div className="border-t pt-3 mt-3 space-y-2">
              {isAuthenticated ? (
                <Button
                  variant="outline"
                  onClick={handleLogout}
                  className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4 mr-3" />
                  Sign Out
                </Button>
              ) : (
                <div className="space-y-2">
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/auth">Sign In</Link>
                  </Button>
                  <Button asChild className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white">
                    <Link to="/auth">Create Account</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden" role="contentinfo">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }}></div>
      </div>

      <div className="relative">
        {/* Main Footer Content */}
        <div className="container py-16 px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Brand Section */}
            <div className="lg:col-span-4 space-y-6">
              <div className="flex items-center gap-3">
                <Logo width={40} height={40} variant="light" showText={true} />
              </div>
              <p className="text-slate-300 leading-relaxed max-w-md">
                Advanced IVF care management platform connecting patients and providers with secure, intuitive tools for better fertility outcomes.
              </p>

              {/* Feature Highlights */}
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                    <Shield className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">HIPAA Compliant</div>
                    <div className="text-xs text-slate-400">Secure & Private</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                    <Clock className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">Real-time Updates</div>
                    <div className="text-xs text-slate-400">Always Current</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Sections */}
            <div className="lg:col-span-5 grid gap-8 md:grid-cols-3">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">For Patients</h3>
                <ul className="text-sm text-slate-300 space-y-3">
                  <li>
                    <Link to="/auth" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/auth" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Create Account
                    </Link>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      How it Works
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Success Stories
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">For Providers</h3>
                <ul className="text-sm text-slate-300 space-y-3">
                  <li>
                    <Link to="/auth" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Provider Login
                    </Link>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Clinic Setup
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Resources
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Training
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Support</h3>
                <ul className="text-sm text-slate-300 space-y-3">
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Help Center
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Contact Us
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Privacy Policy
                    </a>
                  </li>
                  <li>
                    <a href="#" className="hover:text-white transition-colors duration-200 flex items-center gap-2 group">
                      <div className="h-1 w-1 rounded-full bg-slate-500 group-hover:bg-white transition-colors"></div>
                      Terms of Service
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Newsletter Signup */}
            <div className="lg:col-span-3 space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Stay Updated</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Get the latest fertility care insights and platform updates delivered to your inbox.
                </p>
              </div>
              <div className="space-y-3">
                <Input
                  placeholder="Enter your email"
                  className="bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400"
                />
                <Button className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white">
                  Subscribe
                </Button>
              </div>
              <div className="flex items-center gap-4 pt-4">
                <a href="#" className="text-slate-400 hover:text-white transition-colors duration-200">
                  <Users className="h-5 w-5" />
                </a>
                <a href="#" className="text-slate-400 hover:text-white transition-colors duration-200">
                  <Heart className="h-5 w-5" />
                </a>
                <a href="#" className="text-slate-400 hover:text-white transition-colors duration-200">
                  <Shield className="h-5 w-5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-700/50 bg-slate-900/50">
          <div className="container py-6 px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
                <p className="text-sm text-slate-400">
                  © {currentYear} FertilityFlow. All rights reserved.
                </p>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                    HIPAA Compliant
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                    End-to-End Encrypted
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm text-slate-400">
                <a href="#" className="hover:text-white transition-colors duration-200">Privacy</a>
                <a href="#" className="hover:text-white transition-colors duration-200">Terms</a>
                <a href="#" className="hover:text-white transition-colors duration-200">Help</a>
                <a href="#" className="hover:text-white transition-colors duration-200">Status</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function MainLayout() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
