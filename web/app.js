const el = id => document.getElementById(id)
const names = {
  POLICY_QUERY: 'Policy query', PREMIUM_BILLING: 'Premium billing',
  ADDRESS_CHANGE: 'Address change', CLAIM: 'Claim', COMPLAINT: 'Complaint', OTHER: 'Other'
}
const fields = ['subject', 'sender', 'receiver', 'text']
const labels = items => items.length ? items.map(k => names[k]) : ['Other']
const percent = p => p == null ? '—' : (p * 100).toFixed(2) + '%'
const reviews = new Map()
let judgments = {}
let view = 'analysis'
let savedJudge = ''
const groups = {must_include:'Must include', must_not_include:'Must not include'}

function displayView(next) {
  const live = !el('output').hidden && current?.liveReview
  const savedRecord = selected && el('editor').hidden && judgments[selected.id]
  const record = live || (current?.source === 'Saved run' && !el('output').hidden && savedRecord)
  el('judgeModel').textContent = live ? 'Live \u00b7 ' + current.liveJudge : 'Saved V5 \u00b7 ' + savedJudge
  view = record ? next : 'analysis'
  el('judgeBar').hidden = !record
  const analysis = view === 'analysis'
  el('analysis').hidden = !analysis
  el('rubrics').hidden = analysis
  el('heading').textContent = analysis ? 'Analysis' : 'Rubric & evidence'
  el('status').textContent = analysis ? (el('output').hidden ? '' : current.source) : (live ? 'Live evaluation' : 'Saved run')
  el('review').scrollTop = 0
  if (!record) return
  for (const key of ['analysis','summary','reply']) {
    const button = el(key + 'View')
    button.setAttribute('aria-pressed', String(key === view))
    if (key !== 'analysis') button.querySelector('b').textContent = formatScore(record[key].score)
  }
  if (analysis) {
    if (!el('output').hidden) resizeDraft()
    return
  }
  const {output, score, criteria} = record[view]
  const panel = el('rubrics')
  panel.replaceChildren()
  const card = add(panel, 'div', '')
  card.className = 'card'
  const header = add(card, 'div', '')
  header.className = 'row'
  add(header, 'h3', view === 'reply' ? 'Evaluated draft' : 'Evaluated summary')
  add(header, 'span', '').className = 'spacer'
  add(header, 'strong', formatScore(score)).className = 'resultScore'
  add(card, 'small', score.hits + ' of ' + score.possible + ' hits · ' + score.penalties +
    ' penalty points · ' + (score.grounded ? 'Grounded' : 'Unsupported claim flagged'))
  add(card, 'p', output).className = 'evaluated'
  for (const [key, title] of Object.entries(groups)) {
    const rows = criteria.filter(c => c.group === key)
    if (!rows.length) continue
    const section = add(panel, 'section', '')
    section.className = 'card rubric'
    add(section, 'h3', title)
    for (const check of rows) {
      const negative = key === 'must_not_include'
      const problem = negative === Boolean(check.quote)
      const verdict = negative ? (problem ? 'Violation −1' : 'Clear') : (problem ? 'Miss 0' : 'Hit +1')
      const detail = add(section, 'details', '')
      detail.open = problem
      const line = add(detail, 'summary', '')
      add(line, 'span', verdict).className = problem ? 'flag' : 'pass'
      add(line, 'span', check.criterion)
      add(detail, 'small', check.source ? 'Email ' + check.source.field : 'Global system constraint')
      if (check.source) add(detail, 'blockquote', check.source.span)
      if (check.quote) {
        add(detail, 'small', 'Judge evidence')
        add(detail, 'blockquote', check.quote).className = 'quote'
      } else {
        add(detail, 'p', negative ? 'No violation identified.' : 'No matching evidence identified.')
      }
    }
  }
}

function formatScore(score) {
  return Number(score.percent.toFixed(1)) + '%'
}

function resizeDraft() {
  el('draft').style.height = 'auto'
  el('draft').style.height = el('draft').scrollHeight + 6 + 'px'
}

for (const name of ['analysis','summary','reply']) {
  el(name + 'View').onclick = () => displayView(name)
}
let goldenCases, syntheticCases, saved, selected, current

function add(parent, tag, text) {
  const child = document.createElement(tag)
  child.textContent = text
  parent.append(child)
  return child
}

