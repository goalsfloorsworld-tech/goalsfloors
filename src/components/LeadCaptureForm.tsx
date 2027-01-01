"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { supabaseClient } from "@/lib/supabase";
import { User, Phone, Mail, MapPin, ArrowRight, ShieldCheck, CheckCircle2, Lock } from "lucide-react";

interface LeadCaptureFormProps {
  productName: string;
  onClose: () => void;
}

export default function LeadCaptureForm({ productName, onClose }: LeadCaptureFormProps) {
  const { isLoaded, isSignedIn, user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: ""
  });
  const [isNameReadOnly, setIsNameReadOnly] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [timeLeft, setTimeLeft] = useState(180);
  const [isExpired, setIsExpired] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [submittedAsExpired, setSubmittedAsExpired] = useState(false);

  useEffect(() => {
    // Generate or retrieve persistent secure fake coupon code
    const storedStateStr = localStorage.getItem("goalsfloors_offer_state");
    let startedAt = Date.now();
    let code = "30%GOALSFLOORS-" + Math.random().toString(36).substring(2, 12).toUpperCase();

    if (storedStateStr) {
      const storedState = JSON.parse(storedStateStr);
      // Check if 24 hours have passed to reset
      if (Date.now() - storedState.startedAt >= 24 * 60 * 60 * 1000) {
        localStorage.removeItem("goalsfloors_offer_state");
        localStorage.setItem("goalsfloors_offer_state", JSON.stringify({ startedAt, code }));
      } else {
        startedAt = storedState.startedAt;
        code = storedState.code;
      }
    } else {
      localStorage.setItem("goalsfloors_offer_state", JSON.stringify({ startedAt, code }));
    }

    setCouponCode(code);

    const checkTime = () => {
      const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, 180 - elapsedSeconds);
      setTimeLeft(remaining);
      
      if (remaining <= 0) {
        setIsExpired(true);
      }
    };

    checkTime(); // Initial check
    setIsInitializing(false);

    const timer = setInterval(() => {
      checkTime();
      if (Math.floor((Date.now() - startedAt) / 1000) >= 180) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      setFormData(prev => ({
        ...prev,
        email: user.primaryEmailAddress?.emailAddress || prev.email
      }));

      // Fetch from public.profiles
      const fetchProfile = async () => {
        try {
          const { data, error } = await supabaseClient
            .from("profiles")
            .select("full_name, phone_number")
            .eq("id", user.id)
            .single();

          if (data && !error) {
            setFormData(prev => ({
              ...prev,
              name: data.full_name || prev.name,
              phone: data.phone_number || prev.phone
            }));
            
            if (data.full_name) {
              setIsNameReadOnly(true);
            }
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      };

      fetchProfile();
    }
  }, [isLoaded, isSignedIn, user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    if (name === "phone") {
      const cleaned = value.replace(/\D/g, "").slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: cleaned }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (formData.phone.length !== 10) {
      setError("Please enter a valid 10-digit phone number.");
      setIsSubmitting(false);
      return;
    }

    setSubmittedAsExpired(isExpired);

    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        company: "",
        message: "VIP Consultation Request from AI Chat.",
        interest: productName,
        source: "AI_Chat",
        discountStatus: isExpired ? "Expired - No Discount" : "Valid - 30% Off"
      };

      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        setIsSubmitting(false);
        setIsSubmitted(true);
      } else {
        throw new Error(result.error || "Something went wrong.");
      }
    } catch (err) {
      console.error("Submission Error:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to send request.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  };

  const getInputClass = (value: string, isReadOnly: boolean = false) => {
    const baseClass = "w-full pl-11 pr-4 py-3 border text-sm transition-all rounded-xl outline-none text-[var(--ga-ink)] placeholder:text-[#877c8b]";
    if (isReadOnly) {
      return `${baseClass} bg-[var(--ga-soft)] border-[var(--ga-line)] cursor-not-allowed opacity-80`;
    }
    if (value && value.trim() !== "") {
      return `${baseClass} bg-white border-[var(--ga-main)]/50 focus:border-[var(--ga-main)]`;
    }
    return `${baseClass} bg-white border-[#d9cfd9] focus:border-[var(--ga-main)]`;
  };

  if (isSubmitted) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-white">
        <div className="mx-auto w-24 h-24 mb-6 relative">
          <div className="absolute inset-0 bg-[var(--ga-tint)] rounded-full animate-ping"></div>
          <div className="relative z-10 w-full h-full bg-white border border-[var(--ga-main)]/40 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-[var(--ga-main)]" />
          </div>
        </div>
        {submittedAsExpired ? (
          <>
            <h3 className="text-2xl font-bold text-[var(--ga-ink)] mb-3">Request Received</h3>
            <p className="text-[var(--ga-muted)] text-sm mb-6 leading-relaxed">
              Our expert consultant will contact you within 24 hours regarding your project.
            </p>
          </>
        ) : (
          <>
            <h3 className="text-2xl font-bold text-[var(--ga-ink)] mb-3">VIP Access Granted</h3>
            <p className="text-[var(--ga-muted)] text-sm mb-6 leading-relaxed">
              Your 30% discount code is secured. Our expert consultant will call you within 24 hours regarding {productName}.
            </p>
          </>
        )}
        <button
          onClick={onClose}
          className="w-full bg-[var(--ga-main)] hover:brightness-110 text-white font-bold py-3 rounded-full transition"
        >
          Return to Chat
        </button>
      </div>
    );
  }

  return (
    <div 
      className="h-full flex flex-col bg-white relative overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin]"
      data-lenis-prevent="true"
    >
      <div className="flex-1 px-5 py-6 z-10">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-[var(--ga-ink)] tracking-tight mb-2">Claim Your Offer</h2>
          <p className="text-[var(--ga-muted)] text-sm">Fill in your details to secure your 30% VIP discount for {productName}.</p>
        </div>

        {/* Fake Secure Coupon Box */}
        <div className="mb-6 space-y-1">
          {isInitializing ? (
            <div className="bg-[var(--ga-soft)] border border-[var(--ga-line)] p-4 rounded-lg flex justify-center items-center h-[76px] animate-pulse">
              <span className="text-[var(--ga-muted)] text-xs font-mono">Generating secure environment...</span>
            </div>
          ) : (
            <>
              <div className={`select-none pointer-events-none overflow-hidden whitespace-nowrap text-ellipsis bg-white border border-dashed p-2.5 rounded-xl flex justify-center items-center gap-2 transition-colors ${isExpired ? 'border-red-400 text-red-700' : 'border-green-600/60 text-green-700'}`}>
                <Lock className="w-4 h-4 shrink-0" />
                <span className="font-mono text-sm tracking-wider font-bold">
                  {couponCode.slice(0, -4)}
                  <span className={isExpired ? "" : "blur-[4px] transition-all"}>{couponCode.slice(-4)}</span>
                </span>
              </div>
              <div className="flex flex-col items-center justify-center gap-1 text-center">
                {isExpired ? (
                  <p className="text-xs text-red-700 flex items-center justify-center gap-1 leading-relaxed">
                    Offer Expired. New code will generate after 24 hours, but you can still fill the form without the 30% VIP discount.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-green-700 flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Unique secure code auto-applied to your session.
                    </p>
                    <p className="text-xs font-bold text-[var(--ga-main)] animate-pulse mt-1">
                      Code expires in {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </p>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-300 text-red-700 text-sm rounded-xl text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[var(--ga-ink)]">Full Name <span className="text-[var(--ga-main)]">*</span></label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-[var(--ga-muted)]" />
              </div>
              <input 
                name="name" 
                value={formData.name} 
                onChange={handleInputChange} 
                type="text" 
                required 
                readOnly={isNameReadOnly}
                className={getInputClass(formData.name, isNameReadOnly)} 
                placeholder="John Doe" 
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[var(--ga-ink)]">Phone Number <span className="text-[var(--ga-main)]">*</span></label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Phone className="h-4 w-4 text-[var(--ga-muted)]" />
              </div>
              <input 
                name="phone" 
                value={formData.phone} 
                onChange={handleInputChange} 
                type="tel" 
                required 
                className={getInputClass(formData.phone)} 
                placeholder="10-digit mobile number" 
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[var(--ga-ink)] flex justify-between">
              <span>Email Address</span>
              <span className="text-[var(--ga-muted)] font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Mail className="h-4 w-4 text-[var(--ga-muted)]" />
              </div>
              <input 
                name="email" 
                value={formData.email} 
                onChange={handleInputChange} 
                type="email" 
                className={getInputClass(formData.email)} 
                placeholder="john@example.com" 
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[var(--ga-ink)] flex justify-between">
              <span>Project Address</span>
              <span className="text-[var(--ga-muted)] font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <MapPin className="h-4 w-4 text-[var(--ga-muted)]" />
              </div>
              <input 
                name="address" 
                value={formData.address} 
                onChange={handleInputChange} 
                type="text" 
                className={getInputClass(formData.address)} 
                placeholder="For accurate routing to your nearest expert" 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting} 
            className={`w-full text-white font-bold text-[15px] py-3.5 mt-2 rounded-full transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${isExpired ? 'bg-[var(--ga-muted)] hover:brightness-110' : 'bg-[var(--ga-main)] hover:brightness-110'}`}
          >
            {isSubmitting ? "Submitting..." : isExpired ? "Submit Details" : "Claim 30% Off"}
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
