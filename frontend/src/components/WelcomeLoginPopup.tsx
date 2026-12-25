"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { IoCloseOutline } from "react-icons/io5";
import OtpVerifyForm from "@/components/auth/OtpVerifyForm";
import { Jost } from "@/lib/fonts";
import {
  CUSTOMER_AUTH_CHANGED_EVENT,
  fetchCustomerMe,
  sendLoginOtp,
} from "@/lib/customerAuth";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const POPUP_IMAGE =
  "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/gift-for-her.png";
const DISMISS_KEY = "welcome_login_popup_dismissed";

export default function WelcomeLoginPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [devHint, setDevHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);

  const isHomePage = pathname === "/";

  const dismiss = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isHomePage) return;

    let cancelled = false;
    let timerId: number | undefined;

    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Continue if sessionStorage is unavailable
    }

    fetchCustomerMe()
      .then((customer) => {
        if (cancelled || customer) return;
        timerId = window.setTimeout(() => {
          if (!cancelled) setOpen(true);
        }, 1200);
      })
      .catch(() => {
        // Skip popup if auth check fails
      });

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isHomePage]);

  useEffect(() => {
    const onAuthChanged = () => {
      fetchCustomerMe()
        .then((customer) => {
          if (customer) setOpen(false);
        })
        .catch(() => {});
    };
    window.addEventListener(CUSTOMER_AUTH_CHANGED_EVENT, onAuthChanged);
    return () =>
      window.removeEventListener(CUSTOMER_AUTH_CHANGED_EVENT, onAuthChanged);
  }, []);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, dismiss]);

  if (!open || !isHomePage) return null;

  const handleSendOtp = async (event: FormEvent) => {
    event.preventDefault();
    if (submitLock.current || isSubmitting) return;

    const digits = phoneInput.replace(/\D/g, "").slice(-10);
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    setError(null);
    setDevHint(null);
    submitLock.current = true;
    setIsSubmitting(true);

    try {
      const result = await sendLoginOtp(digits);
      setNormalizedPhone(result.phone ?? `+91${digits}`);
      if (result.devOtp) {
        setDevHint(`Dev mode OTP: ${result.devOtp}`);
      }
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`${jost.className} fixed inset-0 z-[100] flex items-end justify-center p-0 md:items-center md:p-4`}
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-pointer bg-black/50 backdrop-blur-[1px]"
        onClick={dismiss}
        aria-label="Close popup"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-login-title"
        className="animate-slide-up-mobile relative z-10 grid max-h-[90dvh] w-full max-w-3xl overflow-y-auto bg-white shadow-2xl md:max-h-none md:grid-cols-[45%_55%] md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-300 bg-white/90 text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-950"
          aria-label="Close"
        >
          <IoCloseOutline className="text-lg" aria-hidden="true" />
        </button>

        <div className="relative h-52 w-full bg-zinc-100 md:h-auto md:min-h-[420px]">
          <Image
            src={getOptimizedImageSrc(POPUP_IMAGE, 900, 90)}
            alt="Amit Ornaments fine jewelry"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 350px"
            quality={90}
            unoptimized={isImageKitUrl(POPUP_IMAGE)}
          />
        </div>

        <div className="flex flex-col justify-center px-6 py-8 text-center sm:px-10 sm:py-12">
          <h2
            id="welcome-login-title"
            className="text-2xl font-normal tracking-wide text-zinc-950 sm:text-3xl"
          >
            {step === "phone" ? "Join our family" : "Verify OTP"}
          </h2>

          <p className="mx-auto mt-2.5 max-w-xs text-xs font-light leading-relaxed text-zinc-500 sm:text-sm">
            {step === "phone"
              ? "Sign up to get all the latest jewellery news, website updates, offers and promos."
              : `Enter the verification code sent to ${normalizedPhone}.`}
          </p>

          {step === "phone" ? (
            <form
              onSubmit={handleSendOtp}
              className="mx-auto mt-6 w-full max-w-xs space-y-3"
              noValidate
            >
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="Phone Number"
                value={phoneInput}
                onChange={(e) => {
                  let digits = e.target.value.replace(/\D/g, "");
                  if (digits.length > 10 && digits.startsWith("91")) {
                    digits = digits.slice(2);
                  } else if (digits.length > 10 && digits.startsWith("0")) {
                    digits = digits.slice(1);
                  }
                  setPhoneInput(digits.slice(0, 10));
                }}
                disabled={isSubmitting}
                className="w-full rounded-none border border-zinc-300 bg-white px-4 py-3 text-base font-light text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full cursor-pointer rounded-none bg-zinc-900 px-6 py-3 text-sm font-normal tracking-wide text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Get OTP"}
              </button>

              {error ? (
                <p className="text-xs font-light text-red-600" role="alert">
                  {error}
                </p>
              ) : null}

              <label className="flex cursor-pointer items-center justify-center gap-2 pt-2 text-xs font-light text-zinc-600">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                  className="h-3.5 w-3.5 accent-zinc-900"
                />
                <span>Get notifications on WhatsApp</span>
              </label>
            </form>
          ) : (
            <div className="mx-auto mt-6 w-full max-w-xs text-left">
              {devHint ? (
                <p className="mb-3 text-center text-xs font-light text-amber-800">
                  {devHint}
                </p>
              ) : null}
              <OtpVerifyForm
                phone={normalizedPhone}
                onSuccess={() => {
                  dismiss();
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