// Fixed split balances priority, intent and label count across the two demo lists.
const syntheticIds = new Set([
  'MP-002','MP-003','MP-005','MP-006','MP-007','MP-009','MP-014','MP-018','MP-020',
  'MP-021','MP-022','MP-024','MP-025','MP-028','MP-032','MP-037','MP-038','MP-039',
  'MP-042','MP-043','MP-044','MP-046','MP-047','MP-048','MP-049'
])
let canRun = false
let liveMode = false
let offlineSelection
let sample
let liveItem
let running = false
let editorData

function inbox() {
  const q = el('search').value.trim().toLowerCase()
  const label = el('filter').value
  const rows = liveMode ? syntheticCases :
    goldenCases.filter(c => [c.id, c.subject, c.text, c.sender].join(' ').toLowerCase().includes(q)
      && (!label || (label === 'OTHER' ? !c.label.length : c.label.includes(label))))
  el('count').textContent = rows.length
  el('list').replaceChildren()
  for (const c of rows) {
    const button = add(el('list'), 'button', '')
    if (c === selected) button.className = 'active'
    add(button, 'small', c.id)
    add(button, 'strong', c.subject)
    add(button, 'span', c.text)
    button.onclick = () => select(c)
  }
}

function reset(message) {
  current = null
  el('output').hidden = el('usage').hidden = true
  el('notice').textContent = message
  el('status').textContent = ''
  el('review').scrollTop = 0
}

function select(c, restore = false) {
  selected = c
  inbox()
  document.querySelector('article').scrollTop = 0
  el('number').textContent = c?.id || 'NEW EMAIL'
  if (liveMode) {
    sample = c
    if (!restore) {
      editorData = null
      liveItem = null
    }
    const source = editorData || c || {receiver:'support@mypace.example'}
    for (const field of fields) el('editor').elements[field].value = source[field] || ''
    reset(canRun ? 'Run inference to see the analysis, rubrics and judge scores.'
      : 'Read-only preview. Supply a provider URL and API key at startup to run inference.')
    if (liveItem) show(liveItem)
    updateRun()
    displayView('analysis')
    return
  }
  offlineSelection = c
  reset('Saved analysis unavailable.')
  el('title').textContent = c.subject
  el('from').textContent = c.sender
  el('to').textContent = c.receiver
  el('body').textContent = c.text
  el('reference').textContent = 'Original classification · ' + labels(c.label).join(' · ') + ' | Priority · ' + c.priority
  if (reviews.has(c.id)) show(reviews.get(c.id))
  else if (saved[c.id]) show({result: saved[c.id], source:'Saved run'})
  displayView(view)
}

function draft(state) {
  current.state = state
  current.text = el('draft').value
  el('state').textContent = state
  el('draft').readOnly = state !== 'Editing'
  el('revise').textContent = state === 'Editing' ? 'Save edit' : 'Edit'
  el('actions').hidden = ['Accepted', 'Discarded', 'No reply recommended'].includes(state)
  el('draft').hidden = state === 'Discarded'
  updateEvaluation()
  resizeDraft()
}

function show(item) {
  current = item
  if (selected && el('editor').hidden) reviews.set(selected.id, item)
  const r = item.result
  el('notice').textContent = r.error || ''
  if (r.usage) {
    const u = r.usage
    el('usage').hidden = false
    el('total').textContent = [u.calls.length + ' calls', u.total_tokens.toLocaleString() + ' tokens',
      (u.latency_ms / 1000).toFixed(1) + ' s', u.complete ? '' : 'Partial usage'].filter(Boolean).join(' · ')
    el('calls').textContent = JSON.stringify(u, null, 2)
  }
  if (r.error) {
    if (item.evaluationUsage?.length) {
      el('usage').hidden = false
      el('total').textContent = 'Partial run usage'
      el('calls').textContent = JSON.stringify({triage:r.usage, evaluation:item.evaluationUsage}, null, 2)
    }
    return
  }
  el('output').hidden = false
  el('status').textContent = item.source
  el('priority').className = el('priority').textContent = r.priority
  el('summary').textContent = r.summary
  el('reason').textContent = r.priority_reason
  const reference = selected && el('editor').hidden ? selected.label : null
  const original = el('original')
  original.replaceChildren()
  original.hidden = reference === null
  if (reference) {
    add(original, 'strong', 'Original')
    for (const name of labels(reference)) add(original, 'span', name)
  }
  el('tags').replaceChildren()
  for (const name of labels(r.classification)) add(el('tags'), 'span', name)
  el('scores').replaceChildren()
  for (const [key, d] of Object.entries(r.decisions)) {
    const row = add(el('scores'), 'tr', '')
    if (d.decision === 'Yes') row.className = 'yes'
    const intent = add(row, 'td', names[key])
    if (reference && reference.includes(key) !== (d.decision === 'Yes')) {
      add(intent, 'small', d.decision === 'Yes' ? 'Extra' : 'Missed').className = 'difference'
    }
    add(row, 'td', d.decision)
    add(row, 'td', percent(d.token_probability))
    add(row, 'td', percent(d.p_yes))
  }
  el('draft').value = item.text ?? r.draft_reply
  draft(item.state || (r.draft_reply === 'No reply recommended.' ? 'No reply recommended' : 'Pending review'))
}

