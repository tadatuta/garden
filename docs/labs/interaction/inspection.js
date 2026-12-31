import { reference, compare, readChaos, csv, give, drop, last, hz, flightMs, limit } from './compare.mjs'

const fmt = (x, digits = 1) => x.toFixed(digits).replace('.', ',')
const seconds = (i) => fmt(i / hz, 2) + ' с'
const archive =
  'https://raw.githubusercontent.com/tadatuta/garden/main/docs/labs/unreal/garden-unreal.zip'
const manual = 'https://github.com/tadatuta/garden/blob/main/docs/labs/unreal/README.md'
export function inspection(frame, seek, open) {
  const bar = document.createElement('div')
  bar.className = 'scrub'
  bar.innerHTML = `
    <div><output></output><input type="range" min="0" max="${last}" value="0" aria-label="Кадр встречи"><span>9,50 с</span></div>
    <div><button type="button">Передача</button><button type="button">Отпускание</button><button type="button">Удар</button></div>`
  frame.parentElement.append(bar)
  const [hands, release, land] = bar.querySelectorAll('button')
  const slider = bar.querySelector('input'),
    time = bar.querySelector('output')
  const details = document.createElement('details')
  details.className = 'compare'
  details.innerHTML = `
    <summary>Сравнить с Unreal Engine</summary>
    <div class="bench">
      <div>
        <small>Высота центра плода · м</small>
        <svg viewBox="0 0 600 156" role="img" aria-label="Высота плода по времени">
          <g stroke="currentColor" opacity=".15"><path d="M41 14H576M41 66H576M41 118H576"/></g>
          <g fill="currentColor" font-size="13">
            <text x="6" y="19">2,5</text><text x="6" y="71">1,75</text><text x="6" y="123">1,0</text>
            <text x="41" y="148"></text><text text-anchor="end" x="576" y="148">9,50 с</text>
          </g>
          <path class="baseline" stroke="#235b50" fill="none" stroke-width="3"/>
          <path class="observed" stroke="#af4927" fill="none" stroke-width="3" stroke-dasharray="6 4"/>
          <path class="mark" stroke="currentColor" opacity=".55" d="M0 8V130"/>
        </svg>
        <p><strong>Rapier</strong> <span class="result"></span></p>
        <p><strong>Chaos</strong> <span class="result"></span></p>
        <p class="summary"></p>
      </div>
      <div>
        <small>Контрольный прогон · 60 Гц</small>
        <p><a href="${archive}">Скачать проект UE 5.9 ↓</a> · <a href="${manual}">Как запустить ↗</a></p>
        <p>Запустите <code>run.py</code> с флагом <code>--benchmark</code> и выберите CSV из папки Saved. Файл останется на устройстве.</p>
        <div class="actions"><label>Открыть CSV Unreal<input type="file" accept=".csv,text/csv"></label>
        <button type="button">Скачать CSV Rapier</button></div>
        <p role="alert"></p>
      </div>
    </div>`
  frame.closest('main').after(details)
  const select = (s) => details.querySelector(s)
  const [web, ue] = details.querySelectorAll('.result')
  const input = select('input')
  const error = select('[role=alert]')
  const baselines = [],
    reports = []
  let refused,
    step = 0,
    frameId
  const baseline = () => (baselines[+refused] ??= reference(refused))
  const start = () => (refused ? 0 : drop - 1)
  const x = (i) => 41 + (535 * (i - start())) / (last - start())
  const line = (rows) =>
    rows
      .slice(start())
      .map(
        (r, i) =>
          (i ? 'L' : 'M') + x(r.step).toFixed(2) + ' ' + (14 + ((2.5 - r.y) * 104) / 1.5).toFixed(2)
      )
      .join(' ')
  const result = (rows) =>
    rows[last].impact
      ? 'удар через ' + fmt(flightMs(rows[last].impact), 0) + ' мс · кадр ' + rows[last].impact
      : 'плод остался у первого персонажа'
  const move = () => {
    const marker = select('.mark')
    marker.style.display = step < start() ? 'none' : ''
    marker.setAttribute('transform', 'translate(' + x(step) + ' 0)')
  }
  function plot() {
    if (!details.open || !details.isConnected || refused === undefined) return
    const base = baseline(),
      other = reports[+refused]
    web.textContent = result(base)
    ue.textContent = other
      ? result(other)
      : 'ожидает отчёта ' + (refused ? 'GardenDecline.csv' : 'GardenTrial.csv')
    select('.baseline').setAttribute('d', line(base))
    select('.observed').setAttribute('d', other ? line(other) : '')
    details.querySelectorAll('text')[3].textContent = seconds(start())
    move()
    let message = refused ? 'Дубль с отказом.' : 'График начинается с последнего кадра в руке.'
    if (other) {
      const d = compare(base, other)
      message =
        (refused ? 'За дубль' : 'До отпускания') +
        ' разброс положений до ' +
        fmt(1000 * d.before, 2) +
        ' мм, поворотов головы до ' +
        fmt(d.yaw, 2) +
        '°.'
      if (!refused)
        message +=
          ' Разница во времени удара ' +
          fmt(Math.abs(d.differenceMs)) +
          ' мс. Расстояние между конечными точками — ' +
          fmt(100 * d.final) +
          ' см.'
    }
    select('.summary').textContent =
      message + ' В контрольном прогоне игрок привлекает внимание на 0,85 с.'
  }
  const go = (i) => {
    cancelAnimationFrame(frameId)
    frameId = requestAnimationFrame(() => seek(i, refused))
  }
  slider.oninput = () => go(+slider.value)
  hands.onclick = () => go(give)
  release.onclick = () => go(drop)
  land.onclick = () => go(baseline()[last].impact)
  details.ontoggle = plot
  select('button').onclick = () => {
    const url = URL.createObjectURL(new Blob([csv(baseline())], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = refused ? 'RapierDecline.csv' : 'RapierTrial.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  input.onchange = async () => {
    const file = input.files[0]
    if (!file) return
    input.value = ''
    try {
      if (file.size > limit)
        throw new Error('Файл больше 256 КБ. Проверьте, что выбран один дубль Unreal.')
      const rows = readChaos(await file.text())
      if (!details.isConnected) return
      const branch = !!rows[0].refused
      reports[+branch] = rows
      error.textContent = ''
      cancelAnimationFrame(frameId)
      seek(branch ? give : rows[last].impact, branch)
      if (branch === refused) plot()
    } catch (err) {
      error.textContent = err.message
    }
  }
  if (open) details.open = true
  return {
    update(i, miss) {
      step = i
      slider.value = i
      time.textContent = seconds(i)
      if (refused !== miss) {
        refused = miss
        hands.textContent = miss ? 'Отказ' : 'Передача'
        release.hidden = land.hidden = miss
        plot()
      } else if (details.open) move()
    },
    dispose() {
      cancelAnimationFrame(frameId)
      bar.remove()
      details.remove()
    },
  }
}
