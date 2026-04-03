'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function ImportWizardInner() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [url, setUrl] = useState(searchParams.get('url') || '');
  const [analysis, setAnalysis] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ category: '', fileName: '', triggers: '', personalNotes: '', scope: 'global' });
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newCat, setNewCat] = useState('');

  useEffect(() => { fetch('/api/categories').then(r => r.json()).then(d => setCategories(d.categories || [])); }, []);
  useEffect(() => { if (searchParams.get('url') && !analysis) handleAnalyze(); }, []);

  async function handleAnalyze() {
    if (!url.trim()) return;
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/skills/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setAnalysis(data);
      setForm(f => ({ ...f, fileName: data.name || '', triggers: (data.triggers || []).join('\n') }));
      setStep(2);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  function buildPreview() {
    const lines = ['---', `name: ${form.fileName}`, `category: ${form.category}`, `scope: ${form.scope}`, `source: ${url}`, `added: ${new Date().toISOString().split('T')[0]}`, '---', '', `# ${analysis?.displayName || form.fileName}`, '', '## Descripcion', analysis?.description || '', '', '## Cuando usarla'];
    form.triggers.split('\n').filter(l => l.trim()).forEach(t => lines.push(`- ${t}`));
    lines.push('', '## Instrucciones', analysis?.instructions || analysis?.body || '', '');
    if (form.personalNotes.trim()) lines.push('## Notas personales', form.personalNotes, '');
    lines.push('## Fuente original', url, '');
    return lines.join('\n');
  }

  async function handleImport() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/skills/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.fileName, displayName: analysis?.displayName || form.fileName,
          description: analysis?.description || '', category: form.category, scope: form.scope,
          sourceUrl: url, triggers: form.triggers.split('\n').filter(l => l.trim()),
          instructions: analysis?.instructions || analysis?.body || '', personalNotes: form.personalNotes
        })
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setResult(data); setStep(5);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-bold mb-6">Importar Skill</h1>
      <div className="flex gap-2 mb-8">
        {[1,2,3,4,5].map(s => (<div key={s} className={`h-1 flex-1 rounded ${s <= step ? 'bg-cyan-500' : 'bg-gray-700'}`} />))}
      </div>
      {error && <div className="bg-red-900/50 border border-red-700 text-red-200 rounded-lg p-3 mb-4 text-sm">{error}</div>}

      {step === 1 && (
        <div>
          <label className="block text-sm text-gray-400 mb-2">URL del repo o archivo de la skill</label>
          <div className="flex gap-2">
            <input type="text" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://github.com/user/repo/blob/main/skills/algo.md"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500" />
            <button onClick={handleAnalyze} disabled={loading || !url.trim()}
              className="px-6 py-3 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-500 disabled:opacity-50 transition-colors">
              {loading ? 'Analizando...' : 'Analizar'}
            </button>
          </div>
        </div>
      )}

      {step === 2 && analysis && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Analisis</h2>
          <div className="bg-gray-800 rounded-lg p-4 space-y-3 text-sm">
            <div><span className="text-gray-400">Nombre:</span> <span className="text-white">{analysis.displayName}</span></div>
            <div><span className="text-gray-400">Descripcion:</span> <span className="text-gray-300">{analysis.description}</span></div>
            <div><span className="text-gray-400">Triggers:</span> <span className="text-gray-300">{analysis.triggers?.length || 0} detectados</span></div>
          </div>
          <button onClick={() => setStep(3)} className="mt-4 px-6 py-2 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-500 transition-colors">Siguiente</button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Adaptacion</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Categoria</label>
            <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
              <option value="">Seleccionar...</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
              <option value="__new__">+ Nueva categoria</option>
            </select>
            {form.category === '__new__' && (
              <div className="flex gap-2 mt-2">
                <input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="nombre-categoria"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
                <button onClick={() => setForm(f => ({...f, category: newCat}))}
                  className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm hover:bg-gray-600">OK</button>
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Nombre del archivo (sin .md)</label>
            <input value={form.fileName} onChange={e => setForm(f => ({...f, fileName: e.target.value}))}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Triggers (uno por linea)</label>
            <textarea value={form.triggers} onChange={e => setForm(f => ({...f, triggers: e.target.value}))} rows={4}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Notas personales</label>
            <textarea value={form.personalNotes} onChange={e => setForm(f => ({...f, personalNotes: e.target.value}))} rows={2}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Scope</label>
            <div className="flex gap-4">
              {['global', 'project-only'].map(s => (
                <label key={s} className="flex items-center gap-2 text-sm text-gray-300">
                  <input type="radio" name="scope" value={s} checked={form.scope === s} onChange={() => setForm(f => ({...f, scope: s}))} />
                  {s === 'global' ? 'Global' : 'Solo proyectos'}
                </label>
              ))}
            </div>
          </div>
          <button onClick={() => { setPreview(buildPreview()); setStep(4); }}
            disabled={!form.category || form.category === '__new__' || !form.fileName}
            className="px-6 py-2 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-500 disabled:opacity-50 transition-colors">Preview</button>
        </div>
      )}

      {step === 4 && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Preview</h2>
          <div className="bg-gray-800 rounded-lg p-4 text-sm overflow-auto max-h-96">
            <pre className="whitespace-pre-wrap text-gray-300">{preview}</pre>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => setStep(3)} className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm hover:bg-gray-600 transition-colors">Editar</button>
            <button onClick={handleImport} disabled={loading}
              className="px-6 py-2 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-500 disabled:opacity-50 transition-colors">
              {loading ? 'Importando...' : 'Importar'}
            </button>
          </div>
        </div>
      )}

      {step === 5 && result && (
        <div className="text-center py-10">
          <div className="text-4xl mb-4">✓</div>
          <h2 className="text-xl font-bold text-green-400 mb-2">Skill importada</h2>
          <p className="text-gray-400 text-sm mb-4">{result.filePath}</p>
          <a href={result.url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline text-sm">Ver en GitHub</a>
        </div>
      )}
    </div>
  );
}

export default function ImportPage() {
  return (
    <Suspense fallback={<div className="text-gray-500">Cargando...</div>}>
      <ImportWizardInner />
    </Suspense>
  );
}
