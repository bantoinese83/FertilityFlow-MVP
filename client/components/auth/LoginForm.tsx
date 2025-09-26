import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, Mail, Lock, User, Stethoscope, CheckCircle2 } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
}

export function LoginForm({ onSuccess, onSwitchToRegister }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState<string | null>(null);
  const { login } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      toast({
        title: 'Success',
        description: 'Logged in successfully',
      });
      onSuccess?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Login failed',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-8 flex justify-center">
          <Logo width={80} height={80} showText={false} />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Welcome Back</h2>
        <p className="text-gray-600 text-lg">
          Sign in to continue your fertility journey
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Email Field */}
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium text-gray-700">
            Email Address
          </Label>
          <div className="relative">
            <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
              isFocused === 'email' ? 'text-blue-500' : 'text-gray-400'
            }`}>
              <Mail className="h-5 w-5" />
            </div>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              className={`pl-10 h-12 border-2 transition-all duration-200 ${
                errors.email
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused === 'email'
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
              }`}
              {...register('email')}
              disabled={isLoading}
              onFocus={() => setIsFocused('email')}
              onBlur={() => setIsFocused(null)}
            />
          </div>
          {errors.email && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.email.message}
            </div>
          )}
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-medium text-gray-700">
            Password
          </Label>
          <div className="relative">
            <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
              isFocused === 'password' ? 'text-blue-500' : 'text-gray-400'
            }`}>
              <Lock className="h-5 w-5" />
            </div>
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              className={`pl-10 pr-10 h-12 border-2 transition-all duration-200 ${
                errors.password
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused === 'password'
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
              }`}
              {...register('password')}
              disabled={isLoading}
              onFocus={() => setIsFocused('password')}
              onBlur={() => setIsFocused(null)}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.password && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.password.message}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full h-12 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200"
          disabled={isLoading}
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              Signing in...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Sign in
            </div>
          )}
        </Button>
      </form>

      {/* Switch to Register */}
      {onSwitchToRegister && (
        <div className="text-center pt-4 border-t border-gray-100">
          <p className="text-gray-600 text-sm mb-3">New to FertilityFlow?</p>
          <Button
            variant="outline"
            onClick={onSwitchToRegister}
            className="w-full h-11 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200"
            disabled={isLoading}
          >
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Create New Account
            </div>
          </Button>
        </div>
      )}
    </div>
  );
}
