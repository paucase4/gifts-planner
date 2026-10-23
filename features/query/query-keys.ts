export const queryKeys = {
  people: (userId: string) => ['people', userId] as const,
  person: (userId: string, personId: string) =>
    ['person', userId, personId] as const,
  occasions: (userId: string, personId: string) =>
    ['occasions', userId, personId] as const,
  gifts: (userId: string, personId: string) =>
    ['gifts', userId, personId] as const,
  upcoming: (userId: string, start: string, end: string) =>
    ['upcoming', userId, start, end] as const,
};
