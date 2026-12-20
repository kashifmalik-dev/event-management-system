import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { pool, query } from '../config/db.js';

dotenv.config();

const futureDate = (daysFromNow) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

async function seed() {
  console.log('Seeding Eventra PostgreSQL database...');

  // Ensure default 7 categories exist (matching user's schema)
  const defaultCategories = [
    ['Technology', 'Tech expos and conferences'],
    ['Music', 'Music concerts and Qawali nights'],
    ['Sports', 'Sports competitions and tournaments'],
    ['Food', 'Food festivals and exhibitions'],
    ['Education', 'Educational seminars and workshops'],
    ['Entertainment', 'Entertainment and cultural events'],
    ['National Events', 'National days and celebrations'],
  ];

  for (const [name, description] of defaultCategories) {
    await query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       ON CONFLICT (name) DO NOTHING`,
      [name, description]
    );
  }

  const catRes = await query('SELECT id, name FROM categories');
  const catMap = Object.fromEntries(catRes.rows.map((c) => [c.name, c.id]));

  const passwordHash = await bcrypt.hash('Password@123', 10);

  // Demo users for all 3 roles (plus a pending organizer for Admin approval demo)
  const usersToSeed = [
    ['Admin Officer', 'admin@eventra.edu', passwordHash, 'admin', true],
    ['Ayesha Khan', 'organizer@eventra.edu', passwordHash, 'organizer', true],
    ['Usman Tariq', 'usman.org@eventra.edu', passwordHash, 'organizer', true],
    ['Zainab Malik', 'pending.org@eventra.edu', passwordHash, 'organizer', false],
    ['Ali Raza', 'attendee@eventra.edu', passwordHash, 'attendee', true],
    ['Sara Ahmed', 'sara@eventra.edu', passwordHash, 'attendee', true],
    ['Bilal Hassan', 'bilal@eventra.edu', passwordHash, 'attendee', true],
    ['Fatima Noor', 'fatima@eventra.edu', passwordHash, 'attendee', true],
  ];

  for (const [name, email, password, role, isActive] of usersToSeed) {
    await query(
      `INSERT INTO users (name, email, password, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      [name, email, password, role, isActive]
    );
  }

  const userRes = await query('SELECT id, email FROM users');
  const userMap = Object.fromEntries(userRes.rows.map((u) => [u.email, u.id]));

  const existingEvents = await query('SELECT COUNT(*)::int AS count FROM events');
  if (existingEvents.rows[0].count === 0) {
    const sampleEvents = [
      {
        organizer: 'organizer@eventra.edu',
        category: 'Technology',
        title: 'AI & Future Web Summit 2027',
        description:
          'Join industry engineers, university researchers, and student founders for a full-day keynote and hands-on lab covering modern web architecture, cloud deployment, and practical AI applications.',
        location: 'Main Auditorium, Innovation Block',
        date: futureDate(7),
        start: '09:30',
        end: '16:30',
        capacity: 120,
        image: '/images/event-technology.jpg',
        status: 'published',
      },
      {
        organizer: 'organizer@eventra.edu',
        category: 'Music',
        title: 'Annual Sufi & Qawali Night',
        description:
          'An enchanting open-air heritage evening celebrating classical Qawali ensembles and acoustic melodies beneath glowing courtyard lanterns. Doors open 30 minutes prior to performance.',
        location: 'Central Heritage Courtyard',
        date: futureDate(12),
        start: '18:30',
        end: '22:30',
        capacity: 200,
        image: '/images/event-music.jpg',
        status: 'published',
      },
      {
        organizer: 'usman.org@eventra.edu',
        category: 'Sports',
        title: 'Inter-University Champions Cup',
        description:
          'Watch top collegiate teams compete in the floodlit finals across basketball and futsal arenas. Reserved seating and check-in gates open early for registered spectators.',
        location: 'University Sports Arena',
        date: futureDate(18),
        start: '16:00',
        end: '21:00',
        capacity: 180,
        image: '/images/event-sports.jpg',
        status: 'published',
      },
      {
        organizer: 'usman.org@eventra.edu',
        category: 'Food',
        title: 'Twilight Artisan Food Festival',
        description:
          'Discover over 25 curated street-food stalls, student culinary booths, live cooking demos, and specialty desserts across our illuminated evening promenade.',
        location: 'Campus Lawn Promenade',
        date: futureDate(24),
        start: '17:00',
        end: '22:00',
        capacity: 250,
        image: '/images/event-food.jpg',
        status: 'published',
      },
      {
        organizer: 'organizer@eventra.edu',
        category: 'Education',
        title: 'PostgreSQL & REST API Masterclass',
        description:
          'Practical workshop focused on relational schema modeling, parameterized SQL queries, transaction safety, authentication flows, and Postman API testing.',
        location: 'CS Lab 302, Academic Wing',
        date: futureDate(5),
        start: '14:00',
        end: '17:00',
        capacity: 40,
        image: '/images/event-education.jpg',
        status: 'published',
      },
      {
        organizer: 'usman.org@eventra.edu',
        category: 'Entertainment',
        title: 'Annual Cultural Gala & Theater Night',
        description:
          'A grand showcase of student drama productions, live theatrical lighting, poetry recitals, and cultural performances inside the main theater hall.',
        location: 'Grand Theater Hall',
        date: futureDate(32),
        start: '19:00',
        end: '22:30',
        capacity: 150,
        image: '/images/event-entertainment.jpg',
        status: 'published',
      },
      {
        organizer: 'organizer@eventra.edu',
        category: 'National Events',
        title: 'National Heritage Celebration Evening',
        description:
          'Commemorative evening gathering with illuminated pavilion installations, choir performances, historical exhibits, and community showcase.',
        location: 'Civic Plaza Pavilion',
        date: futureDate(45),
        start: '18:00',
        end: '21:30',
        capacity: 300,
        image: '/images/event-national.jpg',
        status: 'published',
      },
      {
        organizer: 'organizer@eventra.edu',
        category: 'Technology',
        title: 'Spring Hackathon Kickoff (Draft)',
        description:
          'Draft planning session for the upcoming 24-hour student hackathon covering themes, judging rubrics, and team registration timelines.',
        location: 'Engineering Seminar Room B',
        date: futureDate(60),
        start: '10:00',
        end: '12:30',
        capacity: 60,
        image: '/images/event-technology.jpg',
        status: 'draft',
      },
      {
        organizer: 'organizer@eventra.edu',
        category: 'Education',
        title: 'Web Foundations Bootcamp (Completed)',
        description:
          'Hands-on introductory session on semantic HTML, responsive layouts, React components, and Git workflows for first-year students.',
        location: 'Seminar Hall A',
        date: futureDate(-10),
        start: '10:00',
        end: '13:00',
        capacity: 50,
        image: '/images/event-education.jpg',
        status: 'completed',
      },
    ];

    const createdEventIds = [];
    for (const ev of sampleEvents) {
      const { rows } = await query(
        `INSERT INTO events (
           organizer_id, category_id, title, description, location,
           event_date, start_time, end_time, capacity, image_url, status
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING id, title`,
        [
          userMap[ev.organizer],
          catMap[ev.category],
          ev.title,
          ev.description,
          ev.location,
          ev.date,
          ev.start,
          ev.end,
          ev.capacity,
          ev.image,
          ev.status,
        ]
      );
      createdEventIds.push(rows[0]);
    }

    // Seed sample registrations & check-ins
    const regSeed = [
      ['attendee@eventra.edu', createdEventIds[0].id, 'confirmed', false],
      ['sara@eventra.edu', createdEventIds[0].id, 'confirmed', true],
      ['bilal@eventra.edu', createdEventIds[0].id, 'confirmed', true],
      ['fatima@eventra.edu', createdEventIds[1].id, 'confirmed', false],
      ['attendee@eventra.edu', createdEventIds[1].id, 'confirmed', false],
      ['sara@eventra.edu', createdEventIds[2].id, 'confirmed', false],
      ['bilal@eventra.edu', createdEventIds[3].id, 'confirmed', false],
      ['attendee@eventra.edu', createdEventIds[4].id, 'confirmed', false],
      ['fatima@eventra.edu', createdEventIds[4].id, 'cancelled', false],
      ['attendee@eventra.edu', createdEventIds[8].id, 'confirmed', true],
    ];

    for (const [email, eventId, status, checkedIn] of regSeed) {
      await query(
        `INSERT INTO registrations (attendee_id, event_id, status, checked_in, check_in_time)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (attendee_id, event_id) DO NOTHING`,
        [
          userMap[email],
          eventId,
          status,
          checkedIn,
          checkedIn ? new Date() : null,
        ]
      );
    }

    // Seed initial notifications
    await query(
      `INSERT INTO notifications (user_id, title, message) VALUES
       ($1, 'Pending Organizer Approval', 'Zainab Malik (pending.org@eventra.edu) registered as an organizer and is waiting for approval.'),
       ($2, 'New Attendee Registered', 'Ali Raza registered for "AI & Future Web Summit 2027".'),
       ($3, 'Registration Confirmed', 'Your seat for "AI & Future Web Summit 2027" is confirmed.')`,
      [userMap['admin@eventra.edu'], userMap['organizer@eventra.edu'], userMap['attendee@eventra.edu']]
    );
  }

  console.log('Seed completed!');
  console.log('--------------------------------------------------');
  console.log('Demo Accounts (Password for all: Password@123)');
  console.log('  Admin:     admin@eventra.edu');
  console.log('  Organizer: organizer@eventra.edu (active)');
  console.log('  Organizer: pending.org@eventra.edu (pending approval)');
  console.log('  Attendee:  attendee@eventra.edu');
  console.log('--------------------------------------------------');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
