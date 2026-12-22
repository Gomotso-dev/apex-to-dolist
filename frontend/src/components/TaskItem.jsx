import { formatDate } from '../lib/helpers';

export default function TaskItem({ item, editingId, setEditingId, editingTitle, setEditingTitle, toggleItem, saveEdit, deleteItem }) {
  return (
    <div className="item">
      <input
        type="checkbox"
        checked={Boolean(item.is_done)}
        onChange={() => toggleItem(item)}
        aria-label={`${
          item.is_done ? 'Mark as open' : 'Mark as done'
        }: ${item.title}`}
      />

      {editingId === item.id ? (
        <span className="edit-row">
          <input
            value={editingTitle}
            maxLength={200}
            aria-label="Edit task text"
            onChange={(event) =>
              setEditingTitle(event.target.value)
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveEdit(item);
              if (event.key === 'Escape') setEditingId(null);
            }}
            autoFocus
          />

          <button
            type="button"
            onClick={() => saveEdit(item)}
            aria-label="Save task"
          >
            ✅
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setEditingTitle('');
            }}
            aria-label="Cancel editing"
          >
            ❌
          </button>
        </span>
      ) : (
        <button
          type="button"
          className={`task-title ${item.is_done ? 'done' : ''}`}
          onClick={() => {
            setEditingId(item.id);
            setEditingTitle(item.title);
          }}
          aria-label={`Edit task: ${item.title}`}
        >
          <span>{item.title}</span>

          <small className={`prio ${item.priority ?? 'medium'}`}>
            {item.priority ?? 'medium'}
            {item.due_date
              ? ` • ${formatDate(item.due_date)}`
              : ''}
          </small>
        </button>
      )}

      <button
        type="button"
        className="del"
        aria-label={`Delete task: ${item.title}`}
        onClick={() => deleteItem(item.id)}
      >
        🗑️
      </button>
    </div>
  );
}
