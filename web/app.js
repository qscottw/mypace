const el = id => document.getElementById(id)
const names = {
  POLICY_QUERY: 'Policy query', PREMIUM_BILLING: 'Premium billing',
  ADDRESS_CHANGE: 'Address change', CLAIM: 'Claim', COMPLAINT: 'Complaint', OTHER: 'Other'
}
const fields = ['subject', 'sender', 'receiver', 'text']
const labels = items => items.length ? items.map(k => names[k]) : ['Other']
const percent = p => p == null ? '—' : (p * 100).toFixed(2) + '%'
const reviews = new Map()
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
  if (!c) return
  el('title').textContent = c.subject
  el('from').textContent = c.sender
  el('to').textContent = c.receiver
  el('body').textContent = c.text
  el('reference').textContent = 'Original classification · ' + labels(c.label).join(' · ') + ' | Priority · ' + c.priority
  if (reviews.has(c.id)) show(reviews.get(c.id))
  else if (saved[c.id]) show({result: saved[c.id], source:'Saved run'})
}

function draft(state) {
  current.state = state
  current.text = el('draft').value
  el('state').textContent = state
  el('draft').readOnly = state !== 'Editing'
  el('revise').textContent = state === 'Editing' ? 'Save edit' : 'Edit'
  el('actions').hidden = ['Accepted', 'Discarded', 'No reply recommended'].includes(state)
  el('draft').hidden = state === 'Discarded'
  el('draft').style.height = 'auto'
  el('draft').style.height = el('draft').scrollHeight + 6 + 'px'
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
}
el('editor').oninput = () => reset('Analyze the edited email to update the results.')
el('new').onclick = () => select(null)
el('accept').onclick = () => { if (el('draft').value.trim()) draft('Accepted') }
el('discard').onclick = () => draft('Discarded')
el('revise').onclick = () => {
  draft(el('draft').readOnly ? 'Editing' : 'Pending review')
  el('draft').focus()
}
el('draft').oninput = () => { current.text = el('draft').value }
el('analyze').onclick = async () => {
  if (!el('editor').reportValidity()) return
  const email = Object.fromEntries(new FormData(el('editor')))
  reset('Analyzing five intents and preparing a reply…')
  const request = revision
  el('analyze').disabled = true
  try {
    const response = await fetch('/api/triage', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(email)})
    const result = await response.json()
    if (request === revision) show({result, source:'Live run'})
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
  select(cases[0])
}
start().catch(() => reset('Cannot load the demo inbox. Please reload.'))
