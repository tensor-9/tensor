<div align="center">

<img src="../assets/tensor-readme-hero.svg" alt="Tensor: reverse engineering for your coding agent" width="1200" />

[English](../../README.md) · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · **Português (Brasil)** · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · [Italiano](README_it.md)
· [Ελληνικά](README_el.md) · [മലയാളം](README_ml.md) · [Roman Urdu](README_ur-Latn.md) · [Română](README_ro.md) · [Български](README_bg.md)

# Tensor: kit de engenharia reversa

### Inspecione binários, aplicativos e processos em execução a partir do seu agente e veja as evidências por trás de cada resposta.

[npm](https://www.npmjs.com/package/tensor-agents) · [tool catalog](../reference/mcp-contracts.md#generated-catalog) · [Node.js](#current-status) · [skills.sh](https://skills.sh/tensor-9/tensor/tensor-reverse-engineering) · [MIT](../../LICENSE)

**[Site](https://tensor-9.github.io/tensor/pt-BR/) · [Guias](https://tensor-9.github.io/tensor/pt-BR/guides/) · [Casos de uso](https://tensor-9.github.io/tensor/pt-BR/showcase/)**

[Início rápido](#início-rápido) · [Como uma sessão acontece](#como-o-tensor-funciona) · [Alvos e formatos suportados](#o-que-você-pode-analisar) · [Estudos de caso](#casos-de-uso) · [Ambientes para agentes](#build-rl-environments) · [Perguntas frequentes](#perguntas-frequentes) · [Documentação](#documentação)

<code>npx tensor-agents setup</code>

</div>

> [!IMPORTANT]
> O Tensor é publicado em [tensor-9/tensor](https://github.com/tensor-9/tensor), [tensor-9.github.io/tensor](https://tensor-9.github.io/tensor/) e no [pacote npm tensor-agents](https://www.npmjs.com/package/tensor-agents).
> Instale e atualize apenas por essas fontes. Um nome de repositório parecido ou um README copiado não tornam uma compilação oficial.

---

Entregue ao seu agente o programa que você quer entender. O Tensor abre o alvo, segue o código relevante e relata o comportamento, as observações que o sustentam e o que não foi possível determinar.

Ele funciona com binários nativos, pacotes JavaScript e Electron, assemblies .NET, pacotes Android, firmware, arquivos de modelo e sites, em um cliente MCP ou no terminal. Tudo roda na sua máquina, e cada resultado mantém as evidências, os limites e as perguntas em aberto que o produziram.

`npx tensor-agents setup` registra o Tensor no seu agente e adiciona o fluxo de investigação. A análise nativa usa a instalação de Hopper, Ghidra, IDA ou Kuna que você já tem, e a configuração pode instalar o Hopper com a sua aprovação; a análise estática de JavaScript não precisa de nenhum mecanismo de análise.

> **[Abra o site do Tensor](https://tensor-9.github.io/tensor/pt-BR/)** para configuração por agente, guias ilustrados e estudos de caso reais.

## Início rápido

No Linux, iniciar Ghidra, JADX e ferramentas de firmware e analisar JavaScript/Electron estaticamente exige um `ps` compatível com procps no `PATH` do Tensor para verificar a propriedade dos processos. Veja o pré-requisito do Linux.

### Configure seu agente

Com Node.js e npm instalados, execute:

```bash
npm install --global tensor-agents
tensor setup
```

Escolha seus agentes, revise as alterações propostas e aprove-as. A configuração adiciona o servidor MCP do Tensor e as instruções de fluxo de trabalho correspondentes, com backups das configurações existentes. Reinicie seu agente depois.

A configuração oferece suporte ao Claude Code, Codex, Cursor, Gemini CLI, Grok Build e [outros agentes](../getting-started/installation.md#supported-agents). Consulte [instalação e configuração](../getting-started/installation.md) para configurar provedores e registrar o MCP manualmente.

O MCP usa esquemas de entrada compactos por padrão. As orientações que um esquema compacto omite seguem a descrição da ferramenta. Todas as ferramentas e a validação canônica do servidor permanecem iguais; veja o guia dos contratos MCP.

A configuração registra diretamente o runtime escolhido e o script de entrada do Tensor. Ao usar um executor de pacotes, mantenha sua entrada de cache e o runtime; obtenha o pacote em um diretório confiável fora do projeto alvo. Consulte o guia de instalação.

Os esquemas de saída são omitidos de `tools/list` por padrão: nenhuma API de modelo os lê, e o Tensor valida cada resultado por conta própria. Defina `TENSOR_MCP_OUTPUT_SCHEMA_PROFILE=compact` no registro MCP para anunciar cada esquema de saída dentro de 4096 bytes. Em todas as configurações, a validação do servidor e os resultados estruturados continuam completos. Consulte “Output schemas” no guia de contratos MCP.

### Peça ao seu agente

```text
Investigue como a busca funciona no aplicativo Notes, mostre as evidências e crie uma funcionalidade semelhante para o meu projeto.
```

Substitua Notes pelo aplicativo alvo e indique a funcionalidade que deseja entender.

### Use o terminal

Inspecione um diretório extraído de um aplicativo JavaScript/Electron ou um arquivo ASAR:

```bash
npx -y tensor-agents@latest analyze-javascript-application /absolute/path/to/app --json
```

O resultado inclui módulos, importações, limites do Electron e suas evidências. Substitua o caminho pelo do seu alvo, como `"D:/apps/example"` no Windows.

Para instalar o comando `tensor` e usá-lo regularmente:

```bash
npm install --global tensor-agents
tensor --help
```

Para análise nativa, configure primeiro um provedor. Consulte o [guia de CLI e Evidence](../getting-started/cli.md) para comandos nativos, seleção de provedores, snapshots e uso em scripts.

### Atualize o Tensor

O Tensor muda rapidamente, e novas versões incluem correções frequentes de bugs. Mantenha sua instalação atualizada.

Para uma CLI instalada pelo `npm install --global` / `bun add --global`:

```bash
tensor update
```

`tensor --update` é um alias de `tensor update` com as mesmas opções globais de saída. Os comandos de atualização guardam no máximo 4 MiB de stdout/stderr combinados. Metadados grandes demais são rejeitados após a saída; instalações detalhadas mantêm diagnósticos limitados. O progresso respeita a contrapressão do terminal e espera as gravações enviadas.

Atualizações globais com Bun exigem Bun 1.2.17 ou posterior. Atualize versões antigas manualmente antes de executar `tensor update`.

Para atualizar os registros dos agentes e a skill, execute o comando de configuração exibido pela atualização.

Se você usa `npx`, atualize a configuração do agente com:

```bash
npx tensor-agents@latest setup
```

Revise as alterações de configuração e reinicie seu agente. Para comandos avulsos da CLI, use `npx tensor-agents@latest` seguido do comando.

Com Bun, use `bunx tensor-agents@latest` no lugar de `npx tensor-agents@latest`.

<a id="como-o-tensor-funciona"></a>

## Como uma sessão acontece

Seu agente envia ao Tensor uma pergunta sobre um alvo local via MCP. O Tensor inspeciona e rastreia o alvo com as ferramentas de análise configuradas e devolve os achados com suas evidências, para que o agente faça novas perguntas, explique o comportamento ou escreva e teste uma implementação. A CLI usa os mesmos fluxos.

![Fluxo de investigação do Tensor: seu agente pergunta sobre um alvo local, o Tensor o inspeciona e rastreia com ferramentas de análise, e o agente usa o código, as referências e os pontos desconhecidos retornados para explicar, implementar e testar.](../../website/public/assets/figures/tensor-investigation-flow.svg)

[Abra a figura em tamanho completo](../../website/public/assets/figures/tensor-investigation-flow.svg).

<a id="o-que-você-pode-analisar"></a>

## Alvos e formatos suportados

O Tensor requer Node.js 22.x (>=22.23.4), 24.x (>=24.22.1) ou 26+ (>=26.12.1), além do npm. As ferramentas adicionais e os sistemas anfitriões compatíveis dependem do alvo:

| Alvo                        | O que o Tensor retorna                                                                                                  | Requisitos e guia                                                                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Binários nativos            | Pseudocódigo, assembly, strings, símbolos, chamadas e referências                                                       | Hopper, Ghidra, IDA ou Kuna; [análise nativa](../guides/native/native-investigation.md)                                                                          |
| Estrutura ELF sem execução  | Seções, segmentos, símbolos/relocações originais e possíveis mecanismos de mitigação identificados por análise estática | pwntools fornecido pelo chamador no Linux x64; [diagnóstico de binários](../guides/native/binary-diagnostics.md)                                                 |
| PE certificates             | Authenticode WIN_CERTIFICATE entries and PKCS#7 signer/X.509 identity fields                                            | Built-in static PE inspection; [PE certificates](../pe-certificates.md)                                                                                          |
| PE imports                  | Import and delay-load DLL names, ordinals, IAT RVAs and pefile import hash                                              | Built-in static PE inspection; [PE imports](../pe-imports.md)                                                                                                    |
| Windows shortcuts           | Shell Link target, arguments, working dir, ExtraData and Tracker droid facts                                            | Built-in static LNK inspection; [Windows shortcuts](../guides/native/windows-shortcut.md)                                                                        |
| Bytecode EVM                | Seletores de despacho, offsets de bytes, argumentos inferidos e mutabilidade                                            | Entrada local com bytes brutos ou representação hexadecimal no Linux x64; [guia de EVM sem execução](../guides/evm/evm-bytecode.md)                              |
| Rust binaries               | Embedded cargo-auditable dependency list                                                                                | [Rust binaries](../rust-binaries.md)                                                                                                                             |
| ELF notes                   | PT_NOTE/SHT_NOTE owners, types, GNU build-id and ABI-tag fields                                                         | Built-in static ELF inspection; [ELF notes](../elf-notes.md)                                                                                                     |
| DWARF compile units         | Compile-unit name, directory, producer, language, and dwo_name                                                          | Built-in static ELF, Mach-O, and PE inspection; [DWARF compile units](../guides/native/dwarf-units.md)                                                           |
| ELF dependencies            | DT_NEEDED, SONAME, RPATH/RUNPATH, GNU versions, and undefined imports                                                   | Built-in static ELF inspection; [ELF dependencies](../elf-dependencies.md)                                                                                       |
| Binary hardening            | PIE, NX, RELRO, CFG and related header flags for ELF, PE and Mach-O                                                     | Built-in static header inspection; [binary hardening](../binary-hardening.md)                                                                                    |
| Linux kernel modules        | .modinfo keys, __versions CRCs, this_module presence, and signature trailer                                             | Built-in static ELF inspection; [kernel modules](../kernel-modules.md)                                                                                           |
| Erlang BEAM                 | IFF chunks, atoms, exports, and tables                                                                                  | Built-in static BEAM inspection; [Erlang BEAM](../erlang-beam.md)                                                                                                |
| Apple IPS crashes           | .ips metadata, threads, images, registers and crash classes                                                             | Built-in static JSON inspection; [Apple IPS](../apple-ips.md)                                                                                                    |
| Falhas do Linux registradas | Registros note brutos, registradores/sinais de cada thread registrada e candidatos opcionais a mapeamentos              | pwntools fornecido pelo chamador no Linux x64; GDB/pwndbg opcionais; [falhas registradas](../guides/native/recorded-crashes.md)                                  |
| Instalações desktop         | Ambientes candidatos, arquivos de evidência, componentes e próximos passos                                              | Inspeção limitada de diretórios e cabeçalhos；[Aplicações desktop](../desktop-applications.md)                                                                   |
| JavaScript / Electron       | Módulos, importações, source maps, rotas, IPC e relações com complementos nativos                                       | Node.js e npm; [análise de aplicativos](../guides/javascript/javascript-application-workflows.md); Linux: procps `ps`                                            |
| Sites                       | Estrutura da página, scripts, observações de rede e capturas de tela solicitadas                                        | Um navegador da família Chrome; [análise do navegador](../guides/web/browser-observation.md)                                                                     |
| Capturas de rede salvas     | Requisições, respostas, payloads acessíveis e localizações de origem                                                    | HAR / Fiddler Everywhere SAZ; mitmdump no Linux para capturas no formato nativo do mitmproxy; [guia de capturas](../guides/web/web-network-captures.md)          |
| Capturas de pacotes         | Endpoints, DNS, TLS SNI, distribuição de protocolos e requisições HTTP                                                  | tshark e capinfos fornecidos pelo chamador (verificados no Linux); [guia pcap](../guides/data/pcap-analysis.md)                                                  |
| Assemblies .NET             | Metadados, instruções CIL, dependências nativas declaradas e comparações de builds                                      | Inspeção estática; [guia de código gerenciado](../guides/managed/managed-code-analysis.md)                                                                       |
| PyInstaller                 | CArchive, PYZ, Python bytecode                                                                                          | Static inspection; [Python packaged applications](../python-packaged-applications.md)                                                                            |
| Deno compile binaries       | Virtual files, entry point, recorded options, npm snapshot length                                                       | Static inspection; [Deno compile executables](../deno-standalone.md)                                                                                             |
| APKs Android                | Declarações do manifesto, classes, métodos descompilados e referências                                                  | JADX sem interface gráfica e um JDK completo no Linux/macOS/Windows x64; [guia de Android](../guides/android/android-analysis.md)                                |
| Dispositivos Android        | Dispositivos, pacotes, processos, logs, despejos, capturas de tela e transferências de APK/arquivos                     | adb fornecido pelo chamador (emulador ou aparelho); [guia de ADB](../guides/android/adb-device-analysis.md)                                                      |
| Projetos JEB                | Unidades de projeto do motor, hashes de artefatos e pseudocódigo de tipos/métodos                                       | Um cliente JEB iniciado pelo chamador servindo MCP, selecionado com TENSOR_JEB_MCP_URL; [guia de JEB](../providers/jeb-analysis.md)                              |
| Recursos do Android         | Manifesto decodificado, tabelas de strings, idiomas e fatos de versão                                                   | Lançador do Apktool fornecido pelo chamador; [guia de recursos](../guides/android/apktool-resource-analysis.md)                                                  |
| Aplicativos Flutter         | Hash de snapshot Dart, hashes de bibliotecas por ABI e procedência de build do motor                                    | Nenhuma (análise estática de APK); [guia Flutter](../guides/android/flutter-analysis.md)                                                                         |
| Firmware                    | Regiões, resultados de extração e encaminhamentos à análise nativa                                                      | Binwalk / Unblob no Linux; [guia de firmware](../guides/firmware/firmware-analysis.md)                                                                           |
| Pacotes gravados            | Campos selecionados, valores repetidos, filtros e regras de decodificação                                               | Linux: TShark 4.x + prlimit; [guia de capturas](../guides/data/packet-captures.md)                                                                               |
| Sinais lógicos gravados     | Anotações do decodificador, intervalos de amostras e diagnósticos                                                       | Linux: sigrok-cli 0.7.2 + prlimit; [guia de sinais](../guides/signals/signal-recordings.md)                                                                      |
| Pacotes e recursos          | Inventários de arquivos, digests, plists, estrutura de bundles Apple e recursos extraídos                               | [Guia de artefatos e JavaScript](../guides/javascript/javascript-artifact-reconstruction.md), [aplicativos Apple](../guides/apple/apple-application-analysis.md) |
| Comportamento de processos  | Saída do terminal, interações, observações de encerramento e do sistema de arquivos, e comparações entre execuções      | Linux/macOS com PTY nativo; [captura de processos](../guides/runtime/process-capture.md)                                                                         |
| Binários Go                 | Versão do compilador embutida, módulos, substituições e configurações de compilação                                     | Inspeção estática integrada ELF/PE/thin Mach-O; Não precisa instalar Go                                                                                          |
| Bancos SQLite               | Tabelas, colunas, índices, views, gatilhos e linhas selecionadas de tabelas comuns                                      | Snapshot local do banco/WAL; Node.js 24.x >=24.15 ou 26+ com limites nativos do SQLite                                                                           |
| Objetos de código GPU       | Alvos CUDA/HIP, parâmetros e recursos de kernels selecionados, texto PTX preservado                                     | Inspeção estática integrada ELF/PE/fatbin/CUBIN/PTX; [GPU](../gpu-code-objects.md)                                                                               |
| Arquivos de modelos         | Metadados GGUF / safetensors, declarações de tensores e totais derivados                                                | Inspeção de cabeçalhos; hash completo opcional; [GGUF / safetensors](../model-artifacts.md)                                                                      |
| Metadados IL2CPP            | Imagens de assemblies Unity global-metadata.dat, nomes de tipos/métodos e intervalos de índices                         | Decodificação estática das versões 24, 27, 29, 31, 39; sem Unity                                                                                                 |
| Godot PCK                   | Inventário e extração, cabeçalhos/diretórios originais e identidade do conteúdo selecionado                             | Formatos estáticos 2, 3, 4; sem Godot                                                                                                                            |
| Pacotes NuGet               | Identidade do pacote, grupos de dependências, licença, repositório e conteúdo do ZIP                                    | Inspeção estática integrada de .nupkg; [Pacotes NuGet](../guides/managed/nuget-nupkg.md)                                                                         |
| Artefatos WASM              | Validação, seções, formas WAT exatas de importação/exportação e WAT decodificado                                        | Fornecido pelo usuário WABT 1.0.42; `inspect_wasm_artifact`                                                                                                      |
| Assinaturas APK             | Signatários v1/v2/v3/v3.1, impressões digitais de certificados, rotação de chaves e consistência interna dos resumos    | Inspeção estática integrada; `inspect_apk_signature`                                                                                                             |

A inspeção estática de JavaScript e .NET lê os arquivos fornecidos sem executar o aplicativo. A captura em execução inicia o alvo selecionado ou interage com ele usando as permissões do seu usuário; cada guia descreve seus efeitos.

Para inspecionar binários nativos offline, o Tensor também oferece suporte ao GNU objdump e ao Rizin, que você deve fornecer por conta própria. O [guia de ferramentas de engenharia reversa](../reverse-engineering-tools.md) descreve a configuração dos provedores, os comandos da CLI e as limitações de Evidence. O Tensor não instala nem atualiza nenhum desses provedores.

<a id="choosing-a-deep-analysis-provider"></a>

Para binários grandes, aumente o prazo de inicialização com `TENSOR_GHIDRA_STARTUP_TIMEOUT_MS` ou `TENSOR_HOPPER_STARTUP_TIMEOUT_MS`.

Os formatos nativos e os sistemas anfitriões compatíveis variam por provedor. Consulte [configuração do Hopper e Ghidra](../getting-started/installation.md#hopper), o [guia do IDA](../providers/ida-provider.md), [Kuna](../kuna-provider.md) e o [suporte experimental ao Ghidra no Windows](../providers/windows-ghidra-p0.md). O Ghidra também oferece [análise de DOS de 16 bits](../providers/ghidra-dos.md). Para selecionar um provedor, consulte o [guia da CLI](../getting-started/cli.md#choose-a-provider). Verifique a [disponibilidade nas versões](../getting-started/installation.md#released-package-and-main) das funcionalidades adicionadas após a versão mais recente no npm.

<a id="casos-de-uso"></a>

## Estudos de caso

<a href="https://tensor-9.github.io/tensor/pt-BR/showcase/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/tensor-showcases-dark.svg" />
    <img alt="Ilustrações dos estudos de panoramização de áudio do DX-Ball, da ponte da átensor de transferência do Notion e do anel de projéteis do TH04" src="../assets/tensor-showcases.svg" />
  </picture>
</a>

### DX-Ball: reconstruir um cálculo de panorâmica de áudio

Siga uma chamada de áudio até a função auxiliar que converte posição em panorâmica, inspecione as instruções e transforme pseudocódigo incompleto em C. A reconstrução passa em 3.205 casos com o x86 original e reproduz todos os 63 bytes da função compilada.

[Leia o estudo de caso](https://tensor-9.github.io/tensor/pt-BR/showcase/dx-ball/)

### Notion: rastrear a ponte da átensor de transferência do Electron

Encontre a API da átensor de transferência do renderizador, siga-a por preload e IPC até o processo principal e inspecione o formato da átensor de transferência com seus dados de formatação.

[Leia o estudo de caso](https://tensor-9.github.io/tensor/pt-BR/showcase/notion/)

### TH04: recuperar o cálculo de um anel de projéteis no DOS

Inspecione as instruções de 16 bits do jogo original para PC-98, recupere os cálculos de ângulos fixos e direcionados e compare o C++ reconstruído com a saída do compilador da época.

[Leia o estudo de caso](https://tensor-9.github.io/tensor/pt-BR/showcase/th04/)

### Criar ambientes de RL com o Tensor

Grave uma sessão de aplicativo web, transforme sua API em ferramentas e exporte um ambiente que um agente de IA possa usar. Execute com o AgentEnv e adicione tarefas e verificações de recompensa para treinamento RL ou avaliação.

[Guia para criar um ambiente](https://tensor-9.github.io/tensor/guides/rl-environments/) ·
[Veja a demonstração no X](https://x.com/tensortools/status/2112574822584918075?s=20)

Se você usou o Tensor em algo interessante, gostaríamos de conhecer. Compartilhe seu caso em uma [issue](https://github.com/tensor-9/tensor/issues) ou um [pull request](https://github.com/tensor-9/tensor/pulls), incluindo o alvo, sua pergunta, como o Tensor ajudou e o que descobriu.

<a id="build-rl-environments"></a>

## Ambientes para agentes

Crie um ambiente local onde um agente de IA possa praticar tarefas como encontrar uma issue ou criar uma pasta, sem executar o aplicativo original. Use para aprendizado por reforço (RL) ou para testar como o agente conclui tarefas.

O Tensor transforma requisições e respostas de API gravadas em ferramentas que o agente pode chamar. O ambiente usa os dados gravados e só aceita alterações cujos efeitos sejam confirmados pela gravação.

Configure o Tensor no agente e substitua a URL e as tarefas de pastas do exemplo pelas suas:

```text
Use o Tensor para criar um ambiente de RL a partir do meu aplicativo web de teste em
http://127.0.0.1:3000.
Inclua listar, criar, renomear e excluir pastas. Pode criar e remover
pastas de teste, mas não altere os dados existentes.
Salve em uma pasta chamada my-env, verifique quais operações funcionam e diga como executar.
```

<details>
<summary>Usar a linha de comando</summary>

Use estes comandos se já tiver um arquivo com as requisições e respostas do aplicativo gravadas no navegador. Para executar o resultado, você também precisa do AgentEnv e do Docker.

```sh
tensor environment-build ./session.har ./my-env --name my-env --json
agent-env run ./my-env
```

</details>

O Tensor exporta um ambiente executável com um teste básico para verificar se ele inicia e responde. Use com seu framework de RL para definir objetivos, adicionar verificações de recompensa e executar o treinamento.

[Guia para criar um ambiente](https://tensor-9.github.io/tensor/guides/rl-environments/) ·
[Referência de ambientes](../agent-environments.md) ·
[Veja a demonstração no X](https://x.com/tensortools/status/2112574822584918075?s=20)

### Ambientes de aplicativos de desktop

O Tensor também pode criar um ambiente de um aplicativo de desktop Linux, que um agente usa por capturas de tela, mouse e teclado. A partir de um pedido de uma linha, como "Crie um ambiente do Gnote em que o agente adiciona azeite à nota da lista de compras", seu agente instala o aplicativo em um computador de build local, escreve a tarefa, exporta o ambiente e verifica a tarefa em um computador novo. A máquina que o cria precisa de Linux em amd64 ou arm64, Docker e da versão do framework agentenv fixada pelo guia.

[Configurar ambientes de aplicativos de desktop](../desktop-build-computer.md)

## Perguntas frequentes

<details>
<summary><strong>Quais agentes podem usar o Tensor?</strong></summary>

Qualquer agente que ofereça suporte a servidores MCP locais. A configuração prepara os [agentes compatíveis](../getting-started/installation.md#supported-agents); outros clientes podem usar o [registro manual do MCP](../getting-started/installation.md#mcp-registry).

</details>

<details>
<summary><strong>Preciso do Hopper, Ghidra, IDA ou Kuna?</strong></summary>

A análise nativa aprofundada usa um desses motores. A inspeção estática de JavaScript e .NET funciona sem um motor de análise nativa. A configuração pode instalar o Hopper após aprovação; Ghidra, IDA e Kuna usam as instalações existentes. Consulte [configuração dos provedores](../getting-started/installation.md#hopper).

</details>

<details>
<summary><strong>Preciso iniciar o Hopper antes?</strong></summary>

O Tensor inicia o Hopper quando uma operação precisa dele. No macOS, um diálogo na primeira execução pode pedir que você escolha o modo de demonstração ou ative a licença. Consulte [inicialização do Hopper e solução de problemas](../getting-started/installation.md#launcher-paths-and-troubleshooting).

</details>

<details>
<summary><strong>O que faz a instalação da skill pelo skills.sh?</strong></summary>

A skill fornece instruções de investigação ao seu agente. Use `npx tensor-agents setup` para registrar o servidor MCP do Tensor e instalar as instruções correspondentes, depois reinicie seu agente. Consulte [instalação apenas da skill](../getting-started/installation.md#skill-only-installation).

</details>

<details>
<summary><strong>Que código o Tensor retorna?</strong></summary>

A análise nativa retorna pseudocódigo e assembly. A análise de JavaScript/Electron recupera módulos e suas relações. Seu agente usa esses resultados para escrever e testar uma implementação; os [casos de uso](#casos-de-uso) apresentam exemplos completos.

</details>

<details>
<summary><strong>O Tensor envia meu aplicativo para algum servidor?</strong></summary>

O Tensor analisa os alvos localmente. Seu agente recebe os resultados das ferramentas, e o provedor do modelo tem sua própria política de dados.

</details>

<details>
<summary><strong>O que devo fazer se encontrar um bug?</strong></summary>

Atualize primeiro; uma versão recente pode já ter corrigido o problema.

Para uma CLI instalada pelo npm:

```bash
tensor update
```

Para configurar o agente por `npx`:

```bash
npx tensor-agents@latest setup
```

Se você usa um agente, conclua a [atualização da configuração](#atualize-o-tensor) e reinicie-o. Tente executar a mesma tarefa novamente. Se o problema persistir, [abra uma issue](https://github.com/tensor-9/tensor/issues) com sua versão do Tensor, o tipo de alvo, os passos para reproduzir e a saída do erro.

</details>

## Documentação

Comece pelos [guias práticos](https://tensor-9.github.io/tensor/pt-BR/guides/) do site. Para opções exatas, pré-requisitos e contratos dos resultados:

- [Instalação e configuração](../getting-started/installation.md): registro de agentes, configuração de provedores, atualizações e desinstalação.
- [Prontidão e solução de problemas](../getting-started/installation.md#check-readiness-for-your-task): diagnóstico de um agente ou motor de análise específico.
- [CLI e Evidence](../getting-started/cli.md): comandos, seleção de provedores, snapshots, importação/exportação e status de saída.
- [Contratos MCP](../reference/mcp-contracts.md) e [prompts para agentes](../getting-started/mcp-prompts.md): resultados das ferramentas, sessões e investigações guiadas.
- [Catálogo de ferramentas](../reference/mcp-contracts.md#generated-catalog): inventário de ferramentas, provedores e comandos da CLI gerado durante o build.

Relate vulnerabilidades conforme [SECURITY.md](../../SECURITY.md).

## Aviso legal

Consulte [DISCLAIMER.md](../../DISCLAIMER.md) para orientações sobre o uso responsável.

O Tensor destina-se à pesquisa, à educação, à interoperabilidade, à preservação de software e à análise de software que você possui ou está autorizado a examinar, dentro da lei.

The project's position on illegal or unauthorized use covers all Tensor
versions, distribution channels, and platforms; each copy retains its
applicable licenses.

## Contribuir

Sua ajuda com o Tensor é bem-vinda! [Abra uma issue](https://github.com/tensor-9/tensor/issues) para relatar um bug ou sugerir uma funcionalidade, ou [envie um pull request](https://github.com/tensor-9/tensor/pulls) para melhorar o código ou a documentação.

Consulte [CONTRIBUTING.md](../../CONTRIBUTING.md) para configurar o ambiente de desenvolvimento e as verificações, o [guia de testes](../development/testing.md) para os fluxos de verificação.

## Licença

[MIT](../../LICENSE)

Tensor-authored code is licensed under MIT. Third-party material retains its own
licenses and copyright notices; see [Third-party notices](../../THIRD_PARTY_NOTICES.md)
for the dependency inventory, preserved license texts, and external-tool terms.

**You must legally obtain and be authorized to use commercial tools**, including
IDA Pro / Hex-Rays decompilers, Hopper, and JEB, under their applicable licenses.
Tensor grants no tool license, key, or activation entitlement. Trials and demos
remain subject to vendor terms, including user, feature, automation, and output
sharing restrictions. Cracked copies, stolen keys, unauthorized key sharing,
and bypassing license restrictions are not authorized. This guidance does not
amend MIT or third-party licenses.
