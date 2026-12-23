import Logo from "@/assets/Logo";

export default function FullPageLoader({ label = "Carregando" }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center bg-background">
      <Logo className="h-10 w-7 animate-pulse" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}
