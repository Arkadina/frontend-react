import FuvestLogo from "../assets/exams/fuvest_logo.png";
import PucCampLogo from "../assets/exams/puccamp_logo.png";
import PucSPLogo from "../assets/exams/pucsp_logo.png";
import EinsteinLogo from "../assets/exams/einstein_logo.svg";
import FMJLogo from "../assets/exams/fmj_logo.svg";
import EnareLogo from "../assets/exams/enare_logo.svg";

export type Institution = {
  name: string;
  logo: string;
  color: string;
};

export type InstitutionOption = Institution & {
  value: string;
  label: string;
};

export type InstitutionListType = {
  [key: string]: InstitutionOption;
};

export const InstitutionList: InstitutionListType = {
  ENEM: {
    name: "ENEM",
    value: "ENEM",
    label: "ENEM",
    logo: "" /* sem logo próprio ainda: os cards mostram a sigla */,
    color: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  },
  FUVEST: {
    name: "FUVEST",
    value: "FUVEST",
    label: "FUVEST",
    logo: FuvestLogo,
    color: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  },
  UNICAMP: {
    name: "UNICAMP",
    value: "UNICAMP",
    label: "UNICAMP",
    logo: "" /* sem logo próprio ainda: os cards mostram a sigla */,
    color: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300",
  },
  UFRGS: {
    name: "UFRGS",
    value: "UFRGS",
    label: "UFRGS",
    logo: "https://upload.wikimedia.org/wikipedia/commons/e/e9/Logo_UFRGS_formato_SVG-01.svg",
    color: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  },
  FMJ: {
    name: "FMJ",
    value: "FMJ",
    label: "FMJ",
    logo: FMJLogo,
    color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  },
  "PUC-CAMPINAS": {
    name: "PUC-CAMPINAS",
    value: "PUC-CAMPINAS",
    label: "PUC-CAMPINAS",
    logo: PucCampLogo,
    color: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  },
  "PUC-SP": {
    name: "PUC-SP",
    value: "PUC-SP",
    label: "PUC-SP",
    logo: PucSPLogo,
    color: "bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300",
  },
  "ALBERT EINSTEIN": {
    name: "ALBERT EINSTEIN",
    value: "ALBERT EINSTEIN",
    label: "ALBERT EINSTEIN",
    logo: EinsteinLogo,
    color: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300",
  },
  Enare: {
    name: "Enare",
    value: "Enare",
    label: "Enare",
    logo: EnareLogo,
    color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  },
  EsPCEx: {
    name: "EsPCEx",
    value: "EsPCEx",
    label: "EsPCEx",
    logo: "" /* sem logo próprio ainda: os cards mostram a sigla */,
    color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  },
};
