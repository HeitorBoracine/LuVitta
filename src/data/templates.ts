import type { SectionDef, TemplateDef, TemplateId } from "../types";

const SIM_NAO = ["Sim", "Não"];

export const COMORBIDADES = [
  "Hipertensão", "Diabetes", "Cardiopatia", "Osteoporose", "Artrite/Artrose",
  "Asma/DPOC", "Câncer", "Gestação", "Marcapasso", "Alergias", "Labirintite",
  "Epilepsia", "Hérnia de disco", "Fibromialgia",
];

export const CONDUTAS = [
  "Cinesioterapia", "Treino de marcha", "Fortalecimento", "Reeducação postural",
  "Eletroterapia", "Treino de equilíbrio e coordenação", "Alongamento", "Mobilização articular",
  "Terapia manual", "Liberação miofascial", "TENS", "Corrente russa", "Ultrassom",
  "Laser", "Termoterapia", "Crioterapia", "Propriocepção", "RPG", "Pilates", "Kinesio taping", "Drenagem linfática",
  "Exercícios respiratórios", "Hidroterapia", "Orientação domiciliar",
];

const dor: SectionDef = {
  title: "Dor",
  fields: [
    { id: "dor_local", label: "Localização da dor", type: "text" },
    { id: "dor_tipo", label: "Tipo de dor", type: "chips", options: ["Pontada", "Queimação", "Latejante", "Peso", "Choque", "Formigamento", "Cãibra"] },
    { id: "dor_eva", label: "Intensidade (EVA 0–10)", type: "scale" },
    { id: "dor_melhora", label: "Fatores de melhora", type: "text", half: true },
    { id: "dor_piora", label: "Fatores de piora", type: "text", half: true },
  ],
};

