/** Origem do som: gravações do console, versão recriada por síntese ou nada. */
export type ModoSom = 'original' | 'recriado' | 'mudo';

/** Sons curtos, disparados por uma ação. */
export type Efeito = 'cursor' | 'confirmar' | 'voltar' | 'erro' | 'logo' | 'mergulho';

/** Fundo contínuo de cada tela. 'boot' toca uma vez, as outras ficam em laço. */
export type CenaSom = 'nada' | 'boot' | 'menu' | 'torres' | 'navegador' | 'vermelha';

export interface Som {
  /** Cria o AudioContext. Só pode ser chamado dentro de um gesto do usuário. Chamar de novo não faz nada. */
  iniciar(): Promise<void>;
  modo(m: ModoSom): void;
  modoAtual(): ModoSom;
  efeito(e: Efeito): void;
  /** Troca o fundo com fusão. A mesma cena duas vezes não reinicia. */
  cena(c: CenaSom): void;
  /** 0 a 1 */
  volume(v: number): void;
  /** Volume do momento (0 a 1), para a cena 3D reagir ao som. Sem alocar memória. */
  nivel(): number;
}
