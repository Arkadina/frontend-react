import { Checkbox } from "@/components/ui/checkbox";

type QuestionCheckboxProps = {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export default function QuestionCheckbox({ label, checked, onCheckedChange }: QuestionCheckboxProps) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl text-sm font-medium text-foreground/75 transition-colors duration-200">
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="border-border data-checked:border-primary data-checked:bg-primary dark:border-border"
      />
      {label}
    </label>
  );
}
