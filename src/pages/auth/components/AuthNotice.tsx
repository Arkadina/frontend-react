import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type AuthNoticeProps = { icon: LucideIcon; title: string; description: string; children?: ReactNode };

/** Tela de conclusão (e-mail enviado, senha alterada). */
export default function AuthNotice({ icon: Icon, title, description, children }: AuthNoticeProps) {
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <span className="grid size-14 place-items-center rounded-full bg-success/10 text-success">
        <Icon className="size-7" strokeWidth={1.75} />
      </span>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
      <div className="mt-8 w-full">{children}</div>
    </div>
  );
}
