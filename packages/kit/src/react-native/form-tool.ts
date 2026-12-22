import { permitted, type ToolResult } from './webmcp';

interface AgentSubmit extends SubmitEvent {
  agentInvoked?: boolean;
  respondWith?: (result: Promise<ToolResult>) => void;
}

export function stageField(view: Window, id: string, label: string, maxLength: number, call: (input: object) => Promise<ToolResult>) {
  const { document: doc, origin } = view;
  const context = (doc as Document & { modelContext?: { registerTool?: unknown } }).modelContext;
  const manager = (view as Window & { toolManager?: { registerTool?: unknown } }).toolManager;
  if (!permitted(view, origin) || typeof context?.registerTool !== 'function' || typeof manager?.registerTool === 'function') return;
  if (typeof SubmitEvent === 'undefined' || !('agentInvoked' in SubmitEvent.prototype) || !('respondWith' in SubmitEvent.prototype)) return;
  const form = doc.createElement('form');
  const proposal = doc.createElement('input');
  proposal.name = 'value';
  proposal.maxLength = maxLength;
  proposal.autocomplete = 'off';
  proposal.setAttribute('toolparamdescription', `Proposed text for ${label}. Never enter confidential data.`);
  form.hidden = true;
  form.dataset.agentHidden = '';
  form.autocomplete = 'off';
  form.setAttribute('method', 'dialog');
  form.setAttribute('toolname', `${id}_propose`);
  form.setAttribute('tooldescription', `Request an edit to ${label}. A person must review it before it takes effect.`);
  form.setAttribute('toolautosubmit', '');
  form.append(proposal);
  const submit = (submission: AgentSubmit) => {
    submission.preventDefault();
    const value = proposal.value;
    proposal.value = '';
    if (form.isConnected && submission.agentInvoked && submission.isTrusted && permitted(view, origin))
      submission.respondWith?.(call({ value }));
  };
  form.addEventListener('submit', submit);
  doc.body.append(form);
  return () => {
    form.removeEventListener('submit', submit);
    form.removeAttribute('toolname');
    proposal.value = '';
    form.remove();
  };
}
