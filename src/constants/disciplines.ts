import {
  Atom,
  BookOpen,
  Box,
  Brain,
  Dna,
  Dumbbell,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Languages,
  Layers,
  LibraryBig,
  Palette,
  Ruler,
  ScrollText,
  Sigma,
  type LucideIcon,
} from "lucide-react";

export type DisciplineConfig = {
  color: string;
  icon: LucideIcon;
};

// As matérias se distinguem pelo ícone, não pela cor: verde, amarelo e vermelho
// ficam reservados para acerto, atenção e erro.
const SOFT = "bg-primary-soft text-primary-soft-foreground";
const MUTED = "bg-muted text-muted-foreground";

export const disciplineConfig: Record<string, DisciplineConfig> = {
  Exatas: { color: SOFT, icon: Sigma },
  Humanas: { color: SOFT, icon: Landmark },
  Linguagens: { color: SOFT, icon: Languages },
  Inglês: { color: SOFT, icon: Globe },
  Espanhol: { color: SOFT, icon: ScrollText },
  Português: { color: SOFT, icon: BookOpen },
  Física: { color: SOFT, icon: Atom },
  Matemática: { color: SOFT, icon: Box },
  Química: { color: SOFT, icon: FlaskConical },
  Biologia: { color: SOFT, icon: Dna },
  História: { color: SOFT, icon: LibraryBig },
  Geografia: { color: SOFT, icon: Ruler },
  Filosofia: { color: SOFT, icon: Brain },
  EdFis: { color: SOFT, icon: Dumbbell },
  Artes: { color: SOFT, icon: Palette },
  Outros: { color: MUTED, icon: Layers },
  Geral: { color: MUTED, icon: GraduationCap },
};

export const tags = [
  ...["Exatas", "Humanas", "Linguagens", "Inglês", "Espanhol", "Português", "Física", "Matemática", "Química"],
  ...["Biologia", "História", "Geografia", "Filosofia", "Artes"],
]
  .map((tag) => ({ value: tag, label: tag }))
  .concat([
    { value: "EdFis", label: "Educação Física" },
    { value: "Geral", label: "Geral" },
    { value: "Outros", label: "Outros" },
  ]);
