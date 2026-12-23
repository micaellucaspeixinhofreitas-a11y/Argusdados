import { Head } from "../ui";
const P: [string, string[]][] = [
  ["O que é guardado", ["Consultas, resultados, notas, entidades, evidências, relatórios e o registro de atividades, no seu banco Supabase.", "CPF fica mascarado no histórico.", "De arquivos, só a análise: nome, tamanho, metadados, texto extraído e assinatura SHA-256. O arquivo é lido no seu aparelho e não é enviado."]],
  ["Para onde os dados vão", ["O termo pesquisado é enviado às fontes necessárias para cada consulta. A lista aparece em todo resultado.", "Ao usar a IA, o conteúdo da consulta ou investigação é enviado à Anthropic.", "Não há publicidade, rastreadores nem venda de dados."]],
  ["O que a plataforma não faz", ["Não consulta titular de telefone, endereço residencial, dados financeiros ou cadastro de CPF.", "Não usa bases vazadas, não contorna login e não testa invasão.", "Não mostra o endereço completo de MEI nem o nome de pessoa física titular de domínio."]],
  ["Seus controles", ["Definir por quanto tempo o histórico é mantido, excluir itens ou apagar tudo em Settings.", "Exportar os dados em CSV ou JSON em History."]],
  ["Sua responsabilidade", ["Informações sobre pessoas, mesmo públicas, são protegidas pela LGPD. Pesquise com finalidade legítima, guarde só o necessário e exclua quando não precisar mais."]],
];
export function Privacy() { return <><Head title="Política de privacidade" sub="Como esta plataforma pessoal trata informações." /><div className="max-w-[70ch] space-y-6">{P.map(([t, l]) => <section key={t}><h2 className="text-base mb-1.5">{t}</h2><ul className="space-y-1.5 text-mid list-disc pl-5">{l.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</div></>; }
