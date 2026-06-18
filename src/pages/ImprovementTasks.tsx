import { useState } from 'react';
import type { AppState, ImprovementTask } from '../types';
import AIComment from '../components/AIComment';
import { CheckCircle, Clock, AlertCircle, Plus } from 'lucide-react';

interface Props { state: AppState; onUpdate: (update: Partial<AppState>) => void; }

const statusConfig = {
  todo: { label: '未対応', color: 'bg-gray-100 text-gray-600', icon: <AlertCircle size={14} /> },
  inprogress: { label: '対応中', color: 'bg-blue-100 text-blue-700', icon: <Clock size={14} /> },
  done: { label: '完了', color: 'bg-green-100 text-green-700', icon: <CheckCircle size={14} /> },
};

const priorityConfig = {
  1: { label: '最優先', color: 'border-l-red-500', bg: 'bg-red-50' },
  2: { label: '優先', color: 'border-l-yellow-500', bg: 'bg-yellow-50' },
  3: { label: '通常', color: 'border-l-blue-500', bg: 'bg-blue-50' },
};

function getTaskAI(task: ImprovementTask): string {
  if (task.status === 'done' && task.beforeValue && task.afterValue) {
    const diff = task.afterValue - task.beforeValue;
    const improved = diff > 0;
    if (improved) return `改善効果が出ています！${task.metricName}が${task.beforeValue}→${task.afterValue}に改善しました。この改善を継続してください。次は別の課題に取り組みましょう。`;
    return `改善後も数字が変わっていません（${task.metricName}: ${task.beforeValue}→${task.afterValue}）。別の改善アプローチを検討してください。${task.detail}の内容を見直してください。`;
  }
  if (task.status === 'inprogress') return `現在対応中です。改善後${task.checkWeeks}週間で${task.expectedMetric}`;
  return `まだ未対応です。期限（${task.deadline}）までに実行してください。`;
}

