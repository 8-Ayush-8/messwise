import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createMenu, getMenu, updateMenu } from '../api/menu';
import ErrorMessage from '../components/ErrorMessage';
import FormField from '../components/FormField';
import LoadState from '../components/LoadState';
import { toDay, todayInKolkata } from '../utils/date';
import { errorMessage } from '../utils/errorMessage';
import { MEAL_LABELS, MEAL_TYPES } from '../utils/meals';
import { useLoad } from '../utils/useLoad';

// The form's values: a date, and one text box per meal with one dish per line.
function toForm(menu) {
  const dishes = Object.fromEntries(MEAL_TYPES.map((type) => [type, '']));
  for (const meal of menu?.meals ?? []) {
    dishes[meal.type] = meal.dishes.map((d) => d.name).join('\n');
  }
  return { date: menu ? toDay(menu.date) : todayInKolkata(), dishes };
}

// Meals with no dishes are left out.
function toMenu({ date, dishes }) {
  const meals = MEAL_TYPES.map((type) => ({
    type,
    dishes: dishes[type]
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((name) => ({ name })),
  })).filter((meal) => meal.dishes.length > 0);
  return { date, meals };
}

function Editor({ id, initial }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const menu = toMenu(form);
    if (menu.meals.length === 0) {
      setError('Add at least one dish to one meal.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await (id ? updateMenu(id, menu) : createMenu(menu));
      navigate('/manager/menus');
    } catch (err) {
      const message = errorMessage(err);
      setError(
        message === 'This record already exists'
          ? 'There is already a menu for this date.'
          : message
      );
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <FormField
        label="Date"
        type="date"
        value={form.date}
        onChange={(e) => setForm({ ...form, date: e.target.value })}
        required
      />
      {MEAL_TYPES.map((type) => (
        <label className="field" key={type}>
          <span>{MEAL_LABELS[type]} dishes (one per line)</span>
          <textarea
            rows={3}
            value={form.dishes[type]}
            onChange={(e) =>
              setForm({ ...form, dishes: { ...form.dishes, [type]: e.target.value } })
            }
          />
        </label>
      ))}
      <ErrorMessage message={error} />
      <button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save menu'}
      </button>
      <Link to="/manager/menus">Cancel</Link>
    </form>
  );
}

export default function MenuForm() {
  const { id } = useParams();
  const load = useCallback(async () => toForm(id ? await getMenu(id) : null), [id]);
  const state = useLoad(load);

  return (
    <div className="stack">
      <h1>{id ? 'Edit menu' : 'Add menu'}</h1>
      <LoadState {...state}>{(initial) => <Editor id={id} initial={initial} />}</LoadState>
    </div>
  );
}
