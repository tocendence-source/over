// Fixed excerpts, edited for length. Numbers identify messages in the author's export.
// The channel archive and the full posts stay out of the client bundle.
export const posts = [
  {
    id: 194,
    exercise: "week",
    date: "2026-04-03T21:58:29",
    image: "temporal.jpg",
    width: 876,
    height: 296,
    topic: "Temporal OSINT",
    ru: {
      title: "Сообщение в три ночи",
      intro:
        "Если чувак один раз написал в три часа ночи, это, конечно, ничего не значит. А если он пишет так каждый день? И каждый раз с четырёх утра до одиннадцати у него тишина.",
      question: "А теперь другой график. В какой будний день переписка обрывается раньше? Нажми на строку.",
      reveal: "Открыть разбор",
      answer: [
        "С понедельника по четверг наш парнишка появляется с 08:00 до 09:00 и с 18:00 до 23:00. По выходным просыпается в сети только после двенадцати. А по пятницам стабильно исчезает после семи вечера.",
        "Вот эта пятница мне и интересна. Если свалить всё в один график, она потеряется. Мы пока знаем только, когда в аккаунте тихо. Почему так происходит — отдельный вопрос.",
      ],
    },
    en: {
      title: "A message at 3 a.m.",
      intro:
        "One message at three in the morning tells you very little. But what if the same account posts at three every night, then goes quiet from four until eleven?",
      question: "Try a different example. Which weekday goes quiet earlier than the others? Pick a row.",
      reveal: "Read the breakdown",
      answer: [
        "From Monday to Thursday our guy is online from 8 to 9 a.m. and again from 6 to 11 p.m. On weekends he first shows up after noon. Every Friday, though, he disappears at seven in the evening.",
        "Friday is what catches my eye. Combine all the days in one chart and you might miss it. We know when the account goes quiet. Why it goes quiet is a separate question.",
      ],
    },
  },
  {
    id: 200,
    exercise: "archive",
    date: "2026-05-08T20:57:43",
    image: "webint.jpg",
    width: 1280,
    height: 433,
    topic: "WEBINT",
    ru: {
      title: "Куда делась страница?",
      intro:
        "Заходишь на сайт. Новый дизайн, старый раздел убрали, по знакомой ссылке пусто. Думаешь, ловить уже нечего. А вот тут как раз начинается самое интересное.",
      question: "С сайта обсерватории пропал отчёт. Перемотай время и открой PDF в одном из старых снимков.",
      reveal: "Открыть разбор",
      answer: [
        "В Wayback Machine открой старый снимок сайта. Загляни в «О нас», полистай новости. Иногда от целого раздела остаётся одна ссылка на PDF в старой заметке. Проверь, сохранился ли и сам документ.",
        "Задание для вас. Возьмите знакомый сайт и найдите момент, когда он резко поменялся. Что было на последнем снимке до обновления и пропало на первом после него?",
      ],
    },
    en: {
      title: "Where did the page go?",
      intro:
        "You open a familiar site. New design, a whole section gone, nothing at the old address. It feels like a dead end. This is where it gets interesting.",
      question:
        "A report disappeared from the observatory website. Go back in time and open the PDF in an older snapshot.",
      reveal: "Read the breakdown",
      answer: [
        "Open an older snapshot in the Wayback Machine. Look at the About page and scroll through the news. Sometimes all that’s left of a section is a link to a PDF in an old announcement. Check whether the document itself was archived.",
        "Try this with a site you know. Find a major redesign. What can you see in the last snapshot before the update that’s missing from the first one after it?",
      ],
    },
  },
] as const;
