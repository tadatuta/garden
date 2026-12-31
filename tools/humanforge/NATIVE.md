# Сетки фигур триптиха

В [предыдущей версии](https://github.com/tadatuta/garden/tree/d26d6f0/tools/humanforge) большинство фигур заимствовало пропорции аватаров. Здесь игра получает вершины и связи между ними из исходных моделей. Координаты картины, размеры скелета, точки опоры и моменты жестов остались в системе координат игры.

## Сравнение

Запустите `npm run dev` и откройте [галерею](native/index.html) по пути `/tools/humanforge/native/`. Выберите «Полотно Босха», «До правки» или «Основная ветка». Ползунок сдвигает границу между выбранным кадром и новой версией. Ссылку на ракурс можно скопировать из адресной строки, например `/tools/humanforge/native/?compare=panel#brace`.

В «Сотворении» зафиксирована нулевая секунда. Фрагменты оригинала взяты со скана 39 137 × 22 279. Для каждого ракурса в первом столбце указаны центр и высота кадра в координатах атласа 1800 × 1024. Камера ортографическая, без индивидуального сдвига под силуэт. Поэтому хорошо видно, где рельеф смещает посадку фигуры или кисти относительно картины. В игре камера перспективная.

| Ракурс | [До · e70db15](https://github.com/tadatuta/garden/tree/e70db15) | HumanForge | Босх |
| --- | --- | --- | --- |
| Адам <br> (133, 723) · 31 | ![Адам до](native/prior-adam.webp) | ![Адам](native/newadam.webp) | ![Адам у Босха](native/panel-adam.webp) |
| Ева <br> (315, 689) · 34 | ![Ева до](native/prior-eve.webp) | ![Ева](native/neweve.webp) | ![Ева у Босха](native/panel-eve.webp) |
| Творец <br> (229, 661) · 35 | ![Творец до](native/prior-creator.webp) | ![Творец](native/newcreator.webp) | ![Творец у Босха](native/panel-creator.webp) |
| Благословение <br> (223, 698) · 24 | ![Благословение до](native/prior-bless.webp) | ![Благословение](native/newbless.webp) | ![Благословение у Босха](native/panel-bless.webp) |
| Запястье Евы <br> (270, 738) · 27 | ![Запястье Евы до](native/prior-support.webp) | ![Запястье Евы](native/newsupport.webp) | ![Запястье Евы у Босха](native/panel-support.webp) |
| Свободная кисть Евы <br> (329, 771) · 25 | ![Свободная кисть Евы до](native/prior-free.webp) | ![Свободная кисть Евы](native/newfree.webp) | ![Свободная кисть Евы у Босха](native/panel-free.webp) |
| Опорная кисть Адама <br> (117, 808) · 22 | ![Опорная кисть Адама до](native/prior-brace.webp) | ![Опорная кисть Адама](native/newbrace.webp) | ![Опорная кисть Адама у Босха](native/panel-brace.webp) |
| Кисть у бедра <br> (175, 788) · 22 | ![Кисть у бедра до](native/prior-farhand.webp) | ![Кисть у бедра](native/newfarhand.webp) | ![Кисть у бедра у Босха](native/panel-farhand.webp) |
| Обе руки в захвате <br> (272, 727) · 43 | ![Обе руки в захвате до](native/prior-hands.webp) | ![Обе руки в захвате](native/newhands.webp) | ![Обе руки в захвате у Босха](native/panel-hands.webp) |
| Сотворение <br> (226, 740) · 204 | ![Сотворение до](native/prior-group.webp) | ![Сотворение](native/newgroup.webp) | ![Сотворение у Босха](native/panel-group.webp) |

| Ракурс | До | Теперь | Картина |
| --- | --- | --- | --- |
| У земляники | ![До](native/prior-fruit.webp) | ![Девушка с ягодой](native/lite.webp) | ![Фрагмент картины](strawberry/painting.webp) |
| У земляники, полная сетка | ![До](native/prior-detail.webp) | ![Девушка с ягодой](native/full.webp) | ![Фрагмент картины](strawberry/painting.webp) |
| Янтарный дом · от d26d6f0 | ![До](amber/rocketbox.webp) | ![Янтарный дом с сетками Rocketbox](native/amber.webp) | — |

<details>
<summary>Сравнение с основной веткой · 311aa46</summary>

| Ракурс | main | Новые сетки |
| --- | --- | --- |
| Адам | ![Адам в main](native/baseadam.webp) | ![Адам](native/newadam.webp) |
| Ева | ![Ева в main](native/baseeve.webp) | ![Ева](native/neweve.webp) |
| Творец | ![Творец в main](native/basecreator.webp) | ![Творец](native/newcreator.webp) |
| Благословение | ![Благословение в main](native/basebless.webp) | ![Благословение](native/newbless.webp) |
| Запястье Евы | ![Запястье Евы в main](native/basesupport.webp) | ![Запястье Евы](native/newsupport.webp) |
| Свободная кисть Евы | ![Свободная кисть Евы в main](native/basefree.webp) | ![Свободная кисть Евы](native/newfree.webp) |
| Опорная кисть Адама | ![Опорная кисть Адама в main](native/basebrace.webp) | ![Опорная кисть Адама](native/newbrace.webp) |
| Кисть у бедра | ![Кисть у бедра в main](native/basefarhand.webp) | ![Кисть у бедра](native/newfarhand.webp) |
| Обе руки в захвате | ![Обе руки в захвате в main](native/basehands.webp) | ![Обе руки в захвате](native/newhands.webp) |
| Сотворение | ![Сотворение в main](native/basegroup.webp) | ![Сотворение](native/newgroup.webp) |
| Земляника | ![Земляника в main](strawberry/main.webp) | ![Земляника](native/lite.webp) |
| Янтарный дом | ![Дом в main](amber/main.webp) | ![Дом](native/amber.webp) |

</details>

## Как устроена замена

* [Распределение ролей](CAST.md) осталось прежним. Модели HumanForge относятся к главным фигурам, включая Адама, Еву и Творца. Второстепенным людям соответствуют Male_Adult_09 и Female_Adult_11 из Microsoft Rocketbox.
* В [общей фигуре](../../src/world/nativeBody.js) рёбра исходного тела идут через плечи, туловище, таз, ноги и стопы. В экспорте сварены дубли на швах UV. У Rocketbox каждый исходный треугольник разделён на четыре с общими серединами. Это позволяет сгибать локти и колени без угловатой складки на месте длинной грани одежды. В подготовленной сетке три открытых контура под голову и кисти.
* Вершины привязаны к треугольникам вспомогательной фигуры в нейтральной позе. При сборке эта фигура задаёт позу, оттенки и веса двух суставов на вершину. В буфер отрисовки идут индексы аватара. У Адама и Евы сохранена индивидуальная посадка тела из [первого эксперимента](README.md).
* Для [голов](../../src/world/nativeHead.js) сохраняется порядок вершин исходного черепа. Направления от центра головы задают соответствие с портретом. Веки, радужки, губы и волосы двигаются поверх него. У Адама, Евы и Творца обе ладони с пальцами взяты целиком из HumanForge. У других фигур отдельные участки ладони и пальцев собраны из [частей исходной кисти](../../src/world/nativeHand.js), чтобы воспроизвести разные захваты.
* У фигур с собственной анатомией [участки сеток](../../src/world/nativeSpan.js) пришиты к опорным контурам. Сохраняются стыки пройм, отдельные накладки, ногти, детали костюмов и нечеловеческие части гибридов. Это подогнанные и местами составные модели. Всю сцену нельзя представить как набор неизменённых файлов GLB.

## Воспроизведение

Подготовьте четыре JSON-экспорта по [инструкции](CAST.md) и укажите корень проекта в переменной `ROOT`. Из каталога с экспортами запустите следующие команды с NumPy и SciPy.

```sh
python -B "$ROOT/tools/humanforge/body.py" "$ROOT/src/world/nativeBodyData.js"
python -B "$ROOT/tools/humanforge/head.py" "$ROOT/src/world/nativeHeadData.js"
python -B "$ROOT/tools/humanforge/hand.py" "$ROOT/src/world/nativeHandData.js"
python -B "$ROOT/tools/humanforge/span.py" "$ROOT/src/world/nativeSpanData.js"
```

Проверки из корня проекта сравнивают индексы с шаблонами, обходят граничные контуры и проверяют привязку к суставам.

```sh
node tools/cast.mjs
node tools/humanforge/head-test.mjs
node tools/humanforge/hand-test.mjs
node tools/humanforge/span-test.mjs
node tools/eden-humanforge.mjs
node tools/eden-meeting.mjs
```

Лицензии на геометрию — CC0 для HumanForge и [MIT для Microsoft Rocketbox](../../public/licenses/LICENSE-ROCKETBOX.md). Материалы и текстуры костюмов Rocketbox не используются.
