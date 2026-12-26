# Portfólio no estilo do PlayStation 2

Site pessoal de Marcos Gabriel, com a abertura, o menu e o cartão de memória do PS2 refeitos em Three.js.

No console, as torres da abertura mostram quantas vezes cada jogo foi aberto. Aqui elas mostram os commits: a altura da torre principal vem do total de commits do projeto, e com 14, 24, 34, 44 e 54 commits ele ganha mais uma torre, até seis.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # contagem de commits e distribuição das torres
npm run build      # gera dist/
npm run projetos   # lê os commits do GitHub de novo
```

`npm run projetos` usa `GITHUB_TOKEN` ou `GH_TOKEN`, se existir. Sem token, o GitHub aceita 60 pedidos por hora.

## Mudar o conteúdo

| O quê | Onde |
|---|---|
| Projetos: nome, descrição, stack, ícone | `content/projetos.json` |
| Textos em português e inglês, habilidades, contatos | `src/telas/textos.ts` |
| Ícones 3D | `src/cena/icones.ts` |
| Currículo e foto | `public/` |

Em `content/projetos.json`, `"contar": "autor"` conta só os commits do dono da conta (projetos em grupo e forks), e `"todos"` conta todos. Depois de mudar esse arquivo, rode `npm run projetos`.

## Projetos novos

Repositório público novo da conta entra sozinho na segunda-feira seguinte, ou no próximo push na `main`. Forks e repositórios privados ficam de fora. A descrição, as linguagens e o site vêm do GitHub: preencha a descrição do repositório para o projeto não aparecer só como "Projeto em Python.".

- **Texto melhor, em duas línguas e com outro ícone:** adicione o projeto em `content/projetos.json`. O que está lá vale mais que o do GitHub.
- **Esconder um projeto:** ponha `dono/repositorio` na lista `ignorar` do mesmo arquivo.
- **Repositório de outra conta ou organização:** só entra pelo `content/projetos.json`.
- **Projeto que virou privado ou foi apagado:** sai do site na próxima atualização.

## Como está montado

- `src/cena/motor.ts`: um canvas só. A imagem segue a ordem do console: cena, mistura com o quadro anterior, névoa e luzes, vidro que refrata a tela, desfoque e fade.
- `src/cena/mundo-*.ts`: as torres, o relógio do menu (marca a hora de quem visita) e o cartão de memória.
- `src/telas/`: a interface em HTML, com teclado, mouse, toque e controle de videogame.
- `src/som/`: sons originais em `public/sons/` e a versão recriada em `sintese.ts`. Se um arquivo original faltar, o recriado toca no lugar.

## Conferir

```bash
node scripts/dev/fluxo.mjs http://localhost:5173/   # percorre o site (com o npm run dev no ar)
node scripts/dev/toque.mjs http://localhost:5173/   # no celular, vê se todo botão recebe o toque
node scripts/dev/fps.mjs                            # mede os quadros do dist/
node scripts/dev/som.mjs                            # mede os sons recriados
```

## Publicação

O push na `main` publica no GitHub Pages. Toda segunda-feira o site é gerado de novo, para as torres acompanharem os commits.

Uma vez por mês o robô do GitHub grava os números lidos na `main`, porque o GitHub desliga o agendamento de repositório parado há 60 dias. Por isso, rode `git pull` antes de voltar a mexer no projeto.

## Se pedirem para tirar os sons originais

Apague `public/sons/`. O site passa a usar os sons recriados sem nenhuma outra mudança.

## Créditos

- Regra das torres, câmera e ordem dos efeitos: notas do [PS2BootInspectionTool](https://github.com/NamasteJasutin/PS2BootInspectionTool) (MIT).
- Homenagem de fã, sem ligação com a Sony. PlayStation é marca da Sony Interactive Entertainment, e os sons originais pertencem a ela.
