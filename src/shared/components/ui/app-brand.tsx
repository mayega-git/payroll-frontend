import { BrandMark } from "@ksm/shared/components/ui/brand-mark";
import { cn } from "@ksm/shared/lib/utils";

/** True when this build is the HRM app (set via NEXT_PUBLIC_APP_VARIANT in next.config). */
export const isHrmApp = process.env.NEXT_PUBLIC_APP_VARIANT === "hrm";
/** True when this build is the Payroll (Paie) app. */
export const isPaieApp = process.env.NEXT_PUBLIC_APP_VARIANT === "paie";

/**
 * Horizontal brand lockup. The HRM app renders its full colour logo (icon + "KSM HRM"
 * wordmark baked in); every other app renders the orange mark + the given wordmark text.
 */
export function AppBrand({
  appName,
  className,
  logoClassName = "h-10",
  boxClassName = "h-[38px] w-[38px] rounded-xl",
  boxExtra,
  markClassName = "h-[22px] w-[22px]",
  textClassName = "font-serif text-[19px] font-semibold tracking-tight text-ink",
}: {
  appName: string;
  className?: string;
  logoClassName?: string;
  boxClassName?: string;
  boxExtra?: string;
  markClassName?: string;
  textClassName?: string;
}) {
  if (isHrmApp) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/hrm-logo.svg"
        alt={appName}
        className={cn("block w-auto select-none", logoClassName, className)}
      />
    );
  }
  if (isPaieApp) {
    return (
      <span className={cn("inline-flex items-center gap-2.5", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/payroll-logo.svg" alt={appName} className={cn("block w-auto select-none", logoClassName)} />
        <span className={textClassName}>{appName}</span>
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className={cn("relative grid place-items-center bg-grad-orange text-white", boxClassName, boxExtra)}>
        <BrandMark className={markClassName} />
      </span>
      <span className={textClassName}>{appName}</span>
    </span>
  );
}
