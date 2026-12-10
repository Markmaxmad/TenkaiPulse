import { AnimeSeries, CommunityPoll } from '../types/series';

export const COMMUNITY_POLLS: CommunityPoll[] = [
  {
    id: 'mejor-shonen',
    title: 'Mejor Shōnen de la Historia',
    category: 'Shōnen',
    featuredOnHome: true,
    description:
      'Las epopeyas más influyentes del anime de acción y aventura. ¿Cuál marcó tu generación?',
    options: [
      {
        id: 'one-piece',
        label: 'One Piece',
        subtitle: 'Eiichiro Oda · Toei Animation',
        animeMalId: 21,
        seriesId: 'one-piece',
      },
      {
        id: 'hunter-x-hunter',
        label: 'Hunter x Hunter (2011)',
        subtitle: 'Yoshihiro Togashi · Madhouse',
        animeMalId: 11061,
        seriesId: 'hunter-x-hunter',
      },
      {
        id: 'attack-on-titan',
        label: 'Attack on Titan',
        subtitle: 'Hajime Isayama · WIT / MAPPA',
        animeMalId: 16498,
        seriesId: 'attack-on-titan',
      },
      {
        id: 'dragon-ball-z',
        label: 'Dragon Ball Z',
        subtitle: 'Akira Toriyama · Toei Animation',
        animeMalId: 813,
        seriesId: 'dragon-ball-z',
      },
      {
        id: 'naruto',
        label: 'Naruto / Shippuden',
        subtitle: 'Masashi Kishimoto · Studio Pierrot',
        animeMalId: 20,
        seriesId: 'naruto',
      },
      {
        id: 'bleach',
        label: 'Bleach: TYBW',
        subtitle: 'Tite Kubo · Studio Pierrot',
        animeMalId: 269,
        seriesId: 'bleach',
      },
    ],
  },
  {
    id: 'mejor-animacion-combate',
    title: 'Mejor Animación de Combate',
    category: 'Animación',
    featuredOnHome: true,
    description:
      'Coreografía, sakuga y dirección visual al límite en las peleas más memorables.',
    options: [
      {
        id: 'solo-leveling',
        label: 'Solo Leveling',
        subtitle: 'A-1 Pictures · T1 & T2',
        animeMalId: 58567,
        seriesId: 'solo-leveling',
      },
      {
        id: 'jujutsu-kaisen',
        label: 'Jujutsu Kaisen',
        subtitle: 'MAPPA · Incidente de Shibuya',
        animeMalId: 51009,
        seriesId: 'jujutsu-kaisen',
      },
      {
        id: 'chainsaw-man',
        label: 'Chainsaw Man',
        subtitle: 'MAPPA · Dirección Cinematográfica',
        animeMalId: 44511,
        seriesId: 'chainsaw-man',
      },
      {
        id: 'mob-psycho-100',
        label: 'Mob Psycho 100',
        subtitle: 'Studio Bones · Yutaka Nakamura',
        animeMalId: 32182,
        seriesId: 'mob-psycho-100',
      },
      {
        id: 'dandadan',
        label: 'Dandadan',
        subtitle: 'Science SARU',
        animeMalId: 57334,
        seriesId: 'dandadan',
      },
    ],
  },
  {
    id: 'mejor-protagonista',
    title: 'Mejor Protagonista del Anime',
    category: 'Personajes',
    description:
      'Líderes, antihéroes y guerreros cuya evolución sostiene toda la historia.',
    options: [
      {
        id: 'luffy',
        label: 'Monkey D. Luffy',
        subtitle: 'One Piece',
        animeMalId: 21,
        seriesId: 'one-piece',
      },
      {
        id: 'jinwoo',
        label: 'Sung Jinwoo',
        subtitle: 'Solo Leveling',
        animeMalId: 58567,
        seriesId: 'solo-leveling',
      },
      {
        id: 'guts',
        label: 'Guts',
        subtitle: 'Berserk',
        animeMalId: 33,
        seriesId: 'berserk',
      },
      {
        id: 'thorfinn',
        label: 'Thorfinn',
        subtitle: 'Vinland Saga',
        animeMalId: 49387,
        seriesId: 'vinland-saga',
      },
      {
        id: 'mob',
        label: 'Shigeo "Mob" Kageyama',
        subtitle: 'Mob Psycho 100',
        animeMalId: 32182,
        seriesId: 'mob-psycho-100',
      },
      {
        id: 'sakamoto',
        label: 'Taro Sakamoto',
        subtitle: 'Sakamoto Days',
        animeMalId: 58939,
        seriesId: 'sakamoto-days',
      },
    ],
  },
  {
    id: 'mejor-villano',
    title: 'Mejor Villano y Antagonista',
    category: 'Antagonistas',
    description:
      'Mentes brillantes y amenazas implacables que elevaron la tensión de sus series.',
    options: [
      {
        id: 'johan',
        label: 'Johan Liebert',
        subtitle: 'Monster',
        animeMalId: 19,
        seriesId: 'monster',
      },
      {
        id: 'griffith',
        label: 'Griffith',
        subtitle: 'Berserk',
        animeMalId: 33,
        seriesId: 'berserk',
      },
      {
        id: 'aizen',
        label: 'Sōsuke Aizen',
        subtitle: 'Bleach',
        animeMalId: 269,
        seriesId: 'bleach',
      },
      {
        id: 'meruem',
        label: 'Meruem',
        subtitle: 'Hunter x Hunter',
        animeMalId: 11061,
        seriesId: 'hunter-x-hunter',
      },
      {
        id: 'dio',
        label: 'DIO',
        subtitle: "JoJo's Bizarre Adventure",
        animeMalId: 14719,
        seriesId: 'jojos-bizarre-adventure',
      },
      {
        id: 'sukuna',
        label: 'Ryōmen Sukuna',
        subtitle: 'Jujutsu Kaisen',
        animeMalId: 51009,
        seriesId: 'jujutsu-kaisen',
      },
    ],
  },
  {
    id: 'mejor-deportes',
    title: 'Mejor Anime de Deportes',
    category: 'Deportes',
    description:
      'Partidos de infarto, rivalidad sana y superación en cada set, canasta o gol.',
    options: [
      {
        id: 'haikyuu',
        label: 'Haikyuu!!',
        subtitle: 'Voleibol · Production I.G',
        animeMalId: 20583,
        seriesId: 'haikyuu',
      },
      {
        id: 'slam-dunk',
        label: 'Slam Dunk',
        subtitle: 'Baloncesto · Toei Animation',
        animeMalId: 170,
        seriesId: 'slam-dunk',
      },
      {
        id: 'blue-lock',
        label: 'Blue Lock',
        subtitle: 'Fútbol · Eight Bit',
        animeMalId: 54865,
        seriesId: 'blue-lock',
      },
      {
        id: 'hajime-no-ippo',
        label: 'Hajime no Ippo',
        subtitle: 'Boxeo · Madhouse',
        animeMalId: 263,
      },
    ],
  },
  {
    id: 'mejor-seinen-psicologico',
    title: 'Mejor Seinen Psicológico y Estratégico',
    category: 'Seinen',
    description:
      'Obras adultas centradas en dilemas morales, guerra psicológica y tramas densas.',
    options: [
      {
        id: 'monster',
        label: 'Monster',
        subtitle: 'Naoki Urasawa · Madhouse',
        animeMalId: 19,
        seriesId: 'monster',
      },
      {
        id: 'vinland-saga',
        label: 'Vinland Saga',
        subtitle: 'Makoto Yukimura · WIT / MAPPA',
        animeMalId: 49387,
        seriesId: 'vinland-saga',
      },
      {
        id: 'berserk',
        label: 'Berserk (1997)',
        subtitle: 'Kentaro Miura · OLM',
        animeMalId: 33,
        seriesId: 'berserk',
      },
      {
        id: 'classroom-of-the-elite',
        label: 'Classroom of the Elite',
        subtitle: 'Shōgo Kinugasa · Lerche',
        animeMalId: 35507,
        seriesId: 'classroom-of-the-elite',
      },
      {
        id: 'jojos-sbr',
        label: "JoJo's Bizarre Adventure",
        subtitle: 'Hirohiko Araki · David Production',
        animeMalId: 14719,
        seriesId: 'jojos-bizarre-adventure',
      },
    ],
  },
  {
    id: 'mejor-opening',
    title: 'Mejor Opening del Anime',
    category: 'Música',
    description:
      'Temas musicales y secuencias iniciales imposibles de saltar en cada episodio.',
    options: [
      {
        id: 'otonoke-dandadan',
        label: 'Otonoke — Creepy Nuts',
        subtitle: 'Dandadan',
        animeMalId: 57334,
        seriesId: 'dandadan',
      },
      {
        id: 'kick-back-csm',
        label: 'KICK BACK — Kenshi Yonezu',
        subtitle: 'Chainsaw Man',
        animeMalId: 44511,
        seriesId: 'chainsaw-man',
      },
      {
        id: 'specialz-jjk',
        label: 'SPECIALZ — King Gnu',
        subtitle: 'Jujutsu Kaisen',
        animeMalId: 51009,
        seriesId: 'jujutsu-kaisen',
      },
      {
        id: 'guren-no-yumiya-aot',
        label: 'Guren no Yumiya — Linked Horizon',
        subtitle: 'Attack on Titan',
        animeMalId: 16498,
        seriesId: 'attack-on-titan',
      },
      {
        id: 'we-are-one-piece',
        label: 'We Are! — Hiroshi Kitadani',
        subtitle: 'One Piece',
        animeMalId: 21,
        seriesId: 'one-piece',
      },
    ],
  },
];

export const POLL_CATEGORIES: Array<'Todas' | CommunityPoll['category']> = [
  'Todas',
  'Shōnen',
  'Animación',
  'Personajes',
  'Antagonistas',
  'Deportes',
  'Seinen',
  'Música',
];

export function findRelevantPollForSeries(series: AnimeSeries): {
  poll: CommunityPoll;
  isDirectParticipant: boolean;
} {
  const matched = COMMUNITY_POLLS.find((poll) =>
    poll.options.some(
      (opt) =>
        opt.animeMalId === series.animeMalId ||
        (opt.seriesId && opt.seriesId === series.id) ||
        (series.aniListId && opt.animeMalId === series.aniListId)
    )
  );

  if (matched) {
    return { poll: matched, isDirectParticipant: true };
  }

  return { poll: COMMUNITY_POLLS[0], isDirectParticipant: false };
}
