import { InstitutionList } from "@/constants/institutions";
import { cn } from "@/lib/utils";

/** Logo da banca; sem logo, mostra a sigla. */
export default function InstitutionLogo({
  institution,
  className,
}: {
  institution?: string | number | null;
  className?: string;
}) {
  const item = institution ? InstitutionList[institution] : undefined;

  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background",
        item?.logo && "bg-white p-1.5",
        className,
      )}
    >
      {item?.logo ? (
        <img src={item.logo} alt="" className="size-full object-contain" />
      ) : (
        <span className="text-[10px] font-semibold leading-none tracking-tight text-muted-foreground">
          {String(item?.name ?? institution ?? "?").slice(0, 6)}
        </span>
      )}
    </span>
  );
}
