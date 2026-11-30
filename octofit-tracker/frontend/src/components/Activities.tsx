import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string };
type ActivitiesResponse = { activities: Activity[] };
const loadActivities = () => getJson<ActivitiesResponse>('/api/activities');

export default function Activities() {
  const { data, loading, error } = useApiResource(loadActivities);
  const activities = data?.activities ?? [];

  return (
    <section>
      <h2>Activities</h2>
      <p>Track student activity minutes and points.</p>
      {loading && <p role="status">Loading activities...</p>}
      {error && <p role="alert">Unable to load activities: {error}</p>}
      {!loading && !error && activities.length === 0 && <p>No activities yet.</p>}
      {!loading && !error && activities.length > 0 && (
        <ul className="list-group">
          {activities.map((activity, index) => (
            <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
              {activity.type} — {activity.minutes} minutes — {activity.points} points
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
