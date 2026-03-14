"use client";

import { useEffect, useState, FormEvent } from "react";

/**
 * Contact Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "Get in Touch",
 *   subtitle: "We'd love to hear from you. Send us a message.",
 *   variant: "default" | "split" | "minimal",
 *   accentColor: "#00d4ff",
 *   fields: ["name", "email", "message"],
 *   submitText: "Send Message",
 *   successMessage: "Thanks for reaching out!",
 *   showSocialLinks: true
 * }
 */
export interface ContactSchema {
  /** Section headline */
  title?: string;
  /** Section subtitle */
  subtitle?: string;
  /** Layout variant */
  variant?: "default" | "split" | "minimal";
  /** Custom accent color (hex) */
  accentColor?: string;
  /** Submit button text */
  submitText?: string;
  /** Success message after submission */
  successMessage?: string;
  /** Show social/contact info sidebar */
  showContactInfo?: boolean;
  /** Contact email to display */
  contactEmail?: string;
  /** Contact phone to display */
  contactPhone?: string;
  /** Company address */
  address?: string;
}

interface FormData {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

interface ContactProps extends ContactSchema {
  className?: string;
  onSubmit?: (data: FormData) => Promise<void> | void;
}

export default function Contact({
  title = "Get in Touch",
  subtitle = "Have a question or want to work together? We'd love to hear from you.",
  variant = "default",
  accentColor = "#00d4ff",
  submitText = "Send Message",
  successMessage = "Thank you for your message! We'll get back to you soon.",
  showContactInfo = true,
  contactEmail = "hello@example.com",
  contactPhone = "+1 (555) 123-4567",
  address = "123 Innovation Street, Tech City, TC 12345",
  className = "",
  onSubmit,
}: ContactProps) {
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required";
    } else if (formData.message.trim().length < 10) {
      newErrors.message = "Message must be at least 10 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);
    
    try {
      if (onSubmit) {
        await onSubmit(formData);
      } else {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      setIsSuccess(true);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const inputClasses = (fieldName: string) => `
    w-full px-5 py-4 rounded-xl
    bg-zinc-900/60 backdrop-blur-sm
    border transition-all duration-300
    text-white placeholder-zinc-500
    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0a0a0a]
    ${errors[fieldName as keyof FormErrors] 
      ? "border-red-500/50 focus:border-red-500 focus:ring-red-500/20" 
      : focusedField === fieldName
        ? `border-[${accentColor}]/60`
        : "border-zinc-700/50 hover:border-zinc-600/50"
    }
  `;

  const renderFormField = (
    name: keyof FormData,
    label: string,
    type: "text" | "email" | "textarea",
    placeholder: string,
    required: boolean
  ) => (
    <div className="relative group">
      <label 
        htmlFor={name}
        className="block text-sm font-medium text-zinc-300 mb-2 tracking-wide"
      >
        {label}
        {required && <span className="ml-1" style={{ color: accentColor }}>*</span>}
      </label>
      
      {type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          value={formData[name]}
          onChange={handleInputChange}
          onFocus={() => setFocusedField(name)}
          onBlur={() => setFocusedField(null)}
          placeholder={placeholder}
          rows={5}
          className={`${inputClasses(name)} resize-none`}
          style={{
            borderColor: focusedField === name ? `${accentColor}60` : undefined,
          }}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={formData[name]}
          onChange={handleInputChange}
          onFocus={() => setFocusedField(name)}
          onBlur={() => setFocusedField(null)}
          placeholder={placeholder}
          className={inputClasses(name)}
          style={{
            borderColor: focusedField === name ? `${accentColor}60` : undefined,
          }}
        />
      )}
      
      {/* Error message */}
      {errors[name] && (
        <p className="mt-2 text-sm text-red-400 flex items-center gap-1.5">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {errors[name]}
        </p>
      )}
      
      {/* Focus glow effect */}
      <div 
        className={`
          absolute -inset-px rounded-xl opacity-0 pointer-events-none
          transition-opacity duration-300 blur-sm -z-10
          ${focusedField === name ? "opacity-100" : ""}
        `}
        style={{ background: `radial-gradient(circle at center, ${accentColor}20 0%, transparent 70%)` }}
      />
    </div>
  );

  const renderContactInfo = () => (
    <div className="space-y-8">
      {/* Email */}
      <div className="group">
        <div 
          className="flex items-start gap-4 p-4 rounded-xl transition-all duration-300 hover:bg-zinc-900/40"
        >
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: `linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}10 100%)`,
              border: `1px solid ${accentColor}20`
            }}
          >
            <svg className="w-5 h-5" style={{ color: accentColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-medium text-zinc-400 mb-1">Email</h4>
            <a 
              href={`mailto:${contactEmail}`}
              className="text-white hover:underline transition-colors"
              style={{ color: accentColor }}
            >
              {contactEmail}
            </a>
          </div>
        </div>
      </div>

      {/* Phone */}
      <div className="group">
        <div 
          className="flex items-start gap-4 p-4 rounded-xl transition-all duration-300 hover:bg-zinc-900/40"
        >
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: `linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}10 100%)`,
              border: `1px solid ${accentColor}20`
            }}
          >
            <svg className="w-5 h-5" style={{ color: accentColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-medium text-zinc-400 mb-1">Phone</h4>
            <a 
              href={`tel:${contactPhone}`}
              className="text-white hover:underline transition-colors"
              style={{ color: accentColor }}
            >
              {contactPhone}
            </a>
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="group">
        <div 
          className="flex items-start gap-4 p-4 rounded-xl transition-all duration-300 hover:bg-zinc-900/40"
        >
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
            style={{ 
              background: `linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}10 100%)`,
              border: `1px solid ${accentColor}20`
            }}
          >
            <svg className="w-5 h-5" style={{ color: accentColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-medium text-zinc-400 mb-1">Address</h4>
            <p className="text-white">{address}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderForm = () => (
    <form onSubmit={handleSubmit} className="space-y-6">
      {isSuccess ? (
        <div 
          className="text-center py-12 px-8 rounded-2xl"
          style={{ background: `${accentColor}10` }}
        >
          <div 
            className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${accentColor}30 0%, ${accentColor}10 100%)` }}
          >
            <svg className="w-8 h-8" style={{ color: accentColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Message Sent!</h3>
          <p className="text-zinc-400">{successMessage}</p>
          <button
            type="button"
            onClick={() => setIsSuccess(false)}
            className="mt-6 px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 hover:scale-[1.02]"
            style={{ 
              color: accentColor,
              border: `1px solid ${accentColor}40`
            }}
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <>
          {/* Name & Email Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {renderFormField("name", "Your Name", "text", "John Doe", true)}
            {renderFormField("email", "Email Address", "email", "john@example.com", true)}
          </div>

          {/* Subject */}
          {renderFormField("subject", "Subject", "text", "How can we help?", false)}

          {/* Message */}
          {renderFormField("message", "Message", "textarea", "Tell us about your project, question, or idea...", true)}

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-semibold tracking-wide overflow-hidden rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              style={{ 
                background: `linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%)`,
                color: "#0a0a0a"
              }}
            >
              {/* Animated background shimmer */}
              <span 
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{
                  background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)`,
                  transform: "translateX(-100%)",
                  animation: isSubmitting ? "none" : "shimmer 2s infinite"
                }}
              />
              <span className="relative z-10 flex items-center gap-2">
                {isSubmitting ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    {submitText}
                    <svg 
                      className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </span>
            </button>
          </div>
        </>
      )}
    </form>
  );

  return (
    <section className={`relative py-24 lg:py-32 overflow-hidden ${className}`}>
      {/* Atmospheric Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Gradient mesh - top left */}
        <div 
          className="absolute -top-1/4 -left-1/4 w-[600px] h-[600px] rounded-full opacity-15 blur-[100px]"
          style={{ background: `radial-gradient(circle, ${accentColor}30 0%, transparent 70%)` }}
        />
        
        {/* Gradient mesh - bottom right */}
        <div 
          className="absolute -bottom-1/4 -right-1/4 w-[500px] h-[500px] rounded-full opacity-10 blur-[80px]"
          style={{ background: `radial-gradient(circle, ${accentColor}20 0%, transparent 70%)` }}
        />

        {/* Grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `
              linear-gradient(${accentColor}15 1px, transparent 1px),
              linear-gradient(90deg, ${accentColor}15 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}
        />

        {/* Noise texture */}
        <div className="absolute inset-0 opacity-[0.12] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16 lg:mb-20">
          <h2 
            className={`
              text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white
              transition-all duration-700 ease-out
              ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
            `}
          >
            {title}
          </h2>
          {subtitle && (
            <p 
              className={`
                mt-4 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto font-light
                transition-all duration-700 ease-out
                ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
              `}
              style={{ transitionDelay: "100ms" }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {/* Content Grid */}
        <div 
          className={`
            ${variant === "split" ? "grid lg:grid-cols-2 gap-12 lg:gap-16" : "max-w-2xl mx-auto"}
            transition-all duration-700 ease-out
            ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
          `}
          style={{ transitionDelay: "200ms" }}
        >
          {/* Contact Form */}
          <div 
            className={`
              p-8 rounded-2xl
              bg-zinc-900/50 backdrop-blur-md
              border border-zinc-800/50
              ${variant === "split" ? "" : "w-full"}
            `}
          >
            {/* Form card accent line */}
            <div 
              className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-px rounded-full"
              style={{ background: `linear-gradient(90deg, transparent, ${accentColor}60, transparent)` }}
            />
            
            {renderForm()}
          </div>

          {/* Contact Info (split variant) */}
          {variant === "split" && showContactInfo && (
            <div className="lg:pl-8">
              <div className="mb-8">
                <h3 
                  className="text-xl font-semibold text-white mb-3"
                >
                  Contact Information
                </h3>
                <p className="text-zinc-400 font-light">
                  Reach out directly or fill out the form and we&apos;ll get back to you within 24 hours.
                </p>
              </div>
              {renderContactInfo()}
              
              {/* Decorative element */}
              <div 
                className="mt-12 p-6 rounded-xl border"
                style={{ 
                  background: `${accentColor}05`,
                  borderColor: `${accentColor}20`
                }}
              >
                <p className="text-sm text-zinc-400 font-light">
                  <span style={{ color: accentColor }}>Tip:</span> For urgent matters, call us directly. We typically respond to emails within 24 hours.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom accent line */}
        <div 
          className={`
            mt-20 h-px w-full max-w-md mx-auto
            transition-all duration-1000 ease-out
            ${mounted ? "opacity-100" : "opacity-0"}
          `}
          style={{ 
            transitionDelay: "600ms",
            background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`
          }}
        />
      </div>

      {/* CSS Keyframes for shimmer animation */}
      <style jsx>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </section>
  );
}