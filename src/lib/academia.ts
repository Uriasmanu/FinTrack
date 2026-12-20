import type { EntradaSerieAcademia, EntradaTreinoAcademia, ExecucaoTreino, SerieAcademia, TreinoAcademia } from "@/types";
import { normalizarTexto } from "@/lib/mercado-produtos";
import {
  cargasVazias,
  diasEntre,
  fadigaAcumulada,
  GRUPOS_MUSCULARES,
  JANELA_FADIGA_DIAS,
  nivelPorQuantidade,
  type CargasPorGrupo,
  type GrupoMuscular,
  type NivelFadiga,
} from "@/lib/corpo";

export { GRUPOS_MUSCULARES, JANELA_FADIGA_DIAS, ROTULOS_GRUPO, SLUGS_CORPO_RN, nivelPorQuantidade } from "@/lib/corpo";
export type { GrupoMuscular, NivelFadiga } from "@/lib/corpo";

export interface AparelhoAcademia {
  id: string;
  nome: string;
  grupo: GrupoMuscular;
  /** Carga é só o peso extra; sem ele a carga fica em 0. */
  pesoCorporal?: boolean;
  /** Cardio registra minutos e nível em vez de carga e reps. */
  cardio?: boolean;
  /** Grupos que ajudam no movimento: cada série vale meia série deles no volume semanal. */
  secundarios?: readonly GrupoMuscular[];
  /** Só no cardio: grupos que recebem fadiga cheia. */
  gruposFadiga?: readonly GrupoMuscular[];
  execucao: string;
  /** Crédito da imagem de execução (quando existe), exigido pela licença Creative Commons do wger.de. */
  creditoImagem?: string;
}

/** Catálogo fixo de aparelhos comuns de academia Bluefit; evoluir aqui conforme o usuário pedir.
 *  As imagens de execução vêm do banco aberto wger.de (CC-BY-SA); ver creditoImagem de cada uma. */
