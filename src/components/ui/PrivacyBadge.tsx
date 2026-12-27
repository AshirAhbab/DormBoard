import { ShieldCheck } from "lucide-react";

interface PrivacyBadgeProps {
  compact?: boolean;
}

export function PrivacyBadge({ compact = false }: PrivacyBadgeProps) {
  if (compact) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-[11px] leading-snug text-amber-950">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-700 mt-0.5" />
        <span>
          Stored only in this browser/device. Do not save passwords or sensitive IDs.
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
      <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
      <div>
        <p className="font-semibold text-slate-900">100% Local-First Privacy</p>
        <p>
          Notes are saved per-browser and per-device with no server sync. Avoid
          storing passwords, door PINs, or sensitive student/government IDs.
        </p>
      </div>
    </div>
  );
}