function invalidate() {
  editorData = Object.fromEntries(new FormData(el('editor')))
  liveItem = null
  reset('Run inference to update the analysis and evaluation.')
  displayView('analysis')
}

el('editor').oninput = invalidate
el('editor').onsubmit = event => event.preventDefault()
el('model').onchange = el('classifier').onchange = invalidate
el('new').onclick = () => select(null)
el('accept').onclick = () => { if (el('draft').value.trim()) draft('Accepted') }
el('discard').onclick = () => draft('Discarded')
el('revise').onclick = () => {
  draft(el('draft').readOnly ? 'Editing' : 'Pending review')
  el('draft').focus()
}
el('draft').oninput = () => {
  current.text = el('draft').value
  if (current.liveReview) {
    delete current.liveReview
    current.evaluationStatus = 'Draft changed. Evaluate again to update the scores.'
    displayView('analysis')
  }
  updateEvaluation()
}

function updateEvaluation() {
  el('reevaluate').hidden = !liveMode || current?.state === 'Discarded'
  el('evaluate').disabled = running || !el('draft').value.trim()
  el('evalStatus').textContent = current?.evaluationStatus || ''
  const stats = current?.evaluationUsage || []
  el('evalUsage').hidden = !stats.length
  el('evalTotal').textContent = 'Evaluation · ' + stats.reduce((total, u) => total + u.calls.length, 0) +
    ' calls · ' + stats.reduce((total, u) => total + u.total_tokens, 0).toLocaleString() + ' tokens'
  el('evalCalls').textContent = JSON.stringify(stats, null, 2)
}

let progress = ''
function updateRun() {
  if (!liveMode) return
  for (const field of el('editor').elements) field.readOnly = !canRun || running
  for (const control of document.querySelectorAll('#liveTools select, #new, #list button, #analyze, #actions button')) {
    control.disabled = running
  }
  el('analyze').textContent = running ? 'Running…' : 'Run inference'
  el('mode').textContent = running ? progress : '5 classifiers · 1 writer · 2 rubrics · 2 judges'
  if (current && !current.result.error) {
    el('draft').readOnly = running || current.state !== 'Editing'
    updateEvaluation()
  }
}

async function post(path, payload, models) {
  const response = await fetch('/api/' + path + '?' + new URLSearchParams(models), {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
  })
  const data = await response.json()
  if (!response.ok && !data.error) data.error = 'Request failed (' + response.status + ')'
  return data
}

async function run(full) {
  if (running || !canRun || !liveMode || !el('editor').reportValidity()) return
  const email = Object.fromEntries(new FormData(el('editor')))
  const model = el('model').value
  const classifier = el('classifier').value
  running = true
  progress = full ? 'Classifying, drafting and creating rubrics…' : 'Creating rubrics…'
  if (full) {
    reset(progress)
    liveItem = null
  } else {
    delete liveItem.liveReview
    liveItem.evaluationStatus = ''
  }
  displayView('analysis')
  updateRun()
  const evaluationUsage = []
  try {
    const [result, generated] = await Promise.all([
      full ? post('triage', email, {classifier, model}) : liveItem.result,
      post('rubrics', email, {model})
    ])
    if (full) liveItem = {result, source:'Live run', text:result.draft_reply}
    liveItem.evaluationUsage = evaluationUsage
    if (generated.usage) evaluationUsage.push(generated.usage)
    if (result.error || generated.error) {
      liveItem.evaluationStatus = generated.error || 'Judging skipped because analysis failed.'
      return
    }
    progress = 'Judging summary and reply…'
    if (liveMode) {
      show(liveItem)
      updateRun()
    }
    const judged = await post('evaluate', {
      email, rubrics:generated.rubrics, summary:result.summary, draft_reply:liveItem.text
    }, {model})
    if (judged.usage) evaluationUsage.push(judged.usage)
    if (judged.error) throw new Error(judged.error)
    liveItem.liveJudge = model
    liveItem.liveReview = judged.review
    liveItem.evaluationStatus = 'Live evaluation complete'
  } catch (error) {
    const message = error.message + '. Please retry.'
    if (liveItem) liveItem.evaluationStatus = message
    else liveItem = {result:{error:message}, source:'Live run'}
  } finally {
    running = false
    if (liveMode) {
      show(liveItem)
      updateRun()
      displayView('analysis')
    }
  }
}
el('analyze').onclick = () => run(true)
el('evaluate').onclick = () => run(false)

