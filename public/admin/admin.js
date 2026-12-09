/* ==========================================================================
   Painel do site — Davi Ramos
   JavaScript sem dependências, como o resto do projeto.
   ========================================================================== */
(function () {
  "use strict";

  var telaEntrada = document.getElementById("telaEntrada");
  var telaPainel = document.getElementById("telaPainel");
  var recado = document.getElementById("recado");
  var temporizadorRecado = null;

  /* ------------------------------------------------------------- base */

  function avisar(texto, ehErro) {
    recado.textContent = texto;
    recado.classList.toggle("is-erro", !!ehErro);
    recado.hidden = false;
    clearTimeout(temporizadorRecado);
    temporizadorRecado = setTimeout(function () {
      recado.hidden = true;
    }, ehErro ? 6000 : 3000);
  }

  function api(caminho, opcoes) {
    opcoes = opcoes || {};
    var config = { method: opcoes.method || "GET", credentials: "same-origin", headers: {} };
    if (opcoes.corpo !== undefined) {
      config.headers["content-type"] = "application/json";
      config.body = JSON.stringify(opcoes.corpo);
    }
    return fetch("/api/" + caminho, config).then(function (res) {
      return res
        .json()
        .catch(function () {
          return {};
        })
        .then(function (dados) {
          if (!res.ok) {
            var e = new Error(dados.erro || "Não consegui falar com o servidor.");
            e.status = res.status;
            throw e;
          }
          return dados;
        });
    });
  }

  function elemento(tag, props, filhos) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "texto") el.textContent = props[k];
      else if (k === "classe") el.className = props[k];
      else if (k in el) el[k] = props[k];
      else el.setAttribute(k, props[k]);
    });
    (filhos || []).forEach(function (f) {
      if (f) el.appendChild(f);
    });
    return el;
  }

  /** Rótulo + campo, o tijolo de quase toda a tela. */
  function campo(rotulo, controle, dica) {
    var id = "c" + Math.random().toString(36).slice(2, 9);
    controle.id = id;
    return elemento("div", { classe: "campo" }, [
      elemento("label", { texto: rotulo, htmlFor: id }),
      controle,
      dica ? elemento("p", { classe: "dica", texto: dica }) : null,
    ]);
  }

  function entrada(valor) {
    return elemento("input", { type: "text", value: valor == null ? "" : valor });
  }

  function area(valor, linhas) {
    var t = elemento("textarea", { value: valor == null ? "" : valor });
    if (linhas) t.rows = linhas;
    return t;
  }

  /* ------------------------------------------------------------ entrada */

  var formEntrada = document.getElementById("formEntrada");
  var erroEntrada = document.getElementById("erroEntrada");
  var botaoEntrar = document.getElementById("botaoEntrar");

  formEntrada.addEventListener("submit", function (ev) {
    ev.preventDefault();
    erroEntrada.hidden = true;
    botaoEntrar.disabled = true;
    botaoEntrar.textContent = "Entrando...";

    api("login", {
      method: "POST",
      corpo: {
        usuario: document.getElementById("usuario").value,
        senha: document.getElementById("senha").value,
      },
    })
      .then(function (dados) {
        document.getElementById("senha").value = "";
        abrirPainel(dados.usuario);
      })
      .catch(function (e) {
        erroEntrada.textContent = e.message;
        erroEntrada.hidden = false;
      })
      .then(function () {
        botaoEntrar.disabled = false;
        botaoEntrar.textContent = "Entrar";
      });
  });

  document.getElementById("botaoSair").addEventListener("click", function () {
    api("sair", { method: "POST" }).then(function () {
      location.reload();
    });
  });

  /* --------------------------------------------------------------- abas */

  var abas = Array.prototype.slice.call(document.querySelectorAll(".aba"));
  var paginas = Array.prototype.slice.call(document.querySelectorAll(".pagina"));

  abas.forEach(function (aba) {
    aba.addEventListener("click", function () {
      abas.forEach(function (a) {
        a.classList.toggle("is-ativa", a === aba);
      });
      paginas.forEach(function (p) {
        p.hidden = p.getAttribute("data-pagina") !== aba.getAttribute("data-aba");
      });
    });
  });

  /* ------------------------------------------------------------- textos */

  var CAMPOS_DE_SECAO = {
    sobre: [
      ["Etiqueta acima do título", "eyebrow", "curto"],
      ["Título", "titulo", "curto"],
      ["Parágrafos", "paragrafos", "textos"],
      ["Frase de destaque", "destaque", "curto"],
    ],
    aulas: [
      ["Etiqueta", "eyebrow", "curto"],
      ["Subtítulo", "sub", "longo"],
      ["Cards de nível", "cards", "cards"],
      ["Título do aviso de valores", "aviso.titulo", "curto"],
      ["Texto do aviso de valores", "aviso.texto", "longo"],
      ["Texto do botão", "aviso.botao", "curto"],
    ],
    alunos: [
      ["Etiqueta", "eyebrow", "curto"],
      ["Subtítulo", "sub", "longo"],
      ["Título do convite", "cta.titulo", "curto"],
      ["Texto do convite", "cta.texto", "longo"],
      ["Botão do WhatsApp", "cta.botaoWhats", "curto"],
      ["Botão do formulário", "cta.botaoForm", "curto"],
    ],
    galeria: [
      ["Etiqueta", "eyebrow", "curto"],
      ["Subtítulo", "sub", "longo"],
      ["Texto do botão do canal", "botaoCanal", "curto"],
      ["Endereço do canal", "canalUrl", "curto"],
    ],
    redes: [
      ["Etiqueta", "eyebrow", "curto"],
      ["Título", "titulo", "curto"],
      ["Subtítulo", "sub", "longo"],
      ["Endereço do YouTube", "youtube.url", "curto"],
      ["Chamada do YouTube", "youtube.titulo", "curto"],
      ["Perfil do YouTube", "youtube.handle", "curto"],
      ["Endereço do Instagram", "instagram.url", "curto"],
      ["Chamada do Instagram", "instagram.titulo", "curto"],
      ["Perfil do Instagram", "instagram.handle", "curto"],
    ],
    contato: [
      ["Etiqueta", "eyebrow", "curto"],
      ["Título", "titulo", "curto"],
      ["Texto", "texto", "longo"],
      ["Chamada do cartão do WhatsApp", "whatsCard", "curto"],
      ["Lista de informações", "lista", "lista-icone"],
      ["Título do formulário", "formTitulo", "curto"],
    ],
    whatsapp: [
      ["Número com DDD", "numero", "curto"],
      ["Mensagem que já vem escrita", "mensagem", "longo"],
    ],
  };

  var NOMES_DE_SECAO = {
    sobre: "Sobre mim",
    aulas: "Aulas",
    alunos: "Meus alunos",
    galeria: "Vídeos",
    redes: "Redes sociais",
    contato: "Contato",
    whatsapp: "WhatsApp (usado em todo o site)",
  };

  function pegar(obj, caminho) {
    return caminho.split(".").reduce(function (o, k) {
      return o == null ? undefined : o[k];
    }, obj);
  }

  function definir(obj, caminho, valor) {
    var partes = caminho.split(".");
    var alvo = obj;
    for (var i = 0; i < partes.length - 1; i++) {
      if (typeof alvo[partes[i]] !== "object" || alvo[partes[i]] === null) alvo[partes[i]] = {};
      alvo = alvo[partes[i]];
    }
    alvo[partes[partes.length - 1]] = valor;
  }

  /** Lista de textos simples, com incluir, remover e mover. */
  function listaDeTextos(valores, rotuloItem) {
    var caixa = elemento("div", {});
    function desenhar(lista) {
      caixa.textContent = "";
      lista.forEach(function (texto, i) {
        var ta = area(texto, 3);
        ta.addEventListener("input", function () {
          lista[i] = ta.value;
        });
        caixa.appendChild(
          elemento("div", { classe: "item" }, [
            elemento("div", { classe: "item-topo" }, [
              elemento("strong", { texto: rotuloItem + " " + (i + 1) }),
              elemento("div", { classe: "item-botoes" }, [
                botaoMini("↑", i === 0, function () {
                  lista.splice(i - 1, 0, lista.splice(i, 1)[0]);
                  desenhar(lista);
                }),
                botaoMini("↓", i === lista.length - 1, function () {
                  lista.splice(i + 1, 0, lista.splice(i, 1)[0]);
                  desenhar(lista);
                }),
                botaoMini("Remover", false, function () {
                  lista.splice(i, 1);
                  desenhar(lista);
                }, true),
              ]),
            ]),
            ta,
          ])
        );
      });
      caixa.appendChild(
        elemento("button", { type: "button", classe: "mini", texto: "+ Incluir " + rotuloItem.toLowerCase() }, []
        )
      );
      caixa.lastChild.addEventListener("click", function () {
        lista.push("");
        desenhar(lista);
      });
    }
    desenhar(valores);
    caixa.valor = function () {
      return valores;
    };
    return caixa;
  }

  function botaoMini(texto, desativado, aoClicar, perigo) {
    var b = elemento("button", {
      type: "button",
      classe: "mini" + (perigo ? " mini-perigo" : ""),
      texto: texto,
    });
    b.disabled = !!desativado;
    b.addEventListener("click", aoClicar);
    return b;
  }

  /** Lista de ícone + texto (as informações da seção Contato). */
  function listaComIcone(valores) {
    var caixa = elemento("div", {});
    function desenhar() {
      caixa.textContent = "";
      valores.forEach(function (item, i) {
        var ico = entrada(item.icone);
        ico.style.maxWidth = "5rem";
        ico.addEventListener("input", function () {
          item.icone = ico.value;
        });
        var txt = area(item.texto, 2);
        txt.addEventListener("input", function () {
          item.texto = txt.value;
        });
        caixa.appendChild(
          elemento("div", { classe: "item" }, [
            elemento("div", { classe: "item-topo" }, [
              ico,
              elemento("div", { classe: "item-botoes" }, [
                botaoMini("↑", i === 0, function () {
                  valores.splice(i - 1, 0, valores.splice(i, 1)[0]);
                  desenhar();
                }),
                botaoMini("↓", i === valores.length - 1, function () {
                  valores.splice(i + 1, 0, valores.splice(i, 1)[0]);
                  desenhar();
                }),
                botaoMini("Remover", false, function () {
                  valores.splice(i, 1);
                  desenhar();
                }, true),
              ]),
            ]),
            txt,
          ])
        );
      });
      var mais = elemento("button", { type: "button", classe: "mini", texto: "+ Incluir informação" });
      mais.addEventListener("click", function () {
        valores.push({ icone: "•", texto: "" });
        desenhar();
      });
      caixa.appendChild(mais);
    }
    desenhar();
    caixa.valor = function () {
      return valores;
    };
    return caixa;
  }

  /** Cards de nível das aulas: título, texto e a lista de tópicos. */
  function listaDeCards(valores) {
    var caixa = elemento("div", {});
    function desenhar() {
      caixa.textContent = "";
      valores.forEach(function (card, i) {
        card.itens = card.itens || [];
        var tag = entrada(card.tag);
        var titulo = entrada(card.titulo);
        var texto = area(card.texto, 2);
        tag.addEventListener("input", function () { card.tag = tag.value; });
        titulo.addEventListener("input", function () { card.titulo = titulo.value; });
        texto.addEventListener("input", function () { card.texto = texto.value; });
        var itens = listaDeTextos(card.itens, "Tópico");

        caixa.appendChild(
          elemento("div", { classe: "item" }, [
            elemento("div", { classe: "item-topo" }, [
              elemento("strong", { texto: "Card " + (i + 1) }),
              elemento("div", { classe: "item-botoes" }, [
                botaoMini("↑", i === 0, function () {
                  valores.splice(i - 1, 0, valores.splice(i, 1)[0]);
                  desenhar();
                }),
                botaoMini("↓", i === valores.length - 1, function () {
                  valores.splice(i + 1, 0, valores.splice(i, 1)[0]);
                  desenhar();
                }),
                botaoMini("Remover", false, function () {
                  valores.splice(i, 1);
                  desenhar();
                }, true),
              ]),
            ]),
            campo("Etiqueta (ex.: Nível 1)", tag),
            campo("Título", titulo),
            campo("Texto", texto),
            campo("Tópicos", itens),
          ])
        );
      });
      var mais = elemento("button", { type: "button", classe: "mini", texto: "+ Incluir card" });
      mais.addEventListener("click", function () {
        valores.push({ tag: "", titulo: "", texto: "", itens: [] });
        desenhar();
      });
      caixa.appendChild(mais);
    }
    desenhar();
    caixa.valor = function () {
      return valores;
    };
    return caixa;
  }

  function montarSecao(chave, dados) {
    var copia = JSON.parse(JSON.stringify(dados));
    var controles = [];

    var corpo = (CAMPOS_DE_SECAO[chave] || []).map(function (def) {
      var rotulo = def[0];
      var caminho = def[1];
      var tipo = def[2];
      var atual = pegar(copia, caminho);
      var controle;

      if (tipo === "textos") controle = listaDeTextos(Array.isArray(atual) ? atual : [], "Parágrafo");
      else if (tipo === "cards") controle = listaDeCards(Array.isArray(atual) ? atual : []);
      else if (tipo === "lista-icone") controle = listaComIcone(Array.isArray(atual) ? atual : []);
      else if (tipo === "longo") controle = area(atual, 3);
      else controle = entrada(atual);

      controles.push({ caminho: caminho, controle: controle });
      return campo(rotulo, controle, tipo === "longo" || tipo === "curto" ? "Use **negrito** para destacar." : null);
    });

    var salvar = elemento("button", { type: "button", classe: "btn btn-primary", texto: "Salvar" });
    salvar.addEventListener("click", function () {
      controles.forEach(function (c) {
        definir(copia, c.caminho, c.controle.valor ? c.controle.valor() : c.controle.value);
      });
      salvar.disabled = true;
      api("conteudo/" + chave, { method: "PUT", corpo: copia })
        .then(function () {
          avisar("Seção “" + NOMES_DE_SECAO[chave] + "” salva.");
        })
        .catch(function (e) {
          avisar(e.message, true);
        })
        .then(function () {
          salvar.disabled = false;
        });
    });

    return elemento("section", { classe: "bloco" }, [elemento("h2", { texto: NOMES_DE_SECAO[chave] })].concat(corpo, [
      elemento("div", { classe: "linha-acoes" }, [salvar]),
    ]));
  }

  function carregarTextos() {
    var alvo = document.getElementById("paginaSecoes");
    alvo.textContent = "Carregando...";
    api("conteudo")
      .then(function (dados) {
        alvo.textContent = "";
        Object.keys(CAMPOS_DE_SECAO).forEach(function (chave) {
          alvo.appendChild(montarSecao(chave, dados[chave] || {}));
        });
      })
      .catch(function (e) {
        alvo.textContent = e.message;
      });
  }

  /* ------------------------------------------------------------- vídeos */

  var NOMES_DE_GRUPO = { alunos: "Meus alunos", galeria: "Vídeos" };

  function montarVideo(v, aoMudar, posicao, total) {
    var yt = entrada(v.youtube_id);
    var nome = entrada(v.nome);
    var detalhe = entrada(v.detalhe);
    var capa = entrada(v.capa);

    var salvar = elemento("button", { type: "button", classe: "mini", texto: "Salvar" });
    salvar.addEventListener("click", function () {
      salvar.disabled = true;
      api("videos/" + v.id, {
        method: "PUT",
        corpo: { secao: v.secao, youtubeId: yt.value, nome: nome.value, detalhe: detalhe.value, capa: capa.value },
      })
        .then(function () {
          avisar("Vídeo salvo.");
          aoMudar();
        })
        .catch(function (e) {
          avisar(e.message, true);
          salvar.disabled = false;
        });
    });

    var remover = botaoMini("Remover", false, function () {
      if (!confirm("Remover o vídeo de " + (v.nome || "sem nome") + "?")) return;
      api("videos/" + v.id, { method: "DELETE" })
        .then(function () {
          avisar("Vídeo removido.");
          aoMudar();
        })
        .catch(function (e) {
          avisar(e.message, true);
        });
    }, true);

    return elemento("div", { classe: "item" }, [
      elemento("div", { classe: "item-topo" }, [
        elemento("strong", { texto: v.nome || "(sem nome)" }),
        elemento("div", { classe: "item-botoes" }, [
          botaoMini("↑", posicao === 0, function () {
            mover(v, -1);
          }),
          botaoMini("↓", posicao === total - 1, function () {
            mover(v, 1);
          }),
          remover,
        ]),
      ]),
      campo("Endereço ou código do vídeo", yt, "Pode colar o endereço inteiro do YouTube."),
      campo("Nome", nome),
      campo("Detalhe", detalhe),
      campo("Capa (opcional)", capa, "Vazio: o site usa a miniatura do próprio YouTube."),
      elemento("div", { classe: "linha-acoes" }, [salvar]),
    ]);

    function mover(video, passo) {
      var lista = estadoVideos[video.secao];
      var i = lista.indexOf(video);
      lista.splice(i + passo, 0, lista.splice(i, 1)[0]);
      api("videos/ordem", {
        method: "POST",
        corpo: {
          secao: video.secao,
          ids: lista.map(function (x) {
            return x.id;
          }),
        },
      })
        .then(aoMudar)
        .catch(function (e) {
          avisar(e.message, true);
        });
    }
  }

  var estadoVideos = { alunos: [], galeria: [] };

  function formularioNovoVideo(secao, aoMudar) {
    var yt = entrada("");
    var nome = entrada("");
    var detalhe = entrada("");
    var botao = elemento("button", { type: "button", classe: "btn btn-primary", texto: "Incluir vídeo" });

    botao.addEventListener("click", function () {
      botao.disabled = true;
      api("videos", {
        method: "POST",
        corpo: { secao: secao, youtubeId: yt.value, nome: nome.value, detalhe: detalhe.value },
      })
        .then(function () {
          yt.value = nome.value = detalhe.value = "";
          avisar("Vídeo incluído.");
          aoMudar();
        })
        .catch(function (e) {
          avisar(e.message, true);
        })
        .then(function () {
          botao.disabled = false;
        });
    });

    return elemento("div", { classe: "item" }, [
      elemento("div", { classe: "item-topo" }, [elemento("strong", { texto: "Incluir novo" })]),
      campo("Endereço do vídeo no YouTube", yt, "Cole o endereço: funciona com vídeo normal, Shorts e live."),
      campo(secao === "alunos" ? "Nome do aluno" : "Título do vídeo", nome),
      campo("Detalhe", detalhe, secao === "alunos" ? "Ex.: Primeira aula, 3 meses de aula." : "Opcional."),
      elemento("div", { classe: "linha-acoes" }, [botao]),
    ]);
  }

  function carregarVideos() {
    var alvo = document.getElementById("paginaVideos");
    alvo.textContent = "Carregando...";
    api("videos")
      .then(function (lista) {
        estadoVideos = { alunos: [], galeria: [] };
        lista.forEach(function (v) {
          (estadoVideos[v.secao] = estadoVideos[v.secao] || []).push(v);
        });
        alvo.textContent = "";
        Object.keys(NOMES_DE_GRUPO).forEach(function (secao) {
          var videos = estadoVideos[secao] || [];
          var bloco = elemento("section", { classe: "bloco" }, [elemento("h2", { texto: NOMES_DE_GRUPO[secao] })]);
          if (!videos.length) bloco.appendChild(elemento("p", { classe: "vazio", texto: "Nenhum vídeo ainda." }));
          videos.forEach(function (v, i) {
            bloco.appendChild(montarVideo(v, carregarVideos, i, videos.length));
          });
          bloco.appendChild(formularioNovoVideo(secao, carregarVideos));
          alvo.appendChild(bloco);
        });
      })
      .catch(function (e) {
        alvo.textContent = e.message;
      });
  }

  /* ------------------------------------------------------------- avisos */

  function dataBr(iso) {
    var p = String(iso).split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
  }

  function carregarAvisos() {
    var alvo = document.getElementById("paginaAvisos");
    alvo.textContent = "Carregando...";
    api("avisos")
      .then(function (lista) {
        alvo.textContent = "";

        var titulo = entrada("");
        var texto = area("", 3);
        var inicio = elemento("input", { type: "date", value: new Date().toISOString().slice(0, 10) });
        var dias = elemento("input", { type: "number", value: "7", min: "1", max: "365" });
        var criar = elemento("button", { type: "button", classe: "btn btn-primary", texto: "Publicar aviso" });

        criar.addEventListener("click", function () {
          criar.disabled = true;
          api("avisos", {
            method: "POST",
            corpo: { titulo: titulo.value, texto: texto.value, inicio: inicio.value, dias: Number(dias.value) },
          })
            .then(function () {
              avisar("Aviso publicado.");
              carregarAvisos();
            })
            .catch(function (e) {
              avisar(e.message, true);
              criar.disabled = false;
            });
        });

        alvo.appendChild(
          elemento("section", { classe: "bloco" }, [
            elemento("h2", { texto: "Novo aviso" }),
            elemento("p", { classe: "dica", texto: "Aparece numa caixa assim que alguém abre o site, e some sozinho quando o prazo acaba." }),
            campo("Título", titulo),
            campo("Texto", texto),
            campo("Começa em", inicio),
            campo("Dura quantos dias", dias),
            elemento("div", { classe: "linha-acoes" }, [criar]),
          ])
        );

        var bloco = elemento("section", { classe: "bloco" }, [elemento("h2", { texto: "Avisos cadastrados" })]);
        if (!lista.length) bloco.appendChild(elemento("p", { classe: "vazio", texto: "Nenhum aviso ainda." }));

        lista.forEach(function (a) {
          var ligar = botaoMini(a.ativo ? "Desligar" : "Ligar", false, function () {
            api("avisos/" + a.id + "/ativo", { method: "PUT", corpo: { ativo: !a.ativo } })
              .then(carregarAvisos)
              .catch(function (e) {
                avisar(e.message, true);
              });
          });
          var apagar = botaoMini("Apagar", false, function () {
            if (!confirm("Apagar o aviso “" + a.titulo + "”?")) return;
            api("avisos/" + a.id, { method: "DELETE" })
              .then(carregarAvisos)
              .catch(function (e) {
                avisar(e.message, true);
              });
          }, true);

          bloco.appendChild(
            elemento("div", { classe: "item" }, [
              elemento("div", { classe: "item-topo" }, [
                elemento("strong", { texto: a.titulo }),
                elemento("div", { classe: "item-botoes" }, [ligar, apagar]),
              ]),
              elemento("p", { texto: a.texto }),
              elemento("p", {
                classe: "dica",
                texto:
                  (a.ativo ? "Ligado" : "Desligado") +
                  " · de " + dataBr(a.inicio) + " por " + a.dias + " dia" + (a.dias === 1 ? "" : "s"),
              }),
            ])
          );
        });
        alvo.appendChild(bloco);
      })
      .catch(function (e) {
        alvo.textContent = e.message;
      });
  }

  /* -------------------------------------------------------------- início */

  function abrirPainel(usuario) {
    document.getElementById("quemSou").textContent = usuario;
    telaEntrada.hidden = true;
    telaPainel.hidden = false;
    carregarTextos();
    carregarVideos();
    carregarAvisos();
  }

  api("eu")
    .then(function (dados) {
      abrirPainel(dados.usuario);
    })
    .catch(function () {
      telaEntrada.hidden = false;
    });
})();
