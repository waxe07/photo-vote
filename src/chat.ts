export type Person = { name: string; avatar: string; color: string };
export type Message = { who: string; mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string; album?: string[] };
/** One line: who (w - waxe, other letters - people), time, then text. @name - photo, @a+b+c - album, the words after it are the caption. */
export const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => message(day, line)));
export function message(day: string, line: string): Message {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { who, mine: who === 'w', time, minute: h * 60 + m, day }, media = /^@([\w+]+) ?(.*)$/.exec(rest);
  if (!media) return { ...base, text: rest };
  const ids = media[1].split('+');
  return { ...base, ...(ids.length > 1 ? { album: ids } : { photo: ids[0] }), text: media[2] || undefined };
}

export const CHAT: { name: string; avatar: string; status: string; people?: Record<string, Person>; messages: Message[] } = {
  name: 'Hotel lobby', avatar: 'lobby', status: '5 members, 4 online',
  people: {
    l: { name: 'Leo Marten', avatar: 'leo', color: '#5aa9ff' }, j: { name: 'Julia Berg', avatar: 'julia', color: '#ff9f6b' },
    t: { name: 'Tomas Weber', avatar: 'tomas', color: '#6fd08c' }, h: { name: 'Hannah Lind', avatar: 'hannah', color: '#d99bff' },
  },
  messages: talk([
    ['Yesterday', `
      w 17:02 The client moved the opening to January 20
      l 17:05 So the furniture is due by the 10th`],
    ['Today', `
      j 13:40 The sofas are confirmed, they come on Friday
      w 13:52 Great. What about the armchairs?
      l 13:55 The ones we picked are sold out
      w 14:12 Can we get other ones this week?
      l 14:20 @blue+red+yellow+peach Which one for the lobby?`]]),
};
/** What the others do after your vote: seconds, who, which photo. */
export const VOTES: [number, string, number][] = [[1.0, 'j', 2], [1.65, 't', 0], [2.25, 'h', 2]];
export const ANSWER = ['Blue it is, ordering today', 'Red it is, ordering today', 'Yellow it is, ordering today', 'The brown one it is, ordering today'];
