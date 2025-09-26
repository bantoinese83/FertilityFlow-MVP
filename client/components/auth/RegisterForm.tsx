import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Eye, EyeOff, Mail, Lock, User, Stethoscope, Phone, CheckCircle2,
  Building2, Check,
  Shield
} from 'lucide-react';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  role: z.enum(['patient', 'provider'], {
    errorMap: () => ({ message: 'Please select a role' }),
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

interface RegisterFormProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
}

export function RegisterForm({ onSuccess, onSwitchToLogin }: RegisterFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isFocused, setIsFocused] = useState<string | null>(null);
  const { register: registerUser } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { level: 0, label: '', color: '' };
    if (password.length < 8) return { level: 1, label: 'Weak', color: 'bg-red-500' };
    if (password.length < 12) return { level: 2, label: 'Fair', color: 'bg-yellow-500' };
    if (password.match(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)) return { level: 3, label: 'Good', color: 'bg-blue-500' };
    return { level: 4, label: 'Strong', color: 'bg-emerald-500' };
  };

  const passwordStrength = getPasswordStrength(watch('password') || '');

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    try {
      const { confirmPassword, ...userData } = data;
      await registerUser({
        email: userData.email,
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        phone: userData.phone,
        role: userData.role,
      });
      toast({
        title: 'Success',
        description: 'Account created successfully',
      });
      onSuccess?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Registration failed',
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
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Join FertilityFlow</h2>
        <p className="text-gray-600 text-lg">
          Create your account to start your journey
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Name Fields */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-sm font-medium text-gray-700">
              First Name
            </Label>
            <div className="relative">
              <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
                isFocused === 'firstName' ? 'text-blue-500' : 'text-gray-400'
              }`}>
                <User className="h-5 w-5" />
              </div>
              <Input
                id="firstName"
                placeholder="John"
                className={`pl-10 h-11 border-2 transition-all duration-200 ${
                  errors.firstName
                    ? 'border-red-300 focus:border-red-500'
                    : isFocused === 'firstName'
                      ? 'border-blue-500 ring-2 ring-blue-100'
                      : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
                }`}
                {...register('firstName')}
                disabled={isLoading}
                onFocus={() => setIsFocused('firstName')}
                onBlur={() => setIsFocused(null)}
              />
            </div>
            {errors.firstName && (
              <div className="flex items-center gap-2 text-red-600 text-sm">
                <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                  <div className="h-1 w-1 rounded-full bg-red-600"></div>
                </div>
                {errors.firstName.message}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName" className="text-sm font-medium text-gray-700">
              Last Name
            </Label>
            <div className="relative">
              <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
                isFocused === 'lastName' ? 'text-blue-500' : 'text-gray-400'
              }`}>
                <User className="h-5 w-5" />
              </div>
              <Input
                id="lastName"
                placeholder="Doe"
                className={`pl-10 h-11 border-2 transition-all duration-200 ${
                  errors.lastName
                    ? 'border-red-300 focus:border-red-500'
                    : isFocused === 'lastName'
                      ? 'border-blue-500 ring-2 ring-blue-100'
                      : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
                }`}
                {...register('lastName')}
                disabled={isLoading}
                onFocus={() => setIsFocused('lastName')}
                onBlur={() => setIsFocused(null)}
              />
            </div>
            {errors.lastName && (
              <div className="flex items-center gap-2 text-red-600 text-sm">
                <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                  <div className="h-1 w-1 rounded-full bg-red-600"></div>
                </div>
                {errors.lastName.message}
              </div>
            )}
          </div>
        </div>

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
              placeholder="john@example.com"
              className={`pl-10 h-11 border-2 transition-all duration-200 ${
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

        {/* Phone Field */}
        <div className="space-y-2">
          <Label htmlFor="phone" className="text-sm font-medium text-gray-700">
            Phone Number <span className="text-gray-400 font-normal">(Optional)</span>
          </Label>
          <div className="relative">
            <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
              isFocused === 'phone' ? 'text-blue-500' : 'text-gray-400'
            }`}>
              <Phone className="h-5 w-5" />
            </div>
            <Input
              id="phone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              className={`pl-10 h-11 border-2 transition-all duration-200 ${
                errors.phone
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused === 'phone'
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
              }`}
              {...register('phone')}
              disabled={isLoading}
              onFocus={() => setIsFocused('phone')}
              onBlur={() => setIsFocused(null)}
            />
          </div>
          {errors.phone && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.phone.message}
            </div>
          )}
        </div>

        {/* Role Selection */}
        <div className="space-y-2">
          <Label htmlFor="role" className="text-sm font-medium text-gray-700">
            I am a
          </Label>
          <Select
            value={watch('role') || ''}
            onValueChange={(value) => setValue('role', value as 'patient' | 'provider')}
            disabled={isLoading}
          >
            <SelectTrigger className={`h-11 border-2 transition-all duration-200 ${
              errors.role
                ? 'border-red-300 focus:border-red-500'
                : isFocused === 'role'
                  ? 'border-blue-500 ring-2 ring-blue-100'
                  : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
            }`}>
              <SelectValue placeholder="Select your role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="patient">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Patient
                </div>
              </SelectItem>
              <SelectItem value="provider">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  Healthcare Provider
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          {errors.role && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.role.message}
            </div>
          )}
        </div>

        {/* Password Field with Strength Indicator */}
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
              placeholder="Create a strong password"
              className={`pl-10 pr-10 h-11 border-2 transition-all duration-200 ${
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

          {/* Password Strength Indicator */}
          {watch('password') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Password strength:</span>
                <span className={`text-xs font-medium ${
                  passwordStrength.level === 1 ? 'text-red-600' :
                  passwordStrength.level === 2 ? 'text-yellow-600' :
                  passwordStrength.level === 3 ? 'text-blue-600' :
                  passwordStrength.level === 4 ? 'text-emerald-600' : 'text-gray-400'
                }`}>
                  {passwordStrength.label}
                </span>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      level <= passwordStrength.level
                        ? passwordStrength.color
                        : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {errors.password && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.password.message}
            </div>
          )}
        </div>

        {/* Confirm Password Field */}
        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
            Confirm Password
          </Label>
          <div className="relative">
            <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${
              isFocused === 'confirmPassword' ? 'text-blue-500' : 'text-gray-400'
            }`}>
              <Lock className="h-5 w-5" />
            </div>
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              className={`pl-10 pr-10 h-11 border-2 transition-all duration-200 ${
                errors.confirmPassword
                  ? 'border-red-300 focus:border-red-500'
                  : isFocused === 'confirmPassword'
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-gray-200 hover:border-gray-300 focus:border-blue-500'
              }`}
              {...register('confirmPassword')}
              disabled={isLoading}
              onFocus={() => setIsFocused('confirmPassword')}
              onBlur={() => setIsFocused(null)}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <div className="h-4 w-4 rounded-full bg-red-100 flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-red-600"></div>
              </div>
              {errors.confirmPassword.message}
            </div>
          )}
          {/* Password Match Indicator */}
          {watch('password') && watch('confirmPassword') && (
            <div className="flex items-center gap-2 text-sm">
              <Check className={`h-4 w-4 ${watch('password') === watch('confirmPassword') ? 'text-emerald-600' : 'text-gray-400'}`} />
              <span className={watch('password') === watch('confirmPassword') ? 'text-emerald-600' : 'text-gray-500'}>
                {watch('password') === watch('confirmPassword') ? 'Passwords match' : 'Passwords do not match'}
              </span>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full h-12 bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200"
          disabled={isLoading}
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              Creating account...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Create Account
            </div>
          )}
        </Button>
      </form>

      {/* Switch to Login */}
      {onSwitchToLogin && (
        <div className="text-center pt-4 border-t border-gray-100">
          <p className="text-gray-600 text-sm mb-3">Already have an account?</p>
          <Button
            variant="outline"
            onClick={onSwitchToLogin}
            className="w-full h-11 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200"
            disabled={isLoading}
          >
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Sign In Instead
            </div>
          </Button>
        </div>
      )}
    </div>
  );
}
