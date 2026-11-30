import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Team = { _id?: string; name: string; mascot: string; members: unknown[] };
type TeamsResponse = { teams: Team[] };
const loadTeams = () => getJson<TeamsResponse>('/api/teams');

export default function Teams() {
  const { data, loading, error } = useApiResource(loadTeams);
  const teams = data?.teams ?? [];

  return (
    <section>
      <h2>Teams</h2>
      <p>Manage teams and members.</p>
      {loading && <p role="status">Loading teams...</p>}
      {error && <p role="alert">Unable to load teams: {error}</p>}
      {!loading && !error && teams.length === 0 && <p>No teams yet.</p>}
      {!loading && !error && teams.length > 0 && (
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={team._id ?? team.name ?? index}>
              <strong>{team.name}</strong> — Mascot: {team.mascot}; {team.members.length} members
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
