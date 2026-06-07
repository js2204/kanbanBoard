
import './App.css'

import { useState, useRef, useEffect, useCallback } from "react";

const COLUMNS = [
  { id: "todo", label: "Todo", color: "#6366f1", light: "#eef2ff" },
  { id: "inprogress", label: "In Progress", color: "#f59e0b", light: "#fffbeb" },
  { id: "review", label: "Review", color: "#8b5cf6", light: "#f5f3ff" },
  { id: "done", label: "Completed", color: "#10b981", light: "#ecfdf5" },
];

const PRIORITIES = ["low", "medium", "high"];
const PRIORITY_COLORS = { low: "#10b981", medium: "#f59e0b", high: "#ef4444" };
const PRIORITY_BG = { low: "#ecfdf5", medium: "#fffbeb", high: "#fef2f2" };

const genId = () => Math.random().toString(36).slice(2, 10);

const INITIAL_TASKS = [
  { id: genId(), title: "Design system audit", desc: "Review all UI components for consistency", col: "todo", priority: "high", created: Date.now() - 86400000 * 3 },
  { id: genId(), title: "API integration", desc: "Connect frontend to the new REST endpoints", col: "inprogress", priority: "high", created: Date.now() - 86400000 * 2 },
  { id: genId(), title: "Write unit tests", desc: "Cover all utility functions with Jest", col: "inprogress", priority: "medium", created: Date.now() - 86400000 },
  { id: genId(), title: "Update README", desc: "Document setup steps and environment variables", col: "review", priority: "low", created: Date.now() - 86400000 * 5 },
  { id: genId(), title: "Deploy to staging", desc: "Spin up staging environment and run smoke tests", col: "done", priority: "medium", created: Date.now() - 86400000 * 7 },
];

