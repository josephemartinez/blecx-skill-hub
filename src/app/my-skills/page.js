'use client';

import { useState, useEffect } from 'react';

export default function MySkillsPage() {
  const [data, setData] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCatName, setNewCatName] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [expanded, setExpanded] = useState({});
  const [moveTarget, setMoveTarget] = useState(null);

  async function loadData() {
    setLoading(true);
    const [skillsRes, catsRes] = await Promise.all([fetch('/api/skills/list'), fetch('/api/categories')]);
    const skillsData = await skillsRes.json();
    const catsData = await catsRes.json();
    setData(skillsData);
    setCategories(catsData.categories || []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function createCategory() {
    if (!newCatName.trim() || !/^[a-z0-9-]+$/.test(newCatName)) return;
    setActionLoading('create');
    await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newCatName.trim() }) });
    setNewCatName(''); setShowNewCat(false); await loadData(); setActionLoading('');
  }

  async function deleteCategory(name) {
    setActionLoading(`delete-${name}`);
    const res = await fetch(`/api/categories/${name}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.error === 'has_skills') alert(`No se puede eliminar "${name}": tiene ${result.count} skills. Movalas primero.`);
    await loadData(); setActionLoading('');
  }

  async function renameCategory(oldName) {
    const newName = prompt(`Nuevo nombre para "${oldName}":`);
    if (!newName || !/^[a-z0-9-]+$/.test(newName)) return;
    setActionLoading(`rename-${oldName}`);
    await fetch(`/api/categories/${oldName}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ newName }) });
    await loadData(); setActionLoading('');
  }

  async function moveSkill(skillFile, fromCat, toCat) {
    setActionLoading(`move-${skillFile}`);
    await fetch(`/api/skills/${encodeURIComponent(skillFile)}/move`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: fromCat, to: toCat }) });
    setMoveTarget(null); await loadData(); setActionLoading('');
  }

  if (loading) return <div className="text-gray-500">Cargando skills...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Mis Skills</h1>
        <button onClick={() => setShowNewCat(!showNewCat)}
          className="px-4 py-2 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-500 transition-colors">+ Nueva categoria</button>
      </div>

      {showNewCat && (
        <div className="flex gap-2 mb-4">
          <input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="nombre-categoria"
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <button onClick={createCategory} disabled={actionLoading === 'create'}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-500 disabled:opacity-50">Crear</button>
        </div>
      )}

      {moveTarget && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4">
            <h3 className="font-semibold mb-3">Mover &quot;{moveTarget.skillFile}&quot;</h3>
            <p className="text-sm text-gray-400 mb-4">De: {moveTarget.fromCategory}</p>
            <div className="space-y-2">
              {categories.filter(c => c !== moveTarget.fromCategory).map(cat => (
                <button key={cat} onClick={() => moveSkill(moveTarget.skillFile, moveTarget.fromCategory, cat)}
                  className="w-full text-left px-3 py-2 bg-gray-700 rounded-lg text-sm hover:bg-gray-600 transition-colors">{cat}</button>
              ))}
            </div>
            <button onClick={() => setMoveTarget(null)} className="mt-4 text-sm text-gray-400 hover:text-gray-200">Cancelar</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {categories.map(cat => {
          const skills = data[cat] || [];
          const isExpanded = expanded[cat];
          return (
            <div key={cat} className="border border-gray-800 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-gray-900 cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => setExpanded(e => ({ ...e, [cat]: !e[cat] }))}>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">{isExpanded ? '▼' : '▶'}</span>
                  <span className="font-medium text-sm">{cat}</span>
                  <span className="text-xs text-gray-500">{skills.length} skills</span>
                </div>
                <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                  <button onClick={() => renameCategory(cat)} className="px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors">Renombrar</button>
                  <button onClick={() => deleteCategory(cat)} className="px-2 py-1 text-xs text-red-400 hover:text-red-300 hover:bg-gray-700 rounded transition-colors">Eliminar</button>
                </div>
              </div>
              {isExpanded && (
                <div className="divide-y divide-gray-800">
                  {skills.length === 0 && <div className="px-4 py-3 text-sm text-gray-500">Sin skills</div>}
                  {skills.map(skill => (
                    <div key={skill.path} className="px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium">{skill.name}</div>
                        <div className="text-xs text-gray-500">{skill.description?.substring(0, 80)}</div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setMoveTarget({ skillFile: skill.fileName, fromCategory: cat })}
                          className="px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors">Mover</button>
                        <a href={`https://github.com/josephemartinez/claude-skills/blob/main/${skill.path}`}
                          target="_blank" rel="noopener noreferrer"
                          className="px-2 py-1 text-xs text-cyan-400 hover:text-cyan-300 hover:bg-gray-700 rounded transition-colors">GitHub</a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
