# Адам и Ева в Раю

Здесь описан первый этап. [Сетки HumanForge и Rocketbox и сравнение с основной веткой](NATIVE.md) показаны отдельно.

Эксперимент от [311aa46](https://github.com/tadatuta/garden/commit/311aa46b471ff2afa40cc42df7f19bac1b22b483). На этой ветке игра открывает вариант HumanForge. Для исходной группы добавьте к адресу `?start=creation&view=panel&figures=main`.

## Сравнение по одинаковым камерам

Слева — основная ветка, в центре — эксперимент. Справа показан фрагмент большого скана. Для просмотра деталей откройте нужный кадр.

| main · 311aa46 | HumanForge | Босх |
| --- | --- | --- |
| ![Сотворение Евы, main](../../public/forge/main-group.webp) | ![Сотворение Евы, hf](../../public/forge/hf-group.webp) | ![Сотворение Евы, bosch](../../public/forge/bosch-group.webp) |
| ![Адам, main](../../public/forge/main-adam.webp) | ![Адам, hf](../../public/forge/hf-adam.webp) | ![Адам, bosch](../../public/forge/bosch-adam.webp) |
| ![Ева, main](../../public/forge/main-eve.webp) | ![Ева, hf](../../public/forge/hf-eve.webp) | ![Ева, bosch](../../public/forge/bosch-eve.webp) |
| ![Лицо Адама, main](../../public/forge/main-head.webp) | ![Лицо Адама, hf](../../public/forge/hf-head.webp) | ![Лицо Адама, bosch](../../public/forge/bosch-head.webp) |
| ![Лицо Евы, main](../../public/forge/main-face.webp) | ![Лицо Евы, hf](../../public/forge/hf-face.webp) | ![Лицо Евы, bosch](../../public/forge/bosch-face.webp) |
| ![Опоры, main](../../public/forge/main-legs.webp) | ![Опоры, hf](../../public/forge/hf-legs.webp) | ![Опоры, bosch](../../public/forge/bosch-legs.webp) |
| ![В пейзаже, main](../../public/forge/main-panel.webp) | ![В пейзаже, hf](../../public/forge/hf-panel.webp) | ![В пейзаже, bosch](../../public/forge/bosch-group.webp) |

## Геометрия и риг

Тела от шеи до запястий и щиколоток взяты из [HumanForge](https://github.com/abdulrehman043/humanforge/tree/b629cbc9106f0565c909c4fa15cd91e5c98b38cf). Сетка, морфы и скелет MPFB2 распространяются по [CC0](https://github.com/abdulrehman043/humanforge/blob/b629cbc9106f0565c909c4fa15cd91e5c98b38cf/LICENSE.ASSETS.md). Код библиотеки нужен только при подготовке данных.

В атласе 1800 × 1024 головы находятся в точках (133, 723) и (315, 689). Зафиксированы ладонь Адама (122, 809) и поданное запястье Евы (272, 736). Глубины локтей и коленей восстановлены по перекрытиям. Уровни опор в игре зависят от рельефа. Ортографическая проекция поэтому расходится с живописной у ног.

Экспорт сохраняет координаты, веса и связи вершин. Скрипт сшивает разрезы текстурной развёртки, ставит суставы по атласу, затем приближает локальные деформации к жёстким поворотам с закреплёнными краями. Обе фигуры используют один список треугольников. Координаты записаны в единицах 1/128 пикселя атласа относительно (232, 835), индексы и координаты хранятся в little-endian. Отдельно рассчитываются затенение складок и рельеф лица в системе портрета. В игре лицо получает часть этого рельефа с плавным спадом у век. Кисти, стопы, волосы, мимика, движения и живописные материалы остаются частью исходной сцены.

## Повторная подготовка данных

Обычная сборка использует готовый `src/world/humanforgeData.js`. Для пересчёта нужны Node 24 с зависимостями игры и Python с NumPy и SciPy. Из корня проекта в чистом каталоге исследования выполните

```sh
mkdir -p research/forge
cd research/forge
git clone https://github.com/abdulrehman043/humanforge.git hf
git -C hf checkout b629cbc9106f0565c909c4fa15cd91e5c98b38cf
npm install --prefix . --no-save fflate@0.8.3
node ../../tools/humanforge/export.mjs
python ../../tools/humanforge/fit.py ../../src/world/humanforgeData.js
cd ../..
npm run check -- creation --full
```

При интеграции в основную ветку пересчитайте оба индекса через `npm run integrate -- --levels`. На экспериментальной ветке новый объект упрощается при первом построении сцены.

## Просмотр

В режиме разработки откройте [/compare.html](../../compare.html). Вкладки сохраняют ракурс в адресе. «Сравнить» сдвигает границу между снимками основной и экспериментальной версий. У портретов показаны моменты вдоха Адама (4,12 с) и Евы (5,84 с). Для вида со спины и поворота Евы справа оставлен видимый на картине ракурс.

Кнопка «Вращать в 3D» загружает обе группы из игрового сборщика. Кнопками main и HumanForge можно переключать сетки при неизменных камере и фазе. Ползунок времени проходит 13-секундный цикл жестов. Во вкладке «В пейзаже» сравниваются кадры игры из камеры `creation/panel`. Ссылки над сравнением открывают прогулку с окружением и звуком.
