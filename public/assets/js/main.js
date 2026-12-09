/* ==========================================================================
   Just Drums — Davi Ramos
   Vanilla JS, sem dependências.
   ========================================================================== */
(function () {
  "use strict";

  /* ======================================================================
     CONTEÚDO
     ====================================================================== */

  /* As listas de vídeo agora moram no banco e são editadas pelo painel em
     /admin. O servidor entrega o que está lá dentro do bloco #dados-site, e
     este trecho só lê. Abrindo o index.html direto do disco, sem o servidor,
     o bloco vem vazio e valem as listas de reserva abaixo — assim a página
     continua funcionando fora do ar, para conferir layout. */
  function dadosDoServidor() {
    try {
      var el = document.getElementById("dados-site");
      return (el && JSON.parse(el.textContent || "{}")) || {};
    } catch (e) {
      return {};
    }
  }

  var DADOS = dadosDoServidor();

  function listaDeVideos(secao, reserva) {
    var doServidor = DADOS.videos && DADOS.videos[secao];
    return doServidor && doServidor.length ? doServidor : reserva;
  }

  var VIDEOS = listaDeVideos("galeria", [
    { youtubeId: "qdHYyRxoMDw", nome: "Águas Profundas", capa: "assets/img/video-aguasprofundas.jpg" },
    { youtubeId: "bovI_Hq5uT8", nome: "Deus não está morto", capa: "assets/img/video-deusnaoestamorto.jpg" },
    { youtubeId: "PtSBfqbsg10", nome: "Lion And The Lamb", capa: "assets/img/video-lionthelamb.jpg" },
  ]);

  var DEPOIMENTOS = listaDeVideos("alunos", [
    { youtubeId: "zjpFmuhlcls", nome: "Bruno Cesar", detalhe: "😱 Tá evoluindo absurdamente rápido. Mandando muito!!!" },
    { youtubeId: "y3tL_Of8ycE", nome: "Lorhanye", detalhe: "😍 Primeira aula da Lorhanye" },
  ]);

  /* Envio do formulário: o Formspree manda para daviwrrf@gmail.com em segundo
     plano. Vazio, o site abre o e-mail do visitante com a mensagem pronta. */
  var FORMSPREE = "https://formspree.io/f/mppwavva";
  var EMAIL_DESTINO = "daviwrrf@gmail.com";

  /* ====================================================================== */

  var reduzMovimento = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ------------------------------------------------------------- menu */
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("navMenu");

  function fecharMenu() {
    if (!menu || !toggle) return;
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var aberto = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(aberto));
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) fecharMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        fecharMenu();
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------ sombra do cabeçalho */
  var header = document.querySelector(".site-header");
  if (header) {
    var aoRolar = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
  }

  /* ------------------------------------------- animação ao entrar na tela */
  function observarReveals(alvos) {
    if (!("IntersectionObserver" in window) || reduzMovimento) {
      alvos.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    var obs = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add("is-visible");
          obs.unobserve(entrada.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );
    alvos.forEach(function (el) {
      obs.observe(el);
    });
  }
  observarReveals(
    Array.prototype.slice.call(document.querySelectorAll(".reveal"))
  );

  /* --------------------------------------------- link ativo na navegação */
  var secoes = Array.prototype.slice.call(
    document.querySelectorAll("main section[id]")
  );
  var linksNav = Array.prototype.slice.call(
    document.querySelectorAll('.nav a[href^="#"]:not(.btn)')
  );

  if ("IntersectionObserver" in window && secoes.length && linksNav.length) {
    var obsNav = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          linksNav.forEach(function (link) {
            link.classList.toggle(
              "is-active",
              link.getAttribute("href") === "#" + entrada.target.id
            );
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    secoes.forEach(function (s) {
      obsNav.observe(s);
    });
  }

  /* ------------------------------------------ galerias de vídeo (YouTube) */

  /* Monta uma grade de vídeos a partir de uma lista de configuração.
     É usada duas vezes: na galeria (vídeos deitados, 16/9) e nos depoimentos
     de alunos (vídeos em pé, 9/16). Devolve quantos cards entraram na página. */
  function montarGaleria(grid, lista, opcoes) {
    if (!grid || !lista || !lista.length) return 0;

    opcoes = opcoes || {};
    var proporcao = opcoes.proporcao || "16 / 9";
    var vazio = opcoes.vazio || null;

    function conferirGaleria() {
      if (!vazio) return;
      vazio.hidden = grid.children.length > 0;
    }

    /* Só um vídeo por vez: devolve os cards do YouTube ao estado de capa
       e pausa os vídeos servidos pelo próprio site. */
    function recolherOutros(atual) {
      Array.prototype.forEach.call(
        grid.querySelectorAll(".video-card"),
        function (card) {
          if (card === atual) return;
          var player = card.querySelector("iframe");
          if (player && card.miniatura) {
            player.remove();
            card.insertBefore(card.miniatura, card.firstChild);
          }
          var local = card.querySelector("video");
          if (local) local.pause();
        }
      );
    }

    /* Legenda: aceita 'titulo' (galeria) ou 'nome' + 'detalhe' (depoimentos). */
    function novoCard(item) {
      var card = document.createElement("figure");
      card.className = "video-card reveal";
      card.style.setProperty("--proporcao", proporcao);
      card.setAttribute("data-proporcao", "");

      if (item.nome || item.titulo) {
        var legenda = document.createElement("figcaption");
        var principal = document.createElement("strong");
        principal.textContent = item.nome || item.titulo;
        legenda.appendChild(principal);
        if (item.detalhe) {
          var secundario = document.createElement("span");
          secundario.textContent = item.detalhe;
          legenda.appendChild(secundario);
        }
        card.appendChild(legenda);
      }
      return card;
    }

    function rotulo(item) {
      return item.nome || item.titulo || "vídeo";
    }

    /* YouTube: mostra a capa e só carrega o player no clique. Evita baixar
       vários players de uma vez só para abrir a página. */
    function cardYoutube(item) {
      var card = novoCard(item);

      var botao = document.createElement("button");
      botao.type = "button";
      botao.className = "yt-miniatura";
      botao.setAttribute("aria-label", "Reproduzir: " + rotulo(item));

      var capa = document.createElement("img");
      capa.alt = "";
      capa.loading = "lazy";

      if (item.capa) {
        capa.src = item.capa;
      } else {
        /* Sem capa própria, usa a miniatura do YouTube. A ordem importa:
           'oardefault' é a única que vem na proporção original do vídeo, o que
           para um Short em pé evita a imagem cortada; as outras são 16/9 e
           entram como reserva, porque nem todo vídeo tem as três. */
        var tentativas = ["oardefault", "maxresdefault", "hqdefault"];
        var proxima = function () {
          var nome = tentativas.shift();
          if (!nome) return; // acabaram as opções: fica o fundo preto do card
          capa.src =
            "https://img.youtube.com/vi/" +
            item.youtubeId +
            "/" +
            nome +
            ".jpg";
        };
        capa.addEventListener("error", proxima);
        proxima();
      }

      var play = document.createElement("span");
      play.className = "yt-play";
      play.setAttribute("aria-hidden", "true");

      botao.appendChild(capa);
      botao.appendChild(play);
      card.insertBefore(botao, card.firstChild);
      card.miniatura = botao;

      botao.addEventListener("click", function () {
        recolherOutros(card);
        var player = document.createElement("iframe");
        player.src =
          "https://www.youtube.com/embed/" +
          item.youtubeId +
          "?autoplay=1&rel=0";
        player.title = rotulo(item);
        player.setAttribute("frameborder", "0");
        player.setAttribute(
          "allow",
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        );
        player.setAttribute("allowfullscreen", "");
        botao.remove();
        card.insertBefore(player, card.firstChild);
      });

      return card;
    }

    /* Vídeo hospedado no próprio site. */
    function cardArquivo(item) {
      var card = novoCard(item);

      var video = document.createElement("video");
      video.src = item.arquivo;
      video.controls = true;
      video.preload = "metadata";
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      if (item.capa) video.poster = item.capa;

      // usa a proporção real do arquivo, sem cortar a imagem
      video.addEventListener("loadedmetadata", function () {
        if (!video.videoWidth || !video.videoHeight) return;
        card.style.setProperty(
          "--proporcao",
          video.videoWidth + " / " + video.videoHeight
        );
      });

      // arquivo inexistente: o card simplesmente não aparece
      video.addEventListener("error", function () {
        card.remove();
        conferirGaleria();
      });

      video.addEventListener("play", function () {
        recolherOutros(card);
      });

      card.insertBefore(video, card.firstChild);
      return card;
    }

    lista.forEach(function (item) {
      var card = item.youtubeId
        ? cardYoutube(item)
        : item.arquivo
        ? cardArquivo(item)
        : null;
      if (!card) return; // item sem origem válida é ignorado
      grid.appendChild(card);
      observarReveals([card]);
    });

    conferirGaleria();
    return grid.children.length;
  }

  montarGaleria(document.getElementById("videoGrid"), VIDEOS, {
    proporcao: "16 / 9",
    vazio: document.getElementById("videoVazio"),
  });

  /* Depoimentos: vídeos em pé, no formato dos Shorts. Enquanto a lista
     DEPOIMENTOS estiver vazia, a seção e o link dela saem da página — é
     melhor não existir do que ficar um "em breve" no ar. */
  var totalDepoimentos = montarGaleria(
    document.getElementById("depoimentosGrid"),
    DEPOIMENTOS,
    { proporcao: "9 / 16" }
  );

  if (!totalDepoimentos) {
    var secaoDepo = document.getElementById("depoimentos");
    if (secaoDepo) secaoDepo.hidden = true;
    Array.prototype.forEach.call(
      document.querySelectorAll('a[href="#depoimentos"]'),
      function (link) {
        var item = link.closest("li");
        (item || link).remove();
      }
    );
  }

  /* ------------------------------------------- máscara de telefone */
  var tel = document.getElementById("telefone");

  function formatarTelefone(valor) {
    var d = valor.replace(/\D/g, "").slice(0, 11);
    if (d.length > 6) {
      var corte = d.length > 10 ? 7 : 6;
      return (
        "(" + d.slice(0, 2) + ") " + d.slice(2, corte) + "-" + d.slice(corte)
      );
    }
    if (d.length > 2) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    return d;
  }

  if (tel) {
    tel.addEventListener("input", function () {
      tel.value = formatarTelefone(tel.value);
    });
  }

  /* ------------------------------------------------------- formulário */
  var form = document.getElementById("formContato");
  var sucesso = document.getElementById("formSucesso");
  var erroGeral = document.getElementById("formErroGeral");
  var btnEnviar = document.getElementById("btnEnviar");
  var btnNovo = document.getElementById("btnNovoEnvio");

  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  var RE_TEL = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;

  function marcar(campo, mensagem) {
    var alvo = form.querySelector('[data-error-for="' + campo.name + '"]');
    var ok = !mensagem;
    campo.setAttribute("aria-invalid", ok ? "false" : "true");
    if (alvo) {
      alvo.textContent = mensagem || "";
      alvo.hidden = ok;
    }
    return ok;
  }

  function validar() {
    var c = form.elements;
    var erros = [];

    if (
      !marcar(
        c.nome,
        c.nome.value.trim().length >= 2 ? "" : "Informe seu nome."
      )
    )
      erros.push(c.nome);
    if (!marcar(c.sexo, c.sexo.value ? "" : "Selecione uma opção."))
      erros.push(c.sexo);

    var idade = Number(c.idade.value);
    var idadeOk =
      c.idade.value !== "" &&
      Number.isInteger(idade) &&
      idade >= 1 &&
      idade <= 120;
    if (!marcar(c.idade, idadeOk ? "" : "Informe uma idade válida."))
      erros.push(c.idade);

    if (
      !marcar(
        c.email,
        RE_EMAIL.test(c.email.value.trim()) ? "" : "Informe um e-mail válido."
      )
    )
      erros.push(c.email);

    // telefone é opcional: só valida o formato se tiver sido preenchido
    var telValor = c.telefone.value.trim();
    var telOk = telValor === "" || RE_TEL.test(telValor);
    if (!marcar(c.telefone, telOk ? "" : "Use o formato (61) 99999-9999."))
      erros.push(c.telefone);

    return erros;
  }

  function montarDados() {
    var c = form.elements;
    var nomeCompleto = (
      c.nome.value.trim() +
      " " +
      c.sobrenome.value.trim()
    ).trim();
    return {
      nome: c.nome.value.trim(),
      sobrenome: c.sobrenome.value.trim(),
      nomeCompleto: nomeCompleto,
      sexo: c.sexo.value,
      idade: c.idade.value,
      telefone: c.telefone.value.trim(),
      email: c.email.value.trim(),
      interesse: c.interesse.checked ? "Sim" : "Não",
    };
  }

  function corpoMensagem(d) {
    return [
      "Novo contato pelo site Just Drums",
      "",
      "Nome: " + d.nomeCompleto,
      "Sexo: " + d.sexo,
      "Idade: " + d.idade,
      "Telefone: " + (d.telefone || "não informado"),
      "E-mail: " + d.email,
      "Tenho interesse: " + d.interesse,
    ].join("\n");
  }

  function mostrarSucesso() {
    if (!sucesso) return;
    form.hidden = true;
    sucesso.hidden = false;
    sucesso.classList.add("is-visible");
    if (typeof sucesso.scrollIntoView === "function") {
      sucesso.scrollIntoView({
        behavior: reduzMovimento ? "auto" : "smooth",
        block: "center",
      });
    }
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (erroGeral) erroGeral.hidden = true;

      var erros = validar();
      if (erros.length) {
        erros[0].focus();
        return;
      }

      var dados = montarDados();

      if (FORMSPREE) {
        btnEnviar.disabled = true;
        btnEnviar.textContent = "Enviando…";

        fetch(FORMSPREE, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            nome: dados.nomeCompleto,
            sexo: dados.sexo,
            idade: dados.idade,
            telefone: dados.telefone,
            email: dados.email,
            interesse: dados.interesse,
            _subject:
              "Novo interessado por aulas de bateria — " + dados.nomeCompleto,
          }),
        })
          .then(function (r) {
            if (!r.ok) throw new Error("falha no envio");
            form.reset();
            mostrarSucesso();
          })
          .catch(function () {
            if (erroGeral) {
              erroGeral.textContent =
                "Não consegui enviar agora. Tente novamente ou me chame no WhatsApp (61) 99514-9266.";
              erroGeral.hidden = false;
            }
          })
          .then(function () {
            btnEnviar.disabled = false;
            btnEnviar.textContent = "Enviar";
          });
        return;
      }

      // sem Formspree: abre o e-mail com a mensagem pronta
      var assunto =
        "Novo interessado por aulas de bateria — " + dados.nomeCompleto;
      window.location.href =
        "mailto:" +
        EMAIL_DESTINO +
        "?subject=" +
        encodeURIComponent(assunto) +
        "&body=" +
        encodeURIComponent(corpoMensagem(dados));

      form.reset();
      mostrarSucesso();
    });

    // limpa o erro do campo assim que a pessoa começa a corrigir
    Array.prototype.forEach.call(form.elements, function (campo) {
      if (!campo.name) return;
      campo.addEventListener("input", function () {
        if (campo.getAttribute("aria-invalid") === "true") marcar(campo, "");
      });
    });
  }

  if (btnNovo) {
    btnNovo.addEventListener("click", function () {
      sucesso.hidden = true;
      form.hidden = false;
      form.elements.nome.focus();
    });
  }

  /* ----------------------------------------------- aviso ao abrir o site */

  /* O servidor só injeta a caixa enquanto o aviso está no prazo, então aqui
     não há data nenhuma para conferir. A dispensa fica no navegador de quem
     visitou, por aviso: um aviso novo volta a aparecer para todo mundo. */
  var aviso = document.getElementById("avisoSite");

  if (aviso) {
    var idAviso = "aviso-visto-" + aviso.getAttribute("data-aviso");
    var jaViu = false;
    try {
      jaViu = localStorage.getItem(idAviso) === "1";
    } catch (e) {
      jaViu = false; // navegação privada ou cookies bloqueados: mostra mesmo
    }

    if (!jaViu) {
      var focoAnterior = document.activeElement;
      var fechar = document.getElementById("avisoFechar");

      var dispensar = function () {
        aviso.hidden = true;
        document.removeEventListener("keydown", aoTeclar);
        try {
          localStorage.setItem(idAviso, "1");
        } catch (e) {
          /* sem onde guardar: aparece de novo na próxima visita, e tudo bem */
        }
        if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
      };

      var aoTeclar = function (ev) {
        if (ev.key === "Escape") dispensar();
      };

      aviso.hidden = false;
      document.addEventListener("keydown", aoTeclar);
      if (fechar) {
        fechar.addEventListener("click", dispensar);
        fechar.focus();
      }
      aviso.addEventListener("click", function (ev) {
        if (ev.target === aviso) dispensar(); // clique fora da caixa
      });
    }
  }

  /* ------------------------------------------------------- ano no rodapé */
  var ano = document.getElementById("ano");
  if (ano) ano.textContent = String(new Date().getFullYear());
})();
