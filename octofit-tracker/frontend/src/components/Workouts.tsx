import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Workout = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason?: string };
type SuggestionsResponse = { suggestions: Workout[] };
const loadSuggestions = () => getJson<SuggestionsResponse>(
  `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
);

export default function Workouts() {
  const { data, loading, error } = useApiResource(loadSuggestions);
  const suggestions = data?.suggestions ?? [];

  return (
    <section>
      <h2>Workout suggestions</h2>
      <p>Recommendations based on your fitness goal and recent activity.</p>
      {loading && <p role="status">Loading workout suggestions...</p>}
      {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
      {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
      {!loading && !error && suggestions.length > 0 && (
        <ul className="list-group">
          {suggestions.map((workout, index) => (
            <li className="list-group-item" key={workout._id ?? `${workout.title}-${index}`}>
              <strong>{workout.title}</strong>
              {workout.focus && ` — ${workout.focus}`}
              {workout.minutes !== undefined && `, ${workout.minutes} minutes`}
              {workout.difficulty && ` (${workout.difficulty})`}
              {workout.reason && <p className="mb-0">{workout.reason}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
