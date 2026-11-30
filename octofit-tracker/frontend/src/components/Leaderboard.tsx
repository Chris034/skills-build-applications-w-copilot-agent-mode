import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };
const loadLeaderboard = () => getJson<LeaderboardResponse>('/api/leaderboard');

export default function Leaderboard() {
  const { data, loading, error } = useApiResource(loadLeaderboard);
  const leaderboard = data?.leaderboard ?? [];

  return (
    <section>
      <h2>Leaderboard</h2>
      <p>Compare team point totals.</p>
      {loading && <p role="status">Loading leaderboard...</p>}
      {error && <p role="alert">Unable to load leaderboard: {error}</p>}
      {!loading && !error && leaderboard.length === 0 && <p>No leaderboard scores yet.</p>}
      {!loading && !error && leaderboard.length > 0 && (
        <ol className="list-group list-group-numbered">
          {leaderboard.map((entry) => (
            <li className="list-group-item" key={entry.rank}>
              <strong>{entry.teamName}</strong> — {entry.totalPoints} points
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
