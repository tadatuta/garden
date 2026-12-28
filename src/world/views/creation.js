export default function ({ vantage, study, portraitView, studyOnFoot, meetingU }) {
  return {
    main: vantage('Сотворение Евы', meetingU - 3.3, 851, meetingU, 830, -0.176),
    close: {
      vine: portraitView('Птицы на лозе', 49, 841, 61, 822, 6.85, -0.04, 78, 814),
      frogs: vantage('У кромки чёрной воды', 369, 907, 363, 895, -0.69),
      crest: vantage('Белый хохол', 204, 997, 216, 987, -0.53),
      adam: studyOnFoot(35, 'Адам внимает', meetingU - 5, 837.4, meetingU - 11.7, 830.5, -0.596),
      creator: studyOnFoot(50, 'Благословение', meetingU + 1.75, 837.2, meetingU - 0.3, 830.5, -0.07),
      eve: studyOnFoot(38, 'Взгляд Евы', meetingU + 3.6, 836.8, meetingU + 9.8, 830.5, -0.329),
      hands: studyOnFoot(26, 'Запястье и ладонь', meetingU + 5.3, 838.4, meetingU + 4.5, 831.8, -0.641),
      heads: portraitView('Три головы', 275, 934, 259, 891, 3.74, -0.359, 259, 891),
      fork: vantage('Два рулевых пера', 348, 911, 337, 895, -0.182),
      hunter: vantage('Зубастая птица', 377, 903, 389, 890, -0.31),
      fan: vantage('Золотой веер', 111, 997, 120, 981, -0.46),
      crescent: vantage('Серповидный клюв', 42, 1001, 51, 981, -0.28),
      reader: vantage('Читатель в заводи', 364, 969, 374.3, 947, -0.14),
      silver: vantage('Серебряная рыба', 296, 973, 318, 959, -0.217),
      plume: vantage('Полосатое перо', 175, 997, 166, 986, -0.64),
      rabbits: studyOnFoot(43, 'У кроличьей норы', 392, 826, 381, 797, -0.417),
      cat: studyOnFoot(26, 'Охота у воды', 49, 878, 59, 865, -0.66),
      tree: vantage('Под драконовым деревом', 134, 901, 78, 814, 0.423),
      portrait: vantage('У подножия', meetingU + 1, 845.9, meetingU, 830, -0.218),
    },
  }
}
