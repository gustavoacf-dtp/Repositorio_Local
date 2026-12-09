/**
 * O conteúdo do site como ele está escrito hoje.
 *
 * Serve para duas coisas: alimenta o banco na primeira vez que o site sobe, e
 * continua valendo como reserva caso o banco esteja vazio ou fora do ar — o
 * site nunca aparece sem texto.
 *
 * Em todo texto daqui, **assim** vira negrito na página. Nenhum outro HTML é
 * aceito: o que o painel grava é texto puro e sai escapado.
 */
export const CONTEUDO_PADRAO = {
  sobre: {
    eyebrow: 'Sobre mim',
    titulo: 'Minha jornada na bateria',
    paragrafos: [
      'Fala, batera! Tranquilo?',
      'Meu nome é Davi Ramos, tenho 16 anos, e criei este espaço para compartilhar com você a minha caminhada na bateria. Aqui, o foco é evolução de verdade: com treinos simples, groove direto ao ponto e dedicação diária.',
      'Tudo o que faço e conquisto na música é para a honra e glória de Deus. Foi Ele quem me deu esse dom, e sinto que meu papel é usar a música como um instrumento para alcançar, inspirar e abençoar a vida de mais pessoas a cada batida.',
      'Se você está começando do absoluto zero, já toca na igreja e quer evoluir o seu ministério, ou simplesmente quer destravar a sua técnica na prática e sem complicação, você está no lugar certo!',
    ],
    destaque: 'Vamos juntos nessa caminhada?',
  },

  aulas: {
    eyebrow: 'Aulas de bateria',
    sub: 'Aulas **exclusivamente presenciais**, para quem mora em Brasília e entorno.',
    cards: [
      {
        tag: 'Nível 1',
        titulo: 'Iniciante',
        texto: 'Para quem nunca sentou na banqueta ou está começando agora.',
        itens: [
          'Postura, pegada e movimento das baquetas',
          'Coordenação entre mãos e pés',
          'Primeiros grooves e viradas',
          'Contagem de tempo e uso do metrônomo',
        ],
      },
      {
        tag: 'Nível 2',
        titulo: 'Intermediário',
        texto: 'Para quem já toca, toca na igreja ou quer destravar a técnica.',
        itens: [
          'Grooves em diferentes estilos e levadas',
          'Viradas, dinâmica e condução',
          'Tocar junto com a banda e o ministério',
          'Repertório escolhido com você',
        ],
      },
      {
        tag: 'Onde e como',
        titulo: 'Presencial em Brasília',
        texto: 'Atendo alunos de Brasília e cidades do entorno. As aulas são individuais e presenciais.',
        itens: ['Somente Brasília e entorno', 'Aulas individuais', 'Horários combinados conforme sua rotina'],
      },
    ],
    aviso: {
      titulo: 'Consulte condições e valores personalizados',
      texto: 'Os valores são combinados diretamente entre professor e aluno, de acordo com a frequência e os seus objetivos. Me chame no WhatsApp que conversamos sem compromisso.',
      botao: 'Combinar valores',
    },
  },

  alunos: {
    eyebrow: 'HISTÓRIAS REAIS, EVOLUÇÃO REAL',
    sub: 'Conheça a evolução dos meus alunos e descubra como você também pode transformar sua vontade de tocar bateria em realidade.',
    cta: {
      titulo: 'QUER APRENDER BATERIA?',
      texto: 'Dê o primeiro passo. Eu te ajudo com os próximos.',
      botaoWhats: 'Falar no WhatsApp',
      botaoForm: 'Deixar meu recado',
    },
  },

  galeria: {
    eyebrow: 'Galeria',
    sub: 'Veja alguns vídeos já publicados.',
    botaoCanal: 'Ver mais no YouTube',
    canalUrl: 'https://www.youtube.com/@justdrumsDaviRamos/videos',
  },

  redes: {
    eyebrow: 'Redes sociais',
    titulo: 'Acompanhe a minha caminhada',
    sub: 'Conteúdo novo de bateria, atualizações e treinos.',
    youtube: {
      url: 'https://www.youtube.com/@justdrumsDaviRamos',
      titulo: 'Me siga no YouTube',
      handle: '@justdrumsDaviRamos',
    },
    instagram: {
      url: 'https://www.instagram.com/daviramosdrums/',
      titulo: 'Me siga no Instagram',
      handle: '@daviramosdrums',
    },
  },

  contato: {
    eyebrow: 'Contato',
    titulo: 'Bora começar?',
    texto: 'O jeito mais rápido é me chamar no WhatsApp. Se preferir, deixe seus dados no formulário que eu entro em contato com você.',
    whatsCard: 'Chamar no WhatsApp agora',
    lista: [
      { icone: '📍', texto: 'Aulas presenciais somente para quem mora em Brasília e entorno' },
      { icone: '🎚️', texto: 'Níveis iniciante e intermediário' },
      { icone: '💬', texto: 'Valores combinados diretamente comigo' },
    ],
    formTitulo: 'Tenho interesse nas aulas',
  },

  /** Usado em vários lugares: menu, cards de aula, contato e botão flutuante. */
  whatsapp: {
    numero: '5561995149266',
    mensagem: 'Olá Davi, gostaria de saber mais sobre as aulas de bateria!',
  },
};

/** Lista de vídeos que o site tem hoje, por seção. */
export const VIDEOS_PADRAO = {
  alunos: [
    { youtubeId: 'zjpFmuhlcls', nome: 'Bruno Cesar', detalhe: '😱 Tá evoluindo absurdamente rápido. Mandando muito!!!' },
    { youtubeId: 'y3tL_Of8ycE', nome: 'Lorhanye', detalhe: '😍 Primeira aula da Lorhanye' },
  ],
  galeria: [
    { youtubeId: 'qdHYyRxoMDw', nome: 'Águas Profundas', capa: 'assets/img/video-aguasprofundas.jpg' },
    { youtubeId: 'bovI_Hq5uT8', nome: 'Deus não está morto', capa: 'assets/img/video-deusnaoestamorto.jpg' },
    { youtubeId: 'PtSBfqbsg10', nome: 'Lion And The Lamb', capa: 'assets/img/video-lionthelamb.jpg' },
  ],
};