function timeAgo(ts) {
  const d = (Date.now() - ts) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

export default function KanbanBoard() {
  const [tasks, setTasks] = useState(() => {
    try {
      const stored = localStorage.getItem("kanban_tasks");
      return stored ? JSON.parse(stored) : INITIAL_TASKS;
    } catch { return INITIAL_TASKS; }
  });

  const [modal, setModal] = useState(null);
  const [newTaskCol, setNewTaskCol] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [editTask, setEditTask] = useState(null);

  const dragItem = useRef(null);
  const dragOverCol = useRef(null);
  const dragOverTask = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [dragOverColId, setDragOverColId] = useState(null);

  useEffect(() => {
    try { localStorage.setItem("kanban_tasks", JSON.stringify(tasks)); } catch {}
  }, [tasks]);

  const addTask = (col) => {
    if (!newTitle.trim()) return;
    const task = { id: genId(), title: newTitle.trim(), desc: newDesc.trim(), col, priority: newPriority, created: Date.now() };
    setTasks(t => [...t, task]);
    setNewTitle(""); setNewDesc(""); setNewPriority("medium"); setNewTaskCol(null);
  };

  const deleteTask = (id) => {
    setTasks(t => t.filter(x => x.id !== id));
    if (modal?.id === id) setModal(null);
  };

  const saveEdit = () => {
    setTasks(t => t.map(x => x.id === editTask.id ? { ...editTask } : x));
    setModal(editTask); setEditTask(null);
  };

  const onDragStart = useCallback((e, task) => {
    dragItem.current = task;
    setDragging(task.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  }, []);

  const onDragEnd = useCallback(() => {
    setDragging(null);
    setDragOverColId(null);
    dragItem.current = null;
    dragOverCol.current = null;
    dragOverTask.current = null;
  }, []);

  const onDragOverCol = useCallback((e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    dragOverCol.current = colId;
    setDragOverColId(colId);
  }, []);

  const onDropCol = useCallback((e, colId) => {
    e.preventDefault();
    if (!dragItem.current) return;
    const srcId = dragItem.current.id;
    const overTask = dragOverTask.current;

    setTasks(prev => {
      const without = prev.filter(t => t.id !== srcId);
      const moved = { ...dragItem.current, col: colId };
      if (overTask && overTask !== srcId) {
        const idx = without.findIndex(t => t.id === overTask);
        if (idx >= 0) {
          const result = [...without];
          result.splice(idx, 0, moved);
          return result;
        }
      }
      const colTasks = without.filter(t => t.col === colId);
      const otherTasks = without.filter(t => t.col !== colId);
      return [...otherTasks, ...colTasks, moved];
    });

    setDragging(null);
    setDragOverColId(null);
    dragItem.current = null;
    dragOverTask.current = null;
  }, []);

  const onDragOverTask = useCallback((taskId) => {
    dragOverTask.current = taskId;
  }, []);

  const colTasks = (colId) => tasks.filter(t => t.col === colId);

  return (
    <div style={{ minHeight: "100vh", background: "#0f0f13", fontFamily: "'DM Sans', system-ui, sans-serif", padding: "0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .task-card {
          background: #1a1a22;
          border: 1px solid #2a2a35;
          border-radius: 12px;
          padding: 14px 16px;
          cursor: grab;
          transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s, opacity 0.15s;
          user-select: none;
          position: relative;
        }
        .task-card:hover { border-color: #3a3a50; transform: translateY(-1px); box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
        .task-card.is-dragging { opacity: 0.35; transform: rotate(-1deg); }
        .task-card.drag-over { border-color: #6366f1; box-shadow: 0 0 0 2px rgba(99,102,241,0.3); }
        .col-drop-zone { transition: background 0.2s; }
        .col-drop-zone.drag-over { background: rgba(99,102,241,0.05); }
        .add-btn {
          width: 100%; background: transparent; border: 1px dashed #2a2a35;
          border-radius: 10px; padding: 10px; color: #555; cursor: pointer;
          font-family: inherit; font-size: 13px; transition: all 0.15s;
          display: flex; align-items: center; gap: 6px; justify-content: center;
        }
        .add-btn:hover { border-color: #6366f1; color: #6366f1; background: rgba(99,102,241,0.06); }
        .del-btn {
          background: none; border: none; cursor: pointer; color: #444; padding: 4px;
          border-radius: 6px; transition: all 0.15s; display: flex; align-items: center;
        }
        .del-btn:hover { color: #ef4444; background: rgba(239,68,68,0.12); }
        .modal-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 100;
          display: flex; align-items: center; justify-content: center; padding: 20px;
          backdrop-filter: blur(4px); animation: fadeIn 0.2s ease;
        }
        .modal-box {
          background: #1a1a22; border: 1px solid #2a2a35; border-radius: 20px;
          width: 100%; max-width: 520px; padding: 32px; position: relative;
          animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          max-height: 90vh; overflow-y: auto;
        }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: translateY(0) } }
        .field-input {
          width: 100%; background: #111118; border: 1px solid #2a2a35; border-radius: 10px;
          padding: 10px 14px; color: #e8e8f0; font-family: inherit; font-size: 14px;
          transition: border-color 0.15s; outline: none;
        }
        .field-input:focus { border-color: #6366f1; }
        .field-input::placeholder { color: #444; }
        .pri-btn {
          flex: 1; padding: 7px 4px; border-radius: 8px; border: 1px solid transparent;
          font-family: inherit; font-size: 12px; font-weight: 500; cursor: pointer;
          transition: all 0.15s; text-transform: capitalize;
        }
        .save-btn {
          background: #6366f1; color: #fff; border: none; border-radius: 10px;
          padding: 11px 20px; font-family: inherit; font-size: 14px; font-weight: 500;
          cursor: pointer; transition: background 0.15s; flex: 1;
        }
        .save-btn:hover { background: #4f46e5; }
        .cancel-btn {
          background: #1a1a22; color: #888; border: 1px solid #2a2a35; border-radius: 10px;
          padding: 11px 20px; font-family: inherit; font-size: 14px; cursor: pointer;
          transition: all 0.15s;
        }
        .cancel-btn:hover { color: #ccc; border-color: #3a3a50; }
        .move-sel {
          background: #111118; border: 1px solid #2a2a35; border-radius: 8px;
          padding: 7px 10px; color: #e8e8f0; font-family: inherit; font-size: 13px;
          cursor: pointer; outline: none; width: 100%;
        }
        .col-header-dot {
          width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
        }
        .col-count {
          background: #1a1a22; color: #888; border-radius: 6px;
          padding: 2px 8px; font-size: 12px; font-weight: 500;
        }
      `}</style>

      {/* Header */}
      <div style={{ padding: "28px 32px 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "26px", fontWeight: 800, color: "#e8e8f0", letterSpacing: "-0.5px" }}>
            ◈ Kanban
          </h1>
          <p style={{ color: "#555", fontSize: "13px", marginTop: "2px" }}>{tasks.length} tasks across {COLUMNS.length} stages</p>
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {COLUMNS.map(c => (
            <div key={c.id} style={{ width: 8, height: 8, borderRadius: "50%", background: c.color, opacity: colTasks(c.id).length ? 1 : 0.25 }} title={c.label} />
          ))}
        </div>
      </div>

      {/* Board */}
      <div style={{ display: "flex", gap: "16px", padding: "24px 32px 32px", overflowX: "auto", minHeight: "calc(100vh - 80px)", alignItems: "flex-start" }}>
        {COLUMNS.map(col => {
          const ctasks = colTasks(col.id);
          const isDragOver = dragOverColId === col.id;
          return (
            <div
              key={col.id}
              className={`col-drop-zone${isDragOver ? " drag-over" : ""}`}
              onDragOver={e => onDragOverCol(e, col.id)}
              onDrop={e => onDropCol(e, col.id)}
              style={{ flex: "0 0 280px", minWidth: 260, display: "flex", flexDirection: "column", gap: "8px", borderRadius: "16px", padding: "12px" }}
            >
              {/* Column header */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 4px 8px", borderBottom: `1px solid ${col.color}22` }}>
                <div className="col-header-dot" style={{ background: col.color }} />
                <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: "13px", color: "#c8c8d8", letterSpacing: "0.3px", textTransform: "uppercase", flex: 1 }}>{col.label}</span>
                <span className="col-count">{ctasks.length}</span>
              </div>

              {/* Tasks */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", minHeight: "60px" }}>
                {ctasks.map(task => (
                  <div
                    key={task.id}
                    className={`task-card${dragging === task.id ? " is-dragging" : ""}${dragOverTask.current === task.id && dragging !== task.id ? " drag-over" : ""}`}
                    draggable
                    onDragStart={e => onDragStart(e, task)}
                    onDragEnd={onDragEnd}
                    onDragOver={e => { e.preventDefault(); onDragOverTask(task.id); }}
                    onClick={() => setModal(task)}
                  >
                    {/* Priority indicator */}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{
                        background: PRIORITY_BG[task.priority] + "22",
                        color: PRIORITY_COLORS[task.priority],
                        fontSize: "10px", fontWeight: 600, padding: "2px 8px",
                        borderRadius: "20px", textTransform: "uppercase", letterSpacing: "0.6px",
                        border: `1px solid ${PRIORITY_COLORS[task.priority]}33`
                      }}>
                        {task.priority}
                      </span>
                      <button className="del-btn" onClick={e => { e.stopPropagation(); deleteTask(task.id); }} title="Delete">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="3,6 5,6 21,6"/><path d="M19,6l-1,14H6L5,6"/><path d="M10,11v6M14,11v6"/>
                          <path d="M9,6V4h6v2"/>
                        </svg>
                      </button>
                    </div>
                    <p style={{ color: "#d8d8e8", fontSize: "14px", fontWeight: 500, lineHeight: 1.4, marginBottom: task.desc ? "6px" : 0 }}>{task.title}</p>
                    {task.desc && <p style={{ color: "#555", fontSize: "12px", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{task.desc}</p>}
                    <p style={{ color: "#3a3a50", fontSize: "11px", marginTop: "10px" }}>{timeAgo(task.created)}</p>
                  </div>
                ))}
              </div>

              {/* Add task inline */}
              {newTaskCol === col.id ? (
                <div style={{ background: "#1a1a22", border: "1px solid #6366f133", borderRadius: "12px", padding: "14px" }}>
                  <input
                    autoFocus
                    className="field-input"
                    placeholder="Task title..."
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") addTask(col.id); if (e.key === "Escape") setNewTaskCol(null); }}
                    style={{ marginBottom: "8px" }}
                  />
                  <textarea
                    className="field-input"
                    placeholder="Description (optional)..."
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    rows={2}
                    style={{ resize: "none", marginBottom: "10px" }}
                  />
                  <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                    {PRIORITIES.map(p => (
                      <button key={p} className="pri-btn"
                        style={{ background: newPriority === p ? PRIORITY_BG[p] + "44" : "transparent", color: newPriority === p ? PRIORITY_COLORS[p] : "#555", borderColor: newPriority === p ? PRIORITY_COLORS[p] + "66" : "#2a2a35" }}
                        onClick={() => setNewPriority(p)}>
                        {p}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button className="save-btn" onClick={() => addTask(col.id)}>Add task</button>
                    <button className="cancel-btn" onClick={() => { setNewTaskCol(null); setNewTitle(""); setNewDesc(""); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <button className="add-btn" onClick={() => { setNewTaskCol(col.id); setNewTitle(""); setNewDesc(""); setNewPriority("medium"); }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Add task
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Task Detail Modal */}
      {modal && !editTask && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <button onClick={() => setModal(null)} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", color: "#555", cursor: "pointer", padding: "6px", borderRadius: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>

            <div style={{ marginBottom: "20px" }}>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
                <span style={{ background: PRIORITY_BG[modal.priority] + "33", color: PRIORITY_COLORS[modal.priority], fontSize: "11px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px", textTransform: "uppercase", letterSpacing: "0.6px", border: `1px solid ${PRIORITY_COLORS[modal.priority]}44` }}>
                  {modal.priority}
                </span>
                <span style={{ background: "#1a1a22", color: "#666", fontSize: "11px", padding: "3px 10px", borderRadius: "20px", border: "1px solid #2a2a35" }}>
                  {COLUMNS.find(c => c.id === modal.col)?.label}
                </span>
              </div>
              <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "22px", fontWeight: 700, color: "#e8e8f0", lineHeight: 1.3, marginBottom: "10px" }}>{modal.title}</h2>
              <p style={{ color: "#666", fontSize: "12px" }}>Created {timeAgo(modal.created)}</p>
            </div>

            {modal.desc && (
              <div style={{ background: "#111118", borderRadius: "10px", padding: "14px 16px", marginBottom: "20px", border: "1px solid #1e1e28" }}>
                <p style={{ color: "#aaa", fontSize: "13px", lineHeight: 1.6 }}>{modal.desc}</p>
              </div>
            )}

            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#555", fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Move to column</label>
              <select className="move-sel" value={modal.col}
                onChange={e => {
                  const updated = { ...modal, col: e.target.value };
                  setTasks(t => t.map(x => x.id === modal.id ? updated : x));
                  setModal(updated);
                }}>
                {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button className="save-btn" onClick={() => setEditTask({ ...modal })}>Edit task</button>
              <button className="cancel-btn" onClick={() => { deleteTask(modal.id); }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editTask && (
        <div className="modal-overlay" onClick={() => setEditTask(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <button onClick={() => setEditTask(null)} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", color: "#555", cursor: "pointer", padding: "6px", borderRadius: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>

            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "18px", fontWeight: 700, color: "#e8e8f0", marginBottom: "20px" }}>Edit task</h2>

            <div style={{ marginBottom: "14px" }}>
              <label style={{ color: "#555", fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Title</label>
              <input className="field-input" value={editTask.title} onChange={e => setEditTask({ ...editTask, title: e.target.value })} />
            </div>

            <div style={{ marginBottom: "14px" }}>
              <label style={{ color: "#555", fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Description</label>
              <textarea className="field-input" value={editTask.desc} onChange={e => setEditTask({ ...editTask, desc: e.target.value })} rows={3} style={{ resize: "vertical" }} />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#555", fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Priority</label>
              <div style={{ display: "flex", gap: "8px" }}>
                {PRIORITIES.map(p => (
                  <button key={p} className="pri-btn"
                    style={{ background: editTask.priority === p ? PRIORITY_BG[p] + "33" : "transparent", color: editTask.priority === p ? PRIORITY_COLORS[p] : "#555", borderColor: editTask.priority === p ? PRIORITY_COLORS[p] + "66" : "#2a2a35" }}
                    onClick={() => setEditTask({ ...editTask, priority: p })}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button className="save-btn" onClick={saveEdit}>Save changes</button>
              <button className="cancel-btn" onClick={() => setEditTask(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
