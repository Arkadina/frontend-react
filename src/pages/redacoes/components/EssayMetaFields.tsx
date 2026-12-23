import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { EssayGrading, EssayOrigin } from "@/types/essay";

export type EssayMeta = {
  title: string;
  institution: string;
  year: string;
  description: string;
  type: string;
  origin: EssayOrigin | "";
  grading: EssayGrading;
};

type Props = {
  values: EssayMeta;
  onChange: <K extends keyof EssayMeta>(field: K, value: EssayMeta[K]) => void;
};

export default function EssayMetaFields({ values, onChange }: Props) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="essay-title">Tema da redação</Label>
        <Input
          id="essay-title"
          value={values.title}
          onChange={(event) => onChange("title", event.target.value)}
          placeholder="Ex.: Os desafios da educação digital"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div className="space-y-2">
          <Label htmlFor="essay-institution">Instituição</Label>
          <Input
            id="essay-institution"
            value={values.institution}
            onChange={(event) => onChange("institution", event.target.value)}
            placeholder="Ex.: ENEM"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="essay-year">Ano</Label>
          <Input
            id="essay-year"
            type="number"
            min="1900"
            max="2100"
            value={values.year}
            onChange={(event) => onChange("year", event.target.value)}
            placeholder="2025"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="essay-type">Tipo</Label>
          <Input
            id="essay-type"
            value={values.type}
            onChange={(event) => onChange("type", event.target.value)}
            placeholder="Ex.: Dissertativo-argumentativo"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="essay-origin">Origem</Label>
          <Select
            value={values.origin}
            onValueChange={(value) => {
              if (value === "vestibular" || value === "concurso") {
                onChange("origin", value);
              }
            }}
          >
            <SelectTrigger id="essay-origin">
              <SelectValue placeholder="Selecione a origem" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="vestibular">Vestibular</SelectItem>
              <SelectItem value="concurso">Concurso</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="essay-grading">Correção por IA</Label>
        <Select
          value={values.grading}
          onValueChange={(value) => {
            if (value === "enem" || value === "geral") onChange("grading", value);
          }}
        >
          <SelectTrigger id="essay-grading">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="enem">ENEM: 5 competências, nota de 0 a 1000</SelectItem>
            <SelectItem value="geral">Geral: critérios de vestibular e concurso, nota de 0 a 100</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="essay-description">Enunciado ou descrição</Label>
        <Textarea
          id="essay-description"
          value={values.description}
          onChange={(event) => onChange("description", event.target.value)}
          placeholder="Apresente a proposta de redação..."
          rows={3}
        />
      </div>
    </>
  );
}
