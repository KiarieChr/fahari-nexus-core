import React, { useState, useEffect } from "react";
import { Download, Monitor, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const PwaInstallBanner: React.FC<{ className?: string }> = ({ className }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);

  useEffect(() => {
    // Check if already in standalone mode
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handler);

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  if (isInstalled || !deferredPrompt || isDismissed) {
    return null;
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 select-none animate-in fade-in",
        className
      )}
    >
      <Download className="size-3.5 shrink-0" />
      <button
        onClick={handleInstallClick}
        className="hover:underline cursor-pointer flex items-center gap-1.5"
      >
        <span>Install App</span>
      </button>
      <button
        onClick={() => setIsDismissed(true)}
        className="text-white/60 hover:text-white ml-1 cursor-pointer"
        title="Dismiss"
      >
        <X className="size-3" />
      </button>
    </div>
  );
};
