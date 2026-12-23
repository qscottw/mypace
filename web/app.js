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
const groups = {must_address:'Must address', must_include:'Must include', must_not_include:'Must not include'}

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
let cases, saved, selected, current, revision = 0

function add(parent, tag, text) {
  const child = document.createElement(tag)
  child.textContent = text
  parent.append(child)
  return child
}

function inbox() {
  const q = el('search').value.trim().toLowerCase()
  const label = el('filter').value
  const rows = cases.filter(c => [c.id, c.subject, c.text, c.sender].join(' ').toLowerCase().includes(q)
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
  revision++
  el('output').hidden = el('usage').hidden = true
  el('notice').textContent = message
  el('status').textContent = el('mode').textContent = ''
  el('analyze').disabled = false
  el('analyze').textContent = 'Analyze email'
}

function select(c) {
  selected = c
  inbox()
  reset('Run analysis to see the classification, summary and draft.')
  el('number').textContent = c?.id || 'NEW EMAIL'
  el('message').hidden = !c
  el('editor').hidden = !!c
  el('edit').hidden = !c
  el('edit').textContent = 'Edit email'
  el('reference').textContent = ''
  for (const field of fields) el('editor').elements[field].value = c?.[field] ?? ''
  if (!c) el('editor').elements.receiver.value = 'support@mypace.example'
  document.querySelector('article').scrollTop = el('review').scrollTop = 0
  if (!c) return displayView('analysis')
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
  if (r.error) return
  el('output').hidden = false
  el('status').textContent = item.source
  el('mode').textContent = r.usage.calls[0].model
  el('analyze').textContent = 'Run live analysis'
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

el('edit').onclick = () => {
  if (!el('editor').hidden) return select(selected)
  reset('Analyze the edited email to update the results.')
  el('editor').hidden = false
  el('message').hidden = true
  el('reference').textContent = ''
  el('edit').textContent = 'Cancel'
  displayView('analysis')
}
el('editor').oninput = () => reset('Analyze the edited email to update the results.')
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
  const running = current?.evaluating
  el('evaluate').disabled = running || !el('draft').value.trim()
  el('evaluate').hidden = current?.state === 'Discarded'
  el('evaluate').textContent = running ? 'Evaluating…' : 'Evaluate live'
  el('evalStatus').textContent = current?.evaluationStatus || '4 calls · 2 rubrics, then 2 judges'
  const stats = current?.evaluationUsage || []
  el('evalUsage').hidden = !stats.length
  el('evalTotal').textContent = 'Evaluation · ' + stats.reduce((total, u) => total + u.calls.length, 0) +
    ' calls · ' + stats.reduce((total, u) => total + u.total_tokens, 0).toLocaleString() + ' tokens'
  el('evalCalls').textContent = JSON.stringify(stats, null, 2)
}

async function evaluationStep(path, payload, item) {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)
  })
  const data = await response.json()
  if (data.usage) item.evaluationUsage.push(data.usage)
  if (!response.ok) throw new Error(data.error || 'Evaluation failed')
  return data
}

el('evaluate').onclick = async () => {
  const item = current
  const request = revision
  const email = Object.fromEntries(new FormData(el('editor')))
  const draft = el('draft').value
  item.evaluating = true
  delete item.liveReview
  displayView('analysis')
  item.evaluationUsage = []
  item.evaluationStatus = 'Creating separate rubrics from the email…'
  updateEvaluation()
  try {
    const {rubrics} = await evaluationStep('rubrics', email, item)
    if (revision !== request || current !== item || item.text !== draft || item.state === 'Discarded') {
      item.evaluationStatus = 'Evaluation stopped before judging. Run again to score the current draft.'
      return
    }
    item.evaluationStatus = 'Checking summary and reply independently…'
    updateEvaluation()
    const data = await evaluationStep('evaluate', {
      email, rubrics, summary: item.result.summary, draft_reply: draft
    }, item)
    if (item.text !== draft || item.state === 'Discarded') {
      item.evaluationStatus = 'Draft changed. Run again to score this version.'
      return
    }
    item.liveJudge = data.usage.calls[0].model
    item.liveReview = data.review
    item.evaluationStatus = 'Live evaluation complete'
  } catch (error) {
    item.evaluationStatus = error.message + '. Please retry.'
  } finally {
    item.evaluating = false
    if (current === item && !el('output').hidden) {
      updateEvaluation()
      displayView(view)
    }
  }
}

el('analyze').onclick = async () => {
  if (!el('editor').reportValidity()) return
  const email = Object.fromEntries(new FormData(el('editor')))
  reset('Analyzing five intents and preparing a reply…')
  displayView('analysis')
  const request = revision
  el('analyze').disabled = true
  try {
    const response = await fetch('/api/triage', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(email)})
    const result = await response.json()
    if (request === revision) {
      show({result, source:'Live run'})
      displayView(view)
    }
  } catch {
    if (request === revision) el('notice').textContent = 'Unable to load analysis. Please retry.'
  } finally {
    if (request === revision) el('analyze').disabled = false
  }
}

async function start() {
  cases = await (await fetch('cases.json')).json()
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
  select(cases.find(c => c.id === params.get('case')) || cases[0])
  const activeCase = el('list').querySelector('.active')
  if (activeCase) el('list').scrollTop = activeCase.offsetTop - el('list').offsetTop
}
start().catch(() => reset('Cannot load the demo inbox. Please reload.'))
