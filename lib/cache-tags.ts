// Answers from the database stay in the cache, with these labels on them. After
// a change, `updateTag` throws away everything with that label: the answer, and
// every page that was made with it. So a page can stay in the cache for long and
// still never shows an old list.

export const TAGS = {
  /** The lists page. */
  publishedLists: "published-lists",
  /** One list. */
  list: (id: string) => `list:${id}`,
  /** The lists on someone's profile. */
  listsBy: (userId: string) => `lists-by:${userId}`,
  /** Everything that shows someone's name, username or bio. */
  user: (userId: string) => `user:${userId}`,
  /** Who has this username, also when nobody has it. */
  username: (username: string) => `username:${username}`,
};
