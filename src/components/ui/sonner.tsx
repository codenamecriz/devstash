"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface ToastIconProps {
  icon: LucideIcon
  className?: string
}

// Icon on a badge tinted with the icon's own color
const ToastIcon = ({ icon: Icon, className }: ToastIconProps) => (
  <span
    className={cn(
      "flex size-9 items-center justify-center rounded-full bg-current/15",
      className
    )}
  >
    <Icon className="mx-0! size-5" />
  </span>
)

// The app is dark-only (no theme provider), so the toaster is fixed to dark.
// The "!" utilities override Sonner's own styles, which are more specific.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: <ToastIcon icon={CircleCheckIcon} className="text-emerald-400" />,
        info: <ToastIcon icon={InfoIcon} className="text-blue-400" />,
        warning: <ToastIcon icon={TriangleAlertIcon} className="text-amber-400" />,
        error: <ToastIcon icon={OctagonXIcon} className="text-red-400" />,
        loading: <ToastIcon icon={Loader2Icon} className="[&_svg]:animate-spin" />,
      }}
      style={
        {
          "--width": "420px",
          // Lighter than the page and dialogs, so the toast stands out on both
          "--normal-bg": "var(--secondary)",
          "--normal-text": "var(--secondary-foreground)",
          "--normal-border": "var(--input)",
          "--border-radius": "var(--radius-xl)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "gap-3! text-[15px]! shadow-2xl! shadow-black/60!",
          icon: "size-9! mx-0!",
          success: "border-emerald-400/40!",
          info: "border-blue-400/40!",
          warning: "border-amber-400/40!",
          error: "border-red-400/40!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
