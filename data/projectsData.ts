interface Project {
  title: string
  description: string
  href?: string
  imgSrc?: string
}

const projectsData: Project[] = [
  {
    title: 'Cozytopia',
    description: `A study app we built for the Burn The Chat hackathon. Answer a few quick questions and Cozytopia pins a plan for your schoolwork to the wall of a cozy room that builds itself while you watch, with rain on the window and a lo-fi jazz band playing.`,
    imgSrc: '/static/images/cozytopia.jpg',
    href: 'https://cozytopia.arthurmeimei.com',
  },
  {
    title: 'Frooktions',
    description: `A fraction math game played on a chessboard. Solve fraction problems to earn chess pieces, then place them to build your army while two AIs battle it out. Harder math earns stronger pieces, so your math decides who wins.`,
    imgSrc: '/static/images/frooktions.jpg',
    href: '/frooktions',
  },
  {
    title: 'FocusPaw',
    description: `A study app we built for the IncludAI Neurodiversity Hackathon. FocusPaw smart-sorts homework by due date and difficulty, runs 50/10 focus sessions, and uses a companion named Mochi to gently keep you on track.`,
    imgSrc: '/static/images/focuspaw.jpg',
    href: '/blog/focuspaw',
  },
  {
    title: '7 Segment Proximity-Meter',
    description: `We created a circuit where a 7-segment display measures distance in cm based on the proximity sensor.`,
    imgSrc: '/static/images/7-segment.jpg',
    href: '/blog/7-segment',
  },
  {
    title: 'Proximity Sensor and LED Circuit',
    description: `We started learning robotics during the summer to prepare for the robotics electives I'm taking next year. We created a circuit where an LED activates once a proximity sensor detects nearby objects within 6 inches.`,
    imgSrc: '/static/images/proximity-sensor.jpg',
    href: '/blog/proximity-sensor',
  },
  {
    title: 'Spooky Friend Rescue',
    description: `Your friend has been captured by ghosts in a haunted house! You must navigate through the house, find items, and defeat ghosts by solving math problems in order to rescue them.`,
    imgSrc: '/static/images/spooky-friend-rescue.jpg',
    href: 'https://spooky-friend-rescue.lovable.app/',
  },
  {
    title: 'New Enemy Best Friend',
    description: `A book series by Adele about New Enemy Best Friend is about a dog and a cat and adventures they have (Ages 8 - 10).`,
    imgSrc: '/static/images/new-enemy-best-friend.jpg',
    href: '/blog/new-enemy-best-friend',
  },
]

export default projectsData