export default function ImprovementTasks({ state, onUpdate }: Props) {
  const [filter, setFilter] = useState<'all' | 'todo' | 'inprogress' | 'done'>('all');
  const [editId, setEditId] = useState<string | null>(null);
  const [afterValue, setAfterValue] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newTask, setNewTask] = useState<Partial<ImprovementTask>>({ priority: 2, status: 'todo', checkWeeks: 2 });

  const filtered = state.tasks.filter(t => filter === 'all' || t.status === filter);

  const updateStatus = (id: string, status: ImprovementTask['status']) => {
    onUpdate({ tasks: state.tasks.map(t => t.id === id ? { ...t, status } : t) });
  };

  const saveAfter = (id: string) => {
    const val = parseFloat(afterValue);
    if (isNaN(val)) return;
    onUpdate({ tasks: state.tasks.map(t => t.id === id ? { ...t, afterValue: val, status: 'done' } : t) });
    setEditId(null);
    setAfterValue('');
  };

  const handleAdd = () => {
    const task: ImprovementTask = {
      id: `t${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      priority: newTask.priority || 2,
      channel: newTask.channel || '',
      title: newTask.title || '',
      detail: newTask.detail || '',
      reason: newTask.reason || '',
      expectedMetric: newTask.expectedMetric || '',
      deadline: newTask.deadline || '',
      assignee: newTask.assignee || '',
      status: 'todo',
      metricName: newTask.metricName || '',
      beforeValue: newTask.beforeValue,
      checkWeeks: newTask.checkWeeks || 2,
    };
    onUpdate({ tasks: [...state.tasks, task] });
    setShowAdd(false);
    setNewTask({ priority: 2, status: 'todo', checkWeeks: 2 });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">改善タスク</h1>
          <p className="text-sm text-gray-500">やるべき改善を管理し、改善後の数字変化を記録します</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-700">
          <Plus size={16} /> タスクを追加
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {(['todo', 'inprogress', 'done'] as const).map(s => (
          <button key={s} onClick={() => setFilter(s === filter ? 'all' : s)}
            className={`p-3 rounded-xl border text-center transition-all ${filter === s ? 'border-blue-400 bg-blue-50' : 'bg-white border-gray-200'}`}>
            <div className="text-lg font-bold text-gray-800">{state.tasks.filter(t => t.status === s).length}</div>
            <div className="text-xs text-gray-500">{statusConfig[s].label}</div>
          </button>
        ))}
      </div>

      {/* Tasks */}
      <div className="space-y-4">
        {filtered.length === 0 && (
          <div className="text-center py-12 rounded-xl bg-white border border-gray-200">
            <p className="text-sm text-gray-500 mb-3">
              {state.tasks.length === 0
                ? 'まだ改善タスクが登録されていません。\n「タスクを追加」から改善したい内容を登録してください。'
                : '該当するタスクがありません'}
            </p>
            {state.tasks.length === 0 && (
              <button onClick={() => setShowAdd(true)} className="text-sm bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700">
                タスクを追加する
              </button>
            )}
          </div>
        )}
        {filtered.map(task => {
          const p = priorityConfig[task.priority];
          const s = statusConfig[task.status];
          return (
            <div key={task.id} className={`bg-white rounded-2xl border border-l-4 ${p.color} p-5`}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      task.priority === 1 ? 'bg-red-100 text-red-700' :
                      task.priority === 2 ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                    }`}>{p.label}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{task.channel}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${s.color}`}>
                      {s.icon}{s.label}
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-800">{task.title}</h3>
                </div>
                <div className="text-xs text-gray-400 flex-shrink-0">期限: {task.deadline}</div>
              </div>

              <p className="text-sm text-gray-600 mb-2 bg-gray-50 rounded-lg p-2">{task.detail}</p>

              <div className="text-xs text-gray-500 mb-2">
                <span className="font-medium">なぜやるか：</span>{task.reason}
              </div>
              <div className="text-xs text-gray-500 mb-3">
                <span className="font-medium">確認する数字：</span>{task.expectedMetric}
              </div>

              {/* Before/After */}
              {task.beforeValue !== undefined && (
                <div className="flex items-center gap-3 mb-3 bg-gray-50 rounded-lg p-3">
                  <div className="text-center">
                    <div className="text-xs text-gray-400">改善前</div>
                    <div className="font-bold text-gray-700">{task.beforeValue}{task.metricName?.includes('%') ? '%' : ''}</div>
                  </div>
                  <div className="text-gray-400">→</div>
                  {task.afterValue !== undefined ? (
                    <div className="text-center">
                      <div className="text-xs text-gray-400">改善後</div>
                      <div className={`font-bold ${task.afterValue > task.beforeValue ? 'text-green-600' : 'text-red-600'}`}>
                        {task.afterValue}{task.metricName?.includes('%') ? '%' : ''}
                        {task.afterValue > task.beforeValue ? ' ▲改善' : ' ▼悪化'}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-xs text-gray-400">改善後（{task.checkWeeks}週後記入）</div>
                      {editId === task.id ? (
                        <div className="flex items-center gap-1">
                          <input type="number" value={afterValue} onChange={e => setAfterValue(e.target.value)}
                            className="w-20 border rounded px-2 py-1 text-sm" placeholder="数値入力" />
                          <button onClick={() => saveAfter(task.id)} className="bg-green-500 text-white text-xs px-2 py-1 rounded">保存</button>
                        </div>
                      ) : (
                        <button onClick={() => setEditId(task.id)} className="text-blue-600 text-xs underline">数値を入力</button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <AIComment text={getTaskAI(task)} type={task.status === 'done' && task.afterValue && task.afterValue > (task.beforeValue || 0) ? 'success' : 'info'} />

              {/* Actions */}
              <div className="flex gap-2 mt-3">
                {task.status === 'todo' && (
                  <button onClick={() => updateStatus(task.id, 'inprogress')}
                    className="text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-200">対応開始</button>
                )}
                {task.status === 'inprogress' && (
                  <button onClick={() => updateStatus(task.id, 'done')}
                    className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-200">完了にする</button>
                )}
                {task.status === 'done' && (
                  <button onClick={() => updateStatus(task.id, 'inprogress')}
                    className="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-200">再開する</button>
                )}
                <span className="text-xs text-gray-400 ml-auto">担当: {task.assignee || '未設定'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md space-y-3 my-4">
            <h3 className="font-bold text-gray-800">タスクを追加</h3>
            {[
              { key: 'title', label: 'タスク名', type: 'text' },
              { key: 'channel', label: '媒体', type: 'text', placeholder: 'ホームページ / LINE / YouTube...' },
              { key: 'detail', label: '具体的な内容', type: 'text' },
              { key: 'reason', label: 'やる理由（数字）', type: 'text' },
              { key: 'expectedMetric', label: '確認する数字', type: 'text' },
              { key: 'deadline', label: '期限', type: 'date' },
              { key: 'assignee', label: '担当者', type: 'text' },
              { key: 'metricName', label: '指標名（例: LINEクリック率）', type: 'text' },
              { key: 'beforeValue', label: '改善前の数値', type: 'number' },
              { key: 'checkWeeks', label: '何週間後に確認するか', type: 'number' },
            ].map(f => (
              <div key={f.key}>
                <label className="text-xs text-gray-500">{f.label}</label>
                <input type={f.type} placeholder={(f as any).placeholder || ''} value={(newTask as any)[f.key] || ''}
                  onChange={e => setNewTask(prev => ({ ...prev, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
            <div>
              <label className="text-xs text-gray-500">優先度</label>
              <div className="flex gap-2 mt-1">
                {[1, 2, 3].map(p => (
                  <button key={p} onClick={() => setNewTask(prev => ({ ...prev, priority: p as 1|2|3 }))}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-semibold border-2 ${newTask.priority === p ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500'}`}>
                    {p === 1 ? '最優先' : p === 2 ? '優先' : '通常'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 border border-gray-200 rounded-xl py-2 text-sm">キャンセル</button>
              <button onClick={handleAdd} className="flex-1 bg-blue-600 text-white rounded-xl py-2 text-sm font-semibold">追加する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
