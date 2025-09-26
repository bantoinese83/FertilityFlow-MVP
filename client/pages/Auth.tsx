import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import { ArrowLeft } from 'lucide-react';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl -translate-y-24 translate-x-24"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-emerald-400/20 to-blue-400/20 rounded-full blur-3xl translate-y-24 -translate-x-24"></div>

      <div className="relative min-h-screen flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-sm text-gray-600 font-medium">Secure Connection</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-md w-full">
          {/* Form container with enhanced styling */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl blur-xl"></div>
            <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-1">
              <div className="bg-white rounded-xl p-8">
                {isLogin ? (
                  <LoginForm
                    onSuccess={handleSuccess}
                    onSwitchToRegister={() => setIsLogin(false)}
                  />
                ) : (
                  <RegisterForm
                    onSuccess={handleSuccess}
                    onSwitchToLogin={() => setIsLogin(true)}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Enhanced security footer */}
          <div className="text-center mt-8">
            <div className="inline-flex items-center gap-4 px-6 py-3 bg-white/50 backdrop-blur-sm rounded-full border border-gray-200/50 shadow-sm">
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                <span className="font-medium">HIPAA Compliant</span>
              </div>
              <div className="w-px h-4 bg-gray-300"></div>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                <span className="font-medium">End-to-End Encrypted</span>
              </div>
              <div className="w-px h-4 bg-gray-300"></div>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <div className="h-2 w-2 rounded-full bg-purple-500"></div>
                <span className="font-medium">Secure Messaging</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