export const CATALOGO_APARELHOS: readonly AparelhoAcademia[] = [
  { id: "supino-reto", nome: "Supino reto (máquina)", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Sente-se com as costas apoiadas no encosto. Empurre as alças à frente até quase estender os cotovelos, sem travar, e volte controlando o peso.", creditoImagem: "roneydya via wger.de, CC BY-SA 4.0" },
  { id: "supino-inclinado", nome: "Supino inclinado (máquina)", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Mesmo movimento do supino reto, banco inclinado a cerca de 30°, com foco na parte superior do peitoral.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "peck-deck", nome: "Peck deck", grupo: "peitoral", execucao: "Cotovelos na altura do ombro; aproxime os braços à frente do corpo num arco, sem jogar o tronco para trás.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "puxada-frente", nome: "Puxada frente", grupo: "costas", secundarios: ["biceps"], execucao: "Pegada aberta na barra; puxe até ela chegar perto do queixo ou peito, cotovelos apontando para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "remada-baixa", nome: "Remada baixa (máquina)", grupo: "costas", secundarios: ["biceps"], execucao: "Tronco ereto; puxe o cabo em direção ao abdômen, cotovelos próximos ao corpo, apertando as escápulas no final.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "leg-press", nome: "Leg press 45°", grupo: "quadriceps", secundarios: ["gluteos", "posterior-coxa"], execucao: "Pés na largura dos ombros na plataforma. Desça até cerca de 90° no joelho e empurre sem travar o joelho no topo.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "cadeira-extensora", nome: "Cadeira extensora", grupo: "quadriceps", execucao: "Apoio no tornozelo; estenda o joelho até quase a extensão total e volte controlando o peso.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "mesa-flexora", nome: "Mesa flexora", grupo: "posterior-coxa", execucao: "Deitado de bruços, flexione o joelho trazendo o calcanhar em direção ao glúteo.", creditoImagem: "gustavo5 via wger.de, CC BY-SA 4.0" },
  { id: "desenvolvimento", nome: "Desenvolvimento (máquina)", grupo: "ombros", secundarios: ["triceps"], execucao: "Empurre as alças para cima até quase estender os cotovelos, sem bater os pesos no topo.", creditoImagem: "wger.de, CC BY-SA 3.0" },
  { id: "elevacao-lateral", nome: "Elevação lateral (halteres)", grupo: "ombros", execucao: "Em pé, com halteres, eleve os braços lateralmente até a altura do ombro, cotovelos levemente flexionados.", creditoImagem: "Everkinetic via wger.de, CC BY-SA 3.0" },
  { id: "rosca-polia", nome: "Rosca na polia", grupo: "biceps", execucao: "Cotovelos fixos ao lado do corpo; flexione trazendo a barra ou corda em direção ao ombro.", creditoImagem: "wger.de, CC BY-SA 4.0" },
  { id: "triceps-polia", nome: "Tríceps na polia", grupo: "triceps", execucao: "Cotovelos fixos ao lado do corpo; estenda os braços empurrando a barra ou corda para baixo.", creditoImagem: "Franpol via wger.de, CC BY-SA 4.0" },
  { id: "abdominal-maquina", nome: "Abdominal (máquina)", grupo: "abdomen", execucao: "Flexione o tronco em direção aos quadris contraindo o abdômen, sem puxar com o pescoço." },
  { id: "agachamento-livre", nome: "Agachamento livre (barra)", grupo: "quadriceps", secundarios: ["gluteos", "posterior-coxa", "abdomen"], execucao: "Barra apoiada nas costas, pés na largura dos ombros. Desça com o tronco firme até as coxas passarem da paralela, joelhos na direção dos pés, e suba empurrando o chão." },
  { id: "terra", nome: "Levantamento terra", grupo: "posterior-coxa", secundarios: ["gluteos", "costas", "quadriceps", "abdomen"], execucao: "Barra rente às pernas, coluna neutra. Empurre o chão estendendo quadril e joelhos juntos, mantendo a barra próxima ao corpo até ficar em pé." },
  { id: "stiff", nome: "Stiff (barra)", grupo: "posterior-coxa", secundarios: ["gluteos", "costas"], execucao: "Joelhos levemente flexionados e fixos. Leve o quadril para trás descendo a barra rente às pernas até sentir o posterior alongar, coluna neutra, e volte contraindo glúteos." },
  { id: "supino-barra", nome: "Supino reto (barra)", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Deitado no banco, pegada um pouco mais larga que os ombros. Desça a barra até o meio do peito e empurre sem travar os cotovelos." },
  { id: "supino-halteres", nome: "Supino com halteres", grupo: "peitoral", secundarios: ["triceps", "ombros"], execucao: "Deitado no banco, halteres na linha do peito. Empurre para cima aproximando os halteres e desça controlando até alongar o peitoral." },
  { id: "crucifixo-halteres", nome: "Crucifixo com halteres", grupo: "peitoral", execucao: "Deitado, cotovelos levemente flexionados. Abra os braços em arco até alongar o peitoral e feche como se abraçasse uma árvore." },
  { id: "flexao-braco", nome: "Flexão de braço", grupo: "peitoral", pesoCorporal: true, secundarios: ["triceps", "ombros"], execucao: "Mãos um pouco além dos ombros, corpo alinhado. Desça o peito até perto do chão e empurre. Em carga extra, informe só o peso adicionado." },
  { id: "barra-fixa", nome: "Barra fixa", grupo: "costas", pesoCorporal: true, secundarios: ["biceps"], execucao: "Pegada pronada um pouco mais larga que os ombros. Puxe o queixo acima da barra levando os cotovelos para baixo. Em carga extra, informe só o peso adicionado." },
  { id: "remada-curvada", nome: "Remada curvada (barra)", grupo: "costas", secundarios: ["biceps", "posterior-coxa"], execucao: "Tronco inclinado com a coluna neutra. Puxe a barra em direção ao umbigo, cotovelos junto ao corpo, e desça controlando." },
  { id: "remada-unilateral", nome: "Remada unilateral (haltere)", grupo: "costas", secundarios: ["biceps"], execucao: "Apoie uma mão e um joelho no banco. Puxe o haltere em direção ao quadril, sem girar o tronco." },
  { id: "puxada-supinada", nome: "Puxada pegada supinada", grupo: "costas", secundarios: ["biceps"], execucao: "Pegada com as palmas voltadas para você, na largura dos ombros. Puxe a barra até o peito com o tronco levemente inclinado." },
  { id: "pulldown-corda", nome: "Pulldown com corda", grupo: "costas", execucao: "Em pé, braços quase estendidos na polia alta. Leve a corda até as coxas usando as costas, sem flexionar os cotovelos." },
  { id: "desenvolvimento-halteres", nome: "Desenvolvimento com halteres", grupo: "ombros", secundarios: ["triceps"], execucao: "Sentado, halteres na altura das orelhas. Empurre para cima sem bater os halteres e desça controlando." },
  { id: "elevacao-frontal", nome: "Elevação frontal", grupo: "ombros", execucao: "Em pé, eleve o haltere à frente do corpo até a altura do ombro, sem balançar o tronco." },
  { id: "remada-alta", nome: "Remada alta", grupo: "ombros", secundarios: ["costas"], execucao: "Barra rente ao corpo, cotovelos acima das mãos. Suba até a altura do peito, sem passar da linha dos ombros." },
  { id: "rosca-direta", nome: "Rosca direta (barra)", grupo: "biceps", execucao: "Em pé, cotovelos fixos ao lado do corpo. Flexione trazendo a barra até o ombro, sem balançar o tronco." },
  { id: "rosca-alternada", nome: "Rosca alternada (halteres)", grupo: "biceps", execucao: "Alterne os braços, girando o punho para cima durante a subida, cotovelos fixos ao lado do corpo." },
  { id: "rosca-martelo", nome: "Rosca martelo", grupo: "biceps", execucao: "Pegada neutra, palmas voltadas uma para a outra. Flexione o cotovelo sem girar o punho." },
  { id: "triceps-frances", nome: "Tríceps francês", grupo: "triceps", execucao: "Haltere ou barra atrás da cabeça, cotovelos apontando para cima. Estenda os braços e volte controlando." },
  { id: "agachamento-bulgaro", nome: "Agachamento búlgaro", grupo: "quadriceps", secundarios: ["gluteos", "posterior-coxa"], execucao: "Pé de trás apoiado no banco. Desça com o tronco firme até a coxa da frente ficar paralela ao chão e suba empurrando o pé da frente." },
  { id: "avanco", nome: "Avanço (afundo)", grupo: "quadriceps", secundarios: ["gluteos", "posterior-coxa"], execucao: "Dê um passo à frente e desça até os dois joelhos formarem cerca de 90°. Volte empurrando o pé da frente." },
  { id: "hack-squat", nome: "Hack squat", grupo: "quadriceps", secundarios: ["gluteos", "posterior-coxa"], execucao: "Costas apoiadas no encosto, pés na plataforma. Desça até cerca de 90° no joelho e suba sem travar." },
  { id: "elevacao-pelvica", nome: "Elevação pélvica (hip thrust)", grupo: "gluteos", execucao: "Costas apoiadas no banco, barra sobre o quadril. Suba contraindo os glúteos até alinhar tronco e coxas e desça controlando." },
  { id: "cadeira-abdutora", nome: "Cadeira abdutora", grupo: "gluteos", execucao: "Sentado, afaste as pernas contra a resistência da máquina e volte devagar, sem tirar o quadril do assento." },
  { id: "cadeira-adutora", nome: "Cadeira adutora", grupo: "adutores", execucao: "Sentado, aproxime as pernas contra a resistência da máquina e volte devagar, sem tirar o quadril do assento." },
  { id: "panturrilha-em-pe", nome: "Panturrilha em pé", grupo: "panturrilha", execucao: "Ponta dos pés na plataforma, joelhos quase estendidos. Suba o máximo que conseguir e desça alongando o calcanhar." },
  { id: "panturrilha-sentado", nome: "Panturrilha sentado", grupo: "panturrilha", execucao: "Sentado, ponta dos pés na plataforma e joelhos a 90°. Suba o máximo que conseguir e desça alongando." },
  { id: "abdominal-polia", nome: "Abdominal na polia", grupo: "abdomen", execucao: "Ajoelhado de frente para a polia alta, corda junto à cabeça. Flexione o tronco levando os cotovelos aos joelhos." },
  { id: "elevacao-pernas", nome: "Elevação de pernas", grupo: "abdomen", pesoCorporal: true, execucao: "Pendurado ou apoiado, eleve as pernas até os quadris flexionarem a 90° e desça sem balançar. Em carga extra, informe só o peso adicionado." },
  { id: "abdominal-infra", nome: "Abdominal infra no solo", grupo: "abdomen", pesoCorporal: true, execucao: "Deitado, pernas estendidas. Eleve o quadril tirando a lombar do chão e desça sem apoiar os pés. Em carga extra, informe só o peso adicionado." },
  { id: "cadeira-flexora", nome: "Cadeira flexora (sentado)", grupo: "posterior-coxa", execucao: "Sentado, apoio nas coxas travado. Flexione os joelhos levando os calcanhares para baixo e volte controlando, sem tirar o quadril do assento." },
  { id: "flexora-em-pe", nome: "Flexora em pé (unilateral)", grupo: "posterior-coxa", execucao: "Em pé de frente para a máquina, uma perna por vez. Flexione o joelho levando o calcanhar ao glúteo e volte devagar, sem girar o quadril." },
  { id: "stiff-halteres", nome: "Stiff (halteres)", grupo: "posterior-coxa", secundarios: ["gluteos", "costas"], execucao: "Joelhos levemente flexionados e fixos. Leve o quadril para trás descendo os halteres rente às pernas até sentir o posterior alongar e volte contraindo os glúteos." },
  { id: "stiff-unilateral", nome: "Stiff unilateral", grupo: "posterior-coxa", secundarios: ["gluteos", "costas"], execucao: "Apoie-se em uma perna, joelho levemente flexionado. Incline o tronco e leve a outra perna para trás como contrapeso, descendo o haltere rente à perna, coluna neutra." },
  { id: "terra-sumo", nome: "Terra sumô", grupo: "posterior-coxa", secundarios: ["gluteos", "quadriceps", "adutores", "costas", "abdomen"], execucao: "Pés bem afastados e pontas para fora, pegada estreita entre as pernas. Empurre o chão abrindo os joelhos e estenda o quadril mantendo a barra rente ao corpo." },
  { id: "bom-dia", nome: "Bom dia (good morning)", grupo: "posterior-coxa", secundarios: ["gluteos", "costas"], execucao: "Barra apoiada nas costas, joelhos levemente flexionados. Leve o quadril para trás inclinando o tronco com a coluna neutra até alongar o posterior e volte." },
  { id: "flexora-bola", nome: "Mesa flexora com bola", grupo: "posterior-coxa", secundarios: ["gluteos"], execucao: "Deitado de costas, calcanhares sobre a bola e quadril elevado. Flexione os joelhos trazendo a bola em direção ao glúteo e estenda devagar mantendo o quadril alto." },
  { id: "agachamento-sumo", nome: "Agachamento sumô", grupo: "quadriceps", secundarios: ["gluteos", "adutores", "abdomen"], execucao: "Pés bem afastados e pontas para fora, haltere ou barra à frente do corpo. Desça com o tronco firme e joelhos na direção dos pés e suba empurrando o chão." },
  { id: "remada-cavalinho", nome: "Remada cavalinho (T-bar)", grupo: "costas", secundarios: ["biceps"], execucao: "Em pé sobre a máquina, tronco inclinado e coluna neutra. Puxe a barra em direção ao peito, cotovelos junto ao corpo, apertando as escápulas, e desça controlando." },
  { id: "remada-maquina", nome: "Remada na máquina (articulada)", grupo: "costas", secundarios: ["biceps"], execucao: "Peito apoiado no suporte. Puxe as alças em direção ao tronco até as escápulas se aproximarem e volte devagar, sem tirar o peito do apoio." },
  { id: "remada-neutra", nome: "Remada baixa (pegada neutra)", grupo: "costas", secundarios: ["biceps"], execucao: "Sentado, tronco ereto, triângulo nas mãos. Puxe em direção ao abdômen, cotovelos próximos ao corpo, e volte alongando as costas." },
  { id: "puxada-neutra", nome: "Puxada com pegada neutra", grupo: "costas", secundarios: ["biceps"], execucao: "Triângulo na polia alta, tronco levemente inclinado. Puxe até o peito levando os cotovelos para baixo e para trás." },
  { id: "pullover-polia", nome: "Pullover na polia", grupo: "costas", execucao: "Em pé, braços quase estendidos na polia alta, tronco levemente inclinado. Leve a barra em arco até as coxas usando as costas, sem flexionar os cotovelos." },
  { id: "barra-fixa-supinada", nome: "Barra fixa supinada (chin-up)", grupo: "costas", pesoCorporal: true, secundarios: ["biceps"], execucao: "Pegada com as palmas voltadas para você, na largura dos ombros. Puxe o queixo acima da barra. Em carga extra, informe só o peso adicionado." },
  { id: "remada-curvada-w", nome: "Remada curvada (barra W)", grupo: "costas", secundarios: ["biceps", "posterior-coxa"], execucao: "Tronco inclinado com a coluna neutra, pegada na barra W. Puxe em direção ao umbigo, cotovelos junto ao corpo, e desça controlando." },
  { id: "desenvolvimento-barra", nome: "Desenvolvimento (barra)", grupo: "ombros", secundarios: ["triceps"], execucao: "Em pé ou sentado, barra na altura da clavícula. Empurre para cima até quase estender os cotovelos, passando a cabeça para trás da barra, e desça controlando." },
  { id: "elevacao-lateral-polia", nome: "Elevação lateral na polia", grupo: "ombros", execucao: "De lado para a polia baixa, puxe o cabo com o braço de fora em arco até a altura do ombro, cotovelo levemente flexionado, e volte devagar." },
  { id: "elevacao-lateral-maquina", nome: "Elevação lateral na máquina", grupo: "ombros", execucao: "Sentado, cotovelos apoiados nas almofadas. Eleve os braços lateralmente até a altura dos ombros e desça sem soltar a tensão." },
  { id: "elevacao-frontal-polia", nome: "Elevação frontal na polia", grupo: "ombros", execucao: "De costas para a polia baixa, cabo entre as pernas. Eleve o braço à frente até a altura do ombro, sem balançar o tronco." },
  { id: "elevacao-lateral-inclinada", nome: "Elevação lateral inclinada (unilateral)", grupo: "ombros", execucao: "Deitado de lado em um banco inclinado ou apoiado em um suporte, haltere em uma mão. Eleve o braço lateralmente até a altura do ombro e desça controlando." },
  { id: "triceps-corda", nome: "Tríceps corda na polia", grupo: "triceps", execucao: "Cotovelos fixos ao lado do corpo. Estenda os braços abrindo a corda ao final do movimento e volte devagar até 90°." },
  { id: "triceps-invertido", nome: "Tríceps pegada invertida na polia", grupo: "triceps", execucao: "Pegada supinada na barra reta, cotovelos fixos ao lado do corpo. Estenda os braços para baixo e volte controlando." },
  { id: "triceps-unilateral-polia", nome: "Tríceps unilateral na polia", grupo: "triceps", execucao: "Um braço por vez na polia alta, cotovelo fixo ao lado do corpo. Estenda o braço por completo e volte devagar." },
  { id: "triceps-coice", nome: "Tríceps coice (kickback)", grupo: "triceps", execucao: "Tronco inclinado, braço junto ao corpo e cotovelo a 90°. Estenda o braço para trás até alinhar com o tronco e volte controlando." },
  { id: "triceps-maquina", nome: "Tríceps na máquina", grupo: "triceps", execucao: "Sentado, cotovelos apoiados. Estenda os braços empurrando as alças até quase travar e volte devagar." },
  { id: "frances-unilateral", nome: "Francês unilateral (haltere)", grupo: "triceps", execucao: "Haltere em uma mão atrás da cabeça, cotovelo apontando para cima. Estenda o braço e volte controlando, sem abrir o cotovelo." },
  { id: "bicicleta", nome: "Bicicleta", grupo: "quadriceps", cardio: true, gruposFadiga: ["quadriceps", "posterior-coxa"], execucao: "Banco na altura do quadril, joelho quase estendido no ponto mais baixo do pedal. Mantenha cadência constante e o tronco estável." },
  { id: "escada", nome: "Escada (stair)", grupo: "quadriceps", cardio: true, gruposFadiga: ["quadriceps", "posterior-coxa", "gluteos"], execucao: "Suba os degraus com o tronco ereto, apoiando o pé inteiro e sem se segurar nos corrimãos mais do que o necessário." },
  { id: "corda-pular", nome: "Corda de pular", grupo: "panturrilha", cardio: true, gruposFadiga: ["panturrilha", "quadriceps"], execucao: "Pulos curtos e leves na ponta dos pés, cotovelos junto ao corpo e giro vindo dos punhos. Mantenha ritmo constante." },
];

/** Cada 10 minutos de cardio valem 1 ponto de fadiga em cada grupo envolvido. */
export const MINUTOS_POR_PONTO_CARDIO = 10;

export const PESO_FADIGA_SECUNDARIA = 0.5;

/** Peso de fadiga por grupo: cardio vale 1 em cada grupo envolvido; musculação, 1 no principal e 0,5 em cada secundário. */
export function pesosFadigaDoAparelho(a: AparelhoAcademia): [GrupoMuscular, number][] {
  if (a.gruposFadiga) return a.gruposFadiga.map((g) => [g, 1]);
  return [[a.grupo, 1], ...(a.secundarios ?? []).map((g): [GrupoMuscular, number] => [g, PESO_FADIGA_SECUNDARIA])];
}

export function ehCardio(aparelhoId: string): boolean {
  return aparelhoPorId(aparelhoId)?.cardio === true;
}

function pontosDaSerie(s: SerieAcademia): number {
  return s.minutos ? Math.max(1, Math.ceil(s.minutos / MINUTOS_POR_PONTO_CARDIO)) : 1;
}

/** "40kg × 10" na musculação; "20 min · nível 5" no cardio. */
export function descreverSerie(s: SerieAcademia): string {
  if (s.minutos === undefined) return `${s.carga}kg × ${s.reps}`;
  return s.nivel ? `${s.minutos} min · nível ${s.nivel}` : `${s.minutos} min`;
}

export function aparelhoPorId(id: string): AparelhoAcademia | undefined {
  return CATALOGO_APARELHOS.find((a) => a.id === id);
}

function chave(t: TreinoAcademia): string {
  return normalizarTexto(t.nome);
}

export function nomeTreinoDuplicado(treinos: TreinoAcademia[], nome: string, ignorarId?: string): boolean {
  const alvo = normalizarTexto(nome);
  return treinos.some((t) => t.id !== ignorarId && chave(t) === alvo);
}

export function criarTreino(
  treinos: TreinoAcademia[],
  entrada: EntradaTreinoAcademia,
  id: string
): TreinoAcademia[] | "duplicado" | "sem_aparelhos" {
  if (entrada.aparelhoIds.length === 0) return "sem_aparelhos";
  if (nomeTreinoDuplicado(treinos, entrada.nome)) return "duplicado";
  return [...treinos, { id, nome: entrada.nome.trim(), aparelhoIds: entrada.aparelhoIds }];
}

export function editarTreino(
  treinos: TreinoAcademia[],
  id: string,
  entrada: EntradaTreinoAcademia
): TreinoAcademia[] | "duplicado" | "sem_aparelhos" {
  if (!treinos.some((t) => t.id === id)) return treinos;
  if (entrada.aparelhoIds.length === 0) return "sem_aparelhos";
  if (nomeTreinoDuplicado(treinos, entrada.nome, id)) return "duplicado";
  return treinos.map((t) => (t.id === id ? { id, nome: entrada.nome.trim(), aparelhoIds: entrada.aparelhoIds } : t));
}

export function removerTreino(treinos: TreinoAcademia[], id: string): TreinoAcademia[] {
  return treinos.filter((t) => t.id !== id);
}

export function registrarSerie(series: SerieAcademia[], entrada: EntradaSerieAcademia, id: string, agora: string): SerieAcademia[] {
  return [...series, { ...entrada, id, criadoEm: agora }];
}

export function removerSerie(series: SerieAcademia[], id: string): SerieAcademia[] {
  return series.filter((s) => s.id !== id);
}

export function proximaSerie(series: SerieAcademia[], execucaoId: string, aparelhoId: string): number {
  return series.filter((s) => s.execucaoId === execucaoId && s.aparelhoId === aparelhoId).length + 1;
}

/** Última série registrada desse aparelho, pra comparar progresso; ignora a execução atual (ainda em andamento). */
export function ultimaSerie(series: SerieAcademia[], aparelhoId: string, ignorarExecucaoId?: string): SerieAcademia | undefined {
  return [...series]
    .filter((s) => s.aparelhoId === aparelhoId && (!ignorarExecucaoId || s.execucaoId !== ignorarExecucaoId))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
}

/** Treino montado (TreinoAcademia) nunca muda aqui; a execução guarda sua própria cópia de aparelhos, editável só para o dia. */
export function iniciarExecucao(execucoes: ExecucaoTreino[], treino: TreinoAcademia, id: string, agora: string, hoje: string): ExecucaoTreino[] {
  return [...execucoes, { id, treinoId: treino.id, data: hoje, aparelhoIds: [...treino.aparelhoIds], inicio: agora }];
}

export function finalizarExecucao(execucoes: ExecucaoTreino[], id: string, agora: string): ExecucaoTreino[] {
  return execucoes.map((e) => {
    if (e.id !== id || e.fim) return e;
    const duracaoSegundos = Math.max(0, Math.round((new Date(agora).getTime() - new Date(e.inicio).getTime()) / 1000));
    return { ...e, fim: agora, duracaoSegundos };
  });
}

export function adicionarAparelhoExecucao(execucoes: ExecucaoTreino[], id: string, aparelhoId: string): ExecucaoTreino[] {
  return execucoes.map((e) => (e.id === id && !e.aparelhoIds.includes(aparelhoId) ? { ...e, aparelhoIds: [...e.aparelhoIds, aparelhoId] } : e));
}

export function removerAparelhoExecucao(execucoes: ExecucaoTreino[], id: string, aparelhoId: string): ExecucaoTreino[] {
  return execucoes.map((e) => (e.id === id ? { ...e, aparelhoIds: e.aparelhoIds.filter((a) => a !== aparelhoId) } : e));
}

/** Execução do dia ainda em andamento (sem fim) desse treino, se houver. */
export function execucaoAtivaDoTreino(execucoes: ExecucaoTreino[], treinoId: string): ExecucaoTreino | undefined {
  return execucoes.find((e) => e.treinoId === treinoId && !e.fim);
}

/** "Hoje"/"Ontem" pros casos comuns; a própria data nos demais. */
export function rotuloUltimoTreino(data: string, hoje: string): string {
  const dias = diasEntre(data, hoje);
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return data;
}

export function formatarDuracao(segundos: number): string {
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${horas}h ${String(resto).padStart(2, "0")}min`;
}

/** Hora local "HH:mm" de um instante ISO. */
export function formatarHorario(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export interface PontoEvolucao {
  data: string;
  /** Maior carga do dia; no cardio, o maior nível. */
  cargaMaxima: number;
  /** Soma de carga × reps das séries do dia; no cardio, a soma de minutos. */
  volume: number;
}

/** Maior carga e volume por dia nesse aparelho, em ordem cronológica — base do gráfico de evolução. */
export function evolucaoPorAparelho(series: SerieAcademia[], aparelhoId: string): PontoEvolucao[] {
  const porDia = new Map<string, PontoEvolucao>();
  for (const s of series) {
    if (s.aparelhoId !== aparelhoId) continue;
    const ponto = porDia.get(s.data) ?? { data: s.data, cargaMaxima: 0, volume: 0 };
    if (s.minutos !== undefined) {
      ponto.cargaMaxima = Math.max(ponto.cargaMaxima, s.nivel ?? 0);
      ponto.volume += s.minutos;
    } else {
      ponto.cargaMaxima = Math.max(ponto.cargaMaxima, s.carga);
      ponto.volume += s.carga * s.reps;
    }
    porDia.set(s.data, ponto);
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data));
}

export interface ResumoHistoricoAparelho {
  recorde: number | null;
  /** Variação percentual da carga máxima do primeiro dia para a do último; null com menos de 2 dias. */
  variacaoDesdeInicio: number | null;
  sessoes: number;
}

export function resumoHistoricoAparelho(series: SerieAcademia[], aparelhoId: string): ResumoHistoricoAparelho {
  const pontos = evolucaoPorAparelho(series, aparelhoId);
  if (pontos.length === 0) return { recorde: null, variacaoDesdeInicio: null, sessoes: 0 };
  const primeiro = pontos[0].cargaMaxima;
  const ultimo = pontos[pontos.length - 1].cargaMaxima;
  return {
    recorde: Math.max(...pontos.map((p) => p.cargaMaxima)),
    variacaoDesdeInicio: pontos.length > 1 && primeiro > 0 ? ((ultimo - primeiro) / primeiro) * 100 : null,
    sessoes: pontos.length,
  };
}

export const JANELA_VOLUME_DIAS = 7;
export const META_SERIES_SEMANA_MIN = 15;
export const META_SERIES_SEMANA_MAX = 20;

export const PESO_SERIE_SECUNDARIA = 0.5;

export function formatarSeries(n: number): string {
  return n % 1 === 0 ? String(n) : n.toFixed(1).replace(".", ",");
}

/** Séries de musculação dos últimos JANELA_VOLUME_DIAS dias por grupo: 1 no principal, 0,5 em cada secundário. */
export function seriesPorGrupo(series: SerieAcademia[], hoje: string): Record<GrupoMuscular, number> {
  const total = {} as Record<GrupoMuscular, number>;
  for (const g of GRUPOS_MUSCULARES) total[g] = 0;
  for (const s of series) {
    const dias = diasEntre(s.data, hoje);
    if (dias < 0 || dias >= JANELA_VOLUME_DIAS) continue;
    const aparelho = aparelhoPorId(s.aparelhoId);
    if (!aparelho || aparelho.cardio) continue;
    total[aparelho.grupo] += 1;
    for (const g of aparelho.secundarios ?? []) total[g] += PESO_SERIE_SECUNDARIA;
  }
  return total;
}

/** Série de musculação vale 1 ponto no principal e 0,5 em cada secundário; cardio vale 1 ponto a cada MINUTOS_POR_PONTO_CARDIO em cada grupo envolvido. */
export function cargasAcademiaPorGrupo(series: SerieAcademia[]): CargasPorGrupo {
  const cargas = cargasVazias();
  for (const s of series) {
    const aparelho = aparelhoPorId(s.aparelhoId);
    if (!aparelho) continue;
    const pontos = pontosDaSerie(s);
    for (const [g, peso] of pesosFadigaDoAparelho(aparelho)) cargas[g].push({ data: s.data, pontos: pontos * peso });
  }
  return cargas;
}

export function fadigaPorGrupo(series: SerieAcademia[], hoje: string): Record<GrupoMuscular, NivelFadiga> {
  return fadigaAcumulada(hoje, cargasAcademiaPorGrupo(series));
}
