"use client";
import { useState } from 'react';
import { checkNames, parseWorkflowCheck, type WorkflowCheck } from '@/lib/workbench/workflow-checks';
import { Button } from './ui/Button';
import ui from './ui/ui.module.css';
const examples = {
  'json-required': { check: 'json-required', paths: ['/email'], scope: 'root' },
  'json-schema': { check: 'json-schema', schema: { type: 'object', required: ['id'], properties: { id: { type: 'string', minLength: 1 } } } },
  'csv-unique': { check: 'csv-unique', columns: ['id'] },
  'csv-rows': { check: 'csv-rows', min: 1, max: 10000 },
  nonempty: { check: 'nonempty' },
} satisfies Record<WorkflowCheck['check'], WorkflowCheck>;
export default function WorkflowCheckEditor({ step, format, label, onApply, disabled = false }: { step?: WorkflowCheck; format: string; label: string; onApply: (check: WorkflowCheck) => void; disabled?: boolean }) {
  const allowed = (Object.keys(checkNames) as WorkflowCheck['check'][]).filter(kind => kind === 'nonempty' || (kind.startsWith('json-') && ['json', 'json-array'].includes(format)) || (kind.startsWith('csv-') && format === 'csv') || kind === step?.check);
  const [kind, setKind] = useState<WorkflowCheck['check']>(step?.check ?? allowed[0]);
  const [paths, setPaths] = useState(step?.check === 'json-required' ? step.paths.join('\n') : '/email');
  const [scope, setScope] = useState(step?.check === 'json-required' ? step.scope : 'root');
  const [columns, setColumns] = useState(step?.check === 'csv-unique' ? step.columns.join('\n') : 'id');
  const [minimum, setMinimum] = useState(step?.check === 'csv-rows' ? String(step.min) : '1');
  const [maximum, setMaximum] = useState(step?.check === 'csv-rows' ? String(step.max) : '10000');
  const [schema, setSchema] = useState(JSON.stringify(step?.check === 'json-schema' ? step.schema : examples['json-schema'].schema, null, 2));
  const [error, setError] = useState('');
  function apply() {
    try {
      const draft = kind === 'json-required' ? { check: kind, paths: paths.split(/\r?\n/), scope }
        : kind === 'json-schema' ? { check: kind, schema: JSON.parse(schema) }
        : kind === 'csv-unique' ? { check: kind, columns: columns.split(/\r?\n/) }
        : kind === 'csv-rows' ? { check: kind, min: minimum.trim() ? Number(minimum) : NaN, max: maximum.trim() ? Number(maximum) : NaN }
        : { check: kind };
      const check = parseWorkflowCheck(draft); onApply(check); setError('');
    } catch (cause) { setError(cause instanceof SyntaxError ? 'Enter a valid schema JSON object or boolean.' : cause instanceof Error ? cause.message : 'Invalid check.'); }
  }
  return <fieldset className="workflow-check-editor" disabled={disabled}>
    <legend>{label}</legend>
    <p className={ui.hint}>Changes take effect when applied. Passing checks preserve the exact input for the next step. Failure stops this file. Field names and schema constraints are shared with the recipe; keep source data out of these instructions.</p>
    <label className={ui.field}>Check type<select className={ui.control} value={kind} onChange={event => { setKind(event.target.value as WorkflowCheck['check']); setError(''); }}>{allowed.map(value => <option key={value} value={value}>{checkNames[value]}</option>)}</select></label>
    {kind === 'json-required' && <><label className={ui.field}>Required JSON pointers (one per line)<textarea className={ui.codeArea} rows={3} maxLength={10050} value={paths} onChange={event => setPaths(event.target.value)} /></label><p className={ui.hint}>Example: /customer/email. Use ~1 for a slash and ~0 for a tilde in a key. Paths test presence; null, false, zero and empty strings count as present.</p><label className={ui.field}>JSON check scope<select className={ui.control} value={scope} onChange={event => setScope(event.target.value as 'root' | 'each-item')}><option value="root">Document root</option><option value="each-item">Every item in a nonempty top-level array</option></select></label></>}
    {kind === 'json-schema' && <><label className={ui.field}>Declared JSON schema<textarea className={ui.codeArea} rows={8} maxLength={16000} spellCheck={false} value={schema} onChange={event => setSchema(event.target.value)} /></label><p className={ui.hint}>Supported subset: type, properties, required, items, additionalProperties (boolean), minItems/maxItems, minLength/maxLength, minimum/maximum. Boolean schemas are allowed. Unknown keywords, references, patterns, enums and sample values are rejected.</p></>}
    {kind === 'csv-unique' && <><label className={ui.field}>CSV key columns (one exact header per line)<textarea className={ui.codeArea} rows={3} maxLength={10050} value={columns} onChange={event => setColumns(event.target.value)} /></label><p className={ui.hint}>Multiple columns form one composite key. Comparison includes case, whitespace and empty cells. Duplicate errors identify data-row numbers, excluding the header.</p></>}
    {kind === 'csv-rows' && <div className="actions"><label>Minimum data rows<input className={ui.control} type="number" min={0} max={50000} step={1} value={minimum} onChange={event => setMinimum(event.target.value)} /></label><label>Maximum data rows<input className={ui.control} type="number" min={0} max={50000} step={1} value={maximum} onChange={event => setMaximum(event.target.value)} /></label><p className={ui.hint}>Inclusive range; the header is excluded. A header-only table has zero data rows.</p></div>}
    {kind === 'nonempty' && <p className={ui.hint}>Reject empty or whitespace-only text. JSON null, empty JSON containers and a CSV header still contain text; use JSON/schema/CSV checks for structural requirements.</p>}
    {error && <p role="alert">{error}</p>}
    <Button variant="primary" onClick={apply}>{step ? 'Apply check changes' : 'Add check'}</Button>
  </fieldset>;
}
