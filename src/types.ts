export interface Patient {
  id: string;
  createdAt: number;
  updatedAt: number;
  photo?: string; // dataURL JPEG reduzido
  nome: string;
  nascimento?: string; // yyyy-mm-dd
  sexo?: string;
  estadoCivil?: string;
  cpf?: string;
  rg?: string;
  telefone?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  cidade?: string;
  uf?: string;
  profissao?: string;
  escolaridade?: string;
  contatoEmergenciaNome?: string;
  contatoEmergenciaTel?: string;
  convenio?: string;
  carteirinha?: string;
  medicoEncaminhador?: string;
  diagnosticoClinico?: string;
  cid?: string;
  queixaPrincipal?: string;
  observacoes?: string;
  status: "ativo" | "alta";
}

export type FieldValue = string | string[];

export type FieldType = "text" | "textarea" | "select" | "chips" | "number" | "date" | "scale" | "time";

export interface FieldDef {
  id: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string;
  default?: FieldValue;
  half?: boolean;
  rows?: number;
}

export interface SectionDef {
  title: string;
  fields: FieldDef[];
}

export type TemplateId =
  | "nota"
  | "anamnese"
  | "avaliacao"
  | "avaliacaoFisio"
  | "funcional"
  | "conduta"
  | "sessao"
  | "relatorio"
  | "termo"
  | "declaracao"
  | "livre";

export interface TemplateDef {
  id: TemplateId;
  nome: string;
  descricao: string;
  icone: string; // chave de ícone
  tituloOficial: string;
  sections: SectionDef[];
  assinatura?: boolean;
}

export interface Entry {
  id: string;
  patientId: string | null; // null = modelo em branco, fora de pasta
  templateId: TemplateId;
  date: string; // yyyy-mm-dd
  title: string;
  values: Record<string, FieldValue>;
  createdAt: number;
  updatedAt: number;
}

export interface Professional {
  nome: string;
  registro: string; // CREFITO
  clinica: string;
  telefone: string;
  endereco: string;
}

export type ThemeId = "light-rose" | "dark-rose" | "light-teal" | "dark-teal";
