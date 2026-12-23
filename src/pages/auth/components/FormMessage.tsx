import { CircleAlert, CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

type FormMessageProps = { type: "error" | "success"; children: React.ReactNode };

export default function FormMessage({ type, children }: FormMessageProps) {
  const Icon = type === "error" ? CircleAlert : CircleCheck;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn(
        "flex animate-in items-start gap-2.5 rounded-md border px-3.5 py-3 text-sm leading-5 fade-in-0 slide-in-from-top-1",
        type === "error"
          ? "border-destructive/20 bg-destructive/10 text-destructive"
          : "border-success/20 bg-success/10 text-success",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
