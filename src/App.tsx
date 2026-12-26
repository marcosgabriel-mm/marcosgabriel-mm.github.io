import { useEffect, useRef, useState } from 'react';
import { Motor } from './cena/motor';
import { useEstado, type Tela } from './estado';
import { som, type CenaSom } from './som';
import { Boot, Ligar, Menu, Vermelha } from './telas/Inicio';
import { Navegador, PaginaProjeto, Torres } from './telas/Projetos';
import { Config, Contato, Sobre, Versao } from './telas/Sistema';

const SOM_DA_TELA: Record<Tela, CenaSom> = {
  desligado: 'nada', boot: 'boot', menu: 'menu', sobre: 'menu', contato: 'menu', config: 'menu', versao: 'menu', navegador: 'navegador', torres: 'torres', projeto: 'torres', vermelha: 'vermelha',
};

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [motor, setMotor] = useState<Motor | null>(null);
  const tela = useEstado((e) => e.tela);
  const modo = useEstado((e) => e.som);
  const formato = useEstado((e) => e.formato);
  const tv = useEstado((e) => e.tv);
  const idioma = useEstado((e) => e.idioma);

  useEffect(() => {
    let m: Motor;
    try {
      m = new Motor(canvas.current!);
    } catch {
      // sem WebGL o site continua inteiro, só que sem o fundo 3D
      document.documentElement.dataset.sem3d = '';
      return;
    }
    m.aoTerminarBoot = () => useEstado.getState().ir('menu');
    setMotor(m);
    if (import.meta.env.DEV) Object.assign(window, { motor: m, estado: useEstado, som });
    return () => {
      m.destruir();
      setMotor(null);
    };
  }, []);

  useEffect(() => som.modo(modo), [modo]);
  useEffect(() => som.cena(SOM_DA_TELA[tela]), [tela]);
  useEffect(() => {
    document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en';
  }, [idioma]);
  // quem chega por um link direto não passa pelo botão de ligar: o som começa no primeiro gesto
  useEffect(() => {
    const acordar = () => {
      if (useEstado.getState().tela !== 'desligado') void som.iniciar();
    };
    addEventListener('pointerdown', acordar);
    addEventListener('keydown', acordar);
    return () => {
      removeEventListener('pointerdown', acordar);
      removeEventListener('keydown', acordar);
    };
  }, []);

  return (
    <div className="palco" data-formato={formato} data-tela={tela}>
      <canvas ref={canvas} aria-hidden="true" />
      {tela === 'desligado' && <Ligar />}
      {tela === 'boot' && <Boot />}
      {tela === 'menu' && <Menu />}
      {tela === 'navegador' && <Navegador motor={motor} />}
      {tela === 'torres' && <Torres motor={motor} />}
      {tela === 'projeto' && <PaginaProjeto />}
      {tela === 'sobre' && <Sobre />}
      {tela === 'contato' && <Contato />}
      {tela === 'config' && <Config />}
      {tela === 'versao' && <Versao />}
      {tela === 'vermelha' && <Vermelha />}
      {tv && <div className="tv" aria-hidden="true" />}
    </div>
  );
}
