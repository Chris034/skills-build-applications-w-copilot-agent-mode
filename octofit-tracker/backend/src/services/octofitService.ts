import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    typeof type !== 'string' ||
    !type.trim() ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes < 1
  ) {
    throw httpError(400, 'A valid user, team, activity type, and positive duration are required');
  }
  if (!User.db.base.Types.ObjectId.isValid(userId) || !Team.db.base.Types.ObjectId.isValid(teamId)) {
    throw httpError(400, 'User and team IDs must be valid');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Team details are required');
  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'A team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError(400, 'A team mascot is required');
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string')) {
    throw httpError(400, 'Team members must be an array of user IDs');
  }
  if (members.some((member) => !User.db.base.Types.ObjectId.isValid(member))) {
    throw httpError(400, 'Team member IDs must be valid');
  }

  const users = members.length ? await User.find({ _id: { $in: members } }).select('_id') : [];
  if (users.length !== members.length) throw httpError(404, 'One or more team members were not found');

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: users.map(({ _id }) => _id) });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate([{ $group: { _id: '$team', totalPoints: { $sum: '$points' } } }]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
    Workout.find().lean(),
  ]);
  const goal = user.fitnessGoal.toLowerCase();
  const recentTypes = [...new Set(activities.map(({ type }) => type.toLowerCase()))];
  const scored = workouts.map((workout) => {
    const focus = workout.focus.toLowerCase();
    const matchesGoal = focus === goal;
    const matchingActivity = recentTypes.find((type) => type === focus || (type === 'run' && focus === 'endurance'));
    return {
      workout,
      score: (matchesGoal ? 2 : 0) + (matchingActivity ? 1 : 0),
      reason: matchesGoal
        ? `Matches your ${user.fitnessGoal} goal${matchingActivity ? ` and recent ${matchingActivity} activity` : ''}.`
        : matchingActivity
          ? `Builds on your recent ${matchingActivity} activity.`
          : `A suggested workout to support your ${user.fitnessGoal} goal.`,
    };
  });

  return scored
    .sort((left, right) => right.score - left.score || left.workout.title.localeCompare(right.workout.title))
    .map(({ workout, reason }) => ({ ...workout, reason }));
}

export { User };
