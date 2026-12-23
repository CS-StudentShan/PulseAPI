import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-800
      bg-[#101827] p-5 transition-colors hover:border-slate-600">

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {title}
        </p>

        <Icon size={21} className={color} />
      </div>

      <h2 className="text-3xl font-bold mt-4">
        {value}
      </h2>

      <p className={`text-xs mt-3 ${color}`}>
        {description}
      </p>
    </div>
  );
}