import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'

const demoUsers = [
  { name: 'Avery Morgan', email: 'avery@example.com', password: 'AveryPass123!' },
  { name: 'Jordan Lee', email: 'jordan@example.com', password: 'JordanPass123!' },
  { name: 'Sam Rivera', email: 'sam@example.com', password: 'SamPass123!' },
]

const topics = [
  ['The Art of a Slower Morning', 'A gentle morning is less about waking early and more about giving your attention somewhere kind to land. I have started leaving my phone in another room and making coffee before opening my calendar.'],
  ['Small Gardens, Big Possibilities', 'A sunny windowsill can become a tiny ecosystem. Start with one pot of herbs, learn how the light moves through your room, and let the next planting follow your curiosity.'],
  ['A Notebook for New Ideas', 'When an idea feels too large to act on, I write the smallest version of it in a notebook. A single sentence can turn a vague wish into a question worth exploring.'],
  ['Walking the Long Way Home', 'Taking the longer route home has become my favorite way to notice the neighborhood. There are new storefronts, familiar trees, and always one detail I had missed the day before.'],
  ['A Week of Home Cooking', 'Planning a few flexible ingredients makes weeknight cooking feel generous instead of rigid. Roasted vegetables, a grain, and a bright sauce can become three completely different dinners.'],
  ['Finding Focus in a Noisy World', 'Focus is easier to protect than to summon. I set a modest timer, close the tabs I do not need, and write down what can wait until the timer ends.'],
  ['The Books We Return To', 'Some books meet us differently each time. Returning to an old favorite is a way of measuring how our questions have changed, even when the words on the page have not.'],
  ['Making Space for Play', 'An afternoon spent making something without a plan can be surprisingly restorative. The goal is not a finished object; it is the feeling of following an idea just because it is interesting.'],
  ['Notes from the Coast', 'The shoreline is always in motion, and that is part of its comfort. I came back with pockets full of smooth stones and a reminder that change can be beautiful without being hurried.'],
  ['A Better Desk, One Habit at a Time', 'A useful workspace is built around the work you actually do. Clearing one small area at the end of the day has helped me begin the next morning with less friction.'],
  ['The Joy of Shared Recipes', 'A recipe passed between friends carries more than measurements. It holds a story about who cooked it first, what was in season, and the people gathered around the table.'],
  ['Looking Closely at the Ordinary', 'Today I tried to notice five ordinary things as if I were seeing them for the first time. A warm mug, a patch of afternoon light, and the sound of rain were enough to change the pace of the day.'],
]

export async function seedIfEmpty(userRepository, postRepository) {
  const users = await userRepository.all()
  if (users.length === 0) {
    const seededUsers = await Promise.all(
      demoUsers.map(async ({ password, ...user }) => ({
        ...user,
        id: randomUUID(),
        passwordHash: await bcrypt.hash(password, 10),
        createdAt: new Date().toISOString(),
      })),
    )
    await userRepository.replaceAll(seededUsers)
  }

  const currentUsers = await userRepository.all()
  const posts = await postRepository.all()
  if (posts.length === 0 && currentUsers.length > 0) {
    const seededPosts = topics.map(([title, content], index) => {
      const createdAt = new Date(Date.now() - index * 86400000).toISOString()
      return {
        id: randomUUID(),
        title,
        content,
        authorId: currentUsers[index % currentUsers.length].id,
        createdAt,
        updatedAt: createdAt,
        views: [48, 132, 76, 215, 91, 164, 57, 108, 189, 72, 143, 226][index],
        likes: [8, 24, 13, 37, 16, 29, 9, 18, 33, 12, 26, 41][index],
        likedBy: [],
        tags: [
          ['mindfulness', 'morning'],
          ['gardening', 'slow living'],
          ['creativity', 'journaling'],
          ['walking', 'neighborhood'],
          ['cooking', 'food'],
          ['focus', 'wellbeing'],
          ['books', 'reading'],
          ['creativity', 'play'],
          ['travel', 'coast'],
          ['work', 'habits'],
          ['cooking', 'community'],
          ['mindfulness', 'everyday'],
        ][index],
      }
    })
    await postRepository.replaceAll(seededPosts)
  }
}