const reportPages = ['overview','metrics','cases','judge','docs']
function navigate() {
  const page = location.hash.slice(1).split('/')[0]
  const report = reportPages.includes(page)
  const live = page === 'live'
  const tab = report ? (page === 'docs' ? 'docs' : 'overview') : (live ? 'live' : 'offline')
  for (const link of document.querySelectorAll('.pages a')) {
    if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  document.querySelector('main').hidden = report
  el('report').hidden = !report
  if (report) {
    const frame = el('report')
    if (!frame.src) frame.src = '/results/?embed' + location.hash
    else if (frame.contentWindow.location.hash !== location.hash) {
      frame.contentWindow.location.replace('/results/?embed' + location.hash)
    }
    return
  }
  const changed = liveMode !== live
  liveMode = live
  if (!live) {
    for (const button of document.querySelectorAll('#actions button')) button.disabled = false
  }
  el('liveTools').hidden = el('editor').hidden = !live
  el('liveRun').hidden = !live || !canRun
  el('offlineTools').hidden = el('message').hidden = live
  if (changed) view = 'analysis'
  if (changed || (!selected && !live)) select(live ? sample : offlineSelection, true)
  else if (current && !el('output').hidden) resizeDraft()
}

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== el('report').contentWindow || el('report').hidden) return
  const hash = event.data?.reportHash
  if (typeof hash === 'string' && reportPages.includes(hash.slice(1).split('/')[0])) {
    history.replaceState(null, '', hash)
    navigate()
  }
})
async function start() {
  const cases = await (await fetch('cases.json')).json()
  goldenCases = cases.filter(c => !syntheticIds.has(c.id))
  syntheticCases = cases.filter(c => syntheticIds.has(c.id))
  el('sampleCount').textContent = syntheticCases.length
  const response = await fetch('results.json', {cache:'no-store'})
  saved = response.ok ? await response.json() : {}
  for (const [key, title] of Object.entries(names)) el('filter').add(new Option(title, key))
  el('search').oninput = el('filter').onchange = inbox
  try {
    const response = await fetch('judgments.json', {cache:'no-store'})
    if (!response.ok) throw new Error('Missing evaluation')
    const data = await response.json()
    judgments = data.cases
    savedJudge = data.model
  } catch {
    el('judgeBar').hidden = true
    add(el('review'), 'p', 'Saved judge results unavailable. Reload to retry.')
  }
  const params = new URLSearchParams(location.search)
  if (['summary', 'reply'].includes(params.get('view'))) view = params.get('view')
  const requested = params.get('case')
  offlineSelection = goldenCases.find(c => c.id === requested) || goldenCases[0]
  const requestedSample = syntheticCases.find(c => c.id === requested)
  sample = requestedSample || syntheticCases[0]
  if (requestedSample && !location.hash) history.replaceState(null, '', '#live')
  const models = await fetch('/api/models', {cache:'no-store'})
    .then(r => r.json()).catch(() => ({classifiers:[]}))

  if (models.classifiers.length) {
    for (const id of models.classifiers) el('classifier').add(new Option(id, id))
    for (const id of models.models) el('model').add(new Option(id, id))
    const preferred = 'deepseek-v4-flash'
    if (models.classifiers.includes(preferred)) el('classifier').value = preferred
    el('model').value = el('classifier').value
    canRun = true
    el('modelTools').hidden = false
  }
  window.addEventListener('hashchange', navigate)
  navigate()
  const activeCase = el('list').querySelector('.active')
  if (activeCase) el('list').scrollTop = activeCase.offsetTop - el('list').offsetTop
}
start().catch(() => reset('Cannot load the demo inbox. Please reload.'))