const BASE: TemplateDef[] = [
  {
    id: "nota",
    nome: "Nota rápida",
    descricao: "Bloco de notas livre — associe a um paciente quando quiser",
    icone: "pen",
    tituloOficial: "NOTA",
    sections: [{ title: "Nota", fields: [{ id: "texto", label: "Anotação", type: "textarea", rows: 9, placeholder: "Escreva aqui, como num bloco de notas…" }] }],
  },
  {
    id: "anamnese",
    nome: "Ficha de Anamnese",
    descricao: "Queixa, história, restrições, hábitos e antecedentes",
    icone: "clipboard",
    tituloOficial: "FICHA DE ANAMNESE FISIOTERAPÊUTICA",
    assinatura: true,
    sections: [
      {
        title: "Queixa e história",
        fields: [
          { id: "dx_medico", label: "Diagnóstico médico", type: "text" },
          { id: "exames", label: "Exames complementares", type: "textarea" },
          { id: "qp", label: "Queixa principal", type: "textarea" },
          { id: "hda", label: "História da doença atual", type: "textarea" },
          { id: "hpp", label: "História patológica pregressa", type: "textarea" },
          { id: "avds", label: "Restrições em AVDs", type: "textarea", placeholder: "Se tem alguma dificuldade pra fazer algo. Ex: dirigir, pentear o cabelo." },
        ],
      },
      dor,
      {
        title: "Antecedentes",
        fields: [
          { id: "antec", label: "Antecedentes", type: "chips", options: ["Doenças reumatológicas", "Cirurgias", "Traumas"] },
          { id: "antec_outros", label: "Outros", type: "text" },
          { id: "comorb", label: "Comorbidades", type: "chips", options: COMORBIDADES },
          { id: "medicamentos", label: "Medicações em uso", type: "textarea" },
          { id: "cirurgias", label: "Cirurgias (quais e quando)", type: "textarea" },
          { id: "hist_familiar", label: "Histórico familiar", type: "textarea" },
        ],
      },
      {
        title: "Hábitos de vida",
        fields: [
          { id: "atividade", label: "Atividade física", type: "select", options: SIM_NAO, half: true },
          { id: "atividade_freq", label: "Frequência", type: "text", half: true },
          { id: "atividade_qual", label: "Qual", type: "text" },
          { id: "tabagismo", label: "Tabagismo", type: "select", options: ["Sim", "Não", "Ex-fumante"], half: true },
          { id: "etilismo", label: "Etilismo", type: "select", options: ["Sim", "Não", "Social"], half: true },
          { id: "sono", label: "Qualidade do sono", type: "select", options: ["Boa", "Regular", "Ruim"], half: true },
          { id: "ocupacao", label: "Ocupação / postura no trabalho", type: "text", half: true },
          { id: "obs", label: "Observações", type: "textarea" },
        ],
      },
    ],
  },
  {
    id: "avaliacao",
    nome: "Exame Físico",
    descricao: "SVI, EVA, ADM, força, tônus, inspeção e palpação",
    icone: "activity",
    tituloOficial: "EXAME FÍSICO",
    assinatura: true,
    sections: [
      {
        title: "SVI (sinais vitais iniciais)",
        fields: [
          { id: "fc", label: "FC (bpm)", type: "number", half: true },
          { id: "pa", label: "PA (mmHg)", type: "text", half: true, placeholder: "120/80" },
          { id: "fr", label: "FR (irpm)", type: "number", half: true },
          { id: "spo2", label: "SpO₂ (%)", type: "number", half: true },
          { id: "temp", label: "Temperatura (°C)", type: "text", half: true },
          { id: "peso", label: "Peso (kg)", type: "text", half: true },
          { id: "altura", label: "Altura (m)", type: "text", half: true },
        ],
      },
      {
        title: "Avaliação",
        fields: [
          { id: "eva", label: "Escala visual analógica (EVA)", type: "scale" },
          { id: "adm", label: "Amplitude de movimento (ADM)", type: "textarea", placeholder: "Avaliar amplitude de movimento – ativa e passiva." },
          { id: "forca", label: "Força muscular (MMII/MMSS)", type: "textarea", placeholder: "Graus 0–5" },
          { id: "tonus", label: "Tônus muscular", type: "textarea" },
        ],
      },
      {
        title: "Inspeção",
        fields: [
          { id: "trofismo", label: "Trofismo", type: "text", half: true },
          { id: "edema", label: "Edema", type: "select", options: ["Ausente", "Leve", "Moderado", "Intenso"] },
          { id: "cicatriz", label: "Cicatriz", type: "text", half: true },
          { id: "simetria", label: "Simetria", type: "text", half: true },
          { id: "deformidade", label: "Deformidade", type: "text", half: true },
          { id: "postura", label: "Postura", type: "textarea" },
          { id: "inspecao", label: "Inspeção (outros)", type: "textarea" },
        ],
      },
      {
        title: "Palpação",
        fields: [
          { id: "sensibilidade", label: "Sensibilidade", type: "text" },
          { id: "pontos_dolorosos", label: "Pontos dolorosos", type: "text" },
          { id: "reflexos", label: "Reflexos", type: "text" },
          { id: "palpacao_outros", label: "Outros", type: "textarea" },
        ],
      },
    ],
  },
  {
    id: "funcional",
    nome: "Avaliação Funcional",
    descricao: "Marcha, equilíbrio e testes avaliados",
    icone: "list",
    tituloOficial: "AVALIAÇÃO FUNCIONAL",
    assinatura: true,
    sections: [
      {
        title: "Marcha",
        fields: [
          { id: "marcha", label: "Marcha", type: "select", options: ["Independente", "Com apoio", "Impossibilitada"] },
          { id: "marcha_outros", label: "Outros", type: "textarea" },
        ],
      },
      {
        title: "Equilíbrio",
        fields: [
          { id: "equilibrio", label: "Equilíbrio", type: "select", options: ["Preservado", "Alterado"] },
          { id: "equilibrio_outros", label: "Outros", type: "textarea" },
        ],
      },
      {
        title: "Testes",
        fields: [{ id: "testes", label: "Testes avaliados", type: "textarea" }],
      },
    ],
  },
  {
    id: "conduta",
    nome: "Plano de Tratamento",
    descricao: "Diagnóstico, objetivos, condutas e SVF",
    icone: "target",
    tituloOficial: "PLANO DE TRATAMENTO",
    assinatura: true,
    sections: [
      {
        title: "Plano de tratamento",
        fields: [
          { id: "diag", label: "Diagnóstico fisioterapêutico", type: "textarea" },
          { id: "objetivos", label: "Objetivos", type: "textarea", placeholder: "Ex: melhorar a marcha" },
          { id: "obj_curto", label: "Objetivos a curto prazo", type: "textarea" },
          { id: "obj_longo", label: "Objetivos a longo prazo", type: "textarea" },
          { id: "prognostico", label: "Prognóstico", type: "select", options: ["Excelente", "Bom", "Regular", "Reservado"] },
        ],
      },
      {
        title: "Condutas fisioterapêuticas",
        fields: [
          { id: "condutas", label: "Condutas fisioterapêuticas", type: "chips", options: CONDUTAS },
          { id: "descricao", label: "Descrição / parâmetros", type: "textarea" },
        ],
      },
      {
        title: "Frequência",
        fields: [
          { id: "freq", label: "Sessões por semana", type: "select", options: ["1x", "2x", "3x", "4x", "5x"], half: true },
          { id: "previstas", label: "Nº de sessões previstas", type: "number", half: true },
          { id: "duracao", label: "Duração (min)", type: "number", half: true },
          { id: "reavaliacao", label: "Reavaliação em", type: "date", half: true },
          { id: "orientacoes", label: "Orientações domiciliares", type: "textarea" },
        ],
      },
      {
        title: "SVF (sinais vitais finais)",
        fields: [
          { id: "svf_pa", label: "PA (mmHg)", type: "text", half: true, placeholder: "120/80" },
          { id: "svf_fc", label: "FC (bpm)", type: "number", half: true },
          { id: "svf_spo2", label: "SpO₂ (%)", type: "number", half: true },
        ],
      },
      {
        title: "Finalização",
        fields: [{ id: "final", label: "Atendimento", type: "textarea", rows: 2, default: "Atendimento finalizado sem intercorrências." }],
      },
    ],
  },
  {
    id: "sessao",
    nome: "Evolução de Sessão",
    descricao: "Chegada, SVI, objetivo do dia, conduta, observação e SVF",
    icone: "pen",
    tituloOficial: "EVOLUÇÃO FISIOTERAPÊUTICA",
    assinatura: true,
    sections: [
      {
        title: "Chegada",
        fields: [
          { id: "num", label: "Nº da sessão", type: "number", half: true },
          { id: "hora", label: "Horário", type: "time", half: true },
          { id: "relato", label: "Como o paciente chegou à clínica", type: "textarea" },
          { id: "eva_ini", label: "EVA no início (0–10)", type: "scale" },
        ],
      },
      {
        title: "SVI (sinais vitais iniciais)",
        fields: [
          { id: "svi_fc", label: "FC (bpm)", type: "number", half: true },
          { id: "svi_pa", label: "PA (mmHg)", type: "text", half: true, placeholder: "120/80" },
          { id: "svi_fr", label: "FR (irpm)", type: "number", half: true },
          { id: "svi_spo2", label: "SpO₂ (%)", type: "number", half: true },
        ],
      },
      {
        title: "Objetivo diário",
        fields: [{ id: "objetivo_dia", label: "Objetivo do dia", type: "textarea", rows: 2 }],
      },
      {
        title: "Conduta",
        fields: [
          { id: "procedimentos", label: "Condutas fisioterapêuticas", type: "chips", options: CONDUTAS },
          { id: "detalhes", label: "Detalhamento da conduta", type: "textarea" },
        ],
      },
      {
        title: "Observação",
        fields: [
          { id: "observacao", label: "Orientação ou algo pontual", type: "textarea", rows: 2 },
          { id: "resposta", label: "Resposta / intercorrências", type: "textarea" },
        ],
      },
      {
        title: "SVF (sinais vitais finais)",
        fields: [
          { id: "svf_pa", label: "PA (mmHg)", type: "text", half: true, placeholder: "120/80" },
          { id: "svf_fc", label: "FC (bpm)", type: "number", half: true },
          { id: "svf_spo2", label: "SpO₂ (%)", type: "number", half: true },
          { id: "eva_fim", label: "EVA no fim (0–10)", type: "scale" },
          { id: "proxima", label: "Plano para a próxima sessão", type: "textarea" },
        ],
      },
    ],
  },
  {
    id: "relatorio",
    nome: "Relatório Fisioterapêutico",
    descricao: "Para médico, convênio, escola ou alta",
    icone: "file",
    tituloOficial: "RELATÓRIO FISIOTERAPÊUTICO",
    assinatura: true,
    sections: [
      {
        title: "Relatório",
        fields: [
          { id: "finalidade", label: "Finalidade", type: "select", options: ["Médico", "Convênio", "Escola/Trabalho", "Alta", "Outros"], half: true },
          { id: "destinatario", label: "Destinatário", type: "text", half: true },
          { id: "cid", label: "CID", type: "text", half: true },
          { id: "quadro", label: "Resumo do quadro clínico", type: "textarea" },
          { id: "tratamento", label: "Tratamento realizado", type: "textarea" },
          { id: "evolucao", label: "Evolução e resultados", type: "textarea" },
          { id: "conclusao", label: "Conclusão / prognóstico", type: "textarea" },
        ],
      },
    ],
  },
  {
    id: "termo",
    nome: "Termo de Consentimento",
    descricao: "Autorização para o tratamento",
    icone: "shield",
    tituloOficial: "TERMO DE CONSENTIMENTO LIVRE E ESCLARECIDO",
    assinatura: true,
    sections: [
      {
        title: "Termo",
        fields: [
          {
            id: "texto",
            label: "Texto do termo",
            type: "textarea",
            default:
              "Declaro que fui informado(a) sobre a natureza do tratamento fisioterapêutico proposto, seus objetivos, benefícios e possíveis desconfortos, e autorizo a realização das condutas necessárias. Estou ciente de que posso interromper o tratamento a qualquer momento e de que meus dados serão tratados com sigilo, conforme a LGPD.",
          },
          { id: "imagem", label: "Autoriza uso de imagem para fins clínicos?", type: "select", options: SIM_NAO, half: true },
        ],
      },
    ],
  },
  {
    id: "declaracao",
    nome: "Declaração de Comparecimento",
    descricao: "Comprovante de atendimento",
    icone: "check",
    tituloOficial: "DECLARAÇÃO DE COMPARECIMENTO",
    assinatura: true,
    sections: [
      {
        title: "Declaração",
        fields: [
          { id: "hora_ini", label: "Horário de início", type: "time", half: true },
          { id: "hora_fim", label: "Horário de término", type: "time", half: true },
          {
            id: "texto",
            label: "Texto",
            type: "textarea",
            default: "Declaro, para os devidos fins, que o(a) paciente acima identificado(a) compareceu a atendimento fisioterapêutico nesta data, no horário indicado.",
          },
        ],
      },
    ],
  },
  {
    id: "livre",
    nome: "Documento Livre",
    descricao: "Anotação ou documento com texto livre",
    icone: "note",
    tituloOficial: "DOCUMENTO",
    assinatura: true,
    sections: [{ title: "Conteúdo", fields: [{ id: "texto", label: "Texto", type: "textarea" }] }],
  },
];

// Avaliação completa: Anamnese + Exame Físico num documento só (monta a partir dos dois modelos).
{
  const anam = BASE.find((t) => t.id === "anamnese")!;
  const exame = BASE.find((t) => t.id === "avaliacao")!;
  const combinado: TemplateDef = {
    id: "avaliacaoFisio",
    nome: "Avaliação Fisioterapêutica",
    descricao: "Anamnese e exame físico juntos, num só documento",
    icone: "clipboard",
    tituloOficial: "AVALIAÇÃO FISIOTERAPÊUTICA",
    assinatura: true,
    sections: [
      ...anam.sections.map((sec) => ({
        title: "Anamnese · " + sec.title,
        fields: sec.fields.filter((f) => f.id !== "dor_eva"), // a EVA fica no exame físico
      })),
      ...exame.sections.map((sec) => ({ title: "Exame físico · " + sec.title, fields: sec.fields })),
    ],
  };
  BASE.splice(BASE.indexOf(exame) + 1, 0, combinado);
}

/** Modelos cujo documento tem título próprio (campo Título no editor). */
export const TITLED: TemplateId[] = ["livre", "nota"];

// Todo documento (exceto os de texto fixo) ganha um espaço de anotações livres.
const NOTAS: SectionDef = {
  title: "Anotações",
  fields: [{ id: "anotacoes", label: "Anotações livres", type: "textarea", rows: 4, placeholder: "Use como bloco de notas: observações, lembretes, o que quiser registrar…" }],
};
const SEM_NOTAS: TemplateId[] = ["livre", "nota", "termo", "declaracao"];

const ALL: TemplateDef[] = BASE.map((t) => ({
  ...t,
  sections: [...t.sections, ...(SEM_NOTAS.includes(t.id) ? [] : [NOTAS])],
}));

// Modelos aposentados: não aparecem mais para criar, mas documentos antigos continuam abrindo.
const APOSENTADOS: TemplateId[] = ["termo", "declaracao", "livre"];

export const TEMPLATES: TemplateDef[] = ALL.filter((t) => !APOSENTADOS.includes(t.id));

export const TEMPLATE_BY_ID = Object.fromEntries(ALL.map((t) => [t.id, t])) as Record<TemplateId, TemplateDef>;
